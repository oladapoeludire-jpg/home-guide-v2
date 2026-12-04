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
  mailingAddress: '14239 1 street, NorthWest, Calgary, Alberta T3P 1Y4',
  /** Resend free plan: 100 emails a day and 3,000 a month (resend.com/pricing). The queue never goes over either. */
  dailyLimit: 100,
  monthlyLimit: 3000,
  /** A monthly email still waiting, or sent, more than this many days after its date is written to the log. */
  lateAfterDays: 2,
} as const;

/**
 * Consent (Dapo 2026-12-04, review of 4d8ecf2). Monthly emails and weather alerts are part of what the buyer bought
 * (CASL s.6(6), delivering a product), so they're on for every buyer. Each still carries its own "Stop only these" link
 * and the full sender details. The one unticked box on the intake is only for news and offers (future products, picks
 * we recommend). The website stores the time, this wording and CONSENT_VERSION with each yes, as CASL asks.
 */
export const PLAN_EMAILS_ON_BY_DEFAULT = { monthly: true, alerts: true } as const;
export const CONSENT_TEXT = 'Email me news and offers from Dave Says Fix It, like new products and tools we recommend. I can unsubscribe anytime.';
export const CONSENT_VERSION = '2026-12-04b';
/** Over this many active buyers, the queue logs that it's time to move Resend to the Pro plan. */
export const PRO_PLAN_WARN_AT = 80;

/** "Dave Says Fix It <hello@davesaysfixit.com>" */
export const fromHeader = (c = EMAIL_CONFIG) => `${c.senderName} <${c.from}>`;
