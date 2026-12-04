// Stage 3: My home / What's coming rows (systems with ages, status and costs) and Emergency rows. Pure.
// Rules: docs/worksheet-spec.md (Tab 3, Tab 4, Tab 6) and docs/engine-spec.md §9–§10.
import type { Call, IfThisHappens, PlanSystem, Shutoff } from '@homeguide/plan';
import type { Data } from '../data/types.ts';
import { allHold } from '../data/conditions.ts';
import { conditionTri, type Answers } from './derive.ts';

const AGE_MID: Record<string, number> = { under_5: 2.5, '5_10': 7.5, '10_15': 12.5, over_15: 17.5 };
const YEAR_MID: Record<string, number> = { before_1950: 1940, '1950_79': 1965, '1980_99': 1990, '2000_14': 2007, '2015_plus': 2019 };
const ROW_LABEL: Record<PlanSystem['row'], string> = { roof: 'Roof', heating: 'Heating', water_heater: 'Water heater', air_conditioning: 'Air conditioning', sump_pump: 'Sump pump' };
const NO_FIGURE = 'No typical life on record. Ask a pro at your next service.';
const ROOF_NOT_SURE = 'Find out your roof type to see its expected life.';   // Dapo 2026-12-02
/** Nearest whole year, halves rounded down (Dapo 2026-12-02: 2014.5 -> 2014, so status errs toward an earlier warning). */
const roundHalfDown = (x: number) => Math.ceil(x - 0.5);

type Sys = Data['systems']['systems'][number];

/** "Asphalt shingle roof" -> "asphalt shingle", "Gas tank water heater" -> "gas tank", "Central AC" -> "central AC". */
function lowerFirst(s: string): string {
  const t = s.replace(/ (roof|water heater)$/i, '');
  return t.slice(0, 1).toLowerCase() + t.slice(1);
}

function findSystem(data: Data, row: string, a: Answers): Sys | undefined {
  return data.systems.systems.find((s) => s.row === row && s.conditions.every((c) => conditionTri(c, a) === true));
}

function costFor(data: Data, sys: Sys | undefined, country: string, currency: 'CAD' | 'USD'): PlanSystem['cost'] {
  const key = sys?.cost_system as string | null | undefined;
  if (!key) return null;
  const e = data.costs.entries.find((x) => x.system === key && x.country === country && (x.role === 'primary' || x.role === 'gap_fill'));
  if (!e) return null;
  return {
    low: (e.pdf_low as number | null) ?? null,
    high: (e.pdf_high as number | null) ?? null,
    open_ended: Boolean(e.pdf_open_ended),
    currency,
    note: (e.pdf_note as string | null) ?? null,
  };
}

function row(data: Data, rowId: PlanSystem['row'], sys: Sys | undefined, typeLabel: string, ageAnswer: string | null,
  a: Answers, year: number, country: string, currency: 'CAD' | 'USD'): PlanSystem {
  const low = sys?.life_low ?? null, high = sys?.life_high ?? null;
  let planYear: number | null = null, source: PlanSystem['plan_source'] = null, watch = false;
  if (ageAnswer && AGE_MID[ageAnswer] !== undefined) {
    planYear = roundHalfDown(year - AGE_MID[ageAnswer]);
    source = 'From your answers';
  } else if (low !== null) {
    // Not asked or "not sure" (PRODUCT §6.1, old engine; worksheet spec Tab 3)
    const built = YEAR_MID[a.year_built as string];
    if (built !== undefined && year - built < low) planYear = built;
    else {
      planYear = roundHalfDown(year - (high !== null ? (low + high) / 4 : low / 2));
      watch = true;
    }
    source = 'Estimated from year built';
  }
  let status: PlanSystem['status'] = null;
  if (low !== null && planYear !== null) {
    const age = year - planYear;
    // Age only (Dapo 2026-12-03): OK below the low end, Watch from low to high, Plan to replace past the high end.
    // An estimated age never sets Watch by itself.
    status = high !== null && age > high ? 'Plan to replace' : age >= low ? 'Watch' : 'OK';
  }
  return {
    row: rowId,
    system_id: sys?.id ?? `${rowId}_not_sure`,
    label: typeLabel ? `${ROW_LABEL[rowId]}: ${typeLabel}` : ROW_LABEL[rowId],
    plan_year: planYear,
    plan_source: source,
    life_low: low,
    life_high: high,
    life_text: sys?.life_text ?? null,
    watch_at_least: watch,
    status,
    status_text: low === null ? (sys ? NO_FIGURE : ROOF_NOT_SURE) : null,
    tip: source === 'Estimated from year built' ? (sys?.tip as string | null | undefined) ?? null : null,
    cost: costFor(data, sys, country, currency),
  };
}

