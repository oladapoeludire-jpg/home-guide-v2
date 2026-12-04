// Formula check (docs/writer-calendar-sheet.md §3): a workbook whose My tasks and My home rows are hand-made scenarios,
// with the values the spec's own wording says each formula should give. Open or import it in a spreadsheet app,
// read My tasks!A3:H and My home!A3:G back, and compare with `expected` (E Last done, F Last done by, G Next due, H Status).
// Since Dapo's review of e0a31e9 Last done is a formula: each scenario's "last done" is written as Service log rows, and
// E is checked too (the latest Service log date for the job, blank if none).
// The expected values come from the spec's examples, worked out by hand, not from a copy of the formulas.
// Run: node packages/writers/scripts/formula-check.ts [today YYYY-MM-DD]  -> samples/log/formula-check.xlsx and .expected.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type ExcelJS from 'exceljs';
import { buildWorkbook, FIRST } from '../src/sheet/index.ts';

const repo = new URL('../../../', import.meta.url).pathname;
const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const T = new Date(`${today}T00:00:00Z`);
const off = (n: number) => { const d = new Date(T); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const md = (s: string) => s.slice(5, 7) + s.slice(8, 10);
/** The first date with month-day MMDD strictly after `after` (the spec's "next window start" and "next plan date" wording). */
const nextOn = (mmdd: string, after: string) => { const y0 = Number(after.slice(0, 4)); const c = `${y0}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}`; return c > after ? c : `${y0 + 1}-${mmdd.slice(0, 2)}-${mmdd.slice(2)}`; };

interface Row { name: string; D: string; E?: string; Eraw?: string; log?: string[]; K: string; L?: string; win?: [string, string][]; Z?: string; F: string; G: string; Eexp?: string; by?: [string, string][]; Fexp?: string }
// F is the expected Next due ("" for blank, or text); G the expected Status. Dates relative to today use off().
const rows: Row[] = [
  { name: 'January task done late on Dec 20 comes back next January, not in three weeks', D: 'Climate event', E: `${Number(today.slice(0, 4)) - 1}-12-20`, K: `${Number(today.slice(0, 4)) + 1}-01-09`, F: `${Number(today.slice(0, 4)) + 1}-01-09`, G: '' },
  { name: 'Feb 29 plan date rolls to Mar 1 in other years', D: 'Climate event', E: `${today.slice(0, 4)}-03-15`, K: '2028-02-29', F: `${Number(today.slice(0, 4)) + 1}-03-01`, G: '' },
  { name: 'Every 30 days, done 40 days ago: overdue', D: 'Every 30 days', E: off(-40), K: off(5), F: off(-10), G: 'Overdue' },
  { name: 'Every 365 days, done 350 days ago: due soon', D: 'Every 365 days', E: off(-350), K: off(5), F: off(15), G: 'Due soon' },
  { name: 'Every 90 days, done today by a pro with no name given: up to date, Last done by A pro', D: 'Every 90 days', E: off(0), by: [['A pro', '']], K: off(5), F: off(90), G: 'Up to date' },
  { name: 'One time, done: blank next due, Done', D: 'One time', E: off(-3), K: off(-3), F: '', G: 'Done' },
  { name: 'One time, not done, 60 days away: not due yet', D: 'One time', K: off(60), F: off(60), G: 'Not due yet' },
  { name: 'One time, not done, 10 days away: due soon', D: 'One time', K: off(10), F: off(10), G: 'Due soon' },
  { name: 'Twice a year: next date is the nearer of the two, 45 days or more after last done', D: 'Climate event', E: `${today.slice(0, 4)}-04-10`, K: '2027-04-03', L: '2027-09-04', F: `${today.slice(0, 4)}-09-04`, G: '' },
  { name: 'Every 3 years: done 2025-06-21, next is the plan date in 2028', D: 'Climate event, every 3 years', E: '2025-06-21', K: '2027-06-19', F: '2028-06-19', G: '' },
  { name: 'Seasonal, window across New Year (Oct 1 to Apr 30): count lands in May, jumps to Oct 1', D: 'Seasonal, every 30 days', E: `${today.slice(0, 4)}-04-20`, K: '2027-03-06', win: [['1001', '0430']], F: `${today.slice(0, 4)}-10-01`, G: '' },
  { name: 'Seasonal, two windows (Calgary): count lands in the June gap, jumps to Jun 17', D: 'Seasonal, every 30 days', E: `${today.slice(0, 4)}-05-10`, K: '2027-03-06', win: [['0922', '0517'], ['0617', '0904']], F: `${today.slice(0, 4)}-06-17`, G: '' },
  { name: 'Seasonal, count stays inside the window', D: 'Seasonal, every 30 days', E: off(-10), K: '2027-03-06', win: [['0101', '1231']], F: off(20), G: 'Due soon' },
  { name: 'Seasonal, today outside every window: Off season', D: 'Seasonal, every 30 days', E: off(-200), K: '2027-03-06', win: [[md(off(40)), md(off(80))]], F: nextOn(md(off(40)), off(-170)), G: 'Off season' },
  { name: 'Text typed in the Service log date is ignored: Last done stays blank, next due is the plan date', D: 'Every 30 days', Eraw: 'last week', K: off(5), F: off(5), G: 'Due soon' },
  // Dapo's test: a filter check logged twice, and the mower service in May and October over two years. Last done is the latest.
  { name: 'Filter check logged twice (a pro, then me): Last done is the later date, Last done by Me (DIY)', D: 'Every 30 days', log: [off(-50), off(-20)], by: [['A pro', 'Bow Valley Heating'], ['Me (DIY)', '']], K: off(5), F: off(10), G: 'Due soon' },
  { name: 'Mower service logged May and October over two years: Last done is the latest October, by the named pro', D: 'Climate event', log: ['2025-05-17', '2025-10-18', '2026-05-16', '2026-10-17'], by: [['Me (DIY)', ''], ['A pro', 'Small Engine Shop'], ['Me (DIY)', ''], ['A pro', 'Small Engine Shop']], K: '2027-05-15', F: nextOn('0515', '2027-04-17'), G: '' },
  { name: 'Seasonal rule on a row with no season window (spec says: Check last done or repeat rule)', D: 'Seasonal, every 30 days', E: off(-5), K: off(5), F: 'Check last done or repeat rule', G: '' },
  { name: 'Catch-up date, not done yet: next due is the catch-up date', D: 'Climate event', K: '2027-02-05', Z: off(-4), F: off(-4), G: 'Overdue' },
  { name: 'Catch-up done: back to the usual Feb 5, half a year or more later', D: 'Climate event', E: off(-4), K: '2027-02-05', Z: off(-4), F: nextOn('0205', off(-4 + 182)), G: '' },
];

// My home: B (year installed), J (plan year), K (plan source), L/M life low/high. Status by age only (Dapo 2026-12-03).
interface HomeRow { name: string; E?: string; B: number | null; J: number | null; K: string; L: number | null; M: number | null; C: string; D: number | ''; F: string; G: string }
const y = Number(today.slice(0, 4));
// A single figure plans to replace around it, an open one ("20+") after it (Dapo 2026-12-03, second round).
const span = (b: number, lo: number, hi: number | null, open = false) => hi === null ? `OK until ${b + lo} · Plan to replace ${open ? 'after' : 'around'} ${b + lo}` : `OK until ${b + lo} · Watch ${b + lo}–${b + hi} · Replace after ${b + hi}`;
const home: HomeRow[] = [
  { name: 'Age below the low end: OK', B: y - 5, J: y - 5, K: 'From your answers', L: 15, M: 30, C: 'From your answers', D: 5, F: 'OK', G: span(y - 5, 15, 30) },
  { name: 'Age one year below the low end: OK', B: y - 14, J: y - 14, K: 'From your answers', L: 15, M: 30, C: 'From your answers', D: 14, F: 'OK', G: span(y - 14, 15, 30) },
  { name: 'Age at the low end: Watch', B: y - 15, J: y - 15, K: 'From your answers', L: 15, M: 30, C: 'From your answers', D: 15, F: 'Watch', G: span(y - 15, 15, 30) },
  { name: 'Age at the high end: still Watch', B: y - 30, J: y - 30, K: 'From your answers', L: 15, M: 30, C: 'From your answers', D: 30, F: 'Watch', G: span(y - 30, 15, 30) },
  { name: 'Age one year past the high end: Plan to replace', B: y - 31, J: y - 31, K: 'From your answers', L: 15, M: 30, C: 'From your answers', D: 31, F: 'Plan to replace', G: span(y - 31, 15, 30) },
  { name: 'Single figure (about 10 years), age 25: Watch, never Plan to replace; When to plan says around', E: 'about 10 years', B: y - 25, J: y - 25, K: 'Estimated from year built', L: 10, M: null, C: 'Estimated from year built', D: 25, F: 'Watch', G: span(y - 25, 10, null) },
  { name: 'Open figure (20+ years), age 5: OK; When to plan says after', E: '20+ years', B: y - 5, J: y - 5, K: 'From your answers', L: 20, M: null, C: 'From your answers', D: 5, F: 'OK', G: span(y - 5, 20, null, true) },
  { name: 'Estimated age below the low end: OK (an estimate never sets Watch by itself)', B: y - 4, J: y - 4, K: 'Estimated from year built', L: 15, M: 20, C: 'Estimated from year built', D: 4, F: 'OK', G: span(y - 4, 15, 20) },
  { name: 'Buyer types a different year: Source says From your answers, When to plan moves', B: y - 16, J: y - 4, K: 'Estimated from year built', L: 15, M: 20, C: 'From your answers', D: 16, F: 'Watch', G: span(y - 16, 15, 20) },
  { name: 'No typical life on record', B: null, J: null, K: '', L: null, M: null, C: '', D: '', F: 'No typical life on record. Ask a pro at your next service.', G: '' },
];

const plan = JSON.parse(readFileSync(join(repo, 'packages', 'core', 'test', 'golden', 'calgary-house.plan.json'), 'utf8'));
plan.tasks = plan.tasks.slice(0, rows.length);
plan.systems = plan.systems.concat(plan.systems).slice(0, home.length);
const wb = await buildWorkbook(plan, { today });
const tasks = wb.getWorksheet('My tasks')!;
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const svc = wb.getWorksheet('Service log')!;
let logRow = FIRST;
const logIt = (job: string, date: string | Date, by: [string, string] = ['Me (DIY)', '']) => {
  svc.getCell(`A${logRow}`).value = date; svc.getCell(`B${logRow}`).value = job; svc.getCell(`C${logRow}`).value = 'Formula check';
  svc.getCell(`D${logRow}`).value = by[0]; svc.getCell(`E${logRow}`).value = by[1] || null; logRow++;
};
rows.forEach((s, i) => {
  const r = i + FIRST;
  const set = (c: string, v: ExcelJS.CellValue) => { tasks.getCell(`${c}${r}`).value = v; };
  set('A', s.name); set('AB', s.D); set('L', utc(s.K)); set('M', s.L ? utc(s.L) : null);
  // Last done comes from the Service log: one row per entry (several for the twice-logged and two-year scenarios).
  const entries = s.log ?? (s.E ? [s.E] : []);
  entries.forEach((e, k) => logIt(s.name, utc(e), s.by?.[k]));
  if (s.Eraw) logIt(s.name, s.Eraw);
  s.Eexp = entries.length ? [...entries].sort().at(-1)! : '';
  // Last done by: from the row with the latest date (the entries are in date order here).
  const lastBy = entries.length ? (s.by?.[entries.length - 1] ?? ['Me (DIY)', '']) : null;
  s.Fexp = lastBy ? (lastBy[0] === 'A pro' ? lastBy[1] || 'A pro' : lastBy[0]) : '';
  set('R', s.win?.[0] ? Number(s.win[0][0]) : null); set('S', s.win?.[0] ? Number(s.win[0][1]) : null);
  set('T', s.win?.[1] ? Number(s.win[1][0]) : null); set('U', s.win?.[1] ? Number(s.win[1][1]) : null);
  set('AA', s.Z ? utc(s.Z) : null);
});
const hs = wb.getWorksheet('My home')!;
home.forEach((h, i) => {
  const r = i + FIRST;
  const set = (c: string, v: ExcelJS.CellValue) => { hs.getCell(`${c}${r}`).value = v; };
  set('A', h.name); set('B', h.B); set('J', h.J); set('K', h.K); set('L', h.L); set('M', h.M); set('E', h.E ?? '');
});
// The job list must hold the scenario names, so the Job drop-down matches what Last done looks up.
rows.forEach((s, i) => { svc.getCell(`K${FIRST + i}`).value = s.name; });
// Statuses that depend on how far the date is from today: fill in from the expected date.
for (const s of rows) if (!s.G && /^\d{4}-/.test(s.F)) {
  const days = (utc(s.F).getTime() - T.getTime()) / 864e5;
  s.G = days < 0 ? 'Overdue' : days <= 30 ? 'Due soon' : s.Eexp ? 'Up to date' : 'Not due yet';
}
mkdirSync(join(repo, 'samples', 'log'), { recursive: true });
writeFileSync(join(repo, 'samples', 'log', 'formula-check.xlsx'), Buffer.from(await wb.xlsx.writeBuffer()));
writeFileSync(join(repo, 'samples', 'log', 'formula-check.expected.json'), JSON.stringify({ today, tasks: rows, home }, null, 1) + '\n');
console.log(`samples/log/formula-check.xlsx: ${rows.length} task scenarios, ${home.length} home scenarios, today ${today}`);
