// Engine stage 2: task selection and dates (docs/engine-spec.md). Uses the five sample homes in test/homes/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plan } from '@homeguide/plan';
import { buildPlan } from '../src/engine/buildPlan.ts';
import { toDate } from '../src/engine/dates.ts';
import { data } from './helpers.ts';

const dir = join(import.meta.dirname, 'homes');
const homes = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => {
  const h = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  return [f.replace('.json', ''), { ...h, plan: buildPlan(h.answers, data(), h.as_of) as Plan }];
}));
const ids = (p: Plan) => new Set(p.tasks.map((t) => t.id));
const storm = (p: Plan) => new Map(p.after_storm.map((t) => [t.id, t.event]));
const task = (p: Plan, id: string) => p.tasks.find((t) => t.id === id);

test('there are five sample homes', () => {
  assert.deepEqual(Object.keys(homes), ['calgary-house', 'fairbanks-house', 'miami-house', 'rural-propane', 'toronto-condo']);
});

for (const [name, h] of Object.entries(homes)) {
  test(`${name}: every date is a Saturday on or after asOf, and catch-ups are too`, () => {
    for (const t of h.plan.tasks) for (const d of [...t.plan_dates, ...(t.catch_up_date ? [t.catch_up_date] : [])]) {
      assert.equal(toDate(d).getUTCDay(), 6, `${t.id} ${d}`);
      assert.ok(d >= h.as_of, `${t.id} ${d}`);
    }
  });
  test(`${name}: at most 5 catch-ups, and tasks are sorted by date`, () => {
    assert.ok(h.plan.tasks.filter((t: any) => t.catch_up_date).length <= 5);
    const first = h.plan.tasks.map((t: any) => t.catch_up_date ?? t.plan_dates[0]);
    assert.deepEqual(first, [...first].sort());
  });
  test(`${name}: nothing is listed twice, and after-storm items aren't dated`, () => {
    const all = [...h.plan.tasks.map((t: any) => t.id), ...h.plan.after_storm.map((t: any) => t.id)];
    assert.equal(new Set(all).size, all.length);
  });
  test(`${name}: pipe-freeze-warning is on the after-storm list wherever it can freeze, and not where it never does`, () => {
    assert.equal(storm(h.plan).get('pipe-freeze-warning'), h.plan.climate.frost_group === 'never' ? undefined : 'freeze_warning');
  });
}

test('condo: no house-only tasks, condo tasks in; houses get outdoor taps and attics', () => {
  const condo = homes['toronto-condo'].plan, house = homes['calgary-house'].plan;
  const houseOnly = data().tasks.flatMap((f) => f.tasks).filter((t) => t.conditions.includes('!home_type=condo')).map((t) => t.id);
  for (const id of houseOnly) assert.ok(!ids(condo).has(id), id);
  assert.ok(ids(condo).has('condo-reserve-fund-review'));
  assert.ok(ids(house).has('outdoor-tap-winterize') && ids(house).has('attic-inspect'));
  assert.ok(!ids(condo).has('outdoor-tap-winterize') && !ids(condo).has('attic-inspect'));
});

test('Miami never freezes: no freeze-only tasks, frost-dated tasks on the fixed dates, termites on', () => {
  const p = homes['miami-house'].plan;
  for (const id of ['outdoor-tap-winterize', 'pipe-insulate', 'sprinkler-winterize', 'pool-close', 'winter-humidity-check', 'ac-fall-shutdown']) {
    assert.ok(!ids(p).has(id) && !storm(p).has(id), id);
  }
  assert.equal(p.climate.frost_group, 'never');
  assert.deepEqual(task(p, 'termite-prevention')?.plan_dates, ['2027-03-20']);   // 1 March + 14 days, then Saturday
  assert.deepEqual(task(p, 'termite-inspection')?.plan_dates, ['2027-04-03']);   // 1 March + 30 days, then Saturday
  assert.deepEqual(task(p, 'gfci-test')?.plan_dates, ['2027-03-06', '2027-12-04']); // fixed 1 March and 1 December
});

