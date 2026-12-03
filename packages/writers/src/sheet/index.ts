// Writer 3: the buyer's workbook as .xlsx (docs/worksheet-spec.md, docs/writer-calendar-sheet.md §2). Reads only the plan.
// Six tabs, the spec's formulas word for word (one per row, copied down), status colours by conditional formatting,
// warning-only drop-downs, and a soft guard (editable cells unlocked, every tab protected with no password).
// The same file is what the Google Sheet is converted from, so both formats share one layout.
import ExcelJS from 'exceljs';
import type { Plan, PlanTask } from '@homeguide/plan';
import { inSeason } from '../ics/index.ts';

export const FILLS = { red: 'F4C7C3', yellow: 'FCE8B2', green: 'B7E1CD' } as const;
const DARK = 'FF1F1F1F';
const WALL = 'FFF1E6D3';
const DATE = 'mmm d, yyyy';
export const TABS = ['Start here', 'My tasks', 'My home', 'Emergency', 'Service log', 'Contractors'] as const;

/** Row 2 formulas from docs/worksheet-spec.md, verbatim. F2 has two proposed changes (plan doc §2): the catch-up helper Z, and a seasonal rule on a row with no window shows the check message. */
export const TASK_FORMULAS: Record<string, string> = {
  M: 'IF(LEFT(D2,21)="Climate event, every ",VALUE(MID(D2,22,FIND(" ",D2,22)-22)),1)',
  N: 'IF(E2="","",E2+IF(L2="",365*M2-183,45))',
  O: 'IF(N2="","",IF(DATE(YEAR(N2),MONTH(K2),DAY(K2))>N2,DATE(YEAR(N2),MONTH(K2),DAY(K2)),DATE(YEAR(N2)+1,MONTH(K2),DAY(K2))))',
  P: 'IF(OR(N2="",L2=""),"",IF(DATE(YEAR(N2),MONTH(L2),DAY(L2))>N2,DATE(YEAR(N2),MONTH(L2),DAY(L2)),DATE(YEAR(N2)+1,MONTH(L2),DAY(L2))))',
  U: 'IF(OR(E2="",LEFT(D2,10)<>"Seasonal, "),"",E2+VALUE(MID(D2,17,FIND(" ",D2,17)-17)))',
  V: 'IF(U2="","",OR(IF(Q2<=R2,AND(MONTH(U2)*100+DAY(U2)>=Q2,MONTH(U2)*100+DAY(U2)<=R2),OR(MONTH(U2)*100+DAY(U2)>=Q2,MONTH(U2)*100+DAY(U2)<=R2)),AND(S2<>"",IF(S2<=T2,AND(MONTH(U2)*100+DAY(U2)>=S2,MONTH(U2)*100+DAY(U2)<=T2),OR(MONTH(U2)*100+DAY(U2)>=S2,MONTH(U2)*100+DAY(U2)<=T2)))))',
  W: 'IF(U2="","",IF(DATE(YEAR(U2),INT(Q2/100),MOD(Q2,100))>U2,DATE(YEAR(U2),INT(Q2/100),MOD(Q2,100)),DATE(YEAR(U2)+1,INT(Q2/100),MOD(Q2,100))))',
  X: 'IF(OR(U2="",S2=""),"",IF(DATE(YEAR(U2),INT(S2/100),MOD(S2,100))>U2,DATE(YEAR(U2),INT(S2/100),MOD(S2,100)),DATE(YEAR(U2)+1,INT(S2/100),MOD(S2,100))))',
  Y: 'IF(Q2="","",OR(IF(Q2<=R2,AND(MONTH(TODAY())*100+DAY(TODAY())>=Q2,MONTH(TODAY())*100+DAY(TODAY())<=R2),OR(MONTH(TODAY())*100+DAY(TODAY())>=Q2,MONTH(TODAY())*100+DAY(TODAY())<=R2)),AND(S2<>"",IF(S2<=T2,AND(MONTH(TODAY())*100+DAY(TODAY())>=S2,MONTH(TODAY())*100+DAY(TODAY())<=T2),OR(MONTH(TODAY())*100+DAY(TODAY())>=S2,MONTH(TODAY())*100+DAY(TODAY())<=T2)))))',
  F: 'IFERROR(IF(E2="",IF(Z2<>"",Z2,K2),IF(D2="One time","",IF(LEFT(D2,10)="Seasonal, ",IF(Q2="","Check last done or repeat rule",IF(V2,U2,IF(X2="",W2,MIN(W2,X2)))),IF(LEFT(D2,6)="Every ",E2+VALUE(MID(D2,7,FIND(" ",D2,7)-7)),IF(P2="",O2,MIN(O2,P2)))))),"Check last done or repeat rule")',
  G: 'IF(AND(D2="One time",E2<>""),"Done",IF(NOT(ISNUMBER(F2)),"",IF(AND(LEFT(D2,10)="Seasonal, ",Y2=FALSE),"Off season",IF(F2<TODAY(),"Overdue",IF(F2<=TODAY()+30,"Due soon",IF(E2<>"","Up to date","Not due yet"))))))',
};
export const HOME_FORMULAS: Record<string, string> = {
  C: 'IF(B2=I2,J2,"You told us")',
  D: 'IF(B2="","",YEAR(TODAY())-B2)',
  F: 'IF(K2="","No typical life on record. Ask a pro at your next service.",IF(D2="","",IF(AND(M2<>"",D2>M2),"Plan to replace",IF(OR(D2>=K2,AND(B2=I2,L2="Yes")),"Watch","OK"))))',
};

