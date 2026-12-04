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
export const TABS = ['Start here', 'Service log', 'My tasks', 'My home', 'Emergency', 'Contractors'] as const;

/**
 * Row 2 formulas from docs/worksheet-spec.md, verbatim; the writer moves them to each row (data starts on row 3, under the
 * tab's header line and column headings). The machine repeat rule sits in hidden column AB (D shows How often in plain
 * words). Last done (E) is the latest Service log date for the task, and Last done by (F) comes from that same Service log row.
 */
export const TASK_FORMULAS: Record<string, string> = {
  E: `IF(SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*'Service log'!$J$3:$J$2002))=0,"",SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*'Service log'!$J$3:$J$2002)))`,
  F: `IF(E2="","",INDEX('Service log'!$L:$L,SUMPRODUCT(MAX(('Service log'!$B$3:$B$2002=A2)*('Service log'!$J$3:$J$2002=E2)*ROW('Service log'!$B$3:$B$2002))))&"")`,
  N: 'IF(LEFT(AB2,21)="Climate event, every ",VALUE(MID(AB2,22,FIND(" ",AB2,22)-22)),1)',
  O: 'IF(E2="","",E2+IF(M2="",365*N2-183,45))',
  P: 'IF(O2="","",IF(DATE(YEAR(O2),MONTH(L2),DAY(L2))>O2,DATE(YEAR(O2),MONTH(L2),DAY(L2)),DATE(YEAR(O2)+1,MONTH(L2),DAY(L2))))',
  Q: 'IF(OR(O2="",M2=""),"",IF(DATE(YEAR(O2),MONTH(M2),DAY(M2))>O2,DATE(YEAR(O2),MONTH(M2),DAY(M2)),DATE(YEAR(O2)+1,MONTH(M2),DAY(M2))))',
  V: 'IF(OR(E2="",LEFT(AB2,10)<>"Seasonal, "),"",E2+VALUE(MID(AB2,17,FIND(" ",AB2,17)-17)))',
  W: 'IF(V2="","",OR(IF(R2<=S2,AND(MONTH(V2)*100+DAY(V2)>=R2,MONTH(V2)*100+DAY(V2)<=S2),OR(MONTH(V2)*100+DAY(V2)>=R2,MONTH(V2)*100+DAY(V2)<=S2)),AND(T2<>"",IF(T2<=U2,AND(MONTH(V2)*100+DAY(V2)>=T2,MONTH(V2)*100+DAY(V2)<=U2),OR(MONTH(V2)*100+DAY(V2)>=T2,MONTH(V2)*100+DAY(V2)<=U2)))))',
  X: 'IF(V2="","",IF(DATE(YEAR(V2),INT(R2/100),MOD(R2,100))>V2,DATE(YEAR(V2),INT(R2/100),MOD(R2,100)),DATE(YEAR(V2)+1,INT(R2/100),MOD(R2,100))))',
  Y: 'IF(OR(V2="",T2=""),"",IF(DATE(YEAR(V2),INT(T2/100),MOD(T2,100))>V2,DATE(YEAR(V2),INT(T2/100),MOD(T2,100)),DATE(YEAR(V2)+1,INT(T2/100),MOD(T2,100))))',
  Z: 'IF(R2="","",OR(IF(R2<=S2,AND(MONTH(TODAY())*100+DAY(TODAY())>=R2,MONTH(TODAY())*100+DAY(TODAY())<=S2),OR(MONTH(TODAY())*100+DAY(TODAY())>=R2,MONTH(TODAY())*100+DAY(TODAY())<=S2)),AND(T2<>"",IF(T2<=U2,AND(MONTH(TODAY())*100+DAY(TODAY())>=T2,MONTH(TODAY())*100+DAY(TODAY())<=U2),OR(MONTH(TODAY())*100+DAY(TODAY())>=T2,MONTH(TODAY())*100+DAY(TODAY())<=U2)))))',
  G: 'IFERROR(IF(E2="",IF(AA2<>"",AA2,L2),IF(AB2="One time","",IF(LEFT(AB2,10)="Seasonal, ",IF(R2="","Check last done or repeat rule",IF(W2,V2,IF(Y2="",X2,MIN(X2,Y2)))),IF(LEFT(AB2,6)="Every ",E2+VALUE(MID(AB2,7,FIND(" ",AB2,7)-7)),IF(Q2="",P2,MIN(P2,Q2)))))),"Check last done or repeat rule")',
  H: 'IF(AND(AB2="One time",E2<>""),"Done",IF(NOT(ISNUMBER(G2)),"",IF(AND(LEFT(AB2,10)="Seasonal, ",Z2=FALSE),"Off season",IF(G2<TODAY(),"Overdue",IF(G2<=TODAY()+30,"Due soon",IF(E2<>"","Up to date","Not due yet"))))))',
};
/** My home row 2 formulas. Status by age only (Dapo 2026-12-03); When to plan works from the year installed. */
export const HOME_FORMULAS: Record<string, string> = {
  C: 'IF(B2=J2,K2,"From your answers")',
  D: 'IF(B2="","",YEAR(TODAY())-B2)',
  F: 'IF(L2="","No typical life on record. Ask a pro at your next service.",IF(D2="","",IF(AND(M2<>"",D2>M2),"Plan to replace",IF(D2>=L2,"Watch","OK"))))',
  // A single figure ("about 10 years") plans to replace around it; an open one ("20+ years") after it (Dapo 2026-12-03, second round).
  G: 'IF(OR(B2="",L2=""),"",IF(M2="","OK until "&(B2+L2)&" · Plan to replace "&IF(ISNUMBER(SEARCH("+",E2)),"after ","around ")&(B2+L2),"OK until "&(B2+L2)&" · Watch "&(B2+L2)&"–"&(B2+M2)&" · Replace after "&(B2+M2)))',
};
/** Contractors row 2: Last used is the latest Service log date with this contractor as Pro's name, blank if none. */
export const CONTRACTOR_FORMULAS: Record<string, string> = {
  E: `IF(B2="","",IF(SUMPRODUCT(MAX(('Service log'!$E$3:$E$2002=B2)*'Service log'!$J$3:$J$2002))=0,"",SUMPRODUCT(MAX(('Service log'!$E$3:$E$2002=B2)*'Service log'!$J$3:$J$2002))))`,
};
/** Service log helpers: J, the date as a number (0 when blank or text, so Last done never breaks); L, who did the job. */
export const LOG_FORMULAS: Record<string, string> = {
  J: 'IF(ISNUMBER(A2),A2,0)',
  // Who did it, for My tasks' Last done by: the pro's name if there is one, else "Me (DIY)" or "A pro".
  L: 'IF(D2="A pro",IF(E2<>"",E2,"A pro"),D2)',
};
/** Service log rows with the drop-down, formats and unlocked cells (Dapo: at least 2,000). */
export const LOG_ROWS = 2000;
/** The last choice in the Service log's Job list. */
export const OTHER_JOB = 'Other repair or replacement';
/** Done by choices on the Service log. */
export const DONE_BY = ['Me (DIY)', 'A pro'] as const;
/** Job and Done by accept only what's on their lists (Dapo 2026-12-03, second round): a typed job never updates Last done. */
export const JOB_ERROR = "Pick a job from the list, or choose 'Other repair or replacement'.";
export const DONE_BY_ERROR = "Pick 'Me (DIY)' or 'A pro' from the list.";
/** The grey example in the first Service log row. */
export const LOG_EXAMPLE = 'Filter was dirty, replaced it, 16x25x1';

