# Step 5: merge proposals for near-duplicate tasks

Report only. Nothing in `data/tasks/` was changed. Machine-readable version: `merges-step5.json`.

## Summary

| group | tasks | proposal | surviving id | my decision needed? |
|---|---|---|---|---|
| G1 (known pair) | hvac-filter-check, hvac-filter-check-cooling | merge | hvac-filter-check | yes |
| G2 (known pair) | heating-vents-clear, heating-vents-after-snow | trim | — | yes |
| G3 (known pair) | hrv-erv-filters, hrv-erv-core-hoods | keep | — | yes |
| G4 (known pair) | downspout-extensions, spring-melt-prep | trim | — | yes |
| G5 (known pair) | exterior-caulking, fibre-cement-check | merge | exterior-caulking | yes |
| G6 | flood-season-prep, sump-pump-test, backwater-valve-check | trim | — | yes |
| G7 | fall-leaf-cleanup, window-wells-clear, gutter-clean | trim | — | yes |
| G8 | supply-pipe-material, lead-service-line | keep | — | no |
| G9 | pool-open, pool-safety-check | keep | — | no |
| G10 | termite-inspection, termite-prevention | keep | — | no |
| G11 | wood-siding-rot-check, trim-paint-touchup, soffit-fascia-check | keep | — | no |
| G12 | exterior-vent-hoods, exterior-caulking | keep | — | no |
| G13 | window-check, basement-egress-check, window-wells-clear | keep | — | no |
| G14 | fixture-leak-check, water-meter-leak-test, appliance-supply-lines | keep | — | no |
| G15 | deck-clean, deck-structure-check | keep | — | no |
| G16 | humidifier-startup, humidifier-shutdown | keep | — | no |
| G17 | basement-moisture-check, basement-after-heavy-rain | keep | — | no |

Totals: 2 merges, 4 trims, 11 keep as they are. If you approve everything, the task count goes from 172 to 170.

## G1: hvac-filter-check + hvac-filter-check-cooling

**Proposal: merge.** Surviving id: `hvac-filter-check`.

Overlap: Same filter, same check, same monthly frequency; only the season differs.

Merged task:

```json
{
  "id": "hvac-filter-check",
  "title": "Check the furnace or air handler filter",
  "why": "A clogged filter makes the system work harder, wastes energy and can shorten the life of the blower and heat exchanger. With central AC or a ducted heat pump, it also hurts cooling and can freeze the indoor coil.",
  "how": [
    {
      "text": "Turn the system off at the thermostat."
    },
    {
      "text": "Slide the filter out and hold it up to a light."
    },
    {
      "text": "If you can't see light through it, replace it with the same size and type. Follow the interval on the filter's packaging."
    },
    {
      "text": "Make sure the airflow arrow on the new filter points toward the blower."
    }
  ],
  "how_short": [
    "Hold the filter up to a light.",
    "No light through it? Swap in the same size, arrow toward the blower."
  ],
  "frequency": "monthly",
  "timing": [
    {
      "season": "heating"
    },
    {
      "season": "cooling",
      "if": "cooling_type=central_ac,heat_pump"
    }
  ],
  "conditions": [
    "has_forced_air"
  ],
  "climate_requires": [],
  "climate_boost": [
    "extreme_heat",
    "wildfire_risk"
  ],
  "priority": 4,
  "safety": false,
  "sources": [],
  "legacy_sources": [
    {
      "org": "energy.gov",
      "title": "Furnaces and Boilers"
    },
    {
      "org": "energy.gov",
      "title": "Maintaining Your Air Conditioner"
    }
  ],
  "replaces": [
    "hvac-filter-check-cooling"
  ]
}
```

Other fields (category, minutes, who, cost, condo note) are kept from the surviving task.

- The cooling task's conditions (forced air plus central AC or heat pump) are a subset of the survivor's (forced air), so no home loses the task.
- Timing needs one new rule: a second season that only applies when the home has central AC or a heat pump (written as an "if" on the cooling season). The engine isn't built yet, so this is a format choice, not a code change.
- Neither task has verified sources yet; the two name-only legacy sources are combined.
- Side effect: the cooling task's priority boosts (extreme heat, wildfire risk) now apply to the whole merged task, including heating-season reminders.

**Your decision**

