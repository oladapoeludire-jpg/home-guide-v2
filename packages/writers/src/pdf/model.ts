// The PDF's document model: the plan turned into pages and blocks (docs/writer-pdf.md). Pure: reads only the plan and
// its two small inputs (notes, links). No clock, network or randomness, so the same plan always gives the same model.
import { assertPlanVersion, type Plan, type PlanTask } from '@homeguide/plan';

export interface Notes {
  welcome: string; months: Record<string, string>; /** places with no frost and no heating season (Dapo 2026-12-03) */ months_no_frost?: Record<string, string>;
  /** condo lines, with and without a balcony (Dapo's review of 495c0c3); "11_no_frost" replaces the no-frost line */
  months_condo?: Record<string, string>; months_condo_no_balcony?: Record<string, string>;
}

/** The month's opening line: the no-frost version where the home has no frost and no heating season (or, where it doesn't snow, for a line about snow), else the usual one. */
export function monthNote(notes: Notes, plan: Plan, month: number): string {
  const hs = plan.climate.dates.heating_season_start;
  const warm = plan.climate.frost_group === 'never' && (!hs || hs === 'none');
  const usual = notes.months[String(month)] ?? '';
  // Where it doesn't snow (it never freezes, or no snow or ice dam risk is listed, as in Houston), a line that mentions
  // snow or meltwater takes its no-frost version too (sweep, Dapo's review of c7cdd66).
  const risks = new Set([...plan.climate.flags, ...plan.climate.unknown_flags].map((f) => f.name));
  const snowless = plan.climate.frost_group === 'never' || (!risks.has('heavy_snow') && !risks.has('ice_dam_risk'));
  const swap = warm || (snowless && /\b(snow\w*|meltwater)\b/i.test(usual));
  const noFrost = swap ? notes.months_no_frost?.[String(month)] : undefined;
  // A condo: a line about the unit, the balcony (if it has one) and the board instead of the outside of a house.
  if (plan.home.home_type === 'condo') {
    const set = plan.home.answers.has_balcony === true ? notes.months_condo : notes.months_condo_no_balcony;
    const condo = set?.[noFrost ? `${month}_no_frost` : String(month)];
    if (condo) return condo;
  }
  return noFrost ?? usual;
}
export interface Links { site: string; token: string }

export type Mark = 'safety' | 'overdue' | null;
export type Block =
  | { t: 'text'; text: string; style?: 'lead' | 'note' | 'small' }
  | { t: 'heading'; text: string }
  | { t: 'list'; items: { text: string; meta?: string; marks: Mark[] }[] }
  | { t: 'task'; title: string; badge: string | null; why: string; steps: string[]; doBy: string | null; time: string; who: string;
      cost: string | null; watch: string | null; marks: Mark[]; blank?: string | null }
  | { t: 'stepGrid'; items: { title: string; steps: string[] }[]; fills: { title: string; items: string[] } | null }
  | { t: 'cover'; name: string; place: string; home: string; made: string; tagline: string }
  | { t: 'howto'; items: string[] }
  | { t: 'systems'; rows: SystemRow[] }
  | { t: 'timeline'; rows: TimelineRow[] }
  | { t: 'tiles'; items: { label: string; confirmed: boolean }[] }
  | { t: 'fills'; items: { label: string; value: string | null }[]; dense?: boolean }
  | { t: 'note'; lead: string; text: string }
  | { t: 'table'; head: string[]; rows: string[][]; widths: number[] }
  | { t: 'fill'; label: string }
  | { t: 'box'; title: string; items: string[] }
  | { t: 'qr'; url: string | null; caption: string };

