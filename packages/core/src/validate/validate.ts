// Data validator: checks every engine data file (docs/architecture.md, Block 1). Pure: takes loaded data and the
// house source schema, returns errors (stop the build) and warnings (printed, not failed).
import { checkSchema, realDate, type Schema } from '@homeguide/plan';
import { parseCondition } from '../data/conditions.ts';
import { ENTRY_PATTERN, KEY_PATTERN, LOOKUP_VERSION, realMMDD } from '../data/lookup.ts';
import type { Data, Task, Vocab } from '../data/types.ts';

export interface Report { errors: string[]; warnings: string[]; counts: Record<string, number> }

const TASK_FIELDS: Record<string, string> = {
  id: 'string', category: 'string', title: 'string', why: 'string', how: 'array', how_short: 'array', minutes: 'array',
  who: 'string', frequency: 'string', conditions: 'array', climate_requires: 'array', climate_boost: 'array',
  priority: 'number', safety: 'boolean', sources: 'array',
};
const TASK_OPTIONAL = new Set(['every_years', 'section', 'condo_note', 'replaces', 'legacy_sources', 'cost', 'timing', 'variants']);

// ------------------------------------------------------------------ vocabulary
interface KeyInfo { type: 'bool' | 'choice' | 'text'; values: Set<string> | null }

export function vocabKeys(v: Vocab): Map<string, KeyInfo> {
  const m = new Map<string, KeyInfo>();
  for (const q of v.intake) m.set(q.key, { type: q.type, values: q.values ? new Set(q.values.map((x) => x.value)) : null });
  for (const q of [...v.never_asked, ...v.derived]) m.set(q.key, { type: q.type, values: q.values ? new Set(q.values) : null });
  return m;
}

export function checkVocab(v: Vocab): string[] {
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const q of [...v.intake, ...v.never_asked, ...v.derived]) {
    if (seen.has(q.key)) errs.push(`vocab: key "${q.key}" appears twice`);
    seen.add(q.key);
    if (!['bool', 'choice', 'text'].includes(q.type)) errs.push(`vocab: ${q.key} has unknown type "${q.type}"`);
    const vals = 'values' in q && Array.isArray(q.values) ? q.values.map((x: any) => (typeof x === 'string' ? x : x.value)) : null;
    if (q.type === 'choice' && !vals?.length) errs.push(`vocab: choice ${q.key} has no values`);
    if (q.type === 'choice' && 'default' in q && q.default !== undefined && !vals?.includes(q.default as string)) errs.push(`vocab: ${q.key} default "${q.default}" isn't one of its values`);
    if (q.type === 'bool' && 'default' in q && q.default !== undefined && typeof q.default !== 'boolean') errs.push(`vocab: ${q.key} default must be true or false`);
  }
  return errs;
}

export function checkConditions(conds: unknown, keys: Map<string, KeyInfo>, where: string): string[] {
  if (!Array.isArray(conds)) return [`${where}: conditions must be a list`];
  const errs: string[] = [];
  for (const c of conds) {
    if (typeof c !== 'string' || !c) { errs.push(`${where}: condition ${JSON.stringify(c)} isn't text`); continue; }
    for (const a of parseCondition(c)) {
      const k = keys.get(a.key);
      if (!k) { errs.push(`${where}: unknown condition key "${a.key}" in "${c}"`); continue; }
      if (a.values === null && k.type !== 'bool') errs.push(`${where}: "${a.key}" isn't true/false; use ${a.key}=value in "${c}"`);
      if (a.values !== null) {
        if (k.type === 'bool') errs.push(`${where}: "${a.key}" is true/false; don't give values in "${c}"`);
        else for (const val of a.values) if (k.values && !k.values.has(val)) errs.push(`${where}: unknown value "${val}" for ${a.key} in "${c}"`);
      }
    }
  }
  return errs;
}

// ------------------------------------------------------------------ tasks
function taskFieldExists(t: Task, f: string): boolean {
  const m = /^(title|why|how|how_short)(?:\[(\d+)\])?$/.exec(f);
  if (!m) return false;
  const [, k, i] = m;
  const val = (t as any)[k];
  return i === undefined ? k in t : Array.isArray(val) && Number(i) < val.length;
}

