// The sweep's checks (Dapo's review of c7cdd66). Each check reads one home's plan and what the writers make from it (PDF,
// tracker, calendar, emails) and reports what breaks a rule in the brief or docs/engine-spec.md. The checks are written
// from the rules, not from the engine's code, so they catch the engine and the writers disagreeing with the rules.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan, PlanTask } from '../../plan/src/index.ts';
import { buildPlan } from '../../core/src/engine/buildPlan.ts';
import { costSourced } from '../../core/src/engine/tasks.ts';
import { fillAnswers } from '../../core/src/answers/answers.ts';
import { loadData, REPO_DATA_DIR } from '../../core/src/data/load.ts';
import type { Data } from '../../core/src/data/types.ts';
import { buildPdfModel, renderPdf, type Notes } from '../../writers/src/pdf/index.ts';
import { pdfText } from '../../writers/scripts/pdf-text.ts';
import { buildWorkbook } from '../../writers/src/sheet/index.ts';
import { writeIcs, icsEvents, inSeason } from '../../writers/src/ics/index.ts';
import { monthlyEmail, monthJobs, welcomeEmail, MONTHLY_MAX, SENDER, type EmailLinks } from '../../writers/src/email/index.ts';
import { planPage, planMonths, monthRows, type PageLinks } from '../../writers/src/page/index.ts';
import { next30 } from '../../writers/src/pdf/model.ts';
import type { SweepHome } from './homes.ts';

export interface Failure { home: string; check: string; where: string; detail: string }

