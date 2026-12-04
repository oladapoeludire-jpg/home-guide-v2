// Climate-fit wording (Dapo's review of e0a31e9, item 2): a frost-free home with no heating season never sees snow, ice
// dams, meltwater or a heating season that doesn't exist. Also How often in plain words, and storm events gated by risk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import { buildPlan } from '../src/engine/buildPlan.ts';
import { data, REPO } from './helpers.ts';

const COLD = /\b(snow\w*|ice dams?|icy|icicles?|frost\w*|freez\w*|frozen|meltwater|winter\w*|heating season)\b/gi;
/**
 * Left as they are, and listed for Dapo: the wording is not about the local climate.
 * radon-test: its sources say test with the house closed up, "fall and winter" in cold places.
 * hvac-filter-check: an AC coil can freeze in any climate when the filter is clogged.
 */
const LEFT_FOR_DAPO: Record<string, RegExp> = { 'radon-test': /^winter$/i, 'hvac-filter-check': /^freeze$/i };

const intake = data().vocab.intake;
const HEATING = intake.find((q) => q.key === 'heating_type')!.values!.map((v) => v.value);

/** Miami with every yes/no feature on, and the choices that bring in the most outdoor and basement jobs. */
function miami(extra: Record<string, unknown>): Plan {
  const want: Record<string, string> = {
    postal_code: '33133', home_type: 'detached', year_built: '1950_79', foundation: 'unfinished_basement', roof_material: 'asphalt_shingle',
    siding: 'wood', deck_material: 'wood', driveway: 'asphalt', patio_material: 'concrete', water_source: 'well', sewer: 'septic',
    cooling_type: 'central_ac', water_heater_type: 'tank_gas',
  };
  const answers: Record<string, unknown> = {};
  for (const q of intake) {
    if (q.type === 'bool') answers[q.key] = true;
    else if (want[q.key] && (q.type !== 'choice' || q.values!.some((v) => v.value === want[q.key]))) answers[q.key] = want[q.key];
  }
  return buildPlan({ ...answers, ...extra } as never, data(), '2027-03-01') as Plan;
}

function coldWords(p: Plan): string[] {
  const hits: string[] = [];
  for (const t of [...p.tasks, ...p.after_storm]) {
    const texts = [t.title, t.why, ...t.how, ...t.how_short, (t as { how_often?: string }).how_often ?? '', (t as { due_month_label?: string }).due_month_label ?? ''];
    for (const s of texts) for (const m of s.matchAll(COLD)) {
      if (LEFT_FOR_DAPO[t.id]?.test(m[1])) continue;
      hits.push(`${t.id}: "${m[1]}" in ${s}`);
    }
  }
  return hits;
}

test('Miami with every feature on, for each heating type: no snow, ice dams, frost, meltwater or heating-season wording', () => {
  for (const h of HEATING) {
    for (const flood of ['yes', 'no']) {
      const p = miami({ heating_type: h, boiler_fuel: 'gas', flood });
      assert.deepEqual(coldWords(p), [], `${h}, flood ${flood}`);
    }
  }
});

test('the Miami golden plan has no cold-climate wording', () => {
  const p = JSON.parse(readFileSync(join(REPO, 'packages', 'core', 'test', 'golden', 'miami-house.plan.json'), 'utf8')) as Plan;
  assert.deepEqual(coldWords(p), []);
});

test('after a storm: heavy snow only where heavy snow is a listed risk', () => {
  const ids = (p: Plan) => p.after_storm.map((t) => t.id);
  const m = miami({ heating_type: 'heat_pump' });
  for (const id of ['after-heavy-snow-roof', 'heating-vents-after-snow']) assert.ok(!ids(m).includes(id) && !m.tasks.some((t) => t.id === id), `Miami: ${id}`);
  const calgary = buildPlan({ postal_code: 'T2E 1A1', home_type: 'detached', heating_type: 'gas_furnace' }, data(), '2027-03-01') as Plan;
  assert.ok(ids(calgary).includes('after-heavy-snow-roof'), 'Calgary keeps the snow roof check');
});

test('heating-season tasks use their no-heating-season wording where there is no heating season', () => {
  const p = miami({ heating_type: 'heat_pump' });
  const t = p.tasks.find((x) => x.id === 'thermostat-check')!;
  assert.equal(t.title, 'Check the thermostat once a year');
  const calgary = buildPlan({ postal_code: 'T2E 1A1', heating_type: 'gas_furnace' }, data(), '2027-03-01') as Plan;
  assert.notEqual(calgary.tasks.find((x) => x.id === 'thermostat-check')!.title, 'Check the thermostat once a year');
});

