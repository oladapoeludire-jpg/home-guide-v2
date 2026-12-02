// The five golden plans (docs/architecture.md, Tests): each sample home's full plan, reviewed once, then compared
// byte for byte on every run. After a reviewed change, regenerate with: npm run golden
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validatePlan } from '@homeguide/plan';
import { GOLDEN_DIR, HOMES_DIR, goldenText } from '../scripts/update-golden.ts';
import { data } from './helpers.ts';

const homes = readdirSync(HOMES_DIR).filter((f) => f.endsWith('.json')).sort();

test('there is a golden plan for each of the five sample homes', () => {
  assert.equal(homes.length, 5);
  assert.deepEqual(readdirSync(GOLDEN_DIR).filter((f) => f.endsWith('.plan.json')).sort(), homes.map((f) => f.replace('.json', '.plan.json')));
});

for (const f of homes) {
  test(`${f.replace('.json', '')}: the plan matches its golden file byte for byte`, () => {
    const expected = readFileSync(GOLDEN_DIR + f.replace('.json', '.plan.json'), 'utf8');
    const actual = goldenText(f, data());
    assert.equal(actual, expected, 'the plan changed: review the diff, then run npm run golden');
  });
  test(`${f.replace('.json', '')}: the golden file itself is a valid plan`, () => {
    assert.deepEqual(validatePlan(JSON.parse(readFileSync(GOLDEN_DIR + f.replace('.json', '.plan.json'), 'utf8'))), []);
  });
}