const REPO = join(REPO_DATA_DIR, '..');
let cached: Data | null = null;
export const data = (): Data => (cached ??= loadData(REPO_DATA_DIR));
const notes: Notes = JSON.parse(readFileSync(join(REPO, 'data', 'notes.json'), 'utf8'));
const SITE = 'https://davesaysfixit.test';
const pdfLinks = { site: SITE, token: 'sample' };
export const EMAIL_LINKS: EmailLinks = {
  site: SITE, token: 'tok', pdf: `${SITE}/f/guide.pdf`, ics: `${SITE}/f/cal.ics`, sheetCopy: 'https://docs.google.com/spreadsheets/d/X/copy',
  xlsx: `${SITE}/f/home-maintenance-tracker.xlsx`, unsubscribeAll: `${SITE}/u/tok?all=1`, unsubscribeThis: `${SITE}/u/tok?list=monthly`,
};
const PAGE_LINKS: PageLinks = { site: SITE, token: 'tok', pdf: EMAIL_LINKS.pdf, ics: EMAIL_LINKS.ics, sheetCopy: EMAIL_LINKS.sheetCopy, xlsx: EMAIL_LINKS.xlsx };
const VIDEO_HOSTS = ['www.youtube.com', 'youtube.com', 'youtu.be'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Everything the writers make for one home, ready to check. */
export interface Outputs {
  home: SweepHome; plan: Plan; filled: Record<string, string | boolean>;
  pdfPages: string[]; modelPages: ReturnType<typeof buildPdfModel>['pages'];
  sheet: Record<string, string[][]>; ics: string;
  emails: { ym: string; subject: string; text: string; html: string }[]; welcome: { subject: string; text: string; html: string };
  /** The phone plan page, opened on the plan's start date (ym null) and at each email's month (/g/<token>/YYYY-MM). */
  pages: { ym: string | null; html: string }[];
}

export async function makeOutputs(home: SweepHome): Promise<Outputs> {
  const plan = buildPlan(home.answers, data(), home.as_of) as unknown as Plan;
  const filled = fillAnswers(home.answers, data());
  const model = buildPdfModel(plan, notes, pdfLinks);
  const pdfPages = await pdfText(new Uint8Array(await renderPdf(model)));
  const wb = await buildWorkbook(plan, { today: home.as_of });
  const sheet: Record<string, string[][]> = {};
  wb.eachSheet((ws) => {
    const rows: string[][] = [];
    ws.eachRow((row) => {
      const vals: string[] = [];
      row.eachCell((c) => {
        const v = c.value as unknown;
        if (v == null) return;
        if (typeof v === 'object' && v && 'formula' in v) { const r = (v as { result?: unknown }).result; if (r != null && typeof r !== 'object') vals.push(String(r)); return; }
        if (typeof v === 'object' && v && 'richText' in v) { vals.push((v as { richText: { text: string }[] }).richText.map((x) => x.text).join('')); return; }
        if (typeof v === 'object' && v && 'text' in v) { vals.push(String((v as { text: string }).text)); return; }
        if (v instanceof Date) { vals.push(v.toISOString().slice(0, 10)); return; }
        vals.push(String(v));
      });
      rows.push(vals);
    });
    sheet[ws.name] = rows;
  });
  const ics = writeIcs(plan);
  const emails = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(`${home.as_of.slice(0, 7)}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + i);
    const ym = d.toISOString().slice(0, 7);
    emails.push({ ym, ...monthlyEmail(plan, ym, notes, EMAIL_LINKS, SENDER) });
  }
  const welcome = welcomeEmail(plan, notes, EMAIL_LINKS, SENDER);
  const pages = [null, ...emails.map((e) => e.ym)].map((ym) => ({ ym, html: planPage(plan, notes, PAGE_LINKS, { today: home.as_of, month: ym ?? undefined }) }));
  return { home, plan, filled, pdfPages, modelPages: model.pages, sheet, ics, emails, welcome, pages };
}

// ------------------------------------------------------------------------------------------------ helpers

const flagSet = (p: Plan) => new Set(p.climate.flags.map((f) => f.name));
const unknownSet = (p: Plan) => new Set(p.climate.unknown_flags.map((f) => f.name));
/** A risk the plan covers: listed, or not confirmed (an unknown flag counts as yes, engine-spec §3.3). */
const hasRisk = (p: Plan, f: string) => flagSet(p).has(f) || unknownSet(p).has(f);
const none = (v: string | null | undefined) => !v || v === 'none';

/** The words a task puts in front of the buyer: title, steps and short steps (not the "why", which explains in general terms). */
const taskWords = (t: { title: string; how: string[]; how_short: string[]; cost?: { label: string } | null }) => [t.title, ...t.how, ...t.how_short, ...(t.cost ? [`Cost: ${t.cost.label}`] : [])].join('\n');

/** Text a home's outputs show, by output, for the wording checks. */
function outputTexts(o: Outputs): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const t of o.plan.tasks) out.push({ where: `plan task ${t.id}`, text: [taskWords(t), t.why, t.how_often].join('\n') });
  for (const t of o.plan.after_storm) out.push({ where: `plan after-storm ${t.id}`, text: [taskWords(t), t.why].join('\n') });
  o.pdfPages.forEach((p, i) => out.push({ where: `PDF page ${i + 1}`, text: p }));
  for (const [name, rows] of Object.entries(o.sheet)) out.push({ where: `tracker ${name}`, text: rows.map((r) => r.join(' | ')).join('\n') });
  out.push({ where: 'calendar', text: unfoldIcs(o.ics) });
  for (const e of o.emails) out.push({ where: `email ${e.ym}`, text: `${e.subject}\n${e.text}` });
  out.push({ where: 'welcome email', text: `${o.welcome.subject}\n${o.welcome.text}` });
  out.push({ where: 'plan page', text: pageText(o.pages[0].html) });
  return out;
}

/** The words a plan page shows: no CSS or script, one line per block, entities decoded. */
export const pageText = (html: string) => html.replace(/<(style|script)>[\s\S]*?<\/\1>/g, '').replace(/<\/(p|li|h\d|summary|span|div|a|b|ol|ul|details|section|header|footer)>/g, '\n')
  .replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');

const unfoldIcs = (s: string) => s.replace(/\r\n[ \t]/g, '').replace(/\\n/g, '\n').replace(/\\([,;\\])/g, '$1');

/** Lines of `text` that match `re`, minus the ones `allow` explains. */
function hits(text: string, re: RegExp, allow: RegExp[] = []): string[] {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    let l = line;
    for (const a of allow) l = l.replace(a, ' ');
    if (re.test(l)) out.push(line.trim().slice(0, 160));
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ 1. climate fit

/**
 * Wording a climate must have before an output may use it. Each entry: the words, when the climate has them, and the
 * phrases that use the words for something else (a freezer, a coil that ices up whatever the weather).
 */
export const CLIMATE_WORDS: { name: string; re: RegExp; ok: (p: Plan) => boolean; allow?: RegExp[] }[] = [
  {
    name: 'frost, freeze or ice wording where it never freezes', ok: (p) => p.climate.frost_group !== 'never',
    re: /\b(frost\w*|freez\w*|thaw\w*|ice|icy|icicles?|de-?icer|ice dams?|sleet|antifreeze)\b/i,
    allow: [/\bfreezers?\b/gi, /freeze the indoor coil/gi, /Freeze-thaw cycles/g, /Hard freezes/g, /Frost-free season/g, /ice maker/gi, /\bice (cubes?|machine)\b/gi,
      // The climate page says so on purpose.
      /Frost doesn't happen here, so spring and fall jobs use fixed dates\./g],
  },
  {
    name: 'snow or meltwater wording where it does not snow', ok: (p) => p.climate.frost_group !== 'never' && hasRisk(p, 'heavy_snow'),
    re: /\b(snow\w*|meltwater|shovels?|plough\w*|plow\w*)\b/i, allow: [/Heavy snow/g],
  },
  { name: 'ice dam wording without the ice dam risk', ok: (p) => hasRisk(p, 'ice_dam_risk'), re: /\bice dams?\b/i, allow: [/Ice dams/g] },
  { name: 'heating-season wording where there is no heating season', ok: (p) => !none(p.climate.dates.heating_season_start), re: /\b(regular )?heating season\b/i, allow: [/No regular heating season here\./g] },
  { name: 'hurricane wording without the hurricane risk', ok: (p) => hasRisk(p, 'hurricane_prone'), re: /\b(hurricanes?|tropical storms?)\b/i },
  { name: 'tornado wording without the tornado risk', ok: (p) => hasRisk(p, 'tornado_prone'), re: /\btornado\w*\b/i },
  { name: 'hail wording without the hail risk', ok: (p) => hasRisk(p, 'hail_prone'), re: /\bhail\w*\b/i },
  // Smoke steps stay for everyone (engine-spec §3.5); defensible space and embers only where wildfire is a risk.
  { name: 'wildfire wording without the wildfire risk', ok: (p) => hasRisk(p, 'wildfire_risk'), re: /\b(defensible space|embers?|wildfire season)\b/i },
];

/** After-storm events and the climate each needs (engine-spec §3.4, §3.6). Flood, wind, outage and smoke are for everyone. */
export const EVENT_NEEDS: Record<string, (p: Plan) => boolean> = {
  heavy_snow: (p) => hasRisk(p, 'heavy_snow'),
  heavy_rain: (p) => hasRisk(p, 'heavy_rain') || hasRisk(p, 'flood_prone'),
  hailstorm: (p) => hasRisk(p, 'hail_prone'),
  freeze_warning: (p) => p.climate.frost_group === 'some_years' || (p.climate.frost_group !== 'never'),
  after_freeze: (p) => p.climate.frost_group === 'some_years',
  flood: () => true, high_wind: () => true, power_outage: () => true, wildfire_smoke: () => true,
};

function climateFit(o: Outputs, f: Failure[]) {
  const p = o.plan, add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'climate fit', where, detail });
  for (const w of CLIMATE_WORDS) {
    if (w.ok(p)) continue;
    for (const x of outputTexts(o)) for (const line of hits(x.text, w.re, w.allow)) add(x.where, `${w.name}: "${line}"`);
  }
  // Jobs: every task's climate_requires holds (engine-spec §3.3), checked against the data, not the engine's selection.
  const byId = new Map(data().tasks.flatMap((x) => x.tasks).map((t) => [t.id, t]));
  for (const t of [...p.tasks, ...p.after_storm]) {
    const d = byId.get(t.id);
    // Freezes some years: the freeze-only jobs become "when a freeze warning is issued" items (engine-spec §3.4).
    if ('event' in t && (t.event === 'freeze_warning' || t.event === 'after_freeze') && p.climate.frost_group === 'some_years') continue;
    for (const req of d?.climate_requires ?? []) if (!req.split('|').some((x: string) => hasRisk(p, x))) add(`plan ${t.id}`, `job needs ${req}, which this climate doesn't have`);
  }
  for (const t of p.after_storm) {
    const need = EVENT_NEEDS[t.event];
    if (!need) add(`plan after-storm ${t.id}`, `unknown event ${t.event}`);
    else if (!need(p)) add(`plan after-storm ${t.id}`, `After a storm event "${t.event}" where that risk doesn't apply`);
  }
}

// ------------------------------------------------------------------------------------------------ 2. home fit

type Tri = boolean | null;
/**
 * Words that name a part of the home or a system, and the answer that says the home has it. A job may use the words only
 * when the answer says yes, or, for a safety job, when the answer is "not sure" (engine-spec §3.1a).
 */
export const HOME_WORDS: { name: string; re: RegExp; has: (a: Record<string, string | boolean>) => Tri; allow?: RegExp[] }[] = [
  { name: 'furnace', re: /\bfurnace\b/i, has: (a) => tri(a, 'heating_type', ['gas_furnace', 'oil_furnace', 'electric_furnace']) || (a.has_forced_air === true ? true : tri(a, 'heating_type', ['gas_furnace', 'oil_furnace', 'electric_furnace'])) },
  { name: 'boiler', re: /\bboiler\b/i, has: (a) => tri(a, 'heating_type', ['boiler']) },
  { name: 'heat pump', re: /\bheat pump\b/i, has: (a) => anyTri([tri(a, 'heating_type', ['heat_pump', 'mini_split']), tri(a, 'cooling_type', ['heat_pump', 'mini_split']), tri(a, 'water_heater_type', ['heat_pump'])]) },
  { name: 'air conditioner', re: /\b(air condition\w*|central AC|the AC|window AC|AC unit)\b/i, has: (a) => notTri(tri(a, 'cooling_type', ['none'])) },
  { name: 'septic system', re: /\bseptic\b/i, has: (a) => tri(a, 'sewer', ['septic']) },
  { name: 'well', re: /\b(private well|your well|well water|well pump|well cap)\b/i, has: (a) => tri(a, 'water_source', ['well']) },
  { name: 'pool', re: /\b(the|your|a) pool\b|\bpool (water|cover|pump|filter|gate|fence)\b/i, has: (a) => b(a, 'has_pool') },
  { name: 'hot tub', re: /\bhot tub\b/i, has: (a) => b(a, 'has_hot_tub') },
  { name: 'sump pump', re: /\bsump\b/i, has: (a) => b(a, 'has_sump_pump') },
  { name: 'backwater valve', re: /\bbackwater valve\b/i, has: (a) => b(a, 'has_backwater_valve') },
  { name: 'window wells', re: /\bwindow wells?\b/i, has: (a) => b(a, 'has_window_wells') },
  { name: 'dishwasher', re: /\bdishwasher\b/i, has: (a) => b(a, 'has_dishwasher') },
  { name: 'dryer', re: /\bdryer\b/i, has: (a) => b(a, 'has_dryer') },
  { name: 'garbage disposal', re: /\bdisposal\b/i, has: (a) => b(a, 'has_disposal') },
  { name: 'chimney', re: /\bchimney\b/i, has: (a) => anyTri([b(a, 'has_chimney'), b(a, 'has_wood_fireplace'), b(a, 'has_wood_stove'), tri(a, 'heating_type', ['wood_stove'])]) },
  { name: 'wood stove', re: /\bwood stove\b/i, has: (a) => anyTri([b(a, 'has_wood_stove'), tri(a, 'heating_type', ['wood_stove'])]) },
  { name: 'gas fireplace', re: /\bgas fireplace\b/i, has: (a) => b(a, 'has_gas_fireplace') },
  { name: 'propane', re: /\bpropane\b/i, has: (a) => tri(a, 'gas_fuel', ['propane']) },
  { name: 'oil tank', re: /\boil tank\b/i, has: (a) => anyTri([tri(a, 'heating_type', ['oil_furnace']), tri(a, 'boiler_fuel', ['oil'])]) },
  { name: 'humidifier', re: /\b(?<!de)humidifier\b/i, has: (a) => b(a, 'has_humidifier') },
  { name: 'radon system', re: /\bradon (system|fan|mitigation system)\b/i, has: (a) => b(a, 'has_radon_system') },
  { name: 'skylights', re: /\bskylights?\b/i, has: (a) => b(a, 'has_skylights') },
  { name: 'garage', re: /\bgarage\b/i, has: (a) => b(a, 'has_garage') },
  { name: 'deck', re: /\bdeck\b/i, has: (a) => b(a, 'has_deck') },
  { name: 'patio', re: /\bpatio\b/i, has: (a) => b(a, 'has_patio') },
  { name: 'pergola', re: /\bpergola\b/i, has: (a) => b(a, 'has_pergola') },
  { name: 'lawn', re: /\blawn\b/i, has: (a) => b(a, 'has_lawn') },
  { name: 'lawn sprinklers', re: /\b(sprinkler system|irrigation|sprinkler heads?|sprinkler lines?)\b/i, has: (a) => b(a, 'has_sprinklers') },
  { name: 'fence', re: /\bfence\b/i, has: (a) => b(a, 'has_fence') },
  { name: 'shed', re: /\b(the|your|a) shed\b/i, has: (a) => b(a, 'has_shed') },
  { name: 'retaining wall', re: /\bretaining walls?\b/i, has: (a) => b(a, 'has_retaining_wall') },
  { name: 'gutters', re: /\b(gutters?|downspouts?)\b/i, has: (a) => b(a, 'has_gutters') },
  { name: 'crawl space', re: /\bcrawl ?space\b/i, has: (a) => tri(a, 'foundation', ['crawlspace']) },
  { name: 'basement', re: /\bbasement\b/i, has: (a) => tri(a, 'foundation', ['finished_basement', 'unfinished_basement']) },
  { name: 'attic', re: /\battic\b/i, has: (a) => b(a, 'has_attic') },
  { name: 'outdoor tap', re: /\b(outdoor taps?|outdoor faucets?|hose bibb?s?)\b/i, has: (a) => b(a, 'has_outdoor_tap') },
  // Driveway is never asked: "not sure" shows the general driveway job to every house (decision 4); condos have none.
  { name: 'driveway', re: /\bdriveway\b/i, has: (a) => a.driveway_material !== 'none' },
];
/** Extra words for condos (Dapo's review of c7cdd66): a condo has no roof, yard or outside walls of its own unless its answers say so. */
export const CONDO_WORDS: { name: string; re: RegExp; has: (a: Record<string, string | boolean>) => Tri }[] = [
  { name: 'roof', re: /\broof\b/i, has: () => false },
  { name: 'yard', re: /\b(yard|grading|landscap\w*)\b/i, has: (a) => b(a, 'has_lawn') },
  { name: 'exterior', re: /\b(siding|soffits?|fascia)\b/i, has: () => false },
  // Dapo, review of c7cdd66: condos drop the de-icer and shovel steps from winter supplies.
  { name: 'de-icer or shovels', re: /\b(de-?icer|shovels?)\b/i, has: () => false },
];

/** The words sit in a list of three or more things ("gutters, downspouts, siding and the AC fins"). */
function inList(line: string, re: RegExp): boolean {
  const m = new RegExp(re.source, 'i').exec(line);
  if (!m) return false;
  const around = line.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60);
  return (around.match(/,/g) ?? []).length >= 2;
}

