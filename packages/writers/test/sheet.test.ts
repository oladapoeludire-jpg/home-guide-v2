// Sheet writer tests (docs/worksheet-spec.md, docs/writer-calendar-sheet.md §2-3). The .xlsx is written, then read back
// with exceljs and as raw XML, so these check what Excel and Google will actually open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import ExcelJS from 'exceljs';
import type { Plan } from '@homeguide/plan';
import { writeXlsx, buildWorkbook, TASK_FORMULAS, HOME_FORMULAS, TABS, FILLS, REPEAT_RULES, sortTasks, atRow, LOG_TITLE } from '../src/sheet/index.ts';
import { guardsFromWorkbook, guardRequests } from '../src/sheet/google.ts';

const repo = join(import.meta.dirname, '..', '..', '..');
const golden = join(repo, 'packages', 'core', 'test', 'golden');
const homes = readdirSync(golden).filter((f) => f.endsWith('.plan.json')).map((f) => f.replace('.plan.json', ''));
const plan = (home: string): Plan => JSON.parse(readFileSync(join(golden, `${home}.plan.json`), 'utf8'));
const spec = readFileSync(join(repo, 'docs', 'worksheet-spec.md'), 'utf8');

async function reread(p: Plan) {
  const buf = await writeXlsx(p, { today: '2027-03-01' });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  return { wb, buf };
}

/** Pull one part out of the .xlsx (a zip) without a zip library: walk the local file headers. */
function part(buf: Buffer, name: string): string {
  let i = 0;
  while (i < buf.length - 30 && buf.readUInt32LE(i) === 0x04034b50) {
    const method = buf.readUInt16LE(i + 8), size = buf.readUInt32LE(i + 18), nameLen = buf.readUInt16LE(i + 26), extra = buf.readUInt16LE(i + 28);
    const n = buf.toString('utf8', i + 30, i + 30 + nameLen);
    const start = i + 30 + nameLen + extra;
    if (n === name) { const data = buf.subarray(start, start + size); return (method === 8 ? inflateRawSync(data) : data).toString('utf8'); }
    i = start + size;
  }
  throw new Error(`${name} not found (or the zip uses data descriptors)`);
}

/** The spec's row-2 formulas, as written in docs/worksheet-spec.md. */
function specFormulas(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of spec.matchAll(/^([A-Z])2 {2}=(.+)$/gm)) out[m[1]] ??= m[2];
  return out;
}

