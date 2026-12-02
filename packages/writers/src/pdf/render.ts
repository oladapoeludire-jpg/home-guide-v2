// Renders the PDF document model with @react-pdf/renderer (MIT): no headless browser, runs in a Vercel Node function.
// Look: the approved mock docs/mocks/Sample-pdf-2.html (Dapo 2026-12-02: the mocks win over the brand file). Top bar with
// "DAVE SAYS FIX IT" and the home line, uppercase Anton titles, task cards with a thick ink border and a yellow left
// edge (orange when past its usual date), a badge, a cream note box, and a footer with the page number.
// Mock sizes are CSS pixels; PDF points are 0.75 of a pixel.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import React from 'react';
import { Document, Font, Page, Rect, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import type { Block, PdfModel } from './model.ts';
import { qrMatrix } from './qr.ts';

const h = React.createElement;
const px = (n: number) => n * 0.75;

/** From the mock's :root. */
export const COLOURS = {
  ink: '#2A2019',
  yellow: '#FFD23F',
  cream: '#FBF6EC',
  green: '#2E9E5B',
  line: '#D9CDB8',
  alert: '#E8532E',   // past its usual date only
  paper: '#FFFFFF',
};

const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) => join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file);
let fontsReady = false;
function registerFonts(): void {
  if (fontsReady) return;
  Font.register({ family: 'Anton', src: fontFile('@fontsource/anton', 'anton-latin-400-normal.woff') });
  Font.register({
    family: 'Nunito', fonts: [600, 800, 900].map((w) => ({ src: fontFile('@fontsource/nunito', `nunito-latin-${w}-normal.woff`), fontWeight: w })),
  });
  Font.registerHyphenationCallback((word) => [word]);   // no hyphenation
  fontsReady = true;
}

const PAD_X = px(0.6 * 96), PAD_Y = px(0.55 * 96);
const s = StyleSheet.create({
  page: { backgroundColor: COLOURS.paper, color: COLOURS.ink, fontFamily: 'Nunito', fontWeight: 600, fontSize: px(13.5), paddingTop: PAD_Y, paddingBottom: px(0.45 * 96) + 30, paddingHorizontal: PAD_X },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: px(4), borderBottomColor: COLOURS.ink, paddingBottom: px(10) },
  brand: { fontFamily: 'Anton', fontSize: px(15) },
  who: { fontSize: px(12), textAlign: 'right', maxWidth: 300 },
  h1: { fontFamily: 'Anton', fontSize: px(44), lineHeight: 1.15, textTransform: 'uppercase', marginTop: px(16), marginBottom: px(8) },
  coverH1: { fontFamily: 'Anton', fontSize: px(64), lineHeight: 1.1, textTransform: 'uppercase', marginTop: px(60), marginBottom: px(20) },
  sub: { fontSize: px(13), fontWeight: 800, marginBottom: px(10) },
  intro: { fontSize: px(15), marginBottom: px(14) },
  text: { marginBottom: px(8) },
  small: { fontSize: px(11), marginBottom: px(6) },
  heading: { fontSize: px(17), fontWeight: 900, marginTop: px(14), marginBottom: px(8) },
  note: { backgroundColor: COLOURS.cream, borderWidth: px(2), borderColor: COLOURS.ink, borderRadius: px(8), paddingVertical: px(10), paddingHorizontal: px(14), fontSize: px(13), marginBottom: px(12) },
  task: { borderWidth: px(3), borderColor: COLOURS.ink, borderLeftWidth: px(12), borderLeftColor: COLOURS.yellow, borderRadius: px(10), paddingVertical: px(9), paddingHorizontal: px(16), marginBottom: px(9) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontWeight: 900, fontSize: px(17), flexShrink: 1, paddingRight: px(12) },
  badge: { fontSize: px(11), fontWeight: 900, borderWidth: px(2), borderColor: COLOURS.ink, borderRadius: px(6), paddingVertical: px(2), paddingHorizontal: px(8) },
  why: { fontSize: px(13.5), marginTop: px(3), marginBottom: px(6) },
  meta: { flexDirection: 'row', flexWrap: 'wrap', fontSize: px(12) },
  metaItem: { borderTopWidth: px(2), borderTopColor: COLOURS.line, paddingTop: px(4), marginRight: px(16), marginBottom: px(2) },
  safety: { fontSize: px(12.5), marginTop: px(6), paddingLeft: px(10), borderLeftWidth: px(4), borderLeftColor: COLOURS.ink },
  step: { flexDirection: 'row', fontSize: px(13), marginBottom: px(3) },
  list: { flexDirection: 'row', marginBottom: px(6) },
  fill: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: px(8) },
  fillLine: { flexGrow: 1, borderBottomWidth: px(2), borderBottomColor: COLOURS.ink, height: 16, marginLeft: 6 },
  th: { fontSize: px(12), fontWeight: 900, paddingVertical: 4, paddingRight: 6, borderBottomWidth: px(3), borderBottomColor: COLOURS.ink },
  td: { fontSize: px(12.5), paddingVertical: 5, paddingRight: 6, borderBottomWidth: px(2), borderBottomColor: COLOURS.line },
  box: { borderWidth: px(2), borderColor: COLOURS.ink, borderRadius: px(8), paddingVertical: px(10), paddingHorizontal: px(14), marginBottom: px(14) },
  foot: { position: 'absolute', bottom: px(0.45 * 96), left: PAD_X, right: PAD_X, flexDirection: 'row', justifyContent: 'space-between', fontSize: px(11), borderTopWidth: px(2), borderTopColor: COLOURS.line, paddingTop: px(8) },
  qr: { flexDirection: 'row', alignItems: 'center', marginTop: px(8), paddingTop: px(10), borderTopWidth: px(2), borderTopColor: COLOURS.line },
});

