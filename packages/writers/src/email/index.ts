// Writer 4: the emails (docs/writer-email.md). Reads only the plan, the fixed notes and the links passed in.
// Makes subject, preview line, HTML and plain text. Never sends: the website sends through Resend.
import type { Plan, PlanTask } from '@homeguide/plan';
import { monthNote, next30, taskMeta, type Notes } from '../pdf/model.ts';
import { COLOURS } from '../pdf/render.ts';
import { EMAIL_CONFIG } from './config.ts';
export { EMAIL_CONFIG, CONSENT_TEXT, CONSENT_VERSION, PLAN_EMAILS_ON_BY_DEFAULT, PRO_PLAN_WARN_AT, fromHeader } from './config.ts';
export * from './queue.ts';

export interface EmailLinks {
  /** e.g. https://davesaysfixit.com */
  site: string;
  /** the buyer's private plan token: /g/<token> */
  token: string;
  pdf: string;
  ics: string;
  /** Google Sheets "make a copy" link (…/copy) */
  sheetCopy: string;
  xlsx: string;
  /**
   * Where "Done one? Add it to your Service log" goes (Dapo 2026-12-04). Defaults to the tracker section of the plan page.
   */
  tracker?: string;
  /** one-click unsubscribe pages */
  unsubscribeAll: string;
  unsubscribeThis?: string;
  /**
   * The Email preferences page (docs/writer-email.md §8), linked in every footer. Defaults to <plan page>/email-preferences.
   */
  preferences?: string;
  /**
   * Task ids whose task page has a Dave video (from the website's Supabase video table). Only these get "Watch Dave do it";
   * the rest get "See how to do it". Passed in rather than read from the plan, so a video can be added without re-making plans.
   */
  videos?: ReadonlySet<string>;
}

export interface Sender {
  name: string;
  helpEmail: string;
  /** Both CASL and CAN-SPAM need a postal address. null only for samples (draft). */
  mailingAddress: string | null;
}

export interface Email { subject: string; preview: string; html: string; text: string }

export const SENDER_DEFAULTS: Omit<Sender, 'mailingAddress'> = { name: EMAIL_CONFIG.senderName, helpEmail: EMAIL_CONFIG.replyTo };
/** The sender every real email uses: name, reply-to and footer address all from EMAIL_CONFIG (Dapo, 2026-12-04). */
export const SENDER: Sender = { ...SENDER_DEFAULTS, mailingAddress: EMAIL_CONFIG.mailingAddress };
/** At most three jobs in a monthly email; the rest are behind one link (Dapo 2026-12-04). */
export const MONTHLY_MAX = 3;
const ADDRESS_PLACEHOLDER = '[MAILING ADDRESS GOES HERE]';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const GOOGLE_NOTIFY = "Google Calendar doesn't keep the reminders in the file. To get reminders, set a default notification for the calendar (Settings > your calendar > Event notifications).";
export const CALENDAR_HOW = 'On an iPhone or Mac, open the file to add every job to Apple Calendar. In Google Calendar, choose Settings > Import and pick the file.';
export const TRACKER_WHY = "Add each job to the Service log tab as you go, and your tracker shows what's due and what's overdue. Over time it builds a dated record of the care your home gets. That's handy for insurance claims, and it shows buyers the home was looked after when you sell.";
// Buyer-facing name for the workbook in emails (Dapo 2026-12-04): "tracker" for the file, "Service log" for the tab.
const TRACKER = 'tracker';

interface Options {
  draft?: boolean;
  /** The day the welcome email goes out (YYYY-MM-DD). Start with counts 30 days from here; defaults to the plan's start. */
  sendDate?: string;
}

