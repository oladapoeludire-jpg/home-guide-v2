# Frost-free places and termites: checks for Dapo's decisions 6 and 7

Report only. No data, task or climate script was changed. Written 2026-12-01 after Dapo's decisions on the architecture plan (f8c4293). Counts come from `scripts/checks/frost_free_check.py` (new, read-only), which reads `data/climate/provenance.jsonl.gz` and `data/climate/lookup.json`.

---

## Decision 7: frost-free places

Dapo's decision: no frost dates at all in frost-free places (not the backup ones), hide frost-tied tasks there, and use the hot-place rule for the heating and cooling seasons. Check every place that gets backup frost dates.

### Who gets backup frost dates today

**1,312 places**, all in the US, get the backup dates (last frost 1 March, first frost 1 December). There are none in Canada. Another **43 ZIP3 fallback keys** carry the same dates (they aren't in the provenance file, so they can't be split below).

The build gives the backup dates when frost happens in fewer than half of years. That share comes from NCEI 1991–2020 normals: the yearly chance of a minimum at or below 32 °F (0 °C), from 217 stations.

| Share of years with a frost | Places | By state or territory |
|---|---|---|
| **0% (no frost in any year)** | **439** | CA 146, PR 131, HI 96, FL 47, GU 7, VI 6, MP 3, no state 2, AS 1 |
| under 10% | 299 | CA 169, FL 123, AZ 4, no state 3 |
| 10% to under 25% | 303 | CA 162, FL 124, AZ 15, no state 2 |
| 25% to under 50% | 271 | FL 140, CA 87, TX 36, AZ 4, no state 3, NV 1 |

**How many are truly frost-free?** 439 have no frost in any year: Miami (33133), Los Angeles (90012), San Francisco (94103), Honolulu, most of Puerto Rico. The other 873 do get frost, just not in most years: Phoenix 85004 (17.5% of years), Orlando 32801 (35.3%). Your decision doesn't say what those 873 should get, so it's question 7a below.

**Not backups:** 5 Texas places (78070, 78132, 78133, 78623, 78676) also show 1 March and 1 December in the lookup, but the build marks them as calculated, or borrowed from a calculated neighbour, with frost every year. That match looks like a coincidence worth a second look. They aren't counted above.

### What "hide frost-tied tasks" would do (Miami's climate)

84 tasks anchor to a frost date: `last_frost`, `first_frost`, `first_frost_prep`, or `snowmelt` and `leaf_drop` (both work from the frost dates). Most use frost only as a "spring" or "fall" marker, such as the gutter clean, GFCI test, fire escape drill and well water test.

The list below is the tasks that pass Miami's climate rules. It isn't the Miami sample home: it counts every condition, including wells and mobile homes.

- **71 tasks** pass Miami's climate rules and would be hidden. **25 of them are safety tasks**: balcony-check-report, deck-structure-check, fire-escape-drill, garage-door-tuneup, generator-service, gfci-test, grill-safety-check, gutter-clean, heating-vents-clear, mobile-home-level-anchors, porch-check, roof-ground-inspection, tornado-shelter-plan, well-water-test and 11 more.
- The other 13 are already hidden in Miami by their own climate rules (for example, hard freeze or termites).

**This conflicts with decision 4** ("safety tasks never hidden"). It also hides general spring and fall upkeep that has nothing to do with frost. See question 7b.

### Heating season: there's no hot-place rule for it

The build has a hot-place rule for **cooling** only (Step 7):
- A hot place is one where every month's normal maximum is 15 °C or more.
- There the cooling season runs while the normal maximum is 29 °C or more, instead of 20 °C.

The **heating** season is when the normal monthly mean is below 10 °C. Where that never happens, the build uses the backup dates of 1 November to 1 March. There's no hot-place version to switch to.

| Heating season backup (1 Nov to 1 Mar) | Places |
|---|---|
| Monthly mean 10 °C or more all year (warm all year) | **3,484**: FL 993, CA 821, TX 712, LA 263, AZ 210, PR 131, HI 96, AL 85 (includes Houston and Phoenix) |
| No monthly data | 265: AK 90, MT 15, NM 15, CA 13, others |
| Monthly mean below 10 °C all year | 10: AK 8, 2 others |

So the heating question reaches far beyond the frost-free set: 1,305 of the 1,312 frost-backup places are among the 3,484. The 275 Alaska and no-data places are a separate problem. A cold place getting a 1 November to 1 March heating season is wrong in the other direction.

