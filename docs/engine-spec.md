# Engine spec: tasks, dates, systems and emergency rows (stages 2 and 3)

Written 2026-12-01 with the stage 2 code, updated the same day with Dapo's changes on f565414 and the stage 3 rules (§8–§10) (`packages/core/src/engine/`). It records every rule the engine uses to pick a home's tasks and date them.
- Rules marked **decided** are Dapo's.
- Rules marked **old** are carried over from the old engine (`home-guide/homeguide/engine.py` and PRODUCT.md), used as a reference only; no code was copied.
- Rules marked **proposed** are mine, waiting for review.

The engine is pure: `buildPlan(answers, data, asOf)`. "Today" is `asOf`, never the clock.

## 1. Answers and defaults

1. Every intake key gets its default from `data/vocab.json` when it's missing.
2. **"Not sure" home type counts as detached** (old).
3. Never-asked keys:
   - **`has_outdoor_tap` and `has_attic`:** yes for detached homes, townhouses and mobile homes; no for condos (decided).
   - `has_softener` and `has_water_filter` default to no.
   - `siding_material`, `driveway_material` and `ventilation` default to "not sure" (decided: the "not sure" behaviour).
4. `country` and `province` come from the postal code. **Flood comes from the answer; "not sure" or no answer counts as yes** (decided).

## 2. Derived keys

| Key | Yes when | Unknown (null) when | Status |
|---|---|---|---|
| `has_gas` | gas furnace; boiler on gas; gas tank or tankless water heater; gas fireplace; gas stove. The grill doesn't count. | — | decided (intake spec 13a) |
| `has_forced_air` | gas, oil or electric furnace; heat pump; or central AC | heating is "not sure" or "other" | old, plus central AC (proposed) |
| `fuel_burning_heat` | gas or oil furnace, wood stove, or a boiler that isn't electric (boiler fuel "not sure" counts) | heating is "not sure" or "other" | old |
| `has_co_source` | anything fuel-burning (including unknown heating), a gas or "not sure" water heater, gas or wood fireplace, wood stove, gas stove, generator, or attached garage | never: "not sure" counts as yes | **decided** (safety key) |
| `has_wood_stove` | ticked, or heating type is wood stove | — | old |
| `has_chimney` | ticked, or a wood fireplace or wood stove | — | old |

## 3. Which tasks a home gets

### 3.1 Conditions: three answers, not two

Each condition is **yes**, **no** or **not known**. A condition is "not known" when it depends on a "not sure" answer or on a derived key that is null. The grammar is in `data/vocab.json`.

| Result | Task |
|---|---|
| Any condition is no | left out |
| None is no, and one is not known | **shown if it's a safety task, left out otherwise** (decided: "not sure" never hides a safety task; equipment-specific tasks are left out) |
| Not known because heating type is "not sure" or "other" | **left out, even if it's a safety task** (decided 2026-12-01: no gas furnace, oil furnace, boiler or baseboard tasks). Those homes get `heating-service-general`, "Get your heating system serviced" (safety, yearly, a month before the heating season), and keep the CO alarm tasks. Tasks that depend only on `fuel_burning_heat` (heating clearance, vents) still show. |
| All yes | shown |

- **Year built "not sure" counts as an older home** for conditions that name pre-2000 ranges, so age-of-home checks (lead, wiring) are included (old).
- **"Not this value" when the answer is "not sure" counts as yes.** For example, `!heating_type=wood_stove` passes. That's the old engine's reading.

#### 3.1a "Not sure" answers that keep a task (decided 2026-12-03)

- **The roof check from the ground** (`roof-ground-inspection`) shows for every house, townhouse and mobile home, whatever the roof material answer, including flat and "not sure". The material only picks the roof-specific tasks (`flat-roof-inspect` for a flat roof) and the material-specific steps.
- **Gutters, shed and skylights:** "not sure" or no answer counts as **yes** for houses, townhouses and mobile homes, the same as the flood question. So `gutter-clean`, `shed-check` and `skylight-check` stay. An explicit no is no, and condos stay no. The rule is `default_rule` on the three questions in `data/vocab.json`.
  - The intake form must send `false` for a box the buyer leaves unticked. Only "not sure" or a skipped question sends nothing.