test('How often: plain words, and never names a climate date the home does not have', () => {
  const all = (p: Plan) => p.tasks.map((t) => (t as { how_often: string }).how_often);
  // Dapo 2026-12-03 (second round): no label joins two date ranges, and a climate event shows its own date, not the job's.
  const PATTERN = /^(Once|Every month|Every spring|Yearly, on a cold winter morning|Every month, [A-Z][a-z]+ to [A-Z][a-z]+|Every month while the heat or AC is in use|Every \d+ years|Yearly|Yearly \((early|mid-|late) ?[A-Z][a-z]+\)|Yearly, (around|before|after) (the last frost|the first frost|snowmelt|leaf fall) \((early|mid-|late) ?[A-Z][a-z]+\)|Yearly, before [a-z ]+ season \((starts|ends) [A-Z][a-z]+ \d+\)|Yearly, before [a-z ]+ season ends \([A-Z][a-z]+ \d+\)|Yearly, as [a-z ]+ season (starts|ends) \([A-Z][a-z]+ \d+\)|Yearly, after [a-z ]+ season (starts \([A-Z][a-z]+ \d+\)|\(ends [A-Z][a-z]+ \d+\))|Twice a year \((early|mid-|late) ?[A-Z][a-z]+ and (early|mid-|late) ?[A-Z][a-z]+\))$/;
  for (const p of [miami({ heating_type: 'heat_pump' }), buildPlan({ postal_code: 'T2E 1A1', heating_type: 'gas_furnace', has_lawn: true }, data(), '2027-03-01') as Plan]) {
    for (const w of all(p)) assert.match(w, PATTERN);
  }
  const m = all(miami({ heating_type: 'heat_pump' }));
  assert.ok(!m.some((w) => /heating season|snowmelt|frost/.test(w)), 'Miami never hears of a heating season, snowmelt or frost');
  const c = buildPlan({ postal_code: 'T2E 1A1', heating_type: 'gas_furnace' }, data(), '2027-03-01') as Plan;
  const ac = c.tasks.find((t) => t.id === 'once-alarm-inventory' || t.repeat_rule === 'One time');
  if (ac) assert.equal((ac as { how_often: string }).how_often, 'Once');
  assert.ok(c.tasks.some((t) => /^Yearly, (around|before|after) /.test((t as { how_often: string }).how_often)), 'Calgary names its climate dates');
  // Dapo's two examples: hail season starts May 1 in Calgary, and snowmelt is mid-April.
  const how = (p: Plan, id: string) => (p.tasks.find((t) => t.id === id) as { how_often: string } | undefined)?.how_often;
  assert.equal(how(c, 'hail-season-prep'), 'Yearly, before hail season (starts May 1)');
  assert.equal(how(c, 'grading-check'), 'Yearly, after snowmelt (mid-April)');
  // Dapo's two fixes to 0.7.1 (2026-12-04): window condensation and the tornado plan aren't tied to a frost.
  assert.equal(how(c, 'winter-humidity-check'), 'Yearly, on a cold winter morning');
  assert.equal(how(c, 'tornado-shelter-plan'), 'Every spring');
  const golden = ['calgary-house', 'fairbanks-house', 'miami-house', 'rural-propane', 'toronto-condo']
    .map((h) => JSON.parse(readFileSync(join(REPO, 'packages', 'core', 'test', 'golden', `${h}.plan.json`), 'utf8')) as Plan);
  for (const p of golden) for (const id of ['winter-humidity-check', 'tornado-shelter-plan']) assert.ok(!/frost/.test(how(p, id) ?? ''), `${id}: no frost`);
});

test('Miami month introductions for April, September and November fit a place with no frost and no heating season', () => {
  const notes = JSON.parse(readFileSync(join(REPO, 'data', 'notes.json'), 'utf8'));
  for (const m of ['4', '9', '11']) {
    assert.ok(notes.months_no_frost[m], `month ${m}`);
    assert.ok(!COLD.test(notes.months_no_frost[m]), notes.months_no_frost[m]);
    COLD.lastIndex = 0;
  }
});

test('hurricane flag in Canada: 5 or more storms of any status within 200 km (Dapo, review of c7cdd66)', () => {
  const flag = (pc: string) => (buildPlan({ postal_code: pc, heating_type: 'gas_furnace' }, data(), '2027-03-01') as Plan).climate.flags.some((f) => f.name === 'hurricane_prone');
  for (const pc of ['M5V 2T6', 'H2X 1Y4']) assert.equal(flag(pc), false, `${pc}: no hurricanes`);
  for (const pc of ['B3H 1A1', 'C1A 1A1', 'E1C 1A1', 'E2L 1A1', 'E3B 1A1', 'A1C 1A1', 'A2H 1A1', 'G4X 1A1']) assert.equal(flag(pc), true, `${pc}: hurricanes`);
  assert.equal(flag('33133'), true, 'Miami keeps it (FEMA)');
});