function topBar(header: string) {
  return h(View, { style: s.top, fixed: true },
    h(Text, { style: s.brand }, 'DAVE SAYS ', h(Text, { style: { color: COLOURS.green } }, 'FIX IT')),
    h(Text, { style: s.who }, header));
}

function metaItem(label: string, value: string, key: number) {
  return h(Text, { key, style: s.metaItem }, h(Text, { style: { fontWeight: 900 } }, `${label}: `), value);
}

function qrBlock(url: string | null, caption: string) {
  if (!url) return h(View, { style: s.qr, wrap: false }, h(Text, {}, caption));
  const m = qrMatrix(url);
  const n = m.length, quiet = 4, size = 76;   // 76 pt is about 2.7 cm
  const cells: React.ReactElement[] = [];
  m.forEach((row, r) => row.forEach((on, c) => { if (on) cells.push(h(Rect, { key: `${r}-${c}`, x: c + quiet, y: r + quiet, width: 1, height: 1, fill: COLOURS.ink })); }));
  return h(View, { style: s.qr, wrap: false },
    h(Svg, { width: size, height: size, viewBox: `0 0 ${n + 2 * quiet} ${n + 2 * quiet}` }, h(Rect, { x: 0, y: 0, width: n + 2 * quiet, height: n + 2 * quiet, fill: COLOURS.paper }), ...cells),
    h(View, { style: { marginLeft: 12, flexShrink: 1 } }, h(Text, { style: { fontWeight: 900 } }, caption), h(Text, { style: s.small }, url)));
}