// ------------------------------------------------------------------ welcome
export function welcomeEmail(plan: Plan, notes: Notes, links: EmailLinks, sender: Sender, opts: Options = {}): Email {
  checkSender(sender, opts);
  const name = plan.home.first_name;
  const place = plan.home.place_name.text;
  const planPage = pageUrl(links);
  // Start with: the same list as the PDF's first page, counted from the day the email goes out.
  const start = next30(plan, opts.sendDate);
  const subject = name ? `${name}, your home plan is ready` : 'Your home plan is ready';
  const preview = `Your guide, ${TRACKER} and calendar for your home ${place}.`;
  // Order and wording from Dapo's review of 7161a83. The log's line makes no claim about resale value or price.
  const body: Part[] = [
    { k: 'h1', text: name ? `Welcome, ${name}` : 'Welcome' },
    { k: 'p', text: notes.welcome },
    { k: 'button', text: 'Open your plan page', href: planPage, main: true },
    { k: 'small', text: "Bookmark it. It's the same page the QR codes in your guide open." },
    { k: 'h2', text: 'Your guide' },
    { k: 'h3', text: 'Your home guide (PDF)' },
    { k: 'p', text: 'Every job for your home, month by month, with the steps and what to do in an emergency. Print it or keep it on your phone.' },
    { k: 'button', text: 'Download your guide (PDF)', href: links.pdf },
    { k: 'h3', text: 'Your home maintenance tracker' },
    { k: 'p', text: TRACKER_WHY },
    { k: 'buttons', items: [{ text: 'Open in Google Sheets', href: links.sheetCopy }, { text: 'Download for Excel', href: links.xlsx }] },
    { k: 'h2', text: 'Never miss a job' },
    { k: 'p', text: "Add your plan to your calendar, and each job reminds you a couple of days before it's due, even if you never open another email from us." },
    { k: 'button', text: 'Add all jobs to your calendar', href: links.ics },
    { k: 'p', text: CALENDAR_HOW },
    { k: 'note', text: GOOGLE_NOTIFY },
    { k: 'h2', text: 'Start with' },
    { k: 'note', text: 'This week: fill in your Emergency tab and print it.' },
    { k: 'list', items: start.map((l) => ({ text: l.text, safety: l.safety, overdue: l.overdue })) },
    { k: 'help', email: sender.helpEmail },
  ];
  return render(subject, preview, body, sender, footerWhy('welcome'), links, false);
}

// ------------------------------------------------------------------ monthly
export interface MonthJob { t: PlanTask; date: string; catchUp: boolean }

/**
 * The month's dated jobs (the same jobs as the PDF month page): safety first, then by due date. A job's plan date is its do-by date:
 * jobs tied to an event (snowmelt, first frost) are dated ahead of it by their offset.
 */
export function monthJobs(plan: Plan, ym: string): { jobs: MonthJob[]; monthly: PlanTask[] } {
  const m = Number(ym.slice(5, 7));
  const jobs: MonthJob[] = [];
  const repeating = (t: PlanTask) => t.repeat_rule === 'Every 30 days' || t.repeat_rule.startsWith('Seasonal, ');
  for (const t of plan.tasks) {
    if (repeating(t)) continue;
    if (t.catch_up_date?.startsWith(ym)) jobs.push({ t, date: t.catch_up_date, catchUp: true });
    for (const d of t.plan_dates) if (d.startsWith(ym)) jobs.push({ t, date: d, catchUp: false });
  }
  // Safety first, then by due date (Dapo 2026-12-04), then the higher priority, then the name.
  jobs.sort((a, b) => Number(b.t.safety) - Number(a.t.safety) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
    || b.t.priority - a.t.priority || (a.t.title < b.t.title ? -1 : a.t.title > b.t.title ? 1 : 0));
  const monthly = plan.tasks.filter(repeating).filter((t) => !t.season_windows.length || t.season_windows.some((w) => monthIn(m, w.start, w.end)));
  return { jobs, monthly };
}

export function monthlyEmail(plan: Plan, ym: string, notes: Notes, links: EmailLinks, sender: Sender, opts: Options = {}): Email {
  checkSender(sender, opts);
  const month = MONTHS[Number(ym.slice(5, 7)) - 1];
  const { jobs, monthly } = monthJobs(plan, ym);
  const shown = jobs.slice(0, MONTHLY_MAX);
  const subject = monthlySubject(month, shown);
  const n = shown.length;
  const lead = monthNote(notes, plan, Number(ym.slice(5, 7)));
  const focus = lead ? `${month}'s focus: ${lead.charAt(0).toLowerCase()}${lead.slice(1)}` : '';
  const monthPage = `${pageUrl(links)}/${ym}`;
  const tracker = links.tracker ?? `${pageUrl(links)}#tracker`;
  // Monthly emails are reminders only (Dapo 2026-12-04): every link goes to the plan pages, task pages or Dave's videos.
  // No offers, promotions or product mentions. email.test.ts fails if a link goes anywhere else.
  const body: Part[] = [{ k: 'h1', text: `${month} ${ym.slice(0, 4)}` }];
  if (focus) body.push({ k: 'p', text: focus });
  if (!n) body.push({ k: 'note', text: 'No dated jobs this month. Keep up with the monthly checks.' });
  for (const j of shown) {
    const m = taskMeta(j.t);
    body.push({
      k: 'task', title: j.t.title, safety: j.t.safety, catchUp: j.catchUp, steps: j.t.how_short, meta: `Time: ${m.time} · Who: ${m.who}`,
      links: [
        // "Watch Dave do it" only where a video exists; otherwise "See how to do it" (Dapo's review of 7161a83).
        { text: links.videos?.has(j.t.id) ? 'Watch Dave do it →' : 'See how to do it →', href: j.t.task_url ?? `${monthPage}#${j.t.id}` },
      ],
    });
  }
  // One tracker line after the jobs, not one per job (Dapo 2026-12-04).
  if (n) body.push({ k: 'link', text: 'Done one? Add it to your Service log →', href: tracker });
  if (monthly.length) body.push({ k: 'also', lead: 'Also this month:', items: monthly.map((t) => ({ text: t.title, safety: t.safety })) });
  body.push({ k: 'link', text: `See your full ${month} plan →`, href: monthPage });
  return render(subject, lead, body, sender, footerWhy('monthly'), links, true);
}