/** One What's coming row. status is the printed word; action says what to do. */
export interface SystemRow { name: string; installed: string; estimated: boolean; life: string; status: string; action: string | null; cost: string }
/** One Your climate row: a season bar (start to end, may wrap over New Year) or a single date (end null). MMDD as "MM-DD". */
export interface TimelineRow { label: string; start: string; end: string | null; text: string }
/** big: larger body text (every page except Start here and the month pages, Dapo 2026-12-02). */
export interface Page { kind: string; title: string; subtitle?: string; footer: string; big?: boolean; blocks: Block[] }
/** header: the line on the right of every page's top bar (Sample-pdf-2.html), e.g. "Dana's home plan · Calgary, AB · Detached, built 1980–99" */
export interface PdfModel { title: string; header: string; pages: Page[] }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const day = (s: string) => `${MON[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}`;
const full = (s: string) => `${MONTHS[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}, ${s.slice(0, 4)}`;
const mmdd = (s: string) => `${MON[Number(s.slice(0, 2)) - 1]} ${Number(s.slice(3, 5))}`;
const addDays = (s: string, n: number) => {
  const d = new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)) + n));
  return d.toISOString().slice(0, 10);
};
const money = (n: number, _cur: string) => `$${n.toLocaleString('en-CA')}`;

const HOME_TYPE: Record<string, string> = { detached: 'Detached house', townhouse: 'Townhouse', condo: 'Condo', mobile: 'Mobile home' };
const YEAR_BUILT: Record<string, string> = {
  before_1950: 'built before 1950', '1950_79': 'built 1950–79', '1980_99': 'built 1980–99', '2000_14': 'built 2000–14',
  '2015_plus': 'built 2015 or later', not_sure: 'year built not sure',
};
const EVENT: Record<string, string> = {
  freeze_warning: 'When a freeze warning is issued', after_freeze: 'After the freeze passes', flood: 'After a flood',
  heavy_snow: 'After heavy snow', heavy_rain: 'After heavy rain', power_outage: 'During a power outage',
  hailstorm: 'After a hailstorm', wildfire_smoke: "When there's wildfire smoke", high_wind: 'When a wind or hurricane warning is issued',
};
const MERGED_ALARMS = 'Check you have enough smoke and CO alarms, and test them';

const TRACK = 'Done one? Add it to the Service log in your home maintenance tracker.';
const GUIDE = 'Dave Says Fix It · Home maintenance guide';

export function taskMeta(t: { minutes: number[]; who: string; cost: PlanTask['cost'] }): { time: string; who: string; cost: string | null } {
  const [lo, hi] = t.minutes;
  const time = lo === hi ? `${lo} min` : `${lo}–${hi} min`;
  const cost = t.cost ? `${money(t.cost.low, t.cost.currency)}–${money(t.cost.high, t.cost.currency)} ${t.cost.currency} ${t.cost.label}${t.cost.estimate ? ' (estimate)' : ''}` : null;
  return { time, who: t.who, cost };
}

/** The badge on a task card (Sample-pdf-2.html): overdue first, then how it repeats. */
export function badge(t: PlanTask | null, overdue: boolean, context: 'next30' | 'month', date: string | null, asOf: string): string | null {
  if (overdue) return 'PAST ITS USUAL DATE';
  if (!t) return null;
  if (isRepeating(t)) return 'MONTHLY';
  if (context === 'next30') return date && date.slice(0, 7) === asOf.slice(0, 7) ? 'THIS MONTH' : 'NEXT MONTH';
  const r = t.repeat_rule;
  if (r === 'One time') return 'ONE TIME';
  if (t.frequency === 'twice_yearly') return 'TWICE A YEAR';
  const n = /every (\d+) years/.exec(r)?.[1] ?? (/^Every (\d+) days$/.exec(r) && Number(/^Every (\d+) days$/.exec(r)![1]) > 365 ? String(Number(/^Every (\d+) days$/.exec(r)![1]) / 365) : null);
  return n ? `EVERY ${n} YEARS` : 'YEARLY';
}

function card(t: PlanTask, date: string | null, overdue: boolean, context: 'next30' | 'month', asOf: string, override?: { title: string }): Block {
  const m = taskMeta(t);
  return {
    t: 'task', title: override?.title ?? t.title, badge: badge(t, overdue, context, date, asOf), why: t.why,
    steps: context === 'month' ? t.how_short : [], doBy: date ? day(date) : null, time: m.time, who: m.who, cost: m.cost,
    watch: t.task_url, marks: [overdue ? 'overdue' : null, t.safety ? 'safety' : null].filter(Boolean) as Mark[],
  };
}