/** The buyer-facing name of the workbook (Dapo 2026-12-02), used as its title and file name. */
export const LOG_TITLE = 'Home maintenance tracker';
export const LOG_FILE = 'home-maintenance-tracker.xlsx';

/** One line at the top of every tab: what it's for and when to use it (Dapo's review of e0a31e9). */
export const TAB_LINES: Record<typeof TABS[number], string> = {
  'Start here': 'Start here. Check your home details, then see how this tracker works. This tab fills itself in.',
  'Service log': "Write down every job you do here, one row each. This is your home's record. Your next due dates update from it. Add a picture straight into the cell: in Google Sheets, Insert > Image > Image in cell; in Excel 365, Insert > Pictures > Place in Cell. One picture per cell. For more than one, put them in a folder for that job in Google Drive or OneDrive and paste the folder's link.",
  'My tasks': "Filled in for you from your plan. You don't need to type anything here except Notes. Last done, Next due and Status update by themselves when you add a row to the Service log. Please don't type over them.",
  'My home': 'Filled in for you from your answers. When you replace something, change the year installed, and add the make, model and serial if you like. The rest updates by itself.',
  Emergency: 'Use this page in an emergency. Fill in where everything is now, print it, and keep it by your main water shutoff.',
  Contractors: "You fill this in. Add the people you call once. Their names and numbers show up on your Emergency tab and in the Service log's Pro's name list.",
};

