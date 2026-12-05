# Writer 1: the PDF guide (plan)

Written 2026-12-02 after the engine golden plans were approved (8a30842); **built the same day** (`packages/writers/src/pdf/`), with Dapo's decisions below. It follows docs/architecture.md (Block 4) and the brief (CLAUDE.md, "What the customer gets"; old PRODUCT.md §3.1 and §10 for reference only).

**Decisions (Dapo, 2026-12-02):**
- **Mocks:** skipped at first; the approved mocks then arrived in `docs/mocks/` (Dapo, 2026-12-02), and they win over the brand file wherever they differ. Applied: `Sample-pdf-2.html` (the Start here page). There's no month mock, so month pages and After a storm reuse the same card style. `sale-page2.html` waits for the website step. `Phone-view.html` is the design of the phone plan page (Writer 5, [writer-plan-page.md](writer-plan-page.md)).
- **Checklist:** carry over the eight items, with sources for the safety ones. Done: `data/checklists.json`, plan format 1.2.0.
- **Month labels:** from climate dates only.
- **Page size:** US Letter for both countries.
- **Home-record pages:** left out; the Sheet tracks them.
- **Personal notes:** fixed lines for approval, in `data/notes.json` (status "draft"). No paid API.
- **QR codes:** a test address only (`https://davesaysfixit.test/g/sample/YYYY-MM`). No buyer PDFs until the site serves the month pages.

