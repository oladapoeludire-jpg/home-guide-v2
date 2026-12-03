# What moved: spring melt and the safety flags (2026-12-03)

These are Dapo's review items 1 and 2 on 6d3910c. Each list compares the five golden plans before and after the change. The output is made by the writers' own functions: next30 for Start here and the welcome email, monthJobs for the monthly emails, the PDF model for the month pages, and sortTasks for the log.

**What changed in the data:**
- **spring-melt-prep:** now 14 days before snowmelt (was 7) and priority 5 (was 3, which became 4 after the climate boost).
- **Safety flag removed from 12 tasks:** ac-spring-startup, roof-ground-inspection, roof-pro-inspection, flat-roof-inspect, skylight-check, soffit-fascia-check, shed-check, garage-door-tuneup, flood-season-prep, pipe-freeze-warning, gutter-clean and humid-season-humidity-check. 54 safety tasks remain.
- **pipe-freeze-warning:** now kept by a climate rule (any frost group except "never freezes"), not by the safety flag.

**Tasks that disappear because of a "not sure" answer: none in any of the five golden homes.**
- None of their "not sure" answers touch the 12 tasks.
- The only task that disappears is pipe-freeze-warning in Miami, because of the climate rule.

For other buyers, these answers would now hide a task when answered "not sure":
- **cooling type:** ac-spring-startup
- **roof material:** roof-ground-inspection and flat-roof-inspect
- **has a garage:** garage-door-tuneup. Its separate safety test, garage-door-safety-test, stays.
- **has a shed:** shed-check
- **has gutters:** gutter-clean
- **has skylights:** skylight-check

**No task is dropped for having no local season.** humid-season-humidity-check is anchored to the humid season start, not a seasonal monthly task.

**The calendar and the log** change only where a date moves (spring melt) and where the Safety mark comes off. The log's My tasks rows move only because spring melt's date changed. The rendered PDFs keep the same page count (Calgary 40, Toronto 31).

`[S]` marks a safety job.

## calgary-house
Tasks gone: none
After a storm gone: none
Dates or priority changed: 
  - spring-melt-prep: 2027-04-10 → 2027-04-03
  - spring-melt-prep: priority 4 → 5
Safety badge removed (PDF, log, calendar, emails): flood-season-prep, roof-ground-inspection, ac-spring-startup, gutter-clean, garage-door-tuneup, humid-season-humidity-check, soffit-fascia-check, roof-pro-inspection, pipe-freeze-warning
Start here and welcome "Start with": unchanged
Monthly emails: 
  - 2027-03 (6 jobs, 4 safety → 6 jobs, 3 safety)
      first five before: alarm-coverage-check[S], wildfire-defensible-space[S], lead-paint-check[S], flood-season-prep[S], supply-pipe-material
      first five after:  alarm-coverage-check[S], wildfire-defensible-space[S], lead-paint-check[S], flood-season-prep, supply-pipe-material
  - 2027-04 (6 jobs, 1 safety → 6 jobs, 1 safety)
      first five before: basement-moisture-check[S], sump-pump-test, downspout-extensions, spring-melt-prep, hail-season-prep
      first five after:  basement-moisture-check[S], spring-melt-prep, sump-pump-test, downspout-extensions, hail-season-prep
  - 2027-05 (12 jobs, 5 safety → 12 jobs, 3 safety)
      first five before: roof-ground-inspection[S], tornado-shelter-plan[S], gfci-test[S], extreme-heat-prep[S], ac-spring-startup[S]
      first five after:  tornado-shelter-plan[S], gfci-test[S], extreme-heat-prep[S], grading-check, roof-ground-inspection
  - 2027-06 (11 jobs, 7 safety → 11 jobs, 2 safety)
      first five before: gutter-clean[S], deck-structure-check[S], garage-door-tuneup[S], humid-season-humidity-check[S], fire-escape-drill[S]
      first five after:  deck-structure-check[S], fire-escape-drill[S], gutter-clean, garage-door-tuneup, humid-season-humidity-check
  - 2027-09 (9 jobs, 5 safety → 9 jobs, 4 safety)
      first five before: heating-vents-clear[S], radon-test[S], heating-clearance[S], garage-door-tuneup[S], gfci-test[S]
      first five after:  heating-vents-clear[S], radon-test[S], heating-clearance[S], gfci-test[S], outdoor-tap-winterize
  - 2027-10 (6 jobs, 2 safety → 6 jobs, 1 safety)
      first five before: gutter-clean[S], fire-escape-drill[S], floor-drain-refill, fall-leaf-cleanup, dishwasher-clean
      first five after:  fire-escape-drill[S], gutter-clean, floor-drain-refill, fall-leaf-cleanup, dishwasher-clean