const HOW_TO = [
  'Check the details under Your home, above.',
  'Do a job. My tasks lists every job in your plan, with when it\'s due.',
  'Add a row to the Service log: the date, the job (pick it from the list) and who did it.',
  'See what\'s next on My tasks. Last done, Next due and Status update by themselves.',
];
/** Short notes under the four steps. */
const GOOD_TO_KNOW = [
  'Red is overdue, yellow is due within 30 days, green is done or up to date.',
  'To re-sort My tasks, use the filter button on the Next due heading. In Excel, first choose Review > Unprotect Sheet (no password).',
  'On My home, change the year installed when you replace something, and the status resets.',
  'Fill in the Emergency tab and print it. Keep it by your main water shutoff.',
  'Add your contractors once. They show up on the Emergency tab and in the Service log.',
];
const HOME_TYPE: Record<string, string> = { detached: 'Detached', townhouse: 'Townhouse', condo: 'Condo', mobile: 'Mobile home' };
const YEAR_BUILT: Record<string, string> = {
  before_1950: 'Before 1950', '1950_79': '1950–79', '1980_99': '1980–99', '2000_14': '2000–14', '2015_plus': '2015 or later', not_sure: 'Not sure',
};
/** First data row on every list tab (row 1: the tab line, row 2: column headings). */
export const FIRST = 3;
const LAST_LOG = FIRST + LOG_ROWS - 1;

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
  // Rows 1 (the tab line) and 2 (column headings) stay in view. Start here has no column headings, so only row 1.
  const sheets = Object.fromEntries(TABS.map((t) => [t, wb.addWorksheet(t, { views: [{ state: 'frozen', ySplit: t === 'Start here' ? 1 : 2 }] })])) as Record<typeof TABS[number], ExcelJS.Worksheet>;
  startHere(sheets['Start here'], plan);
  myTasks(sheets['My tasks'], plan, today);
  myHome(sheets['My home'], plan, today);
  emergency(sheets.Emergency, plan);
  serviceLog(sheets['Service log'], plan);
  contractors(sheets.Contractors, plan);
  for (const ws of Object.values(sheets)) await guard(ws);
  return wb;
}

/** Row 1: the tab's one-line header, merged across the visible columns. */
function tabLine(ws: ExcelJS.Worksheet, tab: typeof TABS[number], lastCol: number, height = 32) {
  ws.mergeCells(1, 1, 1, lastCol);
  const c = ws.getCell(1, 1);
  c.value = TAB_LINES[tab];
  c.font = { bold: true, size: 12, color: { argb: DARK } };
  c.alignment = { wrapText: true, vertical: 'middle' };
  ws.getRow(1).height = height;
}