let answered: Record<string, unknown> = {};
function tri(a: Record<string, string | boolean>, k: string, yes: string[]): Tri {
  const given = answered[k];
  if (given === undefined || given === null || given === 'not_sure') {
    // Not asked or not sure: a default rule or hidden value may still settle it (driveway, outdoor tap, attic, foundation).
    if (k in a && a[k] !== 'not_sure' && (given === undefined) && DEFAULTED.has(k)) return yes.includes(String(a[k]));
    return null;
  }
  return yes.includes(String(given));
}
/** Yes/no questions have no "not sure": a blank takes the question's default, which is the answer. */
function b(a: Record<string, string | boolean>, k: string): Tri {
  return typeof a[k] === 'boolean' ? (a[k] as boolean) : null;
}
/** Keys the engine settles without asking (never-asked defaults, derived keys, condo hidden values). */
const DEFAULTED = new Set(['foundation']);
const anyTri = (xs: Tri[]): Tri => (xs.includes(true) ? true : xs.includes(null) ? null : false);
const notTri = (x: Tri): Tri => (x === null ? null : !x);

/**
 * Wording reviewed in the sweep and kept: it names a part only as an option, an example or a condition ("if you have gas
 * or a garage", "a basement or storm shelter, or else..."), so it reads right in a home without that part.
 */