/**
 * "April: your top 3 jobs (1 for safety)", or "April: your top 3 jobs" with no safety job (Dapo 2026-12-04).
 * Counts only the jobs in the email. One job: "April: your top job". None: "April: your monthly checks".
 */
export function monthlySubject(month: string, shown: readonly MonthJob[]): string {
  const n = shown.length;
  if (!n) return `${month}: your monthly checks`;
  const safety = shown.filter((j) => j.t.safety).length;
  return `${month}: your top ${n === 1 ? 'job' : `${n} jobs`}${safety ? ` (${safety} for safety)` : ''}`;
}

// ------------------------------------------------------------------ rendering
type Part =
  | { k: 'h1' | 'h2' | 'h3' | 'p' | 'small' | 'note'; text: string }
  | { k: 'link'; text: string; href: string }
  /** main: the dark plan page button; otherwise a yellow secondary button */
  | { k: 'button'; text: string; href: string; main?: boolean }
  /** two secondary buttons, side by side on wide screens and stacked on phones */
  | { k: 'buttons'; items: { text: string; href: string }[] }
  | { k: 'help'; email: string }
  | { k: 'also'; lead: string; items: { text: string; safety: boolean }[] }
  | { k: 'list'; items: { text: string; safety: boolean; overdue: boolean }[] }
  | { k: 'task'; title: string; safety: boolean; catchUp: boolean; steps: string[]; meta: string; links: { text: string; href: string }[] };

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const HEAD = "Impact, 'Arial Narrow Bold', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
const C = COLOURS;

function footerWhy(kind: 'welcome' | 'monthly' | 'alert'): string {
  return {
    welcome: "You're getting this because you bought a home plan.",
    monthly: "You're getting this because monthly reminders are part of your home plan.",
    alert: "You're getting this because weather alerts for your area are part of your home plan.",
  }[kind];
}