/** Row 2: the column headings. */
function header(ws: ExcelJS.Worksheet, labels: string[], widths: number[]) {
  ws.getRow(2).values = labels;
  ws.getRow(2).font = { bold: true, color: { argb: DARK } };
  labels.forEach((_, i) => { ws.getCell(2, i + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WALL } }; });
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
// Order (Dapo's review of e0a31e9): Your home, then How to use your home maintenance tracker, then the credits in small grey text.
function startHere(ws: ExcelJS.Worksheet, plan: Plan) {
  tabLine(ws, 'Start here', 2, 22);
  ws.getColumn(1).width = 22; ws.getColumn(2).width = 110;
  const h = plan.home;
  let r = FIRST;
  ws.getRow(r).values = ['Your home', ''];
  ws.getRow(r).font = { bold: true };
  const rows: [string, string][] = [
    ['First name', h.first_name ?? ''], ['City', h.place_name.text], ['Home type', HOME_TYPE[h.home_type]], ['Year built', YEAR_BUILT[h.year_built]],
  ];
  const top = r;
  rows.forEach(([k, v]) => { r++; ws.getCell(r, 1).value = k; ws.getCell(r, 2).value = v; });
  ws.autoFilter = { from: { row: top, column: 1 }, to: { row: r, column: 2 } };
  r += 2;
  ws.getRow(r).values = ['How to use your home maintenance tracker', ''];
  ws.getRow(r).font = { bold: true };
  HOW_TO.forEach((line, i) => { r++; ws.getCell(r, 1).value = i + 1; ws.getCell(r, 1).alignment = { horizontal: 'left', vertical: 'top' }; ws.getCell(r, 2).value = line; ws.getCell(r, 2).alignment = { wrapText: true, vertical: 'top' }; });
  r += 2;
  ws.getRow(r).values = ['Good to know', ''];
  ws.getRow(r).font = { bold: true };
  GOOD_TO_KNOW.forEach((line) => { r++; ws.getCell(r, 2).value = line; ws.getCell(r, 2).alignment = { wrapText: true, vertical: 'top' }; });
  r += 2;
  const grey = { size: 9, color: { argb: 'FF6B6B6B' } };
  for (const c of plan.credits) {
    ws.getCell(r, 1).value = c.text.replace(/ \(https?:[^)]+\)/g, '');
    ws.getCell(r, 1).font = grey;
    ws.getCell(r, 1).alignment = { wrapText: true, vertical: 'top' };
    ws.mergeCells(r, 1, r, 2);
    r++;
    for (const l of c.links) {
      ws.getCell(r, 1).value = { formula: `HYPERLINK("${l.url}","${l.label}")`, result: l.label };
      ws.getCell(r, 1).font = { ...grey, color: { argb: 'FF1155CC' }, underline: true };
      r++;
    }
  }
}

