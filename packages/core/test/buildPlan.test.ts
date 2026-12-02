import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validatePlan } from '@homeguide/plan';
import { buildPlan, PlanError } from '../src/engine/buildPlan.ts';
import { data } from './helpers.ts';

const AS_OF = '2027-03-01';
const homes: Record<string, Record<string, string | boolean>> = {
  calgary: { postal_code: 'T2E 1A1', home_type: 'detached', year_built: '1980_99', heating_type: 'gas_furnace', gas_fuel: 'natural_gas' },
  toronto_condo: { postal_code: 'm5v 2t6', home_type: 'condo', year_built: '2000_14', heating_type: 'electric_baseboard' },
  rural_propane: { postal_code: 'K0L 1B0', home_type: 'detached', year_built: 'before_1950', heating_type: 'gas_furnace', gas_fuel: 'propane', water_source: 'well', sewer: 'septic' },
  miami: { postal_code: '33133', home_type: 'detached', cooling_type: 'central_ac' },
  fairbanks: { postal_code: '99709', home_type: 'detached', heating_type: 'oil_furnace', first_name: 'Dana' },
};

for (const [name, answers] of Object.entries(homes)) {
  test(`${name}: the stub plan is valid against plan.schema.json`, () => {
    const plan = buildPlan(answers, data(), AS_OF);
    assert.deepEqual(validatePlan(plan), []);
    assert.equal(plan.meta.data_version, data().dataVersion);
    assert.equal(plan.meta.as_of, AS_OF);
    assert.deepEqual([plan.tasks, plan.after_storm, plan.systems], [[], [], []]);
  });
  test(`${name}: the same answers give the same plan`, () => {
    assert.equal(JSON.stringify(buildPlan(answers, data(), AS_OF)), JSON.stringify(buildPlan({ ...answers }, data(), AS_OF)));
  });
}

test('units, place names and climate come from the postal code', () => {
  const ca = buildPlan(homes.calgary, data(), AS_OF);
  assert.deepEqual([ca.home.country, ca.units.currency, ca.units.temperature, ca.home.place_name.text], ['CA', 'CAD', 'C', 'near Calgary, AB']);
  const to = buildPlan(homes.toronto_condo, data(), AS_OF);
  assert.equal(to.home.postal_code, 'M5V 2T6');
  const mi = buildPlan(homes.miami, data(), AS_OF);
  assert.deepEqual([mi.home.country, mi.units.currency, mi.units.temperature, mi.home.place_name.text], ['US', 'USD', 'F', 'near Miami, FL']);
  assert.equal(mi.climate.frost_group, 'never');
  assert.equal(mi.climate.dates.last_frost, 'none');
  assert.ok(mi.climate.flags.some((f) => f.name === 'termite_zone'));
  assert.ok(mi.credits.some((c) => c.text.includes('Forest Service')));
  assert.ok(!ca.credits.some((c) => c.text.includes('Forest Service')));
});

test('flood comes from the answer: not sure or no answer counts as yes', () => {
  const yes = buildPlan(homes.calgary, data(), AS_OF);
  const no = buildPlan({ ...homes.calgary, flood: 'no' }, data(), AS_OF);
  assert.ok(yes.climate.flags.some((f) => f.name === 'flood_prone'));
  assert.ok(!no.climate.flags.some((f) => f.name === 'flood_prone'));
});

test('never-asked defaults: houses get outdoor taps and attics, condos do not', () => {
  assert.equal(buildPlan(homes.calgary, data(), AS_OF).home.answers.has_outdoor_tap, true);
  assert.equal(buildPlan(homes.toronto_condo, data(), AS_OF).home.answers.has_attic, false);
});

test('a postal code with no GeoNames name says "in <region>" (Puerto Rico)', () => {
  const pr = buildPlan({ postal_code: '00901' }, data(), AS_OF);
  assert.equal(pr.home.place_name.text, 'in Puerto Rico');
});

test('bad input fails cleanly, with every problem named', () => {
  assert.throws(() => buildPlan({ postal_code: 'ZZZ' }, data(), AS_OF), PlanError);
  assert.throws(() => buildPlan({ home_type: 'detached' }, data(), AS_OF), /missing required answer "postal_code"/);
  assert.throws(() => buildPlan({ postal_code: 'T2E', home_type: 'castle' }, data(), AS_OF), /home_type: "castle"/);
  assert.throws(() => buildPlan({ postal_code: 'T2E', has_moat: true }, data(), AS_OF), /unknown answer "has_moat"/);
  assert.throws(() => buildPlan({ postal_code: 'T2E' }, data(), '2027-02-30'), /asOf/);
  assert.throws(() => buildPlan({ postal_code: 'X9Z' }, data(), AS_OF), /no climate data/);
});

test('the engine never reads the clock or random numbers', () => {
  const realNow = Date.now, realRandom = Math.random;
  Date.now = () => { throw new Error('clock read'); };
  Math.random = () => { throw new Error('random used'); };
  try {
    for (const a of Object.values(homes)) buildPlan(a, data(), AS_OF);
  } finally {
    Date.now = realNow; Math.random = realRandom;
  }
});

test('engine files import no network, file, database, clock or Claude code', () => {
  const dirs = ['engine', 'answers'].map((d) => join(import.meta.dirname, '..', 'src', d));
  const files = [...dirs.flatMap((d) => readdirSync(d).map((f) => join(d, f))),
    join(import.meta.dirname, '..', 'src', 'data', 'lookup.ts'), join(import.meta.dirname, '..', 'src', 'data', 'conditions.ts')];
  const banned = [/from 'node:(fs|net|http|https|child_process|crypto)'/, /\bfetch\(/, /Date\.now/, /new Date\(\)/, /Math\.random/, /anthropic|supabase|stripe|resend/i];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const b of banned) assert.ok(!b.test(src), `${f} matches ${b}`);
  }
});

test('a US ZIP that has no ZCTA of its own uses its ZIP3 fallback', () => {
  const lookup = data().lookup.e;
  const zip = Object.keys(data().places.places).find((z) => /^\d{5}$/.test(z) && !lookup[z] && lookup[`${z.slice(0, 3)}*`])!;
  const plan = buildPlan({ postal_code: zip }, data(), AS_OF);
  assert.equal(plan.home.lookup_key, `${zip.slice(0, 3)}*`);
  assert.equal(plan.climate.confidence, 'fallback');
});
