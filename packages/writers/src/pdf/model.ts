// The PDF's document model: the plan turned into pages and blocks (docs/writer-pdf.md). Pure: reads only the plan and
// its two small inputs (notes, links). No clock, network or randomness, so the same plan always gives the same model.
import { assertPlanVersion, type Plan, type PlanTask } from '@homeguide/plan';

export interface Notes { welcome: string; months: Record<string, string> }
export interface Links { site: string; token: string }

export type Mark = 'safety' | 'overdue' | null;
export type Block =
  | { t: 'text'; text: string; style?: 'lead' | 'note' | 'small' }
  | { t: 'heading'; text: string }
  | { t: 'list'; items: { text: string; meta?: string; marks: Mark[] }[] }
  | { t: 'task'; title: string; badge: string | null; why: string; steps: string[]; doBy: string | null; time: string; who: string;
      cost: string | null; watch: string | null; marks: Mark[] }
  | { t: 'note'; lead: string; text: string }
  | { t: 'table'; head: string[]; rows: string[][]; widths: number[] }
  | { t: 'fill'; label: string }
  | { t: 'box'; title: string; items: string[] }
  | { t: 'qr'; url: string | null; caption: string };

export interface Page { kind: string; title: string; subtitle?: string; footer: string; blocks: Block[] }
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

const TRACK = 'Track these in your sheet.';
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

export function next30(plan: Plan): Next30Line[] {
  const start = plan.meta.as_of, end = addDays(start, 30);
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
function cover(plan: Plan, notes: Notes): Page {
  const h = plan.home;
  return {
    kind: 'cover', title: 'Your home maintenance guide', footer: GUIDE, blocks: [
      { t: 'text', text: h.first_name ? `${h.first_name}'s home` : 'Your home', style: 'lead' },
      { t: 'text', text: h.place_name.text.replace(/^near /, 'Near ').replace(/^in /, 'In ') },
      { t: 'text', text: `${HOME_TYPE[h.home_type]}, ${YEAR_BUILT[h.year_built]}` },
      { t: 'text', text: `Plan made ${full(plan.meta.as_of)}`, style: 'small' },
      { t: 'heading', text: 'How to use this guide' },
      { t: 'text', text: notes.welcome },
      { t: 'list', items: [
        { text: 'Start with the next 30 days on the next page. Each month page then lists that month\'s jobs.', marks: [] },
        { text: 'Dates fall on Saturdays, but any day that week is fine.', marks: [] },
        { text: 'Add the calendar file to your phone so reminders come to you.', marks: [] },
        { text: 'Mark jobs done in your sheet. It works out the next date for you.', marks: [] },
        { text: 'Safety jobs are marked Safety. Jobs past their usual date are marked in orange.', marks: [] },
      ] },
    ],
  };
}

function startHere(plan: Plan, _notes: Notes): Page {
  const lines = next30(plan);
  const blocks: Block[] = [
    { t: 'text', text: 'The five jobs that matter most for your home right now. Do these first.', style: 'lead' },
    { t: 'note', lead: 'Already done one of these?', text: 'Skip it, and mark it done in your sheet. That sets the next due date for you.' },
  ];
  for (const l of lines) {
    const t = plan.tasks.find((x) => x.id === l.ids[0])!;
    blocks.push(card(t, l.date, l.overdue, 'next30', plan.meta.as_of, l.ids.length > 1 ? { title: l.text } : undefined));
  }
  return { kind: 'start', title: 'Start here: your next 30 days', footer: TRACK, blocks };
}

function whatsComing(plan: Plan): Page {
  const rows = plan.systems.map((s) => {
    const c = s.cost;
    const cost = !c ? '—' : c.low === null ? (c.note ?? '—') : `$${c.low.toLocaleString('en-CA')}–$${c.high!.toLocaleString('en-CA')}${c.open_ended ? '+' : ''} ${c.currency}${c.note ? `, ${c.note}` : ''}`;
    const installed = s.plan_year === null ? '—' : `${s.plan_year}${s.plan_source === 'Estimated from year built' ? ' (estimated)' : ''}`;
    return [s.label, installed, s.life_text ?? '—', s.status ?? s.status_text ?? '—', cost];
  });
  const tips = plan.systems.filter((s) => s.tip).map((s) => `${s.label.split(':')[0]}: ${s.tip}`);
  return {
    kind: 'coming', title: "What's coming", footer: GUIDE, blocks: [
      { t: 'text', text: 'Your big systems compared with their typical life. Estimated years are our best guess from when the home was built.', style: 'lead' },
      { t: 'table', head: ['System', 'Installed', 'Typical life', 'Status', 'Replacement cost'], rows, widths: [24, 17, 14, 16, 29] },
      ...(tips.length ? [{ t: 'heading' as const, text: 'Find the real age' }, { t: 'list' as const, items: tips.map((x) => ({ text: x, marks: [] as Mark[] })) }] : []),
      { t: 'text', text: 'Costs are rough ranges, not quotes. Get a quote from a licensed pro before you budget.', style: 'note' },
    ],
  };
}

function yourClimate(plan: Plan): Page {
  const c = plan.climate, d = c.dates;
  const dates: string[] = [];
  if (c.frost_group === 'never') dates.push("Frost doesn't happen here, so spring and fall jobs use fixed dates.");
  else if (c.frost_group === 'some_years') dates.push('Frost comes in some years only. Freeze jobs are on the After a storm page, for when a freeze warning is issued.');
  else if (d.last_frost && d.first_frost && d.last_frost !== 'none') dates.push(`Last frost around ${mmdd(d.last_frost)}, first frost around ${mmdd(d.first_frost)}${c.frost_estimated ? ' (estimated from nearby stations)' : ''}.`);
  if (d.heating_season_start && d.heating_season_start !== 'none') dates.push(`Heating season: ${mmdd(d.heating_season_start)} to ${mmdd(d.heating_season_end!)}.`);
  else dates.push('No regular heating season here.');
  if (d.cooling_season_start && d.cooling_season_start !== 'none') dates.push(`Cooling season: ${mmdd(d.cooling_season_start)} to ${mmdd(d.cooling_season_end!)}.`);
  if (d.snowmelt && d.snowmelt !== 'none' && d.snowmelt !== d.last_frost) dates.push(`Snowmelt around ${mmdd(d.snowmelt)}.`);
  return {
    kind: 'climate', title: 'Your climate', footer: GUIDE, blocks: [
      { t: 'text', text: `What your plan is built around, for your area (${plan.home.place_name.text}).`, style: 'lead' },
      { t: 'heading', text: 'Risks your plan covers' },
      { t: 'list', items: c.flags.map((f) => ({ text: f.label, marks: [] })) },
      ...(c.unknown_flags.length ? [{ t: 'text' as const, text: `We couldn't confirm ${c.unknown_flags.map((f) => f.label.toLowerCase()).join(' or ')} here, so the jobs for ${c.unknown_flags.length > 1 ? 'them' : 'it'} are included.`, style: 'note' as const }] : []),
      { t: 'heading', text: 'Your local seasons' },
      { t: 'list', items: dates.map((x) => ({ text: x, marks: [] })) },
      ...(c.confidence !== 'normal' ? [{ t: 'text' as const, text: 'Climate records near you are thin, so these dates are less certain.', style: 'note' as const }] : []),
    ],
  };
}

function firstFive(plan: Plan): Page {
  const e = plan.emergency;
  const blocks: Block[] = [{ t: 'text', text: 'Find these now, before you need them. Write where each one is.', style: 'lead' }];
  for (const s of e.shutoffs) {
    blocks.push({ t: 'heading', text: s.label }, { t: 'fill', label: 'Where it is' }, { t: 'text', text: s.how }, { t: 'text', text: `Where to look: ${s.where_to_look}`, style: 'note' });
  }
  blocks.push({ t: 'heading', text: 'Who to call' }, {
    t: 'table', head: ['Who', 'Number', 'Where to find it'], widths: [34, 30, 36],
    rows: e.who_to_call.map((c) => [c.label.replace(/ \(with the .*\)$/, ''), c.number ?? '', c.where_to_find ?? '']),
  });
  blocks.push({ t: 'text', text: `Your trades (names and numbers go on the Contractors tab of your Sheet): ${e.trades.join(', ')}.`, style: 'note' });
  return { kind: 'first5', title: 'First five minutes', subtitle: 'Shutoffs and who to call', footer: 'Keep this page near your main water shutoff.', blocks };
}

function checklist(plan: Plan): Page | null {
  const c = plan.checklist;
  if (!c) return null;
  return {
    kind: 'checklist', title: c.title, footer: TRACK, blocks: [
      { t: 'text', text: c.title === 'First 90 days' ? 'One-time jobs for your first months in the home.' : "One-time jobs worth doing if they haven't been done yet.", style: 'lead' },
      { t: 'list', items: c.items.map((i) => ({ text: `${i.title}. ${i.note}`, meta: `${i.minutes} min`, marks: i.safety ? ['safety'] as Mark[] : [] })) },
    ],
  };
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
    const blocks: Block[] = [{ t: 'text', text: notes.months[String(m + 1)], style: 'lead' }];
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
    blocks.push({ t: 'heading', text: EVENT[ev] ?? ev });
    for (const t of groups.get(ev)!) {
      const m = taskMeta(t);
      blocks.push({ t: 'task', title: t.title, badge: null, why: t.why, steps: t.how_short, doBy: null, time: m.time, who: m.who, cost: m.cost, watch: t.task_url, marks: t.safety ? ['safety'] : [] });
    }
  }
  return { kind: 'storm', title: 'After a storm', footer: GUIDE, blocks };
}

