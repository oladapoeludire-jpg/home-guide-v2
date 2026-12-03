// Renders the PDF document model with @react-pdf/renderer (MIT): no headless browser, runs in a Vercel Node function.
// Look: the approved mock docs/mocks/Sample-pdf-2.html (Dapo 2026-12-02: the mocks win over the brand file). Top bar with
// "DAVE SAYS FIX IT" and the home line, uppercase Anton titles, task cards with a thick ink border and a yellow left
// edge (orange when past its usual date), a badge, a cream note box, and a footer with the page number.
// Mock sizes are CSS pixels; PDF points are 0.75 of a pixel.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import React from 'react';
import { Document, Font, Page, Rect, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import type { Block, PdfModel, SystemRow, TimelineRow } from './model.ts';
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
  wall: '#F1E6D3',    // sales page mock background: alternating rows
};

/** Every text-on-background pair the renderer draws, for the greyscale test: [text, background, min ratio]. */
export const TEXT_PAIRS: [string, string, number][] = [
  [COLOURS.ink, COLOURS.paper, 4.5], [COLOURS.ink, COLOURS.cream, 4.5], [COLOURS.ink, COLOURS.wall, 4.5],
  [COLOURS.ink, COLOURS.yellow, 4.5], [COLOURS.cream, COLOURS.ink, 4.5], [COLOURS.yellow, COLOURS.ink, 4.5],
  [COLOURS.ink, COLOURS.alert, 3],   // bold badge text only (WCAG large/bold level)
  [COLOURS.green, COLOURS.paper, 3], // the bold "FIX IT" brand word only
];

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
  // Ligatures off (Dapo 2026-12-03): with "fi" and "fl" drawn as one glyph, some viewers copy "first" as "frst".
  // Every Text inherits this from the page.
  page: { fontFeatureSettings: { liga: false, clig: false, dlig: false }, backgroundColor: COLOURS.paper, color: COLOURS.ink, fontFamily: 'Nunito', fontWeight: 600, fontSize: px(13.5), paddingTop: PAD_Y, paddingBottom: px(0.45 * 96) + 30, paddingHorizontal: PAD_X },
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
  // cover (sales page mock: yellow panel with a thick ink border and offset shadow, ink band, numbered discs)
  coverBrand: { fontFamily: 'Anton', fontSize: px(24), marginBottom: px(18) },
  hero: { backgroundColor: COLOURS.yellow, borderWidth: px(4), borderColor: COLOURS.ink, borderRadius: px(12), paddingVertical: px(26), paddingHorizontal: px(28) },
  heroShadow: { position: 'absolute', top: px(7), left: px(7), right: -px(7), bottom: -px(7), backgroundColor: COLOURS.ink, borderRadius: px(12) },
  heroTitle: { fontFamily: 'Anton', fontSize: px(66), lineHeight: 1.05, textTransform: 'uppercase', marginBottom: px(14) },
  heroName: { fontSize: px(30), fontWeight: 900, marginBottom: px(4) },
  heroLine: { fontSize: px(19), fontWeight: 800 },
  band: { backgroundColor: COLOURS.ink, color: COLOURS.cream, borderRadius: px(12), paddingVertical: px(14), paddingHorizontal: px(20), fontSize: px(19), fontWeight: 900, textAlign: 'center', marginTop: px(22) },
  disc: { width: px(34), height: px(34), borderRadius: px(17), backgroundColor: COLOURS.yellow, borderWidth: px(3), borderColor: COLOURS.ink, alignItems: 'center', justifyContent: 'center', marginRight: px(12) },
  discNum: { fontFamily: 'Anton', fontSize: px(17) },
  howRow: { flexDirection: 'row', alignItems: 'center', marginBottom: px(9) },
  // What's coming
  sysRow: { height: 74, paddingVertical: px(8), paddingHorizontal: px(10), borderBottomWidth: px(2), borderBottomColor: COLOURS.line },
  sysHead: { flexDirection: 'row', paddingHorizontal: px(10), paddingBottom: px(6), borderBottomWidth: px(3), borderBottomColor: COLOURS.ink, fontSize: px(13), fontWeight: 900 },
  pill: { fontSize: px(12), fontWeight: 900, borderWidth: px(2), borderColor: COLOURS.ink, borderRadius: px(6), paddingVertical: px(1), paddingHorizontal: px(7), alignSelf: 'flex-start' },
  // Your climate
  tlRow: { flexDirection: 'row', alignItems: 'center', marginBottom: px(10) },
  tlLabel: { width: '30%', paddingRight: px(8) },
  track: { width: '70%', height: 16, position: 'relative', borderWidth: px(2), borderColor: COLOURS.ink, borderRadius: px(4), backgroundColor: COLOURS.paper },
  tile: { width: '31.5%', marginRight: '2.75%', marginBottom: px(10), backgroundColor: COLOURS.cream, borderWidth: px(3), borderColor: COLOURS.ink, borderRadius: px(12), paddingVertical: px(12), paddingHorizontal: px(6), alignItems: 'center' },
});

