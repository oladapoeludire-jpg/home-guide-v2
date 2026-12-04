// Email setup (Dapo, 2026-12-04). One place for the sender, the footer address, the consent wording and the free-plan
// sending limits, so each can be swapped later (for example the street address for a mailbox address) in one edit.
// Nothing here sends anything: the website reads these when it sends through Resend.

export const EMAIL_CONFIG = {
  /** The name buyers see in their inbox. */
  senderName: 'Dave Says Fix It',
  /** From address, on the verified davesaysfixit.com domain. Forward it to a real inbox so stray replies and bounces are seen. */
  from: 'hello@davesaysfixit.com',
  /** Replies go here. Also the "another way to reach us" address in every footer (CASL). */
  replyTo: 'help@davesaysfixit.com',
  /** The postal address in every footer (CASL and CAN-SPAM). Swap for a mailbox address here when there is one. */
  mailingAddress: '14239 1 St NW, Calgary AB T3P 1Y4',
  /** Resend free plan: 100 emails a day and 3,000 a month (resend.com/pricing). The queue never goes over either. */
  dailyLimit: 100,
  monthlyLimit: 3000,
  /** A monthly email still waiting, or sent, more than this many days after its date is written to the log. */
  lateAfterDays: 2,
} as const;

/**
 * Consent (Dapo 2026-12-04, review of 8b8fa29).
 * - Monthly reminder emails are part of the plan (CASL s.6(6), delivering what was bought): on for every buyer, with a
 *   Stop link in each. They stay purely reminders: no offers, promotions or product mentions.
 * - Weather alerts are off for everyone until alerts launch. The launch email (docs/writer-email.md §9) turns them on,
 *   with a clear Stop link.
 * - News and offers: a separate box on the form after checkout, never ticked by default. When it's ticked, the website
 *   stores the time, CONSENT_TEXT exactly as shown and CONSENT_VERSION (the form version), as CASL asks.
 */
export const PLAN_EMAILS_ON_BY_DEFAULT = { monthly: true, alerts: false } as const;
export const CONSENT_TEXT = 'Email me first looks at new tools and deals from Dave Says Fix It. I can unsubscribe anytime.';
/** The form version stored with each yes. Change it whenever the box wording or the form around it changes. */
export const CONSENT_VERSION = '2026-12-04c';
/** Over this many active buyers, the queue logs that it's time to move Resend to the Pro plan. */
export const PRO_PLAN_WARN_AT = 80;

/** "Dave Says Fix It <hello@davesaysfixit.com>" */
export const fromHeader = (c = EMAIL_CONFIG) => `${c.senderName} <${c.from}>`;