**22 heating-tied tasks** pass Miami's climate rules. **10 are safety tasks**: fuel-furnace-service, heating-clearance, boiler-service, baseboard-heater-clean, chimney-inspect-sweep, wood-burning-ash-check, gas-fireplace-service, wh-gas-vent-check, radon-test and radon-system-check. They need a date even where there's no heating season. See question 7c.

### Cooling season (hot-place rule already applied)

30,585 places use the 20 °C rule, 3,930 use the hot-place 29 °C rule, and 919 get the backup cooling season (1 April to 1 November):

| Why the cooling backup | Places |
|---|---|
| Hot place, but the normal maximum never reaches 29 °C (mild coasts) | 414: CA 360, HI 46, PR 6 |
| No monthly data | 265 (same places as above) |
| Normal maximum never reaches 20 °C (cold places) | 178: AK 90, CA 26, OR 16, CO 13, WA 11 |
| Hot place, 29 °C or more all year | 62: PR 52, GU 6, VI 3, AS 1 |

Miami is already calculated with the hot-place rule: cooling 20 May to 16 October.

### Lookup change needed later (not done now)

"No frost" is a third state, beside a real date and `????` (unknown). It needs a change to the short lookup format and a new lookup version, made through the climate build's own steps. Nothing has been changed.

### Questions for Dapo (decision 7)

- **7a. Cut-off for "frost-free".** Options:
  - 0% of years (439 places);
  - under 10% (738);
  - every place now on backups (1,312), where frost happens in fewer than half of years.

  My recommendation: under 10%, so that a frost every 20 years doesn't count. The 10–50% places keep frost tasks, dated from NCEI's 10%-probability frost dates if those are available. That needs checking.
- **7b. What to hide.** Options:
  - **(i)** Hide only tasks that are about frost. Most of these already hide through `hard_freeze` and `freeze_thaw`. Re-date the 71 "spring/fall" tasks from the cooling season: spring tasks a month before it starts, fall tasks after it ends.
  - **(ii)** Hide all 84 frost-anchored tasks except safety tasks, and re-date those as in (i).
  - **(iii)** Hide all 84, including the 25 safety tasks. This overrides decision 4.

  My recommendation: (i).
- **7c. Heating-tied tasks in warm-all-year places.** Options:
  - give them a fixed yearly date (no official basis);
  - tie them to the end of the cooling season;
  - choose a warmer heating threshold for hot places, which needs a source.

  My recommendation: the end of the cooling season, since the furnace or heat pump gets its service before the cooler months.
- **7d.** Should the 275 Alaska and no-data places be fixed in the same build step?

---

## Decision 6: termites (US, from the IRC map)

### Source and licence, as read