// ---------- My tasks ----------
function myTasks(ws: ExcelJS.Worksheet, plan: Plan, today: string) {
  const heads = ['Task', 'Part of home', 'Due month', 'How often', 'Last done', 'Last done by', 'Next due', 'Status', 'Task page', 'Notes',
    'Task ID', 'Plan date 1', 'Plan date 2', 'Years', 'Count from', 'Candidate 1', 'Candidate 2', 'Season 1 start', 'Season 1 end',
    'Season 2 start', 'Season 2 end', 'Seasonal count', 'Count in season', 'Next start 1', 'Next start 2', 'Today in season',
    'Catch-up date', 'Repeat rule'];
  tabLine(ws, 'My tasks', 10, 48);
  header(ws, heads, [44, 20, 24, 34, 14, 18, 16, 14, 10, 30, ...Array(18).fill(14)]);
  const tasks = sortTasks(plan.tasks);
  const anyUrl = tasks.some((t) => t.task_url);
  const todayD = utc(today);
  tasks.forEach((t, i) => {
    const r = i + FIRST;
    const set = (c: string, v: ExcelJS.CellValue) => { ws.getCell(`${c}${r}`).value = v; };
    const [w1, w2] = t.season_windows;
    set('A', t.title); set('B', t.category_label); set('C', t.due_month_label); set('D', t.how_often);
    set('I', t.task_url ? { formula: `HYPERLINK("${t.task_url}","Open")`, result: 'Open' } : null);
    set('K', t.id); set('L', utc(t.plan_dates[0])); set('M', t.plan_dates[1] ? utc(t.plan_dates[1]) : null);
    set('R', mmdd(w1?.start)); set('S', mmdd(w1?.end)); set('T', mmdd(w2?.start)); set('U', mmdd(w2?.end));
    set('AA', t.catch_up_date ? utc(t.catch_up_date) : null);
    set('AB', t.repeat_rule);
    // Cached results for the state at build (empty Service log); Excel recalculates on open, Google on import.
    const nextDue = utc(t.catch_up_date ?? t.plan_dates[0]);
    const seasonal = t.repeat_rule.startsWith('Seasonal, ');
    const todayIn = t.season_windows.length ? inSeason(t.season_windows, Number(today.slice(5, 7) + today.slice(8, 10))) : '';
    const years = /^Climate event, every (\d+) /.exec(t.repeat_rule);
    const days = (nextDue.getTime() - todayD.getTime()) / 864e5;
    const status = seasonal && todayIn === false ? 'Off season' : days < 0 ? 'Overdue' : days <= 30 ? 'Due soon' : 'Not due yet';
    const results: Record<string, ExcelJS.CellValue> = { N: years ? Number(years[1]) : 1, G: nextDue, H: status, Z: todayIn };
    for (const [c, f] of Object.entries(TASK_FORMULAS)) set(c, { formula: atRow(f, r), result: (results[c] ?? '') as never });
    for (const c of ['E', 'G', 'L', 'M', 'O', 'P', 'Q', 'V', 'X', 'Y', 'AA']) ws.getCell(`${c}${r}`).numFmt = DATE;
    unlock(ws.getCell(`J${r}`));   // Notes is the only column a buyer edits here (Dapo, 2026-12-03)
    ['A', 'D', 'J'].forEach((c) => { ws.getCell(`${c}${r}`).alignment = { wrapText: true, vertical: 'top' }; });
  });
  const last = tasks.length + FIRST - 1;
  ws.addConditionalFormatting({
    ref: `H${FIRST}:H${last}`,
    rules: [rule(`$H${FIRST}="Overdue"`, FILLS.red, 1), rule(`$H${FIRST}="Due soon"`, FILLS.yellow, 2), rule(`OR($H${FIRST}="Done",$H${FIRST}="Up to date")`, FILLS.green, 3)],
  });
  ws.autoFilter = `A2:J${last}`;
  for (let c = col('K'); c <= col('AB'); c++) ws.getColumn(c).hidden = true;
  ws.getColumn('I').hidden = !anyUrl;
}

// ---------- My home ----------
const ESTIMATED_NOTE = 'Estimated age. Check the label to be sure.';
/** The grey hint in the neighbour's name cell on the Emergency tab. */
export const NEIGHBOUR_HINT = "Neighbour's name";
export const HOME_NOTE = 'Replaced something? Change the year installed, and the status resets.';

