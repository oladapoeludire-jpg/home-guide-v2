// Renders the PDF document model with @react-pdf/renderer (MIT): no headless browser, runs in a Vercel Node function.
// Look (docs/writer-pdf.md §3): white US Letter pages, Anton for titles, Nunito for text, channel colours from
// Dave-the-handy-guy/src/brand.ts, orange only for overdue, nothing that relies on colour alone.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import React from 'react';
import { Document, Font, Page, Path, Rect, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import type { Block, Mark, PdfModel } from './model.ts';
import { qrMatrix } from './qr.ts';

const h = React.createElement;

export const COLOURS = {
  ink: '#111111',      // text and lines (brand COLORS.ink)
  green: '#2E9E5B',    // done, OK, checks (brand COLORS.green)
  yellow: '#FFD23F',   // small highlights: the month tab (brand COLORS.yellow)
  orange: '#E8532E',   // overdue only (brand LIGHT.danger; Dapo 2026-12-02)
  grey: '#55595F',     // secondary text
  rule: '#D5D8DC',     // hairlines and boxes
  paper: '#FFFFFF',
};

const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) => join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file);
let fontsReady = false;
function registerFonts(): void {
  if (fontsReady) return;
  Font.register({ family: 'Anton', src: fontFile('@fontsource/anton', 'anton-latin-400-normal.woff') });
  Font.register({
    family: 'Nunito', fonts: [
      { src: fontFile('@fontsource/nunito', 'nunito-latin-400-normal.woff'), fontWeight: 400 },
      { src: fontFile('@fontsource/nunito', 'nunito-latin-600-normal.woff'), fontWeight: 600 },
      { src: fontFile('@fontsource/nunito', 'nunito-latin-800-normal.woff'), fontWeight: 800 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);   // no hyphenation
  fontsReady = true;
}

const s = StyleSheet.create({
  page: { backgroundColor: COLOURS.paper, color: COLOURS.ink, fontFamily: 'Nunito', fontSize: 10.5, lineHeight: 1.4, paddingTop: 54, paddingBottom: 60, paddingHorizontal: 54 },
  coverPage: { backgroundColor: COLOURS.paper, color: COLOURS.ink, fontFamily: 'Nunito', padding: 72, justifyContent: 'center' },
  tab: { width: 48, height: 8, backgroundColor: COLOURS.yellow, marginBottom: 10 },
  title: { fontFamily: 'Anton', fontSize: 30, lineHeight: 1.1, marginBottom: 4 },
  coverTitle: { fontFamily: 'Anton', fontSize: 44, lineHeight: 1.05, marginBottom: 24 },
  subtitle: { fontSize: 11, fontWeight: 600, color: COLOURS.grey, marginBottom: 14 },
  heading: { fontSize: 13, fontWeight: 800, marginTop: 14, marginBottom: 6 },
  lead: { fontSize: 12, fontWeight: 600, marginBottom: 10 },
  text: { marginBottom: 6 },
  note: { fontSize: 9.5, color: COLOURS.grey, marginBottom: 6 },
  small: { fontSize: 9, color: COLOURS.grey, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  bullet: { width: 12, fontWeight: 800 },
  meta: { fontSize: 9, color: COLOURS.grey },
  task: { borderTopWidth: 1, borderTopColor: COLOURS.rule, paddingTop: 7, paddingBottom: 6 },
  taskOverdue: { borderTopWidth: 2, borderTopColor: COLOURS.orange, borderLeftWidth: 3, borderLeftColor: COLOURS.orange, paddingLeft: 8, paddingTop: 7, paddingBottom: 6 },
  taskTitle: { fontSize: 11.5, fontWeight: 800 },
  date: { fontSize: 9, fontWeight: 800, color: COLOURS.grey, marginBottom: 2 },
  dateOverdue: { fontSize: 9, fontWeight: 800, color: COLOURS.orange, marginBottom: 2 },
  box: { borderWidth: 1, borderColor: COLOURS.rule, borderRadius: 6, padding: 10, marginBottom: 10 },
  boxTitle: { fontSize: 10, fontWeight: 800, marginBottom: 4 },
  fill: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 6 },
  fillLine: { flexGrow: 1, borderBottomWidth: 1, borderBottomColor: COLOURS.ink, height: 16, marginLeft: 6 },
  th: { fontSize: 9, fontWeight: 800, paddingVertical: 4, paddingRight: 6, borderBottomWidth: 1.5, borderBottomColor: COLOURS.ink },
  td: { fontSize: 9.5, paddingVertical: 5, paddingRight: 6, borderBottomWidth: 0.75, borderBottomColor: COLOURS.rule },
  footerText: { position: 'absolute', bottom: 28, fontSize: 8, color: COLOURS.grey, width: 240 },
  badge: { fontSize: 8.5, fontWeight: 800, marginLeft: 6 },
  qr: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLOURS.rule },
});

/** The safety mark: a small outlined warning triangle plus the word, so it reads in black and white. */
function safetyMark() {
  return h(View, { style: { flexDirection: 'row', alignItems: 'center', marginLeft: 6 } },
    h(Svg, { width: 9, height: 9, viewBox: '0 0 10 10' },
      h(Path, { d: 'M5 0.6 L9.6 9.4 L0.4 9.4 Z', stroke: COLOURS.ink, strokeWidth: 1.2, fill: COLOURS.yellow }),
      h(Path, { d: 'M5 3.4 L5 6.4 M5 7.6 L5 8.2', stroke: COLOURS.ink, strokeWidth: 1.2 })),
    h(Text, { style: { fontSize: 8.5, fontWeight: 800, marginLeft: 2 } }, 'Safety'));
}
function overdueMark() {
  return h(Text, { style: [s.badge, { color: COLOURS.orange }] }, 'Catch-up');
}
function marks(ms: Mark[]) {
  return ms.map((m, i) => (m === 'safety' ? h(View, { key: `s${i}` }, safetyMark()) : m === 'overdue' ? h(View, { key: `o${i}` }, overdueMark()) : null));
}

function qrBlock(url: string | null, caption: string) {
  if (!url) return h(View, { style: s.qr, wrap: false }, h(Text, { style: s.note }, caption));
  const m = qrMatrix(url);
  const n = m.length, quiet = 4, size = 76;   // 76 pt is about 2.7 cm
  const cells: React.ReactElement[] = [];
  m.forEach((row, r) => row.forEach((on, c) => { if (on) cells.push(h(Rect, { key: `${r}-${c}`, x: c + quiet, y: r + quiet, width: 1, height: 1, fill: COLOURS.ink })); }));
  return h(View, { style: s.qr, wrap: false },
    h(Svg, { width: size, height: size, viewBox: `0 0 ${n + 2 * quiet} ${n + 2 * quiet}` }, h(Rect, { x: 0, y: 0, width: n + 2 * quiet, height: n + 2 * quiet, fill: COLOURS.paper }), ...cells),
    h(View, { style: { marginLeft: 12, flexShrink: 1 } }, h(Text, { style: { fontWeight: 800 } }, caption), h(Text, { style: s.small }, url)));
}

function block(b: Block, i: number): React.ReactElement | null {
  switch (b.t) {
    case 'text': return h(Text, { key: i, style: b.style === 'lead' ? s.lead : b.style === 'note' ? s.note : b.style === 'small' ? s.small : s.text }, b.text);
    case 'heading': return h(Text, { key: i, style: s.heading, minPresenceAhead: 40 }, b.text);
    case 'list': return h(View, { key: i }, ...b.items.map((it, j) => h(View, { key: j, style: s.row, wrap: false },
      h(Text, { style: s.bullet }, '•'),
      h(View, { style: { flexGrow: 1, flexShrink: 1 } },
        h(View, { style: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } }, h(Text, { style: { fontWeight: 600 } }, it.text), ...marks(it.marks)),
        it.meta ? h(Text, { style: [s.meta, it.marks.includes('overdue') ? { color: COLOURS.orange, fontWeight: 800 } : {}] }, it.meta) : null))));
    case 'task': {
      const overdue = b.marks.includes('overdue');
      return h(View, { key: i, style: overdue ? s.taskOverdue : s.task, wrap: false },
        b.date ? h(Text, { style: overdue ? s.dateOverdue : s.date }, b.date) : null,
        h(View, { style: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } }, h(Text, { style: s.taskTitle }, b.title), ...marks(b.marks.filter((m) => m === 'safety'))),
        h(Text, { style: { marginTop: 2 } }, b.why),
        ...b.steps.map((st, j) => h(View, { key: j, style: { flexDirection: 'row', marginTop: 2 } }, h(Text, { style: { width: 14, fontWeight: 800 } }, `${j + 1}.`), h(Text, { style: { flexShrink: 1 } }, st))),
        h(Text, { style: [s.meta, { marginTop: 3 }] }, b.meta));
    }
    case 'table': return h(View, { key: i, style: { marginBottom: 8 }, wrap: b.rows.length > 12 },
      h(View, { style: { flexDirection: 'row' }, fixed: false }, ...b.head.map((c, j) => h(Text, { key: j, style: [s.th, { width: `${b.widths[j]}%` }] }, c))),
      ...b.rows.map((r, j) => h(View, { key: j, style: { flexDirection: 'row' }, wrap: false }, ...r.map((c, k) => h(Text, { key: k, style: [s.td, { width: `${b.widths[k]}%` }, k === 0 ? { fontWeight: 600 } : {}] }, c)))));
    case 'fill': return h(View, { key: i, style: s.fill }, h(Text, { style: { fontWeight: 800 } }, `${b.label}:`), h(View, { style: s.fillLine }));
    case 'box': return h(View, { key: i, style: s.box, wrap: false }, h(Text, { style: s.boxTitle }, b.title), ...b.items.map((x, j) => h(Text, { key: j }, `• ${x}`)));
    case 'qr': return h(View, { key: i }, qrBlock(b.url, b.caption));
  }
}

