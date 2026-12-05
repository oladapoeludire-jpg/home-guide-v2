// Stage 2: task selection and dates. Pure. Every rule is written out in docs/engine-spec.md (section numbers in
// the comments below refer to it).
import type { AfterStormTask, PlanTask } from '@homeguide/plan';
import type { Data, Task, TaskTiming } from '../data/types.ts';
import type { Climate } from '../data/lookup.ts';
import { conditionTri, conditionsTri, unknownKeys, type Answers } from './derive.ts';
import { addDays, daysBetween, inWindow, monthIndex, MONTHS, onYear, saturday } from './dates.ts';

// §5 levelling and §6 catch-ups (old engine values, kept)
export const MAX_PER_MONTH = 6;
/** §5.2 no Saturday gets more than this many dated tasks if one can move (Dapo 2026-12-02). */
export const MAX_PER_DAY = 4;
export const CATCH_UP_WINDOW: Record<number, number> = { 5: 90, 4: 45 };
export const CATCH_UP_MIN_GAP = 60;
export const MAX_CATCH_UPS = 5;
// §4.3 fixed dates where a frost date doesn't happen (approved 2026-12-01)
const SPRING = '03-01', FALL = '12-01';
const SPRING_ANCHORS = new Set(['last_frost', 'snowmelt']);
const FALL_ANCHORS = new Set(['first_frost', 'first_frost_prep', 'leaf_drop']);
// §3.4 freezes-some-years places: freeze tasks that become "when a freeze warning is issued" items
const FREEZE_WARNING_TASKS: Record<string, string> = {
  'outdoor-tap-winterize': 'freeze_warning', 'pipe-insulate': 'freeze_warning', 'sprinkler-winterize': 'freeze_warning',
  'pool-close': 'freeze_warning', 'outdoor-tap-reopen': 'after_freeze',
};
// §3.4 tasks kept wherever it can freeze (frost group regular or some years) and left out where it never freezes.
// A climate rule, not the safety flag (Dapo 2026-12-03): pipe-freeze-warning is no longer a safety task.
const NEEDS_A_FREEZE = new Set(['pipe-freeze-warning']);

export interface Selected {
  task: Task;
  priority: number;
  how: string[];
  /** set when the task moves to the after-storm list (as-needed, or freeze-warning items) */
  event: string | null;
  reason: string;
}

export interface Excluded { id: string; reason: string }

// ------------------------------------------------------------------ §3.8 climate-fit wording
/** No frost here: the frost group is "never". No heating season: the lookup has no heating season start. */
export function climateKinds(climate: Climate): Set<'no_frost' | 'no_heating_season' | 'no_snow' | 'no_hurricane'> {
  const out = new Set<'no_frost' | 'no_heating_season' | 'no_snow' | 'no_hurricane'>();
  if (climate.frostGroup === 'never') out.add('no_frost');
  // It freezes but has no snow or ice dam risk and only a short frost season (Houston, Phoenix): see withVariant
  // (engine-spec §3.8). "No heavy snow" alone isn't "no snow" (Atlanta, Dallas and Seattle get some), so the frost group
  // must be "some years" or the frost season under 60 days. An unknown flag counts as yes (§3.3).
  else if (climate.flags.heavy_snow === false && climate.flags.ice_dam_risk === false
    && (climate.frostGroup === 'some_years' || (frostSeasonDays(climate) ?? Infinity) < 60)) out.add('no_snow');
  // No hurricane risk (flag no; unknown counts as yes): "high wind" wording (Dapo's review of 495c0c3, C3).
  if (climate.flags.hurricane_prone === false) out.add('no_hurricane');
  const hs = climate.dates.heating_season_start;
  if (!hs || hs === 'none') out.add('no_heating_season');
  return out;
}

/**
 * A no-frost variant used where it freezes but doesn't snow (sweep, Dapo's review of c7cdd66: no snow wording where the
 * climate doesn't have it): only when the lines it leaves out say nothing about freezing or frost, so a home that
 * freezes keeps its freeze advice (the hot tub's "In freezing weather...", the heat pump's defrost cycle). Safety jobs keep
 * their own wording.
 */
function snowOnly(t: Task, v: NonNullable<Task['variants']>[number]): boolean {
  const own = [t.title, t.why, ...t.how.map((h) => h.text), ...t.how_short];
  const kept = new Set([v.title ?? t.title, v.why ?? t.why, ...(v.how ?? t.how).map((h) => h.text), ...(v.how_short ?? t.how_short)]);
  return own.filter((x) => !kept.has(x)).every((x) => !/freez|froz|frost/i.test(x));
}

/** The task with the first matching variant's wording (engine-spec §3.8; condo variants since the review of c7cdd66). */
export function withVariant(t: Task, climate: Climate, a: Answers = {}): Task {
  const kinds: Set<string> = climateKinds(climate);
  if (a.home_type === 'condo') kinds.add('condo');
  const v = t.variants?.find((x) => (x.when === 'lacks' ? !!x.lacks && conditionTri(x.lacks, a) !== true
    : kinds.has(x.when) || (x.when === 'no_frost' && kinds.has('no_snow') && !t.safety && snowOnly(t, x))));
  if (!v) return t;
  return { ...t, title: v.title ?? t.title, why: v.why ?? t.why, how: v.how ?? t.how, how_short: v.how_short ?? t.how_short, cost: v.cost === null ? null : t.cost };
}

// ------------------------------------------------------------------ §3 selection
function climateYes(flag: string, climate: Climate): boolean | null {
  return flag.split('|').some((f) => climate.flags[f] === true) ? true
    : flag.split('|').some((f) => climate.flags[f] === null) ? null : false;
}