function credits(plan: Plan): Page {
  return {
    kind: 'credits', title: 'Notes and credits', footer: GUIDE, blocks: [
      ...plan.credits.map((c) => ({ t: 'text' as const, text: c.text, style: 'small' as const })),
      { t: 'text', text: 'Costs are rough ranges, not quotes. Safety jobs for gas, electrical panels and roofs are for a licensed pro.', style: 'small' },
      { t: 'text', text: `Plan made ${full(plan.meta.as_of)} · plan format ${plan.meta.plan_version} · engine ${plan.meta.engine_version} · data ${plan.meta.data_version}`, style: 'small' },
    ],
  };
}

export function buildPdfModel(plan: Plan, notes: Notes, links: Links | null): PdfModel {
  assertPlanVersion(plan);
  const pages = [cover(plan, notes), startHere(plan, notes), whatsComing(plan), yourClimate(plan), firstFive(plan), checklist(plan), ...monthPages(plan, notes, links), afterStorm(plan), credits(plan)]
    .filter((p): p is Page => p !== null);
  const h = plan.home;
  const header = `${h.first_name ? `${h.first_name}'s` : 'Your'} home plan · ${h.place_name.text.replace(/^(near|in) /, '')} · ${HOME_TYPE[h.home_type].replace(' house', '')}, ${YEAR_BUILT[h.year_built]}`;
  return { title: `${h.first_name ? `${h.first_name}'s` : 'Your'} home maintenance guide`, header, pages };
}