export function pdfDocument(model: PdfModel) {
  registerFonts();
  return h(Document, { title: model.title, author: 'Dave Says Fix It', creator: 'home-guide-v2', producer: 'home-guide-v2' },
    ...model.pages.map((p, pi) => p.kind === 'cover'
      ? h(Page, { key: pi, size: 'LETTER', style: s.coverPage },
        h(View, { style: s.tab }), h(Text, { style: s.coverTitle }, p.title), ...p.blocks.map(block))
      : h(Page, { key: pi, size: 'LETTER', style: s.page, wrap: true },
        h(Text, { style: [s.footerText, { left: 54 }], fixed: true }, model.footer),
        // The page title on the right. (No page numbers yet: react-pdf's page-number callback draws nothing once our fonts
        // are registered; to look at again before launch.)
        h(Text, { style: [s.footerText, { left: 318, textAlign: 'right' }], fixed: true }, p.title),
        h(View, { style: s.tab }),
        h(Text, { style: s.title }, p.title),
        p.subtitle ? h(Text, { style: s.subtitle }, p.subtitle) : h(View, { style: { height: 8 } }),
        ...p.blocks.map(block))));
}

/** The finished PDF as bytes. */
export async function renderPdf(model: PdfModel): Promise<Buffer> {
  return renderToBuffer(pdfDocument(model) as any);
}
