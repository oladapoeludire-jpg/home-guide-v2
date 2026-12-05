// Writer 5: the phone plan page (docs/writer-plan-page.md). Each buyer's private page at /g/<token>. Reads only the plan,
// the fixed notes and the links passed in; the date comes in as `today`, so the same inputs always give the same page.
// One HTML file: inline CSS, no images, no web fonts, no tracking. Readable with no JavaScript (months and cards are
// native <details>); one small script only opens the month or card a #task-id link points into.
import { assertPlanVersion, type Plan, type PlanTask } from '@homeguide/plan';
import { badge, buildPdfModel, localEvents, monthNote, next30, taskMeta, type Block, type Notes, type Page } from '../pdf/model.ts';
import { COLOURS } from '../pdf/render.ts';
import { CALENDAR_HOW, EMAIL_CONFIG, GOOGLE_NOTIFY, TRACKER_WHY, esc } from '../email/index.ts';

export interface PageLinks {
  /** e.g. https://davesaysfixit.com */
  site: string;
  /** the buyer's private plan token: /g/<token> */
  token: string;
  pdf: string;
  ics: string;
  /** Google Sheets "make a copy" link (…/copy) */
  sheetCopy: string;
  xlsx: string;
  /** The Email preferences page. Defaults to <plan page>/email-preferences, as in the emails. */
  preferences?: string;
  /** Task ids whose task page has a Dave video: "Watch Dave do it" instead of "See how to do it". */
  videos?: ReadonlySet<string>;
}

