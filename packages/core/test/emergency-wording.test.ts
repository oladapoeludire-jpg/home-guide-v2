// Dapo (2026-12-01): on every run, check that data/emergency.json matches the worksheet spec word for word.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { data, REPO } from './helpers.ts';

const spec = readFileSync(join(REPO, 'docs', 'worksheet-spec.md'), 'utf8');

function table(heading: string): string[][] {
  const lines = spec.slice(spec.indexOf(heading)).split('\n').slice(1);
  const rows: string[][] = [];
  for (const l of lines) {
    if (l.startsWith('|')) rows.push(l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()));
    else if (rows.length) break;
  }
  return rows.slice(2);
}
const quotes = (cell: string) => [...cell.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

test('shutoff rows match the spec word for word', () => {
  const rows = table('### Shutoffs');
  const E = data().emergency.shutoffs;
  assert.deepEqual(E.map((r) => r.label), rows.map((r) => r[0]), 'labels and order');
  rows.forEach((r, i) => {
    assert.deepEqual([E[i].how], quotes(r[3]), `${r[0]}: How`);
    assert.deepEqual([E[i].where_to_look, ...(E[i].where_to_look_condo ? [E[i].where_to_look_condo] : [])], quotes(r[4]), `${r[0]}: Where to look`);
  });
});

test('who-to-call rows match the spec word for word', () => {
  const rows = table('### Who to call');
  const E = data().emergency.who_to_call;
  assert.deepEqual(E.map((r) => r.label), rows.map((r) => r[0]), 'labels and order');
  rows.forEach((r, i) => {
    assert.deepEqual(E[i].where_to_find ? [E[i].where_to_find] : [], quotes(r[2]), `${r[0]}: Where to find it`);
    assert.equal(E[i].number, r[1].startsWith('911') ? '911' : null, `${r[0]}: number`);
  });
});

test('contractor trades match the spec, in order', () => {
  const rows = table('## Tab 6: Contractors').filter((r) => !r[0].startsWith('('));
  assert.deepEqual(data().emergency.trades.map((t) => t.trade), rows.map((r) => r[0]));
});

test('sources S1 to S10 match the spec table', () => {
  const rows = table('### Sources for the Emergency tab');
  const S = data().emergency.sources as any[];
  for (const s of S) {
    const r = rows.find((x) => x[0] === s.id)!;
    assert.ok(r, `${s.id} is in the spec`);
    assert.equal(s.publisher, r[1], `${s.id} publisher`);
    assert.equal(s.title, r[2].replace(/\\\|/g, '|'), `${s.id} title`);
    assert.equal(s.url, r[3], `${s.id} url`);
  }
});
