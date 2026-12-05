# After launch: group C from the sweep (2026-12-04)

The sweep (Dapo's review of c7cdd66) runs automatic checks on 90 test homes: plan, PDF, tracker, calendar, 12 monthly emails and the phone plan page (opened on the start date and at each email's month) each. It covers 4 home types in 9 places, 2 set-ups each, plus 2 "not sure" homes per place. The code is in `packages/sweep/`, and `node packages/sweep/scripts/sweep.ts` prints the report.

Group A (safety or factual errors) and group B (fit errors with a clear rule) were fixed; see `docs/engine-spec.md` §3.8, §4.1 and the commit. Everything below is group C: polish or a judgement call, left for Dapo.

- Each item has the same id in `packages/sweep/src/after-launch.ts`. The sweep tests leave these out, and fail when an item stops turning up, so take it off both lists when it's fixed.
- Counts are test homes out of 90.

## Fixed after Dapo's review of 495c0c3

These were taken off the list (engine 0.7.5):

- **C1, task costs.** A task's cost shows only when one of its sources backs the figure itself (a claim with `cost` in its fields). No task has one yet, so no task card or tracker row shows a cost. The What's coming and My home replacement costs stay, because they're sourced. Task costs come back one by one as each figure is sourced, alongside the sourcing work for the 103 tasks.
- **C2, rows with no typical life.** In-floor heating, wood stove, heat pump water heater and "Roof: type not sure" are left out of My home and What's coming until each is sourced, as with the baseboard.
- **C3, hurricane wording.** Where the hurricane flag is off, the after-storm job is "When a high wind warning is issued" and the outdoor furniture step says "When a high wind or wildfire warning is issued...". The steps are unchanged, and homes with hurricane risk (or an unknown flag) keep the old wording.
- **C21, twice-yearly spacing.** Twice-a-year jobs are at least 3 months (90 days) apart. Where the season leaves no room, a non-safety job is done once a year: for example window wells in Vancouver, where leaf fall and snowmelt are nine weeks apart (about 6,240 of 36,330 postal areas for window wells, 3,910 for yard equipment; see engine-spec §5.3). Short northern summers (V0L, X0B) are the exception. Still open: the well water test (a safety job) stays under 90 days apart in 14 to 35 high, cold US ZIPs, because both visits must stay in the summer window.
- **C22, condo month notes.** Condos get their own March, May, July, October and November notes, and a no-frost November note. They talk about the unit, the balcony and reporting to the board, and a condo without a balcony gets a version that doesn't mention one.

## Climate wording

| Id | What | Homes | Why not fixed |
|---|---|---|---|
| C4 | **"Embers" in three explanations where wildfire is not a risk:** chimney-exterior-check, gutter-clean and fall-leaf-cleanup. | 27 | Explanation text, not a step. Drop the sentence where there's no wildfire risk? |
| C5 | **"Ice dams" in three explanations in Houston,** which freezes but has no ice dam risk: attic-inspect, attic-insulation-level, and gutter-clean where it keeps its own words. | 14 | The no-snow wording for attic-inspect would also drop "frosty roof sheathing", and attic-insulation-level has no other wording. |
| C6 | **"Snow removal" in the condo bylaws step in Miami, Houston and Phoenix** ("Find out who maintains the roof, siding, windows, landscaping and snow removal"), in the PDF and the phone page. | 15 | Know your home steps have no climate wording yet. |
| C20 | **Snow wording left in five jobs in Houston and Phoenix:** heat-pump-outdoor-clear, downspout-extensions and attic-inspect, whose no-frost wording would also drop freeze advice (the defrost cycle, "a walkway that freezes", frosty sheathing); and two safety jobs, heating-vents-clear and tree-check, which keep their sourced wording. The phone page shows the full steps, so heat-pump-outdoor-clear's "keep snow away from the sides and top" also turns up there. | 17 | Needs wording that keeps the freeze advice without the snow, and sourced safety wording. |

## Home fit: wording that names a part the home doesn't have

None of these adds a job for a missing part. Each is one line inside a job the home does need. Most are safety steps (sourced wording), or short lines that can only change with new wording.