export function selectTasks(data: Data, a: Answers, climate: Climate): { selected: Selected[]; excluded: Excluded[] } {
  const selected: Selected[] = [];
  const excluded: Excluded[] = [];
  for (const f of data.tasks) for (const t of f.tasks) {
    const c = conditionsTri(t.conditions, a);
    if (c === false) { excluded.push({ id: t.id, reason: 'conditions' }); continue; }
    if (c === null && !t.safety) { excluded.push({ id: t.id, reason: 'depends on a "not sure" answer (not a safety task)' }); continue; }
    // §3.1 heating "not sure": no equipment-specific heating tasks, even safety ones; heating-service-general instead (decided).
    if (c === null && unknownKeys(t.conditions, a).includes('heating_type')) { excluded.push({ id: t.id, reason: 'equipment-specific heating task; heating type not sure' }); continue; }
    if (NEEDS_A_FREEZE.has(t.id) && climate.frostGroup === 'never') { excluded.push({ id: t.id, reason: 'climate: it never freezes here' }); continue; }
    // §3.3 climate: every required flag must be yes; unknown counts as yes (decided)
    let event: string | null = t.frequency === 'as_needed' ? (Array.isArray(t.timing) ? t.timing[0].after! : t.timing.after!) : null;
    const missing = t.climate_requires.filter((fl) => climateYes(fl, climate) === false);
    if (missing.length) {
      const freezeOnly = missing.every((m) => m === 'hard_freeze');
      if (freezeOnly && climate.frostGroup === 'some_years' && FREEZE_WARNING_TASKS[t.id]) event = FREEZE_WARNING_TASKS[t.id];
      else { excluded.push({ id: t.id, reason: `climate: needs ${missing.join(', ')}` }); continue; }
    }
    const boost = t.climate_boost.some((fl) => climateYes(fl, climate) === true) ? 1 : 0;
    const tv = withVariant(t, climate, a);
    const how = tv.how.filter((h) => !h.if || conditionTri(h.if, a) === true).map((h) => h.text);
    // Every step left out for this home (e.g. a condo with no furnace filter to stock): nothing to do, so no job.
    if (!how.length) { excluded.push({ id: t.id, reason: 'no steps apply to this home' }); continue; }
    selected.push({ task: tv, priority: Math.min(5, t.priority + boost), how, event, reason: c === null ? 'safety task shown although an answer was "not sure"' : 'matches' });
  }
  return { selected, excluded };
}

// ------------------------------------------------------------------ §4 dates
interface Ctx { asOf: string; climate: Climate; answers: Answers }

/** Month-day for an anchor, with §4.3 and §4.4 replacements. null when there is no way to date it. */
function anchorDay(anchor: string, ctx: Ctx): { md: string; note: string } | null {
  const d = ctx.climate.dates;
  const v = d[anchor];
  if (v && v !== 'none') return { md: v, note: anchor };
  if (SPRING_ANCHORS.has(anchor)) return { md: SPRING, note: `${anchor}: fixed 1 March (no frost date here)` };
  if (FALL_ANCHORS.has(anchor)) return { md: FALL, note: `${anchor}: fixed 1 December (no frost date here)` };
  if (anchor === 'heating_season_start') {
    const ce = d.cooling_season_end;
    return ce && ce !== 'none' ? { md: ce, note: 'no heating season: end of the cooling season' } : { md: '11-01', note: 'no heating season: fixed 1 November' };
  }
  if (anchor === 'heating_season_end') {
    const cs = d.cooling_season_start;
    return cs && cs !== 'none' ? { md: cs, note: 'no heating season: start of the cooling season' } : { md: '03-01', note: 'no heating season: fixed 1 March' };
  }
  if (anchor === 'humid_season_start') {
    const cs = d.cooling_season_start;
    if (cs && cs !== 'none') return { md: cs, note: 'humid season falls back to the cooling season' };
  }
  return null;
}

/** Days from the first frost forward to the last frost (the frost season), or null without both dates. */
function frostSeasonDays(climate: Climate): number | null {
  const ff = climate.dates.first_frost, lf = climate.dates.last_frost;
  if (!ff || !lf || ff === 'none' || lf === 'none') return null;
  const doy = (x: string) => (Date.UTC(2001, Number(x.slice(0, 2)) - 1, Number(x.slice(3, 5))) - Date.UTC(2001, 0, 1)) / 86400000;
  return (doy(lf) - doy(ff) + 365) % 365;
}

/** Days between two dates' month-days, the short way round the year (Dec 25 and Jan 30 are 36 days apart). */
function daysApartInYear(a: string, b: string): number {
  const doy = (x: string) => (Date.UTC(2001, Number(x.slice(5, 7)) - 1, Number(x.slice(8, 10))) - Date.UTC(2001, 0, 1)) / 86400000;
  const diff = Math.abs(doy(a) - doy(b));
  return Math.min(diff, 365 - diff);
}

/** The date `n` calendar months after `d` (day clamped to the month's end). */
function addMonths(d: string, n: number): string {
  const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)) - 1 + n, day = Number(d.slice(8, 10));
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(day, last))).toISOString().slice(0, 10);
}

/** The end date of the season window (MMDD start/end, may cross New Year) that contains `d`. */
function windowEnd(d: string, w: { start: string; end: string }): string {
  const y = Number(d.slice(0, 4));
  const md = d.slice(5, 7) + d.slice(8, 10);
  const year = w.start <= w.end || md <= w.end ? y : y + 1;
  return `${year}-${w.end.slice(0, 2)}-${w.end.slice(2)}`;
}

/** The most recent Saturday date before asOf for an anchor + offset (for catch-ups). */
function lastDate(md: string, offset: number, asOf: string): string {
  const y = Number(asOf.slice(0, 4));
  let best = '';
  for (const year of [y - 2, y - 1, y]) {
    const sat = saturday(addDays(onYear(md, year), offset), offset < 0 ? -1 : 1);
    if (sat < asOf && sat > best) best = sat;
  }
  return best;
}