function render(subject: string, preview: string, body: Part[], sender: Sender, why: string, links: EmailLinks, canStopThis: boolean): Email {
  const address = sender.mailingAddress ?? ADDRESS_PLACEHOLDER;
  const prefs = links.preferences ?? `${pageUrl(links)}/email-preferences`;
  const html = `<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<style>@media only screen and (max-width:480px){.stack{max-width:100%!important;margin-right:0!important;}}</style>
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.cream};">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};">
<tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${C.paper};border:1px solid ${C.line};">
<tr><td style="background:${C.yellow};padding:14px 20px;font-family:${HEAD};font-size:22px;letter-spacing:0.5px;color:${C.ink};text-transform:uppercase;">${esc(sender.name)}</td></tr>
<tr><td style="padding:20px 20px 8px 20px;font-family:${FONT};font-size:16px;line-height:1.5;color:${C.ink};">
${body.map(part).join('\n')}
</td></tr>
<tr><td style="padding:16px 20px 20px 20px;border-top:1px solid ${C.line};font-family:${FONT};font-size:13px;line-height:1.5;color:${C.ink};">
<p style="margin:0 0 6px 0;">${esc(why)}</p>
<p style="margin:0 0 6px 0;"><a href="${attr(prefs)}" style="${LINK}">Email preferences</a> · <a href="${attr(links.unsubscribeAll)}" style="${LINK}">Unsubscribe from all emails</a>${canStopThis && links.unsubscribeThis ? ` · <a href="${attr(links.unsubscribeThis)}" style="${LINK}">Stop only these</a>` : ''}</p>
<p style="margin:0;">${esc(sender.name)} · ${esc(address)} · <a href="mailto:${attr(sender.helpEmail)}" style="${LINK}">${esc(sender.helpEmail)}</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
  const text = [...body.map(partText).filter(Boolean), '', '--', why,
    `Email preferences: ${prefs}`, `Unsubscribe from all emails: ${links.unsubscribeAll}`, ...(canStopThis && links.unsubscribeThis ? [`Stop only these: ${links.unsubscribeThis}`] : []),
    `${sender.name} · ${address} · ${sender.helpEmail}`].join('\n') + '\n';
  return { subject, preview, html, text };
}

// Links (Dapo's review of 6d3910c): every link is either a button or underlined, so it looks tappable.
const LINK = `color:${C.ink};text-decoration:underline;`;
const LINK_BOLD = `${LINK}font-weight:700;`;

/**
 * A bulletproof button: a table cell with the colour, and the link filling it as a block, so the whole button is tappable
 * in Outlook, Gmail and Apple Mail. 15px padding top and bottom plus a 20px line gives 50px (main), or 13px padding plus a 2px border
 * each side, also 50px (secondary): over 44px either way. It fills the width it's given, so it's full width on a phone.
 * Contrast: #2A2019 on #FFD23F is 11.0:1 (WCAG AA needs 4.5:1).
 */
function buttonCell(text: string, href: string, main: boolean, pair = false): string {
  const cell = main ? `background:${C.ink};` : `background:${C.yellow};border:2px solid ${C.ink};`;
  const pad = main ? '15px 18px' : pair ? '13px 8px' : '13px 16px';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="${cell}">`
    + `<a class="btn" href="${attr(href)}" style="display:block;padding:${pad};font-family:${FONT};font-size:${pair ? 16 : 17}px;line-height:20px;font-weight:700;color:${main ? C.yellow : C.ink};text-decoration:none;text-align:center;">${esc(text)}</a>`
    + `</td></tr></table>`;
}

const SAFETY_TAG = `<span style="display:inline-block;background:${C.ink};color:${C.yellow};font-size:12px;font-weight:700;padding:1px 6px;margin-left:6px;vertical-align:middle;">SAFETY</span>`;
const CATCHUP_TAG = `<span style="display:inline-block;border:2px solid ${C.alert};color:${C.ink};font-size:12px;font-weight:700;padding:0 5px;margin-left:6px;vertical-align:middle;">PAST ITS USUAL DATE</span>`;