export const REPEAT_RULES = [
  'One time', 'Seasonal, every 30 days', 'Climate event',
  ...[2, 3, 4, 5, 6].map((n) => `Climate event, every ${n} years`),
  ...[7, 30, 90, 180, 365, 730, 1095].map((n) => `Every ${n} days`),
];

/** The buyer-facing name of the workbook (Dapo 2026-12-02), used as its title and file name. */
export const LOG_TITLE = 'Home maintenance log';
export const LOG_FILE = 'home-maintenance-log.xlsx';

const HOW_TO = [
  'My tasks lists every task in your plan once. When you finish one, type the date in Last done. The next date and the colour update by themselves.',
  'Red is overdue, yellow is due within 30 days, green is done.',
  'You can change Last done, Repeat rule and Notes. The other columns are worked out for you.',
  'To re-sort, use the filter button on the Next due heading. In Excel, first choose Review > Unprotect Sheet (no password).',
  'Fill in the Emergency tab and print it. Keep it near your main water shutoff or on the fridge.',
  'Add your contractors once. Their names and numbers show up on the Emergency tab.',
];
const HOME_TYPE: Record<string, string> = { detached: 'Detached', townhouse: 'Townhouse', condo: 'Condo', mobile: 'Mobile home' };
const YEAR_BUILT: Record<string, string> = {
  before_1950: 'Before 1950', '1950_79': '1950–79', '1980_99': '1980–99', '2000_14': '2000–14', '2015_plus': '2015 or later', not_sure: 'Not sure',
};