// ------------------------------------------------------------------ §4.8 season windows for climate-dated tasks
type Season = 'spring' | 'summer' | 'fall' | 'winter';
const SEASON_START: Record<Season, number> = { spring: 3, summer: 6, fall: 9, winter: 12 };
/** §4.8 how far past its calendar season a task may move when levelled (proposed 2026-12-02). */
export const SEASON_EDGE_DAYS = 14;

/** The calendar season (spring Mar–May, summer Jun–Aug, fall Sep–Nov, winter Dec–Feb) containing a date, or a named one near it. */
export function seasonBounds(date: string, named?: Season): { start: string; end: string } {
  const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7));
  const season: Season = named ?? (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'fall' : 'winter');
  const sm = SEASON_START[season];
  // winter runs across New Year: the one that contains (or is nearest to) the date
  const sy = season === 'winter' ? (m <= 6 ? y - 1 : y) : y;
  const start = `${sy}-${String(sm).padStart(2, '0')}-01`;
  const endMonth = new Date(Date.UTC(sy, sm - 1 + 3, 1));
  endMonth.setUTCDate(0);
  return { start, end: endMonth.toISOString().slice(0, 10) };
}

interface Occ { date: string; anchor: string; win: { start: string; end: string } }

/** §4.1 + §4.8 next occurrence on or after asOf: anchor + offset, to a Saturday, kept inside the task's season window. */
function nextOcc(md: string, offset: number, asOf: string, named?: Season): Occ {
  const y = Number(asOf.slice(0, 4));
  for (const year of [y - 1, y, y + 1]) {
    const anchor = onYear(md, year);
    let sat = saturday(addDays(anchor, offset), offset < 0 ? -1 : 1);
    // A task named for a season keeps to it exactly; others may move up to two weeks past their calendar season.
    const cal = seasonBounds(sat, named);
    const win = named ? cal : { start: addDays(cal.start, -SEASON_EDGE_DAYS), end: addDays(cal.end, SEASON_EDGE_DAYS) };
    if (sat > win.end) sat = saturday(win.end, -1);
    if (sat < win.start) sat = saturday(win.start, 1);
    if (sat >= asOf) return { date: sat, anchor, win };
  }
  throw new Error('unreachable');
}

/** May an occurrence move to this date? Inside its window, on the right side of its anchor, not before asOf. */
function canMoveTo(d: Dated, i: number, x: string, asOf: string): boolean {
  const off = d.offsets[i] ?? 0, win = d.wins[i], anchor = d.anchorDates[i];
  if (!win || !anchor || x < asOf || x < win.start || x > win.end) return false;
  // A twice-yearly job already 3 months apart stays so (§5.3).
  if (d.sel.task.frequency === 'twice_yearly' && d.dates.length === 2) {
    const other = d.dates[1 - i];
    if (daysApartInYear(d.dates[i], other) >= MIN_TWICE_YEARLY_GAP && daysApartInYear(x, other) < MIN_TWICE_YEARLY_GAP) return false;
  }
  return off < 0 ? x <= anchor : off > 0 ? x >= anchor : true;
}

function seasonWindow(season: string, ctx: Ctx): { start: string; end: string } | null {
  const d = ctx.climate.dates;
  const mm = (v: string | null | undefined) => (v && v !== 'none' ? v.replace('-', '') : null);
  if (season === 'heating') { const s = mm(d.heating_season_start), e = mm(d.heating_season_end); return s && e ? { start: s, end: e } : null; }
  if (season === 'cooling') { const s = mm(d.cooling_season_start), e = mm(d.cooling_season_end); return s && e ? { start: s, end: e } : null; }
  if (season === 'humid') {
    // No end date in the lookup: four months from the start (old engine rule).
    const s = mm(d.humid_season_start) ?? mm(d.cooling_season_start);
    if (!s) return null;
    const m = Number(s.slice(0, 2)) - 1, day = Number(s.slice(2));
    const end = new Date(Date.UTC(2001, m + 4, day));
    end.setUTCDate(end.getUTCDate() - 1);
    return { start: s, end: end.toISOString().slice(5, 10).replace('-', '') };
  }
  return null;
}

export interface Dated {
  sel: Selected;
  dates: string[];
  windows: { start: string; end: string }[];
  repeat: string;
  monthLabel: string;
  kind: 'anchored' | 'flexible' | 'seasonal' | 'monthly';
  offsets: number[];
  notes: string[];
  catchUp: string | null;
  /** a seasonal monthly safety task with no local season, dated once a year instead */
  yearlyFromSeasonal?: boolean;
  /** per climate-dated occurrence: the anchor date and the season window it must stay in (§4.8) */
  anchorDates: string[];
  /** per dated occurrence: the climate date it hangs on, or null when a fixed date stood in (for How often) */
  anchorNames: (string | null)[];
  /** How often, in plain words (plan 1.4.0) */
  howOften: string;
  /** a seasonal monthly task: the season of each window, for How often */
  seasonNames?: string[];
  wins: { start: string; end: string }[];
}

function repeatRule(t: Task, kind: Dated['kind'], yearly = false): string {
  if (t.frequency === 'once') return 'One time';
  if (yearly) return 'Climate event';
  if (kind === 'seasonal') return 'Seasonal, every 30 days';
  if (kind === 'monthly') return 'Every 30 days';
  if (t.frequency === 'every_n_years') return kind === 'flexible' ? `Every ${t.every_years! * 365} days` : `Climate event, every ${t.every_years} years`;
  if (kind === 'flexible') return 'Every 365 days';
  return 'Climate event';
}

