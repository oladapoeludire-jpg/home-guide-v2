# After launch: group C from the sweep (2026-12-04)

The sweep (Dapo's review of c7cdd66) runs automatic checks on 90 test homes: plan, PDF, tracker, calendar and 12 monthly emails each. It covers 4 home types in 9 places, 2 set-ups each, plus 2 "not sure" homes per place. The code is in `packages/sweep/`, and `node packages/sweep/scripts/sweep.ts` prints the report.

Group A (safety or factual errors) and group B (fit errors with a clear rule) were fixed; see `docs/engine-spec.md` §3.8, §4.1 and the commit. Everything below is group C: polish or a judgement call, left for Dapo.

- Each item has the same id in `packages/sweep/src/after-launch.ts`. The sweep tests leave these out, and fail when an item stops turning up, so take it off both lists when it's fixed.
- Counts are test homes out of 90.

## Needs sources (on Dapo's list, but fixing it would mean new figures)

The rule is "every cost has a source" and "every row has a typical life". Fixing either needs a source, and the brief says not to invent one, so these stay here.

| Id | What | Homes | Why not fixed | Possible fix |
|---|---|---|---|---|
| C1 | **Task costs have no source.** 71 tasks show a cost, all marked "(estimate)". None has a source for the cost itself. 43 of them have no source of any kind (`sources: []`, only `legacy_sources`). | 90 | Needs a source for each figure. | Source the 71 figures. Or, the safe stopgap: stop showing task costs that have no source (one switch in the engine). That removes the Cost line from most cards. |
| C2 | **Four My home rows have no typical life:** in-floor heating, wood stove, heat pump water heater, and "Roof: type not sure". The rows show with a blank life. | 34 | Dapo's rule for the baseboard was "sourced, else leave out". No source has been found yet for these. | Find a source for each, or drop the row. |

## Climate wording

| Id | What | Homes | Why not fixed |
|---|---|---|---|
| C3 | **Hurricane wording where there is no hurricane risk.** The after-storm job and PDF heading "When a wind or hurricane warning is issued" (a safety job) shows in every home. So does the outdoor furniture step "When a high wind, hurricane or wildfire warning is issued". The Toronto condo sample still shows it. | 60 | Safety wording, and there's no variant for "no hurricane risk" yet. Possible fix: a title without "or hurricane" where the flag is off. |
| C4 | **"Embers" in three explanations where wildfire is not a risk:** chimney-exterior-check, gutter-clean and fall-leaf-cleanup. | 27 | Explanation text, not a step. Drop the sentence where there's no wildfire risk? |
| C5 | **"Ice dams" in three explanations in Houston,** which freezes but has no ice dam risk: attic-inspect, attic-insulation-level, and gutter-clean where it keeps its own words. | 14 | The no-snow wording for attic-inspect would also drop "frosty roof sheathing", and attic-insulation-level has no other wording. |
| C6 | **"Snow removal" in the condo bylaws step in Miami** ("Find out who maintains the roof, siding, windows, landscaping and snow removal"). | 15 | Know your home steps have no climate wording yet. |
| C20 | **Snow wording left in five jobs in Houston and Phoenix:** heat-pump-outdoor-clear, downspout-extensions and attic-inspect, whose no-frost wording would also drop freeze advice (the defrost cycle, "a walkway that freezes", frosty sheathing); and two safety jobs, heating-vents-clear and tree-check, which keep their sourced wording. | 17 | Needs wording that keeps the freeze advice without the snow, and sourced safety wording. |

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
| C22 | **A condo's month notes talk about the outside of a house:** March "Walk around the outside of your home", May "Start the outside jobs", July "keep up with the yard", October "Keep gutters, drains and vents clear", November "Close out the outdoor season" (and the no-frost "outside jobs"). Shown on the PDF month pages and in the emails. A condo version of each note would be new wording. | 27 |
| C23 | "Write the model numbers and your furnace filter size..." in Know your home for homes without a furnace. | 54 |

## Dates

| Id | What | Homes |
|---|---|---|
| C21 | **Twice-yearly jobs less than three months apart.** Examples: the well water test in Fairbanks and rural Ontario (42 to 63 days, late June and August), the garage door tune-up, and fire escape drills in January and March. Some come from the two frost anchors being close; others come from levelling moving one date. No rule sets a minimum gap. Is 3 months right? Two northern postal areas with a frost-free summer under 60 days (V0L, X0B) also get close dates, since moving them to March and December would put the jobs in deep winter. | 37 |

## How the checks decide (my own calls, for Dapo to review)

- **Reviewed and kept.** `OPTIONAL_WORDING` in `packages/sweep/src/checks.ts` lists 33 phrases, each tied to one task. Each names a part only as an option, an example or a condition, so the check skips it. Examples: "if you have gas or a garage", "a basement or storm shelter, or else...", "or run through the dishwasher", "the furnace or air handler".
- **Lists of places.** A part named in a list of three or more ("gutters, downspouts, siding and the AC fins") doesn't count as a job for that part.
- **Two choices.** A line that names a missing part next to one the home has ("the basement or crawl space") doesn't count.
- **Yes/no defaults.** A yes/no question left blank takes its default, which counts as the answer, since there's no "not sure" for those.
- **Condo extras.** The extra condo words are roof, yard, grading, landscaping, siding, soffits and fascia. "Outside walls" is left out, because a unit has outside walls ("cabinet doors under sinks on outside walls").
- **Costs.** The cost check reads "the task has a source". No task has a cost-specific source, so C1 really covers all 71 task costs.
- **Replacement costs.** A cost on a My home row must come from an entry in `data/costs/whats-coming-sources.json` with a page, a quote and a status of confirmed, confirmed with conflict, or partial. A shown range that differs from the quote needs a note. No shown cost fails.
- **Know your home.** Safety items need a source, and the §3.3a flags are checked there too. All pass.
- **Off-season check for yearly jobs.** A job whose How often names an event ("after the last frost") fails when its date is more than 92 days from that event. That's a stand-in for the §4.8 season windows, not the windows themselves.
- **Known climate wording.** The PDF's climate notes ("Frost doesn't happen here...", "No regular heating season here.") and "freeze the indoor coil" (an AC coil can ice up anywhere, already listed in engine-spec §3.8) are allowed.