/**
 * Tighter spacing on Start here, so five standard jobs fit on one page (Dapo 2026-12-03). Text sizes don't change.
 * A job can still spill when its text is unusually long.
 */
const tight = StyleSheet.create({
  h1: { marginTop: px(10), marginBottom: px(4) },
  intro: { marginBottom: px(8) },
  note: { paddingVertical: px(7), marginBottom: px(8) },
  task: { paddingVertical: px(6), marginBottom: px(6) },
  why: { marginTop: px(1), marginBottom: px(3) },
  metaItem: { paddingTop: px(2) },
  safety: { marginTop: px(3) },
});

/** Larger body text for the pages that aren't Start here or the month pages (Dapo 2026-12-02). */
const big = StyleSheet.create({
  page: { fontSize: px(15) },
  text: { fontSize: px(15), marginBottom: px(9) },
  intro: { fontSize: px(17), marginBottom: px(16) },
  small: { fontSize: px(13) },
  heading: { fontSize: px(21), marginTop: px(16), marginBottom: px(10) },
  why: { fontSize: px(15) },
  step: { fontSize: px(14.5) },
  meta: { fontSize: px(13.5) },
  td: { fontSize: px(14) },
});

function topBar(header: string) {
  return h(View, { style: s.top, fixed: true },
    h(Text, { style: s.brand }, 'DAVE SAYS ', h(Text, { style: { color: COLOURS.green } }, 'FIX IT')),
    h(Text, { style: s.who }, header));
}

