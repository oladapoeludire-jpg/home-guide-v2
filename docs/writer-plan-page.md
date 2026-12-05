# Writer 5: the phone plan page (plan, 2026-12-04)

Dapo's brief (review of a190cda): each buyer's private page at `/g/<token>`, opened from the PDF's QR codes, the welcome email and the monthly emails. It's mobile first, with no login and no "mark done" at launch. The design is `docs/mocks/Phone-view.html` (the approved phone mock; the brief calls it plan-mobile) in the PDF's brand.

## What it reads, what it makes

`planPage(plan, notes, links, { today, month? })` returns one HTML string, `packages/writers/src/page/index.ts`. Like the other writers it reads only the plan, `data/notes.json` and the links passed in. It's pure: the date comes in as `today`, so the same inputs always give the same page.

- **`links`:** site, token, pdf, sheetCopy, xlsx, ics, optional preferences page and optional `videos` (ids with a Dave video), the same shape as the emails' links.
- **`today`:** the date the page is opened. The website passes it in. "This month" and Start here count from it, kept inside the plan's 12 months.
- **`month`:** set when the page is opened at `/g/<token>/YYYY-MM` (QR codes and email links). That month opens, and a "Jump to April 2027" link sits under the header, so a page with no JavaScript still lands there in one tap.

## Sections, in order

1. **Header:** "Sam's home plan" (or "Your home plan"), then "near Calgary, AB · Detached house, built 1980–99". Three tool buttons from the mock, linking to the PDF, the calendar file and the tracker section.
2. **Start here:** the PDF's next-30-days list (`next30`, counted from `today`), overdue first. One card per job. With fewer than five jobs the lead drops "five"; with none it says "Nothing is due in the next 30 days. Keep up with the monthly checks."
3. **This month:** today's month, whichever month the link opened. The month note, then each dated job, then the "Every month" jobs, each as a card.
4. **Month by month:** all 12 months as `<details>`, closed except the opened month (today's month when the link has none). Each has `id="month-YYYY-MM"`. Today's month points up to the This month section, so no job appears twice. Each month lists its local events and month note.
5. **Know your home**, **What's coming**, **After a storm** and **If something goes wrong:** built from the PDF's own page model (`buildPdfModel`), so the wording, the gas and propane rules and the safety text are the PDF's exactly.
6. **Your files** (`id="files"`; the tracker part is `id="tracker"`, where the emails' "Add it to your Service log" links land):
   - the PDF;
   - the tracker, with Open in Google Sheets and Download for Excel;
   - the calendar file, with the emails' Apple and Google lines, including the Google notifications line.
7. **Footer:** the help email, the Email preferences link, credits (GeoNames from the plan) and the plan line (date, engine, data version).

## Job cards

- **Format:** a `<details>` card, as in the mock. The summary is the title, a badge (PAST ITS USUAL DATE, MONTHLY, THIS MONTH, YEARLY…), a SAFETY tag, "Do by", the time and who.
- **Inside:** the "why", then **the full steps** (`how`) from the plan. The PDF prints the short steps to save paper. The phone has room, and both texts come from the plan unchanged.
- **Links:** "See how to do it" only when the task has a task page (`task_url`), or "Watch Dave do it" when the id is in `links.videos`. Task pages don't exist yet, so the samples show neither.
- **No cost line:** the plan has no task costs (C1). What's coming keeps its sourced replacement costs.
- **Anchors:** each task has one `id` (its task id), so `…/YYYY-MM#task-id` lands on it. The id is on its card in the opened month (or this month), else on its first card in Month by month. Monthly jobs carry it in This month; one that's out of season this month gets its card (with the id) in the first month it's in season. After-storm and Know your home jobs carry it on their own cards. Start here cards have none. A test checks every id is unique and every plan task has one.

## Rules

- **Same wording as the PDF.** Nothing is rewritten. Labels new to the page (section names, "Jump to", "Your files") are plain and make no claims.
- **Nothing promotional.** Every link goes to the buyer's own files, plan pages, task pages, Dave's videos or the help email.
- **Private:**
  - `<meta name="robots" content="noindex, nofollow">` and `<meta name="referrer" content="no-referrer">`, so the token isn't passed to other sites;
  - no tracking scripts and no external requests (no web fonts, no images);
  - the buyer's email is never shown (the plan doesn't hold it, and a test checks for any address other than help@).
- **No JavaScript needed to read.** Months and cards are native `<details>`. One small inline script opens the closed month or card that holds a `#task-id` link.

## Speed and access

- **One file:** HTML with inline CSS and no images. The brand is text (DAVE SAYS FIX IT, as in the mock), so there's no logo file to load. Fonts are system stand-ins: Impact or Arial Narrow for Anton, the system sans for Nunito. Web fonts would add two requests and slow the first paint.
- **Sizes:** readable at 375 px, with a 640 px column centred on wider screens. Every summary, button and footer link is at least 44 px tall.
- **Contrast:** colours come only from the PDF's `COLOURS`. Every text pair passes WCAG AA at 4.5:1 (`PAGE_TEXT_PAIRS`, tested). The alert orange is only a border on the phone, because ink on it is 4.3:1, which small badge text doesn't pass.

## Checks and samples

- **Tests (`packages/writers/test/page.test.ts`):**
  - section order and ids;
  - month anchors for all 12 months;
  - task ids unique, and every task reachable;
  - safety text identical to the plan;
  - no address but help@;
  - noindex, and no `<script src>`, `<img>` or external CSS;
  - the gas and propane cards match the PDF model;
  - CSS tap-target and contrast rules.
- **Sweep:**
  - the page's text joins the climate-fit and home-fit wording checks;
  - its links must be the buyer's files, plan pages, task pages, videos or help@;
  - every monthly email link `#task-id` must exist on the page opened at that month;
  - ids are unique, every `#` link lands, every job on a month has an anchor, and every job title on the page is one the plan has;
  - no image, outside script or stylesheet, noindex present, and no address but help@.
  - The sweep found one gap that was already in the PDF: jobs due in the last days of a plan year that starts mid-month are on no month page (C24 in [after-launch.md](after-launch.md)).
- **Samples:** `samples/plan-page/{calgary-house,miami-house,toronto-condo}.html`, opened on each plan's start date, with screenshots at 375 px and 1024 px (`npm run plan-page-samples`; headless Chrome won't open a window under 500 px, so the 375 px shot is the page in a 375 px frame).

## Open for later

- **Route:** the website's route serves this HTML at `/g/<token>` and `/g/<token>/YYYY-MM`. It passes today's date in the buyer's province or state (from the plan).
- **Task pages and videos:** the links appear by themselves once `task_url` and `videos` are filled.
