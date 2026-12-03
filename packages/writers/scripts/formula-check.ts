// Formula check (docs/writer-calendar-sheet.md §3): a workbook whose My tasks and My home rows are hand-made scenarios,
// with the values the spec's own wording says each formula should give. Open or import it in a spreadsheet app,
// read My tasks!A2:G and My home!A2:F back, and compare with `expected`.
// The expected values come from the spec's examples, worked out by hand, not from a copy of the formulas.
// Run: node packages/writers/scripts/formula-check.ts [today YYYY-MM-DD]  -> samples/sheet/formula-check.xlsx and .expected.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type ExcelJS from 'exceljs';
import { buildWorkbook } from '../src/sheet/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const T = new Date(`${today}T00:00:00Z`);
const off = (n: number) => { const d = new Date(T); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const md = (s: string) => s.slice(5, 7) + s.slice(8, 10);
/** The first date with month-day MMDD strictly after `after` (the spec's "next window start" and "next plan date" wording). */
const nextOn = (mmdd: string, after: string) => { const y0 = Number(after.slice(0, 4)); const c = `${y0}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}`; return c > after ? c : `${y0 + 1}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}`; };

interface Row { name: string; D: string; E?: string; Eraw?: string; K: string; L?: string; win?: [string, string][]; Z?: string; F: string; G: string }
// F is the expected Next due ("" for blank, or text); G the expected Status. Dates relative to today use off().
const rows: Row[] = [
  { name: 'January task done late on Dec 20 comes back next January, not in three weeks', D: 'Climate event', E: `${Number(today.slice(0, 4)) - 1}-12-20`, K: `${Number(today.slice(0, 4)) + 1}-01-09`, F: `${Number(today.slice(0, 4)) + 1}-01-09`, G: '' },
  { name: 'Feb 29 plan date rolls to Mar 1 in other years', D: 'Climate event', E: `${today.slice(0, 4)}-03-15`, K: '2028-02-29', F: `${Number(today.slice(0, 4)) + 1}-03-01`, G: '' },
  { name: 'Every 30 days, done 40 days ago: overdue', D: 'Every 30 days', E: off(-40), K: off(5), F: off(-10), G: 'Overdue' },
  { name: 'Every 365 days, done 350 days ago: due soon', D: 'Every 365 days', E: off(-350), K: off(5), F: off(15), G: 'Due soon' },
  { name: 'Every 90 days, done today: up to date', D: 'Every 90 days', E: off(0), K: off(5), F: off(90), G: 'Up to date' },
  { name: 'One time, done: blank next due, Done', D: 'One time', E: off(-3), K: off(-3), F: '', G: 'Done' },
  { name: 'One time, not done, 60 days away: not due yet', D: 'One time', K: off(60), F: off(60), G: 'Not due yet' },
  { name: 'One time, not done, 10 days away: due soon', D: 'One time', K: off(10), F: off(10), G: 'Due soon' },
  { name: 'Twice a year: next date is the nearer of the two, 45 days or more after last done', D: 'Climate event', E: `${today.slice(0, 4)}-04-10`, K: '2027-04-03', L: '2027-09-04', F: `${today.slice(0, 4)}-09-04`, G: '' },
  { name: 'Every 3 years: done 2025-06-21, next is the plan date in 2028', D: 'Climate event, every 3 years', E: '2025-06-21', K: '2027-06-19', F: '2028-06-19', G: '' },
  { name: 'Seasonal, window across New Year (Oct 1 to Apr 30): count lands in May, jumps to Oct 1', D: 'Seasonal, every 30 days', E: `${today.slice(0, 4)}-04-20`, K: '2027-03-06', win: [['1001', '0430']], F: `${today.slice(0, 4)}-10-01`, G: '' },
  { name: 'Seasonal, two windows (Calgary): count lands in the June gap, jumps to Jun 17', D: 'Seasonal, every 30 days', E: `${today.slice(0, 4)}-05-10`, K: '2027-03-06', win: [['0922', '0517'], ['0617', '0904']], F: `${today.slice(0, 4)}-06-17`, G: '' },
  { name: 'Seasonal, count stays inside the window', D: 'Seasonal, every 30 days', E: off(-10), K: '2027-03-06', win: [['0101', '1231']], F: off(20), G: 'Due soon' },
  { name: 'Seasonal, today outside every window: Off season', D: 'Seasonal, every 30 days', E: off(-200), K: '2027-03-06', win: [[md(off(40)), md(off(80))]], F: nextOn(md(off(40)), off(-170)), G: 'Off season' },
  { name: 'Typed text in Last done', D: 'Every 30 days', Eraw: 'last week', K: off(5), F: 'Check last done or repeat rule', G: '' },
  { name: 'Seasonal rule on a row with no season window (spec says: Check last done or repeat rule)', D: 'Seasonal, every 30 days', E: off(-5), K: off(5), F: 'Check last done or repeat rule', G: '' },
  { name: 'Catch-up date, not done yet: next due is the catch-up date', D: 'Climate event', K: '2027-02-05', Z: off(-4), F: off(-4), G: 'Overdue' },
  { name: 'Catch-up done: back to the usual Feb 5, half a year or more later', D: 'Climate event', E: off(-4), K: '2027-02-05', Z: off(-4), F: nextOn('0205', off(-4 + 182)), G: '' },
];

// My home: B (year installed), I (plan year), J (plan source), K/M life low/high, L watch at least.
interface HomeRow { name: string; B: number | null; I: number | null; J: string; K: number | null; M: number | null; L: string; C: string; D: number | ''; F: string }
const y = Number(today.slice(0, 4));
const home: HomeRow[] = [
  { name: 'Age below the low end: OK', B: y - 5, I: y - 5, J: 'You told us', K: 15, M: 30, L: '', C: 'You told us', D: 5, F: 'OK' },
  { name: 'Age between low and high: Watch', B: y - 20, I: y - 20, J: 'You told us', K: 15, M: 30, L: '', C: 'You told us', D: 20, F: 'Watch' },
  { name: 'Age past the high end: Plan to replace', B: y - 31, I: y - 31, J: 'You told us', K: 15, M: 30, L: '', C: 'You told us', D: 31, F: 'Plan to replace' },
  { name: 'Open-ended life (about 10 years), age 25: Watch, never Plan to replace', B: y - 25, I: y - 25, J: 'Estimated from year built', K: 10, M: null, L: '', C: 'Estimated from year built', D: 25, F: 'Watch' },
  { name: 'Estimated as replaced once: at least Watch', B: y - 4, I: y - 4, J: 'Estimated from year built', K: 15, M: 20, L: 'Yes', C: 'Estimated from year built', D: 4, F: 'Watch' },
  { name: 'Buyer types a different year: floor drops, Source says You told us', B: y - 3, I: y - 4, J: 'Estimated from year built', K: 15, M: 20, L: 'Yes', C: 'You told us', D: 3, F: 'OK' },
  { name: 'No typical life on record', B: null, I: null, J: '', K: null, M: null, L: '', C: '', D: '', F: 'No typical life on record. Ask a pro at your next service.' },
];

const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', 'calgary-house.plan.json'), 'utf8'));
plan.tasks = plan.tasks.slice(0, rows.length);
plan.systems = plan.systems.concat(plan.systems).slice(0, home.length);
const wb = await buildWorkbook(plan, { today });
const tasks = wb.getWorksheet('My tasks')!;
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
rows.forEach((s, i) => {
  const r = i + 2;
  const set = (c: string, v: ExcelJS.CellValue) => { tasks.getCell(`${c}${r}`).value = v; };
  set('A', s.name); set('D', s.D); set('E', s.Eraw ?? (s.E ? utc(s.E) : null)); set('K', utc(s.K)); set('L', s.L ? utc(s.L) : null);
  set('Q', s.win?.[0] ? Number(s.win[0][0]) : null); set('R', s.win?.[0] ? Number(s.win[0][1]) : null);
  set('S', s.win?.[1] ? Number(s.win[1][0]) : null); set('T', s.win?.[1] ? Number(s.win[1][1]) : null);
  set('Z', s.Z ? utc(s.Z) : null);
});
const hs = wb.getWorksheet('My home')!;
home.forEach((h, i) => {
  const r = i + 2;
  const set = (c: string, v: ExcelJS.CellValue) => { hs.getCell(`${c}${r}`).value = v; };
  set('A', h.name); set('B', h.B); set('I', h.I); set('J', h.J); set('K', h.K); set('L', h.L); set('M', h.M); set('E', '');
});
// Statuses that depend on how far the date is from today: fill in from the expected date.
for (const s of rows) if (!s.G && /^\d{4}-/.test(s.F)) {
  const days = (utc(s.F).getTime() - T.getTime()) / 864e5;
  s.G = days < 0 ? 'Overdue' : days <= 30 ? 'Due soon' : s.E ? 'Up to date' : 'Not due yet';
}
mkdirSync(join(repo, 'samples', 'sheet'), { recursive: true });
writeFileSync(join(repo, 'samples', 'sheet', 'formula-check.xlsx'), Buffer.from(await wb.xlsx.writeBuffer()));
writeFileSync(join(repo, 'samples', 'sheet', 'formula-check.expected.json'), JSON.stringify({ today, tasks: rows, home }, null, 1) + '\n');
console.log(`samples/sheet/formula-check.xlsx: ${rows.length} task scenarios, ${home.length} home scenarios, today ${today}`);
