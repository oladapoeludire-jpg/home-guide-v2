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
  test(`${name}: pipe-freeze-warning is always on the after-storm list`, () => {
    assert.equal(storm(h.plan).get('pipe-freeze-warning'), 'freeze_warning');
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