export function checkTasks(data: Data, sourceSchema: Schema): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const v = data.vocab;
  const keys = vocabKeys(v);
  const anchors = new Set([...Object.values(data.lookup.date_names), ...v.anchors_extra]);
  const flags = new Set(Object.values(data.lookup.flag_names));
  const ids = new Map<string, string>();
  const all: { file: string; t: Task }[] = data.tasks.flatMap((f) => f.tasks.map((t) => ({ file: f.file, t })));
  for (const f of data.tasks) if (!v.categories[f.category]) errors.push(`${f.file}: category "${f.category}" has no label in vocab`);
  for (const { file, t } of all) {
    const w = `${t.id ?? '(no id)'} (${file})`;
    for (const [k, type] of Object.entries(TASK_FIELDS)) {
      const val = (t as any)[k];
      const got = Array.isArray(val) ? 'array' : typeof val;
      if (got !== type) errors.push(`${w}: "${k}" should be ${type}, got ${val === null ? 'null' : got}`);
    }
    for (const k of Object.keys(t)) if (!(k in TASK_FIELDS) && !TASK_OPTIONAL.has(k)) errors.push(`${w}: unexpected field "${k}"`);
    if (ids.has(t.id)) errors.push(`${w}: id also used in ${ids.get(t.id)}`);
    ids.set(t.id, file);
    if (!/^[a-z0-9-]+$/.test(String(t.id))) errors.push(`${w}: id must be lower case letters, digits and hyphens`);
    if (t.category !== data.tasks.find((f) => f.file === file)!.category) errors.push(`${w}: category doesn't match its file`);
    if (!v.frequencies.includes(t.frequency)) errors.push(`${w}: unknown frequency "${t.frequency}"`);
    if ((t.frequency === 'every_n_years') !== (t.every_years !== undefined)) errors.push(`${w}: every_years must be set exactly when frequency is every_n_years`);
    if (t.every_years !== undefined && !(Number.isInteger(t.every_years) && t.every_years >= 2)) errors.push(`${w}: every_years must be a whole number, 2 or more`);
    if (!v.who.includes(t.who)) errors.push(`${w}: unknown who "${t.who}"`);
    if (!(Number.isInteger(t.priority) && t.priority >= 1 && t.priority <= 5)) errors.push(`${w}: priority must be 1 to 5`);
    if (!(Array.isArray(t.minutes) && t.minutes.length === 2 && t.minutes.every((n) => Number.isInteger(n) && n >= 0) && t.minutes[0] <= t.minutes[1])) errors.push(`${w}: minutes must be [low, high] whole numbers`);
    if (Array.isArray(t.how)) t.how.forEach((h, i) => {
      if (typeof h?.text !== 'string' || !h.text) errors.push(`${w}: how[${i}] needs text`);
      for (const k of Object.keys(h ?? {})) if (k !== 'text' && k !== 'if') errors.push(`${w}: how[${i}] unexpected field "${k}"`);
      if (h?.if !== undefined) errors.push(...checkConditions([h.if], keys, `${w} how[${i}]`));
    });
    if (Array.isArray(t.how_short) && !t.how_short.every((s) => typeof s === 'string' && s)) errors.push(`${w}: how_short must be text lines`);
    if (t.variants !== undefined) {
      if (!Array.isArray(t.variants)) errors.push(`${w}: variants must be a list`);
      else t.variants.forEach((v: any, i) => {
        const vw = `${w} variants[${i}]`;
        if (!['no_frost', 'no_heating_season', 'no_hurricane', 'condo', 'lacks'].includes(v?.when)) errors.push(`${vw}: when must be no_frost, no_heating_season, no_hurricane, condo or lacks`);
        for (const k of Object.keys(v ?? {})) if (!['when', 'title', 'why', 'how', 'how_short', 'lacks', 'cost'].includes(k)) errors.push(`${vw}: unexpected field "${k}"`);
        if ('cost' in (v ?? {}) && v.cost !== null) errors.push(`${vw}: cost can only be null (no cost shown)`);
        if ((v?.when === 'lacks') !== (v?.lacks !== undefined)) errors.push(`${vw}: lacks goes with when "lacks", and only there`);
        if (v?.lacks !== undefined) errors.push(...checkConditions([v.lacks], keys, `${vw} lacks`));
        for (const k of ['title', 'why']) if (k in v && (typeof v[k] !== 'string' || !v[k])) errors.push(`${vw}: ${k} must be text`);
        if ('how' in v) {
          if (!Array.isArray(v.how) || !v.how.length) errors.push(`${vw}: how must be a list of steps`);
          else v.how.forEach((h: any, j: number) => {
            if (typeof h?.text !== 'string' || !h.text) errors.push(`${vw} how[${j}] needs text`);
            for (const k of Object.keys(h ?? {})) if (k !== 'text' && k !== 'if') errors.push(`${vw} how[${j}] unexpected field "${k}"`);
            if (h?.if !== undefined) errors.push(...checkConditions([h.if], keys, `${vw} how[${j}]`));
          });
        }
        // A condo or lacks variant may drop lines (it drops steps that don't apply); climate variants keep the same number.
        const nShort = Array.isArray(v.how_short) ? v.how_short.length : 0;
        const okCount = v?.when === 'condo' || v?.when === 'lacks' ? nShort >= 1 && nShort <= t.how_short.length : nShort === t.how_short.length;
        if ('how_short' in v && !(okCount && v.how_short.every((s: unknown) => typeof s === 'string' && s)))
          errors.push(`${vw}: how_short must be text lines, as many as the task's own (a condo variant may have fewer)`);
      });
    }
    if (t.cost !== null && t.cost !== undefined) {
      const c = t.cost as any;
      for (const cur of ['USD', 'CAD']) if (!(Array.isArray(c[cur]) && c[cur].length === 2 && c[cur][0] <= c[cur][1] && c[cur][0] >= 0)) errors.push(`${w}: cost.${cur} must be [low, high] with low ≤ high`);
      if (typeof c.label !== 'string' || typeof c.estimate !== 'boolean') errors.push(`${w}: cost needs label and estimate`);
    }
    errors.push(...checkConditions(t.conditions, keys, w));
    for (const fl of [...(t.climate_requires ?? []), ...(t.climate_boost ?? [])])
      for (const one of String(fl).split('|')) if (!flags.has(one)) errors.push(`${w}: unknown climate flag "${one}"`);   // "a|b" = either
    const timing = Array.isArray(t.timing) ? t.timing : t.timing ? [t.timing] : [];
    if (!timing.length) errors.push(`${w}: no timing`);
    timing.forEach((e, i) => {
      const tw = `${w} timing[${i}]`;
      for (const k of Object.keys(e)) if (!['anchor', 'offset_days', 'rule', 'fallback', 'season', 'after', 'if', 'window', 'min_months_left'].includes(k)) errors.push(`${tw}: unexpected field "${k}"`);
      const kinds = ['anchor', 'season', 'after'].filter((k) => k in e);
      if (kinds.length !== 1) errors.push(`${tw}: needs exactly one of anchor, season or after`);
      if (e.anchor !== undefined && !anchors.has(e.anchor)) errors.push(`${tw}: unknown anchor "${e.anchor}"`);
      if (e.offset_days !== undefined && !Number.isInteger(e.offset_days)) errors.push(`${tw}: offset_days must be a whole number`);
      if (e.rule !== undefined && e.rule !== 'next_anchor') errors.push(`${tw}: unknown rule "${e.rule}"`);
      if (e.fallback !== undefined && !(anchors.has(e.fallback.anchor) && Number.isInteger(e.fallback.offset_days))) errors.push(`${tw}: fallback needs a known anchor and whole-number offset_days`);
      if (e.season !== undefined && !v.seasons.includes(e.season)) errors.push(`${tw}: unknown season "${e.season}"`);
      if (e.after !== undefined && !v.after_events.includes(e.after)) errors.push(`${tw}: unknown event "${e.after}"`);
      if (e.if !== undefined) errors.push(...checkConditions([e.if], keys, tw));
      if (e.window !== undefined && !['spring', 'summer', 'fall', 'winter'].includes(e.window)) errors.push(`${tw}: unknown window "${e.window}"`);
      if (e.min_months_left !== undefined && !(Number.isInteger(e.min_months_left) && e.min_months_left > 0 && e.rule === 'next_anchor')) errors.push(`${tw}: min_months_left must be a whole number above 0, with rule next_anchor`);
    });
    if (t.section !== undefined && t.section !== 'after_storm') errors.push(`${w}: unknown section "${t.section}"`);
    if ((t.frequency === 'as_needed') !== (t.section === 'after_storm')) errors.push(`${w}: as-needed tasks (and only they) belong in section after_storm`);
    if (t.condo_note !== undefined) {
      const cn = t.condo_note;
      if (!cn || (cn.covered_by === undefined) === (cn.reason === undefined)) errors.push(`${w}: condo_note needs exactly one of covered_by or reason`);
      else if (cn.covered_by !== undefined && !all.some((x) => x.t.id === cn.covered_by)) errors.push(`${w}: condo_note covered_by "${cn.covered_by}" isn't a task`);
    }
    if (t.replaces !== undefined && !(Array.isArray(t.replaces) && t.replaces.every((r) => typeof r === 'string'))) errors.push(`${w}: replaces must be a list of ids`);
    // sources (moved here from scripts/validate.mjs)
    (Array.isArray(t.sources) ? t.sources : []).forEach((s: any, i) => {
      const errs = checkSchema(s, sourceSchema, sourceSchema, `sources[${i}]`);
      for (const sup of Array.isArray(s?.supports) ? s.supports : [])
        for (const f of Array.isArray(sup.fields) ? sup.fields : [])
          if (!taskFieldExists(t, f)) errs.push(`sources[${i}].supports: field "${f}" not in task`);
      if (s?.link_status && s.link_status !== 'ok') errs.push(`sources[${i}]: link_status is "${s.link_status}"`);
      for (const e of errs) errors.push(`${w}: ${e}`);
    });
    if (t.legacy_sources !== undefined) {
      if (!Array.isArray(t.legacy_sources)) errors.push(`${w}: legacy_sources must be a list`);
      else t.legacy_sources.forEach((s, i) => { if (Object.keys(s).sort().join(',') !== 'org,title') errors.push(`${w}: legacy_sources[${i}] should have only org and title`); });
    }
    if (Array.isArray(t.sources) && t.sources.length === 0) warnings.push(`${w}: no verified source${t.safety ? ' (safety task)' : ''}`);
  }
  warnings.sort((a, b) => Number(b.includes('(safety task)')) - Number(a.includes('(safety task)')));
  return { errors, warnings };
}