export function dateTasks(sel: Selected[], ctx: Ctx): { dated: Dated[]; notes: string[]; dropped: Excluded[] } {
  const dated: Dated[] = [];
  const dropped: Excluded[] = [];
  const flexOnce: Dated[] = [], flexYearly: Dated[] = [];
  for (const s of sel) {
    if (s.event) continue;
    const t = s.task;
    const timing: TaskTiming[] = Array.isArray(t.timing) ? t.timing : [t.timing];
    const d: Dated = { sel: s, dates: [], windows: [], repeat: '', monthLabel: '', kind: 'anchored', offsets: [], notes: [], catchUp: null, anchorDates: [], wins: [], anchorNames: [], howOften: '' };
    if (t.frequency === 'monthly') {
      // §4.5 seasonal monthly tasks: every 30 days inside the season windows
      const live = timing.filter((e) => !e.if || conditionTri(e.if, ctx.answers) === true)
        .map((e) => ({ season: e.season!, w: e.season === 'year' ? null : seasonWindow(e.season!, ctx) })).filter((x) => !!x.w);
      const wins = live.map((x) => x.w!);
      d.seasonNames = live.map((x) => x.season);
      const condOk = timing.filter((e) => e.season && e.season !== 'year');
      if (condOk.length && !wins.length) {
        // §4.5 no local season: dropped unless it's a safety task, which gets one fixed yearly date (decided).
        if (!t.safety) { dropped.push({ id: t.id, reason: 'no season here (not a safety task)' }); continue; }
        const startAnchor = { heating: 'heating_season_start', cooling: 'cooling_season_start', humid: 'humid_season_start' }[condOk[0].season as 'heating'] ?? 'heating_season_start';
        const a = anchorDay(startAnchor, ctx)!;
        d.kind = 'anchored';
        d.yearlyFromSeasonal = true;
        d.notes.push(`no ${condOk[0].season} season here: once a year (${a.note})`);
        const o = nextOcc(a.md, 0, ctx.asOf);
        d.dates = [o.date];
        d.anchorNames = [a.note === startAnchor ? startAnchor : null];
        d.offsets = [0];
        d.anchorDates = [o.anchor];
        d.wins = [o.win];
      } else {
        d.kind = wins.length ? 'seasonal' : 'monthly';
        d.windows = wins;
        let day = saturday(ctx.asOf, 1);
        if (wins.length) for (let i = 0; i < 400 && !wins.some((w) => inWindow(day.slice(5).replace('-', ''), w.start, w.end)); i++) day = addDays(day, 1);
        d.dates = [saturday(day, 1)];
      }
    } else {
      // A twice-yearly job tied to both frosts where the frosty part of the year is under 60 days (Houston: first frost
      // Dec 25, last frost Feb 2), or whose two dates fall within 31 days, would land twice in one month. Its frost
      // anchors then use the §4.3 fixed dates, 1 March and 1 December (sweep, Dapo's review of c7cdd66: no duplicate
      // jobs in a month).
      const place = (fixedFrost: boolean) => {
      for (const e of timing) {
        if (e.if && conditionTri(e.if, ctx.answers) !== true) continue;
        if (e.anchor === 'flexible') { d.kind = 'flexible'; continue; }
        let a = e.anchor ? anchorDay(e.anchor, ctx) : null;
        if (fixedFrost && e.anchor && SPRING_ANCHORS.has(e.anchor)) a = { md: SPRING, note: `${e.anchor}: fixed 1 March (frost dates too close together for a twice-yearly job)` };
        if (fixedFrost && e.anchor && FALL_ANCHORS.has(e.anchor)) a = { md: FALL, note: `${e.anchor}: fixed 1 December (frost dates too close together for a twice-yearly job)` };
        let off = e.offset_days ?? 0;
        let name = e.anchor ?? null;
        if (!a && e.fallback) { a = anchorDay(e.fallback.anchor, ctx); off = e.fallback.offset_days; name = e.fallback.anchor; }
        if (!a) { d.notes.push(`no date for ${e.anchor}`); continue; }
        if (a.note !== e.anchor) d.notes.push(a.note);
        // §4.2 one-time tasks tied to a season that is already under way: the next Saturday
        if (t.frequency === 'once' && e.rule === 'next_anchor' && e.anchor === 'heating_season_start') {
          const w = seasonWindow('heating', ctx);
          if (w && inWindow(ctx.asOf.slice(5).replace('-', ''), w.start, w.end)) {
            const sat = saturday(addDays(ctx.asOf, 1), 1);
            // Dapo 2026-12-03: a long-term radon test needs at least three months of heating season; with less left, wait for the next season.
            if (!e.min_months_left || addMonths(sat, e.min_months_left) <= windowEnd(sat, w)) { d.dates.push(sat); d.offsets.push(0); d.anchorNames.push(null); continue; }
            d.notes.push(`fewer than ${e.min_months_left} months of heating season left: start of the next one`);
          }
        }
        const o = nextOcc(a.md, off, ctx.asOf, e.window as Season | undefined);
        if (e.window) d.notes.push(`kept in ${e.window}`);
        d.dates.push(o.date);
        d.anchorNames.push(a.note === name ? name : null);
        d.offsets.push(off);
        d.anchorDates.push(o.anchor);
        d.wins.push(o.win);
      }
      };
      place(false);
      // Measured from first frost forward to last frost, so a short summer between frosts (northern Canada) doesn't count.
      const season = frostSeasonDays(ctx.climate);
      const shortSummer = season !== null && 365 - season < 60;
      const shortFrost = season !== null && season < 60
        && timing.some((e) => e.anchor && SPRING_ANCHORS.has(e.anchor)) && timing.some((e) => e.anchor && FALL_ANCHORS.has(e.anchor));
      if (t.frequency === 'twice_yearly' && d.dates.length === 2 && (shortFrost || (!shortSummer && daysApartInYear(d.dates[0], d.dates[1]) < 31))) {
        d.dates = []; d.offsets = []; d.anchorNames = []; d.anchorDates = []; d.wins = [];
        place(true);
      }
      if (d.kind === 'flexible') (t.frequency === 'once' ? flexOnce : flexYearly).push(d);
      else if (!d.dates.length) { d.notes.push('no date could be worked out'); }
    }
    d.repeat = repeatRule(t, d.kind, d.yearlyFromSeasonal);
    dated.push(d);
  }
  const notes: string[] = [];
  level(dated, ctx, notes);
  placeFlexible(dated, flexOnce, flexYearly, ctx);
  spread(dated, ctx, notes);
  spaceTwiceYearly(dated, ctx, notes);
  level(dated, ctx, notes);    // again, for months and Saturdays the spacing filled
  spread(dated, ctx, notes);
  catchUps(dated, ctx, notes);
  for (const d of dated) {
    d.howOften = howOften(d, ctx);
    d.dates = [...new Set(d.dates)].sort();
    d.monthLabel = monthLabel(d);
  }
  return { dated, notes, dropped };
}

