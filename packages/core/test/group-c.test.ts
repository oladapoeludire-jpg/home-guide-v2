// Dapo's group C decisions (review of 495c0c3): task costs need a cost source (C1), "high wind" wording where there's no
// hurricane risk (C3), and twice-yearly jobs at least 3 months apart (C21). C2 (rows with no typical life) is in
// systems.test.ts; C22 (condo month notes) in the writers' pdf tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan } from '../src/engine/buildPlan.ts';
import { costSourced, MIN_TWICE_YEARLY_GAP } from '../src/engine/tasks.ts';
import { data } from './helpers.ts';

const plan = (answers: Record<string, unknown>, asOf = '2027-03-01') => buildPlan(answers as never, data(), asOf);
const house = { home_type: 'detached', has_gutters: true, has_window_wells: true, has_deck: true, has_patio: true, water_source: 'well',
  has_hot_tub: true, has_garage: true, has_dishwasher: true, has_disposal: true, foundation: 'unfinished_basement', has_sump_pump: true };

test('C1: a task cost shows only with a source for the figure itself', () => {
  const tasks = data().tasks.flatMap((f) => f.tasks);
  const t = tasks.find((x) => x.cost)!;
  assert.equal(costSourced(t), false);
  const withCost = { ...t, sources: [{ ...(t.sources[0] as object), supports: [{ claim: 'x', fields: ['cost'] }] }] };
  assert.equal(costSourced(withCost as never), true);
  for (const pc of ['T2E 1A1', '33133']) {
    const p = plan({ postal_code: pc, ...house });
    for (const x of [...p.tasks, ...p.after_storm]) assert.equal(x.cost, null, `${pc} ${x.id}`);
    assert.ok(p.systems.some((s) => s.cost), `${pc}: replacement costs stay`);
  }
});

test('C3: "high wind" wording where the hurricane flag is off; hurricane homes keep theirs', () => {
  const wind = (pc: string) => plan({ postal_code: pc, ...house }).after_storm.find((x) => x.id === 'wind-warning-actions')!;
  const furniture = (pc: string) => plan({ postal_code: pc, ...house }, '2027-06-20').tasks.find((x) => x.id === 'outdoor-furniture-store')!;
  assert.equal(wind('T2E 1A1').title, 'When a high wind warning is issued');
  assert.ok(furniture('T2E 1A1').how.includes('When a high wind or wildfire warning is issued, bring in or tie down anything loose.'));
  assert.equal(wind('33133').title, 'When a wind or hurricane warning is issued');
  assert.ok(furniture('33133').how.some((h) => /hurricane/.test(h)));
  assert.deepEqual(wind('T2E 1A1').how, wind('33133').how, 'steps unchanged');
});

test('C21: twice-yearly jobs are at least 3 months apart, except in a short northern summer', () => {
  const doy = (x: string) => (Date.UTC(2001, +x.slice(5, 7) - 1, +x.slice(8, 10)) - Date.UTC(2001, 0, 1)) / 864e5;
  const gap = (a: string, b: string) => { const d = Math.abs(doy(a) - doy(b)); return Math.min(d, 365 - d); };
  for (const pc of ['T2E 1A1', 'K0L 1B0', 'V6B 1A1', '77002', '85004', '33133', '99701', 'B3H 1A1'])
    for (const asOf of ['2027-03-01', '2027-06-20', '2027-09-05', '2026-12-15'])
      for (const t of plan({ postal_code: pc, ...house }, asOf).tasks)
        if (t.frequency === 'twice_yearly') assert.ok(gap(t.plan_dates[0], t.plan_dates[1]) >= MIN_TWICE_YEARLY_GAP, `${pc} ${asOf} ${t.id} ${t.plan_dates}`);
  // Vancouver's leaf fall and snowmelt are 9 weeks apart: window wells once a year there.
  const ww = plan({ postal_code: 'V6B 1A1', ...house }, '2027-06-20').tasks.find((t) => t.id === 'window-wells-clear')!;
  assert.equal(ww.frequency, 'yearly');
  assert.equal(ww.plan_dates.length, 1);
  // The visit kept is its first timing entry (after leaf fall), whatever the day the guide is made.
  for (const asOf of ['2027-01-15', '2027-03-01', '2027-06-20', '2027-11-01'])
    assert.equal(plan({ postal_code: 'V6B 1A1', ...house }, asOf).tasks.find((t) => t.id === 'window-wells-clear')!.plan_dates[0].slice(5, 7), '12', asOf);
});

test('C21: spacing keeps §5.2: no Saturday it fills past 4 dated tasks', () => {
  const p = plan({ postal_code: 'K0L 1B0', ...house }, '2027-03-01');
  const n = new Map<string, number>();
  for (const t of p.tasks) if (!['monthly', 'once'].includes(t.frequency) && !t.catch_up_date) for (const d of t.plan_dates) n.set(d, (n.get(d) ?? 0) + 1);
  assert.ok([...n.values()].every((v) => v <= 4), JSON.stringify([...n].filter(([, v]) => v > 4)));
});
