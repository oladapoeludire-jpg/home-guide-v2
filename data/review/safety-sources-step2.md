# Step 2: verified sources for 15 safety tasks

Report only. Nothing in `data/tasks/` or `data/raw/` was changed. Sources retrieved 2026-11-27. Machine-readable version: `safety-sources-step2.json`.

## Summary

| id | group | status | sources found (CA / US) | text change proposed? | my decision needed? |
|---|---|---|---|---|---|
| ac-spring-startup | A | partial | 3 (1 / 2) | yes | yes |
| pipe-freeze-warning | A | verified | 4 (3 / 1) | yes | yes |
| flat-roof-inspect | A | partial | 5 (3 / 2) | yes | yes |
| soffit-fascia-check | A | partial | 4 (2 / 2) | yes | yes |
| tree-check | A | verified | 5 (4 / 3) | no | no |
| shed-check | A | verified | 5 (2 / 3) | yes | yes |
| garage-floor-care | A | verified | 5 (2 / 3) | yes | yes |
| hurricane-season-prep | A | verified | 5 (1 / 4) | yes | yes |
| after-heavy-snow-roof | A | partial | 4 (1 / 3) | yes | yes |
| flood-season-prep | A | verified | 5 (3 / 2) | yes | yes |
| tornado-shelter-plan | A | verified | 6 (1 / 5) | yes | yes |
| wind-warning-actions | A | verified | 6 (2 / 4) | yes | yes |
| roof-ground-inspection | B | partial | 3 (1 / 2) | no | yes |
| skylight-check | B | partial | 2 (1 / 1) | yes | yes |
| roof-pro-inspection | B | partial | 4 (3 / 1) | yes | yes |

Sources that cover both countries (the ISA brochures) count once in each column.

Totals: 8 verified, 7 partial, 0 none.

## Findings across all 15