// ------------------------------------------------------------------ climate lookup
export function checkLookup(data: Data): string[] {
  const L = data.lookup;
  const errs: string[] = [];
  if (L.version !== LOOKUP_VERSION) errs.push(`lookup: version is "${L.version}", expected "${LOOKUP_VERSION}"`);
  if (L.flags?.length !== 16 || L.dates?.length !== 13) errs.push(`lookup: expected 16 flags and 13 dates`);
  for (const code of L.flags ?? []) if (!data.vocab.climate_flags[L.flag_names?.[code]]) errs.push(`lookup: flag "${code}" has no label in vocab`);
  let bad = 0;
  for (const [k, s] of Object.entries(L.e ?? {})) {
    const e: string[] = [];
    if (!KEY_PATTERN.test(k)) e.push(`key shape`);
    if (typeof s !== 'string' || !ENTRY_PATTERN.test(s)) e.push(`entry shape`);
    else for (let i = 0; i < 13; i++) {
      const t = s.slice(16 + 4 * i, 20 + 4 * i);
      if (/^\d{4}$/.test(t) && !realMMDD(t)) e.push(`date ${L.date_names[L.dates[i]]} "${t}" isn't a real day`);
    }
    if (e.length && bad++ < 20) errs.push(`lookup ${k}: ${e.join(', ')}`);
  }
  if (bad > 20) errs.push(`lookup: ${bad - 20} more bad entries`);
  return errs;
}

