import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packData } from '../scripts/pack-data.ts';
import { loadData, REPO_DATA_DIR } from '../src/data/load.ts';
import { data } from './helpers.ts';

test('the packed copy loads with the same data version, and tampering is caught', () => {
  const dir = mkdtempSync(join(tmpdir(), 'homeguide-pack-'));
  try {
    const r = packData(REPO_DATA_DIR, dir);
    assert.equal(r.dataVersion, data().dataVersion);
    assert.equal(loadData(dir).dataVersion, data().dataVersion);
    writeFileSync(join(dir, 'vocab.json'), '{}');
    assert.throws(() => loadData(dir), /doesn't match its manifest/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
