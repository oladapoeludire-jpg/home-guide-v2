import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertPlanVersion, PLAN_VERSION, planSchema, validatePlan } from '../src/index.ts';

test('the schema is version 1.2.0', () => {
  assert.equal(PLAN_VERSION, '1.2.0');
  assert.equal((planSchema.properties as any).meta.properties.plan_version.const, '1.2.0');
});

test('an empty object is rejected with the missing sections named', () => {
  const errs = validatePlan({});
  for (const k of ['meta', 'home', 'units', 'climate', 'tasks', 'after_storm', 'systems', 'emergency', 'credits'])
    assert.ok(errs.some((e) => e.includes(`missing "${k}"`)), k);
});

test('writers refuse other major versions', () => {
  assert.doesNotThrow(() => assertPlanVersion({ meta: { plan_version: '1.4.2' } }));
  assert.throws(() => assertPlanVersion({ meta: { plan_version: '2.0.0' } }), /not supported/);
  assert.throws(() => assertPlanVersion({}), /not supported/);
});
