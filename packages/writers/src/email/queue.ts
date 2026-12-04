// The send queue (Dapo, 2026-12-04): stay on Resend's free plan. At most EMAIL_CONFIG.dailyLimit emails go out a day
// (and never more than monthlyLimit in a calendar month). Welcome emails always go first; anything over the limit waits
// for the next day. A monthly email more than lateAfterDays past its date is written to the log.
// This only decides what goes out when. It never sends: the website's daily job calls planDay, sends `send` through
// Resend (resendPayload), and keeps `wait` for tomorrow.
import { EMAIL_CONFIG, PRO_PLAN_WARN_AT, fromHeader } from './config.ts';

export type EmailKind = 'welcome' | 'alert' | 'monthly';

export interface QueuedEmail {
  id: string;
  kind: EmailKind;
  to: string;
  /** The day it should go out, YYYY-MM-DD: the purchase day for a welcome, the 1st for a monthly email. */
  due: string;
  /** When it joined the queue (ISO time): first come, first served within a kind. */
  queuedAt: string;
}

export interface DayPlan {
  /** Send these today, in this order. */
  send: QueuedEmail[];
  /** Over today's limit, or not due yet: keep them in the queue for tomorrow. */
  wait: QueuedEmail[];
  /** One line per monthly email running more than lateAfterDays late (sent late today, or still waiting). */
  late: string[];
  /** A warning when active buyers pass PRO_PLAN_WARN_AT: monthly emails alone would soon need more than 100 a day. */
  warnings: string[];
}

export interface Limits { daily: number; monthly: number; lateAfterDays: number }
const FREE_PLAN: Limits = { daily: EMAIL_CONFIG.dailyLimit, monthly: EMAIL_CONFIG.monthlyLimit, lateAfterDays: EMAIL_CONFIG.lateAfterDays };

/**
 * Welcome first (the buyer is waiting for what they paid for), then weather alerts (they're about now; Dapo confirmed
 * 2026-12-04), then monthly emails.
 * Within a kind, the oldest due date first, then the order they joined the queue.
 */
const RANK: Record<EmailKind, number> = { welcome: 0, alert: 1, monthly: 2 };

function daysLate(due: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86_400_000);
}

/**
 * What to send today. `sentToday` and `sentThisMonth` are what already went out (a second run the same day, or earlier
 * in the month), so the run never goes over Resend's free-plan limits.
 */
export function planDay(queue: readonly QueuedEmail[], today: string, sentToday = 0, sentThisMonth = 0, limits: Limits = FREE_PLAN, activeBuyers = 0): DayPlan {
  const due = queue.filter((e) => e.due <= today);
  const notYet = queue.filter((e) => e.due > today);
  due.sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (a.queuedAt < b.queuedAt ? -1 : a.queuedAt > b.queuedAt ? 1 : 0) || (a.id < b.id ? -1 : 1));
  const room = Math.max(0, Math.min(limits.daily - sentToday, limits.monthly - sentThisMonth));
  const send = due.slice(0, room);
  const over = due.slice(room);
  const late: string[] = [];
  for (const e of send) {
    const d = daysLate(e.due, today);
    if (e.kind === 'monthly' && d > limits.lateAfterDays) late.push(`${today}: monthly email ${e.id} sent ${d} days late (due ${e.due})`);
  }
  for (const e of over) {
    const d = daysLate(e.due, today);
    if (e.kind === 'monthly' && d > limits.lateAfterDays) late.push(`${today}: monthly email ${e.id} still waiting, ${d} days late (due ${e.due})`);
  }
  const warnings = activeBuyers > PRO_PLAN_WARN_AT
    ? [`${today}: ${activeBuyers} active buyers, over ${PRO_PLAN_WARN_AT}. Time to move Resend to the Pro plan, or monthly emails will run late.`] : [];
  return { send, wait: [...over, ...notYet], late, warnings };
}

/**
 * The body of Resend's send call for one email (POST https://api.resend.com/emails). From, reply-to and the one-click
 * unsubscribe headers that Gmail and Apple Mail show as their own button. Built here, sent by the website.
 */
export function resendPayload(to: string, email: { subject: string; html: string; text: string }, unsubscribeUrl: string) {
  return {
    from: fromHeader(),
    to: [to],
    reply_to: EMAIL_CONFIG.replyTo,
    subject: email.subject,
    html: email.html,
    text: email.text,
    headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