const isRepeating = (t: PlanTask) => t.repeat_rule.endsWith('every 30 days') || t.repeat_rule === 'Every 30 days';

// ------------------------------------------------------------------ Next 30 days (engine-spec §7.1)
export interface Next30Line { text: string; date: string; overdue: boolean; safety: boolean; ids: string[] }

/** The next 30 days from `from` (the plan's start by default): the PDF's first page, and the welcome email's Start with. */
export function next30(plan: Plan, from?: string): Next30Line[] {
  const start = from ?? plan.meta.as_of, end = addDays(start, 30);
  type Occ = { t: PlanTask; date: string; overdue: boolean };
  const occ: Occ[] = [];
  for (const t of plan.tasks) {
    if (t.catch_up_date && t.catch_up_date >= start && t.catch_up_date <= end) occ.push({ t, date: t.catch_up_date, overdue: true });
    const first = t.plan_dates.find((d) => d >= start && d <= end);
    if (first) occ.push({ t, date: first, overdue: false });
  }
  // One line for the two alarm tasks when they share a date (Dapo 2026-12-02)
  const lines: Next30Line[] = [];
  const used = new Set<Occ>();
  for (const o of occ) {
    if (used.has(o)) continue;
    if (o.t.id === 'alarm-coverage-check' || o.t.id === 'alarm-test-monthly') {
      const other = occ.find((x) => !used.has(x) && x !== o && x.date === o.date && (x.t.id === 'alarm-coverage-check' || x.t.id === 'alarm-test-monthly') && x.t.id !== o.t.id);
      if (other) {
        used.add(o); used.add(other);
        lines.push({ text: MERGED_ALARMS, date: o.date, overdue: o.overdue || other.overdue, safety: true, ids: [o.t.id, other.t.id].sort(), });
        continue;
      }
    }
    used.add(o);
    lines.push({ text: o.t.title, date: o.date, overdue: o.overdue, safety: o.t.safety, ids: [o.t.id] });
  }
  const prio = (l: Next30Line) => Math.max(...l.ids.map((id) => plan.tasks.find((t) => t.id === id)!.priority));
  lines.sort((a, b) => Number(b.overdue) - Number(a.overdue) || prio(b) - prio(a) || Number(b.safety) - Number(a.safety)
    || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || (a.text < b.text ? -1 : a.text > b.text ? 1 : 0));
  return lines.slice(0, 5);
}

// ------------------------------------------------------------------ local events for month pages
export function localEvents(plan: Plan, month: string): string[] {
  const d = plan.climate.dates;
  const flags = new Set([...plan.climate.flags, ...plan.climate.unknown_flags].map((f) => f.name));
  const ev: [string, string | null | undefined, boolean][] = [
    ['Snowmelt around', d.snowmelt, d.snowmelt !== d.last_frost],
    ['Last frost around', d.last_frost, true],
    ['Hail season starts', d.hail_season_start, flags.has('hail_prone')],
    ['Wildfire season starts', d.wildfire_season_start, flags.has('wildfire_risk')],
    ['Hurricane season starts', d.hurricane_season_start, flags.has('hurricane_prone')],
    ['Cooling season starts around', d.cooling_season_start, true],
    ['Humid season starts around', d.humid_season_start, d.humid_season_start !== d.cooling_season_start && flags.has('high_humidity')],
    ['Cooling season ends around', d.cooling_season_end, true],
    ['First frost around', d.first_frost, true],
    ['Heating season starts around', d.heating_season_start, true],
    ['Heating season ends around', d.heating_season_end, true],
    ['Leaves fall around', d.leaf_drop, d.first_frost !== 'none'],
  ];
  return ev.filter(([, v, ok]) => ok && v && v !== 'none' && v.slice(0, 2) === month)
    .sort((a, b) => (a[1]! < b[1]! ? -1 : 1))
    .map(([label, v]) => `${label} ${mmdd(v!)}`);
}