- All 15 tasks have "safety": false in data/tasks/, although each one carries a safety claim. Suggest setting it to true when the text changes are applied.
- 14 of the 15 tasks have an empty sources array; ac-spring-startup has one entry (energy.gov, no URL) whose page is gone. The review CSV has no source name or URL for the other 14, so there was nothing to disagree with.
- Several roof and ladder sources (CCOHS, OSHA, Ontario Ministry of Labour) are written for workers, not homeowners. Each one is marked "worker" in the JSON.
- Some US agency PDFs (the FEMA Snow Load Safety Guide, OSHA's ladder and roof-snow PDFs, a NIOSH report) refuse scripted access, so I could not read them and did not cite them.

## ac-spring-startup

**Status: partial.** Review flag: [HIGH] safety-related (electrical disconnect) with no working source | [MED] source link broken (404)

**Safety claims**

- c1 (how[0] (implied hazard)): Electric shock from a powered outdoor unit while cleaning it.
- c2 (how[0]): Turn off power to the outdoor unit at its disconnect switch.
- c3 (how[2]): Don't use a pressure washer.

**Sources**

- [Electrical Safety Authority (Ontario): Don’t Work On Energized Equipment - ESA](https://esasafe.com/safety/occupational-safety/don%E2%80%99t-work-with-energized-equipment/), CA (written for workers). Supports c1, c2. Says the best protection against electrocution is to switch the power off before you start and confirm it is off. Written for electrical workers, not homeowners, and not about air conditioners specifically.
- [ENERGY STAR (U.S. EPA): How to Keep Your HVAC System Working Efficiently](https://www.energystar.gov/products/ask-the-experts/how-keep-your-hvac-system-working-efficiently), US. Supports c2. Tells homeowners to turn the furnace, A/C and fan off at the thermostat, the breaker panel or a switch before routine maintenance. The context is a filter change, not cleaning the outdoor unit.
- [ENERGY STAR (U.S. EPA): Maintenance Checklist](https://www.energystar.gov/saveathome/heating-cooling/maintenance-checklist), US. Supports why. Lists cleaning the evaporator and condenser coils as routine cooling maintenance. Supports the "why", not the safety step.

**Not verified**

- No government or safety-body page I could open tells homeowners to use the outdoor disconnect before cleaning a central AC unit. The general rule (power off before maintenance) is supported; the AC-specific step is not.
- The task's own source (energy.gov "Maintaining Your Air Conditioner") is dead: the old address now redirects to /energysaver/air-conditioner-maintenance, which returns "Page not found" (checked today). The review notes an archived copy from 2024-12-15; not cited, per your rule.
- c3 ("don't use a pressure washer") has no verified source. It is equipment care, not a safety claim.

**Proposed text changes**

- `how[0].text`
  - Now: Turn off power to the outdoor unit at its disconnect switch.
  - Proposed: Turn off power to the outdoor unit at its disconnect switch or at the breaker panel.
  - Why: ENERGY STAR names the breaker panel or a switch as the way to cut power before maintenance. Small, source-backed addition.
- `sources`
  - Now: [{"org": "energy.gov", "title": "Maintaining Your Air Conditioner"}]
  - Proposed: Replace the dead energy.gov entry with the ENERGY STAR and ESA pages above (or a manufacturer manual, if you want an AC-specific source).
  - Why: The listed page no longer exists.

**Your decision**

- Accept partial support (general power-off rule) for c2, or ask me to open a named manufacturer manual as a last-resort AC-specific source.
- Keep, reword or cut "Don't use a pressure washer" (no source found; not a safety claim).

Note: The task file's sources array is not empty (it holds the dead energy.gov entry); the review CSV shows a "former address (constructed)" URL for it.

## pipe-freeze-warning

**Status: verified.** Review flag: [HIGH] safety-related (fire/flame (thawing pipes)) with no working source

**Safety claims**

- c1 (how[3] (implied hazard)): Fire (and carbon monoxide) from thawing pipes with a flame or fuel-burning heater.
- c2 (how[3], how_short[1]): Never use an open flame to thaw a pipe.
- c3 (how[3]): If a pipe freezes, shut off the main water.
- c4 (how[3]): Thaw it gently with warm air.
- c5 (how[2], how_short[1]): Keep the heat on and set no lower than usual, even if you're away.

**Sources**

- [NOAA National Weather Service (Albany, NY office): Cold Weather Safety Tips](https://www.weather.gov/media/aly/PSAs/ExtremeCold.pdf), US. Supports c2, c3, c4, c5. Says never to thaw a pipe with an open flame or torch and to use a hair dryer instead; make sure the household knows how to shut off the water in case pipes burst; keep the heat on when it is very cold. (It also gives a minimum thermostat setting, which the task does not use.) *PDF; the title is its first heading.*
- [City of Toronto: Prevent or Thaw Frozen Pipes](https://www.toronto.ca/services-payments/water-environment/your-water-pipes-meter/water-related-help-advice/prevent-or-thaw-frozen-pipes/), CA. Supports c1, c2, c3, c4, c5. Says never to use a blowtorch, propane heater or any open flame because of fire and carbon monoxide risk; thaw with a heating pad, hair dryer or warm towels and don't leave heating devices unattended; turn off the main water if a pipe has burst or may burst; keep the home warm overnight and while away.
- [City of Ottawa: Frozen water service pipes - Drinking water advisories and planned work](https://ottawa.ca/en/living-ottawa/drinking-water-stormwater-and-wastewater/drinking-water/drinking-water-advisories-and-planned-work/frozen-water-service-pipes), CA. Supports c2, c4. Says never to use an open flame on a frozen pipe and suggests an electric heating pad or hair dryer, with care near insulation.
- [City of Winnipeg: Thaw frozen pipes](https://www.winnipeg.ca/services-programs/water-wastewater/water/frozen-water-pipes/thawing-services), CA. Supports c2, c4. Also says no open-flame devices, but goes further: no hair dryers or portable heaters either (fire hazard); suggests warm towels and calling the city or a contractor if that fails. *Conflicts with Toronto, Ottawa and the NWS on hair dryers. Listed so you can see the disagreement.*

**Not verified**

- I found no federal or provincial Canadian page on thawing pipes. The Canadian sources are three city governments (Toronto, Ottawa, Winnipeg), which are outside the agency list you gave. The American Red Cross page says the same thing but is not in your tiers, so it is not cited.
- The claim that the dripping tap should be "the faucet farthest from where water enters the house" (how[1]) is not supported by any source I opened. Not a safety claim.

**Proposed text changes**

- `how[3].text`
  - Now: If a pipe freezes, shut off the main water and thaw it gently with warm air. Never use an open flame.
  - Proposed: If a pipe freezes and may burst, turn off the main water. Thaw it slowly with a hair dryer, heating pad or warm towels, and don't leave it unattended. Never use an open flame.
  - Why: Matches Toronto, Ottawa and NWS wording; adds the "don't leave it unattended" warning that Toronto gives.
- `how[1].text`
  - Now: Let a cold tap drip slightly at the faucet farthest from where water enters the house.
  - Proposed: Let a tap drip slightly on pipes that run along outside walls.
  - Why: "Farthest from where water enters" is not in any source I opened. Optional; not a safety change.

**Your decision**

- Accept city governments as the Canadian source for this claim (no federal or provincial page found).
- Hair dryers: most sources allow them; Winnipeg says no. Keep the hair dryer in the wording (recommended, with "don't leave it unattended") or limit it to warm towels.

## flat-roof-inspect

**Status: partial.** Review flag: [HIGH] safety-related (roof and ladder work) with no working source

**Safety claims**

- c1 (how[0] (implied hazard)): Falls from the roof or the ladder.
- c2 (how[0]): Only go up if there's safe access (a roof hatch or fixed ladder) and the roof is dry; otherwise hire a roofer.
- c3 (how[3]): Have a roofer repair any damage.

**Sources**

- [Canadian Centre for Occupational Health and Safety (CCOHS): CCOHS: Health and Safety Report - Past Issues](https://www.ccohs.ca/newsletters/hsreport/issues/2016/08/ezine.html), CA (written for workers). Supports c1, c2. Advice on roof work: put it off in thunderstorms, avoid it when windy, and never work on a wet or snow-covered roof. Written for workers. *Volume 14, Issue 8 (2016), article "Up on the Roof - Keeping it Safe".*
- [Canadian Centre for Occupational Health and Safety (CCOHS): Ladders - Portable](https://www.ccohs.ca/oshanswers/safety_haz/ladders/portable.html), CA (written for workers). Supports c1. Ladder set-up rules: firm, level footing, the right angle, extend the ladder above the landing and secure it, and check for overhead power lines first. Written for workers.
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports c1. Consumer checklist for home repairs: have someone steady the ladder, set it on stable ground, never stand on the top rung, and keep it away from power lines. Notes that ladder falls can be fatal. *PDF checklist.*
- [U.S. Occupational Safety and Health Administration (OSHA): Winter Weather - Hazards/Precautions](https://www.osha.gov/winter-weather/hazards), US (written for workers). Supports c1. Warns that snow-covered roofs can hide skylights people fall through, and favours methods that keep people off roofs. Written for employers.
- [Ontario Ministry of Labour, Immigration, Training and Skills Development: Workers falling through skylights](https://www.ontario.ca/page/workers-falling-through-skylights), CA (written for workers). Supports c1. Skylights can break under a person's weight and should be treated as a fall hazard. Written for workplaces.

**Not verified**

- c3 (have a roofer repair damage) is a call-a-pro step with no source; it is not a safety instruction on its own.
- No consumer-facing agency page says when a homeowner may safely go onto a flat roof. "Safe access (a roof hatch or fixed ladder)" is not stated by any source; "dry" is supported only by a worker-oriented CCOHS article.
- No US source for "dry roof" that I could open (the OSHA and FEMA PDFs on roof work refuse scripted access and could not be read).

**Proposed text changes**

- `how[0].text`
  - Now: Only go up if there's safe access (a roof hatch or fixed ladder) and the roof is dry; otherwise hire a roofer.
  - Proposed: Only go up if there's safe access (a roof hatch or fixed ladder) and the roof is dry, with no wind or snow; otherwise hire a roofer. Stay off skylights.
  - Why: CCOHS adds wind and snow to "dry"; OSHA and the Ontario ministry name skylights as a fall-through hazard.

**Your decision**

- Keep this task as "DIY or Pro" with the conditions above, or make the on-roof part pro-only (no consumer source endorses homeowners going on the roof).

## soffit-fascia-check

**Status: partial.** Review flag: [HIGH] safety-related (ladder work at roof edge) with no working source

**Safety claims**

- c1 (how[1] (implied hazard)): Falls from a ladder at the roof edge.
- c2 (how[1]): Press suspicious wood with a screwdriver from a ladder if it's safe to reach.
- c3 ((missing)): Power lines often enter the house at the roof edge; a ladder there can contact them. The text does not mention this.

**Sources**

- [Canadian Centre for Occupational Health and Safety (CCOHS): Ladders - Portable](https://www.ccohs.ca/oshanswers/safety_haz/ladders/portable.html), CA (written for workers). Supports c1, c2, c3. Set the ladder on firm, level footing at the right angle, don't work from the top three rungs, and check for overhead power lines before setting up. Written for workers.
- [Canadian Centre for Occupational Health and Safety (CCOHS): Ladders - Climbing Up and Down Safely](https://www.ccohs.ca/oshanswers/safety_haz/ladders/climbing_safely.html), CA (written for workers). Supports c1, c2. Keep three points of contact (two hands and a foot, or two feet and a hand) at all times. Written for workers.
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports c1, c2, c3. Consumer checklist: a helper should steady the ladder, use stable ground, never stand on the top rung, and keep the ladder away from power lines. *PDF checklist.*
- [Electrical Safety Foundation International (ESFI): Power Lines Safety Tips](https://www.esfi.org/power-lines-safety-tips/), US. Supports c3. Look up before raising a ladder so it stays well clear of power lines; use wood or fibreglass ladders outdoors because metal conducts electricity.

**Not verified**

- "If it's safe to reach" is not a step a reader can follow. The sources give concrete ladder rules, which the text lacks.

**Proposed text changes**

- `how[1].text`
  - Now: Press suspicious wood with a screwdriver from a ladder if it's safe to reach; soft wood is rot.
  - Proposed: For a closer look, set a ladder on firm, level ground, keep three points of contact, and keep the ladder away from power lines. Press suspicious wood with a screwdriver; soft wood is rot.
  - Why: Adds the missing ladder and power-line step, in the sources' words. No numbers added.

**Your decision**

- Approve the added ladder and power-line wording (it lengthens a short how step).

## tree-check

**Status: verified.** Review flag: [HIGH] safety-related (power lines, falling limbs) with no working source

**Safety claims**

- c1 (why): Dead branches and weak trees fall in wind, ice and snow storms.
- c2 (how[2], how_short[1]): Hire a certified arborist for removal or pruning near the house.
- c3 (how[2], how_short[1]): Never trim near power lines; call your utility.

**Sources**

- [International Society of Arboriculture (TreesAreGood.org): Recognizing Tree Risk](https://www.treesaregood.org/Portals/0/TreesAreGood_Recognizing%20Tree%20Risk_0721.pdf), CA/US. Supports c1, c2, c3. Checklist of warning signs (large dead branches, cracks or splits, mushrooms at the base, root heaving with a lean); judging how serious they are is best left to an arborist. Never try to remove branches from or near power lines; call the electricity provider. *Consumer brochure, PDF.*
- [International Society of Arboriculture (TreesAreGood.org): TreesAreGood Consumer Brochure: Why Hire an Arborist](https://www.treesaregood.org/Portals/0/TreesAreGood_Why%20Hire%20An%20Arborist_0321.pdf), CA/US. Supports c2. Explains what an ISA Certified Arborist is and why to hire one. *PDF.*
- [Electrical Safety Authority (Ontario): Homeowner Landscaping & Tree Pruning - ESA](https://esasafe.com/safety/powerline-safety/landscaping-and-tree-pruning/), CA. Supports c1, c3. Storm-felled limbs can bring power lines down, and branches touching lines can start fires or shock someone touching the tree. If trees grow too close to power lines, call a certified utility arborist or the local electricity distributor.
- [Canadian Centre for Occupational Health and Safety (CCOHS): Landscaping - Tree Trimming](https://www.ccohs.ca/oshanswers/safety_haz/landscaping/tree_trimming.html), CA (written for workers). Supports c3. Treat every power line as live, contact the utility before working on trees near lines, and never approach fallen lines. Written for workers.
- [Electrical Safety Foundation International (ESFI): Power Lines Safety Tips](https://www.esfi.org/power-lines-safety-tips/), US. Supports c3. Stay well away from power lines and their connections, and report downed lines to the utility.

**Not verified**

- No US government page on homeowner tree work near lines was verified; US coverage comes from ISA and ESFI (recognized bodies).

Note: The task's cost range for arborist work is outside this step and was not checked.

## shed-check

**Status: verified.** Review flag: [HIGH] safety-related (fuel storage) with no working source

**Safety claims**

- c1 (why): Sheds often store fuel and chemicals that need safe storage (fire and poisoning hazards).
- c2 (how[2]): Store fuel in approved containers.
- c3 (how[2]): Keep chemicals sealed, labelled and out of children's reach.

**Sources**

- [Canadian Centre for Occupational Health and Safety (CCOHS): Garages - Fuel Safety](https://www.ccohs.ca/oshanswers/safety_haz/garages/fuel.html), CA. Supports c1, c2. Use only approved portable gas containers (CSA or ULC are given as examples), store as little as needed, and keep them away from heat and ignition sources in a ventilated place.
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Promotes Fuel Container Safety During National Consumer Protection Week (March 5-11)](https://www.cpsc.gov/Newsroom/News-Releases/2023/CPSC-Promotes-Fuel-Container-Safety-During-National-Consumer-Protection-Week-March-5-11), US. Supports c1, c2, c3. Use child-resistant fuel cans kept out of children's reach; store them capped in cool, ventilated areas; never store them in the house, basement or near flames, pilot lights or heaters.
- [U.S. Fire Administration (FEMA): Basement and Garage Fire Safety](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/basement-and-garage/), US. Supports c1, c2. Suggests keeping oil, gasoline, paints, propane and varnishes in a shed away from the house.
- [Health Canada: Use household chemicals safely](https://www.canada.ca/en/health-canada/services/home-safety/household-chemical-safety.html), CA. Supports c3. Store household chemicals tightly closed in their original containers and out of sight and reach of children and pets.
- [U.S. Environmental Protection Agency (EPA): Storing Pesticides Safely](https://www.epa.gov/safepestcontrol/storing-pesticides-safely), US. Supports c3. Keep pesticides in their original labelled containers, out of reach of children and pets, ideally locked in a ventilated utility area or garden shed; child-resistant is not child-proof.

**Proposed text changes**

- `how[2].text`
  - Now: Store fuel in approved containers and keep chemicals sealed, labelled and out of children's reach.
  - Proposed: Store fuel in approved, capped containers away from heat and flames. Keep chemicals closed in their original labelled containers, out of reach of children and pets.
  - Why: "Sealed, labelled" becomes "original labelled containers" (Health Canada, EPA); adds pets and ignition sources, which every source mentions.

**Your decision**

- Approve the slightly fuller wording.

## garage-floor-care

**Status: verified.** Review flag: [HIGH] safety-related (carbon monoxide (engines in closed garage)) with no working source

**Safety claims**

- c1 (how[2] (implied hazard)): Carbon monoxide from engines in a garage.
- c2 (how[2], how_short[1]): Never run a car or fuel-powered equipment with the garage door closed.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports c1, c2. Don't idle vehicles in the garage even with the garage door open; never run gas-powered equipment in the garage or shed; keep the door between house and garage closed.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports c1, c2. Never run a vehicle or fuelled engine inside a garage, even with the door open; move a vehicle out right after starting it.
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports c1, c2. Never run a car or truck in a garage attached to the house, even with the door open. For a detached garage, open the door when running a vehicle inside.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports c1, c2. Never leave a car running in an attached garage, even with the door open; never run gasoline-powered tools in or near a garage.
- [U.S. Environmental Protection Agency (EPA): Carbon Monoxide Poisoning: Protect Your Family and Yourself Factsheet](https://www.epa.gov/indoor-air-quality-iaq/carbon-monoxide-poisoning-protect-your-family-and-yourself-factsheet), US. Supports c1, c2. Never run a vehicle inside a garage: carbon monoxide can reach deadly levels even with the door open. Move the vehicle out right after starting it.

**Proposed text changes**

- `how[2].text`
  - Now: Never run a car or fuel-powered equipment with the garage door closed.
  - Proposed: Never run a car or fuel-powered equipment inside the garage, even with the door open.
  - Why: The current wording implies an open door makes it safe. Every source says carbon monoxide can build up even with the door open. Health Canada, Ontario and EPA give no exception; CDC makes one for detached garages only.
- `how_short[1]`
  - Now: Fill cracks; never run engines with the door closed.
  - Proposed: Fill cracks; never run engines in the garage, even with the door open.
  - Why: Same reason.

**Your decision**

- Approve the stricter wording (recommended: the current text is less safe than every official source).

## hurricane-season-prep

**Status: verified.** Review flag: [HIGH] safety-related (storm safety) with no working source

Region: Hurricane-prone areas: US Atlantic and Gulf coasts (NWS, FEMA, Ready.gov) and Canada (Public Safety Canada's hurricane page). Sources cover both countries.

**Safety claims**

- c1 (why): Wind and flying debris break windows and doors, and once the wind gets inside it can lift the roof.
- c2 (how[0]): Check storm shutters work, or have pre-cut, labelled plywood and hardware ready.
- c3 (how[1]): Have trees near the house trimmed; plan where to bring in outdoor furniture, grills and planters.
- c4 (how[2]): Review insurance, including flood coverage; photograph home and belongings.
- c5 (how[3]): Know your evacuation zone and route; keep an emergency kit ready.

**Sources**

- [NOAA National Weather Service: Actions to Take When a Tropical Storm or Hurricane Threatens](https://www.weather.gov/safety/hurricane-action), US. Supports c1, c2. Cover all windows: permanent storm shutters are best, or plywood cut to fit and ready to install. Buy supplies before the season.
- [NOAA National Weather Service: What to Do Before the Tropical Storm or Hurricane](https://www.weather.gov/safety/hurricane-plan), US. Supports c2, c4, c5. Before the season: find out if you are in an evacuation area, build a kit, check equipment such as storm shutters, and review insurance coverage.
- [FEMA / Ready.gov: Hurricanes](https://www.ready.gov/hurricanes), US. Supports c3, c4, c5. Know your evacuation zone and routes, keep insurance and documents up to date, bring in outdoor furniture and consider shutters.
- [FEMA: Six Ways to Prepare Your Home for a Hurricane](https://www.fema.gov/blog/six-ways-prepare-your-home-hurricane), US. Supports c3, c4. Trim or remove trees that could fall on the house, get flood insurance (most home policies exclude floods), and photograph belongings for claims.
- [Public Safety Canada (Get Prepared): Hurricanes – Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/hurricanes/how-prepare.html), CA. Supports c1, c2, c3, c4, c5. Prepare a kit and plan, review whether your insurance covers hurricane damage, secure anything that could blow around, board windows with storm shutters (don't tape them), and evacuate if told to.

**Not verified**

- The "why" clause "once the wind gets inside it can lift the roof" is not stated by any source I opened.

**Proposed text changes**

- `why`
  - Now: Wind and flying debris break windows and doors, and once the wind gets inside it can lift the roof. Preparing before the season starts avoids the last-minute rush.
  - Proposed: Wind and flying debris can break windows and doors. Preparing before the season starts avoids the last-minute rush.
  - Why: The roof-lift claim has no verified source. Cut it unless you want me to look further.

**Your decision**

- Cut the unsourced roof-lift clause in "why", or keep it and have me look for a source.

Note: Get Prepared also says not to stay in a mobile home when a hurricane is imminent; the task has no mobile-home line. Not added, since it wasn't flagged.

## after-heavy-snow-roof

**Status: partial.** Review flag: [HIGH] safety-related (roof snow load and collapse) with no working source

**Safety claims**

- c1 (why): Very heavy snow can overload roofs, decks and carports.
- c2 (how[1], how_short[1]): Pull snow off the lower edge with a roof rake from the ground. Never climb on a snowy roof.
- c3 (how[1]): Don't chip at ice; it damages shingles.
- c4 (how[2]): Warning signs of overload (sagging ceilings, new cracks, creaking, sticking doors): leave that area and call a contractor.
- c5 ((missing)): Roof rakes near power lines: an aluminum rake conducts electricity. Not in the text.
- c6 (how[3]): Have a roofer steam ice dams that are leaking.

**Sources**

- [Régie du bâtiment du Québec (RBQ): Accumulations of snow and ice: how to avoid problems](https://www.rbq.gouv.qc.ca/en/you-are/owner-or-operator/your-duty-with-regard-to-public-safety/accumulations-of-snow-and-ice-how-to-avoid-problems/), CA. Supports c1, c2, c4, c5. Snow can cause roofs to sag and collapse. Snow removal is hard work, so consider a professional; if you do it yourself, use a long-handled roof shovel from the ground, and mind the fall risk and nearby electrical wires. Warning signs include cracks in interior walls, interior doors that jam, and loud creaking; if there are many, evacuate.
- [Maine Emergency Management Agency: Removing Snow from Roofs](https://www1.maine.gov/mema/hazards/natural-hazards/severe-winter-storms/roof-snow-removal), US. Supports c1, c2, c4, c5. Rake small amounts from the ground and stand well back; an aluminum rake conducts electricity, so stay away from where power lines meet the house. Don't climb ladders or go on the roof; that is a job for trained professionals. Don't use flame or electric heat on ice. Signs of stress include sagging, cracks, doors that pop open or stick, and creaking; if seen, evacuate and have the building inspected.
- [NOAA National Weather Service (Grand Rapids, MI office): Preventing Roof Ice Dams](https://www.weather.gov/grr/roofIceDams), US. Supports c1, c2. Roof rakes let you pull snow off from the ground; keeping heavy snow off reduces both ice dams and the chance of roof failure.
- [U.S. Occupational Safety and Health Administration (OSHA): Winter Weather - Hazards/Precautions](https://www.osha.gov/winter-weather/hazards), US (written for workers). Supports c2. Prefers snow removal methods that keep people off roofs; snow can hide skylights. Written for employers.

**Not verified**

- c3 ("Don't chip at ice; it damages shingles") has no verified source. The FEMA snow-load guide and a NIOSH report reportedly cover this, but both PDFs refuse scripted access and I did not read them, so they are not cited.
- "Call a contractor" when warning signs appear: the sources say evacuate and have the building inspected (Maine) or deal with the snow load (RBQ). Neither says contractor.
- c6 ("Have a roofer steam ice dams") has no verified source. Not a safety claim.
- The main US source here is a state agency (Maine Emergency Management Agency). State agencies are not on your list; I found no federal page I could open that covers the same points (the FEMA snow-load PDF refuses scripted access).

**Proposed text changes**

- `how[1].text`
  - Now: Pull snow off the lower edge of the roof with a roof rake from the ground. Don't climb on a snowy roof or chip at ice; it damages shingles.
  - Proposed: Pull snow off the lower edge of the roof with a roof rake from the ground. Stand well back, and keep the rake away from power lines. Don't climb onto the roof or use a ladder in snow and ice.
  - Why: Adds the power-line and stand-back warnings both sources give; drops the unsourced ice-chipping claim; "or use a ladder" is from Maine.
- `how[2].text`
  - Now: Watch for warning signs of overload: sagging ceilings, new cracks, creaking, or interior doors that suddenly stick. If you see them, leave that area and call a contractor.
  - Proposed: Watch for warning signs of overload: sagging ceilings, new cracks, creaking, or interior doors that suddenly stick. If you see them, leave the building and have it inspected.
  - Why: Both sources say leave the building (not just the area) and have it checked.

**Your decision**

- Cut "chip at ice; it damages shingles" (no verified source), or open the FEMA Snow Load Safety Guide yourself and send it to me to check.
- Accept a US state agency (Maine) as the US source for this task.
- Approve "leave the building and have it inspected" in place of "leave that area and call a contractor".

## flood-season-prep

**Status: verified.** Review flag: [HIGH] safety-related (electrical panel in floods) with no working source

**Safety claims**

- c1 (how[2] (implied hazard)): Electric shock or electrocution from wiring and the panel in a flooded basement.
- c2 (how[2]): Know how to shut off the main power and water, and keep the area around the electrical panel clear.
- c3 ((missing)): Never shut off power yourself if there is water present or you are standing in water; stay out of a basement where water is near outlets or the panel and call the utility. Not in the text.
- c4 (how[1]): Check your insurance covers overland flooding and sewer backup; many policies don't by default.

**Sources**

- [Public Safety Canada (Get Prepared): Floods – Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/floods/how-prepare.html), CA. Supports c2, c3. Learn how to turn off utilities such as electricity and gas, but do not try to shut off electricity if any water is present. Also suggests a sump pump and backflow valve.
- [Electrical Safety Authority (Ontario): Flood Safety - ESA](https://esasafe.com/safety/storm-safety/flood-safety/), CA. Supports c1, c3. Electricity travels through water and wet floors. Don't enter a basement if water is above outlets, baseboard heaters or the furnace, or near the panel; call the utility to disconnect power, and have a licensed electrical contractor check the system before power is restored.
- [Public Health Agency of Canada: Climate change, floods and your health](https://www.canada.ca/en/public-health/services/health-promotion/environmental-public-health-climate-change/climate-change-public-health-factsheets-floods.html), CA. Supports c1, c2. Flooded buildings can have damaged wiring; stay out of floodwater near outlets, shut power to the flooded area at the breaker box, and ask the utility for help if needed.
- [FEMA / Ready.gov: Floods](https://www.ready.gov/floods), US. Supports c2, c3, c4. Don't touch electrical equipment if it is wet or you are standing in water; turn off electricity only if it is safe to do so. Move valuables higher. Homeowner policies do not cover flooding (US).
- [Electrical Safety Foundation International (ESFI): Flood Electrical Safety: High Water, High Stakes](https://www.esfi.org/flood-electrical-safety-high-water-high-stakes/), US. Supports c1, c3. Don't touch a breaker with wet hands or while standing on a wet surface; after flooding, keep the power off until an electrician has inspected the system.

**Not verified**

- Canadian insurance wording ("overland flooding and sewer backup") was not on the Get Prepared flood page; I did not verify a Canadian source for it. Not a safety claim.

**Proposed text changes**

- `how[2].text`
  - Now: Know how to shut off the main power and water, and keep the area around the electrical panel clear.
  - Proposed: Know how to shut off the main power and water, and keep the area around the electrical panel clear. Never touch the panel if there's water on the floor or you're wet. If water is near outlets or the panel, stay out and call your utility.
  - Why: Adds the missing "if water is present, don't" step that Get Prepared, ESA, Ready.gov and ESFI all give.
- `how_short[1]`
  - Now: Check your insurance covers overland flooding and sewer backup.
  - Proposed: Know how to shut off power, but never touch the panel if there's water.
  - Why: The short version currently drops the electrical step entirely. Optional: you may prefer to keep insurance in the short version.

**Your decision**

- Approve the added "never touch the panel if there's water" step.
- Choose what the two-line short version should carry: insurance (current) or the electrical safety line.

Note: Your brief says the text doesn't mention the panel or power. The full how[2] does; it's the short version (how_short) and the safety condition that are missing.

## tornado-shelter-plan

**Status: verified.** Review flag: [HIGH] safety-related (storm shelter safety) with no working source

Region: Tornado-prone areas in both Canada and the US. Sources cover both countries.

**Safety claims**

- c1 (why): A tornado warning can give very little notice.
- c2 (how[0]): Safest spot: a basement or storm shelter, or else a small interior room on the lowest floor with no windows.
- c3 (how[1]): Keep shoes, a flashlight, a battery or crank radio and helmets for children there if you can.
- c4 (how[2]): Practise getting there with everyone, and set up phone alerts for warnings.
- c5 (how[3]): Mobile homes don't offer safe shelter from tornadoes. Plan where you'll go instead.

**Sources**

- [Public Safety Canada (Get Prepared): Tornadoes – Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/tornados/how-prepare.html), CA. Supports c2, c3, c4, c5. The safest place is the lowest, most central room, ideally a basement; don't open windows. Mobile homes offer little protection, so go to a sturdy building. Keep a kit and plan, have a way to get alerts, and wear sturdy shoes afterwards because of debris.
- [FEMA / Ready.gov: Tornadoes](https://www.ready.gov/tornadoes), US. Supports c2, c4. Identify and practise going to a safe shelter; the next best option is a small, interior, windowless room or basement on the lowest level. Use emergency alerts and NOAA Weather Radio.
- [NOAA National Weather Service: What to do During a Tornado](https://www.weather.gov/safety/tornado-during), US. Supports c2, c5. At home, go to the basement, safe room or an interior room away from windows. Mobile homes are not safe.
- [NOAA National Weather Service: Prepare! Don't let Tornadoes Take You by Surprise](https://www.weather.gov/safety/tornado-prepare), US. Supports c3, c4. Listen to NOAA Weather Radio or local news for watches and warnings; hold regular family drills.
- [U.S. Centers for Disease Control and Prevention (CDC): Preparing for a Tornado](https://www.cdc.gov/tornadoes/safety/index.html), US. Supports c3, c5. Use a NOAA weather radio with battery backup. If you live in a mobile home, pick a nearby building you can reach quickly; don't stay in the mobile home.
- [U.S. Centers for Disease Control and Prevention (CDC): Safety Guidelines: During a Tornado](https://www.cdc.gov/tornadoes/safety/stay-safe-during-a-tornado-safety.html), US. Supports c2, c3. The safest place is the interior of a basement, otherwise an inside room without windows on the lowest floor. CDC has no evidence on helmets, but if people use them they should keep them where they can grab them fast; a helmet is not a substitute for shelter.

**Not verified**

- No source limits helmets to children; CDC's statement is about helmets for anyone.
- c1 ("a tornado warning can give very little notice") is background, not an instruction; no source states it in those words.

**Proposed text changes**

- `how[1].text`
  - Now: Keep shoes, a flashlight, a battery or crank radio and helmets for children there if you can.
  - Proposed: Keep sturdy shoes, a flashlight and a battery or crank radio there. If you use helmets, keep them there too.
  - Why: CDC frames helmets as optional and for anyone, kept where you shelter; Get Prepared says "sturdy shoes".

**Your decision**

- Approve the helmet wording change (small).

## wind-warning-actions

**Status: verified.** Review flag: [HIGH] safety-related (downed power lines) with no working source

**Safety claims**

- c1 (why): Loose items become projectiles; downed lines and damaged trees are the biggest hazards afterwards.
- c2 (how[0]): Before: bring in or tie down outdoor items; close shutters or board windows; park cars away from trees.
- c3 (how[1], how_short[1]): After: stay away from downed power lines and report them to your utility.
- c4 (how[2]): When it's safe, walk around and look for damage; photograph it and call your insurer or condo board.

**Sources**

- [Public Safety Canada (Get Prepared): Power outages - Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/power-outages/how-prepare.html), CA. Supports c3. Don't touch power lines, stay away from them, and report downed lines to the right local officials.
- [Public Safety Canada (Get Prepared): Hurricanes – Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/hurricanes/how-prepare.html), CA. Supports c1, c2, c3. Secure anything that could blow around; flying objects such as bins and lawn furniture injure people. After the storm, watch for unstable trees and downed lines and keep a set distance away (it gives 10 m).
- [Electrical Safety Foundation International (ESFI): Power Lines Safety Tips](https://www.esfi.org/power-lines-safety-tips/), US. Supports c3. Assume every downed line is live; stay away from it and anything it touches, such as a fence or tree limb, and report it to the utility. Never touch a person in contact with a line.
- [NOAA National Weather Service: After a High Wind Event](https://www.weather.gov/safety/wind-after), US. Supports c3. Report downed power lines to the police.
- [NOAA National Weather Service: What to Do After Severe Weather](https://www.weather.gov/safety/thunderstorm-after), US. Supports c3, c4. Once the threat has passed, check your property for damage in protective clothing, report downed lines to local authorities, and stay out of damaged buildings.
- [FEMA / Ready.gov: Hurricanes](https://www.ready.gov/hurricanes), US. Supports c2, c4. Bring in outside furniture; afterwards, document damage with photos and contact your insurer.

**Not verified**

- "Park cars away from trees" is not stated as a pre-storm step by any source I opened (Get Prepared only mentions avoiding parking near tall objects while sheltering in a vehicle). Low-risk advice; left as is.

**Proposed text changes**

- `how[1].text`
  - Now: After: stay away from downed power lines and report them to your utility.
  - Proposed: After: stay well away from downed power lines and anything touching them. Treat them as live and report them to your utility.
  - Why: ESFI and Get Prepared both say to treat lines as live and keep clear of objects they touch.

**Your decision**

- Whether to add a distance. Get Prepared says 10 m; ESFI says 10 feet in one place and up to 35 feet of energized ground in another. I recommend no number, since the two countries' sources disagree and a converted figure would be a new number.

## roof-ground-inspection

**Status: partial.** Review flag: [MED] safety-related (roof (checked from the ground)) with no source

**Safety claims**

- c1 (how[0] (implied hazard)): Falls from the roof.
- c2 (how[0], how_short[0]): Use binoculars from the yard or street. Don't climb onto the roof.

**Sources**

- [Maine Emergency Management Agency: Removing Snow from Roofs](https://www1.maine.gov/mema/hazards/natural-hazards/severe-winter-storms/roof-snow-removal), US. Supports c1, c2. As a rule, anything that requires getting onto your roof may be too dangerous for anyone but a trained professional. (Said in the context of winter snow removal.)
- [Canadian Centre for Occupational Health and Safety (CCOHS): CCOHS: Health and Safety Report - Past Issues](https://www.ccohs.ca/newsletters/hsreport/issues/2016/08/ezine.html), CA (written for workers). Supports c1. Roof falls injure many workers each year; never work on a wet or snow-covered roof. Written for workers. *Volume 14, Issue 8 (2016), article "Up on the Roof - Keeping it Safe".*
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports c1. Consumer checklist: falls from ladders cause injuries up to death; take ladder precautions. *PDF checklist.*

**Not verified**

- No government or safety-body page I could open recommends a binocular check from the ground for homeowners. (Home-inspector training material from InterNACHI describes it, but InterNACHI is not in your source tiers, so it is not cited.)
- The only source close to "don't climb onto the roof" is a US state agency (Maine), in a winter context; state agencies are not on your list.

**Your decision**

- Accept partial support: the "don't climb" instruction is more cautious than the sources, the binocular method itself has no tier-a or tier-b source, and the closest support is a US state agency (Maine).

## skylight-check

**Status: partial.** Review flag: [MED] safety-related (roof / skylight) with no source

**Safety claims**

- c1 (how[1] (implied hazard)): Falling through a skylight or off the roof while checking it.
- c2 (how[1]): Check flashing from the ground or a safe vantage point.
- c3 (how[2]): Call a roofer or the skylight installer about any leak or failed seal.

**Sources**

- [Ontario Ministry of Labour, Immigration, Training and Skills Development: Workers falling through skylights](https://www.ontario.ca/page/workers-falling-through-skylights), CA (written for workers). Supports c1, c2. Skylights are built for snow loads but can break under a person's weight, and plastic domes weaken over time; treat every skylight as a fall hazard unless proven otherwise. Written for workplaces.
- [U.S. Occupational Safety and Health Administration (OSHA): Winter Weather - Hazards/Precautions](https://www.osha.gov/winter-weather/hazards), US (written for workers). Supports c1. Snow on a roof can hide skylights that people fall through. Written for employers.

**Not verified**

- Both sources are written for workers. No consumer page on homeowners checking skylights was found.
- c3 (call a roofer or the installer about leaks) is a call-a-pro step with no source.

**Proposed text changes**

- `how[1].text`
  - Now: From the ground or a safe vantage point, check flashing and debris around the skylight on the roof.
  - Proposed: From the ground or a safe vantage point, check flashing and debris around the skylight. Never step or lean on a skylight; it may not hold your weight.
  - Why: Ontario and OSHA both describe skylights breaking under a person. Adds the hazard in plain words.

**Your decision**

- Approve the added skylight warning, sourced from worker-safety pages.

## roof-pro-inspection

**Status: partial.** Review flag: [MED] safety-related (roof (hired roofer)) with no source

**Safety claims**

- c1 (why): A roofer can safely check the roof up close (that is, roof work is a job for a professional).
- c2 (how[0], how_short[0]): Book a licensed roofer for an inspection.

**Sources**

- [U.S. Federal Trade Commission (FTC): How To Avoid a Home Improvement Scam](https://consumer.ftc.gov/articles/how-avoid-home-improvement-scam), US. Supports c2. Consider only licensed, insured contractors; confirm the licence with your state or county and ask for proof of insurance.
- [Government of Alberta: Hiring a contractor](https://www.alberta.ca/hiring-contractor), CA. Supports c2. Check that the contractor and workers have Workers' Compensation coverage and liability insurance; prepaid contractors must be licensed by Service Alberta.
- [Régie du bâtiment du Québec (RBQ): Choosing a contractor](https://www.rbq.gouv.qc.ca/en/you-are/citizen/renovation-work/choosing-a-contractor/), CA. Supports c2. In Quebec, anyone doing home renovation work must hold an RBQ licence; check it in the RBQ register.
- [Canadian Centre for Occupational Health and Safety (CCOHS): CCOHS: Health and Safety Report - Past Issues](https://www.ccohs.ca/newsletters/hsreport/issues/2016/08/ezine.html), CA (written for workers). Supports c1. Says falls from rooftops injure many Canadian workers, and that roof work needs safe procedures, training and well-maintained fall-protection gear. Written for workers. *Volume 14, Issue 8 (2016), article "Up on the Roof - Keeping it Safe".*

**Not verified**

- "Licensed" fits Quebec and US states that license contractors, but not everywhere: Alberta's page stresses insurance and WCB coverage and names a licence requirement only for prepaid contractors. I did not survey every province and state.

**Proposed text changes**

- `how[0].text`
  - Now: Book a licensed roofer for an inspection (not a sales visit). Ask for photos and a written condition report.
  - Proposed: Book a qualified roofer for an inspection (not a sales visit). Check they're insured and, where your province or state requires it, licensed. Ask for photos and a written condition report.
  - Why: "Licensed" overstates what applies across Canada; the sources agree on insurance and on checking a licence where one is required.
- `how_short[0]`
  - Now: Book a licensed roofer for an inspection with photos.
  - Proposed: Book an insured roofer for an inspection with photos.
  - Why: Same reason.

**Your decision**

- Keep "licensed roofer" or switch to "qualified, insured, licensed where required" (recommended).

Note: The cost estimate on this task is outside this step and was not checked.

## Proposed schema for task sources (proposal only)

Today a task's `sources` is a list of `{org, title}` objects with no URL (only ac-spring-startup has one). I suggest richer objects, one per page, so the PDF and Sheet writers can cite them and a script can re-check links:

```json
{
  "sources": [
    {
      "publisher": "Health Canada",
      "title": "Carbon monoxide: Preventing exposure",
      "url": "https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html",
      "country": [
        "CA"
      ],
      "tier": "government",
      "audience": "consumer",
      "supports": [
        "how[2]",
        "how_short[1]"
      ],
      "paraphrase": "Don't idle vehicles in the garage, even with the door open.",
      "retrieved": "2026-11-27",
      "last_checked": "2026-11-27",
      "link_status": "ok"
    }
  ]
}
```

Field notes:

- `publisher`, `title`, `url`: required. `title` is the page title as shown on the page.
- `country`: `CA`, `US` or both. Lets the engine show a Canadian source to Canadian customers first.
- `tier`: `government`, `standards_body` or `manufacturer`, matching your order of preference.
- `audience`: `consumer` or `worker`, so worker-only support is visible.
- `supports`: which fields of the task the source backs (for example `how[1]`, `why`).
- `paraphrase`: one sentence in our words, never a long quote.
- `retrieved`, `last_checked`, `link_status` (`ok`, `redirect`, `dead`): let a scheduled link check flag sources that break, like the energy.gov page did.
- Optional `archive_url`, for reference only, never shown as the source.

A task with `"safety": true` should be required (by a test) to have at least one source with `link_status: "ok"` for each safety step.