// ------------------------------------------------------------------ systems, costs
export function checkSystems(data: Data): string[] {
  const errs: string[] = [];
  const keys = vocabKeys(data.vocab);
  const rows = ['heating', 'air_conditioning', 'water_heater', 'roof', 'sump_pump'];
  const ids = new Set<string>();
  for (const s of data.systems.systems ?? []) {
    const w = `systems ${s.id}`;
    if (ids.has(s.id)) errs.push(`${w}: id appears twice`);
    ids.add(s.id);
    if (!rows.includes(s.row)) errs.push(`${w}: unknown row "${s.row}"`);
    errs.push(...checkConditions(s.conditions, keys, w));
    const lo = s.life_low, hi = s.life_high;
    if (lo !== null && !(Number.isInteger(lo) && lo > 0)) errs.push(`${w}: life_low must be a whole number of years or null`);
    if (hi !== null && !(Number.isInteger(hi) && hi > 0)) errs.push(`${w}: life_high must be a whole number of years or null`);
    if (lo !== null && hi !== null && lo > hi) errs.push(`${w}: life_low (${lo}) is above life_high (${hi})`);
    if (lo === null && hi !== null) errs.push(`${w}: life_high without life_low`);
    if ((lo === null) !== Boolean(s.status_text)) errs.push(`${w}: status_text must be set exactly when there's no life figure`);
    if (lo !== null && !s.life_text) errs.push(`${w}: life_text missing`);
    if (lo !== null && !(Array.isArray(s.sources) && s.sources.length)) errs.push(`${w}: a life figure needs a source`);
    if (!('cost_system' in s)) errs.push(`${w}: cost_system missing (use null when there are no cost rows)`);
    else if (s.cost_system !== null && !data.costs.entries.some((e) => e.system === s.cost_system)) errs.push(`${w}: cost_system "${s.cost_system}" has no rows in the costs file`);
  }
  return errs;
}

