# Architecture: how home-guide-v2 is organised

Plan only. Nothing has been moved or built. Written 2026-11-30 from what is in the repo at f9a79c2.

This splits the project into six blocks with one-way connections between them. Each block has a short list of what it may read and what it must never touch. Where something isn't decided, it's listed under [Open questions](#open-questions-for-dapo) with my recommendation; nothing below assumes an answer to those.

---

## The blocks at a glance

```
          Build tools (scripts/)
     climate, place names, data packing
                    │ write
                    ▼
   ┌──────────── Data (data/) ────────────┐
   │ tasks · climate lookup · lifespans   │
   │ costs · place names · emergency rows │   checked by the data validator
   │ vocabulary (intake keys, labels)     │
   └──────────────────┬───────────────────┘
                      │ read only
   form answers ──▶ Engine ◀── as-of date
                      │
                      ▼
               Plan (versioned schema)
                      │ read only
       ┌──────┬───────┼────────┬─────────┐
      PDF   Phone   Calendar  Sheet /   Emails      ← Writers (Claude API only here,
            page    file      Excel                   for short notes)
                      │
                      ▼
       Website: sales page, checkout, form, download page, task pages, buyer links
```

**Arrows only go down.** The engine never calls a writer. A writer never reads Data. Build tools never run in the product, and the product never runs a build tool.

**The core package** is Data + Engine + the Plan format, published as its own package (see [The core package](#the-core-package)). A future Sustane app or API would install that package and get exactly the same plans as the website does.

---

## Block 1: Data

Read-only files. The engine reads them; nothing in the product writes to them. Build tools and hand edits (reviewed and committed) are the only ways they change.

### What the engine reads

| File | What it holds | Status today |
|---|---|---|
| `data/tasks/*.json` | 170 tasks in 10 category files: text, how-to steps (30 steps have an `if` rule), timing, conditions, climate rules, cost, priority, safety, sources | Exists. Ready, apart from the vocabulary gaps below. |
| `data/climate/lookup.json` | 36,330 places (1,643 FSAs, 33,791 ZCTAs, 896 ZIP3 fallbacks): 16 flags, 13 dates, confidence, "estimated" mark, in the short string format. `version: step8b` | Exists. Ready. |
| `data/systems.json` | 14 systems: typical life, life text, status rule, tips, sources | Exists. Ready. |
| `data/costs/whats-coming-sources.json` | What's coming replacement-cost ranges. `pdf_low`, `pdf_high` and `pdf_note` are what the PDF shows | Exists, but it's a sources report, not an engine file. See open question 6. |
| `data/places.json` | Short place name per postal code ("near Calgary, AB"), with the province or state fallback | **[new]** Only the raw GeoNames files exist, outside the repo, in `~/home-guide-climate-raw/geonames/`. A build tool makes this file (see Block 6). |
| `data/emergency.json` | Shutoff rows, "who to call" rows and contractor trades, each with its "shows when" rule and sources S1–S10 in the house source format | **[new]** The rows and sources exist only as prose and tables in [worksheet-spec.md](worksheet-spec.md). |
| `data/vocab.json` | Every intake key and its allowed values, safe defaults, derived keys (how `has_forced_air`, `has_gas` and the like are worked out), category labels ("Heating & cooling"), province and state codes | **[new]** Today the key list is only in `data/raw/old-reference/conditions.json` (read-only, old project) and [intake-stage1.md](intake-stage1.md). Category labels exist only in the old project. |

### What stays in `data/` but the engine never reads

| Path | Why it's kept |
|---|---|
| `data/raw/` | Read-only originals from the old project. Never edited. |
| `data/review/` | Step reports and decision records. History, not product data. |
| `data/schema/source.schema.json` | The house source format. The validator reads it; the engine doesn't. |
| `data/costs/lifespan-sources.json` | Evidence behind `data/systems.json`. |
| `data/climate/provenance.jsonl.gz`, `points_override.json`, `SUMMARY-COVERAGE.md`, `pilot.json` | Climate build inputs, evidence and coverage. `pilot.json` is a tidy candidate (see below). |

### Rule: `data/` doesn't move

`scripts/climate/full/build_full.py` finds the repo as `Path(__file__).parents[3]` and writes `data/climate/lookup.json`. `fix_step8.py` and `pop_points.py` write to the same folder, and the report scripts read old versions of these files from git history by path. Moving `data/` or `scripts/climate/` would break the climate build. So `data/` stays exactly where it is, and the core package gets its copy of the data by packing it (see [The core package](#the-core-package)).

### The data validator

Today `scripts/validate.mjs` checks task sources only. The full validator adds:

- **Tasks:** every field present with the right type. Ids are unique. `frequency` is one of the six values, and `every_years` is set exactly when it's `every_n_years`.
- **Condition keys and values** (including `!` negation, `|` "any of" and comma lists) are all in `data/vocab.json`, in `conditions`, in timing `if` rules and in how-step `if` rules.
- **Timing anchors** are in the lookup's `date_names` (or `flexible`), seasons are one of `heating`, `cooling`, `humid` or `year`, and `after` events come from a fixed list.
- **Climate flags:** everything in `climate_requires` and `climate_boost` is in the lookup's `flag_names`.
- **Climate lookup:** every entry is the right length, with flags in `1/0/?`, dates as real MMDD or `????`, a confidence of `n`, `l` or `f`, and an optional `e`. Keys are FSA, 5-digit ZCTA or 3-digit ZIP shapes.
- **Systems:** life low ≤ high, `status_text` exactly when there's no figure, and every condition key in the vocabulary.
- **Costs:** every engine-read range has low ≤ high and a currency, or a "Costs vary widely" note instead.
- **Places:** every lookup key has a place name or a province/state fallback, and no name is left with brackets.
- **Emergency:** every row has at least one source matching the source schema, and every "shows when" key is in the vocabulary.
- **Sources:** everything `validate.mjs` checks now.
- **Failure rules:** errors stop the build. Warnings (such as tasks with zero verified sources) are printed, not failed, as today.

---

## Block 2: Engine

**In:** form answers, the data, and an as-of date. **Out:** one plan.

### Rules

- **Pure code.** No network, no Claude API, no randomness, no files, no database. Loading the data files is done by a thin loader outside the engine function, so the engine itself is `buildPlan(answers, data, asOf) → plan`.
- **No clock.** "Today" is the `asOf` input (the order date, or a fixed date in tests). The engine never reads the system date. That is what makes "same answers give the same plan" true on any day, not just on the day of purchase.
- **Stable order everywhere.** Any sort ends with the task id as the tie-breaker, so file order and object key order never change the result.
- **Dates are calendar dates** (`YYYY-MM-DD`) with no time or time zone.
- **Fails loudly.** An unknown answer value or postal code returns a clear error, never a half-built plan. The form has to stop bad input first; the engine is the second check.

### What it does (order of steps)

1. **Check and fill the answers.** Validate them against the answers schema, apply the safe defaults from `data/vocab.json` ("not sure" home type means detached, flood "not sure" means yes, and so on) and work out the derived keys (`has_gas`, `has_forced_air`, `fuel_burning_heat`, `has_co_source`, `country`).
2. **Climate.** Look up the postal code (FSA, then ZCTA, then ZIP3 fallback), decode the flags and dates, and set the flood flag from the answer, not the lookup.
3. **Tasks.** Pick the tasks whose conditions and climate rules match. Resolve the how-step `if` rules. Apply `climate_boost` to priority.
4. **Dates.** Schedule each task from its anchor and offset, or its season window. Saturdays, levelling, catch-ups and the First 90 days start belong in a separate engine spec; this plan doesn't settle them.
5. **Systems.** Build the My home and What's coming rows: plan year, source, life, status as of `asOf`, "watch at least", and cost range.
6. **Emergency and contractors.** Pick the rows whose "shows when" rules match.
7. **Place name and units.** Look up the place name. Set currency (CAD or USD) and temperature unit (°C or °F) from the postal code's shape.
8. **Stamp the plan** with its schema version, the engine version, the data version and the `asOf` date.

### Language

I recommend TypeScript for the engine, the plan format and the writers (open question 1). The website runs on Vercel, the validator is already Node, and a future app or API can use the same package. Python stays where it is, for build tools only.

---

## Block 3: Plan format

One fixed schema between the engine and everything else. It's a JSON Schema file (`plan.schema.json`) with matching TypeScript types and a `validatePlan()` check. The engine's output is checked against it in every test, and every writer checks it before reading.

### The plan must be self-contained

Writers never see Data. So everything a writer shows has to be in the plan already: resolved text, not task ids to look up.

| Section | Holds |
|---|---|
| `meta` | `plan_version` (schema), `engine_version`, `data_version` (a hash of the packed data files; the lookup's own `step8b` is recorded too), `as_of`, `answers_version` |
| `home` | first name, place name, country, home type, year built (range label), system types and ages, `has_*` flags, flood answer, gas fuel |
| `units` | currency (CAD/USD), currency label for the Service log heading, temperature unit, date format |
| `climate` | the climate box: the flags that apply (by name, with labels), key dates, confidence (normal, low, ZIP3 fallback), the "frost dates estimated" mark, and which flags were unknown |
| `tasks` | one entry per selected task: id, title, category and its label, why, resolved how steps, how-short, minutes, who, cost range and label for the buyer's currency, frequency, `every_years`, repeat rule text, priority after boost, safety, condo note, sources to show, plan dates (one or two, after levelling and catch-ups), season windows as MMDD, due-month label, `task_url` |
| `after_storm` | the 10 as-needed tasks for the PDF's "After a storm" page, with the same fields minus dates |
| `systems` | one entry per My home row: row, type label, plan year, plan source, life low, high and text, "watch at least", status as of `as_of`, status text, tip, What's coming cost range and note |
| `emergency` | shutoff rows (where to look, how, sources), who-to-call rows, the trade list for Contractors in order |
| `credits` | the GeoNames credit and any other credit lines writers must print |

This matches the list under "What the writer step needs from the engine" in [worksheet-spec.md](worksheet-spec.md), plus what the PDF, emails and phone page need.

### Versioning

- `plan_version` uses three numbers, starting at `1.0.0`.
  - **Major:** a breaking change (a field renamed, removed or changed in meaning). Every writer has to be updated.
  - **Minor:** a new optional field. Old writers keep working.
  - **Patch:** wording in the schema's descriptions only.
- Each writer says which major version it accepts and refuses any other with a clear error.
- A `CHANGELOG.md` next to the schema records every version.
- Stored plans keep the version they were made with (see open question 4 on storing plans).

---

## Block 4: Writers

Each writer takes a plan (and, for some, the stored notes) and makes one output. **They read only the plan, never the data.**

| Writer | Makes | Notes |
|---|---|---|
| PDF | the personalized guide: next 30 days, month by month, emergency first five minutes, What's coming, After a storm | Library not chosen yet (open question 9). |
| Phone plan page | a mobile web page of the buyer's plan, reached from their buyer link | Rendered by the website from the stored plan. It's a writer, so it follows the same rule. |
| Calendar file | a yearly-repeating `.ics` | Event ids come from task id + date, so a regenerated file updates events instead of duplicating them. |
| Google Sheet and Excel | the six-tab workbook in [worksheet-spec.md](worksheet-spec.md) | Both built from one in-memory description of the workbook, so the two can't drift apart. The Google Sheet needs a Google account to create and share from (open question 10). |
| Emails | delivery email, then monthly emails | Sent through Resend by the website. The writer only makes the subject and body. |

### The Claude API: notes only

- Only writers may call it, and only for short notes (a welcome line, a one-line monthly intro).
- **Notes never state facts.** No dates, costs, counts, safety steps or task instructions come from the API. Those all come from the plan. A note that contains a number, or that fails a length check, is thrown away and a fixed fallback line is used.
- **Notes are made once and stored** with the plan, so rebuilding a PDF never changes its wording.
- If the API fails, the fallback line is used and delivery goes ahead.
- Per CLAUDE.md, no paid API call is made until you say so.

### Dependency rule

The writers' package may depend on the plan format package only, never on the core package. A test checks this (see [Tests](#tests)).

---

## Block 5: Website

A Next.js app on Vercel, with Supabase, Stripe and Resend as in CLAUDE.md.

| Part | What it does | Reads |
|---|---|---|
| Sales page | the page the bio link opens, on the davesaysfixit domain | nothing personal |
| Checkout | Stripe Checkout. A Stripe webhook creates the order in Supabase. Email comes from Stripe. | Stripe |
| Form | the Stage 1 intake ([intake-stage1.md](intake-stage1.md)), checked against the answers schema before it's saved | the answers schema from the core package |
| Delivery | on submit: save the answers, run the engine, save the plan, run the writers, store the files, send the email | core package (engine), writers |
| Download page and buyer links | a private link per order to the files and the phone page | the stored plan and files |
| Task pages | one public page per task (generic, not per buyer), with the Dave video link | task text through the core package's public functions, video links from Supabase |
| Monthly emails | a scheduled job that runs the email writer for each active plan | the stored plan |
| Credits page | GeoNames and other credits | fixed text |

**What Supabase holds:** orders, answers (with their version), plans (the plan JSON with its three version stamps), notes, the email schedule, Dave video links, and pointers to stored files.

**Task pages and the "plan only" rule.** Task pages aren't about one buyer, so there's no plan to read. They read task text through the core package's public functions (open question 5). The buyer's plan links to a task page by `task_url`, so writers never need video links: the task page shows whichever video is current.

---

## Block 6: Build tools

Scripts that make or check Data. They run on the Mac by hand, never in the product, and the product never imports them.

| Tool | What it does | Status |
|---|---|---|
| `scripts/climate/full/` | the full climate build, fixes, population-weighted points, report | Exists. **Not changed by this plan.** Raw data and checkpoints stay in `~/home-guide-climate-raw/`. |
| `scripts/climate/` (top level) | the 10-place pilot build and its modules, Step 7 reports | Exists. The full build doesn't import any of it. Tidy candidate, unchanged until you decide. |
| `scripts/places/` | builds `data/places.json` from GeoNames with the approved shortening rule, and writes a list of names the rule can't handle for review | **[new]** |
| `scripts/emergency/` or by hand | turns the worksheet spec's Emergency tables into `data/emergency.json` | **[new]** Could just be a one-time hand edit (open question 7). |
| data pack | copies the engine-read files into the core package with a manifest (file, size, sha256) and works out `data_version` | **[new]** |
| data validator | the checks listed under Block 1 | Today `scripts/validate.mjs` (sources only). Moves into the core package (see below). |

---

## The core package

**What's in it:** the engine, the data loader, the packed data, the answers schema, the vocabulary, the data validator, and a small set of public functions (`buildPlan`, `getTask`, `listTasks`, `validateAnswers`). It depends on the plan format package and nothing else: no Supabase, Stripe, Vercel or Claude.

**How it gets the data without moving `data/`:** the pack step copies the engine-read files from `data/` into the package, with a manifest. While developing, the loader can read straight from `data/`. The published package carries its own copy, so a Sustane app or API that installs it needs nothing else. The manifest hash is the `data_version` stamped on every plan, so any plan can be traced to the exact data that made it.

**Proposed layout** (a single repo with npm workspaces):

```
home-guide-v2/
  data/                    Data (unchanged location)
  packages/
    plan/                  Plan format: plan.schema.json, types, validatePlan(), CHANGELOG.md
    core/                  Engine + loader + packed data + answers schema + validator
      src/engine/
      src/data/
      src/answers/
      src/validate/
      test/homes/          the five sample homes (answers + as-of date)
      test/golden/         the expected plan for each
    writers/               pdf/, phone/, ics/, workbook/, email/, notes/
  apps/
    web/                   Next.js site, API routes, Supabase, Stripe, Resend
  scripts/                 Build tools (climate untouched; places, pack)
  docs/
```

Package names are placeholders until you choose (open question 2).

---

## What exists today, and where it goes

| Today | Block | Plan |
|---|---|---|
| `data/tasks/*.json` | Data | Stays. |
| `data/climate/lookup.json` | Data | Stays. Packed into core. |
| `data/systems.json` | Data | Stays. Packed into core. |
| `data/costs/whats-coming-sources.json` | Data | Stays. The engine reads `pdf_*` fields, or a lean file made from it (open question 6). |
| `data/costs/lifespan-sources.json` | Data (evidence) | Stays. Not packed. |
| `data/schema/` | Data | Stays. The validator reads it. |
| `data/review/` | Data (history) | Stays. Not packed. |
| `data/raw/` | Data (read-only) | Stays. Read once by hand to write `data/vocab.json`; never read by the product. |
| `data/climate/provenance.jsonl.gz`, `points_override.json`, `SUMMARY-COVERAGE.md` | Build tools' inputs and evidence | Stay. Not packed. |
| Emergency tables in `docs/worksheet-spec.md` | Data | Become `data/emergency.json`. |
| GeoNames in `~/home-guide-climate-raw/geonames/` | Build tools | Become `data/places.json` through `scripts/places/`. |
| `scripts/validate.mjs` | Build tools | Moves into `packages/core/src/validate/` and grows into the full validator. One root command (`npm run validate`) runs it. |
| `scripts/climate/full/` | Build tools | Unchanged. |
| `scripts/climate/*.py` (pilot and Step 7 reports), `scripts/climate/README.md` | Build tools | Unchanged unless you choose a tidy below. |
| `docs/` | — | Stays. `worksheet-spec.md` and `intake-stage1.md` remain the specs for the workbook writer and the form. |
| `README.md` folder layout | — | Out of date (lists only `data/raw`, `data/tasks` and `inventory.mjs`). Rewrite when the moves happen. |
| `CLAUDE.md` | — | Add the block rules once you approve this plan. |

### One-off scripts and files to tidy (proposals; you decide)

Everything below is in git history, so deleting loses nothing for good.

| Item | What it is | Proposal |
|---|---|---|
| `scripts/inventory.mjs` | Marked "throwaway" in its own header. The validator will cover what it checks. | Delete. |
| `scripts/climate/build_pilot.py`, `common.py`, `points.py`, `eccc.py`, `ncei.py`, `fema.py`, `nbc.py`, `hazards_ca.py`, `us_hazards.py` | The 10-place pilot. The full build re-implements what it needs and imports none of these. | Keep for now (you said not to touch the climate scripts). Later, either delete or move the whole set together into `scripts/climate/pilot/` so their shared imports still work. |
| `scripts/climate/report_step7.py` to `report_step7e.py` | Wrote the Step 7 reports. Some read fixed old commits from git. | Same as the pilot: keep, or delete with it. |
| `scripts/climate/full/report_step8b.py` | Wrote the Step 8b report. Compares with commit d093022. | Keep. It's inside the full build folder. |
| `data/climate/pilot.json` | Output of the pilot. Only the Step 7 reports read it. | Goes with the pilot. |
| `scripts/climate/full/__pycache__/` | Python cache on the Mac. Already ignored by git. | Nothing to do. |

---

## Tests

All tests run with one command (`npm test`) and need no network.

### Engine tests on sample homes

Each home is an answers file plus a fixed as-of date (I propose 2027-03-01 for all five, so the next-30-days window and catch-ups are the same every run). Each has a golden plan file: the full expected plan, reviewed by you once, then compared byte for byte on every run. A change to the engine or data that moves a date or adds a task shows up as a diff to review.

| Home | Postal code (lookup key) | Main answers | Checks beyond the golden plan |
|---|---|---|---|
| Calgary house | T2E | detached, 1980–99, gas furnace, central AC, gas tank water heater, finished basement with sump pump, asphalt roof, gutters, attached garage, wood deck, lawn, natural gas | Gas row and gas fitter present, no propane row. Hail tasks in (hail flag yes). No hurricane tasks. Furnace switch row present. Frost-anchored fall tasks land around Sept 21 (`first_frost_prep` 0921). CAD and °C. |
| Toronto condo | M5V | condo, 2000–14, electric baseboard, no gas, foundation "not sure" | No roof row. None of the 24 tasks marked "not for condos". Condo notes shown. Main water "Ask your building manager" line. Condo manager in Contractors. No gas or propane rows and no gas fitter. Baseboard shows "No typical life on record". The lookup marks Toronto hurricane-prone (HURDAT2 rule), so hurricane tasks are expected; the golden plan will show which. |
| Rural propane home | K0L (proposed: rural Ontario near Peterborough; open question 11) | detached, before 1950, gas/propane furnace, propane on 13a, private well, septic, wood stove and chimney, generator, unfinished basement, metal roof | Canadian propane row (S8) and propane supplier line, no Gas row and no gas emergency line. Well, septic and chimney tasks and trades present. Pre-1950 age checks present. Unknown roof age gives the "estimated from year built" system row. |
| Miami house | 33133 | detached, slab, central AC, electric tank water heater, no gas | No hard-freeze tasks. Hurricane tasks anchored to June 1. USD and °F. **Known data edges:** the lookup gives Miami the frost-free fallback dates (Mar 1 / Dec 1) and a fallback heating season (Nov 1 to Mar 1). Termite flag is "no" in every one of the 36,330 places (open question 13), so no termite tasks show. The golden plan shows exactly what a Miami buyer gets today. |
| Fairbanks house | 99709 | detached, 1980–99, oil furnace, no cooling, tank water heater, crawl space, asphalt roof | Heating season from Aug 26 to May 22. Wildfire tasks in (wildfire flag yes). Oil furnace tasks and furnace switch row. The lookup says extreme heat is yes (NCEI normals: at least 0.1 days a year at 32 °C / 90 °F), so heat tasks show. |

### Engine rule tests (on top of the golden plans)

- **Same answers, same plan:** each home is built twice and the two plans are byte-identical.
- **Order doesn't matter:** the task files are loaded in a shuffled order and the plan doesn't change.
- **Every plan passes `validatePlan()`.**
- **No clock, network or randomness:** the test run replaces the system clock, network calls and the random function with versions that throw, then builds all five homes.
- **Bad input fails cleanly:** an unknown postal code, a missing required answer or an unknown answer value each return a clear error, not a plan.
- **Each safe default works:** home type "not sure", flood "not sure", gas type "not sure" (both rows), boiler fuel "not sure".

### Data validator tests

- The real data passes.
- A set of small broken files is each rejected with the right message: unknown condition key, unknown anchor, unknown flag, a bad lookup string, life low above high, an emergency row with no source, a place name with brackets left in.

### Boundary tests

- The writers' package doesn't import the core package or read anything under `data/`.
- The engine's files don't import network, file, database, clock or Claude code.
- Each writer, given the five golden plans, runs without error. The ics and workbook writers also get checks of their output structure (event count, tab names, formula cells).

---

## Open questions for Dapo

Each has my recommendation. Nothing in the plan depends on an answer yet.

1. **Engine language.** TypeScript (recommended: same language as the website and writers, runs on Vercel, the validator is already Node, easy for a future app or API), or Python (the climate build's language).
2. **Package names.** Placeholders are `plan` and `core`. Should the published core package carry a Sustane name now, or stay home-guide for launch and be renamed when a Sustane app needs it? Recommendation: neutral names now, decide at the Sustane step.
3. **Answers as a second versioned contract.** The form's answers are the engine's other input. Recommendation: yes, an answers schema with its own version in the core package, so old stored answers can still be read after the form changes.
4. **Store plans or rebuild them.** Recommendation: store each plan at purchase and have monthly emails read the stored plan. A data fix then never moves a buyer's dates without warning. Rebuild only on purpose (the buyer changes answers, or you decide to re-issue).
5. **Website reading task data.** Task pages are generic, so there's no plan to read. Recommendation: the website reads task text through the core package's public functions (`getTask`, `listTasks`), never the raw files. The "plan only" rule stays strict for writers.
6. **What's coming costs for the engine.** Read `pdf_low`, `pdf_high` and `pdf_note` straight from `whats-coming-sources.json` (recommended: one file, no copy to drift), or have a build tool write a lean `data/costs/whats-coming.json`.
7. **Emergency rows.** Hand-write `data/emergency.json` once from the worksheet spec (recommended), or write a script for it.
8. **Unknown climate flags (`?`).** Flood is "?" everywhere (it comes from the form), and other flags are "?" in some places (Calgary: drought and wildfire). Recommendation: an unknown flag counts as yes for `climate_requires`, so the task shows, matching your flood "not sure counts as yes" rule. It counts as no for `climate_boost`. The climate box says which flags were unknown.
9. **PDF library.** Decided at the PDF writer step. Recommendation: pick one that runs on Vercel without a headless browser, if it handles the layout.
10. **Google Sheet account.** The Sheet has to be created from a Google account and shared with the buyer (or copied by them from a template link). Decided at the workbook writer step.
11. **The rural propane sample home.** Where should it be? I proposed K0L (rural Ontario), which tests the Canadian propane row. A US rural propane home would test the S10 row instead. Recommendation: K0L now, and add a US one later if you want both rows covered.
12. **Keys with no Stage 1 screen.** Tasks use `has_attic`, `has_outdoor_tap`, `has_softener`, `has_water_filter`, `siding_material`, `driveway_material`, `ventilation` and `roof_age` conditions that Stage 1 doesn't ask (or only partly asks). Derived keys `has_forced_air`, `fuel_burning_heat`, `has_co_source` and `has_gas` need written rules too. Also unnamed in the intake spec: `first_name`, the ownership answer (screen 10), `heating_age`, `water_heater_age`. Recommendation: list every one in `data/vocab.json` with its default for buyers who weren't asked (the old project's defaults as the starting point), for you to approve as a table before the engine step.
13. **Termites.** `termite_zone` is "no" in all 36,330 places (Step 6 decision 10 is still open), so the termite inspection never shows, even in Miami. Not an architecture question, but the Miami test will show it.
14. **Scheduling rules.** Saturdays, levelling, catch-ups and the First 90 days start were rules in the old engine. Recommendation: a short engine spec of its own, before any engine code, so you approve the rules first.
15. **Follow-up to the worksheet spec.** It says the "writer step" builds the place-name table and puts the Emergency sources into the source format. Under this plan, both happen in the Data block instead (`data/places.json`, `data/emergency.json`). Recommendation: update that wording once you approve this plan. I haven't edited it.

---

## Suggested order after approval

1. Answer the open questions above.
2. Data: `data/vocab.json`, `data/emergency.json`, `data/places.json`, and the full validator.
3. Plan format v1.0.0.
4. Engine spec (scheduling rules), then the engine with the five sample homes.
5. Writers, one at a time, starting with the workbook (fully specified already).
6. Website.

Each is its own step, with a stop for your review.