export const OPTIONAL_WORDING: { task: string; re: RegExp }[] = [
  { task: 'foundation-crack-check', re: /any exposed basement or crawl space walls/ },
  { task: 'humid-season-humidity-check', re: /in the basement or lowest floor/ },
  { task: 'humid-season-humidity-check', re: /Run the AC or a dehumidifier/ },
  { task: 'tornado-shelter-plan', re: /a basement or storm shelter, or else/ },
  { task: 'alarm-coverage-check', re: /if you have gas or a garage/ },
  { task: 'range-hood-filter', re: /dishwasher if the manual allows/ },
  { task: 'range-hood-filter', re: /or run through the dishwasher/ },
  { task: 'winter-humidity-check', re: /lower any humidifier setting/ },
  { task: 'grill-safety-check', re: /deck railings/ },
  { task: 'outdoor-furniture-store', re: /deck box/ },
  { task: 'wildfire-smoke-actions', re: /furnace or AC fan/ },
  { task: 'heating-vents-clear', re: /any chimney or vent cap/ },
  { task: 'wh-gas-vent-check', re: /to the chimney or wall/ },
  { task: 'spring-melt-condo-check', re: /downspouts near your unit/ },
  { task: 'spring-melt-condo-check', re: /downspouts aimed at the building near your unit/ },
  { task: 'spring-melt-condo-check', re: /near window wells?/ },
  { task: 'hail-season-prep', re: /condo corporation covers roof and siding damage/ },
  { task: 'hail-season-prep', re: /Check your deductible and who covers roof and siding/ },
  { task: 'porch-check', re: /porch ceiling and roof edge/ },
  { task: 'pool-safety-check', re: /Check the fence has no gaps/ },
  { task: 'pool-safety-check', re: /the gate closes and latches on its own and the fence has no gaps/ },
  { task: 'septic-drainfield-care', re: /downspout water off it/ },
  { task: 'septic-drainfield-care', re: /point downspouts and sump discharge/ },
  { task: 'wildfire-defensible-space', re: /roof, gutters/ },
  { task: 'wildfire-defensible-space', re: /under the deck/ },
  { task: 'wildfire-defensible-space', re: /propane tanks/ },
  { task: 'pipe-insulate', re: /cold spots like the garage or crawl space/ },
  { task: 'spring-melt-prep', re: /window wells and basement doors/ },
  { task: 'basement-egress-check', re: /window well or ground outside/ },
  { task: 'fall-leaf-cleanup', re: /street drains, window wells/ },
  { task: 'hvac-filter-check', re: /furnace or air handler/ },
  { task: 'condensate-line-flush', re: /furnace or air handler/ },
  { task: 'flat-roof-inspect', re: /Check scuppers, downspouts and ceilings/ },
];

/** The month notes a home's PDF and emails show (the line under each month's title). */
function monthNotes(o: Outputs): { where: string; text: string }[] {
  // The plan page's This month note, opened at each month.
  const page = o.pages.filter((x) => x.ym).map((x) => {
    const sec = x.html.slice(x.html.indexOf('<section id="this-month">'));
    const at = sec.indexOf('<p class="lead">');
    return { where: `plan page ${x.ym} note`, text: pageText(sec.slice(at, sec.indexOf('</p>', at) + 4)) };
  });
  return [...page, ...o.modelPages.filter((x) => x.kind === 'month').map((m) => ({ where: `PDF ${m.title} note`, text: m.blocks.find((b) => b.t === 'text')?.t === 'text' ? (m.blocks.find((b) => b.t === 'text') as { text: string }).text : '' }))];
}