// ------------------------------------------------------------------ §5 levelling
function cycleLoad(dated: Dated[], asOf: string): Map<number, number> {
  const m0 = monthIndex(asOf);
  const load = new Map<number, number>();
  for (let i = 0; i < 12; i++) load.set(m0 + i, 0);
  for (const d of dated) if (d.kind === 'anchored') for (const x of d.dates) if (load.has(monthIndex(x))) load.set(monthIndex(x), load.get(monthIndex(x))! + 1);
  return load;
}

function level(dated: Dated[], ctx: Ctx, notes: string[]): void {
  const load = cycleLoad(dated, ctx.asOf);
  for (const m of [...load.keys()]) {
    while (load.get(m)! > MAX_PER_MONTH) {
      const cands = dated.flatMap((d) => d.kind === 'anchored' && ['yearly', 'twice_yearly', 'every_n_years'].includes(d.sel.task.frequency) && d.sel.priority <= 3
        ? d.dates.map((x, i) => ({ d, i, x })).filter((c) => monthIndex(c.x) === m) : [])
        .sort((p, q) => p.d.sel.priority - q.d.sel.priority || (p.d.sel.task.id < q.d.sel.task.id ? -1 : 1));
      let moved = false;
      for (const c of cands) {
        // §5.1 to the nearest Saturday in the month before (its last) or after (its first), earlier first, never outside
        // the task's season window or across its anchor (prep stays before it, follow-ups after it).
        const firstOfMonth = `${c.x.slice(0, 7)}-01`;
        const prev = saturday(addDays(firstOfMonth, -1), -1);
        const next = saturday(`${addDays(firstOfMonth, 32).slice(0, 7)}-01`, 1);
        const opts = [{ s: -1, x: prev }, { s: 1, x: next }]
          .filter((o) => canMoveTo(c.d, c.i, o.x, ctx.asOf) && load.has(monthIndex(o.x)) && load.get(monthIndex(o.x))! < MAX_PER_MONTH)
          .sort((p, q) => p.s - q.s);
        if (!opts.length) continue;
        c.d.dates[c.i] = opts[0].x;
        load.set(m, load.get(m)! - 1);
        load.set(monthIndex(opts[0].x), load.get(monthIndex(opts[0].x))! + 1);
        notes.push(`levelled: ${c.d.sel.task.id} ${c.x} -> ${opts[0].x}`);
        moved = true;
        break;
      }
      if (!moved) break;
    }
  }
}

// ------------------------------------------------------------------ §5.2 no more than 4 tasks on one Saturday
function spread(dated: Dated[], ctx: Ctx, notes: string[]): void {
  const count = new Map<string, number>();
  for (const d of dated) if (d.kind === 'anchored' || d.kind === 'flexible') for (const x of d.dates) count.set(x, (count.get(x) ?? 0) + 1);
  for (const day of [...count.keys()].sort()) {
    while ((count.get(day) ?? 0) > MAX_PER_DAY) {
      const cands = dated.flatMap((d) => d.kind === 'anchored' && d.sel.task.frequency !== 'once' ? d.dates.map((x, i) => ({ d, i, x })).filter((c) => c.x === day) : [])
        .sort((p, q) => p.d.sel.priority - q.d.sel.priority || (p.d.sel.task.id < q.d.sel.task.id ? -1 : 1));
      let moved = false;
      for (const c of cands) {
        // earlier Saturdays first (nearest first), then later ones, up to five weeks away; prep tasks only move earlier
        const shifts = (c.d.offsets[c.i] ?? 0) < 0 ? [-7, -14, -21, -28, -35] : [-7, -14, -21, -28, -35, 7, 14, 21, 28, 35];
        const to = shifts.map((n) => addDays(day, n)).find((x) => canMoveTo(c.d, c.i, x, ctx.asOf) && (count.get(x) ?? 0) < MAX_PER_DAY);
        if (!to) continue;
        c.d.dates[c.i] = to;
        count.set(day, count.get(day)! - 1);
        count.set(to, (count.get(to) ?? 0) + 1);
        notes.push(`spread: ${c.d.sel.task.id} ${day} -> ${to}`);
        moved = true;
        break;
      }
      if (!moved) break;
    }
  }
}

// ------------------------------------------------------------------ §5.3 twice-yearly jobs at least 3 months apart
/** Dapo's review of 495c0c3 (C21). Not where the frost-free summer is under 60 days (V0L, X0B): see §4.1. */
export const MIN_TWICE_YEARLY_GAP = 90;