// ------------------------------------------------------------------ pages
function cover(plan: Plan, notes: Notes, links: Links | null): Page {
  const h = plan.home;
  return {
    kind: 'cover', title: "Your home's plan", footer: GUIDE, big: true, blocks: [
      { t: 'cover', name: h.first_name ? `${h.first_name}'s home` : 'Your home', place: h.place_name.text.replace(/^near /, 'Near ').replace(/^in /, 'In '),
        home: `${HOME_TYPE[h.home_type]}, ${YEAR_BUILT[h.year_built]}`, made: `Plan made ${full(plan.meta.as_of)}`, tagline: 'Built for your house and your climate.' },
      { t: 'heading', text: 'How to use this guide' },
      { t: 'howto', items: [
        'Start with the next 30 days on the next page.',
        'Do the Know your home jobs once, now, so you know where everything is.',
        'Each month page lists that month\'s jobs. Any day that week is fine.',
        'When you do a job, add it to the Service log in your home maintenance tracker. It works out the next date for you.',
        'Keep the If something goes wrong page by your main water shutoff.',
      ] },
      { t: 'text', text: notes.welcome },
      { t: 'qr', url: links ? `${links.site.replace(/\/$/, '')}/g/${links.token}` : null,
        caption: links ? 'Scan for your plan on your phone' : 'Your phone plan link comes by email' },
    ],
  };
}

function startHere(plan: Plan, _notes: Notes): Page {
  const lines = next30(plan);
  const blocks: Block[] = [
    { t: 'text', text: 'The five jobs that matter most for your home right now. Do these first.', style: 'lead' },
    { t: 'note', lead: 'Already done one of these?', text: 'Skip it, and add it to the Service log in your tracker. That sets the next due date for you.' },
  ];
  for (const l of lines) {
    const t = plan.tasks.find((x) => x.id === l.ids[0])!;
    blocks.push(card(t, l.date, l.overdue, 'next30', plan.meta.as_of, l.ids.length > 1 ? { title: l.text } : undefined));
  }
  return { kind: 'start', title: 'Start here: your next 30 days', footer: TRACK, blocks };
}

/** Watch and Plan to replace say what to do (Dapo 2026-12-02): "Plan to replace around <year>–<year>. Start budgeting." */
export function systemAction(s: Plan['systems'][number], asOfYear: number): string | null {
  if (s.status !== 'Watch' && s.status !== 'Plan to replace') return null;
  if (s.plan_year === null || s.life_low === null) return 'Start budgeting for a replacement.';
  const lo = s.plan_year + s.life_low, hi = s.life_high === null ? null : s.plan_year + s.life_high;
  if ((hi ?? lo) < asOfYear) return 'Past its typical life. Plan to replace soon. Start budgeting.';
  const from = Math.max(lo, asOfYear);
  return hi === null || hi === from ? `Plan to replace around ${from}. Start budgeting.` : `Plan to replace around ${from}–${hi}. Start budgeting.`;
}

function whatsComing(plan: Plan): Page {
  const y = Number(plan.meta.as_of.slice(0, 4));
  const rows: SystemRow[] = plan.systems.map((s) => {
    const c = s.cost;
    const cost = !c ? '—' : c.low === null ? (c.note ?? '—') : `$${c.low.toLocaleString('en-CA')}–$${c.high!.toLocaleString('en-CA')}${c.open_ended ? '+' : ''} ${c.currency}${c.note ? `, ${c.note}` : ''}`;
    const estimated = s.plan_source === 'Estimated from year built';
    return {
      name: s.label, installed: s.plan_year === null ? '—' : String(s.plan_year), estimated, life: s.life_text ?? '—',
      status: (s.status ?? (s.status_text ? 'Check' : '—')).toUpperCase(), action: s.status ? systemAction(s, y) : s.status_text, cost,
    };
  });
  const tips = plan.systems.filter((s) => s.tip).map((s) => `${s.label.split(':')[0]}: ${s.tip}`);
  return {
    kind: 'coming', title: "What's coming", footer: GUIDE, big: true, blocks: [
      { t: 'text', text: 'Your big systems compared with their typical life, so a replacement never takes you by surprise.', style: 'lead' },
      { t: 'systems', rows },
      ...(tips.length ? [{ t: 'heading' as const, text: 'Find the real age' }, { t: 'list' as const, items: tips.map((x) => ({ text: x, marks: [] as Mark[] })) }] : []),
      { t: 'text', text: 'Costs are rough ranges, not quotes. Get a quote from a licensed pro before you budget.', style: 'note' },
    ],
  };
}