function myHome(ws: ExcelJS.Worksheet, plan: Plan, today: string): number {
  tabLine(ws, 'My home', 9);
  header(ws, ['System and type', 'Year installed', 'Source', 'Age (years)', 'Typical life', 'Status', 'When to plan', 'Make, model, serial', 'Notes',
    'Plan year', 'Plan source', 'Life low', 'Life high'], [32, 14, 24, 12, 16, 30, 44, 26, 50, 10, 10, 10, 10]);
  const year = Number(today.slice(0, 4));
  plan.systems.forEach((s, i) => {
    const r = i + FIRST;
    const set = (c: string, v: ExcelJS.CellValue) => { ws.getCell(`${c}${r}`).value = v; };
    const estimated = s.plan_source === 'Estimated from year built';
    set('A', s.label); set('B', s.plan_year); set('E', s.life_text ?? '');
    // A tip already says where the label is, so it replaces the general "Check the label" (Dapo 2026-12-03, second round).
    set('I', estimated && s.life_low != null ? (s.tip ? `Estimated age. ${s.tip}` : ESTIMATED_NOTE) : s.tip ?? '');
    set('J', s.plan_year); set('K', s.plan_source ?? ''); set('L', s.life_low); set('M', s.life_high);
    const age = s.plan_year == null ? '' : year - s.plan_year;
    // Age only (Dapo 2026-12-03): an estimated age never sets Watch by itself.
    const status = s.life_low == null ? 'No typical life on record. Ask a pro at your next service.' : age === ''
      ? '' : s.life_high != null && age > s.life_high ? 'Plan to replace' : age >= s.life_low ? 'Watch' : 'OK';
    const b = s.plan_year, lo = s.life_low, hi = s.life_high;
    const when = b == null || lo == null ? '' : hi == null ? `OK until ${b + lo} · Plan to replace ${(s.life_text ?? '').includes('+') ? 'after' : 'around'} ${b + lo}` : `OK until ${b + lo} · Watch ${b + lo}–${b + hi} · Replace after ${b + hi}`;
    const results: Record<string, ExcelJS.CellValue> = { C: s.plan_source ?? '', D: age, F: status, G: when };
    for (const [c, f] of Object.entries(HOME_FORMULAS)) set(c, { formula: atRow(f, r), result: results[c] as never });
    for (const c of ['B', 'H', 'I']) unlock(ws.getCell(`${c}${r}`));
    ws.getCell(`B${r}`).numFmt = '0';
    ['F', 'G', 'I'].forEach((c) => { ws.getCell(`${c}${r}`).alignment = { wrapText: true, vertical: 'top' }; });
  });
  const last = plan.systems.length + FIRST - 1;
  ws.addConditionalFormatting({
    ref: `F${FIRST}:F${last}`,
    rules: [rule(`$F${FIRST}="Plan to replace"`, FILLS.red, 1), rule(`$F${FIRST}="Watch"`, FILLS.yellow, 2), rule(`$F${FIRST}="OK"`, FILLS.green, 3)],
  });
  ws.autoFilter = `A2:I${Math.max(last, FIRST)}`;
  const note = ws.getCell(Math.max(last, FIRST) + 2, 1);
  note.value = HOME_NOTE;
  note.font = { italic: true, color: { argb: DARK } };
  for (let c = col('J'); c <= col('M'); c++) ws.getColumn(c).hidden = true;
  return plan.systems.length;
}

// ---------- Emergency ----------
function emergency(ws: ExcelJS.Worksheet, plan: Plan) {
  tabLine(ws, 'Emergency', 4);
  header(ws, ['Shutoff', 'Where it is', 'What to do in an emergency', 'Where to look'], [22, 26, 52, 44]);
  let r = 2;
  for (const s of plan.emergency.shutoffs) {
    r++;
    ws.getCell(r, 1).value = s.label; ws.getCell(r, 1).font = { bold: true };
    box(ws.getCell(r, 2));
    ws.getCell(r, 3).value = s.how; ws.getCell(r, 4).value = s.where_to_look;
    ws.getRow(r).alignment = { wrapText: true, vertical: 'top' };
  }
  ws.autoFilter = `A2:D${r}`;
  r += 2;
  ws.getRow(r).values = ['Who to call', 'Number', 'Where to find it'];
  ws.getRow(r).font = { bold: true };
  for (const c of plan.emergency.who_to_call) {
    r++;
    if (c.id === 'neighbour') {
      // One row (Dapo 2026-12-03, second round): the phone in Number, the name beside it, typed over the grey hint.
      ws.getCell(r, 1).value = c.label;
      box(ws.getCell(r, 2)); ws.getCell(r, 2).numFmt = '@';
      box(ws.getCell(r, 3)); ws.getCell(r, 3).value = NEIGHBOUR_HINT;
      ws.getCell(r, 3).font = { italic: true, color: { argb: 'FF9AA0A6' } };
      continue;
    }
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
  for (let i = FIRST; i < FIRST + 8; i++) {
    r++;
    ['A', 'B', 'C'].forEach((c, j) => {
      const trade = j === 0 ? plan.emergency.trades[i - FIRST] ?? '' : '';
      ws.getCell(r, j + 1).value = { formula: `Contractors!${c}${i}&""`, result: trade };
      ws.getCell(r, j + 1).border = { bottom: { style: 'thin' } };
    });
  }
  ws.views = [{ state: 'frozen', ySplit: 2, showGridLines: false }];
  ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, printArea: `A$1:D$${r}`, showGridLines: false };
}

