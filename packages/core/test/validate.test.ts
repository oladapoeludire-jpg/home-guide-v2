import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateData } from '../src/validate/validate.ts';
import { copy, data, sourceSchema } from './helpers.ts';

function errorsFor(mutate: (d: ReturnType<typeof copy>) => void): string[] {
  const d = copy();
  mutate(d);
  return validateData(d, sourceSchema).errors;
}
const task = (d: ReturnType<typeof copy>, id: string) => d.tasks.flatMap((f) => f.tasks).find((t) => t.id === id)!;

test('the real data passes', () => {
  const r = validateData(data(), sourceSchema);
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.tasks, 171);
});

test('rejects an unknown condition key', () => {
  const errs = errorsFor((d) => task(d, 'hvac-filter-check').conditions.push('has_moat'));
  assert.ok(errs.some((e) => e.includes('unknown condition key "has_moat"')), errs.join('\n'));
});

test('rejects an unknown condition value', () => {
  const errs = errorsFor((d) => task(d, 'hvac-filter-check').conditions.push('home_type=castle'));
  assert.ok(errs.some((e) => e.includes('unknown value "castle"')), errs.join('\n'));
});

test('rejects an unknown timing anchor', () => {
  const errs = errorsFor((d) => { (task(d, 'gutter-clean').timing as any[])[0].anchor = 'first_snow'; });
  assert.ok(errs.some((e) => e.includes('unknown anchor "first_snow"')), errs.join('\n'));
});

test('rejects an unknown climate flag', () => {
  const errs = errorsFor((d) => task(d, 'gutter-clean').climate_boost.push('volcano'));
  assert.ok(errs.some((e) => e.includes('unknown climate flag "volcano"')), errs.join('\n'));
});

test('rejects a duplicate task id', () => {
  const errs = errorsFor((d) => { d.tasks[1].tasks[0].id = d.tasks[0].tasks[0].id; });
  assert.ok(errs.some((e) => e.includes('id also used in')), errs.join('\n'));
});

test('rejects every_years on a task that is not every_n_years', () => {
  const errs = errorsFor((d) => { task(d, 'gutter-clean').every_years = 3; });
  assert.ok(errs.some((e) => e.includes('every_years must be set exactly when')), errs.join('\n'));
});

test('rejects a bad climate lookup string', () => {
  const errs = errorsFor((d) => { d.lookup.e.T2E = d.lookup.e.T2E.slice(0, 20) + 'X' + d.lookup.e.T2E.slice(21); });
  assert.ok(errs.some((e) => e.startsWith('lookup T2E: entry shape')), errs.join('\n'));
});

test('rejects an impossible lookup date', () => {
  const errs = errorsFor((d) => { d.lookup.e.T2E = d.lookup.e.T2E.slice(0, 16) + '0231' + d.lookup.e.T2E.slice(20); });
  assert.ok(errs.some((e) => e.includes('"0231" isn\'t a real day')), errs.join('\n'));
});

test('rejects a lifespan with low above high', () => {
  const errs = errorsFor((d) => { const s = d.systems.systems.find((x) => x.id === 'furnace_gas')!; s.life_low = 40; s.life_high = 20; });
  assert.ok(errs.some((e) => e.includes('life_low (40) is above life_high (20)')), errs.join('\n'));
});

test('rejects an emergency row with no source', () => {
  const errs = errorsFor((d) => { d.emergency.shutoffs[0].sources = []; });
  assert.ok(errs.some((e) => e.includes('emergency shutoff water: no source')), errs.join('\n'));
});

test('rejects an emergency source that fails the source format', () => {
  const errs = errorsFor((d) => { (d.emergency.sources[0] as any).url = 'http://not-https.example'; });
  assert.ok(errs.some((e) => e.includes('emergency source S1') && e.includes('does not match')), errs.join('\n'));
});

test('rejects a place name with brackets left in', () => {
  const errs = errorsFor((d) => { d.places.places.T2E = ['Calgary (Penbrooke Meadows), AB', 'AB']; });
  assert.ok(errs.some((e) => e.includes('still has brackets')), errs.join('\n'));
});

test('rejects a lookup key with no place name', () => {
  const errs = errorsFor((d) => { delete d.places.places.T2E; });
  assert.ok(errs.some((e) => e.includes('lookup key T2E has no place name')), errs.join('\n'));
});

test('rejects a primary cost row with no range and no note', () => {
  const errs = errorsFor((d) => { const e = d.costs.entries.find((x) => x.role === 'primary')!; e.pdf_low = null; e.pdf_high = null; e.pdf_note = null; });
  assert.ok(errs.some((e) => e.includes('needs pdf_low and pdf_high, or a pdf_note')), errs.join('\n'));
});

test('rejects a vocab choice whose default is not one of its values', () => {
  const errs = errorsFor((d) => { d.vocab.intake.find((q) => q.key === 'home_type')!.default = 'castle'; });
  assert.ok(errs.some((e) => e.includes('home_type default "castle"')), errs.join('\n'));
});