const real = (v: string | null | undefined): v is string => !!v && v !== 'none';

/** The local seasons as rows for the year timeline. */
export function climateTimeline(plan: Plan): TimelineRow[] {
  const d = plan.climate.dates, c = plan.climate;
  const flags = new Set([...c.flags, ...c.unknown_flags].map((f) => f.name));
  const rows: TimelineRow[] = [];
  const bar = (label: string, a?: string | null, b?: string | null) => { if (real(a) && real(b)) rows.push({ label, start: a, end: b, text: `${mmdd(a)} to ${mmdd(b)}` }); };
  const dot = (label: string, a?: string | null) => { if (real(a)) rows.push({ label, start: a, end: null, text: `around ${mmdd(a)}` }); };
  bar('Heating season', d.heating_season_start, d.heating_season_end);
  bar('Cooling season', d.cooling_season_start, d.cooling_season_end);
  if (c.frost_group === 'regular') bar('Frost-free season', d.last_frost, d.first_frost);
  if (real(d.snowmelt) && d.snowmelt !== d.last_frost) dot('Snowmelt', d.snowmelt);
  if (real(d.leaf_drop) && d.first_frost !== 'none') dot('Leaves fall', d.leaf_drop);
  if (flags.has('hail_prone')) dot('Hail season starts', d.hail_season_start);
  if (flags.has('wildfire_risk')) dot('Wildfire season starts', d.wildfire_season_start);
  if (flags.has('hurricane_prone')) dot('Hurricane season starts', d.hurricane_season_start);
  return rows.map((r) => (r.label.endsWith('starts') ? { ...r, text: mmdd(r.start) } : r));
}

function yourClimate(plan: Plan): Page {
  const c = plan.climate;
  const notes: string[] = [];
  if (c.frost_group === 'never') notes.push("Frost doesn't happen here, so spring and fall jobs use fixed dates.");
  else if (c.frost_group === 'some_years') notes.push('Frost comes in some years only. Freeze jobs are on the After a storm page, for when a freeze warning is issued.');
  else if (c.frost_estimated) notes.push('Frost dates are estimated from nearby stations.');
  if (!real(c.dates.heating_season_start)) notes.push('No regular heating season here.');
  if (c.confidence !== 'normal') notes.push('Climate records near you are thin, so these dates are less certain.');
  return {
    kind: 'climate', title: 'Your climate', footer: GUIDE, big: true, blocks: [
      { t: 'text', text: `What your plan is built around, for your area (${plan.home.place_name.text}).`, style: 'lead' },
      { t: 'heading', text: 'Your year' },
      { t: 'timeline', rows: climateTimeline(plan) },
      ...notes.map((x) => ({ t: 'text' as const, text: x, style: 'note' as const })),
      { t: 'heading', text: 'Risks your plan covers' },
      { t: 'tiles', items: [...c.flags.map((f) => ({ label: f.label, confirmed: true })), ...c.unknown_flags.map((f) => ({ label: f.label, confirmed: false }))] },
      ...(c.unknown_flags.length ? [{ t: 'text' as const, text: `Marked "Not confirmed": we couldn't confirm ${c.unknown_flags.map((f) => f.label.toLowerCase()).join(' or ')} here, so the jobs for ${c.unknown_flags.length > 1 ? 'them' : 'it'} are included to be safe.`, style: 'note' as const }] : []),
    ],
  };
}

const KNOW_FOOTER = 'Do these once, now. Then add them to your Service log.';
const EMERGENCY_FOOTER = 'Print this page and keep it by your main water shutoff.';

