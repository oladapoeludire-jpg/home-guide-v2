// Google Sheets fix-up after converting the .xlsx (docs/writer-calendar-sheet.md §2, option A).
// Conversion keeps formulas, number formats, conditional formats, drop-downs, filters, frozen rows and hidden columns,
// but drops Excel's sheet protection. This rebuilds the soft guard the spec asks for: every tab is a warning-only
// protected range, with the cells the buyer edits left out (the same cells the .xlsx unlocks).
import type ExcelJS from 'exceljs';

export interface SheetGuard { title: string; unprotected: { row0: number; row1: number; col0: number; col1: number }[] }

/** For each tab, the unlocked cells as rectangles (0-based, end-exclusive, as the Sheets API wants them). */
export function guardsFromWorkbook(wb: ExcelJS.Workbook): SheetGuard[] {
  return wb.worksheets.map((ws) => {
    const open = new Map<number, number[]>(); // column -> rows that are unlocked
    ws.eachRow({ includeEmpty: true }, (row, r) => row.eachCell({ includeEmpty: true }, (cell, c) => {
      if (cell.protection?.locked === false) open.set(c, [...(open.get(c) ?? []), r]);
    }));
    const runs: SheetGuard['unprotected'] = [];
    for (const [c, rows] of [...open.entries()].sort((a, b) => a[0] - b[0])) {
      rows.sort((a, b) => a - b);
      let start = rows[0], prev = rows[0];
      for (const r of [...rows.slice(1), Infinity]) {
        if (r === prev + 1) { prev = r; continue; }
        runs.push({ row0: start - 1, row1: prev, col0: c - 1, col1: c });
        start = prev = r;
      }
    }
    // Merge side-by-side columns with the same rows into one rectangle.
    const merged: SheetGuard['unprotected'] = [];
    for (const u of runs) {
      const left = merged.find((m) => m.col1 === u.col0 && m.row0 === u.row0 && m.row1 === u.row1);
      if (left) left.col1 = u.col1; else merged.push({ ...u });
    }
    return { title: ws.name, unprotected: merged };
  });
}

/** Sheets API batchUpdate requests, given the converted file's sheet ids by tab title. */
export function guardRequests(guards: SheetGuard[], sheetIds: Record<string, number>): object[] {
  return guards.map((g) => ({
    addProtectedRange: {
      protectedRange: {
        range: { sheetId: sheetIds[g.title] },
        description: 'Worked out for you. You can still change it, after a warning.',
        warningOnly: true,
        unprotectedRanges: g.unprotected.map((u) => ({
          sheetId: sheetIds[g.title], startRowIndex: u.row0, endRowIndex: u.row1, startColumnIndex: u.col0, endColumnIndex: u.col1,
        })),
      },
    },
  }));
}