test('Miami has no heating season: heating-tied tasks are dated from the end of the cooling season', () => {
  const p = homes['miami-house'].plan;
  assert.equal(p.climate.dates.heating_season_start, 'none');
  assert.deepEqual(task(p, 'heat-pump-service')?.plan_dates, ['2027-09-11']);   // 16 Oct - 30 days, Saturday before
});

test('freezes-some-years place: freeze tasks become freeze-warning items', () => {
  const p = buildPlan({ postal_code: '85004', home_type: 'detached', has_sprinklers: true, has_pool: true }, data(), '2027-03-01');
  assert.equal(p.climate.frost_group, 'some_years');
  const s = storm(p);
  for (const id of ['outdoor-tap-winterize', 'pipe-insulate', 'sprinkler-winterize', 'pool-close']) assert.equal(s.get(id), 'freeze_warning', id);
  assert.equal(s.get('outdoor-tap-reopen'), 'after_freeze');
  assert.ok(!s.has('ac-fall-shutdown') && !s.has('winter-humidity-check') && !ids(p).has('ac-fall-shutdown'));
});

test('"not sure" never hides a safety task, but leaves out equipment-specific ones', () => {
  const p = buildPlan({ postal_code: 'T2E 1A1' }, data(), '2027-03-01');
  for (const id of ['heating-clearance', 'heating-vents-clear', 'wh-relief-valve-test', 'alarm-test-monthly']) assert.ok(ids(p).has(id), id);
  for (const id of ['hvac-filter-check', 'heat-pump-service', 'wh-tank-flush']) assert.ok(!ids(p).has(id), id);
  assert.equal(p.home.answers.has_co_source, true);
  assert.equal(p.home.answers.fuel_burning_heat, null);
});

test('seasonal tasks: Fairbanks filter checks run in the heating window only (no cooling)', () => {
  const t = task(homes['fairbanks-house'].plan, 'hvac-filter-check')!;
  assert.equal(t.repeat_rule, 'Seasonal, every 30 days');
  assert.deepEqual(t.season_windows, [{ start: '0826', end: '0522' }]);
  assert.equal(t.due_month_label, 'Monthly, August to May');
});

test('repeat rules follow the worksheet spec', () => {
  const p = homes['calgary-house'].plan;
  assert.equal(task(p, 'alarm-coverage-check')?.repeat_rule, 'One time');
  assert.equal(task(p, 'alarm-test-monthly')?.repeat_rule, 'Every 30 days');
  assert.equal(task(p, 'wh-relief-valve-test')?.repeat_rule, 'Every 365 days');
  assert.match(task(p, 'gutter-clean')!.repeat_rule, /^Climate event/);
});

test('climate boost raises priority by one, capped at 5', () => {
  const p = homes['calgary-house'].plan;
  const raw = Object.fromEntries(data().tasks.flatMap((f) => f.tasks).map((t) => [t.id, t.priority]));
  for (const t of p.tasks) assert.ok(t.priority === raw[t.id] || t.priority === Math.min(5, raw[t.id] + 1), t.id);
});

test('a later asOf moves the dates on: nothing before asOf, and the same answers still give the same plan', () => {
  const h = homes['calgary-house'];
  const later = buildPlan(h.answers, data(), '2027-09-15');
  for (const t of later.tasks) assert.ok(t.plan_dates.every((d) => d >= '2027-09-15'), t.id);
  assert.equal(JSON.stringify(later), JSON.stringify(buildPlan(h.answers, data(), '2027-09-15')));
});

test('condos skip wildfire defensible space; wildfire smoke stays on the after-storm list', () => {
  const condo = homes['toronto-condo'].plan;
  assert.ok(!ids(condo).has('wildfire-defensible-space'));
  assert.ok(storm(condo).has('wildfire-smoke-actions'));
  assert.ok(ids(homes['calgary-house'].plan).has('wildfire-defensible-space'));
});

