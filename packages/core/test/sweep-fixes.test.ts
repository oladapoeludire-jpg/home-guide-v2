// Engine changes from the sweep (Dapo's review of c7cdd66): engine-spec §3.8 (no_snow, lacks) and §4.1 (twice-yearly
// jobs in a short frost season), plus two condition fixes in the data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan } from '../src/engine/buildPlan.ts';
import { data } from './helpers.ts';

const plan = (answers: Record<string, unknown>, asOf = '2026-12-15') => buildPlan(answers as never, data(), asOf);
const house = { home_type: 'detached', year_built: '1980_99', heating_type: 'heat_pump', cooling_type: 'heat_pump', water_heater_type: 'tank_electric',
  foundation: 'unfinished_basement', roof_material: 'asphalt_shingle', has_window_wells: true, has_gutters: true, has_disposal: true, has_dishwasher: true,
  has_hot_tub: true, has_lawn: true, has_trees_near_house: true };

test('§4.1: in a short frost season (Houston: first frost Dec 25, last frost Feb 2) a twice-yearly frost job uses 1 March and 1 December', () => {
  for (const asOf of ['2026-12-15', '2027-03-01']) {
    const p = plan({ postal_code: '77002', ...house }, asOf);
    const t = p.tasks.find((x) => x.id === 'disposal-clean')!;
    assert.equal(t.plan_dates.length, 2);
    assert.notEqual(t.plan_dates[0].slice(0, 7), t.plan_dates[1].slice(0, 7), `${asOf}: ${t.plan_dates}`);
  }
  // A long frost season keeps its frost dates (Calgary).
  const cal = plan({ postal_code: 'T2E 1A1', ...house }, '2027-03-01').tasks.find((x) => x.id === 'disposal-clean')!;
  assert.ok(!cal.plan_dates.some((d) => d.endsWith('-12-05') || d.endsWith('-02-27')), String(cal.plan_dates));
});

test('§3.8 no_snow: Houston and Phoenix get the no-frost wording where it only drops snow, and keep freeze advice', () => {
  for (const pc of ['77002', '85004']) {
    const p = plan({ postal_code: pc, ...house });
    const all = [...p.tasks, ...p.after_storm];
    const ww = all.find((t) => t.id === 'window-wells-clear');
    if (ww) assert.ok(![ww.title, ...ww.how, ...ww.how_short].join(' ').match(/snow/i), `${pc}: window wells without snow`);
    // The hot tub's no-frost wording would drop "In freezing weather...", so it keeps its own words where it freezes.
    const tub = all.find((t) => t.id === 'hot-tub-drain-refill');
    if (tub) assert.ok(tub.how.some((h) => /freezing weather/.test(h)), `${pc}: hot tub keeps its freeze step`);
    for (const t of p.tasks) assert.ok(!/snowmelt/.test(t.how_often), `${pc} ${t.id}: ${t.how_often}`);
  }
  // Snow country keeps its wording (Calgary).
  const cal = plan({ postal_code: 'T2E 1A1', ...house }).tasks.find((t) => t.id === 'window-wells-clear')!;
  assert.ok(cal.how.join(' ').includes('snow'));
});

test('§4.1: a short summer between frosts (V0L: last frost Jul 23, first frost Aug 10) is not a short frost season', () => {
  const t = plan({ postal_code: 'V0L 1A0', ...house }, '2027-03-01').tasks.find((x) => x.id === 'disposal-clean')!;
  assert.equal(t.plan_dates.length, 2);
  assert.ok(!t.plan_dates.some((d) => d.endsWith('-03-01') || d.endsWith('-12-01')), String(t.plan_dates));
});

test('§3.8 no_snow: not where there is only no heavy snow risk (Atlanta, Dallas, Seattle), and never on a safety job', () => {
  for (const pc of ['30303', '75201', '98101']) {
    const ww = plan({ postal_code: pc, ...house }).tasks.find((t) => t.id === 'window-wells-clear')!;
    assert.ok(ww.how.join(' ').includes('snow'), `${pc}: window wells keep the snow line`);
  }
  const vents = plan({ postal_code: '77002', ...house, heating_type: 'gas_furnace' }).tasks.find((t) => t.id === 'heating-vents-clear')!;
  assert.ok(vents.how.join(' ').includes('keep snow cleared from the vents'), 'Houston: safety job keeps its own words');
});

test('§3.8 lacks: winter supplies drops the furnace filter line for a home without forced air', () => {
  const ws = (heating: string) => plan({ postal_code: 'T2E 1A1', ...house, heating_type: heating }).tasks.find((t) => t.id === 'winter-supplies')!;
  assert.deepEqual(ws('electric_baseboard').how_short, ['Get concrete-safe de-icer and check your shovels.']);
  assert.ok(!ws('electric_baseboard').how.join(' ').includes('furnace'));
  assert.equal(ws('gas_furnace').how_short.length, 2);
  // A condo without forced air has no step left, so no job.
  assert.ok(!plan({ postal_code: 'T2E 1A1', home_type: 'condo', heating_type: 'electric_baseboard' }).tasks.some((t) => t.id === 'winter-supplies'));
  // A condo with forced air keeps the filter line, without the de-icer cost.
  const condo = plan({ postal_code: 'T2E 1A1', home_type: 'condo', heating_type: 'gas_furnace' }).tasks.find((t) => t.id === 'winter-supplies')!;
  assert.deepEqual(condo.how_short, ['Stock spare furnace filters and flashlight batteries.']);
  assert.equal(condo.cost, null);
});

test('sweep data fixes: no downspout job without gutters, no sewer camera job for a condo, no leaf raking on a lawn you lack', () => {
  const ids = (a: Record<string, unknown>) => plan({ postal_code: 'M5V 2T6', ...a }).tasks.map((t) => t.id);
  assert.ok(ids({ ...house }).includes('downspout-extensions'));
  assert.ok(!ids({ ...house, has_gutters: false }).includes('downspout-extensions'));
  assert.ok(ids({ ...house, year_built: '1950_79', sewer: 'city' }).includes('sewer-line-scope'));
  assert.ok(!ids({ home_type: 'condo', year_built: '1950_79', sewer: 'city' }).includes('sewer-line-scope'));
  const leaves = plan({ postal_code: 'M5V 2T6', ...house, has_lawn: false }).tasks.find((t) => t.id === 'fall-leaf-cleanup')!;
  assert.ok(!leaves.how.some((h) => /lawn/.test(h)));
});