function spaceTwiceYearly(dated: Dated[], ctx: Ctx, notes: string[]): void {
  const season = frostSeasonDays(ctx.climate);
  if (season !== null && 365 - season < 60) return;
  for (const d of dated) {
    if (d.kind !== 'anchored' || d.sel.task.frequency !== 'twice_yearly' || d.dates.length !== 2) continue;
    if (daysApartInYear(d.dates[0], d.dates[1]) >= MIN_TWICE_YEARLY_GAP) continue;
    // The short gap runs forward from one date (`from`) to the other (`to`, perhaps next year): widen it by moving `from`
    // earlier or `to` later, a week at a time, inside each date's season window and on the right side of its anchor.
    const [a, b] = d.dates[0] <= d.dates[1] ? [0, 1] : [1, 0];
    const within = (Date.parse(d.dates[b]) - Date.parse(d.dates[a])) / 86400000 <= 182;
    const from = within ? a : b, to = within ? b : a;
    // Greedy, a week at a time, alternating the two ends; undone if the gap can't reach 3 months. A date that would move
    // before today moves to the same week next year instead (its window and anchor move with it).
    const saved = { dates: [...d.dates], wins: [...d.wins], anchorDates: [...d.anchorDates] };
    const gap = () => daysApartInYear(d.dates[0], d.dates[1]);
    let moved = true;
    while (gap() < MIN_TWICE_YEARLY_GAP && moved) {
      moved = false;
      for (const [i, shift] of [[from, -7], [to, 7]] as const) {
        const other = d.dates[i === from ? to : from];
        let x = addDays(d.dates[i], shift);
        if (daysApartInYear(x, other) <= daysApartInYear(d.dates[i], other)) continue;
        if (x < ctx.asOf && d.wins[i] && d.anchorDates[i]) {
          const y = addDays(x, 364);
          const win = { start: addDays(d.wins[i].start, 364), end: addDays(d.wins[i].end, 364) }, anchor = addDays(d.anchorDates[i], 364);
          const off = d.offsets[i] ?? 0;
          if (y > addDays(ctx.asOf, 364) || y < win.start || y > win.end || (off < 0 && y > anchor) || (off > 0 && y < anchor)) continue;
          d.wins[i] = win; d.anchorDates[i] = anchor; x = y;
        } else if (!canMoveTo(d, i, x, ctx.asOf)) continue;
        d.dates[i] = x;
        moved = true;
        if (gap() >= MIN_TWICE_YEARLY_GAP) break;
      }
    }
    if (gap() >= MIN_TWICE_YEARLY_GAP) { notes.push(`spaced: ${d.sel.task.id} ${saved.dates.join(', ')} -> ${d.dates.join(', ')}`); continue; }
    Object.assign(d, { dates: saved.dates, wins: saved.wins, anchorDates: saved.anchorDates });
    if (d.sel.task.safety) { notes.push(`spaced: ${d.sel.task.id} (safety) kept at ${d.dates.join(', ')}: its season has no room for 3 months`); continue; }
    // No room for two visits 3 months apart in this climate (Vancouver's leaf fall and snowmelt are 9 weeks apart): once a
    // year, on its first timing entry's date, so the visit kept doesn't depend on the day the guide was made.
    const keep = 0;
    for (const k of ['dates', 'offsets', 'anchorDates', 'wins', 'anchorNames'] as const) (d[k] as unknown[]) = [(d[k] as unknown[])[keep]];
    d.sel = { ...d.sel, task: { ...d.sel.task, frequency: 'yearly' } };
    d.repeat = repeatRule(d.sel.task, d.kind, d.yearlyFromSeasonal);
    notes.push(`spaced: ${d.sel.task.id} once a year here (${d.dates[0]}): its two dates can't be 3 months apart`);
  }
}

// ------------------------------------------------------------------ §4.6 flexible tasks
function placeFlexible(dated: Dated[], flexOnce: Dated[], flexYearly: Dated[], ctx: Ctx): void {
  const load = cycleLoad(dated, ctx.asOf);
  const m0 = monthIndex(ctx.asOf);
  const saturdaysOf = (mi: number) => {
    const first = saturday(`${Math.floor(mi / 12)}-${String((mi % 12) + 1).padStart(2, '0')}-01`, 1);
    return [0, 7, 14, 21].map((n) => addDays(first, n)).filter((x) => monthIndex(x) === mi && x >= ctx.asOf);
  };
  const byPriority = (a: Dated, b: Dated) => b.sel.priority - a.sel.priority || (a.sel.task.id < b.sel.task.id ? -1 : 1);
  // One-time flexible tasks: priority 4-5 in the next weeks (two per Saturday); others in the first three months.
  let slot = 0;
  const firstSat = saturday(addDays(ctx.asOf, 1), 1);
  for (const d of [...flexOnce].sort(byPriority)) {
    if (d.sel.priority >= 4) { d.dates = [addDays(firstSat, 7 * Math.floor(slot / 2))]; slot++; continue; }
    const mi = [m0, m0 + 1, m0 + 2].filter((x) => saturdaysOf(x).length).sort((a, b) => load.get(a)! - load.get(b)! || a - b)[0];
    const sats = saturdaysOf(mi);
    d.dates = [sats[Math.min(sats.length - 1, 1 + (load.get(mi)! % 3))] ?? sats[0]];
    load.set(mi, load.get(mi)! + 1);
  }
  // Flexible yearly tasks: the month with the fewest tasks in the next 12 (next month first, this month last).
  const order = [...Array(11).keys()].map((i) => m0 + 1 + i).concat([m0]);
  for (const d of [...flexYearly].sort(byPriority)) {
    const mi = order.filter((x) => saturdaysOf(x).length).sort((a, b) => load.get(a)! - load.get(b)! || order.indexOf(a) - order.indexOf(b))[0];
    const sats = saturdaysOf(mi);
    d.dates = [sats[Math.min(sats.length - 1, 1 + (load.get(mi)! % 3))] ?? sats[0]];
    load.set(mi, load.get(mi)! + 1);
  }
}

