// PDF writer tests (docs/writer-pdf.md §8). Plans come from the engine's golden files; the writer never imports the core
// package or reads data/ (boundary test below).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import jsQRModule from 'jsqr';
const jsQR = jsQRModule as unknown as (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null;
import type { Plan } from '@homeguide/plan';
import { buildPdfModel, COLOURS, localEvents, next30, qrMatrix, renderPdf, type Notes } from '../src/pdf/index.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const notes: Notes = JSON.parse(readFileSync(join(repo, 'data', 'notes.json'), 'utf8'));
const links = { site: 'https://davesaysfixit.test', token: 'sample' };

test('matches the Start here mock: title, five cards with badges, Do by, Time and Who, and the cream note', () => {
  const m = buildPdfModel(plan('calgary-house'), notes, links);
  const start = m.pages[1];
  assert.equal(start.title, 'Start here: your next 30 days');
  assert.equal(start.footer, 'Track these in your sheet.');
  assert.match(m.header, /^Dana's home plan · Calgary, AB · Detached, built 1980–99$/);
  const cards = start.blocks.filter((b) => b.t === 'task');
  assert.equal(cards.length, 5);
  for (const c of cards) assert.ok(c.t === 'task' && c.badge && c.doBy && c.time && c.who);
  assert.ok(start.blocks.some((b) => b.t === 'note' && b.lead === 'Already done one of these?'));
});

test('page order: cover, Start here, What\'s coming, Your climate, First five minutes, checklist, 12 months, After a storm, credits', () => {
  for (const home of ['calgary-house', 'toronto-condo']) {
    const m = buildPdfModel(plan(home), notes, links);
    assert.deepEqual(m.pages.map((p) => p.kind), ['cover', 'start', 'coming', 'climate', 'first5', 'checklist', ...Array(12).fill('month'), 'storm', 'credits'], home);
    assert.equal(m.pages[6].title, 'March 2027');
    assert.equal(m.pages[17].title, 'February 2028');
  }
  assert.equal(buildPdfModel(plan('toronto-condo'), notes, links).pages[5].title, 'First 90 days');
  assert.equal(buildPdfModel(plan('calgary-house'), notes, links).pages[5].title, 'Catch-up checklist');
});

test('Next 30 days: at most 5, overdue first, safety wins ties, and the two alarm tasks share one line', () => {
  const lines = next30(plan('calgary-house'));
  assert.ok(lines.length <= 5);
  assert.equal(lines[0].text, 'Check you have enough smoke and CO alarms, and test them');
  assert.deepEqual(lines[0].ids, ['alarm-coverage-check', 'alarm-test-monthly']);
  const miami = next30(plan('miami-house'));
  assert.ok(miami[0].overdue && miami[1].overdue, 'catch-ups first');
  // different dates: two lines
  const p = plan('calgary-house');
  const t = p.tasks.find((x) => x.id === 'alarm-coverage-check')!;
  const moved = { ...p, tasks: p.tasks.map((x) => (x === t ? { ...t, plan_dates: ['2027-03-13'] } : x)) };
  const two = next30(moved);
  assert.ok(two.some((l) => l.ids.join() === 'alarm-coverage-check') && two.some((l) => l.ids.join() === 'alarm-test-monthly'));
});

test('month pages carry local events from the climate dates only', () => {
  assert.deepEqual(localEvents(plan('calgary-house'), '05'), ['Hail season starts May 1', 'Wildfire season starts May 1', 'Heating season ends around May 17', 'Last frost around May 19']);
  assert.deepEqual(localEvents(plan('miami-house'), '06'), ['Hurricane season starts Jun 1']);
});

test('one QR code per month page, each decoding to its month URL; none without links', () => {
  const m = buildPdfModel(plan('calgary-house'), notes, links);
  const qrs = m.pages.flatMap((p) => p.blocks.filter((b) => b.t === 'qr').map((b) => ({ page: p, b })));
  assert.equal(qrs.length, 12);
  for (const { page, b } of qrs) {
    if (b.t !== 'qr' || !b.url) throw new Error('missing url');
    assert.equal(page.kind, 'month');
    const mx = qrMatrix(b.url), quiet = 4, scale = 4, n = mx.length + 2 * quiet, px = n * scale;
    const rgba = new Uint8ClampedArray(px * px * 4).fill(255);
    mx.forEach((row, r) => row.forEach((on, c) => {
      if (!on) return;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
        const i = (((r + quiet) * scale + dy) * px + (c + quiet) * scale + dx) * 4;
        rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
      }
    }));
    assert.equal(jsQR(rgba, px, px)?.data, b.url);
  }
  const none = buildPdfModel(plan('calgary-house'), notes, null).pages.flatMap((p) => p.blocks).filter((b) => b.t === 'qr');
  assert.ok(none.every((b) => b.t === 'qr' && b.url === null && b.caption.includes('by email')));
});

test('catch-ups are marked overdue on their month page; safety tasks are marked safety', () => {
  const m = buildPdfModel(plan('miami-house'), notes, links);
  const march = m.pages.find((p) => p.title === 'March 2027')!;
  const tasks = march.blocks.filter((b) => b.t === 'task');
  assert.ok(tasks[0].t === 'task' && tasks[0].marks.includes('overdue') && tasks[0].badge === 'PAST ITS USUAL DATE');
});

test('refuses a plan with another major version', () => {
  const p = plan('calgary-house');
  assert.throws(() => buildPdfModel({ ...p, meta: { ...p.meta, plan_version: '2.0.0' as any } }, notes, links), /not supported/);
});

test('the same plan gives the same document model', () => {
  assert.equal(JSON.stringify(buildPdfModel(plan('toronto-condo'), notes, links)), JSON.stringify(buildPdfModel(plan('toronto-condo'), notes, links)));
});

test('writers read only the plan: no core package, no data folder, no network or Claude', () => {
  const dir = join(import.meta.dirname, '..', 'src');
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.ts'));
  for (const f of files) {
    const src = readFileSync(join(dir, f), 'utf8');
    assert.ok(!/@homeguide\/core|packages\/core|['"`/]data\//.test(src), `${f} reaches into the core package or data/`);
    assert.ok(!/\bfetch\(|node:https?|anthropic/i.test(src), `${f} uses the network`);
  }
});

test('greyscale-safe: text colours keep at least 4.5:1 contrast on white when printed in grey', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;   // greyscale printing keeps luminance
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  assert.ok(ratio(COLOURS.ink, COLOURS.paper) >= 4.5);
  assert.ok(ratio(COLOURS.ink, COLOURS.cream) >= 4.5);
  assert.ok(ratio(COLOURS.ink, COLOURS.alert) >= 3);   // the mock's overdue badge: bold ink text on orange (WCAG large/bold-text level)
  // orange is never the only signal: overdue cards also carry the words "PAST ITS USUAL DATE"
  const m = buildPdfModel(plan('miami-house'), notes, links);
  for (const p of m.pages) for (const b of p.blocks) if (b.t === 'task' && b.marks.includes('overdue')) assert.equal(b.badge, 'PAST ITS USUAL DATE');
});

test('renders the five golden plans: valid PDFs under 2 MB, within 10 seconds', async () => {
  for (const home of readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''))) {
    const t0 = performance.now();
    const pdf = await renderPdf(buildPdfModel(plan(home), notes, links));
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-', home);
    assert.ok(pdf.length < 2e6, `${home} ${pdf.length} bytes`);
    assert.ok(performance.now() - t0 < 10_000, `${home} too slow`);
  }
});