// ---------- Service log ----------
// The one place buyers record work, and the tab they use most (Dapo, 2026-12-03). My tasks' Last done and Last done by read it.
function serviceLog(ws: ExcelJS.Worksheet, plan: Plan) {
  tabLine(ws, 'Service log', 9, 64);
  header(ws, ['Date', 'Job', 'What you found or did (optional)', 'Done by', "Pro's name", plan.units.currency_label, 'Receipt', 'Photo', 'Notes',
    'Date as number', 'Jobs', 'Who did it'], [14, 40, 40, 12, 22, 12, 16, 16, 26, 6, 30, 16]);
  // Hidden list for the Job drop-down (K): every task in the plan, exactly as named on My tasks and in the same order,
  // then "Other repair or replacement". A range, not a typed-in list: Excel caps typed-in lists at 255 characters.
  const jobs = [...sortTasks(plan.tasks).map((t) => t.title), OTHER_JOB];
  jobs.forEach((j, i) => { ws.getCell(i + FIRST, 11).value = j; });
  for (let r = FIRST; r <= LAST_LOG; r++) {
    for (let c = 1; c <= 9; c++) unlock(ws.getCell(r, c));
    ws.getCell(r, 1).numFmt = DATE;
    ws.getCell(r, 6).numFmt = '$#,##0.00';
    ws.getCell(r, 10).value = { formula: atRow(LOG_FORMULAS.J, r), result: 0 };
    ws.getCell(r, 12).value = { formula: atRow(LOG_FORMULAS.L, r), result: '' };
  }
  // The grey example in the first row: the buyer types over it.
  const ex = ws.getCell(FIRST, 3);
  ex.value = LOG_EXAMPLE;
  ex.font = { italic: true, color: { argb: 'FF9AA0A6' } };
  // Dates only: Google shows its date picker on a date-checked cell; Excel rejects anything that isn't a real date.
  dv(ws).add(`A${FIRST}:A${LAST_LOG}`, {
    type: 'date', operator: 'greaterThan', allowBlank: true, showErrorMessage: true, errorStyle: 'stop',
    // Google shows this text as help on the cell, Excel as the message when it rejects an entry, so it reads well as both.
    error: 'Enter a date, for example Apr 3, 2027 or 2027-04-03.', formulae: [new Date(Date.UTC(2000, 0, 1))],
  });
  dv(ws).add(`B${FIRST}:B${LAST_LOG}`, {
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'stop', error: JOB_ERROR,
    formulae: [`$K$${FIRST}:$K$${FIRST + jobs.length - 1}`],
  });
  dv(ws).add(`D${FIRST}:D${LAST_LOG}`, {
    type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'stop', error: DONE_BY_ERROR,
    formulae: [`"${DONE_BY.join(',')}"`],
  });
  // Pro's name: the names on Contractors, and the buyer can still type another.
  dv(ws).add(`E${FIRST}:E${LAST_LOG}`, {
    type: 'list', allowBlank: true, showErrorMessage: false, errorStyle: 'information',
    formulae: [`Contractors!$B$${FIRST}:$B$${FIRST + 11}`],
  });
  ws.autoFilter = `A2:I${LAST_LOG}`;
  for (const c of [10, 11, 12]) ws.getColumn(c).hidden = true;
}

// ---------- Contractors ----------
function contractors(ws: ExcelJS.Worksheet, plan: Plan) {
  tabLine(ws, 'Contractors', 6, 22);
  header(ws, ['Trade', 'Name', 'Phone', 'Email', 'Last used', 'Notes'], [24, 24, 18, 28, 14, 36]);
  for (let r = FIRST; r < FIRST + 12; r++) {
    ws.getCell(r, 1).value = plan.emergency.trades[r - FIRST] ?? null;
    for (const c of [1, 2, 3, 4, 6]) unlock(ws.getCell(r, c));   // Last used (E) fills itself in and is locked
    ws.getCell(r, 3).numFmt = '@';
    ws.getCell(r, 5).value = { formula: atRow(CONTRACTOR_FORMULAS.E, r), result: '' };
    ws.getCell(r, 5).numFmt = DATE;
  }
  ws.autoFilter = `A2:F${FIRST + 11}`;
}