- **Cooling type "not sure"** is left as is: `ac-spring-startup` is hidden.
- **Condos** (Dapo, review of 3be2592): the foundation question isn't asked (`shows_if: !home_type=condo`), and the engine sets `foundation` to `none` (`hidden_value`), so condos get no basement, crawl space or basement escape window jobs. `driveway_material` is `none` for condos (`default_rule`), so no driveway job. The ice dam and heavy snow roof job (`after-heavy-snow-roof`) is left out for condos: none of its sources covers a condo version. Since the review of c7cdd66: `pipe-insulate` is left out for condos (garage, crawl space and attic steps, no source for a condo version), and `winter-supplies` has a condo variant (`variants[].when: condo`) that keeps only the furnace filter and batteries step. A job whose steps all drop out for a home isn't shown.
- In the five golden homes, these rules add `skylight-check` to Calgary, Fairbanks, Miami and rural propane, and `shed-check` to Calgary, Fairbanks and Miami. Their sample answers don't give skylights or a shed. `docs/changes-2026-12-03-not-sure.md` lists every change.

### 3.2 How-to steps

- A step with an `if` rule shows only when the rule is yes.
- When the rule depends on a "not sure" answer, the step is dropped and the general steps remain (decided).

### 3.3 Climate

- Every flag in `climate_requires` must be yes. `a|b` means either. **An unknown flag counts as yes** (decided; Puerto Rico gets the termite tasks).
- **`climate_boost`:** +1 priority if any boost flag is yes (unknown doesn't count), capped at 5 (old).
- **Termites:** `termite_zone` comes from the Step 9 lookup. It's yes in Regions I and II of the Forest Service map, unknown in Puerto Rico and the territories, and no in Canada (decided).

### 3.3a What makes a task a safety task (decided 2026-12-03)

**A task is safety when skipping it puts people at risk:** fire, carbon monoxide or gas, electric shock, injury, poisoning, contaminated water or a serious health hazard such as mould.
- A hazard in **doing** the job goes in the steps ("turn off the power first", "stay off the roof"), not in the flag.
- Applied 2026-12-03: the flag came off ac-spring-startup, roof-ground-inspection, roof-pro-inspection, flat-roof-inspect, skylight-check, soffit-fascia-check, shed-check, garage-door-tuneup, flood-season-prep, pipe-freeze-warning, gutter-clean and humid-season-humidity-check. The other 12 health tasks in `docs/safety-flags-proposal.md` keep it. 54 safety tasks remain.
- Know your home, checked against the same rule (Dapo, 2026-12-03): find-furnace-switch and find-water-shutoff are not safety (the hazard is in doing the job, or the risk is property damage from a burst pipe). panel-labels is safety (cutting power fast in a fire or shock protects people). find-gas-valve, find-propane-valve and co-alarm-every-level stay safety.
- The flag still decides what "not sure" shows (§3.1), what happens to a seasonal task with no local season (§4.5), the next-30-days tie-break and the Safety badge. So a task that needs to stay for climate reasons gets a climate rule, as `pipe-freeze-warning` does (§3.4).

### 3.4 Frost groups (decided 2026-12-01)

| Group | Freeze-only tasks (the 7 that need `hard_freeze`) | Other frost-dated tasks |
|---|---|---|
| Freezes most years | as the climate flags say | real frost dates |
| Freezes some years | outdoor-tap-winterize, pipe-insulate, sprinkler-winterize and pool-close become "when a freeze warning is issued" items; outdoor-tap-reopen becomes "after the freeze passes". ac-fall-shutdown and winter-humidity-check stay off. | fixed dates (§4.3) |
| Never freezes | off | fixed dates (§4.3) |

- Freeze-warning items go to the plan's `after_storm` list, with event `freeze_warning` or `after_freeze`.
- **`pipe-freeze-warning` stays wherever it can freeze**, in both the "freezes most years" and the "freezes some years" groups, and is left out where it never freezes (Dapo 2026-12-03). It only fires on a freeze warning. This is a climate rule in the engine (`NEEDS_A_FREEZE`), not the safety flag: the task is no longer a safety task. A test checks Houston (77002, kept), Orlando (32801, freezes some years, kept) and Miami (33133, never freezes, left out).

### 3.5 Condo or house

- **Condos skip wildfire defensible space** (decided 2026-12-01: `!home_type=condo` added to the task). Wildfire smoke steps stay on the after-storm list for everyone.
- Tasks marked `!home_type=condo` aren't in a condo's plan. Their `condo_note` explains why, so `condo_note` is always null in a plan.
- The condo-only tasks (walk-around, reserve fund, spring melt check) show for condos.
- Sweep (engine 0.7.3):
  - `sewer-line-scope` skips condos, because the sewer line belongs to the condo corporation.
  - `carpenter-ant-check` has a condo version without "Trim tree branches that touch the roof or walls".
- Other sweep data fixes:
  - `downspout-extensions` needs `has_gutters`;
  - `basement-after-heavy-rain` shows its gutter step only with gutters;
  - `fall-leaf-cleanup` shows its lawn step only with a lawn.

### 3.6 After-storm tasks

As-needed tasks go to `after_storm` with their event. They're never dated.

**Only events the home can have (Dapo's review of e0a31e9, 2026-12-03).** A storm task tied to a climate risk carries `climate_requires`, so it only appears where that risk is listed:

| Task | Event | Needs |
|---|---|---|
| `after-heavy-snow-roof` | heavy snow | `heavy_snow` |
| `heating-vents-after-snow` | heavy snow | `heavy_snow` |
| `basement-after-heavy-rain` | heavy rain | `heavy_rain` or `flood_prone` |

Flood, high wind, power outage and wildfire smoke stay for everyone (§3.5 keeps smoke steps for everyone). Gating them by risk too would change other homes: the Toronto condo would lose the flood check, Fairbanks the wind warning, and Miami the smoke steps. That is listed for Dapo, not built.

### 3.7 Year-built cutoffs for lead (decided 2026-12-02)

Each lead task shows only when the year built fits its sources' own cutoffs. "Not sure" still shows them (§3.1). A year-built range that contains the cutoff year counts, so homes in that range still get the task.

| Task | Canada | Source (Canada) | US | Source (US) |
|---|---|---|---|---|
| `lead-service-line` | built before 1980 | Health Canada, "Reduce your exposure to lead": "The National Plumbing Code allowed lead as a material in pipes until 1975 and allowed the use of lead-based solder in plumbing until 1986." | built before 2000 | EPA, "Basic Information about Lead in Drinking Water": "Lead pipes are more likely to be found in older cities and homes built before 1986." |
| `lead-paint-check` | built before 2000 | Health Canada, same page: "Your home probably contains lead-based paint if it was built before 1960. If built between 1960 and 1990, the exterior may contain lead-based paint." | built before 1980 | EPA, "Post-Disaster Renovations and Lead-Based Paint": the renovation rule covers homes "built before 1978". |

The quotes are recorded in each task's source notes. The lead paint conditions already matched these cutoffs, so only the lead service line changed: Canadian homes built 1980–99 no longer get it.

### 3.8 Wording for homes with no frost or no heating season (Dapo's review of e0a31e9, 2026-12-03)

A task can carry `variants`: other wording for a kind of climate. Each variant has `when` and any of `title`, `why`, `how` and `how_short` (with `how_short` the same length as the task's own). The engine picks the variant in task selection, so the plan, PDF, log, calendar and emails all carry the same words.

- **`no_frost`:** the home's frost group is "never" (§3.4). For tasks whose steps mention snow, ice, frost or meltwater, the variant gives the same job without them (gutters, sump pump, window wells, grading, downspouts, attic, flat roof, siding, brick, pergola, lawn, trees, driveway, hot tub, heat pump outdoor unit, furnace vents, HRV hoods, oil tank, firewood).
- **`no_heating_season`:** the climate lookup has no heating season. Tasks tied to a heating season (thermostat check, heat pump, furnace, boiler and gas fireplace service, furnace humidifier, window AC) get a version that says "once a year, before the cooler months" or "before and after the hot months". None is skipped: each still applies where the system exists, and its sources describe a yearly job.
- **`no_snow`** (sweep, Dapo's review of c7cdd66, engine 0.7.3; narrowed in 0.7.4): the home freezes but has no snow and no ice dam risk (both flags no; an unknown flag counts as yes), and freezes only briefly: the frost group is "some years", or first frost to last frost is under 60 days. That's Houston, Phoenix and New Orleans, about 2,300 of the 36,330 lookup keys. "No heavy snow" alone isn't enough, because Atlanta, Dallas and Seattle get some snow. A `no_frost` variant is used there too, but never on a safety job, and only when the lines it leaves out say nothing about freezing, frozen pipes or frost, so a home that freezes keeps its freeze advice (the hot tub's "In freezing weather...", the heat pump's defrost cycle). A job dated from snowmelt says "Yearly (early February)" there, not "after snowmelt" (§4.7). The PDF's and emails' April note uses its no-frost line ("See where rain goes...") there.
- **`condo`** (review of c7cdd66): wording for a condo, which may drop steps and short lines. A job left with no step is dropped. A variant may set `cost: null` when the task's figure covers steps it leaves out: a condo's winter supplies shows no "for de-icer and supplies" cost (sweep).
- **`no_hurricane`** (Dapo's review of 495c0c3, C3, engine 0.7.5): the hurricane flag is no (an unknown flag counts as yes). The after-storm job is "When a high wind warning is issued", and the outdoor furniture step says "When a high wind or wildfire warning is issued, bring in or tie down anything loose." Steps otherwise unchanged. The PDF's after-storm heading follows the same rule.
- **`lacks`** (sweep, engine 0.7.3): with a condition in `lacks`, the variant is used unless that condition is yes (the same test as a step's `if`). Its short lines drop what the steps drop. Winter supplies uses it: without forced air, the short lines leave out "Stock spare furnace filters...".
- A variant is used only when its `when` holds; otherwise the task's own text is used. The first variant that holds wins.
- `data/notes.json` `months_no_frost` holds month introductions for a home with no frost and no heating season (April, September and November so far); the writers use them in place of the usual line for those months. `months_condo` and `months_condo_no_balcony` (Dapo's review of 495c0c3, C22) hold a condo's March, May, July, October and November lines about the unit, the balcony and the board, and `11_no_frost` replaces the no-frost November line.

Still worded for cold climates, and listed for Dapo: `radon-test` ("Fall and winter are the best times", from its sources about a closed-up house) and `hvac-filter-check` ("freeze the indoor coil", which happens to AC coils anywhere).

## 4. Dates

All plan dates are **Saturdays on or after `asOf`** (old: tasks land on Saturdays).

### 4.1 Climate-anchored tasks

- The date is the anchor's month-day plus `offset_days`.
- It's moved to a Saturday: the Saturday on or before for prep tasks (negative offset), or on or after for everything else (proposed; the old engine used "the nth Saturday of the month").
- The plan date is the first such date on or after `asOf`. A twice-yearly task gets two dates.
- **Short frost season** (sweep, Dapo's review of c7cdd66, engine 0.7.3; short summers left out in 0.7.4). A twice-yearly job tied to both frosts uses the §4.3 fixed dates (1 March and 1 December) for its frost anchors when either of these holds:
  - the frosty part of the year, counted forward from first frost to last frost, is under 60 days (Houston: Dec 25 to Feb 2);
  - its two dates fall within 31 days of each other, unless the frost-free part of the year is under 60 days.

  A short summer between frosts (V0L in northern BC: last frost Jul 23, first frost Aug 10) is not a short frost season: fixed March and December dates would put the job in deep winter, so those jobs keep their frost dates (two places, listed under C21).

  Without this rule, the job could land twice in one month (Houston's garbage disposal job on Jan 2 and Jan 30). Spacing beyond that is listed for Dapo in `docs/after-launch.md` (C21).
- 29 February becomes 1 March in other years.

### 4.2 One-time tasks

- **Anchored:** the next anchor date, as above. `radon-test` (anchored to the heating season) gets the next Saturday when the heating season is already under way (old), but only if at least three months of the season are left from that Saturday: a long-term test needs three months. With less left, it goes to the start of the next heating season (decided by Dapo 2026-12-03; `min_months_left: 3` on the task's timing).
- **Flexible, priority 4–5:** the next Saturdays after `asOf`, two per Saturday (decided 2026-12-01). That puts alarm coverage, lead and wiring checks first.
- **Flexible, other:** the least busy of the first three months (proposed).

### 4.3 Frost dates that don't happen here (decided)

- Spring anchors (`last_frost`, `snowmelt`): fixed **1 March**.
- Fall anchors (`first_frost`, `first_frost_prep`, `leaf_drop`): fixed **1 December**.
- Each task's own offset still applies. Termite tasks in frost-free places use the spring date.
- The same fixed dates are used where frost dates are unknown (one place, 81612).

### 4.4 No heating season (decided 7c)

- Tasks anchored to `heating_season_start` use the **end of the cooling season**, or fixed 1 November where there's none.
- Tasks anchored to `heating_season_end` use the **start of the cooling season**, or fixed 1 March (proposed mirror of 7c).
- A missing humid season start falls back to the cooling season start (old).

### 4.5 Monthly tasks

- **Seasonal** (heating, cooling or humid season): every 30 days inside the season windows. The first date is the first Saturday inside a window.
  - The humid season has no end date in the lookup, so it runs four months from its start (old).
  - hvac-filter-check gets the heating window, plus the cooling window with central AC or a heat pump.
- **All year** (`season: year`): every 30 days from the next Saturday.
- **No local season** (for example a heating-season task where there's no heating season), decided 2026-12-01:
  - not a safety task: dropped;
  - a safety task: one fixed yearly date at the start of that season, using the §4.4 replacements where needed. Repeat rule "Climate event", frequency yearly in the plan.

### 4.6 Flexible yearly tasks

Each is placed in the month with the fewest tasks in the next 12. Next month comes first and this month last; the second to fourth Saturday is used (old). Ties go by priority, then id.

### 4.7 Repeat rule and month label

- **Repeat rule** (worksheet spec):
  - One time
  - Climate event
  - Climate event, every N years
  - Every 365 days
  - Every N×365 days (flexible every-N-years)
  - Seasonal, every 30 days
  - Every 30 days
- **How often** (`how_often`, plan 1.4.0, the log's How often column): plain words. "Once", "Every month", "Every month, April to October", "Every 3 years", "Yearly" (flexible), "Twice a year (mid-May and late October)", or "Yearly, around snowmelt (mid-April)". Within 14 days of the climate date it says "around", earlier "before", later "after"; first-frost preparation always says "before". The part of the month is early (days 1–10), mid- (11–20) or late (21 on). When a fixed date stands in for a climate date the home doesn't have, the words leave the climate date out ("Yearly (mid-September)"). Two jobs have set labels (Dapo, 2026-12-04, engine 0.7.2): window condensation is "Yearly, on a cold winter morning" and the tornado plan "Every spring" (we have no tornado season date). Each applies only while the job falls in those months (November to March, March to June); Miami's tornado plan, dated mid-February, keeps "Yearly (mid-February)".
- **Month label** ("Due month" column): the months of the plan dates ("April and October"), "Monthly, October to April" for one window, "Monthly, in season" for two, or "Monthly".

### 4.8 Season windows (decided 2026-12-02: a task never moves outside its season)

- **What a window is:** every climate-dated occurrence has a season window. It's the calendar season its date falls in (spring March–May, summer June–August, fall September–November, winter December–February), plus two weeks either side so levelling can cross a month boundary (the two weeks: approved 2026-12-02).
- **Named seasons:** a task can name its season in its timing (`"window": "spring"`). It then keeps to that season exactly, and its date is pulled inside it if the anchor would put it outside.
  - Today only `lawn-spring-cleanup` names one (Dapo: spring cleanup lands in spring). In Calgary and Fairbanks, last frost + 14 days falls in June, so the date is the last Saturday in May, or earlier when levelling moves it.
- **Anchor side:** levelling never moves a task across its anchor. Prep tasks (negative offset) stay on or before the anchor date; follow-ups stay on or after it.

## 5. Levelling

### 5.1 Busy months (old, with the 2026-12-02 window rules)

- **When:** a month in the next 12 has more than 6 dated tasks.
- **What moves:** yearly, twice-yearly or every-N-years tasks of priority 3 or lower, lowest priority first.
- **Where to:** the nearest Saturday in the month before, then the month after. It must stay inside the task's season window (§4.8), on the right side of its anchor, not before `asOf`, and the month must have room.
- **Otherwise:** the month stays busier (decided: "or allow a busier weekend").

### 5.2 Busy Saturdays (decided 2026-12-02)

- **The cap:** no Saturday has more than 4 dated tasks if one can move. This covers climate-dated and flexible tasks.
- **What moves:** only climate-dated yearly tasks, of any priority, lowest priority first. Dapo: pre-heating-season prep may move earlier.
- **Where to:** earlier Saturdays first (one to five weeks), then later ones. Prep tasks only move earlier. Every move stays inside the season window and on the right side of the anchor.
- **What doesn't move:** one-time tasks and catch-ups.
  - They can leave the first Saturdays above 4. Miami has 6 on March 6: two catch-ups and four one-time safety checks.
- **Result in Calgary:** busiest Saturday 4 tasks. The 9 tasks on Aug 21 are now spread over Aug 7, 14 and 21.

### 5.3 Twice-yearly jobs at least 3 months apart (Dapo's review of 495c0c3, C21, engine 0.7.5)

- After §5.1 and §5.2, a twice-yearly job whose two dates are under 90 days apart (counted round the year) is spaced out. The two ends of the short gap move apart a week at a time, alternating, each staying inside its season window and on the right side of its anchor. A date that would fall before today moves to the same week next year.
- **No room:** if the season can't hold two dates 90 days apart, a non-safety job becomes yearly on the date of its first timing entry, whatever the day the guide is made (Vancouver's window wells: after leaf fall, not before snowmelt, which is only nine weeks later). Across all 36,330 lookup keys, for a house with every feature: window wells go yearly in about 6,240 keys, yard equipment in 3,910, garage door and hot tub in 290 each, the window AC in 18 and the flat roof in 2.
- **A safety job keeps both dates.** That leaves the well water test under 90 days apart in 14 to 35 high, cold US ZIPs (depending on the date the guide is made, e.g. 85920), where both visits must stay in the summer window (§4.8). None of the 90 test homes or the golden plans has one.
- **Exception:** where the frost-free summer is under 60 days (V0L, X0B), nothing is spaced (§4.1).
- §5.1 and §5.2 run again afterwards, and no levelling move may bring a spaced job back under 90 days, so the busy-month and busy-Saturday limits still hold.

## 6. Catch-ups (old, PRODUCT.md)

- **Which tasks:** a yearly or twice-yearly task whose usual date passed within 90 days (priority 5) or 45 days (priority 4), and that isn't due again for more than 60 days.
- **When:** it's caught up on the next Saturdays, two per Saturday, at most 5.
- **In the plan:** the date goes in the new `catch_up_date` field (plan format 1.1.0). `plan_dates` keep the usual climate dates, so the workbook's repeat formulas stay on them.

## 7. Order

Tasks are sorted by their first date (the catch-up date if there is one), then priority (highest first), then title. After-storm items are sorted by priority, then id.

### 7.1 Next 30 days: the PDF writer's job (decided 2026-12-02)

The plan has every dated task. Choosing what goes on the PDF's "Next 30 days" list is the PDF writer's job, not the engine's. The writer must:
- take tasks with a date (or a catch-up date) from `as_of` to `as_of` + 30 days;
- show **at most 5**;
- when `alarm-coverage-check` and `alarm-test-monthly` fall on the same date, show them as one line, "Check you have enough smoke and CO alarms, and test them", taking one slot (Dapo 2026-12-02);
- put **overdue first** (catch-ups), then **priority** (highest first). Ties go to safety tasks, then the earlier date, then the title (tie-break approved 2026-12-02).

This rule is recorded here so the PDF writer step builds it, and it gets a test there.

## 8. Systems: My home and What's coming (stage 3)

Rules from the worksheet spec, Tab 3 (decided 2026-11-30 and 2026-12-01).

**Rows**, in this order:

| Row | Shows when |
|---|---|
| Roof | any home except a condo |
| Heating | heating type isn't "not sure" or "other" |
| Water heater | water heater type isn't "not sure" |
| Air conditioning | central AC, or a heat pump or mini-split used only for cooling |
| Sump pump | the home has one |

- A heat pump or mini-split that both heats and cools is one row: Heating.
- ~~A roof whose material is "not sure" shows as "Roof: type not sure"...~~ Since Dapo's review of 495c0c3 (C2, engine 0.7.5), **a row with no sourced typical life is left out** until it's sourced, as with the baseboard. Today that's in-floor heating, wood stove, heat pump water heater and "Roof: type not sure".

**Label:** for example "Heating: gas furnace" or "Roof: asphalt shingle". The system's name comes from `data/systems.json`, without a trailing "roof" or "water heater".

**Year installed:**
- **Age range given** ("From your answers"; it said "You told us" until 2026-12-03): this year minus the middle of the range (2.5, 7.5, 12.5 or 17.5 years), rounded to the nearest year with halves rounded down, e.g. 2027 − 12.5 = 2014.5 → 2014, so status errs toward an earlier warning (decided 2026-12-02). Estimated years round the same way.
- **Not asked or "not sure"** ("Estimated from year built"):
  - If the home is younger than the low end of the system's life, the system is assumed original: the middle of the build-year range (1940, 1965, 1990, 2007, 2019).
  - Otherwise, or if the build year isn't known, the system is assumed replaced once: age = (low + high) ÷ 4, or low ÷ 2 when there's no high figure. `watch_at_least` is then true, but since 2026-12-03 it no longer sets the status.
  - The find-the-real-age tip is added on estimated rows.
- **No life figure on record:** the year is only set when the buyer gave an age.

**Status** as of `asOf`, by age only (Dapo's review of e0a31e9, 2026-12-03):
- Past the high end: Plan to replace.
- From the low end to the high end: Watch.
- Below the low end: OK. An estimated age never sets Watch by itself; estimated rows say "Estimated age. Check the label to be sure."
- Open-ended figures never reach Plan to replace. No figure on record means no status, and the text "No typical life on record. Ask a pro at your next service."

**Task costs** (Dapo's review of 495c0c3, C1, engine 0.7.5): a task's cost shows only when one of its sources backs the figure, meaning a claim lists `cost` in its fields (`costSourced` in tasks.ts). No task has one yet, so `cost` is null on every task and after-storm job. They come back one by one as each figure is sourced.

**What's coming cost:**
- Comes from `data/costs/whats-coming-sources.json`, through each system's new `cost_system` key.
- Uses the row for the buyer's country with role primary or gap_fill, and its `pdf_low`, `pdf_high`, `pdf_open_ended` and `pdf_note`.
- Rows added 2026-12-02 for oil and electric furnaces, mini-splits and US heat pumps. Canada: Enbridge Sustain (oil and electric furnaces), HomeStars (mini-split). US: HomeGuide primary, This Old House cross-check. A system with no rows gets no cost (null).

## 9. Emergency rows and contractor trades (stage 3)

- **Source:** `data/emergency.json`, word for word from the worksheet spec, Tab 4 and Tab 6.
- **Which rows:** a row shows when every shows-when condition is yes. A condition that depends on a "not sure" answer doesn't count as yes, so the furnace switch row needs a known furnace. Gas type "not sure" is named in the rules, so it shows both the gas and the propane rows.
- **Condo water line:** a condo's water line gets "Ask your building manager." added.
- **Trades:** in the Contractors order. The writers make the 12 rows and feed the first 8 to the Emergency tab.

## 10. Climate box

- Flags that apply (yes, or flood from the answer), with labels from `data/vocab.json`.
- Flags that are unknown.
- Every lookup date: MM-DD, "none" or unknown.
- Confidence, frost group, and the "frost dates estimated" mark.

## 11. Golden plans

- Each of the five sample homes (`packages/core/test/homes/`, as of 1 March 2027) has its full plan in `packages/core/test/golden/`.
- `npm test` compares every run with these files byte for byte. The plan carries the data version, so any change to the engine or the data shows up as a failing test with a diff to review.
- After a reviewed change, `npm run golden` rewrites them. The readable summary is `data/review/engine-homes.md`.

## 12. Still to come

- The First 90 days / Catch-up checklist (owned_years), with the PDF writer.