- Approve the merge.
- Timing: approve the conditional cooling season (recommended), or use year-round monthly checks for every forced-air home (simpler, but homes without AC get summer reminders they don't need).

## G2: heating-vents-clear + heating-vents-after-snow

**Proposal: trim.**

Overlap: Same vents and action. The yearly task already says to check again after every heavy snowfall, which is exactly what the after-storm task does.

Why: A yearly pre-winter check and an after-storm event task are both needed; only the repeated line goes.

- `heating-vents-clear` `how[2]`
  - Now: Check again after every heavy snowfall or drifting storm.
  - Proposed: (remove this line)
  - Why: The after-snow task fires after each heavy snowfall, so this line repeats it.
  - Sources that cite this line: Health Canada: Carbon monoxide: Preventing exposure
- `heating-vents-clear` `how_short[1]`
  - Now: Brush them clear, and check again after every big snowfall.
  - Proposed: Brush them clear of snow, ice and leaves.
  - Why: Same reason.
  - Sources that cite this line: Health Canada: Carbon monoxide: Preventing exposure; Government of Ontario: Carbon monoxide safety; U.S. Consumer Product Safety Commission (CPSC): CPSC Issues Winter Weather Safety Tips to Prevent Fires and Carbon Monoxide Poisoning

- When applied, the sources that cite how[2] will have that field removed from their "supports".

**Your decision**

- Approve the trim.

## G3: hrv-erv-filters + hrv-erv-core-hoods

**Proposal: keep.**

Overlap: Same unit, and the yearly core/hood clean falls on the same fall date as the first of the two filter cleanings.

Why: Different frequencies (filters twice a year, core and hoods once a year) and no repeated steps. A merged task would need a per-step frequency, which the format doesn't have, and its "how" would grow to six steps. Because both land on the same fall date, the PDF and calendar can show them together.

**Your decision**

- Approve keeping both.

## G4: downspout-extensions + spring-melt-prep

**Proposal: trim.**

Overlap: Same date (a week before snowmelt) for non-condo homes. Both touch downspout extensions, and spring-melt-prep also repeats the sump pump check.

Why: Not a merge: spring-melt-prep only applies in heavy-snow climates, while downspout-extensions applies everywhere. Climate flags can't be used as step conditions, so a merged task couldn't hide the melt steps from homes without snow.

- `spring-melt-prep` `how[1]`
  - Now: Clear ice and snow from downspout outlets and extensions, and from the street drain in front of your home.
  - Proposed: Clear ice and snow from downspout outlets and from the street drain in front of your home.
  - Why: Extensions stay with downspout-extensions, which applies to every non-condo home; the melt task keeps the ice clearing.
- `spring-melt-prep` `how[2]`
  - Now: Check the sump pump runs and its discharge line is clear and not frozen.
  - Proposed: (remove this line)
  - Why: sump-pump-test runs a week earlier (two weeks before snowmelt) for every home with a sump pump and already checks the discharge line isn't frozen.

**Your decision**

- Approve both trims.

## G5: exterior-caulking + fibre-cement-check

**Proposal: merge.** Surviving id: `exterior-caulking`.

Overlap: Same date and the same main action (re-caulking joints at trim and windows); fibre cement adds paint and board-end checks.

Merged task:

```json
{
  "id": "exterior-caulking",
  "title": "Re-caulk gaps around windows, doors and wall openings",
  "why": "Gaps where windows, doors, pipes, vents and wires pass through walls let in rain, drafts and insects. They're cheap to seal and costly to ignore.",
  "how": [
    {
      "text": "Walk around and check caulk where windows, doors, trim, vents, pipes and wires meet the siding."
    },
    {
      "text": "On a dry day within the caulk's temperature range, cut out cracked caulk and fill gaps with exterior-grade sealant."
    },
    {
      "text": "Don't caulk weep holes or the bottom edge of windows meant to drain."
    },
    {
      "text": "On fibre cement siding, also check caulk at board ends and butt joints, touch up chipped or faded paint, and keep boards clear of soil and wet debris. Use the sealant the siding maker recommends.",
      "if": "siding_material=fibre_cement"
    }
  ],
  "how_short": [
    "Check caulk around windows, doors, vents and pipes.",
    "Replace cracked caulk on a dry day; leave drain holes open."
  ],
  "frequency": "yearly",
  "timing": [
    {
      "anchor": "last_frost",
      "offset_days": 30
    }
  ],
  "conditions": [
    "!home_type=condo"
  ],
  "climate_requires": [],
  "climate_boost": [
    "heavy_rain",
    "high_wind",
    "freeze_thaw",
    "extreme_heat"
  ],
  "priority": 3,
  "safety": false,
  "sources": [],
  "legacy_sources": [
    {
      "org": "energy.gov",
      "title": "Caulking"
    },
    {
      "org": "Manufacturer guidance",
      "title": "Fibre cement siding care and maintenance guide"
    }
  ],
  "replaces": [
    "fibre-cement-check"
  ]
}
```

Other fields (category, minutes, who, cost, condo note) are kept from the surviving task.

- exterior-caulking already applies to every non-condo home, which includes every home that got fibre-cement-check, so no home loses it. The fibre-cement steps show only when the siding is fibre cement.
- The merged "how" is four steps.
- Side effect: fibre-cement-check's "extreme_heat" priority boost now applies to the caulking task in every hot climate, not just for fibre cement homes.
- Minutes stay at exterior-caulking's 45–90; fibre cement homes lose the separate 20–30 minute slot, which the wider range should cover.

**Your decision**

- Approve the merge.
- Accept the wider extreme-heat boost, or drop it from the merged task.

## G6: flood-season-prep + sump-pump-test + backwater-valve-check

**Proposal: trim.**

Overlap: flood-season-prep's last step ("Test the sump pump and backup, and check the backwater valve") repeats two dedicated tasks that run a week later for every home with that equipment.

Why: The flood prep task itself stays; only the repeated step goes.

- `flood-season-prep` `how[3]`
  - Now: Test the sump pump and backup, and check the backwater valve.
  - Proposed: (remove this line)
  - Why: sump-pump-test and backwater-valve-check both run two weeks before snowmelt for every home that has the equipment, not only flood-prone ones.

**Your decision**

- Approve the trim.

## G7: fall-leaf-cleanup + window-wells-clear + gutter-clean

**Proposal: trim.**

Overlap: All three fall one week after leaf drop. fall-leaf-cleanup also tells people to clear window wells, which window-wells-clear covers for every home with them.

Why: Gutters (a ladder job) and yard leaves are different work; only the window-well line repeats.

- `fall-leaf-cleanup` `how[1]`
  - Now: Clear leaves from the street drain in front of your home, window wells, and the base of walls and fences.
  - Proposed: Clear leaves from the street drain in front of your home and the base of walls and fences.
  - Why: Window wells have their own task on the same day.

**Your decision**

- Approve the trim.

## G8: supply-pipe-material + lead-service-line

**Proposal: keep.**

Overlap: Both are one-time checks of the home's water pipes with the same conditions.

Why: Different hazards: lead is a health risk with its own safety steps and sources, while polybutylene and galvanized pipes are a leak risk. Merging would bury the lead safety advice.

## G9: pool-open + pool-safety-check

**Proposal: keep.**

Overlap: Same date (two weeks before cooling season) for homes with a pool.

Why: No repeated steps: one is equipment and water start-up, the other is the priority-5 drowning-prevention check. Keeping the safety check separate keeps it visible.

## G10: termite-inspection + termite-prevention

**Proposal: keep.**

Overlap: Same pest, same climate flag, two weeks apart.

Why: One books a professional inspection, the other is the homeowner's own prevention between inspections.

## G11: wood-siding-rot-check + trim-paint-touchup + soffit-fascia-check

**Proposal: keep.**

Overlap: All look for peeling paint and soft wood on the outside of the house.

Why: Different parts of the house (siding, trim and sills, roof edge) and different conditions (wood siding only vs. all non-condo homes). Overlap is small.

## G12: exterior-vent-hoods + exterior-caulking

**Proposal: keep.**

Overlap: Both mention sealing around vents.

Why: The vent task is about flaps, screens and nests, in fall; caulking is a spring job. One shared phrase isn't worth a trim.

## G13: window-check + basement-egress-check + window-wells-clear

**Proposal: keep.**

Overlap: All three mention bedroom windows opening for escape.

Why: Each covers a different case (all windows; basement bedrooms; window wells). The repeated escape line is a short safety reminder worth keeping in each.

## G14: fixture-leak-check + water-meter-leak-test + appliance-supply-lines

**Proposal: keep.**

Overlap: All are yearly leak checks with flexible timing.

Why: Different places (fixtures, hidden pipes via the meter, appliance hoses); the meter test only applies to city water.

## G15: deck-clean + deck-structure-check

**Proposal: keep.**

Overlap: Same deck, a week apart in spring.

Why: Cleaning versus a safety inspection of the structure; merging would hide the priority-4 safety check inside a cleaning task.

## G16: humidifier-startup + humidifier-shutdown

**Proposal: keep.**

Overlap: Same equipment, opposite seasons.

Why: Opposite actions (start-up vs. shut-down). Same for the other seasonal open/close pairs, which were checked and are kept: outdoor-tap-winterize/reopen, sprinkler-winterize/startup, pool-open/close, ac-spring-startup/ac-fall-shutdown.

## G17: basement-moisture-check + basement-after-heavy-rain

**Proposal: keep.**

Overlap: Same basement, same goal of finding water.

Why: A yearly check and an after-storm event task; the event task is the moment water actually shows where it gets in.
