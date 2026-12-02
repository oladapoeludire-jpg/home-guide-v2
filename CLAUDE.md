# Home Maintenance Guide v2

## Project
A personalized home maintenance guide sold from Dave Says Fix It videos. Founding price $19, then about $29. Covers Canada and the US.

## Customer flow
Bio link -> sales page on the davesaysfixit domain -> Stripe checkout -> 2-minute form -> download page + email within seconds.

## What the customer gets
- Personalized PDF: the next 30 days, month by month, first-five-minutes emergency steps, and a "what's coming" forecast for roof, furnace and water heater.
- A yearly-repeating calendar file.
- A Google Sheet plus an Excel download: tasks listed once with a last-done date, an automatic next-due date and colour status; a printable one-page Emergency tab; a service log; contractors.
- Monthly emails.

## Engine
Answers + postal-code climate -> matching tasks with dates -> one plan -> writers for the PDF, calendar, Sheet/Excel and emails.

## Data
- The task list lives as a file in the code (data/tasks/), not in Supabase.
- Supabase holds orders, answers, plans, the email schedule and Dave video links.
- data/raw/ holds read-only originals from the old guide project. Never edit them. Fixes go in data/tasks/.

## Stack
Vercel, Supabase (the Dave project), Stripe, Resend.

## Blocks (docs/architecture.md)
- Data (data/) -> Engine (packages/core, pure: no network, clock, randomness or Claude) -> Plan (packages/plan, versioned) -> Writers (plan only; Claude API only here, for short notes) -> Website.
- data/ and scripts/climate/ never move. Run `npm test` and `npm run validate` before committing data or engine changes.

## Working rules
- Dapo directs, Claude builds. One step at a time.
- Fresh code only. Do not copy code from the old guide project.
- data/raw/ is read-only.
- Code decides tasks, dates and counts. Never hand-write them.
- No secrets in the repo.
- Never call a paid API without asking Dapo first.
- Canadian English in everything written.