function metaItem(label: string, value: string, key: number, compact = false) {
  return h(Text, { key, style: [s.metaItem, compact ? tight.metaItem : {}] }, h(Text, { style: { fontWeight: 900 } }, `${label}: `), value);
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

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** "MM-DD" as a share of the year (0 to 1). */
const yearPos = (mmdd: string) => (DAYS.slice(0, Number(mmdd.slice(0, 2)) - 1).reduce((a, b) => a + b, 0) + Number(mmdd.slice(3, 5)) - 1) / 365;
const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
const BAR: Record<string, string> = { 'Heating season': COLOURS.alert, 'Cooling season': COLOURS.yellow, 'Frost-free season': COLOURS.green };

function timeline(rows: TimelineRow[], key: number) {
  const head = h(View, { style: s.tlRow },
    h(View, { style: s.tlLabel }),
    h(View, { style: { width: '70%', flexDirection: 'row' } }, ...MON3.map((m, j) => h(Text, { key: j, style: { width: `${(DAYS[j] / 365) * 100}%`, fontSize: px(11), fontWeight: 900, textAlign: 'center' } }, m.slice(0, 1)))));
  const grid = MON3.slice(1).map((_, j) => h(View, { key: `g${j}`, style: { position: 'absolute', top: 0, bottom: 0, left: pct(yearPos(`${String(j + 2).padStart(2, '0')}-01`)), borderLeftWidth: 0.6, borderLeftColor: COLOURS.line } }));
  const seg = (a: number, b: number, fill: string, k: string) => h(View, { key: k, style: { position: 'absolute', top: 1.5, bottom: 1.5, left: pct(a), width: pct(Math.max(b - a, 0.006)), backgroundColor: fill, borderWidth: 1, borderColor: COLOURS.ink, borderRadius: 2 } });
  return h(View, { key, style: { marginBottom: px(8) }, wrap: false }, head, ...rows.map((r, j) => {
    const a = yearPos(r.start);
    let marks: React.ReactElement[];
    if (r.end) {
      const b = yearPos(r.end), fill = BAR[r.label] ?? COLOURS.cream;
      marks = b >= a ? [seg(a, b, fill, 's')] : [seg(a, 1, fill, 's1'), seg(0, b, fill, 's2')];
    } else {
      marks = [h(View, { key: 'd', style: { position: 'absolute', top: 1.5, left: pct(a), width: 10, height: 10, marginLeft: -5, borderRadius: 5, backgroundColor: COLOURS.ink } })];
    }
    return h(View, { key: j, style: s.tlRow },
      h(View, { style: s.tlLabel }, h(Text, { style: { fontWeight: 900, fontSize: px(14) } }, r.label), h(Text, { style: { fontSize: px(12.5) } }, r.text)),
      h(View, { style: s.track }, ...grid, ...marks));
  }));
}

function systemsTable(rows: SystemRow[], key: number) {
  const W = ['34%', '20%', '18%', '28%'];
  const pillBg: Record<string, string> = { OK: COLOURS.paper, WATCH: COLOURS.yellow, 'PLAN TO REPLACE': COLOURS.alert, CHECK: COLOURS.cream };
  return h(View, { key, style: { marginBottom: px(12) } },
    h(View, { style: s.sysHead }, ...['System', 'Installed', 'Typical life', 'Status'].map((x, j) => h(Text, { key: j, style: { width: W[j] } }, x))),
    ...rows.map((r, j) => h(View, { key: j, style: { ...s.sysRow, backgroundColor: j % 2 ? COLOURS.cream : COLOURS.wall }, wrap: false },
      h(View, { style: { flexDirection: 'row' } },
        h(Text, { style: { width: W[0], fontWeight: 900, fontSize: px(14.5), paddingRight: 6 } }, r.name),
        h(Text, { style: { width: W[1], fontSize: px(14) } }, r.estimated ? `${r.installed} (est.)` : r.installed),
        h(Text, { style: { width: W[2], fontSize: px(14) } }, r.life),
        h(View, { style: { width: W[3] } }, h(Text, { style: [s.pill, { backgroundColor: pillBg[r.status] ?? COLOURS.paper }] }, r.status))),
      h(Text, { style: { fontSize: px(13), marginTop: px(5) } },
        r.action ? h(Text, { style: { fontWeight: 900 } }, `${r.action} `) : null,
        r.estimated ? 'Estimated age. Check the label to be sure. ' : '',
        r.cost === '—' ? null : h(Text, {}, `Replacement: ${r.cost}`)))));
}

function block(b: Block, i: number, bg = false, compact = false): React.ReactElement | null {
  const B = bg ? big : ({} as Partial<typeof big>);
  const T = compact ? tight : ({} as Partial<typeof tight>);
  switch (b.t) {
    case 'text': return h(Text, { key: i, style: b.style === 'lead' ? [s.intro, B.intro ?? {}, T.intro ?? {}] : b.style === 'small' || b.style === 'note' ? [s.small, B.small ?? {}] : [s.text, B.text ?? {}] }, b.text);
    case 'heading': return h(Text, { key: i, style: [s.heading, B.heading ?? {}], minPresenceAhead: 60 }, b.text);
    case 'note': return h(Text, { key: i, style: [s.note, T.note ?? {}], wrap: false }, h(Text, { style: { fontWeight: 900 } }, `${b.lead} `), b.text);
    case 'list': return h(View, { key: i }, ...b.items.map((it, j) => h(View, { key: j, style: s.list, wrap: false },
      h(Text, { style: { width: 12, fontWeight: 900 } }, '•'),
      h(View, { style: { flexGrow: 1, flexShrink: 1 } },
        h(Text, {}, it.text, it.marks.includes('safety') ? h(Text, { style: { fontWeight: 900 } }, '  Safety') : null),
        it.meta ? h(Text, { style: s.small }, it.meta) : null))));
    case 'task': {
      const overdue = b.marks.includes('overdue'), safety = b.marks.includes('safety');
      const meta: React.ReactElement[] = [];
      if (b.doBy) meta.push(metaItem('Do by', b.doBy, 0, compact));
      meta.push(metaItem('Time', b.time, 1, compact), metaItem('Who', b.who, 2, compact));
      if (b.cost) meta.push(metaItem('Cost', b.cost, 3, compact));
      if (b.watch) meta.push(metaItem('Watch', b.watch, 4, compact));
      return h(View, { key: i, style: [s.task, T.task ?? {}, overdue ? { borderLeftColor: COLOURS.alert } : {}], wrap: false },
        h(View, { style: s.row },
          h(Text, { style: s.name }, b.title),
          b.badge ? h(Text, { style: [s.badge, overdue ? { backgroundColor: COLOURS.alert } : {}] }, b.badge) : null),
        h(Text, { style: [s.why, B.why ?? {}, T.why ?? {}] }, b.why),
        ...b.steps.map((st, j) => h(View, { key: `st${j}`, style: [s.step, B.step ?? {}] }, h(Text, { style: { width: bg ? 16 : 14, fontWeight: 900 } }, `${j + 1}.`), h(Text, { style: bg ? { flex: 1 } : { flexShrink: 1 } }, st))),
        b.blank ? h(View, { style: [s.fill, { marginTop: px(4) }] }, h(Text, { style: { fontWeight: 900 } }, `${b.blank}:`), h(View, { style: s.fillLine })) : null,
        h(View, { style: [s.meta, B.meta ?? {}] }, ...meta),
        safety ? h(Text, { style: [s.safety, T.safety ?? {}] }, h(Text, { style: { fontWeight: 900 } }, 'Safety: '), 'a safety job. Do it first.') : null);
    }
    case 'stepGrid': {
      const cards = b.items.map((x, j) => h(View, { key: j, style: [s.task, { width: '49%', paddingHorizontal: px(12), paddingVertical: px(8), marginBottom: px(8) }], wrap: false },
        h(Text, { style: [s.name, { fontSize: px(16), marginBottom: px(3), paddingRight: 0 }] }, x.title),
        ...x.steps.map((st, k) => h(View, { key: k, style: [s.step, { fontSize: px(b.items.length >= 6 ? 13 : 13.5), marginBottom: px(1.5) }] }, h(Text, { style: { width: 15, fontWeight: 900 } }, `${k + 1}.`), h(Text, { style: { flex: 1 } }, st)))));
      const fills = b.fills ? h(View, { key: 'fills', style: [s.note, { width: b.items.length % 2 ? '49%' : '100%', marginBottom: px(8), paddingVertical: px(8) }], wrap: false },
        h(Text, { style: { fontWeight: 900, fontSize: px(16), marginBottom: px(6) } }, b.fills.title),
        // In the grid's last slot (odd number of cards) the lines stack; full width, they sit in two columns.
        h(View, { style: { flexDirection: 'row', flexWrap: 'wrap' } }, ...b.fills.items.map((x, k) => h(View, { key: k, style: [s.fill, { marginBottom: px(7) },
          b.items.length % 2 ? { width: '100%' } : { width: '48%', marginRight: k % 2 ? 0 : '4%' }] }, h(Text, { style: { fontWeight: 900, fontSize: px(13) } }, `${x}:`), h(View, { style: s.fillLine }))))) : null;
      return h(View, { key: i, style: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' } }, ...cards, fills);
    }
    case 'cover': return h(View, { key: i },
      h(Text, { style: s.coverBrand }, 'DAVE SAYS ', h(Text, { style: { color: COLOURS.green } }, 'FIX IT')),
      h(View, { style: { position: 'relative', marginRight: px(7) } },
        h(View, { style: s.heroShadow }),
        h(View, { style: s.hero },
          h(Text, { style: s.heroTitle }, "Your home's plan."),
          h(Text, { style: s.heroName }, b.name),
          h(Text, { style: s.heroLine }, b.place),
          h(Text, { style: s.heroLine }, b.home))),
      h(Text, { style: s.band }, b.tagline),
      h(Text, { style: [s.small, { marginTop: px(8) }] }, b.made));
    case 'howto': return h(View, { key: i, style: { marginBottom: px(6) } }, ...b.items.map((x, j) => h(View, { key: j, style: s.howRow, wrap: false },
      h(View, { style: s.disc }, h(Text, { style: s.discNum }, String(j + 1))), h(Text, { style: { flexShrink: 1, fontSize: px(15.5), fontWeight: 800 } }, x))));
    case 'systems': return systemsTable(b.rows, i);
    case 'timeline': return timeline(b.rows, i);
    case 'tiles': return h(View, { key: i, style: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: px(4) } }, ...b.items.map((x, j) => h(View, { key: j, style: [s.tile, (j + 1) % 3 === 0 ? { marginRight: 0 } : {}, x.confirmed ? {} : { borderStyle: 'dashed', backgroundColor: COLOURS.paper }], wrap: false },
      h(Text, { style: { fontWeight: 900, fontSize: px(15), textAlign: 'center' } }, x.label),
      x.confirmed ? null : h(Text, { style: { fontSize: px(12), marginTop: 2 } }, 'Not confirmed'))));
    case 'fills': return h(View, { key: i, style: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: px(4) }, wrap: false }, ...b.items.map((x, j) => h(View, { key: j, style: [s.fill, b.dense ? { width: '32%', marginRight: j % 3 === 2 ? 0 : '2%', marginBottom: px(4) } : { width: '48%', marginRight: j % 2 ? 0 : '4%', marginBottom: px(9) }] },
      h(Text, { style: { fontWeight: 900, fontSize: px(b.dense ? 12.5 : 13.5) } }, `${x.label}:`), x.value ? h(Text, { style: { marginLeft: 6, fontWeight: 900, fontSize: px(15) } }, x.value) : h(View, { style: [s.fillLine, b.dense ? { minWidth: 30 } : {}] }))));
    case 'table': return h(View, { key: i, style: { marginBottom: 10 }, wrap: b.rows.length > 12 },
      h(View, { style: { flexDirection: 'row' } }, ...b.head.map((c, j) => h(Text, { key: j, style: [s.th, { width: `${b.widths[j]}%` }] }, c))),
      ...b.rows.map((r, j) => h(View, { key: j, style: { flexDirection: 'row' }, wrap: false }, ...r.map((c, k) => h(Text, { key: k, style: [s.td, B.td ?? {}, { width: `${b.widths[k]}%`, minHeight: bg ? 24 : 0 }, k === 0 ? { fontWeight: 900 } : {}] }, c)))));
    case 'fill': return h(View, { key: i, style: s.fill }, h(Text, { style: { fontWeight: 900 } }, `${b.label}:`), h(View, { style: s.fillLine }));
    case 'box': return h(View, { key: i, style: s.box, wrap: false }, h(Text, { style: { fontWeight: 900, marginBottom: 4 } }, b.title), ...b.items.map((x, j) => h(Text, { key: j }, `• ${x}`)));
    case 'qr': return h(View, { key: i }, qrBlock(b.url, b.caption));
  }
  return null;
}

/**
 * A page's blocks. On month pages the QR block never sits alone (Dapo 2026-12-03): it travels with the block before it
 * (the month's last job card, or the "no dated jobs" note), so both move to the next page together.
 */
function pageBlocks(p: PdfModel['pages'][number]): (React.ReactElement | null)[] {
  const out = p.blocks.map((b, i) => block(b, i, !!p.big, p.kind === 'start'));
  const q = p.blocks.findIndex((b) => b.t === 'qr');
  if (p.kind !== 'month' || q < 1) return out;
  const kept = h(View, { key: `keep${q}`, wrap: false }, out[q - 1], out[q]);
  return [...out.slice(0, q - 1), kept, ...out.slice(q + 1)];
}

export function pdfDocument(model: PdfModel) {
  registerFonts();
  return h(Document, { title: model.title, author: 'Dave Says Fix It', creator: 'home-guide-v2', producer: 'home-guide-v2' },
    ...model.pages.map((p, pi) => h(Page, { key: pi, size: 'LETTER', style: [s.page, p.big ? big.page : {}], wrap: true },
      p.kind === 'cover' ? null : topBar(model.header),
      p.kind === 'cover' ? null : h(Text, { style: [s.h1, p.kind === 'start' ? tight.h1 : {}] }, p.title),
      p.subtitle ? h(Text, { style: s.sub }, p.subtitle) : null,
      ...pageBlocks(p),
      // Footer with the page number (a fixed View; the page-number Text takes no style of its own).
      h(View, { style: s.foot, fixed: true },
        h(Text, {}, p.footer),
        h(Text, { render: ({ pageNumber }: { pageNumber: number }) => `Page ${pageNumber}` })))));
}

/** The finished PDF as bytes. */
export async function renderPdf(model: PdfModel): Promise<Buffer> {
  return renderToBuffer(pdfDocument(model) as any);
}