/** Know your home (Dapo 2026-12-02): one-time find, label and test jobs, styled like the month cards. */
function knowYourHome(plan: Plan): Page {
  const items = plan.checklist?.items ?? [];
  const blocks: Block[] = [
    { t: 'text', text: 'Do these once, now. Each takes a few minutes, and in an emergency you\'ll know exactly where to go.', style: 'lead' },
  ];
  for (const it of items) {
    blocks.push({
      t: 'task', title: it.title, badge: 'DO ONCE, NOW', why: it.note, steps: it.steps ?? [], doBy: null, time: `${it.minutes} min`, who: it.who ?? 'DIY',
      cost: null, watch: null, marks: it.safety ? ['safety'] : [], blank: it.blank ?? null,
    });
  }
  return { kind: 'know', title: 'Know your home', footer: KNOW_FOOTER, big: true, blocks };
}

/** If something goes wrong (Dapo 2026-12-02): the plan's sourced steps, where things are, and who to call. */
function ifSomethingGoesWrong(plan: Plan): Page {
  const e = plan.emergency;
  const steps = (e.if_this_happens ?? []).map((x) => ({ title: x.title, steps: x.steps }));   // 1.2.0 plans have none
  const where = e.shutoffs.map((s) => s.label.replace(/^Propane, (Canada|US)$/, 'Propane tank valve'));
  // Who to call: compact write-in lines (911 pre-filled), so the page prints on one sheet.
  const calls: { label: string; value: string | null }[] = [];
  for (const c of e.who_to_call) {
    calls.push({ label: c.label.replace(/ \(with (the|a) .*\)$/, ''), value: c.number });
    for (const x of c.extra_blanks) if (x !== 'Name') calls.push({ label: c.id === 'neighbour' && x === 'Phone' ? "Neighbour's phone" : c.id === 'insurer' && x === 'Policy number' ? 'Insurance policy number' : x, value: null });
  }
  // Six or more cards (gas and propane both shown, when the gas type is "not sure"): a tighter layout keeps it on one sheet.
  const compact = steps.length >= 6;
  const blocks: Block[] = compact
    ? [{ t: 'stepGrid', items: steps, fills: null }, { t: 'heading', text: 'Where things are, and who to call' },
       { t: 'fills', items: [...where.map((label) => ({ label, value: null })), ...calls], dense: true }]
    : [{ t: 'text', text: 'Find what\'s happening below, and follow its steps in order.', style: 'lead' },
       { t: 'stepGrid', items: steps, fills: { title: 'Where things are', items: where } },
       { t: 'heading', text: 'Who to call' }, { t: 'fills', items: calls }];
  return { kind: 'emergency', title: 'If something goes wrong', footer: EMERGENCY_FOOTER, big: true, blocks };
}

function monthPages(plan: Plan, notes: Notes, links: Links | null): Page[] {
  const pages: Page[] = [];
  const y0 = Number(plan.meta.as_of.slice(0, 4)), m0 = Number(plan.meta.as_of.slice(5, 7)) - 1;
  for (let k = 0; k < 12; k++) {
    const y = y0 + Math.floor((m0 + k) / 12), m = (m0 + k) % 12;
    const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
    const inMonth = (s: string) => s.startsWith(ym);
    const rows: { date: string; t: PlanTask; overdue: boolean }[] = [];
    for (const t of plan.tasks) {
      if (isRepeating(t)) continue;
      for (const d of t.plan_dates) if (inMonth(d)) rows.push({ date: d, t, overdue: false });
      if (t.catch_up_date && inMonth(t.catch_up_date)) rows.push({ date: t.catch_up_date, t, overdue: true });
    }
    rows.sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || b.t.priority - a.t.priority || (a.t.title < b.t.title ? -1 : 1));
    const monthly = plan.tasks.filter(isRepeating).filter((t) => !t.season_windows.length || t.season_windows.some((w) => monthInWindow(m + 1, w.start, w.end)));
    const events = localEvents(plan, String(m + 1).padStart(2, '0'));
    const blocks: Block[] = [{ t: 'text', text: monthNote(notes, plan, m + 1), style: 'lead' }];
    if (monthly.length) blocks.push({ t: 'box', title: 'Every month', items: monthly.map((t) => `${t.title}${t.safety ? ' (Safety)' : ''}`) });
    if (!rows.length) blocks.push({ t: 'text', text: 'No dated jobs this month. Keep up with the monthly checks.', style: 'note' });
    for (const r of rows) blocks.push(card(r.t, r.date, r.overdue, 'month', plan.meta.as_of));
    blocks.push({ t: 'qr', url: links ? `${links.site.replace(/\/$/, '')}/g/${links.token}/${ym}` : null,
      caption: links ? "Scan for this month's jobs and videos" : 'Your monthly page link comes by email' });
    pages.push({ kind: 'month', title: `${MONTHS[m]} ${y}`, subtitle: events.join(' · ') || undefined, footer: TRACK, blocks });
  }
  return pages;
}

