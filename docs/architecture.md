# Architecture: how home-guide-v2 is organised

Plan only. Nothing has been moved or built. Written 2026-11-30 from what is in the repo at f9a79c2. Updated 2026-12-01 with Dapo's decisions on f8c4293 (see [Decisions](#decisions-2026-12-01)) and the frost-free and termite checks in [data/review/frost-free-termites.md](../data/review/frost-free-termites.md).

This splits the project into six blocks with one-way connections between them. Each block has a short list of what it may read and what it must never touch. Dapo's decisions are recorded in the Decisions sections near the end.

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
| `data/climate/lookup.json` | 36,330 places (1,643 FSAs, 33,791 ZCTAs, 896 ZIP3 fallbacks): 16 flags, 13 dates, confidence, "estimated" mark, in the short string format. `version: step8b` | Exists. **Step 9 overlay built** (`scripts/climate/full/fix_step9.py`, approved 2026-12-01): `version: step9` adds a frost group per place (r / s / n / ?), the date value `----` (doesn't happen here), the hot-place heating rule, borrowed monthly normals and the US termite flag. Applied 2026-12-01; see [climate-step9.md](../data/review/climate-step9.md). **Step 10** (`fix_step10.py`, 2026-12-04): `version: step10`, Canada's hurricane flag needs 5 or more storms of any status within 200 km. |
| `data/systems.json` | 14 systems: typical life, life text, status rule, tips, sources | Exists. Ready. |
| `data/costs/whats-coming-sources.json` | What's coming replacement-cost ranges. `pdf_low`, `pdf_high` and `pdf_note` are what the PDF shows | Exists. A sources report; the engine reads its `pdf_*` fields directly (decided). |
| `data/places.json` | Short place name per postal code ("near Calgary, AB"), with the province or state fallback | **Done (stage 1):** built by `scripts/places/build_places.py` from GeoNames; 83 names listed in `data/review/places-review.md` for a person to check. |
| `data/emergency.json` | Shutoff rows, "who to call" rows and contractor trades, each with its "shows when" rule and sources S1–S10 in the house source format | **Done (stage 1):** copied word for word from [worksheet-spec.md](worksheet-spec.md), with sources S1–S10; a test checks the wording on every run. |
| `data/vocab.json` | Every intake key and its allowed values, safe defaults, derived keys (how `has_forced_air`, `has_gas` and the like are worked out), category labels ("Heating & cooling"), province and state codes | **Done (stage 1):** from the intake spec; derived-key rules for `has_forced_air`, `fuel_burning_heat` and `has_co_source` are proposals for the stage 2 engine spec. |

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

Built in engine stage 1 (`packages/core/src/validate/validate.ts`, run with `npm run validate`; it replaced `scripts/validate.mjs`). It checks:

- **Tasks:** every field present with the right type. Ids are unique. `frequency` is one of the six values, and `every_years` is set exactly when it's `every_n_years`.
- **Condition keys and values** (including `!` negation, `|` "any of" and comma lists) are all in `data/vocab.json`, in `conditions`, in timing `if` rules and in how-step `if` rules.
- **Timing anchors** are in the lookup's `date_names` (or `flexible`), seasons are one of `heating`, `cooling`, `humid` or `year`, and `after` events come from a fixed list.
- **Climate flags:** everything in `climate_requires` and `climate_boost` is in the lookup's `flag_names`.
- **Climate lookup:** every entry is the right length, with flags in `1/0/?`, dates as real MMDD or `????`, a confidence of `n`, `l` or `f`, and an optional `e`. Keys are FSA, 5-digit ZCTA or 3-digit ZIP shapes.
- **Systems:** life low ≤ high, `status_text` exactly when there's no figure, and every condition key in the vocabulary.
- **Costs:** every engine-read range has low ≤ high and a currency, or a "Costs vary widely" note instead.
- **Places:** every lookup key has a place name or a province/state fallback, and no name is left with brackets.
- **Emergency:** every row has at least one source matching the source schema, and every "shows when" key is in the vocabulary.
- **Sources:** everything the old `scripts/validate.mjs` checked.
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

1. **Check and fill the answers.** Validate them against the answers schema, apply the safe defaults from `data/vocab.json` ("not sure" home type means detached, flood "not sure" means yes, and so on) and work out the derived keys (`has_gas`, `has_forced_air`, `fuel_burning_heat`, `has_co_source`, `country`). **Keys the form never asks** take the "Not sure" behaviour (decided):
   - How steps with an `if` rule on such a key are dropped, so the general version shows.
   - Safety tasks are never hidden.
   - Equipment-specific tasks that need such a key are left out.

   Today that leaves out the softener, water filter and HRV/ERV tasks, the five siding tasks and `asphalt-driveway-seal`. `after-heavy-snow-roof` and `wildfire-smoke-actions` (safety) stay, with general steps. **Exception (decided 2026-12-01):** `has_outdoor_tap` and `has_attic` aren't asked; they default to yes for detached homes, townhouses and mobile homes, and no for condos (so outdoor tap and attic tasks show for houses only). `data/vocab.json` marks each key as asked or never asked, with its default.
2. **Climate.** Look up the postal code (FSA, then ZCTA, then ZIP3 fallback), decode the flags and dates, and set the flood flag from the answer, not the lookup.
3. **Tasks.** Pick the tasks whose conditions and climate rules match. Resolve the how-step `if` rules. Apply `climate_boost` to priority.
4. **Dates.** Schedule each task from its anchor and offset, or its season window. Every rule (Saturdays, levelling, catch-ups, frost-free and freeze-warning rules) is in [engine-spec.md](engine-spec.md) (stage 2).
5. **Systems.** Build the My home and What's coming rows: plan year, source, life, status as of `asOf` (by age only since 2026-12-03), and cost range.
6. **Emergency and contractors.** Pick the rows whose "shows when" rules match.
7. **Place name and units.** Look up the place name. Set currency (CAD or USD) and temperature unit (°C or °F) from the postal code's shape.
8. **Stamp the plan** with its schema version, the engine version, the data version and the `asOf` date.

### Language

TypeScript for the engine, the plan format and the writers (decided 2026-12-01). Python stays where it is, for build tools only.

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
| `systems` | one entry per My home row: row, type label, plan year, plan source, life low, high and text, "watch at least" (kept, no longer sets the status), status as of `as_of`, status text, tip, What's coming cost range and note |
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
- Stored plans keep the version they were made with. Each buyer's plan is stored and rebuilt only on request or after a flagged data change (decided).

---

## Block 4: Writers

Each writer takes a plan (and, for some, the stored notes) and makes one output. **They read only the plan, never the data.**

| Writer | Makes | Notes |
|---|---|---|
| PDF | the personalized guide: next 30 days, month by month, emergency first five minutes, What's coming, After a storm | A free library that runs on Vercel (decided). Anything paid comes back to you first. |
| Phone plan page | a mobile web page of the buyer's plan, reached from their buyer link | Rendered by the website from the stored plan. It's a writer, so it follows the same rule. |
| Calendar file | a yearly-repeating `.ics` | Event ids come from task id + date, so a regenerated file updates events instead of duplicating them. |
| Google Sheet and Excel | the six-tab workbook in [worksheet-spec.md](worksheet-spec.md) | Both built from one in-memory description of the workbook, so the two can't drift apart. The Google Sheet goes out as a **"make a copy" link only**; it's never shared to the buyer's email (decided), so the buyer's email never goes to Google from us. |
| Emails | delivery email, then monthly emails | Sent through Resend by the website. The writer only makes the subject and body. |

### The Claude API: notes only

- Only writers may call it, and only for short notes (a welcome line, a one-line monthly intro).
- **Notes never state facts.** No dates, costs, counts, safety steps or task instructions come from the API. Those all come from the plan. A note that contains a number, or that fails a length check, is thrown away and a fixed fallback line is used.
- **Notes are made once and stored** with the plan, so rebuilding a PDF never changes its wording.
- If the API fails, the fallback line is used and delivery goes ahead.
- **Only the month and that month's task titles** are sent (decided). No name, place, email or other answer.
- Per CLAUDE.md, nothing is sent until you approve the paid API.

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

**Task pages and the "plan only" rule.** Task pages aren't about one buyer, so there's no plan to read. They read task text through the core package's public functions (decided). The buyer's plan links to a task page by `task_url`, so writers never need video links: the task page shows whichever video is current.

---

## Block 6: Build tools

Scripts that make or check Data. They run on the Mac by hand, never in the product, and the product never imports them.

| Tool | What it does | Status |
|---|---|---|
| `scripts/climate/full/` | the full climate build, fixes, population-weighted points, report | Exists. **Not changed by this plan.** Raw data and checkpoints stay in `~/home-guide-climate-raw/`. |
| `scripts/climate/` (top level) | the 10-place pilot build and its modules, Step 7 reports | Exists. The full build doesn't import any of it. Tidy candidate, unchanged until you decide. |
| `scripts/places/` | builds `data/places.json` from GeoNames with the approved shortening rule, and writes a list of names the rule can't handle for review | **[new]** |
| `scripts/emergency/` or by hand | turns the worksheet spec's Emergency tables into `data/emergency.json` | **[new]** A one-time hand edit from the worksheet spec (decided), guarded by a test that compares it word for word with the worksheet spec on every run (decided). |
| data pack | copies the engine-read files into the core package with a manifest (file, size, sha256) and works out `data_version` | **[new]** |
| data validator | the checks listed under Block 1 | **Done (stage 1):** `packages/core/src/validate/`, `npm run validate`. |
| `scripts/checks/frost_free_check.py` | prints the frost-free and season-fallback counts in `data/review/frost-free-termites.md` | **[new, 2026-12-01]** Report only: reads the lookup and provenance, imports nothing from the climate build, changes no data. |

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
    writers/               pdf/, page/ (the phone plan page), ics/, sheet/, email/
    sweep/                 90 test homes and the checks run on every output (sweep, 2026-12-04; docs/after-launch.md)
  apps/
    web/                   Next.js site, API routes, Supabase, Stripe, Resend
  scripts/                 Build tools (climate untouched; places, pack)
  docs/
```

Package names stay neutral (`plan`, `core`) for launch; a Sustane name is decided at the Sustane step (decided).

---

## What exists today, and where it goes

| Today | Block | Plan |
|---|---|---|
| `data/tasks/*.json` | Data | Stays. |
| `data/climate/lookup.json` | Data | Stays. Packed into core. |
| `data/systems.json` | Data | Stays. Packed into core. |
| `data/costs/whats-coming-sources.json` | Data | Stays. The engine reads its `pdf_low`, `pdf_high` and `pdf_note` fields directly (decided). |
| `data/costs/lifespan-sources.json` | Data (evidence) | Stays. Not packed. |
| `data/schema/` | Data | Stays. The validator reads it. |
| `data/review/` | Data (history) | Stays. Not packed. |
| `data/raw/` | Data (read-only) | Stays. Read once by hand to write `data/vocab.json`; never read by the product. |
| `data/climate/provenance.jsonl.gz`, `points_override.json`, `SUMMARY-COVERAGE.md` | Build tools' inputs and evidence | Stay. Not packed. |
| Emergency tables in `docs/worksheet-spec.md` | Data | Become `data/emergency.json`, written by hand (decided). |
| GeoNames in `~/home-guide-climate-raw/geonames/` | Build tools | Become `data/places.json` through `scripts/places/`. |
| `scripts/validate.mjs` | Build tools | **Done (stage 1):** moved into `packages/core/src/validate/` as the full validator (`npm run validate`). |
| `scripts/climate/full/` | Build tools | Unchanged. |
| `scripts/climate/*.py` (pilot and Step 7 reports), `scripts/climate/README.md` | Build tools | Unchanged unless you choose a tidy below. |
| `docs/` | — | Stays. `worksheet-spec.md` and `intake-stage1.md` remain the specs for the workbook writer and the form. |
| `README.md` folder layout | — | Rewritten in stage 1. |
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

Each home is an answers file plus a fixed as-of date (2027-03-01 for all five, so the next-30-days window and catch-ups are the same every run). Each has a golden plan file: the full expected plan, reviewed by you once, then compared byte for byte on every run. A change to the engine or data that moves a date or adds a task shows up as a diff to review.

| Home | Postal code (lookup key) | Main answers | Checks beyond the golden plan |
|---|---|---|---|
| Calgary house | T2E | detached, 1980–99, gas furnace, central AC, gas tank water heater, finished basement with sump pump, asphalt roof, gutters, attached garage, wood deck, lawn, natural gas | Gas row and gas fitter present, no propane row. Hail tasks in (hail flag yes). No hurricane tasks. Furnace switch row present. Frost-anchored fall tasks land around Sept 21 (`first_frost_prep` 0921). CAD and °C. |
| Toronto condo | M5V | condo, 2000–14, electric baseboard, no gas, foundation "not sure" | No roof row. None of the 24 tasks marked "not for condos". Condo notes shown. Main water "Ask your building manager" line. Condo manager in Contractors. No gas or propane rows and no gas fitter. Baseboard shows "No typical life on record". The lookup marks Toronto hurricane-prone (HURDAT2 rule), so hurricane tasks are expected; the golden plan will show which. |
| Rural propane home | K0L (rural Ontario near Peterborough; decided) | detached, before 1950, gas/propane furnace, propane on 13a, private well, septic, wood stove and chimney, generator, unfinished basement, metal roof | Canadian propane row (S8) and propane supplier line, no Gas row and no gas emergency line. Well, septic and chimney tasks and trades present. Pre-1950 age checks present. Unknown roof age gives the "estimated from year built" system row. |
| Miami house | 33133 | detached, slab, central AC, electric tank water heater, no gas | Hurricane tasks anchored to June 1. Cooling season from the hot-place rule (May 20 to Oct 16). USD and °F. **Never-freezes group:** no frost dates in the plan; frost-dated tasks on the fixed 1 March / 1 December dates; freeze-only tasks off; `pipe-freeze-warning` (safety) stays. **No heating season** (mean 18 °C or more all year): heating-tied tasks dated from the end of the cooling season (about Oct 16). **Termites:** Forest Service Region I, so `termite-prevention` around Mar 15 and `termite-inspection` around Mar 31. The golden plan is written after you approve these rules, not from today's backup dates. |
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
- **Emergency wording (decided):** on every run, a test reads the Emergency tables in `docs/worksheet-spec.md` and checks that every line in `data/emergency.json` matches it word for word (and that no row is missing or extra). A change to either one fails the test until both agree.
- A set of small broken files is each rejected with the right message: unknown condition key, unknown anchor, unknown flag, a bad lookup string, life low above high, an emergency row with no source, a place name with brackets left in.

### Boundary tests

- The writers' package doesn't import the core package or read anything under `data/`.
- The engine's files don't import network, file, database, clock or Claude code.
- Each writer, given the five golden plans, runs without error. The ics and workbook writers also get checks of their output structure (event count, tab names, formula cells).

---

## Decisions (2026-12-01)

Dapo's decisions on f8c4293:

1. **TypeScript** for the engine, plan format and writers.
2. **Store each buyer's plan.** Rebuild only on request or after a flagged data change. Keep the version stamps.
3. **Rural propane sample home:** K0L.
4. **Keys the form never asks** take the "Not sure" behaviour: the general version shows, safety tasks are never hidden, and equipment-specific tasks are left out (see Engine step 1).
5. **The other recommendations are approved**, except those touching safety, money or privacy, which are listed below for you to decide. Approved:
   - neutral package names until the Sustane step;
   - answers are a second versioned contract;
   - the website reads task text through the core package's functions;
   - the engine reads `pdf_*` cost fields directly;
   - Emergency rows are hand-written (guarded by the word-for-word test);
   - a separate engine spec for scheduling before any engine code;
   - the worksheet spec's wording on place names and Emergency sources gets updated (a follow-up; not edited yet).
6. **Termites:** on for the US from the IRC termite infestation probability map; Canada off at launch. Source and licence checked in [frost-free-termites.md](../data/review/frost-free-termites.md): **the IRC map is © ICC, all rights reserved, and isn't county-based.** No flag has been set. Questions 6a–6d are there.
7. **Frost-free places:** no frost dates at all; hide frost-tied tasks; use the hot-place rule for the heating and cooling seasons. Checked in the same report:
   - 1,312 places get backup frost dates, all in the US. 439 are truly frost-free (no frost in any year).
   - Hiding every frost-anchored task would hide 25 safety tasks in Miami's climate, which conflicts with decision 4.
   - There's no hot-place rule for heating (3,484 warm-all-year places).
   - Questions 7a–7d are there. The lookup needs a "no frost" state later, through the climate build's own steps; nothing has been changed.

## Decisions, round 2 (2026-12-01, on 07c1634)

Details and counts are in [frost-free-termites.md](../data/review/frost-free-termites.md), under "Round 2".

- **Termites.** Read Home and Garden Bulletin 64 and check that it's free to use.
  - Done. Its Figure 1 has the same four bands as the IRC map, plus Hawaii (Region I) and Alaska (Region IV).
  - It was written by Forest Service staff and has no copyright notice, so the bands are very likely free to use (17 U.S.C. § 105). The image was coloured by a Mississippi State University illustrator, so the proposal traces our own boundaries and never copies the image.
  - The mapping proposal is in the report. Miami is Region I (yes). Nothing has been mapped yet.
  - Termite tasks in frost-free places get a fixed spring date.
- **Frost-free places.**
  - Never hide a safety task.
  - Tasks that use frost only as a date (80) get fixed dates: 1 March for spring, 1 December for fall.
  - Places that freeze in some years (873) keep their freeze tasks, as "when a freeze warning is issued" items.
  - Places that never freeze (439) have freeze-only tasks off.
  - Conflict flagged: `pipe-freeze-warning` is a safety task, so it stays even where it never freezes.
- **Heating season.** A hot-place rule like the cooling one: where the monthly mean is 10 °C or more all year, the heating season runs while the mean is below 18 °C (ECCC's heating degree-day base).
  - 2,917 of the 3,484 warm places get a real season.
  - The other 567 date heating-tied tasks from the end of the cooling season (7c).
- **My 6a–7d recommendations:**
  - Applied where they fit: 6a, 6c, 6d (Hawaii), 7c and 7d.
  - 7a (under 10%) and 7b (re-date from the cooling season) don't fit your rules, so they were dropped.
- **Needs your OK before building:** these changes go into the climate lookup through a new overlay step in the climate build, like the Step 8 fixes.

## Decisions, round 3 (2026-12-01, on 9f009d1)

- **Approved:**
  - the termite mapping: trace our own lines, credit the Forest Service, never copy the image;
  - the frost, freeze and heating rules;
  - the new climate build step. It's built: see [climate-step9.md](../data/review/climate-step9.md).
- **`pipe-freeze-warning` stays everywhere.** It only fires on a freeze warning.
- **The seven items:**
  1. Unknown climate data shows the task. Puerto Rico gets the termite tasks.
  2. Emergency wording: a test checks the data file against the worksheet spec, word for word, on every run (see Tests).
  3. PDF tool: free and runs on Vercel. Anything paid comes back to Dapo.
  4. Google Sheet: a "make a copy" link only, never shared to the buyer's email.
  5. AI notes: only the month and that month's task titles. Nothing is sent until Dapo approves the paid API.
  6. Outdoor taps and attics: no new questions. Houses and townhouses get those tasks by default; condos don't. Mobile homes are treated as houses (my reading; say if not).
  7. Rebuilds: Dapo decides for each data change. Nothing rebuilds on its own.

Nothing is open on this plan. The Step 9 report lists four climate items still open: Alaska cold-all-year heating, 93 places with no normals nearby, the cooling backups, and 5 Texas frost dates.

---

## Suggested order after approval

1. Run the Step 9 climate overlay and check it against the report.
2. Data: `data/vocab.json`, `data/emergency.json`, `data/places.json`, and the full validator.
3. Plan format v1.0.0.
4. Engine spec (scheduling rules), then the engine with the five sample homes.
5. Writers, one at a time, starting with the workbook (fully specified already).
6. Website.

Each is its own step, with a stop for your review.