export function checkCosts(data: Data): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const e of data.costs.entries ?? []) {
    const w = `costs ${e.id}`;
    if (ids.has(e.id)) errs.push(`${w}: id appears twice`);
    ids.add(e.id);
    if (!['CA', 'US'].includes(e.country)) errs.push(`${w}: country must be CA or US`);
    if ((e.country === 'CA' ? 'CAD' : 'USD') !== e.currency) errs.push(`${w}: currency doesn't match country`);
    if (e.role !== 'primary') continue;
    const lo = e.pdf_low, hi = e.pdf_high, note = e.pdf_note;
    if (lo === null || lo === undefined || hi === null || hi === undefined) {
      if (typeof note !== 'string' || !note) errs.push(`${w}: a primary row needs pdf_low and pdf_high, or a pdf_note`);
    } else if (!(typeof lo === 'number' && typeof hi === 'number' && lo >= 0 && lo <= hi)) errs.push(`${w}: pdf_low must be ≤ pdf_high`);
  }
  return errs;
}

// ------------------------------------------------------------------ places
export function checkPlaces(data: Data): string[] {
  const errs: string[] = [];
  const P = data.places;
  for (const [k, v] of Object.entries(P.places ?? {})) {
    if (!/^([A-Z]\d[A-Z]|\d{5})$/.test(k)) errs.push(`places ${k}: key must be an FSA or a 5-digit ZIP`);
    if (!Array.isArray(v) || v.length !== 2) { errs.push(`places ${k}: value must be [name, region]`); continue; }
    const [name, region] = v;
    if (name !== null && (typeof name !== 'string' || /[()]/.test(name))) errs.push(`places ${k}: name "${name}" still has brackets`);
    if (name !== null && !/, [A-Z]{2}$/.test(name)) errs.push(`places ${k}: name "${name}" must end with a province or state code`);
    if (!P.regions?.[region]) errs.push(`places ${k}: region "${region}" has no name`);
  }
  for (const k of Object.keys(data.lookup.e)) {
    if (k.endsWith('*')) continue;
    if (!P.places?.[k]) errs.push(`places: lookup key ${k} has no place name or region`);
  }
  if (!P.credit?.includes('GeoNames')) errs.push(`places: the GeoNames credit is missing`);
  return errs;
}

