// Shared by the sweep-<place>.test.ts files: every check on every output of each home in the place. A failure here is
// group A or B (fix it), unless it's a polish item written up in docs/after-launch.md and listed in src/after-launch.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES } from '../src/homes.ts';
import { sweepHome } from '../src/checks.ts';
import { unexplained } from '../src/after-launch.ts';

export async function sweepPlace(place: string) {
  const homes = HOMES.filter((h) => h.place === place);
  assert.ok(homes.length >= 10, `${place}: ${homes.length} homes`);
  for (const h of homes) {
    test(`sweep ${h.id}: plan, PDF, tracker, calendar and emails pass every check`, async () => {
      const left = unexplained(await sweepHome(h)).map((f) => `${f.check} | ${f.where} | ${f.detail}`);
      assert.deepEqual(left, []);
    });
  }
}
