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
  mailingAddress: '14239 1St NorthWest, Calgary',
  /** Resend free plan: 100 emails a day and 3,000 a month (resend.com/pricing). The queue never goes over either. */
  dailyLimit: 100,
  monthlyLimit: 3000,
  /** A monthly email still waiting, or sent, more than this many days after its date is written to the log. */
  lateAfterDays: 2,
} as const;

/**
 * The one consent box on the intake (unticked by default). The website stores the time, this wording and CONSENT_VERSION
 * with each yes, as CASL asks. Ticking it allows monthly emails, and weather alerts once they launch.
 */
export const CONSENT_TEXT = 'Email me my home jobs each month, and weather alerts for my area when they launch. I can unsubscribe anytime.';
export const CONSENT_VERSION = '2026-12-04';

/** "Dave Says Fix It <hello@davesaysfixit.com>" */
export const fromHeader = (c = EMAIL_CONFIG) => `${c.senderName} <${c.from}>`;