export function buildSystems(data: Data, a: Answers, asOf: string, country: string, currency: 'CAD' | 'USD'): PlanSystem[] {
  const year = Number(asOf.slice(0, 4));
  const out: PlanSystem[] = [];
  // Roof: any home except a condo (decided)
  if (a.home_type !== 'condo') {
    const sys = findSystem(data, 'roof', a);
    out.push(row(data, 'roof', sys, sys ? lowerFirst(sys.name) : 'type not sure', a.roof_age as string, a, year, country, currency));
  }
  // Heating: when the type is known
  const ht = a.heating_type as string;
  if (ht && ht !== 'not_sure' && ht !== 'other') {
    const sys = findSystem(data, 'heating', a);
    if (sys) out.push(row(data, 'heating', sys, lowerFirst(sys.name), a.heating_age as string, a, year, country, currency));
  }
  // Water heater: when the type is known
  const wh = a.water_heater_type as string;
  if (wh && wh !== 'not_sure') {
    const sys = findSystem(data, 'water_heater', a);
    if (sys) out.push(row(data, 'water_heater', sys, lowerFirst(sys.name), a.water_heater_age as string, a, year, country, currency));
  }
  // Air conditioning: central AC, or a heat pump or mini-split that only cools (not the heating unit). No age question.
  const ct = a.cooling_type as string;
  if (ct === 'central_ac' || ((ct === 'heat_pump' || ct === 'mini_split') && ht !== ct)) {
    const sys = ct === 'central_ac' ? findSystem(data, 'air_conditioning', a) : data.systems.systems.find((s) => s.id === ct);
    if (sys) out.push(row(data, 'air_conditioning', sys, lowerFirst(sys.name), null, a, year, country, currency));
  }
  // Sump pump: when the home has one. No age question.
  if (a.has_sump_pump === true) {
    const sys = findSystem(data, 'sump_pump', a);
    if (sys) out.push(row(data, 'sump_pump', sys, '', null, a, year, country, currency));
  }
  // A row without a sourced typical life is left out until it's sourced, as with the baseboard (Dapo's review of 495c0c3,
  // C2): in-floor heating, wood stove, heat pump water heater and "Roof: type not sure" today.
  return out.filter((r) => r.life_text);
}

// ------------------------------------------------------------------ emergency (worksheet spec Tab 4 and Tab 6)
export function buildEmergency(data: Data, a: Answers): { shutoffs: Shutoff[]; who_to_call: Call[]; trades: string[]; if_this_happens: IfThisHappens[] } {
  const E = data.emergency;
  const src = new Map(E.sources.map((s) => [s.id, { publisher: s.publisher as string, title: s.title as string, url: s.url as string }]));
  const shows = (conds: string[]) => conds.every((c) => conditionTri(c, a) === true);
  const shutoffs = E.shutoffs.filter((r) => shows(r.shows_when)).map((r) => ({
    id: r.id,
    label: r.label,
    how: r.how,
    where_to_look: r.where_to_look_condo && r.where_to_look_condo_when && allHold(r.where_to_look_condo_when, a as Record<string, string | boolean>)
      ? `${r.where_to_look} ${r.where_to_look_condo}` : r.where_to_look,
    sources: r.sources.map((s) => src.get(s.id)!),
  }));
  const who = E.who_to_call.filter((r) => shows(r.shows_when)).map((r) => ({
    id: r.id, label: r.label, number: r.number, where_to_find: r.where_to_find, extra_blanks: r.extra_blanks,
  }));
  const trades = E.trades.filter((t) => shows(t.shows_when)).map((t) => t.trade);
  return { shutoffs, who_to_call: who, trades, if_this_happens: ifThisHappens(data, a, shutoffs) };
}

/** If something goes wrong (plan 1.3.0): gas or propane first, word for word from the shown row, then the steps file in its order. */
function ifThisHappens(data: Data, a: Answers, shutoffs: Shutoff[]): IfThisHappens[] {
  const out: IfThisHappens[] = [];
  for (const s of shutoffs) {
    if (s.id !== 'gas' && !s.id.startsWith('propane')) continue;
    const propane = s.id.startsWith('propane');
    // The row's own words, one sentence per step. Propane rows open with "If you smell propane:", which becomes the title.
    const text = propane ? s.how.replace(/^If you smell propane: (.)/, (_m, c: string) => c.toUpperCase()) : s.how;
    out.push({ id: s.id, title: propane ? 'If you smell propane' : 'If you smell gas', steps: text.split(/(?<=\.)\s+/), sources: s.sources });
  }
  const shows = (conds: string[]) => conds.every((c) => conditionTri(c, a) === true);
  for (const it of data.emergencySteps.items.filter((x) => shows(x.shows_when))) {
    out.push({ id: it.id, title: it.title, steps: it.steps, sources: it.sources.map((s) => ({ publisher: s.publisher as string, title: s.title as string, url: s.url as string })) });
  }
  return out;
}