- **Page:** International Code Council, *2021 International Residential Code*, Chapter 3, Figure R318.4 "Termite Infestation Probability Map". Opened 2026-12-01 at https://codes.iccsafe.org/content/IRC2021P2/chapter-3-building-planning. The site labels that edition "historical". The figure number changes by edition: it was R301.2(6) or R301.2(7) in earlier editions.
- **Licence:** the page says "Copyright © 2026 International Code Council, Inc. All rights reserved." I found no open licence and no reuse terms. Turning the map into our own data, or showing it, would need ICC's permission.
- **Not county-based.** The map is four hand-drawn bands: very heavy, moderate to heavy, slight to moderate, none to slight. The lines cross states freely. Its note says "Lines defining areas are approximate only." The county-level part of the code is a different thing: each local jurisdiction writes "yes" or "no" for termite damage in its own copy of Table R301.2. That isn't a national dataset.
- **Coverage:** the lower 48 states only. No Alaska, Hawaii, Puerto Rico or territories.
- **No source is credited** on the figure or in the code text I read.
- **Possible original source (not confirmed):** secondary sites (pest-control companies, a building-code forum) say the map comes from the US Forest Service. The Forest Service booklet *Subterranean Termites: Their Prevention and Control in Buildings* (Home and Garden Bulletin 64, 2006) is listed on Treesearch (https://research.fs.usda.gov/treesearch/26674). Its abstract says termites occur "in all 50 States except Alaska". A US federal publication would normally be public domain. I haven't opened the booklet, so I don't know whether it has the map or what it says about reuse.

### Miami result

- **On the IRC map, by eye:** Miami is in **very heavy**. The whole Florida peninsula is very heavy.
- **What would show for a Miami house** if the US flag were turned on:
  - `termite-inspection` ("Book a termite inspection", yearly, priority 4);
  - `termite-prevention` ("Look for termite signs and remove what attracts them", yearly, priority 3);
  - priority boosts on 8 other tasks: crawl space, deck, porch, fence, shed, sill and rim joist, wood siding, firewood.
- **But both termite tasks anchor to `last_frost`.** Under decision 7 as worded (hide frost-tied tasks), Miami still gets no termite tasks. Under 7b option (i), they'd be re-dated to spring (about 20 April, a month before the cooling start of 20 May).

### Questions for Dapo (decision 6)

- **6a.** May I download and read the Forest Service booklet? File: Home and Garden Bulletin 64 (2006), PDF, 3.53 MB, from the Treesearch page above. If it has the map and is public domain, it replaces the ICC map as the source.
- **6b.** If the booklet doesn't work out: ask ICC for permission, or look for another source (for example, state extension termite maps)?
- **6c.** Which bands count as "termite zone"? My recommendation: very heavy and moderate to heavy. Decided once the source is settled.
- **6d.** Hawaii, Puerto Rico and the territories aren't on the IRC map. Hawaii has termites (it's one of the 49 states in the booklet's "all 50 States except Alaska"). How should they be handled?

---

# Round 2: Dapo's decisions on 07c1634 (2026-12-01)

**Approved by Dapo on 9f009d1 (2026-12-01).** `pipe-freeze-warning` stays everywhere. Built as Step 9: see [climate-step9.md](climate-step9.md).

Still a report and proposal only. No data, task or climate script was changed. The check script now also prints the heating proposal counts.

## Termites: Home and Garden Bulletin 64

### What I read

- **File:** *Subterranean Termites: Their Prevention and Control in Buildings*, USDA Forest Service, Home and Garden Bulletin 64, revised October 2006.
  - Downloaded 2026-12-01 from https://research.fs.usda.gov/download/treesearch/26674.pdf (the PDF link on the Treesearch page, with Dapo's approval).
  - 3,529,924 bytes, 38 pages. SHA-256 bc03dc93eaa8c31dd0f1c41547614128f4e3a3b81643780d9f853950ad90daff.
  - Saved in `~/home-guide-climate-raw/termites/`, outside the repo.
- **Authors:** Chris Peterson, Terence L. Wagner, Joseph E. Mulrooney and Thomas G. Shelton, "USDA Forest Service, Wood Products Insect Research Unit, Starkville, MS".
- **The map is Figure 1**, "Relative hazard of subterranean termite infestations in the United States" (page 1).
  - It has the same four bands as the IRC map: Region I Very Heavy, Region II Moderate to Heavy, Region III Slight to Moderate, Region IV None to Slight.
  - Unlike the IRC figure, it also covers **Hawaii (Region I)** and **Alaska (Region IV)**.
  - Puerto Rico and the territories aren't shown.
  - The IRC figure looks like this map with Alaska and Hawaii cropped out. Neither document says so.
- **Miami: Region I, Very Heavy** (by eye; the whole Florida peninsula is Region I).

### Is it free to use?

**Very likely yes, for the bands; I'd not reuse the image itself.**

- **No copyright notice and no limits on reuse.** The bulletin has no copyright notice, no "all rights reserved" and no statement limiting reuse. I read the whole extracted text.
- **Written by federal employees.** The authors are listed as Forest Service staff. Under US law (17 U.S.C. § 105), works by federal employees in their official duties aren't protected by copyright.
- **Forest Service statements.** Archived Treesearch "About" pages describe Treesearch as delivering "public domain publications" by Forest Service scientists. A Forest Service copyright FAQ says the same about work written on official time.
  - These come from search results and archived copies, so they're background, not the main evidence.
- **One caveat.** The acknowledgments say "Colorized line drawings were prepared or redrawn by Beth Dishongh, Mississippi State University", a state university, not a federal agency.
  - Figure 1 is probably one of those drawings. The drawing itself may not be public domain, even though the bands it shows are the Forest Service's.
  - So I propose using **our own traced boundaries**, credited to the Forest Service, and never showing or copying the image.

Proposed credit, on the credits page: "Termite zones adapted from USDA Forest Service, *Subterranean Termites: Their Prevention and Control in Buildings*, Home and Garden Bulletin 64 (2006), Figure 1."

### Proposal: mapping the bands to US places (not done)

1. **Trace the three boundary lines** (I/II, II/III, III/IV) by hand into a small GeoJSON file.
   - Line the figure up with Census state boundaries at about 20 control points (state corners and coast points), then follow the band edges.
   - The figure is about 900 pixels wide for the lower 48, roughly 5 km per pixel. The bands are hand-drawn and approximate, so the traced lines are only as good as the drawing.
2. **Give each place a band** from its postal point: the same point the climate lookup uses, including the population-weighted overrides.
3. **Near a line, take the higher band.** Within 25 km of a band edge, the place gets the higher band. That errs toward showing the termite tasks.
4. **Which bands count as "termite zone":** Regions I and II = yes, III and IV = no (my 6c recommendation, applied).
5. **Outside the lower 48:**
   - Hawaii: Region I, yes.
   - Alaska: Region IV, no.
   - Puerto Rico and the territories: not on the map, so the flag is unknown, and the unknown-flag rule (open item 1 in docs/architecture.md) decides.
6. **Canada stays "no"** at launch.
7. **A check report** before anything is used:
   - counts by band and state;
   - a list of places within 25 km of a line, for you to spot-check;
   - a side-by-side with the IRC figure.
8. **Where the result goes.** The flag lands in the climate lookup through a new overlay step in the climate build, like the Step 8 fixes. That adds a file to `scripts/climate/full/` and a line to the assemble step, so it **needs your OK**, because you asked me not to change the climate build.

### Termite tasks in frost-free places

`termite-inspection` and `termite-prevention` anchor to `last_frost`. Where there are no frost dates, they get the fixed spring date below (decided), not a frost date.
- In Miami: `termite-prevention` around **15 March**, `termite-inspection` around **31 March**.
- Both before Saturday levelling.

## Frost-free and freeze-some-years places

### Three groups (by the share of years with a frost, NCEI 1991–2020)

| Group | Share of years with a frost | Places | What happens |
|---|---|---|---|
| Never freezes | 0% | 439 (+ up to 43 ZIP3 keys, unsplit) | No frost dates. Freeze-only tasks off. Everything else stays, safety always. |
| Freezes some years | more than 0%, under 50% | 873 | No frost dates. Freeze tasks stay, triggered by a freeze warning, not the calendar. |
| Freezes most years | 50% or more | all other places | No change: real frost dates. |

My 7a recommendation (frost-free = under 10%) **doesn't fit** your "never freezes" wording, so it's dropped. "Never freezes" is 0%.

The lookup will need a frost group per place, in place of the backup dates. It gets there through the climate build's own steps, which means a new lookup version. Not done.

### Tasks that use frost only as a date: fixed fallback dates (decided)

- **Which tasks:** 80 tasks anchor to a frost date (`last_frost`, `first_frost`, `first_frost_prep`, `snowmelt` or `leaf_drop`) only as a spring or fall marker. That's the 84 frost-anchored tasks minus the four freeze-only ones below.
- **Their dates in both no-frost groups:**
  - **Spring anchor: 1 March** (for `last_frost` and `snowmelt`).
  - **Fall anchor: 1 December** (for `first_frost`, `first_frost_prep` and `leaf_drop`).
  - Each task's own offset still applies.
- **Why these dates:** they're the same days as today's backups, so no buyer's date moves. The difference is that the plan never calls them frost dates. They're labelled as fixed dates for places without frost.
- **Tell me if you want other dates.** Neither date has an official basis (Step 6 said so).

My 7b recommendation (re-date from the cooling season) **doesn't fit** your fixed-date rule, so it's dropped.

### Freeze tasks

- **Freeze-only tasks:** the 7 tasks that require `hard_freeze`:
  - ac-fall-shutdown, winter-humidity-check, pool-close;
  - outdoor-tap-winterize and outdoor-tap-reopen;
  - pipe-insulate, sprinkler-winterize.

  None is a safety task. All 7 are hidden today in both no-frost groups, because `hard_freeze` is "no" there.
- **Never-freezes group:** they stay off.
- **Freezes-some-years group:** proposal:
  - **outdoor-tap-winterize, pipe-insulate, sprinkler-winterize and pool-close** become "when a freeze warning is issued" items. They go on a short PDF list beside "After a storm", with no calendar date and no row on My tasks (the same treatment as the after-storm tasks).
  - **outdoor-tap-reopen** becomes "after the freeze passes" on the same list.
  - **ac-fall-shutdown and winter-humidity-check** stay off. Neither is something you do because a freeze warning came.
  - Remember outdoor-tap-winterize and outdoor-tap-reopen also need `has_outdoor_tap`, which the form never asks (open item 6 in docs/architecture.md).
- **Where warnings come from:** the guide doesn't watch the weather. The engine has no network, and a live weather feed would be a paid service. The buyer acts on their local freeze warning, and a monthly email in the coldest months can remind them. A live feed could be a later option, and it comes back to you first.
- **Conflict with your safety rule:** `pipe-freeze-warning` is a safety task. It's already triggered by a freeze warning and has no climate rule, so today it shows everywhere, including Miami.
  - "Never hide a safety task" keeps it in never-freeze places.
  - "Freeze-only tasks are off" would remove it.
  - Under your safety rule it **stays**. Say if you want it off in the 439 never-freeze places.

## Heating season: hot-place rule (proposal)

Today the heating season runs while the normal monthly mean is below 10 °C. Where it never gets that cold, the build uses the backup 1 November to 1 March. That covers 3,484 warm-all-year places.

**Proposal, like the cooling rule:**
- **Which places:** where the monthly mean is 10 °C or more all year.
- **The rule:** the heating season runs while the normal monthly mean is below **18 °C**. 18 °C is the base Environment and Climate Change Canada uses for heating degree-days: its climate glossary counts degrees below 18 °C. I saw that in a search result, not on the page itself; I'll open the page at the build step. NOAA uses 65 °F, about the same.
- **Source data:** the same NCEI and ECCC normals the build already uses.
- **Other places:** unchanged.

| Result in the 3,484 warm-all-year places | Places |
|---|---|
| Get a real heating season from local normals | 2,917 (Houston 9 Nov–19 Mar, New Orleans 8 Nov–20 Mar, Phoenix 17 Nov–7 Mar, Orlando 12 Dec–16 Feb, Los Angeles 8 Nov–25 Apr) |
| Mean 18 °C or more all year: no heating season | 497 (Miami, Honolulu, most of Puerto Rico) |
| Mean below 18 °C all year (cool coasts, such as San Francisco 94103) | 70 |

**Heating-tied tasks where the rule finds no season** (the 497 and the 70): my 7c recommendation, applied.
- They're dated from the **end of the cooling season**: Miami about 16 October, San Francisco about 24 October.
- Where there's no cooling end either (the 62 places hot all year), they use a fixed **1 November**. No official basis; tell me if you want another date.
- No safety task is hidden. Equipment tasks still show only when the home has that equipment.

**Seasonal monthly tasks** (filter checks, ash checks) where there's no heating season have no heating window. hvac-filter-check still runs in its cooling window.

**7d (applied as a recommendation):** fix the 275 places with no monthly data or cold all year (mostly Alaska) in the same build step. Today they also get the 1 November to 1 March backup, which is wrong for a cold place. The fix will be proposed with that step.

## How my 6a–7d recommendations fit your rules

| # | My recommendation | Result |
|---|---|---|
| 6a | Read the Forest Service bulletin | Done. Very likely free to use for the bands (see the caveat above). |
| 6b | Ask ICC or find another source if 6a fails | Not needed. |
| 6c | Regions I and II = termite zone | Applied in the mapping proposal. |
| 6d | Hawaii, Puerto Rico, territories | Hawaii is on the Forest Service map (Region I = yes). Puerto Rico and territories = unknown, so open item 1 decides. |
| 7a | Frost-free = under 10% of years | **Doesn't fit** "never freezes". Dropped: frost-free = 0%. |
| 7b | Re-date frost-only tasks from the cooling season | **Doesn't fit** your fixed fallback date rule. Dropped: fixed 1 March and 1 December. |
| 7c | Heating-tied tasks from the end of the cooling season | Fits, as the fallback when the hot-place heating rule finds no season. |
| 7d | Fix the Alaska and no-data places in the same step | Applied. |

**Needs your OK before building:** the termite overlay, the frost group, the hot-place heating rule and the Alaska fix all go into the climate lookup. That means adding a new overlay step to the climate build, in the same way the Step 8 fixes were added.