// ------------------------------------------------------------------ emergency
export function emergencySourceSchema(sourceSchema: Schema): Schema {
  const s = structuredClone(sourceSchema) as any;
  s.properties.supports.items.properties.fields.items.pattern = '^(how|where_to_look|where_to_look_condo|where_to_find)$';
  s.properties.id = { type: 'string', pattern: '^S\\d+$' };
  s.required = [...s.required, 'id'];
  s.properties.note = { type: 'string' };
  return s;
}

export function checkEmergency(data: Data, sourceSchema: Schema): string[] {
  const errs: string[] = [];
  const E = data.emergency;
  const keys = vocabKeys(data.vocab);
  const schema = emergencySourceSchema(sourceSchema);
  const sources = new Map<string, any>();
  for (const s of E.sources ?? []) {
    for (const e of checkSchema(s, schema, schema, `emergency source ${s.id}`)) errs.push(e);
    sources.set(s.id, s);
  }
  const ids = new Set<string>();
  const rowCheck = (r: any, kind: string, textFields: string[], needSource: boolean) => {
    const w = `emergency ${kind} ${r.id}`;
    if (ids.has(r.id)) errs.push(`${w}: id appears twice`);
    ids.add(r.id);
    if (!r.label) errs.push(`${w}: label missing`);
    errs.push(...checkConditions(r.shows_when, keys, w));
    if (r.where_to_look_condo_when) errs.push(...checkConditions(r.where_to_look_condo_when, keys, `${w} (condo line)`));
    for (const f of textFields) if (typeof r[f] !== 'string' || !r[f]) errs.push(`${w}: ${f} missing`);
    if (needSource && !(Array.isArray(r.sources) && r.sources.length)) errs.push(`${w}: no source`);
    for (const ref of r.sources ?? []) {
      const s = sources.get(ref.id);
      if (!s) { errs.push(`${w}: source ${ref.id} isn't listed`); continue; }
      for (const f of ref.fields ?? []) if (!(f in r)) errs.push(`${w}: source ${ref.id} backs "${f}", which the row doesn't have`);
    }
  };
  for (const r of E.shutoffs ?? []) rowCheck(r, 'shutoff', ['how', 'where_to_look'], true);
  for (const r of E.who_to_call ?? []) rowCheck(r, 'call', [], false);   // the spec gives no source for some call lines
  for (const t of E.trades ?? []) errs.push(...checkConditions(t.shows_when, keys, `emergency trade ${t.trade}`));
  return errs;
}

// ------------------------------------------------------------------ checklists and notes
export function checkChecklists(data: Data, sourceSchema: Schema): string[] {
  const errs: string[] = [];
  const keys = vocabKeys(data.vocab);
  const schema = structuredClone(sourceSchema) as any;
  schema.properties.supports.items.properties.fields.items.pattern = '^(title|note|steps\\[\\d+\\])$';
  const ids = new Set<string>();
  for (const it of data.checklists?.items ?? []) {
    const w = `checklist ${it.id}`;
    if (ids.has(it.id)) errs.push(`${w}: id appears twice`);
    ids.add(it.id);
    if (!it.title || !it.note) errs.push(`${w}: title and note are needed`);
    if (!Array.isArray(it.steps) || !it.steps.length || it.steps.some((x) => typeof x !== 'string' || !x.trim())) errs.push(`${w}: steps are needed`);
    if (!['DIY', 'Pro', 'DIY or Pro'].includes(it.who)) errs.push(`${w}: who must be DIY, Pro or DIY or Pro`);
    if (!(it.blank === null || (typeof it.blank === 'string' && it.blank.trim()))) errs.push(`${w}: blank must be a label or null`);
    if (!(Number.isInteger(it.minutes) && it.minutes >= 0)) errs.push(`${w}: minutes must be a whole number`);
    errs.push(...checkConditions(it.conditions, keys, w));
    if (it.safety && !(it.sources?.length)) errs.push(`${w}: a safety item needs a source`);
    (it.sources ?? []).forEach((src, i) => errs.push(...checkSchema(src, schema, schema, `${w} sources[${i}]`)));
  }
  if (!data.checklists?.titles?.first_90_days || !data.checklists?.titles?.catch_up) errs.push('checklists: both titles are needed');
  return errs;
}