PDF month pages that change: March 2027, April 2027, May 2027, June 2027, September 2027, October 2027
Log, My tasks rows: 80 → 80; rows in a new position: 3
Calendar: 88 → 88 dated events; only the dates listed above move, and the Safety mark goes from the titles above

## fairbanks-house
Tasks gone: none
After a storm gone: none
Dates or priority changed: 
  - spring-melt-prep: 2027-05-15 → 2027-05-08
  - spring-melt-prep: priority 4 → 5
Safety badge removed (PDF, log, calendar, emails): flood-season-prep, garage-door-tuneup, soffit-fascia-check, gutter-clean, humid-season-humidity-check, roof-pro-inspection, roof-ground-inspection, pipe-freeze-warning
Start here and welcome "Start with": unchanged
Monthly emails: 
  - 2027-05 (9 jobs, 5 safety → 9 jobs, 2 safety)
      first five before: flood-season-prep[S], extreme-heat-prep[S], gfci-test[S], garage-door-tuneup[S], soffit-fascia-check[S]
      first five after:  extreme-heat-prep[S], gfci-test[S], spring-melt-prep, downspout-extensions, flood-season-prep
  - 2027-06 (16 jobs, 7 safety → 16 jobs, 3 safety)
      first five before: gutter-clean[S], deck-structure-check[S], roof-ground-inspection[S], well-cap-inspect[S], well-water-test[S]
      first five after:  deck-structure-check[S], well-cap-inspect[S], well-water-test[S], grading-check, gutter-clean
  - 2027-08 (7 jobs, 3 safety → 7 jobs, 2 safety)
      first five before: radon-test[S], heating-clearance[S], garage-door-tuneup[S], outdoor-tap-winterize, winter-supplies
      first five after:  radon-test[S], heating-clearance[S], outdoor-tap-winterize, garage-door-tuneup, winter-supplies
  - 2027-10 (4 jobs, 2 safety → 4 jobs, 1 safety)
      first five before: gutter-clean[S], fire-escape-drill[S], well-pressure-tank-check, registers-returns-clear
      first five after:  fire-escape-drill[S], gutter-clean, well-pressure-tank-check, registers-returns-clear
PDF month pages that change: May 2027, June 2027, August 2027, October 2027
Log, My tasks rows: 78 → 78; rows in a new position: 2
Calendar: 83 → 83 dated events; only the dates listed above move, and the Safety mark goes from the titles above

## miami-house
Tasks gone: none
After a storm gone: pipe-freeze-warning (climate rule: it never freezes here)
Dates or priority changed: none
Safety badge removed (PDF, log, calendar, emails): flood-season-prep, gutter-clean, roof-ground-inspection, soffit-fascia-check, roof-pro-inspection, ac-spring-startup, humid-season-humidity-check
Start here and welcome "Start with": 
  before: Flood-proof the basement before the wet season [S] | Make sure downspouts drain away from the foundation | Pick and practise your tornado shelter spot [S] | Check you have enough smoke and CO alarms, and test them [S] | Clean and check the gutters [S]
  after:  Flood-proof the basement before the wet season | Make sure downspouts drain away from the foundation | Pick and practise your tornado shelter spot [S] | Check you have enough smoke and CO alarms, and test them [S] | Check the ground slopes away from the house
Monthly emails: 
  - 2027-03 (19 jobs, 9 safety → 19 jobs, 7 safety)
      first five before: flood-season-prep[S], tornado-shelter-plan[S], alarm-coverage-check[S], gutter-clean[S], gfci-test[S]
      first five after:  tornado-shelter-plan[S], alarm-coverage-check[S], gfci-test[S], lead-paint-check[S], lead-service-line[S]
  - 2027-04 (10 jobs, 3 safety → 10 jobs, 0 safety)
      first five before: roof-ground-inspection[S], soffit-fascia-check[S], roof-pro-inspection[S], termite-inspection, exterior-caulking
      first five after:  termite-inspection, roof-ground-inspection, exterior-caulking, window-tracks-weep-holes, soffit-fascia-check
  - 2027-05 (8 jobs, 5 safety → 8 jobs, 3 safety)
      first five before: pool-safety-check[S], hurricane-season-prep[S], extreme-heat-prep[S], ac-spring-startup[S], humid-season-humidity-check[S]
      first five after:  pool-safety-check[S], hurricane-season-prep[S], extreme-heat-prep[S], ac-spring-startup, humid-season-humidity-check
  - 2027-12 (6 jobs, 3 safety → 6 jobs, 2 safety)
      first five before: gutter-clean[S], gfci-test[S], tree-check[S], fall-leaf-cleanup, disposal-clean
      first five after:  gfci-test[S], tree-check[S], gutter-clean, fall-leaf-cleanup, disposal-clean
  - 2028-02 (4 jobs, 2 safety → 4 jobs, 1 safety)
      first five before: flood-season-prep[S], tornado-shelter-plan[S], downspout-extensions, yard-equipment-service
      first five after:  tornado-shelter-plan[S], flood-season-prep, downspout-extensions, yard-equipment-service
