// Engine stage 3: systems (My home / What's coming), costs, climate box, emergency rows. Uses test/homes/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import { buildPlan } from '../src/engine/buildPlan.ts';
import { data } from './helpers.ts';

const dir = join(import.meta.dirname, 'homes');
const H = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
  const h = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  return [f.replace('.json', ''), buildPlan(h.answers, data(), h.as_of) as Plan];
}));
const sys = (p: Plan, row: string) => p.systems.find((s) => s.row === row);

test('rows: condos have no roof row; heat pump for heating and cooling is one row', () => {
  assert.ok(!sys(H['toronto-condo'], 'roof'));
  assert.deepEqual(H['miami-house'].systems.map((s) => s.row), ['roof', 'heating', 'water_heater']);
  assert.deepEqual(H['calgary-house'].systems.map((s) => s.row), ['roof', 'heating', 'water_heater', 'air_conditioning', 'sump_pump']);
});

test('a given age range sets the year: this year minus the middle of the range, "From your answers"', () => {
  const roof = sys(H['calgary-house'], 'roof')!;   // 10-15 years in 2027 -> 2027 - 12.5 = 2014.5 -> 2014 (halves round down)
  assert.deepEqual([roof.label, roof.plan_year, roof.plan_source, roof.status], ['Roof: asphalt shingle', 2014, 'From your answers', 'OK']);
  const furnace = sys(H['rural-propane'], 'heating')!;   // over 15 -> 2027 - 17.5 = 2009.5 -> 2009, age 18: Watch (15-30)
  assert.deepEqual([furnace.plan_year, furnace.status], [2009, 'Watch']);
});

test('not asked or not sure: replaced once in an older home; status by age only, so an estimate alone never sets Watch (Dapo 2026-12-03)', () => {
  const ac = sys(H['calgary-house'], 'air_conditioning')!;   // home ~1990, life 15-20: (15+20)/4 = 8.75 -> 2018
  assert.deepEqual([ac.plan_year, ac.plan_source, ac.watch_at_least, ac.status], [2018, 'Estimated from year built', true, 'OK']);
  assert.ok(ac.tip);
  const sump = sys(H['calgary-house'], 'sump_pump')!;   // "about 10 years", no high figure: 10 / 2 = 5 -> 2022
  assert.deepEqual([sump.plan_year, sump.life_text, sump.status], [2022, 'about 10 years', 'OK']);
});

test('a home younger than the low end keeps its original system', () => {
  const p = buildPlan({ postal_code: 'T2E 1A1', year_built: '2015_plus', heating_type: 'gas_furnace' }, data(), '2027-03-01');
  const h = sys(p, 'heating')!;   // built ~2019, 8 years < 15
  assert.deepEqual([h.plan_year, h.watch_at_least, h.status], [2019, false, 'OK']);
});

test('past the high end is Plan to replace; open-ended figures never are', () => {
  const p = buildPlan({ postal_code: 'T2E 1A1', water_heater_type: 'tank_gas', water_heater_age: 'over_15' }, data(), '2027-03-01');
  assert.equal(sys(p, 'water_heater')!.status, 'Plan to replace');   // 18 years > 15
  const q = buildPlan({ postal_code: 'T2E 1A1', water_heater_type: 'tankless_gas', water_heater_age: 'over_15' }, data(), '2027-03-01');
  assert.equal(sys(q, 'water_heater')!.status, 'OK');   // "20+ years": Watch only from 20
});

test('no typical life on record: the row is left out until it is sourced (Dapo, review of 495c0c3, C2)', () => {
  for (const a of [{ heating_type: 'wood_stove' }, { heating_type: 'radiant_floor' }, { water_heater_type: 'heat_pump' }]) {
    const p = buildPlan({ postal_code: 'T2E 1A1', ...a }, data(), '2027-03-01');
    assert.ok(p.systems.every((s) => s.life_text), JSON.stringify(a));
  }
  assert.equal(sys(buildPlan({ postal_code: 'T2E 1A1', heating_type: 'wood_stove' }, data(), '2027-03-01'), 'heating'), undefined);
  // Electric baseboards: DOE's electric heating figure, 20+ years, open-ended (Dapo, review of 3be2592).
  const bb = sys(H['toronto-condo'], 'heating')!;
  assert.deepEqual([bb.label, bb.life_text, bb.status, bb.status_text], ['Heating: electric baseboard', '20+ years', 'OK', null]);
});

test("What's coming costs come from the PDF fields, in the buyer's currency", () => {
  assert.deepEqual(sys(H['calgary-house'], 'heating')!.cost, { low: 4000, high: 6750, open_ended: true, currency: 'CAD', note: 'can run higher in big cities' });
  assert.deepEqual(sys(H['miami-house'], 'water_heater')!.cost, { low: 600, high: 3100, open_ended: false, currency: 'USD', note: null });
  const metal = buildPlan({ postal_code: '33133', roof_material: 'metal' }, data(), '2027-03-01');
  assert.deepEqual(sys(metal, 'roof')!.cost, { low: null, high: null, open_ended: false, currency: 'USD', note: 'Costs vary widely. Get a quote from a licensed pro.' });
  assert.deepEqual(sys(H['fairbanks-house'], 'heating')!.cost, { low: 2500, high: 6000, open_ended: false, currency: 'USD', note: null });   // oil furnace (HomeGuide, 2026-12-02)
  assert.deepEqual(sys(H['miami-house'], 'heating')!.cost, { low: 4000, high: 12000, open_ended: false, currency: 'USD', note: null });   // US heat pump, HomeGuide air-source page
  const ms = buildPlan({ postal_code: 'M5V 2T6', heating_type: 'mini_split' }, data(), '2027-03-01');
  assert.deepEqual(sys(ms, 'heating')!.cost, { low: 3000, high: 7000, open_ended: false, currency: 'CAD', note: null });
  const ef = buildPlan({ postal_code: 'T2E 1A1', heating_type: 'electric_furnace' }, data(), '2027-03-01');
  assert.deepEqual(sys(ef, 'heating')!.cost, { low: 4000, high: 8000, open_ended: false, currency: 'CAD', note: null });   // Enbridge Sustain
});