function part(p: Part): string {
  switch (p.k) {
    case 'h1': return `<h1 style="margin:0 0 10px 0;font-family:${HEAD};font-size:30px;line-height:1.1;font-weight:normal;color:${C.ink};">${esc(p.text)}</h1>`;
    case 'h2': return `<h2 style="margin:22px 0 6px 0;font-family:${HEAD};font-size:20px;line-height:1.2;font-weight:normal;color:${C.ink};">${esc(p.text)}</h2>`;
    case 'h3': return `<h3 style="margin:14px 0 4px 0;font-family:${FONT};font-size:17px;line-height:1.3;font-weight:700;color:${C.ink};">${esc(p.text)}</h3>`;
    case 'p': return `<p style="margin:0 0 12px 0;">${esc(p.text)}</p>`;
    case 'small': return `<p style="margin:0 0 12px 0;font-size:14px;">${esc(p.text)}</p>`;
    case 'note': return `<p style="margin:0 0 12px 0;padding:10px 12px;background:${C.cream};border-left:4px solid ${C.yellow};font-size:15px;">${esc(p.text)}</p>`;
    // Single buttons: up to 360px wide on wide screens (Outlook on Windows ignores max-width and shows them full width), full width on phones.
    case 'button': return `<div style="margin:6px 0 14px 0;max-width:360px;">${buttonCell(p.text, p.href, !!p.main)}</div>`;
    // Two buttons: each up to 272px, so they sit side by side in the 560px column. On a phone the .stack rule makes each full width.
    // Outlook on Windows gets a two-cell table.
    case 'buttons': return `<div style="margin:6px 0 6px 0;font-size:0;"><!--[if mso]><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><![endif]-->`
      + p.items.map((l, i) => `<!--[if mso]><td width="50%" valign="top" style="padding:0 ${i === 0 ? '8px' : '0'} 0 0;"><![endif]--><div class="stack" style="display:inline-block;width:100%;max-width:272px;vertical-align:top;margin:0 ${i === 0 ? '8px' : '0'} 8px 0;font-size:16px;">${buttonCell(l.text, l.href, false, true)}</div><!--[if mso]></td><![endif]-->`).join('')
      + `<!--[if mso]></tr></table><![endif]--></div>`;
    case 'link': return `<p style="margin:0 0 8px 0;"><a href="${attr(p.href)}" style="${LINK_BOLD}">${linkText(p.text)}</a></p>`;
    case 'help': return `<p style="margin:0 0 12px 0;">Questions? Reply to this email or write to <a href="mailto:${attr(p.email)}" style="${LINK}">${esc(p.email)}</a>.</p>`;
    case 'also': return `<p style="margin:0 0 12px 0;"><b>${esc(p.lead)}</b> ${p.items.map((i) => `${esc(i.text)}${i.safety ? SAFETY_TAG : ''}`).join('; ')}.</p>`;
    case 'list': return `<ul style="margin:0 0 12px 0;padding-left:22px;">${p.items.map((i) => `<li style="margin:0 0 4px 0;">${esc(i.text)}${i.safety ? SAFETY_TAG : ''}${i.overdue ? CATCHUP_TAG : ''}</li>`).join('')}</ul>`;
    case 'task': return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px 0;background:${C.cream};border:1px solid ${C.line};">
<tr><td style="padding:12px 14px;font-family:${FONT};color:${C.ink};">
<p style="margin:0 0 6px 0;font-size:17px;font-weight:700;line-height:1.3;">${esc(p.title)}${p.safety ? SAFETY_TAG : ''}${p.catchUp ? CATCHUP_TAG : ''}</p>
<ol style="margin:0 0 6px 0;padding-left:22px;font-size:15px;line-height:1.45;">${p.steps.map((s) => `<li style="margin:0 0 2px 0;">${esc(s)}</li>`).join('')}</ol>
<p style="margin:0 0 6px 0;font-size:14px;">${esc(p.meta)}</p>
${p.links.map((l, i) => `<p style="margin:${i ? '4px' : '0'} 0 0 0;font-size:15px;"><a href="${attr(l.href)}" style="${LINK_BOLD}">${linkText(l.text)}</a></p>`).join('')}
</td></tr></table>`;
  }
}

function partText(p: Part): string {
  switch (p.k) {
    case 'h1': return `${p.text}\n`;
    case 'h2': return `\n${p.text.toUpperCase()}`;
    case 'h3': return `\n${p.text}`;
    case 'p': case 'small': case 'note': return p.text;
    // Plain text: the label, then the address on its own line.
    case 'button': return `${p.text}\n${p.href}`;
    case 'link': return `\n${p.text}\n${p.href}`;
    case 'buttons': return p.items.map((l) => `${l.text}\n${l.href}`).join('\n\n');
    case 'help': return `Questions? Reply to this email or write to ${p.email}.`;
    case 'also': return `${p.lead} ${p.items.map((i) => `${i.text}${i.safety ? ' (Safety)' : ''}`).join('; ')}.`;
    case 'list': return p.items.map((i) => `- ${i.text}${i.safety ? ' (Safety)' : ''}${i.overdue ? ' (past its usual date)' : ''}`).join('\n');
    case 'task': return [`\n${p.title}${p.safety ? ' (Safety)' : ''}${p.catchUp ? ' (past its usual date)' : ''}`, ...p.steps.map((s, i) => `${i + 1}. ${s}`), p.meta, ...p.links.map((l) => `${l.text}\n${l.href}`)].join('\n');
  }
}

function checkSender(sender: Sender, opts: Options) {
  if (!sender.mailingAddress && !opts.draft) throw new Error('A mailing address is required in every email (CASL, CAN-SPAM). Pass draft: true for samples.');
}

const pageUrl = (l: EmailLinks) => `${l.site.replace(/\/$/, '')}/g/${l.token}`;

function monthIn(month: number, start: string, end: string): boolean {
  const s = Number(start.slice(0, 2)), e = Number(end.slice(0, 2));
  return s <= e ? month >= s && month <= e : month >= s || month <= e;
}

/** Link text for HTML: escaped, with a no-break space before a trailing arrow so the arrow never wraps onto a line alone. */
const linkText = (s: string) => esc(s).replace(/ →$/, '&nbsp;→');

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const attr = esc;