function monthInWindow(month: number, start: string, end: string): boolean {
  const s = Number(start.slice(0, 2)), e = Number(end.slice(0, 2));
  return s <= e ? month >= s && month <= e : month >= s || month <= e;
}

function afterStorm(plan: Plan): Page {
  const groups = new Map<string, typeof plan.after_storm>();
  for (const t of plan.after_storm) groups.set(t.event, [...(groups.get(t.event) ?? []), t]);
  const order = ['freeze_warning', 'after_freeze', 'flood', 'heavy_rain', 'heavy_snow', 'hailstorm', 'high_wind', 'power_outage', 'wildfire_smoke'];
  const blocks: Block[] = [{ t: 'text', text: "These jobs have no date. Do them when the weather calls for it.", style: 'lead' }];
  for (const ev of [...groups.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b))) {
    // No hurricane risk (flag off, not unknown): "high wind", as the engine's job title (Dapo's review of 495c0c3, C3).
    const hurricane = [...plan.climate.flags, ...plan.climate.unknown_flags].some((f) => f.name === 'hurricane_prone');
    blocks.push({ t: 'heading', text: ev === 'high_wind' && !hurricane ? 'When a high wind warning is issued' : EVENT[ev] ?? ev });
    for (const t of groups.get(ev)!) {
      const m = taskMeta(t);
      blocks.push({ t: 'task', title: t.title, badge: null, why: t.why, steps: t.how_short, doBy: null, time: m.time, who: m.who, cost: m.cost, watch: t.task_url, marks: t.safety ? ['safety'] : [] });
    }
  }
  return { kind: 'storm', title: 'After a storm', footer: GUIDE, big: true, blocks };
}

function credits(plan: Plan): Page {
  return {
    kind: 'credits', title: 'Notes and credits', footer: GUIDE, big: true, blocks: [
      { t: 'heading', text: 'Good to know' },
      { t: 'list', items: [
        { text: 'Costs are rough ranges, not quotes. Get a quote from a licensed pro before you budget.', marks: [] },
        { text: 'Jobs on gas, electrical panels and roofs are for a licensed pro.', marks: [] },
        { text: 'Safety steps in this guide follow published advice from governments, utilities and safety organizations.', marks: [] },
      ] },
      { t: 'heading', text: 'Credits' },
      ...plan.credits.map((c) => ({ t: 'text' as const, text: c.text })),
      { t: 'heading', text: 'Your plan' },
      { t: 'text', text: `Plan made ${full(plan.meta.as_of)} · plan format ${plan.meta.plan_version} · engine ${plan.meta.engine_version} · data ${plan.meta.data_version}`, style: 'small' },
    ],
  };
}

export function buildPdfModel(plan: Plan, notes: Notes, links: Links | null): PdfModel {
  assertPlanVersion(plan);
  // Page order: Dapo 2026-12-02.
  const pages: Page[] = [cover(plan, notes, links), startHere(plan, notes), knowYourHome(plan), whatsComing(plan), yourClimate(plan),
    ...monthPages(plan, notes, links), afterStorm(plan), ifSomethingGoesWrong(plan), credits(plan)];
  const h = plan.home;
  const header = `${h.first_name ? `${h.first_name}'s` : 'Your'} home plan · ${h.place_name.text.replace(/^(near|in) /, '')} · ${HOME_TYPE[h.home_type].replace(' house', '')}, ${YEAR_BUILT[h.year_built]}`;
  return { title: `${h.first_name ? `${h.first_name}'s` : 'Your'} home maintenance guide`, header, pages };
}