PDF month pages that change: March 2027, April 2027, May 2027, December 2027, February 2028
Log, My tasks rows: 72 → 72; order unchanged
Calendar: 78 → 78 dated events; only the dates listed above move, and the Safety mark goes from the titles above

## rural-propane
Tasks gone: none
After a storm gone: none
Dates or priority changed: 
  - spring-melt-prep: 2027-04-10 → 2027-04-03
  - spring-melt-prep: priority 4 → 5
Safety badge removed (PDF, log, calendar, emails): flood-season-prep, roof-ground-inspection, humid-season-humidity-check, gutter-clean, soffit-fascia-check, shed-check, roof-pro-inspection, pipe-freeze-warning
Start here and welcome "Start with": 
  before: Check you have enough smoke and CO alarms, and test them [S] | Empty ashes safely and check the stove or fireplace [S] | Clear the area closest to your home before wildfire season [S] | Flood-proof the basement before the wet season [S] | Check the furnace or air handler filter
  after:  Check you have enough smoke and CO alarms, and test them [S] | Empty ashes safely and check the stove or fireplace [S] | Clear the area closest to your home before wildfire season [S] | Check the furnace or air handler filter | Flood-proof the basement before the wet season
Monthly emails: 
  - 2027-03 (9 jobs, 6 safety → 9 jobs, 5 safety)
      first five before: alarm-coverage-check[S], wildfire-defensible-space[S], flood-season-prep[S], lead-paint-check[S], lead-service-line[S]
      first five after:  alarm-coverage-check[S], wildfire-defensible-space[S], lead-paint-check[S], lead-service-line[S], old-wiring-inspection[S]
  - 2027-04 (6 jobs, 0 safety → 6 jobs, 0 safety)
      first five before: sump-pump-test, downspout-extensions, spring-melt-prep, condensate-line-flush, floor-drain-refill
      first five after:  spring-melt-prep, sump-pump-test, downspout-extensions, condensate-line-flush, floor-drain-refill
  - 2027-05 (12 jobs, 7 safety → 12 jobs, 5 safety)
      first five before: basement-moisture-check[S], roof-ground-inspection[S], extreme-heat-prep[S], tornado-shelter-plan[S], chimney-exterior-check[S]
      first five after:  basement-moisture-check[S], extreme-heat-prep[S], tornado-shelter-plan[S], chimney-exterior-check[S], gfci-test[S]
  - 2027-06 (11 jobs, 6 safety → 11 jobs, 2 safety)
      first five before: gutter-clean[S], porch-check[S], soffit-fascia-check[S], fire-escape-drill[S], shed-check[S]
      first five after:  porch-check[S], fire-escape-drill[S], gutter-clean, outdoor-tap-reopen, carpenter-ant-check
  - 2027-10 (6 jobs, 4 safety → 6 jobs, 3 safety)
      first five before: radon-test[S], gutter-clean[S], tree-check[S], fire-escape-drill[S], fall-leaf-cleanup
      first five after:  radon-test[S], tree-check[S], fire-escape-drill[S], gutter-clean, fall-leaf-cleanup
PDF month pages that change: March 2027, April 2027, May 2027, June 2027, October 2027
Log, My tasks rows: 86 → 86; rows in a new position: 3
Calendar: 94 → 94 dated events; only the dates listed above move, and the Safety mark goes from the titles above

## toronto-condo
Tasks gone: none
After a storm gone: none
Dates or priority changed: none
Safety badge removed (PDF, log, calendar, emails): ac-spring-startup, humid-season-humidity-check, pipe-freeze-warning
Start here and welcome "Start with": unchanged
Monthly emails: 
  - 2027-05 (7 jobs, 5 safety → 7 jobs, 4 safety)
      first five before: balcony-check-report[S], hurricane-season-prep[S], crawlspace-inspect[S], extreme-heat-prep[S], ac-spring-startup[S]
      first five after:  balcony-check-report[S], hurricane-season-prep[S], crawlspace-inspect[S], extreme-heat-prep[S], ac-spring-startup
  - 2027-06 (4 jobs, 3 safety → 4 jobs, 2 safety)
      first five before: humid-season-humidity-check[S], fire-escape-drill[S], oven-range-check[S], carpenter-ant-check
      first five after:  fire-escape-drill[S], oven-range-check[S], carpenter-ant-check, humid-season-humidity-check
PDF month pages that change: May 2027, June 2027
Log, My tasks rows: 52 → 52; order unchanged
Calendar: 55 → 55 dated events; only the dates listed above move, and the Safety mark goes from the titles above