test('emergency rows follow the shows-when rules', () => {
  const ids = (p: Plan) => p.emergency.shutoffs.map((s) => s.id);
  assert.deepEqual(ids(H['calgary-house']), ['water', 'gas', 'electrical', 'furnace_switch']);
  assert.deepEqual(ids(H['rural-propane']), ['water', 'propane_ca', 'electrical', 'furnace_switch']);
  assert.deepEqual(ids(H['toronto-condo']), ['water', 'electrical']);
  const notSure = buildPlan({ postal_code: '33133', water_heater_type: 'tank_gas', gas_fuel: 'not_sure' }, data(), '2027-03-01');
  assert.deepEqual(ids(notSure), ['water', 'gas', 'propane_us', 'electrical']);
  assert.ok(H['rural-propane'].emergency.who_to_call.some((c) => c.id === 'propane_supplier'));
  assert.ok(!H['rural-propane'].emergency.who_to_call.some((c) => c.id === 'gas_emergency'));
});

test('condo water line adds "Ask your building manager."; houses do not', () => {
  assert.ok(H['toronto-condo'].emergency.shutoffs[0].where_to_look.endsWith('Ask your building manager.'));
  assert.ok(!H['calgary-house'].emergency.shutoffs[0].where_to_look.includes('building manager'));
});

test('contractor trades in the spec order, with the shows-when rules', () => {
  assert.deepEqual(H['toronto-condo'].emergency.trades, ['Plumber', 'Electrician', 'Heating and cooling', 'Condo manager or board']);
  assert.deepEqual(H['fairbanks-house'].emergency.trades, ['Plumber', 'Electrician', 'Heating and cooling', 'Roofer', 'Septic service', 'Well and pump service', 'Chimney sweep', 'Garage door']);
});

test('climate box: flags with labels, unknown flags, frost group', () => {
  const m = H['miami-house'].climate;
  assert.ok(m.flags.some((f) => f.name === 'hurricane_prone' && f.label === 'Hurricanes'));
  assert.equal(m.frost_group, 'never');
  assert.deepEqual(H['calgary-house'].climate.unknown_flags.map((f) => f.name), ['drought', 'wildfire_risk']);
});

test('roof type "not sure": no roof row (no typical life to show; Dapo, review of 495c0c3, C2)', () => {
  const p = buildPlan({ postal_code: 'T2E 1A1', home_type: 'detached', roof_material: 'not_sure' }, data(), '2027-03-01');
  assert.equal(sys(p, 'roof'), undefined);
});

test('checklist: First 90 days for under a year, Catch-up otherwise; items follow their conditions', () => {
  const condo = H['toronto-condo'].checklist!, house = H['calgary-house'].checklist!;
  assert.equal(condo.title, 'First 90 days');
  assert.equal(house.title, 'Catch-up checklist');
  const ids = (c: typeof house) => c.items.map((i) => i.id);
  assert.ok(ids(condo).includes('condo-bylaws') && !ids(house).includes('condo-bylaws'));
  assert.ok(ids(house).includes('find-furnace-switch') && ids(house).includes('find-gas-valve') && ids(house).includes('co-alarm-every-level'));
  assert.ok(!ids(house).includes('water-heater-breaker'));   // gas tank
  for (const it of [...condo.items, ...house.items]) if (it.safety) assert.ok(it.sources.length > 0, it.id);
  const ns = buildPlan({ postal_code: 'T2E 1A1' }, data(), '2027-03-01').checklist!;
  assert.ok(!ns.items.some((i) => i.id === 'find-furnace-switch'));   // heating type not sure: no heating items
  assert.ok(ns.items.some((i) => i.id === 'co-alarm-every-level'));          // "not sure" counts as a CO source
  assert.ok(ns.items.some((i) => i.id === 'find-water-shutoff'));            // home type not sure: the water card still shows
});

test('status boundaries: OK below the low end, Watch from low to high, Plan to replace only past the high end', () => {
  // Calgary build year 2027 (as_of 2027-03-01). Gas furnace 15-30 years; over_15 gives 2009 (age 18).
  const at = (age: string) => sys(buildPlan({ postal_code: 'T2E 1A1', heating_type: 'gas_furnace', heating_age: age }, data(), '2027-03-01'), 'heating')!;
  assert.equal(at('10_15').status, 'OK');      // 2015, age 12 < 15
  assert.equal(at('over_15').status, 'Watch'); // 2009, age 18
  for (const h of Object.values(H)) for (const s of h.systems) {
    if (s.life_low == null || s.plan_year == null) continue;
    const age = 2027 - s.plan_year;
    const want = s.life_high != null && age > s.life_high ? 'Plan to replace' : age >= s.life_low ? 'Watch' : 'OK';
    assert.equal(s.status, want, `${s.label}: age ${age}`);
    assert.notEqual(s.plan_source, 'You told us');
  }
});