**Round 2 (Dapo's review of the Calgary sample, 2026-12-02):**
- Start here and the month pages are the standard and stay as they are. Every other page was brought up to them, in the style of the sales page mock (`docs/mocks/sale-page2.html`, read as the "sales-page.html" Dapo named).
- New page order: Cover, Start here, Know your home, What's coming, Your climate, Month by month, After a storm, If something goes wrong, Notes and credits.
- **Know your home** merges First five minutes and the checklist: one-time find, label and test cards (title, why, steps, time, who, a "Where it is" line), badge "DO ONCE, NOW". Gas is find and write down only; the card says not to turn it off as a test, since only a qualified professional should turn it back on. Data: `data/checklists.json` 2.0.0.
- **If something goes wrong:** gas or propane (word for word from `data/emergency.json`), burst pipe, CO alarm, fire, sparks or burning smell, as two-column cards, plus "Where things are" and "Who to call" write-in lines. A render test checks it prints on one page for the five golden homes and for the worst case (gas type "not sure", so gas and US propane both show; that case uses a tighter layout). Footer: "Print this page and keep it by your main water shutoff." Data: `data/emergency-steps.json` (new; burst pipe, CO, fire and sparks wording is new and **awaits Dapo's approval**). Fire: "Once you're safely outside at your meeting place, call 911" (no "don't call from inside", since Ready.gov says to call from the room if you can't get out). Fire sources: Ready.gov Home Fires, Ontario fire safety guidebook (escape planning). Sparks: NFPA, CPSC 513, ESA handbook.
- **What's coming:** fixed-height rows, alternating wall/cream shading, status pills (OK, WATCH, PLAN TO REPLACE, CHECK). Watch and Plan to replace say "Plan to replace around <year>–<year>. Start budgeting." (from install year plus typical life, never earlier than this year; "Past its typical life. Plan to replace soon. Start budgeting." when the range has passed). Estimated ages add "Estimated age. Check the label to be sure."
- **Your climate:** the local seasons on a year timeline (bars wrap over New Year; single dates are dots), risks as tiles; risks we couldn't confirm get a dashed tile marked "Not confirmed".
- **Cover:** yellow panel with a thick ink border and offset shadow, owner's name, place and home type in large type, an ink band, numbered "how to use" discs, and a QR code to the phone page (`<site>/g/<token>`; text line when there are no links).
- Larger body text on every page except Start here and the month pages.
- Greyscale: the test checks every text-on-background pair the renderer uses (`TEXT_PAIRS`), plus row shading and season bars against white. The cover, Know your home, What's coming, Your climate and If something goes wrong were also checked by eye in grey.
- Plan format 1.4.0 (since 2026-12-03; 1.3.0 before), engine 0.7.0 (0.6.0 before).

**Build notes:**
- Samples: `npm run pdf-samples` writes `samples/pdf/calgary-house.pdf` and `toronto-condo.pdf`.
- Page numbers work: the footer is a fixed View, and the page-number Text takes no style of its own (with a style, react-pdf drew nothing).
- Look now follows the mock: top bar ("DAVE SAYS FIX IT" and the home line), uppercase Anton titles, task cards with a badge and Do by / Time / Who / Cost, a cream note, and a footer per page. Ink is the mock's `#2A2019`.
- "How to use this guide" moved to the cover, so the five Start here cards fit on one page.
- **For Dapo to approve:** the card safety line "Safety: a safety job. Do it first." is my wording; the mock's safety line is task-specific text we don't have in the plan.
- Task links ("Watch") stay hidden until `task_url` is filled.

---

## 1. What it reads, what it writes

- **Reads:** one plan (plan format 1.x, `packages/plan`), and nothing from `data/`. It refuses any plan with another major version (`assertPlanVersion`).
- **Two small extra inputs, which aren't data:**
  - **notes:** the stored personal notes, a welcome line and one line per month. Until the paid Claude API is approved, it uses fixed fallback lines.
  - **links:** the buyer's private link and the site address, used for the QR codes (§6). When they're missing, the PDF still builds, and the QR boxes show a short text line instead.
- **Writes:** one PDF file.
- **Pure apart from the final render:** the writer turns the plan into a *document model* (a plain list of pages and blocks), then renders that model to PDF. The model step has no clock, network or randomness, so the same plan always gives the same model, and tests can check it as a golden file.

## 2. Tool (recommendation)

**@react-pdf/renderer** (MIT, v4.9.2) to draw the PDF, and **qrcode** (MIT, v1.5.4) for the QR codes.

- Both are free npm packages with no paid service behind them.
- It runs inside a normal Vercel Node function, with no headless browser. That's what the architecture plan asked for, and Dapo approved it.
- It embeds our own fonts: Anton and Nunito are both under the SIL Open Font License, so they can go in a paid PDF.
- It supports SVG, so QR codes and icons stay sharp in print. The layout model is flexbox, written in TypeScript like the rest of the code.

**The alternative:** Chromium printing the HTML mocks (`puppeteer-core` with `@sparticuz/chromium`).
- **For:** it would copy the mocks' CSS exactly.
- **Against:** it's a 50 MB+ browser, with slow cold starts on Vercel (several seconds) and more ways to fail.
- **Recommendation:** keep it as a fallback, only if the mocks use CSS that react-pdf can't draw.

**Targets:** under 2 MB per PDF and under 10 seconds to build on Vercel. A test checks both on the five golden plans.

## 3. Look

- **Pages:** white pages, US Letter (open question 4), wide margins so it prints on any home printer.
- **Fonts:** **Anton** for page titles and month names (the channel's cover font). **Nunito** for everything else: 600 for labels, 800 for task titles and key words, sentence case and never all caps (the channel's rule).
- **Colours**, from the channel's brand file:

| Use | Colour |
|---|---|
| Text and lines | ink `#2A2019` (mock) |
| Done, OK, checks | green `#2E9E5B` |
| Small highlights (step numbers, the month tab) | yellow `#FFD23F` |
| **Overdue only** (catch-ups) | orange `#E8532E` (Dapo) |

- **Greyscale-safe:** nothing relies on colour alone.
  - Every status is printed as a word ("OK", "Watch", "Plan to replace", "Overdue").
  - Safety tasks carry a printed mark (★ plus the word "Safety").
  - Overdue rows also say "Catch-up", with a heavier outline.
  - A test turns each colour pair to grey and checks the text contrast (§8).

## 4. Page order and content

All text comes from the plan, in Canadian English. Dates read like "Mar 6, 2027"; the plan's units decide CAD or USD.

| # | Page | Content | Plan fields |
|---|---|---|---|
> The table below is the first plan. Round 2 (above) changed the order and merged pages 5 and 6 into Know your home, with If something goes wrong after After a storm.

| 1 | **Cover** | "Your home maintenance guide", the first name, the City line ("near Calgary, AB"), home type and year built, "Plan made Mar 1, 2027". | `home.first_name`, `home.place_name`, `home.home_type`, `home.year_built`, `meta.as_of` |
| 2 | **Start here** | **Next 30 days**: at most 5 lines (rule below). A short "how to use this guide" (calendar file, Sheet, monthly emails). The welcome note. | `tasks` (dates, catch-ups, priority, safety), notes |
| 3 | **What's coming** | One row per system: year installed (with "estimated" where it is), typical life, status word, replacement cost range or the "Costs vary widely" note, and the find-the-real-age tip on estimated rows. Footnote: costs are rough ranges, not quotes. | `systems` |
| 4 | **Your climate** | The climate risks that apply, in plain words. The ones we couldn't confirm ("We couldn't confirm wildfire risk here, so wildfire tasks are included"). Key local dates: last and first frost (or "frost is rare here"), heating and cooling seasons, snowmelt, leaf drop, hurricane season. | `climate` |
| 5 | **First five minutes** | Each shutoff: how, where to look, and a box to write where it is. Who to call, with blank lines (911 pre-filled). The trades list. | `emergency` |
| 6 | **First 90 days** (owned under a year) or **Catch-up checklist** | One-time checklist items with minutes and a short note. **Needs a new plan section first** (§7, open question 2). | `checklist` (new) |
| 7+ | **Month by month** | Twelve months, starting with the purchase month. One month per page, continuing onto a second page when busy (old rule). See §5. | `tasks`, `climate.dates` |
| last | **After a storm** | The after-storm items, grouped under their trigger ("When a freeze warning is issued", "After a flood", "After heavy snow"). Each has its short how-to and the safety mark. | `after_storm` |
| back | **Credits** | GeoNames (CC BY 4.0, "names have been shortened"), the Forest Service termite credit (US), and "costs are rough ranges". | `credits` |

### Next 30 days rule (engine-spec §7.1, approved 2026-12-02)

1. Take tasks with a date, or a catch-up date, from `as_of` to `as_of` + 30 days.
2. Order them: overdue (catch-ups) first, then priority (highest first). Ties go to safety tasks, then the earlier date, then the title.
3. **One line for the two alarm tasks** (Dapo 2026-12-02): when `alarm-coverage-check` and `alarm-test-monthly` fall on the same date, show "Check you have enough smoke and CO alarms, and test them" as one line, taking one slot.
4. Show at most 5 lines.

## 5. Month pages

- **Heading:** the month name in Anton, with a **local events** line built from the plan's climate dates that fall in that month, for example:
  - "Snowmelt around Apr 17"
  - "Last frost around May 19"
  - "Heating season starts around Sep 22"
  - "Hurricane season starts Jun 1"
  - "Hail season starts May 1"

  Where no climate date falls in the month, the line is left out. The wording list is in open question 3.
- **Body:**
  - Each task due that month, in plan order: title, why (one line), the short how-to (or the full steps), minutes, DIY or Pro, cost, and the safety mark.
  - Catch-ups come first, in orange, marked "Catch-up".
  - Every-30-days tasks go in one small "Every month" box at the top, not repeated as rows.
  - The month's personal note goes under the heading.
- **One QR code per month page** (§6), with the text "Scan for this month's tasks and videos".
- **Overflow:** a busy month continues onto a second page with "(continued)". There's no overflow guessing: react-pdf measures the text, and a test checks that nothing is clipped.

## 6. QR codes and task links before the website exists

- **What a QR code holds:** one URL per month page, pointing at the buyer's private month page on the davesaysfixit site, for example `https://<site>/g/<buyer-token>/2027-04`.
  - The writer gets `<site>` and `<buyer-token>` as its `links` input. The engine doesn't know them, so the plan stays the same for everyone with the same answers.
- **Before the website exists:** the writer is built and tested with a test site address. Real PDFs aren't sent to buyers until the site serves those pages, so no live PDF ever has a dead QR code.
  - If `links` is missing, the QR box shows "Your monthly page link comes by email" instead of a code.
- **Task links:** the plan already has `task_url` (null today; the worksheet spec hides the column until task pages exist).
  - When the task pages go live, the engine fills `task_url` from one site address in the data. The PDF then prints a short link under each task title.
  - Until then, no task links are printed.
- **QR settings:** error correction level M, at least 2.5 cm square, with a quiet zone. Drawn as SVG.
  - A test decodes every QR in the document model with a free decoder (`jsqr`, Apache-2.0) and checks the URL.

## 7. What has to exist before building

1. **A checklist section in the plan** (plan format 1.2.0, a minor change). It needs a data file of First 90 days / Catch-up items and an engine step to pick them by the answers.
   - The old project's `data/checklist.json` (data only) has eight items with conditions: water shutoff, panel labels, furnace switch and gas shutoff, water heater breaker, model numbers, new-home warranty (Alberta), condo bylaws, and a CO alarm on every sleeping level.
   - Some are safety items, so they'd need sources like the tasks have (open question 2).
2. **Month notes and the welcome note:** fixed fallback lines in a data file, until the paid API is approved.
3. **The fonts** (Anton, Nunito TTF files) added to the repo with their licence files.

## 8. Tests

- **Document model golden files:** one per golden plan, compared byte for byte, like the engine's golden plans.
- **Page order and headings** for the five homes, including First 90 days for an under-one-year owner and Catch-up otherwise.
- **Next 30 days:** at most 5 lines, overdue first, safety ties first, and the alarm merge (same date → one line; different dates → two lines).
- **Reads only the plan:** the writer package doesn't import the core package or read `data/` (the boundary test in the architecture plan).
- **Refuses** a plan with another major version.
- **Render smoke test:** each golden plan renders to a PDF under 2 MB within the time target. Text extraction finds every task title once per occurrence, and no block is clipped.
- **QR:** one per month page, each decodes to the expected URL; none when `links` is missing.
- **Greyscale contrast:** every text and background pair, turned to grey, keeps at least 4.5:1 contrast.

## 9. Open questions for Dapo

1. **The mocks.** Where are `pdf-sample.html` and `month-sample.html`? They're not on the Mac or in the project library. Can you drop them in the project, or give me their path? Until then, the look follows the channel brand file.
2. **First 90 days / Catch-up checklist.** Should I carry over the old project's eight items (data only, rewritten in our style), add sources for the safety ones as we did for tasks, and add the plan section (format 1.2.0)? Recommendation: yes.
3. **Local events on month pages.** I recommend building them only from the plan's climate dates (frost, seasons, snowmelt, leaf drop, hail, hurricane and wildfire season starts), worded as above. The old project had hand-written notes for Calgary only.
4. **Page size.** I recommend US Letter for both countries, since Canada uses Letter too. OK?
5. **QR codes before the site.** I recommend holding buyer PDFs until the site serves the month pages, and using a test site address in the meantime. Or would you rather ship without QR codes and add them later?
6. **The brief's fill-in home record pages** (model numbers, shutoffs, contractors, service log). Your page order leaves them out, and the Sheet has them. I recommend leaving them out of the PDF. OK?
7. **Personal notes.** Until the paid API is approved, should I write a fixed welcome line and twelve generic month lines for you to approve? Recommendation: yes, with no numbers in them, as the notes rule says.