test('six tabs in the spec order, every tab with a frozen header and a filter, every tab protected with no password', async () => {
  const { wb, buf } = await reread(plan('calgary-house'));
  assert.deepEqual(wb.worksheets.map((w) => w.name), [...TABS]);
  for (let i = 1; i <= 6; i++) {
    const xml = part(buf, `xl/worksheets/sheet${i}.xml`);
    assert.match(xml, /state="frozen"/, `sheet${i} frozen`);
    assert.match(xml, /<autoFilter ref="/, `sheet${i} filter`);
    const prot = /<sheetProtection [^>]*>/.exec(xml)![0];
    assert.ok(!/password|hashValue/.test(prot), `sheet${i}: no password`);
    // In OOXML "0" means the action is allowed while protected.
    for (const a of ['formatColumns', 'sort', 'autoFilter']) assert.match(prot, new RegExp(`${a}="0"`), `sheet${i} allows ${a}`);
    assert.ok(!/selectLockedCells="1"|selectUnlockedCells="1"/.test(prot), `sheet${i} allows selecting`);
  }
  assert.match(part(buf, 'xl/workbook.xml'), /fullCalcOnLoad="1"/);
});

test('My tasks formulas are the spec\'s, word for word, in every row (F has the two proposed changes)', async () => {
  const s = specFormulas();
  for (const c of ['M', 'N', 'O', 'P', 'U', 'V', 'W', 'X', 'Y', 'G']) assert.equal(TASK_FORMULAS[c], s[c], c);
  const proposedF = s.F
    .replace('IF(E2="",K2,', 'IF(E2="",IF(Z2<>"",Z2,K2),')
    .replace('IF(LEFT(D2,10)="Seasonal, ",IF(V2,U2,IF(X2="",W2,MIN(W2,X2))),', 'IF(LEFT(D2,10)="Seasonal, ",IF(Q2="","Check last done or repeat rule",IF(V2,U2,IF(X2="",W2,MIN(W2,X2)))),');
  assert.equal(TASK_FORMULAS.F, proposedF);
  assert.ok(spec.includes(HOME_FORMULAS.F), 'My home F2 is in the spec');
  assert.ok(spec.includes(`=${HOME_FORMULAS.C}`) && spec.includes(`=${HOME_FORMULAS.D}`));
  const { wb } = await reread(plan('calgary-house'));
  const ws = wb.getWorksheet('My tasks')!;
  const n = plan('calgary-house').tasks.length;
  for (const r of [2, 3, n + 1]) for (const [c, f] of Object.entries(TASK_FORMULAS)) {
    assert.equal((ws.getCell(`${c}${r}`).value as { formula: string }).formula, atRow(f, r), `${c}${r}`);
  }
  assert.equal(atRow(TASK_FORMULAS.M, 17), 'IF(LEFT(D17,21)="Climate event, every ",VALUE(MID(D17,22,FIND(" ",D17,22)-22)),1)');
});

test('My tasks: one row per task, no after-storm items, sorted by next due, then priority, then name; plan fields in place', async () => {
  for (const home of homes) {
    const p = plan(home);
    const { wb } = await reread(p);
    const ws = wb.getWorksheet('My tasks')!;
    const sorted = sortTasks(p.tasks);
    assert.equal(ws.actualRowCount - 1 >= sorted.length, true);
    sorted.forEach((t, i) => {
      const r = i + 2;
      assert.equal(ws.getCell(`A${r}`).value, t.title, home);
      assert.equal(ws.getCell(`J${r}`).value, t.id);
      assert.equal(ws.getCell(`D${r}`).value, t.repeat_rule);
      assert.equal((ws.getCell(`K${r}`).value as Date).toISOString().slice(0, 10), t.plan_dates[0]);
      if (t.season_windows[0]) assert.equal(ws.getCell(`Q${r}`).value, Number(t.season_windows[0].start));
      if (t.catch_up_date) assert.equal((ws.getCell(`Z${r}`).value as Date).toISOString().slice(0, 10), t.catch_up_date);
    });
    for (const a of p.after_storm) assert.ok(!sorted.some((t) => t.id === a.id), `${home}: ${a.id}`);
    for (let i = 1; i < sorted.length; i++) {
      const due = (t: typeof sorted[0]) => t.catch_up_date ?? t.plan_dates[0];
      const [a, b] = [sorted[i - 1], sorted[i]];
      assert.ok(due(a) < due(b) || (due(a) === due(b) && (a.priority > b.priority || (a.priority === b.priority && a.title <= b.title))), `${home}: ${a.id} before ${b.id}`);
    }
  }
});

test('hidden columns, date formats, editable cells unlocked, task page hidden until task_url exists', async () => {
  const p = plan('calgary-house');
  const { wb } = await reread(p);
  const ws = wb.getWorksheet('My tasks')!;
  for (const c of ['J', 'K', 'Y', 'Z', 'AA', 'AB']) assert.ok(ws.getColumn(c).hidden, `${c} hidden`);
  for (const c of ['A', 'D', 'F', 'G', 'I']) assert.ok(!ws.getColumn(c).hidden, `${c} shown`);
  assert.ok(ws.getColumn('H').hidden);
  for (const c of ['E', 'F', 'K']) assert.equal(ws.getCell(`${c}2`).numFmt, 'mmm d, yyyy');
  for (const c of ['D', 'E', 'I']) assert.equal(ws.getCell(`${c}2`).protection?.locked, false, `${c} editable`);
  for (const c of ['A', 'F', 'G', 'K']) assert.notEqual(ws.getCell(`${c}2`).protection?.locked, false, `${c} locked`);
  const linked = { ...p, tasks: p.tasks.map((t, i) => (i === 0 ? { ...t, task_url: 'https://davesaysfixit.test/t/a' } : t)) };
  const ws2 = (await reread(linked)).wb.getWorksheet('My tasks')!;
  assert.ok(!ws2.getColumn('H').hidden);
});

test('drop-downs are warning-only, from ranges (rules contain commas), with Seasonal only on rows with a season window', async () => {
  const p = plan('calgary-house');
  const { buf, wb } = await reread(p);
  const xml = part(buf, 'xl/worksheets/sheet2.xml');
  const dvs = [...xml.matchAll(/<dataValidation ([^>]*)>(.*?)<\/dataValidation>/g)].map((m) => ({ attrs: m[1], f: /<formula1>(.*?)<\/formula1>/.exec(m[2])![1] }));
  for (const d of dvs) assert.match(d.attrs, /errorStyle="warning"/);
  // No overlapping ranges (exceljs's per-cell merge used to write D3:D81 and D10:D81).
  const cells = dvs.flatMap((d) => { const [a, b] = /sqref="([^"]+)"/.exec(d.attrs)![1].split(':'); const c = a.replace(/\d+/, ''); const r0 = Number(a.slice(c.length)), r1 = Number((b ?? a).slice(c.length)); return Array.from({ length: r1 - r0 + 1 }, (_, i) => `${c}${r0 + i}`); });
  assert.equal(new Set(cells).size, cells.length);
  const ws = wb.getWorksheet('My tasks')!;
  const list = (f: string) => { const [, c, r0, r1] = /\$([A-Z]+)\$(\d+):\$[A-Z]+\$(\d+)/.exec(f)!; return Array.from({ length: Number(r1) - Number(r0) + 1 }, (_, i) => ws.getCell(`${c}${Number(r0) + i}`).value); };
  const sorted = sortTasks(p.tasks);
  for (const d of dvs.filter((x) => /sqref="D/.test(x.attrs))) {
    const [a, b] = /sqref="D(\d+)(?::D(\d+))?"/.exec(d.attrs)!.slice(1).map(Number);
    const seasonal = list(d.f).includes('Seasonal, every 30 days');
    for (let r = a; r <= (b || a); r++) assert.equal(sorted[r - 2].season_windows.length > 0, seasonal, `D${r}`);
  }
  assert.deepEqual(list(dvs.find((x) => /sqref="D2/.test(x.attrs))!.f), REPEAT_RULES);
  const sl = part(buf, 'xl/worksheets/sheet5.xml');
  assert.match(sl, /sqref="B2:B51"[^>]*>|errorStyle="warning"[^>]*sqref="B2:B51"/);
  const svc = wb.getWorksheet('Service log')!;
  const n = p.systems.length;
  assert.equal((svc.getCell(`H${n + 2}`).value), 'Other');
  assert.equal((svc.getCell('H2').value as { formula: string }).formula, `'My home'!A2&""`);
});

test('status colours: conditional formatting on the status text with the spec\'s three fills', async () => {
  const { buf } = await reread(plan('calgary-house'));
  const styles = part(buf, 'xl/styles.xml');
  const dxfs = [...(/<dxfs[^>]*>(.*)<\/dxfs>/s.exec(styles)![1]).matchAll(/<dxf>(.*?)<\/dxf>/gs)].map((m) => m[1]);
  const fillOf = (id: number) => /bgColor rgb="FF([0-9A-F]{6})"/.exec(dxfs[id])![1];
  const prios = (xml: string) => [...xml.matchAll(/<cfRule [^>]*priority="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(prios(part(buf, 'xl/worksheets/sheet2.xml')), [1, 2, 3]);
  const rules = (xml: string) => [...xml.matchAll(/<cfRule type="expression" dxfId="(\d+)"[^>]*><formula>(.*?)<\/formula>/g)].map((m) => [m[2].replaceAll('&quot;', '"'), fillOf(Number(m[1]))]);
  assert.deepEqual(rules(part(buf, 'xl/worksheets/sheet2.xml')), [['$G2="Overdue"', FILLS.red], ['$G2="Due soon"', FILLS.yellow], ['OR($G2="Done",$G2="Up to date")', FILLS.green]]);
  assert.deepEqual(rules(part(buf, 'xl/worksheets/sheet3.xml')), [['$F2="Plan to replace"', FILLS.red], ['$F2="Watch"', FILLS.yellow], ['$F2="OK"', FILLS.green]]);
});

test('My home, Emergency, Service log, Contractors and Start here are filled from the plan as the spec says', async () => {
  for (const home of homes) {
    const p = plan(home);
    const { wb, buf } = await reread(p);
    const mh = wb.getWorksheet('My home')!;
    p.systems.forEach((s, i) => {
      assert.equal(mh.getCell(`A${i + 2}`).value, s.label);
      assert.equal(mh.getCell(`B${i + 2}`).value ?? null, s.plan_year);
      assert.equal(mh.getCell(`L${i + 2}`).value, s.watch_at_least ? 'Yes' : '');
      assert.equal(mh.getCell(`B${i + 2}`).protection?.locked, false);
    });
    const em = wb.getWorksheet('Emergency')!;
    const texts = em.getSheetValues().flat().filter((v): v is string => typeof v === 'string');
    for (const s of p.emergency.shutoffs) { assert.ok(texts.includes(s.how), `${home}: ${s.id} how`); assert.ok(texts.includes(s.where_to_look)); }
    assert.ok(em.getSheetValues().flat().includes('911'));
    const formulas = em.getSheetValues().flat().filter((v) => v && typeof v === 'object' && 'formula' in (v as object)).map((v) => (v as { formula: string }).formula);
    assert.deepEqual(formulas.filter((f) => f.startsWith('Contractors!A')), [2, 3, 4, 5, 6, 7, 8, 9].map((r) => `Contractors!A${r}&""`));
    const xml = part(buf, 'xl/worksheets/sheet4.xml');
    assert.match(xml, /<pageSetup[^>]*orientation="portrait"/);
    assert.match(xml, /fitToHeight="1"/);
    assert.match(xml, /showGridLines="0"/);
    assert.match(part(buf, 'xl/workbook.xml'), /_xlnm\.Print_Area" localSheetId="3">&apos;Emergency&apos;!\$A\$1:\$D\$\d+</);
    const sl = wb.getWorksheet('Service log')!;
    assert.equal(sl.getCell('E1').value, p.units.currency_label);
    assert.equal(sl.getCell('E51').numFmt, '$#,##0.00');
    assert.equal(sl.getCell('A51').protection?.locked, false);
    const ct = wb.getWorksheet('Contractors')!;
    assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((r) => ct.getCell(`A${r}`).value ?? null).filter(Boolean), p.emergency.trades);
    assert.equal(ct.getCell('C2').numFmt, '@');
    const sh = wb.getWorksheet('Start here')!.getSheetValues().flat();
    // Buyers see it as their home maintenance log (Dapo 2026-12-02), never as a "sheet".
    assert.equal(wb.getWorksheet('Start here')!.getCell('A1').value, 'How to use your home maintenance log');
    assert.equal(wb.title, LOG_TITLE);
    assert.match(part(buf, 'docProps/core.xml'), /<dc:title>Home maintenance log<\/dc:title>/);
    assert.ok(sh.includes(p.home.place_name.text) && sh.includes('Home type') && sh.includes('Year built'));
    const links = sh.filter((v) => v && typeof v === 'object' && 'formula' in (v as object)).map((v) => (v as { formula: string }).formula);
    assert.deepEqual(links, p.credits.flatMap((c) => c.links.map((l) => `HYPERLINK("${l.url}","${l.label}")`)));
    assert.ok(links.includes('HYPERLINK("https://www.geonames.org","GeoNames")'));
  }
});

test('Google fix-up: one warning-only protection per tab, leaving out exactly the cells the .xlsx unlocks', async () => {
  const p = plan('calgary-house');
  const wb = await buildWorkbook(p);
  const guards = guardsFromWorkbook(wb);
  assert.deepEqual(guards.map((g) => g.title), [...TABS]);
  const n = p.tasks.length + 1;
  assert.deepEqual(guards[1].unprotected, [{ row0: 1, row1: n, col0: 3, col1: 5 }, { row0: 1, row1: n, col0: 8, col1: 9 }]);
  assert.deepEqual(guards[0].unprotected, []);
  const reqs = guardRequests(guards, Object.fromEntries(TABS.map((t, i) => [t, 100 + i]))) as { addProtectedRange: { protectedRange: { warningOnly: boolean; range: { sheetId: number } } } }[];
  assert.equal(reqs.length, 6);
  for (const r of reqs) assert.equal(r.addProtectedRange.protectedRange.warningOnly, true);
});