function block(b: Block, i: number): React.ReactElement | null {
  switch (b.t) {
    case 'text': return h(Text, { key: i, style: b.style === 'lead' ? s.intro : b.style === 'small' || b.style === 'note' ? s.small : s.text }, b.text);
    case 'heading': return h(Text, { key: i, style: s.heading, minPresenceAhead: 60 }, b.text);
    case 'note': return h(Text, { key: i, style: s.note, wrap: false }, h(Text, { style: { fontWeight: 900 } }, `${b.lead} `), b.text);
    case 'list': return h(View, { key: i }, ...b.items.map((it, j) => h(View, { key: j, style: s.list, wrap: false },
      h(Text, { style: { width: 12, fontWeight: 900 } }, '•'),
      h(View, { style: { flexGrow: 1, flexShrink: 1 } },
        h(Text, {}, it.text, it.marks.includes('safety') ? h(Text, { style: { fontWeight: 900 } }, '  Safety') : null),
        it.meta ? h(Text, { style: s.small }, it.meta) : null))));
    case 'task': {
      const overdue = b.marks.includes('overdue'), safety = b.marks.includes('safety');
      const meta: React.ReactElement[] = [];
      if (b.doBy) meta.push(metaItem('Do by', b.doBy, 0));
      meta.push(metaItem('Time', b.time, 1), metaItem('Who', b.who, 2));
      if (b.cost) meta.push(metaItem('Cost', b.cost, 3));
      if (b.watch) meta.push(metaItem('Watch', b.watch, 4));
      return h(View, { key: i, style: [s.task, overdue ? { borderLeftColor: COLOURS.alert } : {}], wrap: false },
        h(View, { style: s.row },
          h(Text, { style: s.name }, b.title),
          b.badge ? h(Text, { style: [s.badge, overdue ? { backgroundColor: COLOURS.alert } : {}] }, b.badge) : null),
        h(Text, { style: s.why }, b.why),
        ...b.steps.map((st, j) => h(View, { key: `st${j}`, style: s.step }, h(Text, { style: { width: 14, fontWeight: 900 } }, `${j + 1}.`), h(Text, { style: { flexShrink: 1 } }, st))),
        h(View, { style: s.meta }, ...meta),
        safety ? h(Text, { style: s.safety }, h(Text, { style: { fontWeight: 900 } }, 'Safety: '), 'a safety job. Do it first.') : null);
    }
    case 'table': return h(View, { key: i, style: { marginBottom: 10 }, wrap: b.rows.length > 12 },
      h(View, { style: { flexDirection: 'row' } }, ...b.head.map((c, j) => h(Text, { key: j, style: [s.th, { width: `${b.widths[j]}%` }] }, c))),
      ...b.rows.map((r, j) => h(View, { key: j, style: { flexDirection: 'row' }, wrap: false }, ...r.map((c, k) => h(Text, { key: k, style: [s.td, { width: `${b.widths[k]}%` }, k === 0 ? { fontWeight: 900 } : {}] }, c)))));
    case 'fill': return h(View, { key: i, style: s.fill }, h(Text, { style: { fontWeight: 900 } }, `${b.label}:`), h(View, { style: s.fillLine }));
    case 'box': return h(View, { key: i, style: s.box, wrap: false }, h(Text, { style: { fontWeight: 900, marginBottom: 4 } }, b.title), ...b.items.map((x, j) => h(Text, { key: j }, `• ${x}`)));
    case 'qr': return h(View, { key: i }, qrBlock(b.url, b.caption));
  }
  return null;
}

export function pdfDocument(model: PdfModel) {
  registerFonts();
  return h(Document, { title: model.title, author: 'Dave Says Fix It', creator: 'home-guide-v2', producer: 'home-guide-v2' },
    ...model.pages.map((p, pi) => h(Page, { key: pi, size: 'LETTER', style: s.page, wrap: true },
      topBar(model.header),
      h(Text, { style: p.kind === 'cover' ? s.coverH1 : s.h1 }, p.title),
      p.subtitle ? h(Text, { style: s.sub }, p.subtitle) : null,
      ...p.blocks.map(block),
      // Footer with the page number (a fixed View; the page-number Text takes no style of its own).
      h(View, { style: s.foot, fixed: true },
        h(Text, {}, p.footer),
        h(Text, { render: ({ pageNumber }: { pageNumber: number }) => `Page ${pageNumber}` })))));
}

/** The finished PDF as bytes. */
export async function renderPdf(model: PdfModel): Promise<Buffer> {
  return renderToBuffer(pdfDocument(model) as any);
}