// ------------------------------------------------------------------ §6 catch-ups
function catchUps(dated: Dated[], ctx: Ctx, notes: string[]): void {
  const late: { d: Dated; last: string }[] = [];
  for (const d of dated) {
    const t = d.sel.task;
    if (d.kind !== 'anchored' || !['yearly', 'twice_yearly'].includes(t.frequency)) continue;
    const window = CATCH_UP_WINDOW[d.sel.priority] ?? 0;
    if (!window) continue;
    const timing: TaskTiming[] = Array.isArray(t.timing) ? t.timing : [t.timing];
    const lasts = timing.map((e, i) => {
      const a = e.anchor ? anchorDay(e.anchor, ctx) : null;
      return a ? lastDate(a.md, d.offsets[i] ?? e.offset_days ?? 0, ctx.asOf) : '';
    }).filter(Boolean).sort();
    const last = lasts[lasts.length - 1];
    if (!last) continue;
    const gap = d.dates.length ? daysBetween(ctx.asOf, [...d.dates].sort()[0]) : 999;
    if (daysBetween(last, ctx.asOf) <= window && gap > CATCH_UP_MIN_GAP) late.push({ d, last });
  }
  late.sort((a, b) => b.d.sel.priority - a.d.sel.priority || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || (a.d.sel.task.id < b.d.sel.task.id ? -1 : 1));
  const firstSat = saturday(addDays(ctx.asOf, 1), 1);
  late.slice(0, MAX_CATCH_UPS).forEach((x, i) => {
    x.d.catchUp = addDays(firstSat, 7 * Math.floor(i / 2));
    notes.push(`catch-up: ${x.d.sel.task.id} (missed ${x.last}) on ${x.d.catchUp}`);
  });
}

// ------------------------------------------------------------------ labels and plan entries
/**
 * The climate event each anchor names, for How often (Dapo 2026-12-03, second round): the event and its own date, never the
 * task's date. A season start or end shows its exact day ("starts May 1"); a frost, snowmelt or leaf fall shows the part
 * of the month ("mid-April"). first_frost_prep names the first frost itself.
 */
const POINT_EVENTS: Record<string, { words: string; date: string }> = {
  last_frost: { words: 'the last frost', date: 'last_frost' },
  first_frost: { words: 'the first frost', date: 'first_frost' },
  first_frost_prep: { words: 'the first frost', date: 'first_frost' },
  snowmelt: { words: 'snowmelt', date: 'snowmelt' },
  leaf_drop: { words: 'leaf fall', date: 'leaf_drop' },
};
const SEASON_EVENTS: Record<string, { season: string; edge: 'start' | 'end' }> = {
  heating_season_start: { season: 'the heating season', edge: 'start' }, heating_season_end: { season: 'the heating season', edge: 'end' },
  cooling_season_start: { season: 'the cooling season', edge: 'start' }, cooling_season_end: { season: 'the cooling season', edge: 'end' },
  humid_season_start: { season: 'the humid season', edge: 'start' }, hail_season_start: { season: 'hail season', edge: 'start' },
  hurricane_season_start: { season: 'hurricane season', edge: 'start' }, wildfire_season_start: { season: 'wildfire season', edge: 'start' },
};
/** A monthly task's seasons in plain words, for a job with more than one season. */
const SEASON_USE: Record<string, string> = { heating: 'the heat', cooling: 'the AC' };
/** "2027-04-17" or "04-17" -> "mid-April" (1st to 10th early, 11th to 20th mid, then late). */
function partOfMonth(x: string): string {
  const md = x.slice(-5), day = Number(md.slice(3, 5)), m = MONTHS[Number(md.slice(0, 2)) - 1];
  return day <= 10 ? `early ${m}` : day <= 20 ? `mid-${m}` : `late ${m}`;
}
/** "05-01" -> "May 1". */
function monthDay(md: string): string {
  return `${MONTHS[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3, 5))}`;
}

/**
 * How often, in plain words (Dapo 2026-12-03, plan 1.4.0): "Every month, April to October", "Every month while the heat or AC
 * is in use", "Yearly, after snowmelt (mid-April)", "Yearly, before hail season (starts May 1)", "Twice a year (mid-May and
 * late October)", "Every 3 years", "Once". No label joins two date ranges. A climate date that doesn't exist here, where a
 * fixed date stood in, is never named.
 */
/**
 * Labels Dapo set for two jobs whose climate anchor is only a way to place them (approval of 0.7.1, 2026-12-04):
 * window condensation is looked for on a cold winter morning, not "after the first frost"; the tornado plan is a spring
 * job, not tied to the last frost (there's no tornado season date in our data, so "every spring"). Used only while the
 * job's date falls in those months; otherwise the usual label.
 */
const SET_LABELS: Record<string, { text: string; months: number[] }> = {
  'winter-humidity-check': { text: 'Yearly, on a cold winter morning', months: [11, 12, 1, 2, 3] },
  'tornado-shelter-plan': { text: 'Every spring', months: [3, 4, 5, 6] },
};