test('heating "not sure": no furnace or boiler service, one general heating service task instead, CO alarms kept', () => {
  for (const ht of ['not_sure', 'other']) {
    const p = buildPlan({ postal_code: 'T2E 1A1', heating_type: ht }, data(), '2027-03-01');
    assert.ok(ids(p).has('heating-service-general'), ht);
    for (const id of ['fuel-furnace-service', 'boiler-service', 'heat-pump-service']) assert.ok(!ids(p).has(id), `${ht} ${id}`);
    for (const id of ['alarm-coverage-check', 'alarm-test-monthly', 'alarm-batteries-dates']) assert.ok(ids(p).has(id), `${ht} ${id}`);
  }
  assert.ok(!ids(homes['calgary-house'].plan).has('heating-service-general'));
});

test('seasonal task with no local season: safety tasks get one yearly date, others are dropped', () => {
  // Miami has no heating season. A wood stove's ash check (safety) becomes once a year; a furnace filter check
  // (not safety) with no cooling to share is dropped.
  const p = buildPlan({ postal_code: '33133', home_type: 'detached', heating_type: 'gas_furnace', cooling_type: 'none', has_wood_stove: true }, data(), '2027-03-01');
  const ash = task(p, 'wood-burning-ash-check')!;
  assert.equal(ash.repeat_rule, 'Climate event');
  assert.equal(ash.frequency, 'yearly');
  assert.deepEqual(ash.season_windows, []);
  assert.equal(ash.plan_dates.length, 1);
  assert.ok(!ids(p).has('hvac-filter-check'));
});

test('levelling keeps tasks in their season: spring yard cleanup lands in April or May (Calgary, Fairbanks)', () => {
  const fairbanks = buildPlan({ ...homes['fairbanks-house'].answers, has_lawn: true }, data(), '2027-03-01');
  for (const [name, p] of [['calgary', homes['calgary-house'].plan], ['fairbanks with a lawn', fairbanks]] as const) {
    const d = task(p, 'lawn-spring-cleanup')!.plan_dates[0];   // last frost + 14 days would be June in both
    assert.ok(['04', '05'].includes(d.slice(5, 7)), `${name} ${d}`);
  }
});

test('no Saturday has more than 4 climate-dated tasks in Calgary, and the old Aug 21 pile-up is spread out', () => {
  const p = homes['calgary-house'].plan;
  const count = new Map<string, number>();
  for (const t of p.tasks) if (!t.repeat_rule.includes('30 days')) for (const d of t.plan_dates) count.set(d, (count.get(d) ?? 0) + 1);
  assert.ok(Math.max(...count.values()) <= 4, JSON.stringify([...count].filter(([, n]) => n > 4)));
  // prep tasks moved earlier, never past their anchor (heating season starts Sep 22, fall prep Sep 21)
  for (const id of ['fuel-furnace-service', 'rodent-proofing', 'attic-inspect', 'pipe-insulate']) assert.ok(task(p, id)!.plan_dates[0] <= '2027-08-21', id);
});

test('lead service line follows each source\'s cutoff: Canada before 1975, US before 1986; "not sure" still shows it', () => {
  const has = (answers: Record<string, string>) => ids(buildPlan(answers, data(), '2027-03-01')).has('lead-service-line');
  assert.equal(has({ postal_code: 'T2E 1A1', year_built: '1980_99' }), false);
  assert.equal(has({ postal_code: 'T2E 1A1', year_built: '1950_79' }), true);
  assert.equal(has({ postal_code: '33133', year_built: '1980_99' }), true);
  assert.equal(has({ postal_code: 'T2E 1A1', year_built: 'not_sure' }), true);
});

test('lead paint follows each source\'s cutoff: Canada before 1990, US before 1978; "not sure" still shows it', () => {
  const has = (answers: Record<string, string>) => ids(buildPlan(answers, data(), '2027-03-01')).has('lead-paint-check');
  assert.equal(has({ postal_code: 'T2E 1A1', year_built: '1980_99' }), true);
  assert.equal(has({ postal_code: '33133', year_built: '1980_99' }), false);
  assert.equal(has({ postal_code: '33133', year_built: '1950_79' }), true);
  assert.equal(has({ postal_code: '33133', year_built: 'not_sure' }), true);
});

