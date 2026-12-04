# Launch checklist

Things that must be true before the website takes its first real order. Add to it as we go.

## Sales page and terms

- [ ] **Monthly reminder emails are included in the plan.** The sales page and the terms must both say so, for example: "Your plan includes a short reminder email on the 1st of each month with your top jobs. You can stop them anytime." (Dapo's review of 8b8fa29, 2026-12-04.) This is what lets them be on by default as part of what was bought (CASL s.6(6)).
- [ ] The terms say monthly reminders never carry offers or promotions, and that news and offers come only with the separate box.
- [ ] Weather alerts aren't promised until they launch. When they do, add them to the sales page and terms before the launch email goes out (docs/writer-email.md §9).

## Email

- [ ] Forwarding set up for hello@davesaysfixit.com (Dapo).
- [ ] The news and offers box on the form after checkout is never ticked by default, and stores the time, the exact wording and the form version (`CONSENT_TEXT`, `CONSENT_VERSION`).
- [ ] The Email preferences page is live at `<plan page>/email-preferences` and linked from the plan page (docs/writer-email.md §8).
- [ ] Unsubscribe and "Stop only these" links work in one click and keep working for 60 days.