| Id | What | Homes |
|---|---|---|
| C7 | "Don't enter a flooded basement until the power is off..." in the flood clean-up (safety) for homes without a basement. | 54 |
| C8 | "Check the basement after heavy rain" (title and short line) for crawl space homes. | 16 |
| C9 | "Look for dents, cracked glass and granules in downspouts" after a hailstorm for homes without gutters. | 15 |
| C10 | Furnace and boiler wording in three safety jobs (heating-clearance, heating-vents-clear, heating-vents-after-snow) for homes whose fuel-burning heat is a wood stove, a fireplace or "other". | 15 |
| C11 | "Check washer, fridge and dishwasher water lines" for homes without a dishwasher. | 62 |
| C12 | "Open the access cap on the valve in your basement floor" for crawl space homes. | 8 |
| C13 | "Keep the window well clear..." for homes without window wells. | 14 |
| C14 | "...near baseboards, window frames or the attic" in the carpenter ant steps for condos. | 27 |
| C15 | "check the garage door to the house self-closes" (door weatherstripping) for homes without a garage. | 57 |
| C16 | "...and in the garage" in the extinguisher job (safety) for homes without a garage. | 57 |
| C17 | "...and in the basement" in the humid-season check for homes without a basement. | 72 |
| C18 | "Shovel snow away from the foundation and window wells" for homes without window wells. | 30 |
| C19 | "Wet or frosty? Run fans longer and lower the humidifier" for homes without a humidifier. | 45 |
| C23 | "Write the model numbers and your furnace filter size..." in Know your home for homes without a furnace. | 54 |

## How the checks decide (my own calls, for Dapo to review)

- **Reviewed and kept.** `OPTIONAL_WORDING` in `packages/sweep/src/checks.ts` lists 33 phrases, each tied to one task. Each names a part only as an option, an example or a condition, so the check skips it. Examples: "if you have gas or a garage", "a basement or storm shelter, or else...", "or run through the dishwasher", "the furnace or air handler".
- **Lists of places.** A part named in a list of three or more ("gutters, downspouts, siding and the AC fins") doesn't count as a job for that part.
- **Two choices.** A line that names a missing part next to one the home has ("the basement or crawl space") doesn't count.
- **Yes/no defaults.** A yes/no question left blank takes its default, which counts as the answer, since there's no "not sure" for those.
- **Condo extras.** The extra condo words are roof, yard, grading, landscaping, siding, soffits and fascia. "Outside walls" is left out, because a unit has outside walls ("cabinet doors under sinks on outside walls").
- **Task costs.** A task cost shown without a source for the figure fails (the C1 rule).
- **Replacement costs.** A cost on a My home row must come from an entry in `data/costs/whats-coming-sources.json` with a page, a quote and a status of confirmed, confirmed with conflict, or partial. A shown range that differs from the quote needs a note. No shown cost fails.
- **Know your home.** Safety items need a source, and the §3.3a flags are checked there too. All pass.
- **Off-season check for yearly jobs.** A job whose How often names an event ("after the last frost") fails when its date is more than 92 days from that event. That's a stand-in for the §4.8 season windows, not the windows themselves.
- **Known climate wording.** The PDF's climate notes ("Frost doesn't happen here...", "No regular heating season here.") and "freeze the indoor coil" (an AC coil can ice up anywhere, already listed in engine-spec §3.8) are allowed.

## Month pages

| Id | What | Homes |
|---|---|---|
| C24 | **Jobs due in the last days of the plan year fall after the 12 month pages.** The PDF and the phone page show 12 months from the start date's month, so a plan that starts on June 20 ends on June 19 the next year, and jobs dated June 1 to 19 of that year are on no month page (they're in the calendar and tracker). 86 jobs in 25 homes, all in plans that start mid-month. Found when the phone page joined the sweep; it was already so in the PDF. | 25 |

Ways to fix it, for Dapo: add a 13th month page when the plan starts after the 1st, or end the dated plan at the end of the 12th month (those jobs then come next year). Either changes the PDF's page count or the engine's dates, so I left it.