export interface PageOptions {
  /** The day the page is opened (YYYY-MM-DD). This month and Start here count from it, kept inside the plan's 12 months. */
  today: string;
  /** Opened at /g/<token>/YYYY-MM (QR codes, email links): that month opens, with a jump link under the header. */
  month?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const day = (s: string) => `${MON[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}`;
const HOME_TYPE: Record<string, string> = { detached: 'Detached house', townhouse: 'Townhouse', condo: 'Condo', mobile: 'Mobile home' };
const YEAR_BUILT: Record<string, string> = {
  before_1950: 'built before 1950', '1950_79': 'built 1950–79', '1980_99': 'built 1980–99', '2000_14': 'built 2000–14',
  '2015_plus': 'built 2015 or later', not_sure: 'year built not sure',
};
/** The PDF's month-page rule for a job that repeats every 30 days (listed under "Every month", not dated). */
const isRepeating = (t: PlanTask) => t.repeat_rule.endsWith('every 30 days') || t.repeat_rule === 'Every 30 days';
const C = COLOURS;
const a = esc;

// ------------------------------------------------------------------ months
export interface MonthRow { date: string; t: PlanTask; overdue: boolean }

/** The plan's 12 months (YYYY-MM), from its start. */
export function planMonths(plan: Plan): string[] {
  const y0 = Number(plan.meta.as_of.slice(0, 4)), m0 = Number(plan.meta.as_of.slice(5, 7)) - 1;
  return Array.from({ length: 12 }, (_, k) => `${y0 + Math.floor((m0 + k) / 12)}-${String(((m0 + k) % 12) + 1).padStart(2, '0')}`);
}

/** A month's dated jobs and its monthly jobs, in the PDF month page's order (overdue first, then by date). */
export function monthRows(plan: Plan, ym: string): { rows: MonthRow[]; monthly: PlanTask[] } {
  const rows: MonthRow[] = [];
  for (const t of plan.tasks) {
    if (isRepeating(t)) continue;
    for (const d of t.plan_dates) if (d.startsWith(ym)) rows.push({ date: d, t, overdue: false });
    if (t.catch_up_date?.startsWith(ym)) rows.push({ date: t.catch_up_date, t, overdue: true });
  }
  rows.sort((p, q) => Number(q.overdue) - Number(p.overdue) || (p.date < q.date ? -1 : p.date > q.date ? 1 : 0) || q.t.priority - p.t.priority || (p.t.title < q.t.title ? -1 : 1));
  const m = Number(ym.slice(5, 7));
  const monthly = plan.tasks.filter(isRepeating).filter((t) => !t.season_windows.length || t.season_windows.some((w) => inWindow(m, w.start, w.end)));
  return { rows, monthly };
}

function inWindow(month: number, start: string, end: string): boolean {
  const s = Number(start.slice(0, 2)), e = Number(end.slice(0, 2));
  return s <= e ? month >= s && month <= e : month >= s || month <= e;
}

// ------------------------------------------------------------------ cards
interface Card {
  id?: string; title: string; badge: string | null; safety: boolean; overdue: boolean; doBy: string | null; time: string; who: string;
  why: string; steps: string[]; blank?: string | null; link?: { text: string; href: string } | null; open?: boolean;
}

function card(c: Card): string {
  const tags = [c.badge ? `<span class="tag${c.overdue ? ' over' : ''}">${a(c.badge)}</span>` : '', c.safety ? '<span class="tag safe">SAFETY</span>' : ''].join('');
  const meta = [c.doBy ? `Do by ${a(c.doBy)}` : '', a(c.who), a(c.time)].filter(Boolean).join(' · ');
  return `<details class="job${c.overdue ? ' over' : ''}"${c.id ? ` id="${a(c.id)}"` : ''}${c.open ? ' open' : ''}><summary><span class="name">${a(c.title)}</span><span class="meta">${tags}${meta}</span></summary><div class="inner">`
    + `<p>${a(c.why)}</p>`
    + (c.steps.length ? `<ol>${c.steps.map((s) => `<li>${a(s)}</li>`).join('')}</ol>` : '')
    + (c.blank ? `<p class="blank"><b>${a(c.blank)}:</b> <span class="line"></span></p>` : '')
    // The PDF card's safety line, word for word.
    + (c.safety ? '<p class="safety"><b>Safety:</b> a safety job. Do it first.</p>' : '')
    + (c.link ? `<p><a class="btn" href="${a(c.link.href)}">${a(c.link.text)}</a></p>` : '')
    + `</div></details>`;
}

function taskLink(t: PlanTask, links: PageLinks): Card['link'] {
  // A task page link once task pages exist (task_url); "Watch Dave do it" only where a video exists (as in the emails).
  if (!t.task_url) return null;
  return { text: links.videos?.has(t.id) ? 'Watch Dave do it' : 'See how to do it', href: t.task_url };
}

function taskCard(t: PlanTask, date: string | null, overdue: boolean, context: 'next30' | 'month', asOf: string, links: PageLinks, id?: string, title?: string): string {
  const m = taskMeta(t);
  return card({ id, title: title ?? t.title, badge: badge(t, overdue, context, date, asOf), safety: t.safety, overdue, doBy: date ? day(date) : null,
    time: m.time, who: m.who, why: t.why, steps: t.how, link: taskLink(t, links) });
}

// ------------------------------------------------------------------ PDF model blocks (Know your home, What's coming, After a storm, If something goes wrong)
function blocks(bs: Block[], ids: (string | undefined)[] = []): string {
  let k = 0;
  return bs.map((b) => {
    switch (b.t) {
      case 'text': return `<p class="${b.style === 'lead' ? 'lead' : b.style ? 'note' : ''}">${a(b.text)}</p>`;
      case 'heading': return `<h3>${a(b.text)}</h3>`;
      case 'note': return `<p class="callout"><b>${a(b.lead)}</b> ${a(b.text)}</p>`;
      case 'list': return `<ul>${b.items.map((x) => `<li>${a(x.text)}${x.marks.includes('safety') ? ' <span class="tag safe">SAFETY</span>' : ''}</li>`).join('')}</ul>`;
      case 'box': return `<div class="box"><b>${a(b.title)}</b><ul>${b.items.map((x) => `<li>${a(x)}</li>`).join('')}</ul></div>`;
      case 'task': return card({ id: ids[k++], title: b.title, badge: b.badge, safety: b.marks.includes('safety'), overdue: b.marks.includes('overdue'), doBy: b.doBy,
        time: b.time, who: b.who, why: b.why, steps: b.steps, blank: b.blank ?? null, link: b.watch ? { text: 'See how to do it', href: b.watch } : null });
      case 'systems': return b.rows.map((r) => `<div class="card sys"><span class="status s-${r.status.toLowerCase().replace(/ /g, '-')}">${a(r.status)}</span><b>${a(r.name)}</b>`
        + `<p class="meta2">Installed: ${a(r.estimated ? `${r.installed} (est.)` : r.installed)} · Typical life: ${a(r.life)}</p>`
        + `<p>${r.action ? `<b>${a(r.action)}</b> ` : ''}${r.estimated ? 'Estimated age. Check the label to be sure. ' : ''}${r.cost === '—' ? '' : a(`Replacement: ${r.cost}`)}</p></div>`).join('');
      case 'stepGrid': return b.items.map((x) => `<div class="emerg"><h4>${a(x.title)}</h4><ol>${x.steps.map((s) => `<li>${a(s)}</li>`).join('')}</ol></div>`).join('')
        + (b.fills ? `<div class="card"><b>${a(b.fills.title)}</b>${b.fills.items.map((x) => `<p class="blank">${a(x)}: <span class="line"></span></p>`).join('')}</div>` : '');
      case 'fills': return `<div class="card">${b.items.map((x) => `<p class="blank"><b>${a(x.label)}:</b> ${x.value ? (/^\d+$/.test(x.value) ? `<a class="tel" href="tel:${a(x.value)}">${a(x.value)}</a>` : a(x.value)) : '<span class="line"></span>'}</p>`).join('')}</div>`;
      default: return '';
    }
  }).join('\n');
}

// ------------------------------------------------------------------ the page
export function planPage(plan: Plan, notes: Notes, links: PageLinks, opts: PageOptions): string {
  assertPlanVersion(plan);
  const h = plan.home;
  const base = `${links.site.replace(/\/$/, '')}/g/${links.token}`;
  const months = planMonths(plan);
  const clamp = (ym: string) => (ym < months[0] ? months[0] : ym > months[11] ? months[11] : ym);
  const thisMonth = clamp(opts.today.slice(0, 7));
  const target = opts.month && months.includes(opts.month) ? opts.month : thisMonth;
  const from = opts.today < plan.meta.as_of ? plan.meta.as_of : opts.today;
  const model = buildPdfModel(plan, notes, null);
  const page = (kind: string): Page => model.pages.find((p) => p.kind === kind)!;

  // Task anchors: each task id once. On its card in the opened month (or this month), else its first month card; monthly
  // jobs in This month. After-storm and Know your home cards carry their own ids.
  const anchorAt = new Map<string, string>();   // task id -> month where its card carries the id
  for (const ym of [target, thisMonth, ...months]) for (const r of monthRows(plan, ym).rows) if (!anchorAt.has(r.t.id)) anchorAt.set(r.t.id, ym);
  // Monthly jobs: in This month when in season there; else the opened month; else the first month they're in season.
  for (const ym of [thisMonth, target, ...months]) for (const t of monthRows(plan, ym).monthly) if (!anchorAt.has(t.id)) anchorAt.set(t.id, ym);
  const used = new Set<string>();
  const idFor = (t: PlanTask, ym: string) => (anchorAt.get(t.id) === ym && !used.has(t.id) ? (used.add(t.id), t.id) : undefined);

  const monthBody = (ym: string, open: boolean): string => {
    const { rows, monthly: every } = monthRows(plan, ym);
    const out: string[] = [`<p class="lead">${a(monthNote(notes, plan, Number(ym.slice(5, 7))))}</p>`];
    if (!rows.length) out.push('<p class="note">No dated jobs this month. Keep up with the monthly checks.</p>');
    for (const r of rows) out.push(taskCard(r.t, r.date, r.overdue, 'month', plan.meta.as_of, links, idFor(r.t, ym)));
    if (every.length) {
      if (open) for (const t of every) out.push(taskCard(t, null, false, 'month', plan.meta.as_of, links, used.has(t.id) ? undefined : (used.add(t.id), t.id)));
      else {
        // Monthly jobs whose card is elsewhere are links to it; one that has no card yet gets its card here.
        const here = every.filter((t) => anchorAt.get(t.id) === ym && !used.has(t.id));
        const elsewhere = every.filter((t) => !here.includes(t));
        if (elsewhere.length) out.push(`<div class="box"><b>Every month</b><ul>${elsewhere.map((t) => `<li><a href="#${a(t.id)}">${a(t.title)}</a>${t.safety ? ' <span class="tag safe">SAFETY</span>' : ''}</li>`).join('')}</ul></div>`);
        for (const t of here) out.push(taskCard(t, null, false, 'month', plan.meta.as_of, links, (used.add(t.id), t.id)));
      }
    }
    return out.join('\n');
  };
  const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

  // Start here: the PDF's next 30 days, counted from the day the page is opened.
  const lines30 = next30(plan, from);
  // The PDF's lead when there are five; without the number when fewer; the month pages' line when there are none.
  const lead30 = lines30.length === 5 ? 'The five jobs that matter most for your home right now. Do these first.'
    : lines30.length ? 'The jobs that matter most for your home right now. Do these first.' : 'Nothing is due in the next 30 days. Keep up with the monthly checks.';
  const start = lines30.map((l) => taskCard(plan.tasks.find((t) => t.id === l.ids[0])!, l.date, l.overdue, 'next30', from, links, undefined, l.ids.length > 1 ? l.text : undefined)).join('\n');

  // This month: today's month (the opened month opens in Month by month). Its jobs, then the Every month jobs as cards.
  const thisBody = monthBody(thisMonth, true);
  const events = (ym: string) => localEvents(plan, ym.slice(5, 7));
  const byMonth = months.map((ym) => {
    const n = monthRows(plan, ym).rows.length;
    const sum = `<summary><span class="name">${a(monthName(ym))}</span><span class="meta">${n ? `${n} dated job${n > 1 ? 's' : ''}` : 'Monthly checks only'}${events(ym).length ? ` · ${a(events(ym).join(' · '))}` : ''}</span></summary>`;
    const body = ym === thisMonth ? `<p><a class="btn" href="#this-month">See ${a(MONTHS[Number(ym.slice(5, 7)) - 1])} at the top</a></p>` : monthBody(ym, false);
    return `<details class="month" id="month-${ym}"${ym === target ? ' open' : ''}>${sum}<div class="inner">${body}</div></details>`;
  }).join('\n');

  const know = page('know'), coming = page('coming'), storm = page('storm'), emergency = page('emergency');
  const knowIds = (plan.checklist?.items ?? []).map((i) => i.id);
  const stormIds = (() => {
    // The storm page lists after-storm jobs grouped by event; match its task blocks back to the plan by title, in order.
    const left = [...plan.after_storm];
    return storm.blocks.filter((b) => b.t === 'task').map((b) => { const i = left.findIndex((t) => t.title === (b as { title: string }).title); return i < 0 ? undefined : left.splice(i, 1)[0].id; });
  })();
  const credits = plan.credits.map((c) => `<p>${a(c.text)}</p>`).join('');
  const prefs = links.preferences ?? `${base}/email-preferences`;
  const name = h.first_name ? `${h.first_name}'s home plan` : 'Your home plan';
  const where = `${h.place_name.text} · ${HOME_TYPE[h.home_type]}, ${YEAR_BUILT[h.year_built]}`;

  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light">
<title>${a(name)}</title>
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<header>
<p class="brand">DAVE SAYS <b>FIX IT</b></p>
<h1>${a(name)}</h1>
<p class="where">${a(where.charAt(0).toUpperCase() + where.slice(1))}</p>
<nav class="tools" aria-label="Your files">
<a class="tool" href="${a(links.pdf)}">Download PDF</a>
<a class="tool" href="${a(links.ics)}">Add to calendar</a>
<a class="tool" href="#tracker">Open my tracker</a>
</nav>
${opts.month && months.includes(opts.month) ? `<p><a class="btn jump" href="${target === thisMonth ? '#this-month' : `#month-${target}`}">Jump to ${a(monthName(target))}</a></p>` : ''}
</header>
<main>
<section id="start-here">
<h2>Start here: your next 30 days</h2>
<p class="lead">${a(lead30)}</p>
${lines30.length ? '<p class="callout"><b>Already done one of these?</b> Skip it, and add it to the Service log in your tracker. That sets the next due date for you.</p>' : ''}
${start}
</section>
<section id="this-month">
<h2>This month: ${a(monthName(thisMonth))}</h2>
${events(thisMonth).length ? `<p class="sub">${a(events(thisMonth).join(' · '))}</p>` : ''}
${thisBody}
</section>
<section id="month-by-month">
<h2>Month by month</h2>
<p class="sub">Tap a month to open it.</p>
${byMonth}
</section>
<section id="know-your-home">
<h2>Know your home</h2>
${blocks(know.blocks, knowIds)}
<p class="note">${a(know.footer)}</p>
</section>
<section id="whats-coming">
<h2>What's coming</h2>
${blocks(coming.blocks)}
</section>
<section id="after-a-storm">
<h2>After a storm</h2>
${blocks(storm.blocks, stormIds)}
</section>
<section id="if-something-goes-wrong">
<h2>If something goes wrong</h2>
${blocks(emergency.blocks)}
</section>
<section id="files">
<h2>Your files</h2>
<div class="card"><h3>Your home guide (PDF)</h3><p>Every job for your home, month by month, with the steps and what to do in an emergency. Print it or keep it on your phone.</p><p><a class="btn main" href="${a(links.pdf)}">Download your guide (PDF)</a></p></div>
<div class="card" id="tracker"><h3>Your home maintenance tracker</h3><p>${a(TRACKER_WHY)}</p><p class="pair"><a class="btn" href="${a(links.sheetCopy)}">Open in Google Sheets</a><a class="btn" href="${a(links.xlsx)}">Download for Excel</a></p></div>
<div class="card" id="calendar"><h3>Your calendar file</h3><p><a class="btn" href="${a(links.ics)}">Add all jobs to your calendar</a></p><p>${a(CALENDAR_HOW)}</p><p class="note">${a(GOOGLE_NOTIFY)}</p></div>
</section>
</main>
<footer>
<p>Questions? Write to <a href="mailto:${a(EMAIL_CONFIG.replyTo)}">${a(EMAIL_CONFIG.replyTo)}</a>.</p>
<p><a href="${a(prefs)}">Email preferences</a></p>
${credits}
<p class="small">Plan made ${a(day(plan.meta.as_of))}, ${a(plan.meta.as_of.slice(0, 4))} · engine ${a(plan.meta.engine_version)} · data ${a(plan.meta.data_version)}</p>
</footer>
</div>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

/**
 * Every text-on-background pair the page draws, for the contrast test: [text, background, minimum ratio]. Small text is
 * 4.5:1. The alert colour is only ever a border (ink on alert is under 4.5:1). The green "FIX IT" is the logotype.
 */
export const PAGE_TEXT_PAIRS: [string, string, number][] = [
  [C.ink, C.wall, 4.5], [C.ink, C.cream, 4.5], [C.ink, C.paper, 4.5], [C.ink, C.yellow, 4.5], [C.yellow, C.ink, 4.5], [C.cream, C.ink, 4.5],
];

/** Opens the closed month and card a #task-id (or #month-…) link points into. Reading never needs it. */
const SCRIPT = `(function(){function o(){var h=location.hash.slice(1);if(!h)return;var e=document.getElementById(decodeURIComponent(h));if(!e)return;for(var p=e;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;e.scrollIntoView();}window.addEventListener('hashchange',o);o();})();`;

// The green "FIX IT" is the logotype (as in the mock and the PDF cover), which WCAG leaves out of the contrast rule.
// Colours only from the PDF's COLOURS, in the pairs TEXT_PAIRS checks (ink on cream, wall, paper and yellow; yellow and
// cream on ink; ink bold on alert). Fonts: system stand-ins for Anton and Nunito, so there's nothing to download.
const CSS = `
:root{--wall:${C.wall};--ink:${C.ink};--yellow:${C.yellow};--cream:${C.cream};--alert:${C.alert};--paper:${C.paper};--line:${C.line};--green:${C.green}}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Nunito,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:16px;color:var(--ink);background:var(--wall);line-height:1.45}
.wrap{max-width:640px;margin:0 auto;padding:0 16px 40px}
.brand,h1,h2{font-family:Anton,Impact,"Arial Narrow Bold","Arial Narrow",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.3px}
.brand{font-size:20px;padding:14px 0 6px}
.brand b{font-weight:400;color:var(--green)}
h1{font-size:34px;line-height:1.05}
.where{font-size:15px;margin:6px 0 14px}
h2{font-size:24px;line-height:1.1;margin:28px 0 8px}
h3{font-size:18px;font-weight:800;margin:16px 0 6px}
h4{font-size:17px;font-weight:800;margin-bottom:4px;color:var(--yellow)}
p{margin:0 0 8px}
.lead{font-weight:700}
.sub,.note,.small{font-size:14px}
.callout{background:var(--cream);border-left:6px solid var(--yellow);padding:10px 12px;font-size:15px}
.tools{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.tool{display:flex;align-items:center;justify-content:center;min-height:48px;background:var(--yellow);border:3px solid var(--ink);border-radius:10px;padding:6px 4px;text-align:center;font-weight:800;font-size:14px;color:var(--ink);text-decoration:none;box-shadow:3px 3px 0 var(--ink)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border:3px solid var(--ink);border-radius:8px;background:var(--paper);color:var(--ink);font-weight:800;text-decoration:none}
.btn.main{background:var(--ink);color:var(--yellow)}
.btn.jump{background:var(--yellow)}
.pair{display:flex;flex-wrap:wrap;gap:8px}
.pair .btn{flex:1 1 200px}
details{background:var(--cream);border:3px solid var(--ink);border-radius:10px;margin-bottom:8px}
details.job{border-left:10px solid var(--yellow)}
details.job.over{border-left-color:var(--alert)}
details.month{background:var(--paper)}
summary{display:block;list-style:none;min-height:44px;padding:10px 40px 10px 14px;cursor:pointer;position:relative}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";position:absolute;right:14px;top:8px;font-size:24px;font-weight:800;line-height:1}
details[open]>summary::after{content:"\\2212"}
.name{display:block;font-weight:800;font-size:17px}
.meta{display:block;font-size:14px}
.tag{display:inline-block;font-size:12px;font-weight:800;border:2px solid var(--ink);border-radius:5px;padding:0 6px;margin:2px 6px 2px 0;background:var(--paper)}
.tag.over{border-color:var(--alert);box-shadow:inset 0 0 0 1px var(--alert)}
.tag.safe{background:var(--ink);color:var(--yellow)}
.inner{padding:0 14px 12px}
.inner ol,.card ol,.emerg ol{margin:6px 0 10px 22px}
.inner li,.emerg li{margin-bottom:4px}
ul{margin:4px 0 10px 22px}
.safety{border-left:4px solid var(--ink);padding-left:8px;font-size:15px}
.blank{display:flex;align-items:flex-end;gap:6px}
.line{flex:1;border-bottom:2px solid var(--ink);min-height:20px}
.box{background:var(--paper);border:2px solid var(--ink);border-radius:8px;padding:10px 12px;margin-bottom:8px}
.box a{display:inline-block;min-height:44px;padding:10px 0;color:var(--ink)}
.card{background:var(--cream);border:3px solid var(--ink);border-radius:10px;padding:12px 14px;margin-bottom:8px}
.card h3{margin-top:0}
.sys b{font-size:17px}
.meta2{font-size:14px;margin-top:2px}
.status{float:right;font-size:12px;font-weight:800;border:2px solid var(--ink);border-radius:5px;padding:0 6px;margin-left:8px;background:var(--paper)}
.s-watch{background:var(--yellow)}
.s-plan-to-replace{border-color:var(--alert);box-shadow:inset 0 0 0 1px var(--alert)}
.emerg{background:var(--ink);color:var(--cream);border-radius:10px;padding:12px 14px;margin-bottom:8px}
.tel{display:inline-flex;align-items:center;min-height:44px;padding:0 8px;font-weight:800;color:var(--ink)}
footer{margin-top:28px;border-top:3px solid var(--ink);padding-top:12px;font-size:14px}
footer a{display:inline-block;min-height:44px;padding:11px 0;color:var(--ink);font-weight:800}
a{color:var(--ink)}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
`;