function homeFit(o: Outputs, f: Failure[]) {
  const a = o.plan.home.answers as Record<string, string | boolean>;
  answered = { ...o.home.answers };
  if (a.home_type === 'condo') answered.foundation = answered.foundation ?? 'none';
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'home fit', where, detail });
  const rules = [...HOME_WORDS, ...(a.home_type === 'condo' ? CONDO_WORDS : [])];
  for (const t of [...o.plan.tasks, ...o.plan.after_storm]) {
    const words = taskWords(t);
    for (const r of rules) {
      if (!r.re.test(words)) continue;
      const has = r.has(a);
      if (has === true) continue;
      if (has === null && t.safety) continue;
      // A line that names the part only in a list of places to look ("the garage, crawl space, attic"), or as one of two
      // choices next to a part the home has ("the basement or crawl space"), isn't a job for a missing part.
      const lines = words.split('\n').map((l) => OPTIONAL_WORDING.filter((o) => o.task === t.id).reduce((x, o) => x.replace(o.re, ' '), l)).filter((l) => r.re.test(l) && !inList(l, r.re) && !rules.some((o) => o !== r && o.has(a) === true && o.re.test(l)));
      if (!lines.length) continue;
      const line = lines[0];
      add(`plan ${'event' in t ? 'after-storm ' : ''}${t.id}`, `${r.name} ${has === null ? 'not known (and not a safety job)' : 'not in this home'}: "${line.slice(0, 140)}"`);
    }
  }
  // Know your home (the checklist): the same words.
  for (const c of o.plan.checklist?.items ?? []) {
    for (const r of rules) {
      const line = [c.title, ...c.steps].find((l) => r.re.test(l) && !inList(l, r.re));
      if (!line || r.has(a) === true || (r.has(a) === null && c.safety)) continue;
      add(`checklist ${c.id}`, `${r.name} ${r.has(a) === null ? 'not known' : 'not in this home'}: "${line.slice(0, 140)}"`);
    }
  }
  // A condo's month notes: no roof, yard, gutter or outside jobs (Dapo's review of c7cdd66).
  if (a.home_type === 'condo') {
    for (const n of monthNotes(o)) if (/\b(gutters?|yard|outside of your home|outside jobs|outdoor season)\b/i.test(n.text)) add(n.where, `condo month note about the outside of a house: "${n.text}"`);
    if (a.has_balcony !== true) for (const n of monthNotes(o)) if (/balcon/i.test(n.text)) add(n.where, `condo month note names a balcony the unit doesn't have: "${n.text}"`);
    for (const s of o.plan.systems) if (s.row === 'roof') add(`My home row ${s.row}`, `condo has a roof row: "${s.label}"`);
  }
}

// ------------------------------------------------------------------------------------------------ 3. data

/** engine-spec §3.3a: the flag came off these, and these keep it. */
export const NOT_SAFETY = ['ac-spring-startup', 'roof-ground-inspection', 'roof-pro-inspection', 'flat-roof-inspect', 'skylight-check', 'soffit-fascia-check',
  'shed-check', 'garage-door-tuneup', 'flood-season-prep', 'pipe-freeze-warning', 'gutter-clean', 'humid-season-humidity-check', 'find-furnace-switch', 'find-water-shutoff'];
export const SAFETY = ['panel-labels', 'find-gas-valve', 'find-propane-valve', 'co-alarm-every-level'];

const TASKS = new Map(data().tasks.flatMap((x) => x.tasks).map((t) => [t.id, t]));

function dataChecks(o: Outputs, f: Failure[]) {
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'data', where, detail });
  const p = o.plan;
  for (const s of p.systems) if (!s.life_text) add(`My home row ${s.row}`, `"${s.label}" has no typical life`);
  // What's coming in the PDF and My home in the tracker show the same rows, each with a typical life.
  const coming = o.modelPages.find((x) => x.kind === 'coming');
  const rows = coming?.blocks.find((x) => x.t === 'systems');
  if (rows?.t === 'systems') for (const r of rows.rows) if (!r.life) add("PDF What's coming", `"${r.name}" has no typical life`);
  const home = o.sheet['My home'] ?? [];
  for (const s of p.systems) if (!home.some((r) => r.includes(s.label) && r.includes(s.life_text ?? '\u0000'))) add('tracker My home', `"${s.label}" row has no typical life (${s.life_text})`);
  const sys = new Map(data().systems.systems.map((x) => [x.id, x]));
  const country = /^\d/.test(String(o.home.answers.postal_code)) ? 'US' : 'CA';
  for (const s of p.systems) {
    if (s.system_id && !(sys.get(s.system_id)?.sources?.length) && s.life_text) add(`My home row ${s.row}`, `"${s.label}" has a typical life with no source`);
    // A replacement cost comes from data/costs/whats-coming-sources.json (cost_system), not the lifespan sources: the
    // entry shown needs a page, a quote and a checked status, and a shown range that differs from the quote needs a note.
    if (!s.cost) continue;
    const key = sys.get(s.system_id)?.cost_system;
    const e = data().costs.entries.find((x) => x.system === key && x.country === country && (x.role === 'primary' || x.role === 'gap_fill'));
    if (!e) { add(`My home row ${s.row}`, `"${s.label}" has a cost with no entry in the costs file`); continue; }
    if (!e.url || !e.quote) add(`My home row ${s.row}`, `"${s.label}" cost source ${e.id} has no page or quote`);
    if (!['confirmed', 'confirmed_with_conflict', 'partial'].includes(String(e.status))) add(`My home row ${s.row}`, `"${s.label}" cost source ${e.id} is "${e.status}", not checked`);
    if (s.cost.low !== null && (s.cost.low !== e.low || s.cost.high !== e.high) && !e.note) add(`My home row ${s.row}`, `"${s.label}" shows ${s.cost.low} to ${s.cost.high} but ${e.id} quotes ${e.low} to ${e.high}, with no note`);
  }
  // Know your home (the checklist) has safety items too (§3.3a: find-gas-valve, panel-labels...).
  for (const it of p.checklist?.items ?? []) {
    if (it.safety && !it.sources.length) add(`checklist ${it.id}`, 'safety item with no source');
    if (NOT_SAFETY.includes(it.id) && it.safety) add(`checklist ${it.id}`, 'safety flag on an item §3.3a took it off');
    if (SAFETY.includes(it.id) && !it.safety) add(`checklist ${it.id}`, 'no safety flag on an item §3.3a keeps as safety');
  }
  for (const t of [...p.tasks, ...p.after_storm]) {
    // A task cost needs a source for the figure itself (Dapo's review of 495c0c3, C1).
    const src = TASKS.get(t.id);
    if (t.cost && !(src && costSourced(src))) add(`plan ${t.id}`, 'cost with no source for the figure');
    if (t.safety && !t.sources.length) add(`plan ${t.id}`, 'safety job with no source');
    if (NOT_SAFETY.includes(t.id) && t.safety) add(`plan ${t.id}`, 'safety flag on a job §3.3a took it off');
    if (SAFETY.includes(t.id) && !t.safety) add(`plan ${t.id}`, 'no safety flag on a job §3.3a keeps as safety');
  }
}

// ------------------------------------------------------------------------------------------------ 4. layout