/** Lettered column → 1-based index. */
const col = (c: string) => [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
/** Move a row-2 formula to row r (column letters followed by 2, not part of a longer number). */
export const atRow = (f: string, r: number) => f.replace(/(?<![A-Z0-9$"])([A-Z]{1,2})2(?![0-9])/g, `$1${r}`);
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const mmdd = (s: string | undefined) => (s ? Number(s) : null);

/** My tasks order: Next due at build (catch-up date, else first plan date), then priority (highest first), then name. */
export function sortTasks(tasks: PlanTask[]): PlanTask[] {
  const due = (t: PlanTask) => t.catch_up_date ?? t.plan_dates[0];
  return [...tasks].sort((a, b) => (due(a) < due(b) ? -1 : due(a) > due(b) ? 1 : 0) || b.priority - a.priority || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
}

export interface SheetOptions { /** "Today" for the cached values Excel shows before it recalculates. Defaults to the real date. */ today?: string }

/** Plan in, .xlsx bytes out. */
export async function writeXlsx(plan: Plan, opts: SheetOptions = {}): Promise<Buffer> {
  const wb = await buildWorkbook(plan, opts);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function buildWorkbook(plan: Plan, opts: SheetOptions = {}): Promise<ExcelJS.Workbook> {
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Dave Says Fix It';
  wb.title = LOG_TITLE;
  wb.created = wb.modified = utc(plan.meta.as_of);
  wb.calcProperties.fullCalcOnLoad = true;
  const sheets = Object.fromEntries(TABS.map((t) => [t, wb.addWorksheet(t, { views: [{ state: 'frozen', ySplit: 1 }] })])) as Record<typeof TABS[number], ExcelJS.Worksheet>;
  startHere(sheets['Start here'], plan);
  myTasks(sheets['My tasks'], plan, today);
  const homeRows = myHome(sheets['My home'], plan, today);
  emergency(sheets.Emergency, plan);
  serviceLog(sheets['Service log'], plan, homeRows);
  contractors(sheets.Contractors, plan);
  for (const ws of Object.values(sheets)) await guard(ws);
  return wb;
}

function header(ws: ExcelJS.Worksheet, labels: string[], widths: number[]) {
  ws.getRow(1).values = labels;
  ws.getRow(1).font = { bold: true, color: { argb: DARK } };
  labels.forEach((_, i) => { ws.getCell(1, i + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WALL } }; });
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
}

async function guard(ws: ExcelJS.Worksheet) {
  await ws.protect('', { selectLockedCells: true, selectUnlockedCells: true, formatColumns: true, sort: true, autoFilter: true });
}

/** exceljs has a range API for data validation that its typings leave out. */
const dv = (ws: ExcelJS.Worksheet) => (ws as unknown as { dataValidations: { add(address: string, v: ExcelJS.DataValidation): void } }).dataValidations;
const unlock = (c: ExcelJS.Cell) => { c.protection = { locked: false }; };
const box = (c: ExcelJS.Cell) => { c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }; unlock(c); };
const fill = (hex: string) => ({ fill: { type: 'pattern' as const, pattern: 'solid' as const, bgColor: { argb: `FF${hex}` } }, font: { color: { argb: DARK } } });
const rule = (expr: string, hex: string, priority: number) => ({ type: 'expression' as const, formulae: [expr], style: fill(hex), priority });

// ---------- Start here ----------
function startHere(ws: ExcelJS.Worksheet, plan: Plan) {
  header(ws, ['How to use your home maintenance log', ''], [22, 110]);
  HOW_TO.forEach((line, i) => { ws.getCell(i + 2, 1).value = i + 1; ws.getCell(i + 2, 2).value = line; ws.getCell(i + 2, 2).alignment = { wrapText: true }; });
  const h = plan.home;
  const top = HOW_TO.length + 3; // blank row, then the Your home table
  ws.getRow(top).values = ['Your home', ''];
  ws.getRow(top).font = { bold: true };
  const rows: [string, string][] = [
    ['First name', h.first_name ?? ''], ['City', h.place_name.text], ['Home type', HOME_TYPE[h.home_type]], ['Year built', YEAR_BUILT[h.year_built]],
  ];
  rows.forEach(([k, v], i) => { ws.getCell(top + 1 + i, 1).value = k; ws.getCell(top + 1 + i, 2).value = v; });
  ws.autoFilter = { from: { row: top, column: 1 }, to: { row: top + rows.length, column: 2 } };
  let r = top + rows.length + 2;
  ws.getCell(r, 1).value = 'Credits';
  ws.getCell(r, 1).font = { bold: true };
  for (const c of plan.credits) {
    ws.getCell(++r, 1).value = c.text.replace(/ \(https?:[^)]+\)/g, '');
    ws.mergeCells(r, 1, r, 2);
    for (const l of c.links) {
      ws.getCell(++r, 1).value = { formula: `HYPERLINK("${l.url}","${l.label}")`, result: l.label };
      ws.getCell(r, 1).font = { color: { argb: 'FF1155CC' }, underline: true };
    }
  }
}

// ---------- My tasks ----------
function myTasks(ws: ExcelJS.Worksheet, plan: Plan, today: string) {
  const heads = ['Task', 'Part of home', 'Due month', 'Repeat rule', 'Last done', 'Next due', 'Status', 'Task page', 'Notes',
    'Task ID', 'Plan date 1', 'Plan date 2', 'Years', 'Count from', 'Candidate 1', 'Candidate 2', 'Season 1 start', 'Season 1 end',
    'Season 2 start', 'Season 2 end', 'Seasonal count', 'Count in season', 'Next start 1', 'Next start 2', 'Today in season',
    'Catch-up date', 'Repeat rules', 'Repeat rules (no seasonal)'];
  header(ws, heads, [44, 20, 24, 26, 14, 16, 14, 10, 30, ...Array(19).fill(14)]);
  const tasks = sortTasks(plan.tasks);
  const withSeason = REPEAT_RULES, noSeason = REPEAT_RULES.filter((x) => !x.startsWith('Seasonal'));
  withSeason.forEach((v, i) => { ws.getCell(i + 2, col('AA')).value = v; });
  noSeason.forEach((v, i) => { ws.getCell(i + 2, col('AB')).value = v; });
  const anyUrl = tasks.some((t) => t.task_url);
  const todayD = utc(today);
  tasks.forEach((t, i) => {
    const r = i + 2;
    const set = (c: string, v: ExcelJS.CellValue) => { ws.getCell(`${c}${r}`).value = v; };
    const [w1, w2] = t.season_windows;
    set('A', t.title); set('B', t.category_label); set('C', t.due_month_label); set('D', t.repeat_rule);
    set('H', t.task_url ? { formula: `HYPERLINK("${t.task_url}","Open")`, result: 'Open' } : null);
    set('J', t.id); set('K', utc(t.plan_dates[0])); set('L', t.plan_dates[1] ? utc(t.plan_dates[1]) : null);
    set('Q', mmdd(w1?.start)); set('R', mmdd(w1?.end)); set('S', mmdd(w2?.start)); set('T', mmdd(w2?.end));
    set('Z', t.catch_up_date ? utc(t.catch_up_date) : null);
    // Cached results for the state at build (Last done blank); Excel recalculates on open, Google on import.
    const nextDue = utc(t.catch_up_date ?? t.plan_dates[0]);
    const seasonal = t.repeat_rule.startsWith('Seasonal, ');
    const todayIn = t.season_windows.length ? inSeason(t.season_windows, Number(today.slice(5, 7) + today.slice(8, 10))) : '';
    const years = /^Climate event, every (\d+) /.exec(t.repeat_rule);
    const days = (nextDue.getTime() - todayD.getTime()) / 864e5;
    const status = seasonal && todayIn === false ? 'Off season' : days < 0 ? 'Overdue' : days <= 30 ? 'Due soon' : 'Not due yet';
    const results: Record<string, ExcelJS.CellValue> = { M: years ? Number(years[1]) : 1, F: nextDue, G: status, Y: todayIn };
    for (const [c, f] of Object.entries(TASK_FORMULAS)) set(c, { formula: atRow(f, r), result: (results[c] ?? '') as never });
    for (const c of ['E', 'F', 'K', 'L', 'N', 'O', 'P', 'U', 'W', 'X', 'Z']) ws.getCell(`${c}${r}`).numFmt = DATE;
    for (const c of ['D', 'E', 'I']) unlock(ws.getCell(`${c}${r}`));
    ['A', 'I'].forEach((c) => { ws.getCell(`${c}${r}`).alignment = { wrapText: true, vertical: 'top' }; });
  });
  const last = tasks.length + 1;
  // The messages read as help text too: Google shows them when the cell is selected.
  // Drop-downs are added by range: exceljs's per-cell merge writes overlapping ranges (it sorts "D10" before "D2").
  const repeatList = (seasonal: boolean): ExcelJS.DataValidation => ({
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning', error: 'Pick a repeat rule from the list, or type your own, like Every 45 days.',
    formulae: [seasonal ? `$AA$2:$AA$${withSeason.length + 1}` : `$AB$2:$AB$${noSeason.length + 1}`],
  });
  for (let i = 0; i < tasks.length;) {
    const seasonal = tasks[i].season_windows.length > 0;
    let j = i;
    while (j + 1 < tasks.length && (tasks[j + 1].season_windows.length > 0) === seasonal) j++;
    dv(ws).add(`D${i + 2}:D${j + 2}`, repeatList(seasonal));
    i = j + 1;
  }
  dv(ws).add(`E2:E${last}`, {
    type: 'date', operator: 'greaterThan', allowBlank: true, showErrorMessage: true, errorStyle: 'warning',
    error: 'Type the date you did it, for example Apr 12, 2027.', formulae: [new Date(Date.UTC(2000, 0, 1))],
  });
  ws.addConditionalFormatting({
    ref: `G2:G${last}`,
    rules: [rule('$G2="Overdue"', FILLS.red, 1), rule('$G2="Due soon"', FILLS.yellow, 2), rule('OR($G2="Done",$G2="Up to date")', FILLS.green, 3)],
  });
  ws.autoFilter = `A1:I${last}`;
  for (let c = col('J'); c <= col('AB'); c++) ws.getColumn(c).hidden = true;
  ws.getColumn('H').hidden = !anyUrl;
}

// ---------- My home ----------
function myHome(ws: ExcelJS.Worksheet, plan: Plan, today: string): number {
  header(ws, ['System and type', 'Year installed', 'Source', 'Age (years)', 'Typical life', 'Status', 'Make, model, serial', 'Notes',
    'Plan year', 'Plan source', 'Life low', 'Watch at least', 'Life high'], [32, 14, 24, 12, 16, 30, 26, 50, 10, 10, 10, 10, 10]);
  const year = Number(today.slice(0, 4));
  plan.systems.forEach((s, i) => {
    const r = i + 2;
    const set = (c: string, v: ExcelJS.CellValue) => { ws.getCell(`${c}${r}`).value = v; };
    set('A', s.label); set('B', s.plan_year); set('E', s.life_text ?? ''); set('H', s.tip ?? '');
    set('I', s.plan_year); set('J', s.plan_source ?? ''); set('K', s.life_low); set('L', s.watch_at_least ? 'Yes' : ''); set('M', s.life_high);
    const age = s.plan_year == null ? '' : year - s.plan_year;
    const status = s.life_low == null ? 'No typical life on record. Ask a pro at your next service.' : age === '' ? ''
      : s.life_high != null && age > s.life_high ? 'Plan to replace' : age >= s.life_low || s.watch_at_least ? 'Watch' : 'OK';
    const results: Record<string, ExcelJS.CellValue> = { C: s.plan_source ?? '', D: age, F: status };
    for (const [c, f] of Object.entries(HOME_FORMULAS)) set(c, { formula: atRow(f, r), result: results[c] as never });
    for (const c of ['B', 'G', 'H']) unlock(ws.getCell(`${c}${r}`));
    ws.getCell(`B${r}`).numFmt = '0';
    ['F', 'H'].forEach((c) => { ws.getCell(`${c}${r}`).alignment = { wrapText: true, vertical: 'top' }; });
  });
  const last = plan.systems.length + 1;
  ws.addConditionalFormatting({
    ref: `F2:F${last}`,
    rules: [rule('$F2="Plan to replace"', FILLS.red, 1), rule('$F2="Watch"', FILLS.yellow, 2), rule('$F2="OK"', FILLS.green, 3)],
  });
  ws.autoFilter = `A1:H${Math.max(last, 2)}`;
  for (let c = col('I'); c <= col('M'); c++) ws.getColumn(c).hidden = true;
  return plan.systems.length;
}

// ---------- Emergency ----------
function emergency(ws: ExcelJS.Worksheet, plan: Plan) {
  header(ws, ['Shutoff', 'Where it is', 'How', 'Where to look'], [22, 26, 52, 44]);
  let r = 1;
  for (const s of plan.emergency.shutoffs) {
    r++;
    ws.getCell(r, 1).value = s.label; ws.getCell(r, 1).font = { bold: true };
    box(ws.getCell(r, 2));
    ws.getCell(r, 3).value = s.how; ws.getCell(r, 4).value = s.where_to_look;
    ws.getRow(r).alignment = { wrapText: true, vertical: 'top' };
  }
  ws.autoFilter = `A1:D${r}`;
  r += 2;
  ws.getRow(r).values = ['Who to call', 'Number', 'Where to find it'];
  ws.getRow(r).font = { bold: true };
  for (const c of plan.emergency.who_to_call) {
    r++;
    ws.getCell(r, 1).value = c.label.replace(/ \(with (the|a) .*\)$/, '');
    ws.getCell(r, 2).value = c.number ?? null; ws.getCell(r, 2).numFmt = '@'; box(ws.getCell(r, 2));
    ws.getCell(r, 3).value = c.where_to_find ?? '';
    ws.getRow(r).alignment = { wrapText: true, vertical: 'top' };
    for (const extra of c.extra_blanks) {
      r++;
      ws.getCell(r, 1).value = `  ${extra}`; box(ws.getCell(r, 2)); ws.getCell(r, 2).numFmt = '@';
    }
  }
  r += 2;
  ws.getRow(r).values = ['Trades', 'Name', 'Phone'];
  ws.getRow(r).font = { bold: true };
  for (let i = 2; i <= 9; i++) {
    r++;
    ['A', 'B', 'C'].forEach((c, j) => {
      const trade = j === 0 ? plan.emergency.trades[i - 2] ?? '' : '';
      ws.getCell(r, j + 1).value = { formula: `Contractors!${c}${i}&""`, result: trade };
      ws.getCell(r, j + 1).border = { bottom: { style: 'thin' } };
    });
  }
  ws.views = [{ state: 'frozen', ySplit: 1, showGridLines: false }];
  ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, printArea: `A$1:D$${r}`, showGridLines: false };
}

// ---------- Service log ----------
function serviceLog(ws: ExcelJS.Worksheet, plan: Plan, homeRows: number) {
  header(ws, ['Date', 'System', 'What was done', 'Who did it', plan.units.currency_label, 'Receipt or photo link', '', 'Systems'], [14, 30, 40, 22, 14, 36, 2, 20]);
  // Hidden list for the System drop-down: My home column A, then "Other" (a range works in both apps; inline lists can't hold commas).
  for (let i = 0; i < homeRows; i++) ws.getCell(i + 2, 8).value = { formula: `'My home'!A${i + 2}&""`, result: plan.systems[i].label };
  ws.getCell(homeRows + 2, 8).value = 'Other';
  for (let r = 2; r <= 51; r++) {
    for (let c = 1; c <= 6; c++) unlock(ws.getCell(r, c));
    ws.getCell(r, 1).numFmt = DATE;
    ws.getCell(r, 5).numFmt = '$#,##0.00';
  }
  dv(ws).add('B2:B51', {
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning', error: 'Pick a system from the list, or type your own.',
    formulae: [`$H$2:$H$${homeRows + 2}`],
  });
  ws.autoFilter = 'A1:F51';
  ws.getColumn(7).hidden = true; ws.getColumn(8).hidden = true;
}

// ---------- Contractors ----------
function contractors(ws: ExcelJS.Worksheet, plan: Plan) {
  header(ws, ['Trade', 'Name', 'Phone', 'Email', 'Last used', 'Notes'], [24, 24, 18, 28, 14, 36]);
  for (let r = 2; r <= 13; r++) {
    ws.getCell(r, 1).value = plan.emergency.trades[r - 2] ?? null;
    for (let c = 1; c <= 6; c++) unlock(ws.getCell(r, c));
    ws.getCell(r, 3).numFmt = '@';
    ws.getCell(r, 5).numFmt = DATE;
  }
  ws.autoFilter = 'A1:F13';
}