test('pipe-freeze-warning is kept by the climate rule, not the safety flag: Houston and Orlando keep it, Miami never freezes', () => {
  const all = data().tasks.flatMap((f) => f.tasks);
  assert.equal(all.find((t) => t.id === 'pipe-freeze-warning')!.safety, false, 'no longer a safety task (Dapo 2026-12-03)');
  const at = (zip: string) => buildPlan({ postal_code: zip, home_type: 'detached' }, data(), '2027-03-01');
  const houston = at('77002'), orlando = at('32801'), miami = at('33133');
  // Our climate data puts Houston in the "freezes most years" group (hard freezes on record); Orlando is the "freezes some years" case.
  assert.equal(houston.climate.frost_group, 'regular');
  assert.equal(orlando.climate.frost_group, 'some_years');
  assert.equal(miami.climate.frost_group, 'never');
  assert.equal(storm(houston).get('pipe-freeze-warning'), 'freeze_warning');
  assert.equal(storm(orlando).get('pipe-freeze-warning'), 'freeze_warning');
  assert.ok(!storm(miami).has('pipe-freeze-warning') && !ids(miami).has('pipe-freeze-warning'));
  // A second Houston ZIP, for good measure.
  assert.equal(storm(at('77024')).get('pipe-freeze-warning'), 'freeze_warning');
});

test('"not sure" rules (Dapo 2026-12-03): roof check for every house whatever the roof; gutters, shed and skylights count as yes; cooling stays as is', () => {
  const at = (extra: Record<string, string | boolean>) => buildPlan({ postal_code: 'T2E 1A1', home_type: 'detached', ...extra }, data(), '2027-03-01');
  for (const roof of ['asphalt_shingle', 'metal', 'tile_slate', 'wood_shake', 'flat', 'not_sure']) {
    for (const home_type of ['detached', 'townhouse', 'mobile']) assert.ok(ids(at({ roof_material: roof, home_type })).has('roof-ground-inspection'), `${home_type} ${roof}`);
  }
  assert.ok(ids(at({ roof_material: 'flat' })).has('flat-roof-inspect'));
  assert.ok(!ids(at({ roof_material: 'not_sure' })).has('flat-roof-inspect'), 'material still picks the roof-specific tasks');
  assert.ok(!ids(at({ home_type: 'condo' })).has('roof-ground-inspection'));
  // Not sure (no answer) counts as yes for houses, townhouses and mobile homes; an explicit no is no; condos stay no.
  const pairs: [string, string][] = [['has_gutters', 'gutter-clean'], ['has_shed', 'shed-check'], ['has_skylights', 'skylight-check']];
  for (const [key, task] of pairs) {
    for (const home_type of ['detached', 'townhouse', 'mobile']) assert.ok(ids(at({ home_type })).has(task), `${home_type} ${key} not sure`);
    assert.ok(!ids(at({ [key]: false })).has(task), `${key} no`);
    assert.ok(ids(at({ [key]: true })).has(task), `${key} yes`);
  }
  const condo = at({ home_type: 'condo' });
  assert.equal(condo.home.answers.has_shed, false);
  assert.equal(condo.home.answers.has_skylights, false);
  assert.ok(!ids(at({ cooling_type: 'not_sure' })).has('ac-spring-startup'), 'cooling "not sure" still hides the AC startup');
});

test('flood-season-prep says nothing about a basement in a home without one (Miami is on a slab)', () => {
  const t = (p: Plan) => task(p, 'flood-season-prep')!;
  const miami = homes['miami-house'].plan, calgary = homes['calgary-house'].plan;
  assert.equal(homes['miami-house'].answers.foundation, 'slab');
  for (const s of [t(miami).title, ...t(miami).how, ...t(miami).how_short]) assert.ok(!/basement/i.test(s), s);
  assert.equal(t(miami).title, 'Flood-proof your home before the wet season');
  assert.ok(t(calgary).how.includes('Start with the basement, where water gets in first.'), 'basement homes get the basement step');
});