/** data/emergency-steps.json: every item needs steps and at least one source; gas wording comes from emergency.json instead. */
export function checkEmergencySteps(data: Data, sourceSchema: Schema): string[] {
  const errs: string[] = [];
  const keys = vocabKeys(data.vocab);
  const schema = structuredClone(sourceSchema) as any;
  schema.properties.supports.items.properties.fields.items.pattern = '^(title|steps\\[\\d+\\])$';
  const ids = new Set<string>();
  for (const it of data.emergencySteps?.items ?? []) {
    const w = `emergency step ${it.id}`;
    if (ids.has(it.id)) errs.push(`${w}: id appears twice`);
    ids.add(it.id);
    if (!it.title) errs.push(`${w}: title is needed`);
    if (!Array.isArray(it.steps) || !it.steps.length) errs.push(`${w}: steps are needed`);
    errs.push(...checkConditions(it.shows_when, keys, w));
    if (!(it.sources?.length)) errs.push(`${w}: no source`);
    (it.sources ?? []).forEach((src, i) => errs.push(...checkSchema(src, schema, schema, `${w} sources[${i}]`)));
  }
  return errs;
}

/** The fixed personal notes (data/notes.json): a welcome line and twelve month lines, no digits or currency signs. */
export function checkNotes(notes: any): string[] {
  const errs: string[] = [];
  const lines: [string, unknown][] = [['welcome', notes?.welcome], ...Array.from({ length: 12 }, (_, i) => [`month ${i + 1}`, notes?.months?.[String(i + 1)]] as [string, unknown])];
  // No-frost month lines (Dapo 2026-12-03): optional, any of the twelve months.
  for (const [k, v] of Object.entries(notes?.months_no_frost ?? {})) {
    if (k === 'about') continue;
    if (!/^([1-9]|1[0-2])$/.test(k)) errs.push(`notes: months_no_frost has an unknown month "${k}"`);
    lines.push([`no-frost month ${k}`, v]);
  }
  // Condo month lines (Dapo's review of 495c0c3): optional; "N_no_frost" replaces the no-frost line.
  for (const set of ['months_condo', 'months_condo_no_balcony']) for (const [k, v] of Object.entries(notes?.[set] ?? {})) {
    if (k === 'about') continue;
    if (!/^([1-9]|1[0-2])(_no_frost)?$/.test(k)) errs.push(`notes: ${set} has an unknown month "${k}"`);
    if (set === 'months_condo_no_balcony' && /balcon/i.test(String(v))) errs.push(`notes: ${set} ${k} mentions a balcony`);
    lines.push([`${set} ${k}`, v]);
  }
  for (const [k, v] of lines) {
    if (typeof v !== 'string' || !v.trim()) errs.push(`notes: ${k} is missing`);
    else if (/[0-9$€£¢]/.test(v)) errs.push(`notes: ${k} has a digit or currency sign`);
    else if (v.length > 240) errs.push(`notes: ${k} is longer than 240 characters`);
  }
  return errs;
}

// ------------------------------------------------------------------ all
export function validateData(data: Data, sourceSchema: Schema): Report {
  const errors: string[] = [];
  errors.push(...checkVocab(data.vocab));
  const t = checkTasks(data, sourceSchema);
  errors.push(...t.errors);
  errors.push(...checkLookup(data), ...checkSystems(data), ...checkCosts(data), ...checkPlaces(data), ...checkEmergency(data, sourceSchema), ...checkChecklists(data, sourceSchema), ...checkEmergencySteps(data, sourceSchema));
  const tasks = data.tasks.flatMap((f) => f.tasks);
  return {
    errors,
    warnings: t.warnings,
    counts: {
      tasks: tasks.length,
      safety_tasks: tasks.filter((x) => x.safety).length,
      verified_sources: tasks.reduce((n, x) => n + (Array.isArray(x.sources) ? x.sources.length : 0), 0),
      lookup_entries: Object.keys(data.lookup.e).length,
      places: Object.keys(data.places.places).length,
      systems: data.systems.systems.length,
      shutoffs: data.emergency.shutoffs.length,
    },
  };
}

export { realDate };