function layout(o: Outputs, f: Failure[]) {
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'layout', where, detail });
  const pages = o.pdfPages;
  const start = pages.findIndex((x) => x.includes('START HERE: YOUR NEXT 30 DAYS'));
  if (start < 0) add('PDF', 'no Start here page');
  else if (pages[start + 1]?.includes('START HERE')) add(`PDF page ${start + 2}`, 'Start here runs onto a second page');
  // A job due inside the plan year is on a month page (PDF and plan page). The months run from the start date's month for
  // 12 months, so a plan that starts mid-month ends partway through a 13th month.
  {
    const end = new Date(`${o.plan.meta.as_of}T00:00:00Z`); end.setUTCFullYear(end.getUTCFullYear() + 1);
    const last = planMonths(o.plan)[11], yearEnd = end.toISOString().slice(0, 10);
    const onMonths = new Set(planMonths(o.plan).flatMap((ym) => { const r = monthRows(o.plan, ym); return [...r.rows.map((x) => x.t.id), ...r.monthly.map((t) => t.id)]; }));
    for (const t of o.plan.tasks) {
      if (onMonths.has(t.id)) continue;
      const d = t.plan_dates.find((x) => x.slice(0, 7) > last && x < yearEnd);
      if (d) add(`month pages ${t.id}`, `due ${d}, inside the plan year but after the last month page (${last})`);
    }
  }
  pages.forEach((x, i) => {
    const body = x.split('\n').slice(1, -1).join('\n').replace(/Page \d+\s*$/, '').trim();
    const rest = body.replace(/Scan for this month's jobs and videos|Your monthly page link comes by email/g, '').replace(/^[A-Z][A-Z ]+\d{4}.*$/m, '').trim();
    if (/Scan for this month's jobs/.test(x) && !/Do by|No dated jobs|Every month/.test(x)) add(`PDF page ${i + 1}`, 'page holds only a QR block');
    if (rest.length < 40) add(`PDF page ${i + 1}`, `page is nearly empty: "${body.slice(0, 100)}"`);
  });
  for (const m of o.modelPages.filter((x) => x.kind === 'month')) {
    const real = m.blocks.filter((x) => x.t === 'task' || x.t === 'list' || (x.t === 'note') || (x.t === 'text' && /No dated jobs/.test(x.text)));
    if (!real.length) add(`PDF ${m.title}`, 'month page has no jobs and no "no dated jobs" line');
  }
}

// ------------------------------------------------------------------------------------------------ 5. dates and labels

const md = (d: string) => Number(d.slice(5, 7)) * 100 + Number(d.slice(8, 10));
function dayDiff(a: string, b: string) { return (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000; }
function partOfMonth(x: string): string {
  const m = MONTHS[Number(x.slice(-5, -3)) - 1], day = Number(x.slice(-2));
  return day <= 10 ? `early ${m}` : day <= 20 ? `mid-${m}` : `late ${m}`;
}
const EVENT_DATE: Record<string, string> = {
  'the last frost': 'last_frost', 'the first frost': 'first_frost', snowmelt: 'snowmelt', 'leaf fall': 'leaf_drop',
  'the heating season': 'heating_season', 'the cooling season': 'cooling_season', 'the humid season': 'humid_season_start',
  'hail season': 'hail_season_start', 'hurricane season': 'hurricane_season_start', 'wildfire season': 'wildfire_season_start',
};
/**
 * Jobs that belong to one part of the year whatever the climate: a job in the wrong part is in its off-season. Months
 * are the latest and earliest a job can sensibly fall (northern hemisphere, all our places).
 */
export const SEASON_JOBS: { re: RegExp; months: number[]; name: string }[] = [
  { name: 'a winterizing job', re: /\b(winteri[sz]e|before (the )?(first )?frost|close the pool|shut (it )?off for winter|drain (and|the) (outdoor|hose))/i, months: [8, 9, 10, 11, 12, 1] },
  { name: 'a spring start-up job', re: /\b(reopen|spring clean-?up|spring start-?up|turn the outdoor tap back on)\b/i, months: [2, 3, 4, 5, 6] },
  { name: 'a snow job', re: /\b(snow|ice dams?)\b/i, months: [10, 11, 12, 1, 2, 3, 4] },
];

function datesAndLabels(o: Outputs, f: Failure[]) {
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'dates and labels', where, detail });
  const p = o.plan, cd = p.climate.dates as Record<string, string>;
  for (const t of p.tasks) {
    const dates = [...t.plan_dates, ...(t.catch_up_date ? [t.catch_up_date] : [])];
    // Season windows: a monthly-in-season job is only dated inside its season (engine-spec §4.8, writer-calendar-sheet).
    if (t.season_windows.length) for (const d of t.plan_dates) if (!inSeason(t.season_windows, md(d))) add(`plan ${t.id}`, `${d} is outside its season`);
    // Jobs tied to a part of the year.
    for (const s of SEASON_JOBS) if (s.re.test(t.title)) for (const d of t.plan_dates) if (!s.months.includes(Number(d.slice(5, 7)))) add(`plan ${t.id}`, `${s.name} dated ${d}: "${t.title}"`);
    // How often: named months match the dates; a named event exists here and its date is the climate's date.
    const ho = t.how_often;
    let m: RegExpExecArray | null;
    if ((m = /^Yearly \(((?:early|mid-|late) ?\w+)\)$/.exec(ho))) {
      if (t.plan_dates[0] && partOfMonth(t.plan_dates[0]) !== m[1]) add(`plan ${t.id}`, `How often "${ho}" but the date is ${t.plan_dates[0]}`);
    } else if ((m = /^Twice a year \((.+) and (.+)\)$/.exec(ho))) {
      const parts = t.plan_dates.map(partOfMonth);
      for (const x of [m[1], m[2]]) if (!parts.includes(x)) add(`plan ${t.id}`, `How often "${ho}" but the dates are ${t.plan_dates.join(', ')}`);
    } else if ((m = /^Yearly, (before|after|around|as) (.+?) (?:starts |ends )?\((?:starts |ends )?(.+)\)$/.exec(ho))) {
      const ev = Object.keys(EVENT_DATE).find((k) => m![2].startsWith(k) || m![2].endsWith(k) || m![2] === k);
      if (!ev) add(`plan ${t.id}`, `How often "${ho}": event not recognised`);
      else {
        let key = EVENT_DATE[ev];
        if (key === 'heating_season' || key === 'cooling_season') key += /ends|\bafter .* \(ends/.test(ho) && !/starts/.test(ho) ? '_end' : '_start';
        const evMd = cd[key];
        if (none(evMd)) add(`plan ${t.id}`, `How often names ${ev}, which this climate doesn't have: "${ho}"`);
        else {
          const shown = m[3];
          const want = /^(early|mid-|late)/.test(shown) ? partOfMonth(evMd) : `${MONTHS[Number(evMd.slice(0, 2)) - 1]} ${Number(evMd.slice(3, 5))}`;
          if (shown !== want) add(`plan ${t.id}`, `How often "${ho}" but ${ev} is ${evMd} here`);
          const d = t.plan_dates[0];
          if (d) {
            let e = `${d.slice(0, 4)}-${evMd}`;
            const diffs = [-1, 0, 1].map((y) => dayDiff(`${Number(d.slice(0, 4)) + y}-${evMd}`, d));
            const diff = diffs.reduce((x, y) => (Math.abs(y) < Math.abs(x) ? y : x));
            void e;
            const rel = m[1];
            if ((rel === 'before' && diff > 0) || (rel === 'after' && diff < 0) || ((rel === 'around' || rel === 'as') && Math.abs(diff) > 7)) {
              // first-frost prep counts from the frost itself; a fall prep job can sit far ahead of it.
              add(`plan ${t.id}`, `How often "${ho}" but the job is ${Math.round(diff)} days from ${ev} (${d})`);
            }
            if (Math.abs(diff) > 92) add(`plan ${t.id}`, `dated ${Math.round(Math.abs(diff))} days from the event its How often names ("${ho}", ${d})`);
          }
        }
      }
    } else if ((m = /^Every month, (\w+) to (\w+)$/.exec(ho))) {
      const w = t.season_windows[0];
      if (!w || MONTHS[Number(w.start.slice(0, 2)) - 1] !== m[1] || MONTHS[Number(w.end.slice(0, 2)) - 1] !== m[2]) add(`plan ${t.id}`, `How often "${ho}" doesn't match its season ${JSON.stringify(t.season_windows)}`);
    } else if (/^Every month while /.test(ho)) {
      if (/\bheat\b/.test(ho) && none(cd.heating_season_start)) add(`plan ${t.id}`, `How often "${ho}" but there is no heating season`);
      if (/\bAC\b/.test(ho) && none(cd.cooling_season_start)) add(`plan ${t.id}`, `How often "${ho}" but there is no cooling season`);
    } else if (!/^(Once|Every month|Yearly|Every \d+ years|Yearly, on a cold winter morning|Every spring|Every month in the .+ seasons?)$/.test(ho)) {
      add(`plan ${t.id}`, `How often "${ho}" has a shape the check doesn't know`);
    }
    if (ho === 'Yearly, on a cold winter morning' && !t.plan_dates.every((d) => [11, 12, 1, 2, 3].includes(Number(d.slice(5, 7))))) add(`plan ${t.id}`, `"${ho}" but dated ${t.plan_dates.join(', ')}`);
    if (ho === 'Every spring' && !t.plan_dates.every((d) => [3, 4, 5, 6].includes(Number(d.slice(5, 7))))) add(`plan ${t.id}`, `"${ho}" but dated ${t.plan_dates.join(', ')}`);
    // A twice-yearly job's two dates are at least three months apart.
    if (t.frequency === 'twice_yearly' && t.plan_dates.length === 2) {
      const gap = Math.abs(dayDiff(t.plan_dates[0], t.plan_dates[1])), apart = Math.min(gap % 365, 365 - (gap % 365));
      if (apart < 90) add(`plan ${t.id}`, `twice-yearly job only ${apart} days apart (${t.plan_dates.join(', ')})`);
    }
    void dates;
  }
  // No duplicate jobs in a month: plan, PDF month pages, calendar, emails.
  const perMonth = new Map<string, string[]>();
  for (const t of p.tasks) for (const d of [...t.plan_dates, ...(t.catch_up_date ? [t.catch_up_date] : [])]) {
    const k = d.slice(0, 7);
    perMonth.set(k, [...(perMonth.get(k) ?? []), t.title]);
  }
  for (const [k, titles] of perMonth) for (const d of dupes(titles)) add(`plan ${k}`, `"${d}" twice in the month`);
  for (const m of o.modelPages.filter((x) => x.kind === 'month')) {
    const titles = m.blocks.flatMap((x) => (x.t === 'task' ? [x.title] : x.t === 'list' ? x.items.map((i) => i.text.replace(/ \(Safety\)$/, '')) : []));
    for (const d of dupes(titles)) add(`PDF ${m.title}`, `"${d}" twice on the page`);
  }
  let evs: ReturnType<typeof icsEvents> = [];
  try { evs = icsEvents(p); } catch (e) { add('calendar', `the calendar writer refused the plan: ${(e as Error).message}`); }
  const icsMonth = new Map<string, string[]>();
  for (const e of evs) icsMonth.set(`${e.date.slice(0, 7)}`, [...(icsMonth.get(e.date.slice(0, 7)) ?? []), e.task.title]);
  for (const [k, titles] of icsMonth) for (const d of dupes(titles)) add(`calendar ${k}`, `"${d}" starts twice in the month`);
  // Calendar events stay in season.
  for (const e of evs) if (e.task.season_windows.length && !inSeason(e.task.season_windows, md(e.date))) add(`calendar ${e.task.id}`, `${e.date} outside its season`);
}
const dupes = (xs: string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];

// ------------------------------------------------------------------------------------------------ 6. emails

function emails(o: Outputs, f: Failure[]) {
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'emails', where, detail });
  const p = o.plan, plan = `${SITE}/g/tok`;
  const taskPages = new Set(p.tasks.map((t) => t.task_url).filter((u): u is string => !!u));
  const footer = new Set([EMAIL_LINKS.unsubscribeAll, EMAIL_LINKS.unsubscribeThis, `mailto:${SENDER.helpEmail}`]);
  for (const e of o.emails) {
    const where = `email ${e.ym}`;
    const { jobs } = monthJobs(p, e.ym);
    const shownTitles = p.tasks.filter((t) => e.html.includes(`#${t.id}"`) || (t.task_url && e.html.includes(t.task_url))).map((t) => t.title);
    // Top 3: at most three jobs, and they are the month's first three by the rule (safety first, then due date).
    const shown = jobs.slice(0, MONTHLY_MAX);
    if (shownTitles.length > MONTHLY_MAX) add(where, `${shownTitles.length} jobs in the email (top 3 rule)`);
    const safetyInMonth = jobs.filter((j) => j.t.safety).length;
    const firstSafe = shown.slice(0, Math.min(safetyInMonth, MONTHLY_MAX));
    if (firstSafe.some((j) => !j.t.safety)) add(where, 'a safety job in the month is not shown ahead of the others');
    for (let i = 1; i < shown.length; i++) if (shown[i].t.safety && !shown[i - 1].t.safety) add(where, `safety job "${shown[i].t.title}" listed after a non-safety job`);
    // The order in the email body is the order of the list.
    const pos = shown.map((j) => e.text.indexOf(j.t.title));
    if (pos.some((x) => x < 0)) add(where, `top job missing from the email: ${shown.filter((_, i) => pos[i] < 0).map((j) => j.t.title).join(', ')}`);
    else for (let i = 1; i < pos.length; i++) if (pos[i] < pos[i - 1]) add(where, 'jobs out of order in the email');
    const safe = shown.filter((j) => j.t.safety).length;
    const want = shown.length ? `your top ${shown.length === 1 ? 'job' : `${shown.length} jobs`}${safe ? ` (${safe} for safety)` : ''}` : 'your monthly checks';
    if (!e.subject.endsWith(want)) add(where, `subject "${e.subject}" should end "${want}"`);
    // Links only to allowed pages: the plan's pages, task pages, Dave's videos and the footer.
    const hrefs = [...e.html.matchAll(/href="([^"]*)"/g)].map((x) => x[1].replace(/&amp;/g, '&'));
    for (const h of hrefs) {
      const ok = h === plan || h.startsWith(`${plan}/`) || h.startsWith(`${plan}#`) || taskPages.has(h) || footer.has(h)
        || (/^https:\/\//.test(h) && VIDEO_HOSTS.includes(new URL(h).hostname));
      if (!ok) add(where, `link outside the allowed pages: ${h}`);
    }
    for (const u of e.text.match(/https?:\/\/\S+/g) ?? []) {
      if (!(u.startsWith(plan) || taskPages.has(u) || footer.has(u) || VIDEO_HOSTS.includes(new URL(u).hostname))) add(where, `text link outside the allowed pages: ${u}`);
    }
    // No after-storm job in a monthly email.
    for (const a of p.after_storm) if (e.text.includes(a.title) && !p.tasks.some((t) => t.title === a.title)) add(where, `after-storm job "${a.title}" in a monthly email`);
  }
}

