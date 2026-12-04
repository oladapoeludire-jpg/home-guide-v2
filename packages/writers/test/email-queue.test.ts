// Email setup and send queue (Dapo, 2026-12-04). Nothing is sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planDay, resendPayload, EMAIL_CONFIG, CONSENT_TEXT, CONSENT_VERSION, SENDER, fromHeader, PLAN_EMAILS_ON_BY_DEFAULT, PRO_PLAN_WARN_AT, type QueuedEmail } from '../src/email/index.ts';

const q = (id: string, kind: QueuedEmail['kind'], due: string, queuedAt = `${due}T08:00:00Z`): QueuedEmail => ({ id, kind, to: `${id}@example.com`, due, queuedAt });

test('setup: sender, reply-to and footer address come from one config', () => {
  assert.equal(fromHeader(), 'Dave Says Fix It <hello@davesaysfixit.com>');
  assert.equal(EMAIL_CONFIG.replyTo, 'help@davesaysfixit.com');
  assert.equal(SENDER.name, 'Dave Says Fix It');
  assert.equal(SENDER.helpEmail, EMAIL_CONFIG.replyTo);
  assert.equal(SENDER.mailingAddress, EMAIL_CONFIG.mailingAddress);
  assert.equal(EMAIL_CONFIG.mailingAddress, '14239 1 St NW, Calgary AB T3P 1Y4');
  // Monthly reminders are part of the plan and on; alerts are off until they launch; the box is only for news and
  // offers, never ticked by default (Dapo 2026-12-04).
  assert.deepEqual(PLAN_EMAILS_ON_BY_DEFAULT, { monthly: true, alerts: false });
  assert.equal(CONSENT_TEXT, 'Email me first looks at new tools and deals from Dave Says Fix It. I can unsubscribe anytime.');
  assert.equal(CONSENT_VERSION, '2026-12-04c');
  assert.ok(!/month|alert/i.test(CONSENT_TEXT), 'the box is not about plan emails');
  assert.equal(EMAIL_CONFIG.dailyLimit, 100);
});

test('queue: at most 100 a day, welcome emails first, the rest roll to the next day', () => {
  const monthly = Array.from({ length: 120 }, (_, i) => q(`m${String(i).padStart(3, '0')}`, 'monthly', '2027-04-01'));
  const welcome = Array.from({ length: 5 }, (_, i) => q(`w${i}`, 'welcome', '2027-04-01', '2027-04-01T09:00:00Z'));
  const day1 = planDay([...monthly, ...welcome], '2027-04-01');
  assert.equal(day1.send.length, 100);
  assert.deepEqual(day1.send.slice(0, 5).map((e) => e.kind), Array(5).fill('welcome'));
  assert.equal(day1.wait.length, 25);
  assert.deepEqual(day1.late, []);
  // Next day: a new welcome still jumps ahead of yesterday's leftovers.
  const day2 = planDay([...day1.wait, q('w9', 'welcome', '2027-04-02')], '2027-04-02');
  assert.equal(day2.send[0].id, 'w9');
  assert.equal(day2.send.length, 26);
  assert.equal(day2.wait.length, 0);
});

test('queue: counts what already went out today and this month; not-yet-due emails wait', () => {
  const all = [q('a', 'monthly', '2027-04-01'), q('b', 'monthly', '2027-04-01'), q('c', 'monthly', '2027-05-01')];
  const p = planDay(all, '2027-04-01', 99);
  assert.deepEqual(p.send.map((e) => e.id), ['a']);
  assert.deepEqual(p.wait.map((e) => e.id), ['b', 'c']);
  assert.equal(planDay(all, '2027-04-01', 0, EMAIL_CONFIG.monthlyLimit).send.length, 0, 'never over the monthly limit');
});

test('queue: a monthly email more than 2 days late is logged, sent or still waiting', () => {
  const backlog = Array.from({ length: 101 }, (_, i) => q(`m${String(i).padStart(3, '0')}`, 'monthly', '2027-04-01'));
  assert.deepEqual(planDay(backlog, '2027-04-03').late, [], 'two days late is not logged');
  const p = planDay(backlog, '2027-04-04');
  assert.equal(p.late.length, 101);
  assert.match(p.late[0], /^2027-04-04: monthly email m000 sent 3 days late \(due 2027-04-01\)$/);
  assert.match(p.late[100], /still waiting, 3 days late/);
  assert.deepEqual(planDay([q('w', 'welcome', '2027-04-01')], '2027-04-09').late, [], 'only monthly emails are logged');
});

test('queue: a warning once active buyers pass 80 (time for the Pro plan)', () => {
  assert.equal(PRO_PLAN_WARN_AT, 80);
  assert.deepEqual(planDay([], '2027-04-01', 0, 0, undefined, 80).warnings, []);
  const w = planDay([], '2027-04-01', 0, 0, undefined, 81).warnings;
  assert.equal(w.length, 1);
  assert.match(w[0], /81 active buyers, over 80\. Time to move Resend to the Pro plan/);
});

test('Resend payload: from, reply-to and one-click unsubscribe headers', () => {
  const r = resendPayload('dana@example.com', { subject: 'S', html: '<p>h</p>', text: 't' }, 'https://davesaysfixit.com/u/tok?all=1');
  assert.equal(r.from, 'Dave Says Fix It <hello@davesaysfixit.com>');
  assert.equal(r.reply_to, 'help@davesaysfixit.com');
  assert.deepEqual(r.to, ['dana@example.com']);
  assert.equal(r.headers['List-Unsubscribe'], '<https://davesaysfixit.com/u/tok?all=1>');
  assert.equal(r.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
});