function howOften(d: Dated, ctx: Ctx): string {
  const t = d.sel.task;
  const set = SET_LABELS[t.id];
  if (set && d.dates.length && set.months.includes(Number(d.dates[0].slice(5, 7)))) return set.text;
  if (t.frequency === 'once') return 'Once';
  if (d.kind === 'monthly') return 'Every month';
  if (d.kind === 'seasonal') {
    if (d.windows.length === 1) {
      const w = d.windows[0];
      return `Every month, ${MONTHS[Number(w.start.slice(0, 2)) - 1]} to ${MONTHS[Number(w.end.slice(0, 2)) - 1]}`;
    }
    const names = [...new Set(d.seasonNames ?? [])];
    if (names.every((n) => SEASON_USE[n])) return `Every month while ${names.map((n, i) => (i ? SEASON_USE[n].replace(/^the /, '') : SEASON_USE[n])).join(' or ')} is in use`;
    return `Every month in the ${names.join(' and ')} seasons`;
  }
  if (t.frequency === 'every_n_years') return `Every ${t.every_years} years`;
  if (d.kind === 'flexible' || !d.dates.length) return 'Yearly';
  if (t.frequency === 'twice_yearly' && d.dates.length > 1) {
    const parts = [...d.dates].sort((a, b) => (a.slice(5) < b.slice(5) ? -1 : 1)).map(partOfMonth);
    return `Twice a year (${parts.join(' and ')})`;
  }
  const name = d.anchorNames[0];
  const point = name ? POINT_EVENTS[name] : undefined, season = name ? SEASON_EVENTS[name] : undefined;
  const eventMd = point ? ctx.climate.dates[point.date] : season ? ctx.climate.dates[name!] : undefined;
  if (!eventMd || eventMd === 'none' || !d.anchorDates[0]) return `Yearly (${partOfMonth(d.dates[0])})`;
  // Where it doesn't snow (§3.8 no_snow), the snowmelt date only places the job: leave the word out, as for a fixed
  // date (§4.7; sweep, Dapo's review of c7cdd66: no snow wording where the climate doesn't have it).
  if (name === 'snowmelt' && climateKinds(ctx.climate).has('no_snow')) return `Yearly (${partOfMonth(d.dates[0])})`;
  // Where the job falls next to the event: within a week either side is "around", otherwise "before" or "after".
  // first_frost_prep's anchor is itself ahead of the first frost, so measure from the first frost.
  const year = Number(d.anchorDates[0].slice(0, 4));
  let ev = `${year}-${eventMd}`;
  if (name === 'first_frost_prep' && ev < d.anchorDates[0]) ev = `${year + 1}-${eventMd}`;
  const diff = daysBetween(ev, d.dates[0]);
  const rel = diff < -7 ? 'before' : diff > 7 ? 'after' : 'around';
  if (point) return `Yearly, ${rel} ${point.words} (${partOfMonth(eventMd)})`;
  const { season: sn, edge } = season!, day = monthDay(eventMd);
  if (edge === 'start') return rel === 'around' ? `Yearly, as ${sn} starts (${day})` : `Yearly, ${rel} ${sn} ${rel === 'after' ? 'starts ' : ''}(${rel === 'after' ? day : `starts ${day}`})`;
  return rel === 'around' ? `Yearly, as ${sn} ends (${day})` : rel === 'before' ? `Yearly, before ${sn} ends (${day})` : `Yearly, after ${sn} (ends ${day})`;
}

function monthLabel(d: Dated): string {
  if (d.kind === 'seasonal') {
    const w = d.windows[0];
    const s = MONTHS[Number(w.start.slice(0, 2)) - 1], e = MONTHS[Number(w.end.slice(0, 2)) - 1];
    return d.windows.length > 1 ? 'Monthly, in season' : `Monthly, ${s} to ${e}`;
  }
  if (d.kind === 'monthly') return 'Monthly';
  const months = [...new Set(d.dates.map((x) => Number(x.slice(5, 7)) - 1))].sort((a, b) => a - b).map((m) => MONTHS[m]);
  return months.length > 1 ? months.join(' and ') : months[0] ?? '';
}

/**
 * A task's cost shows only when a source backs the figure itself: one of its sources lists `cost` in a claim's fields
 * (Dapo's review of 495c0c3, C1). No task has one yet, so task costs come back one by one as each is sourced.
 */
export function costSourced(t: Task): boolean {
  return (t.sources as any[]).some((x) => (x.supports ?? []).some((p: any) => (p.fields ?? []).some((f: string) => /^cost\b/.test(f))));
}

function base(s: Selected, data: Data, currency: 'CAD' | 'USD') {
  const t = s.task;
  return {
    id: t.id, title: t.title, category: t.category, category_label: data.vocab.categories[t.category], why: t.why,
    how: s.how, how_short: t.how_short, minutes: t.minutes, who: t.who as PlanTask['who'],
    cost: t.cost && costSourced(t) ? { low: t.cost[currency][0], high: t.cost[currency][1], currency, label: t.cost.label, estimate: t.cost.estimate } : null,
    priority: s.priority, safety: t.safety, condo_note: null,
    sources: (t.sources as any[]).map((x) => ({ publisher: x.publisher, title: x.title, url: x.url })),
    task_url: null,
  };
}

export function toPlanTask(d: Dated, data: Data, currency: 'CAD' | 'USD'): PlanTask {
  const t = d.sel.task;
  return {
    ...base(d.sel, data, currency),
    frequency: (d.yearlyFromSeasonal ? 'yearly' : t.frequency) as PlanTask['frequency'], every_years: t.every_years ?? null, repeat_rule: d.repeat,
    plan_dates: d.dates.slice(0, 2), catch_up_date: d.catchUp,
    season_windows: d.windows, due_month_label: d.monthLabel, how_often: d.howOften,
  };
}

export function toAfterStorm(s: Selected, data: Data, currency: 'CAD' | 'USD'): AfterStormTask {
  return { ...base(s, data, currency), event: s.event! };
}

export function sortTasks(tasks: PlanTask[]): PlanTask[] {
  const first = (t: PlanTask) => t.catch_up_date ?? t.plan_dates[0];
  return [...tasks].sort((a, b) => (first(a) < first(b) ? -1 : first(a) > first(b) ? 1 : 0) || b.priority - a.priority || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
}