// ------------------------------------------------------------------------------------------------ 7. plan page

function planPageChecks(o: Outputs, f: Failure[]) {
  const add = (where: string, detail: string) => f.push({ home: o.home.id, check: 'plan page', where, detail });
  const p = o.plan, plan = `${SITE}/g/tok`;
  const taskPages = new Set([...p.tasks, ...p.after_storm].map((t) => t.task_url).filter((u): u is string => !!u));
  const files = new Set([PAGE_LINKS.pdf, PAGE_LINKS.ics, PAGE_LINKS.sheetCopy, PAGE_LINKS.xlsx, `mailto:${SENDER.helpEmail}`, 'tel:911']);
  // Every job title the page shows is one the plan has (so the page can't add a job the home doesn't fit).
  const titles = new Set([...p.tasks, ...p.after_storm].map((t) => t.title).concat((p.checklist?.items ?? []).map((c) => c.title), next30(p, o.home.as_of).map((l) => l.text)));
  // Jobs on a month of the page (dated in one of its 12 months, or a monthly job in season in one) need an anchor.
  const months = planMonths(p);
  const onMonths = new Set(months.flatMap((ym) => { const r = monthRows(p, ym); return [...r.rows.map((x) => x.t.id), ...r.monthly.map((t) => t.id)]; }));
  for (const pg of o.pages) {
    const where = `plan page${pg.ym ? ` ${pg.ym}` : ''}`;
    const html = pg.html;
    for (const [, raw] of html.matchAll(/href="([^"]*)"/g)) {
      const h = raw.replace(/&amp;/g, '&');
      const ok = h.startsWith('#') || h === plan || h.startsWith(`${plan}/`) || files.has(h) || taskPages.has(h)
        || (/^https:\/\//.test(h) && VIDEO_HOSTS.includes(new URL(h).hostname));
      if (!ok) add(where, `link outside the allowed pages: ${h}`);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    for (const d of dupes(ids)) add(where, `id "${d}" twice`);
    const have = new Set(ids);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!have.has(id)) add(where, `link to #${id}, which isn't on the page`);
    for (const t of [...p.tasks.filter((x) => onMonths.has(x.id)), ...p.after_storm]) if (!have.has(t.id)) add(where, `no anchor for ${t.id}`);
    for (const [, n] of html.matchAll(/<span class="name">([^<]+)<\/span>/g)) {
      const name = pageText(n);
      if (!titles.has(name) && !/^[A-Z][a-z]+ \d{4}$/.test(name)) add(where, `job "${name}" isn't in the plan`);
    }
    if (/<img|<script[^>]+src|<link|@import|url\(/i.test(html)) add(where, 'loads something from elsewhere');
    if (!html.includes('<meta name="robots" content="noindex, nofollow">')) add(where, 'no noindex');
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(html.replaceAll(SENDER.helpEmail, ''))) add(where, 'shows an email address other than help@');
    // Every job link in that month's email lands on a job on the page opened at that month.
    const e = pg.ym ? o.emails.find((x) => x.ym === pg.ym) : undefined;
    if (e) for (const [, id] of e.html.matchAll(new RegExp(`href="${plan}(?:/${pg.ym})?#([^"]+)"`, 'g'))) if (!have.has(id)) add(where, `the ${pg.ym} email links to #${id}, which isn't on the page`);
  }
}

// ------------------------------------------------------------------------------------------------ run

export const CHECKS = { 'climate fit': climateFit, 'home fit': homeFit, data: dataChecks, layout, 'dates and labels': datesAndLabels, emails, 'plan page': planPageChecks } as const;

export async function sweepHome(home: SweepHome): Promise<Failure[]> {
  const o = await makeOutputs(home);
  const f: Failure[] = [];
  for (const c of Object.values(CHECKS)) c(o, f);
  return f;
}

export type { PlanTask };
