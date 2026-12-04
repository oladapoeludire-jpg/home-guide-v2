// Sheet writer tests (docs/worksheet-spec.md, docs/writer-calendar-sheet.md §2-3). The .xlsx is written, then read back
// with exceljs and as raw XML, so these check what Excel and Google will actually open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import ExcelJS from 'exceljs';
import type { Plan } from '@homeguide/plan';
import { writeXlsx, buildWorkbook, TASK_FORMULAS, HOME_FORMULAS, LOG_FORMULAS, TABS, TAB_LINES, FILLS, sortTasks, atRow, LOG_TITLE, FIRST, LOG_ROWS, OTHER_JOB, HOME_NOTE, DONE_BY, LOG_EXAMPLE, CONTRACTOR_FORMULAS, NEIGHBOUR_HINT } from '../src/sheet/index.ts';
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

test('My tasks formulas are the spec\'s, word for word, in every row; My home and Service log formulas are in the spec', async () => {
  const s = specFormulas();
  for (const c of Object.keys(TASK_FORMULAS)) assert.equal(TASK_FORMULAS[c], s[c], c);
  for (const c of ['C', 'D', 'F', 'G']) assert.ok(spec.includes(`=${HOME_FORMULAS[c]}`), `My home ${c}2 is in the spec`);
  for (const c of ['J', 'L']) assert.ok(spec.includes(`${c}2  =${LOG_FORMULAS[c]}`), `Service log ${c}2 is in the spec`);
  // Excel 2016 has none of these (Dapo: must work in Excel 2016).
  for (const f of [...Object.values(TASK_FORMULAS), ...Object.values(HOME_FORMULAS), ...Object.values(LOG_FORMULAS)]) assert.ok(!/MAXIFS|MINIFS|\bIFS\(|TEXTJOIN|XLOOKUP|\bLET\(|FILTER\(/.test(f), f);
  const { wb } = await reread(plan('calgary-house'));
  const ws = wb.getWorksheet('My tasks')!;
  const n = plan('calgary-house').tasks.length;
  for (const r of [FIRST, FIRST + 1, n + FIRST - 1]) for (const [c, f] of Object.entries(TASK_FORMULAS)) {
    assert.equal((ws.getCell(`${c}${r}`).value as { formula: string }).formula, atRow(f, r), `${c}${r}`);
  }
  assert.equal(atRow(TASK_FORMULAS.N, 17), 'IF(LEFT(AB17,21)="Climate event, every ",VALUE(MID(AB17,22,FIND(" ",AB17,22)-22)),1)');
  // Absolute Service log ranges stay put when the formula moves.
  assert.equal(atRow(TASK_FORMULAS.E, 9), `IF(SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A9)*'Service log'!$J$3:$J$2002))=0,"",SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A9)*'Service log'!$J$3:$J$2002)))`);
  assert.equal(atRow(TASK_FORMULAS.F, 9), `IF(E9="","",INDEX('Service log'!$L:$L,SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A9)*('Service log'!$J$3:$J$2002=E9)*ROW('Service log'!$B$3:$B$2002))))&"")`);
});

test('every tab starts with its one-line header, column headings on row 2', async () => {
  const { wb } = await reread(plan('miami-house'));
  for (const t of TABS) assert.equal(wb.getWorksheet(t)!.getCell('A1').value, TAB_LINES[t], t);
  assert.equal(TAB_LINES.Emergency, 'Use this page in an emergency. Fill in where everything is now, print it, and keep it by your main water shutoff.');
  assert.ok(TAB_LINES['Service log'].startsWith("Write down every job you do here, one row each. This is your home's record. Your next due dates update from it."));
  assert.ok(TAB_LINES['Service log'].includes("Add a picture straight into the cell: in Google Sheets, Insert > Image > Image in cell; in Excel 365, Insert > Pictures > Place in Cell. One picture per cell. For more than one, put them in a folder for that job in Google Drive or OneDrive and paste the folder's link."));
  assert.ok(!/drag/i.test(TAB_LINES['Service log']), 'never suggests dragging a picture onto the sheet');
  assert.equal(TAB_LINES['My tasks'], "Filled in for you from your plan. You don't need to type anything here except Notes. Last done, Next due and Status update by themselves when you add a row to the Service log. Please don't type over them.");
  // Each other tab says whether the buyer fills it in or it fills itself in.
  for (const t of ['Start here', 'My home'] as const) assert.match(TAB_LINES[t], /fills itself in|Filled in for you/, t);
  for (const t of ['Emergency', 'Contractors'] as const) assert.match(TAB_LINES[t], /Fill in|fill this in/, t);
  assert.match(TAB_LINES['My home'], /make, model and serial/);
  assert.equal(wb.getWorksheet('My tasks')!.getCell('D2').value, 'How often');
  assert.equal(wb.getWorksheet('My tasks')!.getCell('F2').value, 'Last done by');
  assert.equal(wb.getWorksheet('Emergency')!.getCell('C2').value, 'What to do in an emergency');
});

test('My tasks: one row per task, no after-storm items, sorted by next due, then priority, then name; plan fields in place', async () => {
  for (const home of homes) {
    const p = plan(home);
    const { wb } = await reread(p);
    const ws = wb.getWorksheet('My tasks')!;
    const sorted = sortTasks(p.tasks);
    assert.equal(ws.actualRowCount - 2 >= sorted.length, true);
    sorted.forEach((t, i) => {
      const r = i + FIRST;
      assert.equal(ws.getCell(`A${r}`).value, t.title, home);
      assert.equal(ws.getCell(`K${r}`).value, t.id);
      assert.equal(ws.getCell(`D${r}`).value, t.how_often);
      assert.equal(ws.getCell(`AB${r}`).value, t.repeat_rule);
      assert.equal((ws.getCell(`L${r}`).value as Date).toISOString().slice(0, 10), t.plan_dates[0]);
      if (t.season_windows[0]) assert.equal(ws.getCell(`R${r}`).value, Number(t.season_windows[0].start));
      if (t.catch_up_date) assert.equal((ws.getCell(`AA${r}`).value as Date).toISOString().slice(0, 10), t.catch_up_date);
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
  // Every helper column from J on is hidden (Dapo's review of e0a31e9).
  for (let c = 11; c <= 28; c++) assert.ok(ws.getColumn(c).hidden, `column ${c} hidden`);
  for (const c of ['A', 'D', 'E', 'F', 'G', 'H', 'J']) assert.ok(!ws.getColumn(c).hidden, `${c} shown`);
  assert.ok(ws.getColumn('I').hidden);
  for (const c of ['E', 'G', 'L']) assert.equal(ws.getCell(`${c}${FIRST}`).numFmt, 'mmm d, yyyy');
  // Notes is the only column a buyer edits on My tasks.
  const n = p.tasks.length;
  for (let r = FIRST; r < FIRST + n; r++) for (let c = 1; c <= 28; c++) {
    const locked = ws.getCell(r, c).protection?.locked !== false;
    assert.equal(locked, c !== 10, `row ${r} column ${c}`);
  }
  const linked = { ...p, tasks: p.tasks.map((t, i) => (i === 0 ? { ...t, task_url: 'https://davesaysfixit.test/t/a' } : t)) };
  const ws2 = (await reread(linked)).wb.getWorksheet('My tasks')!;
  assert.ok(!ws2.getColumn('I').hidden);
});

test('Service log: 2,000 rows; dates only; Job, Done by and Pro\'s name drop-downs; no drop-down on My tasks', async () => {
  const p = plan('calgary-house');
  const { buf, wb } = await reread(p);
  assert.ok(!/<dataValidation /.test(part(buf, 'xl/worksheets/sheet3.xml')), 'no drop-down on My tasks');
  const xml = part(buf, 'xl/worksheets/sheet2.xml');
  const dvs = [...xml.matchAll(/<dataValidation ([^>]*)>(.*?)<\/dataValidation>/g)].map((m) => ({ attrs: m[1], f: /<formula1>(.*?)<\/formula1>/.exec(m[2])![1] }));
  const last = FIRST + LOG_ROWS - 1;
  assert.equal(last, 2002);
  const at = (c: string) => dvs.find((d) => d.attrs.includes(`sqref="${c}${FIRST}:${c}${last}"`))!;
  // Dates only: Excel rejects anything that isn't a real date (stop is the default error style, so no errorStyle attribute).
  assert.match(at('A').attrs, /type="date"/);
  assert.ok(!/errorStyle="(warning|information)"/.test(at('A').attrs), 'date check is a stop');
  // Job and Done by accept only what's on their lists (Dapo 2026-12-03, second round).
  for (const c of ['B', 'D']) assert.ok(!/errorStyle="(warning|information)"/.test(at(c).attrs), `${c} is a stop`);
  assert.ok(at('B').attrs.includes("error=\"Pick a job from the list, or choose &apos;Other repair or replacement&apos;.\""));
  assert.equal(at('D').f.replaceAll('&quot;', '"'), `"${DONE_BY.join(',')}"`);
  assert.equal(at('E').f, `Contractors!$B$${FIRST}:$B$${FIRST + 11}`);
  assert.match(at('E').attrs, /showErrorMessage="0"|^(?!.*showErrorMessage)/, "Pro's name allows typing");
  const svc = wb.getWorksheet('Service log')!;
  const [, r0, r1] = /\$K\$(\d+):\$K\$(\d+)/.exec(at('B').f)!;
  const list = Array.from({ length: Number(r1) - Number(r0) + 1 }, (_, i) => svc.getCell(`K${Number(r0) + i}`).value);
  assert.deepEqual(list, [...sortTasks(p.tasks).map((t) => t.title), OTHER_JOB]);
  for (const r of [FIRST, last]) {
    for (const c of ['J', 'L'] as const) assert.equal((svc.getCell(`${c}${r}`).value as { formula: string }).formula, atRow(LOG_FORMULAS[c], r));
    for (let c = 1; c <= 9; c++) assert.equal(svc.getCell(r, c).protection?.locked, false, `row ${r} col ${c} editable`);
    assert.equal(svc.getCell(`A${r}`).numFmt, 'mmm d, yyyy');
    assert.equal(svc.getCell(`F${r}`).numFmt, '$#,##0.00');
  }
  for (const c of ['J', 'K', 'L']) assert.ok(svc.getColumn(c).hidden, `${c} hidden`);
  assert.deepEqual((svc.getRow(2).values as unknown[]).slice(1), ['Date', 'Job', 'What you found or did (optional)', 'Done by', "Pro's name", p.units.currency_label, 'Receipt', 'Photo', 'Notes', 'Date as number', 'Jobs', 'Who did it']);
  assert.equal(svc.getCell(`C${FIRST}`).value, LOG_EXAMPLE);
  assert.equal(svc.getCell(`C${FIRST}`).font?.italic, true);
});

test('the Job drop-down lists exactly the names on My tasks, in the same order, for all five golden plans', async () => {
  for (const home of homes) {
    const { wb } = await reread(plan(home));
    const tasks = wb.getWorksheet('My tasks')!, svc = wb.getWorksheet('Service log')!;
    const n = plan(home).tasks.length;
    const names = Array.from({ length: n }, (_, i) => tasks.getCell(`A${FIRST + i}`).value);
    const list = Array.from({ length: n + 1 }, (_, i) => svc.getCell(`K${FIRST + i}`).value);
    assert.deepEqual(list, [...names, OTHER_JOB], home);
    assert.equal(svc.getCell(`K${FIRST + n + 1}`).value ?? null, null, `${home}: nothing after Other`);
  }
});

test('task titles are unique within every golden plan, so two jobs never share a Last done', () => {
  for (const home of homes) {
    const titles = plan(home).tasks.map((t) => t.title);
    assert.equal(new Set(titles).size, titles.length, home);
    assert.ok(!titles.includes(OTHER_JOB), home);
  }
});

test('status colours: conditional formatting on the status text with the spec\'s three fills', async () => {
  const { buf } = await reread(plan('calgary-house'));
  const styles = part(buf, 'xl/styles.xml');
  const dxfs = [...(/<dxfs[^>]*>(.*)<\/dxfs>/s.exec(styles)![1]).matchAll(/<dxf>(.*?)<\/dxf>/gs)].map((m) => m[1]);
  const fillOf = (id: number) => /bgColor rgb="FF([0-9A-F]{6})"/.exec(dxfs[id])![1];
  const prios = (xml: string) => [...xml.matchAll(/<cfRule [^>]*priority="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(prios(part(buf, 'xl/worksheets/sheet3.xml')), [1, 2, 3]);
  const rules = (xml: string) => [...xml.matchAll(/<cfRule type="expression" dxfId="(\d+)"[^>]*><formula>(.*?)<\/formula>/g)].map((m) => [m[2].replaceAll('&quot;', '"'), fillOf(Number(m[1]))]);
  assert.deepEqual(rules(part(buf, 'xl/worksheets/sheet3.xml')), [['$H3="Overdue"', FILLS.red], ['$H3="Due soon"', FILLS.yellow], ['OR($H3="Done",$H3="Up to date")', FILLS.green]]);
  assert.deepEqual(rules(part(buf, 'xl/worksheets/sheet4.xml')), [['$F3="Plan to replace"', FILLS.red], ['$F3="Watch"', FILLS.yellow], ['$F3="OK"', FILLS.green]]);
});

test('My home, Emergency, Service log, Contractors and Start here are filled from the plan as the spec says', async () => {
  for (const home of homes) {
    const p = plan(home);
    const { wb, buf } = await reread(p);
    const mh = wb.getWorksheet('My home')!;
    assert.deepEqual((mh.getRow(2).values as unknown[]).slice(1), ['System and type', 'Year installed', 'Source', 'Age (years)', 'Typical life', 'Status', 'When to plan', 'Make, model, serial', 'Notes', 'Plan year', 'Plan source', 'Life low', 'Life high']);
    p.systems.forEach((s, i) => {
      const r = i + FIRST;
      assert.equal(mh.getCell(`A${r}`).value, s.label);
      assert.equal(mh.getCell(`B${r}`).value ?? null, s.plan_year);
      assert.equal(mh.getCell(`K${r}`).value, s.plan_source ?? '');
      assert.notEqual(s.plan_source, 'You told us' as never);
      for (const c of ['B', 'H', 'I']) assert.equal(mh.getCell(`${c}${r}`).protection?.locked, false);
      if (s.plan_source === 'Estimated from year built' && s.life_low != null) assert.equal(String(mh.getCell(`I${r}`).value), s.tip ? `Estimated age. ${s.tip}` : 'Estimated age. Check the label to be sure.');
    });
    for (const c of ['J', 'K', 'L', 'M']) assert.ok(mh.getColumn(c).hidden, `My home ${c} hidden`);
    assert.equal(mh.getCell(p.systems.length + FIRST + 1, 1).value, HOME_NOTE);
    const em = wb.getWorksheet('Emergency')!;
    const texts = em.getSheetValues().flat().filter((v): v is string => typeof v === 'string');
    for (const s of p.emergency.shutoffs) { assert.ok(texts.includes(s.how), `${home}: ${s.id} how`); assert.ok(texts.includes(s.where_to_look)); }
    const panel = p.emergency.shutoffs.find((s) => s.id === 'electrical')!;
    assert.ok(/basement, garage, utility room/.test(panel.where_to_look) && !/^Write down where it is/.test(panel.where_to_look), `${home}: panel where to look`);
    assert.ok(em.getSheetValues().flat().includes('911'));
    const formulas = em.getSheetValues().flat().filter((v) => v && typeof v === 'object' && 'formula' in (v as object)).map((v) => (v as { formula: string }).formula);
    assert.deepEqual(formulas.filter((f) => f.startsWith('Contractors!A')), [3, 4, 5, 6, 7, 8, 9, 10].map((r) => `Contractors!A${r}&""`));
    const xml = part(buf, 'xl/worksheets/sheet5.xml');
    assert.match(xml, /<pageSetup[^>]*orientation="portrait"/);
    assert.match(xml, /fitToHeight="1"/);
    assert.match(xml, /showGridLines="0"/);
    assert.match(part(buf, 'xl/workbook.xml'), /_xlnm\.Print_Area" localSheetId="4">&apos;Emergency&apos;!\$A\$1:\$D\$\d+</);
    const sl = wb.getWorksheet('Service log')!;
    assert.equal(sl.getCell('F2').value, p.units.currency_label);
    const ct = wb.getWorksheet('Contractors')!;
    assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((r) => ct.getCell(`A${r}`).value ?? null).filter(Boolean), p.emergency.trades);
    assert.equal(ct.getCell('C3').numFmt, '@');
    const sh = wb.getWorksheet('Start here')!.getSheetValues().flat();
    // Buyers see it as their home maintenance tracker (Dapo 2026-12-04), never as a "sheet".
    // Order (Dapo's review of e0a31e9): Your home, then How to use, then the credits at the bottom.
    const col = wb.getWorksheet('Start here')!.getColumn(1).values as unknown[];
    const at = (v: string) => col.findIndex((x) => x === v);
    assert.ok(at('Your home') > 1 && at('Your home') < at('How to use your home maintenance tracker') && at('How to use your home maintenance tracker') < at('Good to know'));
    const credit = col.findIndex((x) => typeof x === 'string' && x.startsWith('Place names from GeoNames'));
    assert.ok(credit > at('Good to know'), 'credit at the bottom');
    // The four steps follow the flow: check Your home, do a job, add a Service log row, see what's next.
    const steps = [1, 2, 3, 4].map((k) => String(wb.getWorksheet('Start here')!.getCell(at('How to use your home maintenance tracker') + k, 2).value));
    assert.match(steps[0], /Your home/); assert.match(steps[1], /^Do a job/); assert.match(steps[2], /^Add a row to the Service log/); assert.match(steps[3], /what's next on My tasks/);
    assert.equal(wb.getWorksheet('Start here')!.getCell(at('How to use your home maintenance tracker') + 5, 1).value ?? null, null, 'four steps');
    assert.equal(wb.getWorksheet('Start here')!.getCell(credit, 1).font?.size, 9);
    assert.ok(!sh.some((v) => typeof v === 'string' && /type the date in Last done|Repeat rule/i.test(v)), 'no old Last done wording');
    assert.equal(wb.title, LOG_TITLE);
    assert.match(part(buf, 'docProps/core.xml'), /<dc:title>Home maintenance tracker<\/dc:title>/);
    assert.ok(sh.includes(p.home.place_name.text) && sh.includes('Home type') && sh.includes('Year built'));
    const links = sh.filter((v) => v && typeof v === 'object' && 'formula' in (v as object)).map((v) => (v as { formula: string }).formula);
    assert.deepEqual(links, p.credits.flatMap((c) => c.links.map((l) => `HYPERLINK("${l.url}","${l.label}")`)));
    assert.ok(links.includes('HYPERLINK("https://www.geonames.org","GeoNames")'));
  }
});

test('Contractors Last used fills itself in and is locked; Emergency trades are locked; the neighbour is one row (Dapo 2026-12-03, second round)', async () => {
  const p = plan('calgary-house');
  const { wb } = await reread(p);
  const ct = wb.getWorksheet('Contractors')!;
  assert.ok(spec.includes(`E2  =${CONTRACTOR_FORMULAS.E}`), 'Last used formula is in the spec');
  for (const r of [FIRST, FIRST + 11]) {
    assert.equal((ct.getCell(`E${r}`).value as { formula: string }).formula, atRow(CONTRACTOR_FORMULAS.E, r));
    assert.notEqual(ct.getCell(`E${r}`).protection?.locked, false, 'Last used is locked');
    for (const c of ['A', 'B', 'C', 'D', 'F']) assert.equal(ct.getCell(`${c}${r}`).protection?.locked, false, `${c} is the buyer's`);
  }
  const em = wb.getWorksheet('Emergency')!;
  const rows: number[] = [];
  em.eachRow((row, n) => { rows.push(n); });
  const label = (n: number) => String(em.getCell(`A${n}`).value ?? '');
  const nb = rows.filter((n) => label(n).startsWith('Neighbour'));
  assert.equal(nb.length, 1, 'one neighbour row');
  assert.equal(em.getCell(`C${nb[0]}`).value, NEIGHBOUR_HINT);
  assert.ok(!rows.some((n) => /^\s+(Name|Phone)$/.test(label(n))), 'no separate Name and Phone rows');
  const tradeRows = rows.filter((n) => /^Contractors!A\d+&""$/.test((em.getCell(`A${n}`).value as { formula?: string } | null)?.formula ?? ''));
  assert.equal(tradeRows.length, 8);
  for (const n of tradeRows) for (const c of ['A', 'B', 'C']) assert.notEqual(em.getCell(`${c}${n}`).protection?.locked, false, 'trades are locked');
});

test('Google fix-up: one warning-only protection per tab, leaving out exactly the cells the .xlsx unlocks', async () => {
  const p = plan('calgary-house');
  const wb = await buildWorkbook(p);
  const guards = guardsFromWorkbook(wb);
  assert.deepEqual(guards.map((g) => g.title), [...TABS]);
  const n = p.tasks.length + FIRST - 1;
  assert.deepEqual(guards[2].unprotected, [{ row0: FIRST - 1, row1: n, col0: 9, col1: 10 }]);
  assert.deepEqual(guards[1].unprotected, [{ row0: FIRST - 1, row1: FIRST + LOG_ROWS - 1, col0: 0, col1: 9 }]);
  assert.deepEqual(guards[0].unprotected, []);
  const reqs = guardRequests(guards, Object.fromEntries(TABS.map((t, i) => [t, 100 + i]))) as { addProtectedRange: { protectedRange: { warningOnly: boolean; range: { sheetId: number } } } }[];
  assert.equal(reqs.length, 6);
  for (const r of reqs) assert.equal(r.addProtectedRange.protectedRange.warningOnly, true);
});
