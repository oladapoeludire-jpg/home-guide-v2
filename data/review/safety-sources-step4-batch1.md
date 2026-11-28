# Step 4: batch plan and batch 1 sources

Report only. Nothing in `data/tasks/` or `data/raw/` was changed. Pages read 2026-11-28. Machine-readable version: `safety-sources-step4-batch1.json`. Sources follow `data/schema/source.schema.json`.

## Batch plan

The 59 safety tasks with no verified source, grouped by hazard. Batch 1 is the topic with the most priority-5 tasks.

| batch | topic | tasks | priority 5 |
|---|---|---|---|
| 1 | Carbon monoxide and fuel-burning appliances | 11 | 7 |
| 2 | Fire, alarms and escape | 12 | 3 |
| 3 | Drinking water, radon, lead and water heaters | 10 | 4 |
| 4 | Electrical, ladders, structures and garage doors | 11 | 2 |
| 5 | Water damage, mould and pests | 9 | 1 |
| 6 | Pools, hot tubs, heat and wildfire | 6 | 2 |

### Batch 1: Carbon monoxide and fuel-burning appliances

- fuel-furnace-service (p5): Book a yearly furnace service.
- heating-vents-clear (p5): Keep outside furnace and boiler vents clear.
- heating-vents-after-snow (p5): Clear heating vents after heavy snow.
- boiler-service (p5): Book a yearly boiler service.
- chimney-inspect-sweep (p5): Have the chimney inspected and swept.
- wh-gas-vent-check (p5): Check the gas water heater's vent.
- outage-generator-safety (p5): Use backup power safely during an outage.
- gas-fireplace-service (p4): Have the gas fireplace serviced.
- oil-tank-inspect (p4): Inspect the heating oil tank. **Not really safety?** The hazard named is soil and water contamination and cleanup cost, which is environmental and financial, not a danger to people in the home.
- generator-service (p3): Service and test the generator.
- oven-range-check (p2): Clean the oven and check the stove.

### Batch 2: Fire, alarms and escape

- alarm-test-monthly (p5): Test smoke and CO alarms.
- alarm-batteries-dates (p5): Replace alarm batteries and check expiry dates.
- alarm-coverage-check (p5): Make sure you have enough smoke and CO alarms.
- heating-clearance (p4): Clear space around the furnace or boiler.
- wood-burning-ash-check (p4): Empty ashes safely and check the stove or fireplace.
- basement-egress-check (p4): Check basement bedroom windows open for escape.
- dryer-vent-clean (p4): Clean the dryer vent.
- baseboard-heater-clean (p3): Vacuum and clear electric baseboard heaters.
- range-hood-filter (p3): Clean the range hood filter.
- extinguisher-check (p3): Check your fire extinguishers.
- fire-escape-drill (p3): Practise your home fire escape plan.
- grill-safety-check (p3): Check the gas grill for leaks.

### Batch 3: Drinking water, radon, lead and water heaters

- well-water-test (p5): Test your well water.
- well-test-after-flood (p5): Test the well after flooding.
- septic-pump-inspect (p5): Have the septic tank inspected and pumped. **Not really safety?** The "why" is about protecting the drain field and avoiding cost; no personal-safety step is in the text.
- radon-test (p5): Test your home for radon.
- well-cap-inspect (p4): Inspect the wellhead and cap.
- lead-service-line (p4): Check for a lead water service line.
- lead-paint-check (p4): Test for lead paint before scraping or sanding.
- radon-system-check (p4): Check the radon mitigation system.
- wh-relief-valve-test (p4): Test the water heater's relief valve.
- septic-drainfield-care (p3): Walk the septic drain field.

### Batch 4: Electrical, ladders, structures and garage doors

- mobile-home-level-anchors (p5): Check the home is level and the tie-downs are tight.
- garage-door-safety-test (p5): Test the garage door's auto-reverse and sensors.
- electrical-panel-check (p4): Check the electrical panel and warning signs.
- gfci-test (p4): Test GFCI outlets and breakers.
- old-wiring-inspection (p4): Have older wiring inspected by an electrician.
- gutter-clean (p4): Clean and check the gutters.
- deck-structure-check (p4): Check the deck's structure, railings and stairs.
- balcony-check-report (p4): Check your balcony and report problems.
- chimney-exterior-check (p3): Check the chimney cap, crown and flashing.
- porch-check (p3): Check the porch floor, steps, railings and posts.
- garage-door-tuneup (p3): Tune up the garage door.

### Batch 5: Water damage, mould and pests

- after-flood (p5): Clean up safely after a flood.
- backwater-valve-check (p4): Check the backwater valve. **Not really safety?** Protects the basement from sewage backup (property damage); the steps carry no personal-safety instruction.
- basement-moisture-check (p4): Check the basement for moisture and mould.
- basement-after-heavy-rain (p4): Check the basement after heavy rain. **Not really safety?** Tracing where water gets in is property maintenance; the mould angle is already covered by basement-moisture-check.
- crawlspace-inspect (p4): Inspect the crawl space.
- humid-season-humidity-check (p3): Keep indoor humidity in check during humid months.
- dehumidifier-maintain (p3): Empty and clean the dehumidifier. **Not really safety?** Routine appliance care (empty, clean, set humidity); no hazard to people beyond general mould prevention.
- rodent-proofing (p3): Seal gaps to keep mice and rats out.
- humidifier-startup (p2): Service the furnace humidifier for winter. **Not really safety?** Routine appliance care (replace the pad, clean the tray); the mould risk is minor and handled by following the manual.

### Batch 6: Pools, hot tubs, heat and wildfire

- pool-safety-check (p5): Check pool fencing, gates and safety gear.
- wildfire-defensible-space (p5): Clear the area closest to your home before wildfire season.
- extreme-heat-prep (p4): Get ready for extreme heat.
- wildfire-smoke-actions (p4): Keep wildfire smoke out of your home.
- pool-water-check (p3): Test pool water and clean the filter.
- hot-tub-filter (p3): Clean the hot tub filter and check the water.

Batch 6 has only 6 tasks; it could be folded into batch 5 if you prefer fewer, larger batches.

## Batch 1 summary

| id | priority | status | sources (CA / US) | text change proposed? | my decision needed? |
|---|---|---|---|---|---|
| fuel-furnace-service | 5 | verified | 6 (3 / 3) | no | no |
| heating-vents-clear | 5 | verified | 4 (3 / 1) | no | no |
| heating-vents-after-snow | 5 | verified | 3 (2 / 1) | no | no |
| boiler-service | 5 | verified | 4 (2 / 2) | no | no |
| chimney-inspect-sweep | 5 | verified | 6 (3 / 3) | no | no |
| wh-gas-vent-check | 5 | verified | 4 (2 / 2) | no | no |
| outage-generator-safety | 5 | verified | 6 (3 / 3) | no | no |
| gas-fireplace-service | 4 | verified | 5 (3 / 2) | yes | yes |
| oil-tank-inspect | 4 | verified | 3 (2 / 1) | yes | yes |
| generator-service | 3 | verified | 4 (2 / 2) | no | no |
| oven-range-check | 2 | partial | 7 (3 / 4) | yes | yes |

Totals: 10 verified, 1 partial, 0 none.

## fuel-furnace-service

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): A cracked heat exchanger or blocked vent can leak carbon monoxide.
- c2 (how[0], how[1], how_short[0], how_short[1]): Have a licensed heating contractor do a yearly combustion and safety check.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Fuel-burning appliances can leak carbon monoxide. [why]; Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. Keep fuel-burning appliances maintained and have a professional inspect them at least once a year or as the manufacturer says.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. Have fuel-burning appliances, chimneys and vents cleaned and inspected by professionals every year before cold weather.
- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. Book a yearly inspection with a licensed gas contractor so appliances stay safe and properly vented; furnaces are named as a carbon monoxide source. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: Fuel-burning appliances can leak carbon monoxide. [why]; Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. Have the heating system professionally inspected and serviced every year; the inspector should also check chimneys and flues for blockages, corrosion and loose or broken connections.
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. Have the heating system, water heater and other gas, oil or coal appliances serviced by a qualified technician every year.
- [U.S. Environmental Protection Agency (EPA): Carbon Monoxide Poisoning: Protect Your Family and Yourself Factsheet](https://www.epa.gov/indoor-air-quality-iaq/carbon-monoxide-poisoning-protect-your-family-and-yourself-factsheet), US. Supports: Fuel-burning appliances can leak carbon monoxide. [why]; Have a professional inspect fuel-burning appliances every year. [how[0], how[1]]. A leaking furnace is listed as a carbon monoxide source; hire a certified professional to inspect, clean and tune fuel-burning appliances every year.

**Not verified**

- "Licensed" is supported for gas work in BC (Technical Safety BC). Other sources say "professional", "qualified" or "certified".

Note: The task does not mention a CO alarm. Alarm placement is covered by alarm-coverage-check (batch 2), so I am not proposing to repeat it here.

## heating-vents-clear

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Blocked wall vents can shut the system down or push exhaust (carbon monoxide) back inside.
- c2 (how[1], how[2], how_short[1]): Keep vents clear of snow, ice, leaves and nests, and check again after heavy snow.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Keep outside vents clear of snow and debris, and check after storms. [how[1], how[2], how_short[1]]. Check exhaust vents during and after snowstorms so they are not blocked by ice, snow or debris, including furnace, dryer and fireplace vents.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: Keep outside vents clear of snow and debris, and check after storms. [how[1], how_short[1]]. Keep outside vents and chimneys for the dryer, furnace, stove and fireplace clear of snow and debris at all times.
- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Keep outside vents clear of snow and debris, and check after storms. [how[1]]. Check that exhaust vents, flues, chimneys and air intakes are free of snow, ice, leaves and other debris. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Issues Winter Weather Safety Tips to Prevent Fires and Carbon Monoxide Poisoning](https://www.cpsc.gov/Newsroom/News-Releases/2026/CPSC-Issues-Winter-Weather-Safety-Tips-to-Prevent-Fires-and-Carbon-Monoxide-Poisoning), US. Supports: Blocked vents let carbon monoxide build up inside. [why]; Keep outside vents clear of snow and debris, and check after storms. [how[1], how_short[1]]. Clear snow away from outside vents of fuel-burning appliances such as furnaces so carbon monoxide does not build up in the house.

**Not verified**

- "Don't pile shovelled snow nearby" is a sensible extension but no source says it in those words.

## heating-vents-after-snow

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): A buried vent can shut off the heat or push exhaust inside.
- c2 (how[0], how_short[0]): After a storm, clear snow and ice from furnace, boiler and dryer vents.
- c3 (how[1], how_short[1]): If the furnace shut off, clear the vents, then restart it as the manual says.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: After a storm, clear snow and ice from furnace, boiler and dryer vents. [how[0], how_short[0]]. Check exhaust vents during and after snowstorms, naming the dryer, furnace, fireplace and other vented appliances.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: After a storm, clear snow and ice from furnace, boiler and dryer vents. [how[0]]. Keep outside vents for the dryer, furnace and other fuel-burning appliances clear of snow and debris.
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Issues Winter Weather Safety Tips to Prevent Fires and Carbon Monoxide Poisoning](https://www.cpsc.gov/Newsroom/News-Releases/2026/CPSC-Issues-Winter-Weather-Safety-Tips-to-Prevent-Fires-and-Carbon-Monoxide-Poisoning), US. Supports: A buried vent can let carbon monoxide build up inside. [why]; After a storm, clear snow and ice from furnace, boiler and dryer vents. [how[0]]. Clear snow from outside vents of fuel-burning appliances so carbon monoxide does not build up indoors.

**Not verified**

- c3 (restart as the manual says) is a manufacturer instruction; no source was looked for, since it is not a safety claim.

Note: This task overlaps heavily with heating-vents-clear. Not a safety issue; you may want to merge them later.

## boiler-service

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Fuel-burning boilers can leak carbon monoxide if venting or combustion is off.
- c2 (how[0], how[1], how_short[0], how_short[1]): Have a licensed heating contractor check combustion, venting and the relief valve every year.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Fuel-burning appliances can leak carbon monoxide. [why]; Have a professional inspect the boiler every year. [how[0], how[1]]. Have a professional inspect fuel-burning appliances at least once a year or as the manufacturer says.
- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Fuel-burning appliances can leak carbon monoxide. [why]; Have a professional inspect the boiler every year. [how[0], how[1]]. Boilers are named as a carbon monoxide source; book yearly inspections with a licensed gas contractor. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Have a professional inspect the boiler every year. [how[0], how[1]]. Have the heating system and other gas, oil or coal appliances serviced by a qualified technician every year.
- [U.S. Environmental Protection Agency (EPA): Carbon Monoxide Poisoning: Protect Your Family and Yourself Factsheet](https://www.epa.gov/indoor-air-quality-iaq/carbon-monoxide-poisoning-protect-your-family-and-yourself-factsheet), US. Supports: Have a professional inspect the boiler every year. [how[0], how[1]]. Hire a certified professional to inspect, clean and tune fuel-burning appliances every year.

**Not verified**

- The relief valve and expansion tank checks are part of the technician's scope; no source was opened for them specifically.

## chimney-inspect-sweep

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Creosote builds up in chimneys and can cause a chimney fire.
- c2 (why): Cracks or blockages can let smoke and carbon monoxide inside.
- c3 (how[0], how[1], how_short[0], how_short[1]): Have a certified chimney sweep inspect and sweep the chimney before each burning season.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Have the chimney cleaned every year. [how[0], how_short[0]]. If you have a wood-burning fireplace, have the chimney cleaned every year.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: Have the chimney inspected and cleaned every year before cold weather. [how[0], how[1]]. Have chimneys and vents cleaned and inspected by professionals every year before cold weather sets in.
- [Public Safety Canada (Get Prepared): Power outages - Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/power-outages/how-prepare.html), CA. Supports: Have the chimney cleaned every year. [how[0]]. If you have a wood-burning fireplace, clean the chimney every fall.
- [U.S. Environmental Protection Agency (EPA): Frequent Questions about Wood-Burning Appliances](https://www.epa.gov/burnwise/frequent-questions-about-wood-burning-appliances), US. Supports: Creosote builds up in chimneys and can cause a chimney fire. [why]; Have a certified professional check the chimney every year. [how[0], how_short[0]]. Smoke condenses into creosote, a highly flammable residue that can cause a chimney fire if enough builds up; have the wood-burning appliance checked yearly by a certified chimney sweep or similar certified professional.
- [U.S. Fire Administration (FEMA): Fireplace and Wood Stove Safety](https://www.usfa.fema.gov/downloads/pdf/publications/fireplace_woodstove_safety_card.pdf), US. Supports: Have the chimney inspected and cleaned every year. [how[0], how[1]]. Have your chimney inspected and cleaned by a professional each year. *PDF card; the title is its heading (the file's metadata says "Electrical and Appliance Fire Safety").*
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Chimney blockages can let carbon monoxide build up inside. [why]; Have the chimney checked every year. [how[0]]. Have the chimney checked or cleaned every year; debris can block it and let carbon monoxide build up indoors.

**Not verified**

- "Certified" is supported by EPA (US). No Canadian page I opened names a certification for chimney sweeps.

## wh-gas-vent-check

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): A disconnected, rusted or blocked vent can spill carbon monoxide into the home.
- c2 (how[0], how_short[0]): Every joint of the vent pipe should be connected and slope upward.
- c3 (how[2], how_short[1]): Call a licensed gas technician if anything is loose, rusted or sooty; keep a CO alarm nearby.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Disconnected or corroded vent pipes can spill carbon monoxide. [why]; Check the vent pipe for corrosion or disconnection. [how[0], how[1]]. Regularly check gas appliances for blocked vents, poor connections and corroded or disconnected venting pipes; a carbon monoxide alarm is the only way to detect the gas.
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Vent pipe joints should be connected and slope upward. [how[0], how_short[0]]. Gas appliances must be vented properly; horizontal vent pipes, such as a water heater's, should rise slightly toward the outdoors so loose joints don't leak carbon monoxide.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: Disconnected or corroded vent pipes can spill carbon monoxide. [why]; Have a professional check the venting. [how[2], how_short[1]]. Malfunctioning water heaters are a carbon monoxide source; a yearly professional inspection should check chimneys and flues for blockages, corrosion and loose or broken connections.
- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Have a licensed gas contractor keep appliances properly vented. [how[2]]. Hot water tanks are named as a carbon monoxide source; have gas appliances serviced by a licensed gas contractor so they stay properly vented. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*

## outage-generator-safety

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Generators and fuel-burning heaters run indoors cause carbon monoxide poisoning.
- c2 (how[0], how_short[0]): Run generators outdoors only, away from doors, windows and vents; never in a garage, basement or porch, even with the door open.
- c3 (how[1], how_short[1]): Never use a barbecue, camp stove or outdoor heater indoors.
- c4 (how[2], how_short[1]): Keep CO alarms working; if one sounds, get everyone outside and call for help.

**Sources**

- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Never run a generator indoors, in a garage or in a shed. [how[0], how_short[0]]; If a CO alarm sounds, leave right away. [how[2]]. Never run a fuel-burning generator indoors or in a garage or shed; if a carbon monoxide alarm sounds, leave the home immediately for fresh air.
- [Public Safety Canada (Get Prepared): Floods – Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/floods/how-prepare.html), CA. Supports: Never run a generator indoors, in a garage or in a shed. [how[0]]; Never use a barbecue or camp stove indoors. [how[1], how_short[1]]. Never use gas-powered appliances such as generators, barbecues or camp stoves indoors, including in a garage, basement, crawlspace or shed, or under a covered area outside.
- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Never use a barbecue or camp stove indoors. [how[1]]; If a CO alarm sounds, leave right away. [how[2]]. Never use barbecues, camp stoves, generators or other outdoor fuel-burning equipment indoors; opening doors or windows does not make it safe. If a CO alarm sounds, leave and call 911 from outside. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Issues Winter Weather Safety Tips to Prevent Fires and Carbon Monoxide Poisoning](https://www.cpsc.gov/Newsroom/News-Releases/2026/CPSC-Issues-Winter-Weather-Safety-Tips-to-Prevent-Fires-and-Carbon-Monoxide-Poisoning), US. Supports: Never run a generator indoors, in a garage or in a shed. [how[0], how_short[0]]. Never run a portable generator in a home, garage, basement, crawlspace or shed; open doors and windows don't give enough ventilation. Don't run one on a porch or in a carport, and point the exhaust away from the house.
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Never run a generator indoors, in a garage or in a shed. [how[0]]; Keep CO alarms working. [how[2]]. Never use a generator in the home or garage, even with doors and windows open; use a battery-powered or battery-backup CO detector when running one.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: If a CO alarm sounds, leave right away. [how[2]]. When a CO alarm sounds, move outside to fresh air immediately.

Note: Sources give distances (6 m in Canada; 20 feet in the US). The task uses "well away", so no number was added.

## gas-fireplace-service

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): Poor venting can leak carbon monoxide.
- c2 (how[0], how_short[0]): Have a licensed gas technician service the fireplace before the heating season.
- c3 (how[2]): The glass gets very hot; if you have small children, ask about a safety screen.

**Sources**

- [Technical Safety BC: Carbon Monoxide Safety](https://www.technicalsafetybc.ca/public-safety/carbon-monoxide-safety), CA. Supports: Fireplaces can leak carbon monoxide. [why]; Have a licensed gas contractor service gas appliances every year. [how[0], how_short[0]]. Fireplaces are named as a carbon monoxide source; gas appliances should be serviced by a licensed gas contractor every year or as the manufacturer says. *Provincial safety authority. The search result address (technicalsafetybc.ca/guidelines-gas-service-industry-carbon-monoxide) now forwards here; this is the address of the page that was read.*
- [Government of Alberta: Safety Tips: Natural Gas and Propane Safety](https://open.alberta.ca/dataset/8eb475db-c941-4c9d-8336-8f5afef1a80b/resource/ebf6f68a-5c01-4a6c-b716-8b06bcbd996d/download/safety-tips-natural-gas-and-propane-safety.pdf), CA. Supports: Have a licensed gas technician service gas appliances every year. [how[0], how_short[0]]. Only a certified gasfitter should install or repair gas appliances; have the furnace, water heater, stove and fireplace serviced every year. *One-page PDF.*
- [U.S. Environmental Protection Agency (EPA): Carbon Monoxide Poisoning: Protect Your Family and Yourself Factsheet](https://www.epa.gov/indoor-air-quality-iaq/carbon-monoxide-poisoning-protect-your-family-and-yourself-factsheet), US. Supports: Fireplaces can leak carbon monoxide. [why]; Have a professional service the fireplace every year. [how[0]]. Improperly vented fireplaces are a carbon monoxide source; hire a certified professional to inspect and tune fuel-burning appliances and fireplaces every year.
- [Health Canada: Is Your Child Safe?](https://www.canada.ca/en/health-canada/services/consumer-product-safety/reports-publications/consumer-education/your-child-safe/is-your-child-safe.html), CA. Supports: Fireplace glass gets very hot; keep children away with a barrier. [how[2]]. Put a barrier around a gas or wood fireplace so children can't touch hot surfaces; fireplace doors get very hot during and after use.
- [U.S. Consumer Product Safety Commission (CPSC): Protect Young Children from Burns on Glass Fronts of Gas Fireplaces—Use Protective Barriers](https://onsafety.cpsc.gov/blog/2014/12/19/protect-young-children-from-burns-on-glass-fronts-of-gas-fireplaces-use-protective-barriers/), US. Supports: Fireplace glass gets very hot; keep children away with a barrier. [how[2]]. Gas fireplace glass can get hot enough to cause severe burns in seconds; use the protective barrier that comes with newer units, or buy a retrofit barrier for an older fireplace. *CPSC OnSafety blog post from December 2014.*

**Proposed text changes**

- `how[2].text`
  - Now: If you have small children, ask about a safety screen; the glass gets very hot.
  - Proposed: If you have small children, put a barrier or safety screen in front of the fireplace. The glass gets very hot and stays hot after it's turned off.
  - Why: "Ask about" is weaker than both sources, which say to use a barrier. Health Canada adds that the surface stays hot after use.

**Your decision**

- Approve the stronger barrier wording.

## oil-tank-inspect

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): A rusting or leaking oil tank can contaminate soil and water.
- c2 (how[0], how[1], how[2], how_short[0], how_short[1]): Look for rust, wet spots, drips, a fuel smell and blocked vent or fill pipes.
- c3 (how[3], how_short[1]): Call your oil supplier or a tank inspector right away if you see a leak.

**Sources**

- [Government of New Brunswick: Guidelines on oil tank maintenance and spill prevention](https://www.gnb.ca/en/topic/environment-resources/waste-management/oil-tank-maintenance.html), CA. Supports: Leaking oil tanks are a common source of spills. [why]; Look for rust, wet spots, drips and a fuel smell. [how[0], how_short[0]]; Call a professional about a leak. [how[3]]. Domestic tanks cause a large share of reported oil spills. Have the tank inspected yearly by a licensed installer; check it yourself for dents, cracks and rust blisters without pushing on weak spots, look for staining underneath, and treat a stronger oil smell as a reason to look further. Report a known or suspected spill to the province.
- [Government of Nova Scotia (Fuel Safety): Domestic Oil Tanks](https://novascotia.ca/lae/fuelsafety/petroleum-domestic/), CA. Supports: Look for rust, wet spots, drips and a fuel smell. [how[0], how[1]]; Call a professional about a leak. [how[3]]. Check the tank for rust from time to time and be careful with damp spots or rust bubbles, since light pressure can open a leak; inspect the vent and fill pipes and the tank bottom before and after each fill; have a service professional look at any weep right away. *The page's browser title is blank apart from "| novascotia.ca"; the title given is its heading.*
- [Maine Department of Environmental Protection: Check Your Tank, Prevent a Leak](https://www.maine.gov/dep/waste/publications/check-your-tank.html), US. Supports: Leaking oil tanks are a common source of spills. [why]; Look for rust, wet spots, drips and a fuel smell. [how[0], how[1], how[2], how_short[0], how_short[1]]. Checklist: rust, weeps, wet spots or dents on the tank, drips around the filter and valves, a blocked vent, and staining around the tank all point to a leak or weak spot. *Heading shown on the page; the browser title is "Is Your Tank in Shape?". Read in a browser (the site blocks scripted fetches).*

**Not verified**

- No US federal page was opened; the US source is a state agency (Maine). The New York DEC pages sit behind a bot check and were not read.

**Proposed text changes**

- `how[0].text`
  - Now: Look over the tank, legs and lines for rust, wet spots, drips or a fuel smell.
  - Proposed: Look over the tank, legs and lines for rust, wet spots, drips or a fuel smell. Don't press on rust bubbles or damp spots; a corroded tank can start leaking.
  - Why: Nova Scotia and New Brunswick both warn that pressing on weak spots can open a leak.
- `how[3].text`
  - Now: Call your oil supplier or a tank inspector right away if you see a leak.
  - Proposed: Call your oil supplier or a licensed tank installer right away if you see a leak, and report any spill to your provincial or state environment department.
  - Why: New Brunswick names a licensed installer and asks homeowners to report spills.

**Your decision**

- Keep oil-tank-inspect marked as safety, or set it back to false (the hazard is environmental and financial).
- If it stays, approve the two small wording additions.

## generator-service

**Status: verified.** Priority 3.

**Safety claims**

- c1 (why): A badly set-up generator can cause carbon monoxide poisoning or back-feed power lines.
- c2 (how[1]): Store fuel in approved containers away from the house.
- c3 (how[2], how_short[1]): Connect to the house only through a transfer switch installed by an electrician; never plug into an outlet.
- c4 (how[3], how_short[1]): Run a portable unit outdoors, well away from doors, windows and vents.

**Sources**

- [Public Safety Canada (Get Prepared): Power outages - Get prepared](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/power-outages/how-prepare.html), CA. Supports: Connect only through a transfer switch installed by an electrician; never plug into an outlet. [how[2], how_short[1]]; Run a portable generator outdoors, away from doors and windows. [how[3]]. A back-up generator may only be connected to the home's wiring through an approved transfer panel and switch installed by a qualified electrician; never plug a generator into a wall outlet. Run portable generators well away from buildings with the exhaust pointed away from doors and windows.
- [U.S. Consumer Product Safety Commission (CPSC): Portable Generator Hazards](https://www.cpsc.gov/s3fs-public/Portable_Generator_Safety_Alert_2017_5123.pdf), US. Supports: Plugging a generator into an outlet back-feeds power lines. [why, how[2]]; Store fuel outside living areas in proper containers. [how[1]]; Run a portable generator outdoors, away from doors and windows. [how[3]]. Plugging a generator into a wall outlet ("backfeeding") can electrocute utility workers and neighbours. Never run one indoors or in a garage, basement, crawlspace or shed. Store fuel outside living areas in labelled, non-glass safety containers, away from fuel-burning appliances. *CPSC safety alert (PDF, 2017); the title is its heading.*
- [Electrical Safety Foundation International (ESFI): Portable Generators](https://www.esfi.org/portable-generators/), US. Supports: Connect only through a transfer switch installed by an electrician; never plug into an outlet. [how[2]]; Store fuel outside living areas in proper containers. [how[1]]. Have a licensed electrician install home generators and never connect one to house wiring without a transfer switch, because power can back-feed along the lines. Store fuel away from living areas in labelled containers.
- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Generators can cause carbon monoxide poisoning. [why]; Run a portable generator outdoors, away from doors and windows. [how[3]]. Never operate a generator indoors; close windows and doors closest to or downwind of it.

**Not verified**

- "Fresh, stabilized fuel" (how[1]) is maintenance advice; not checked.

## oven-range-check

**Status: partial.** Priority 2.

**Safety claims**

- c1 (why): Built-up grease in the oven can catch fire.
- c2 (how[1], how_short[1]): Yellow, flickering flames or a gas smell mean you should call a gas technician.
- c3 (how[2]): Never use the oven or stovetop to heat your home.
- c4 ((missing)): If you smell gas, leave the home first and call from outside. The text treats a gas smell as a reason to book a technician.

**Sources**

- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: Never use the oven or stovetop to heat your home. [how[2]]. Never use a stove or oven to heat your home.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: Never use the oven or stovetop to heat your home. [how[2]]. Never use gas appliances such as ranges, ovens or clothes dryers to heat the home; don't line the bottom of a gas oven with foil.
- [U.S. Centers for Disease Control and Prevention (CDC): Carbon Monoxide (CO) Poisoning Basics](https://www.cdc.gov/carbon-monoxide/about/index.html), US. Supports: Never use the oven or stovetop to heat your home. [how[2]]. Never heat the house with a gas oven.
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Issues Winter Weather Safety Tips to Prevent Fires and Carbon Monoxide Poisoning](https://www.cpsc.gov/Newsroom/News-Releases/2026/CPSC-Issues-Winter-Weather-Safety-Tips-to-Prevent-Fires-and-Carbon-Monoxide-Poisoning), US. Supports: If you smell gas, leave and call from outside. [how[1], how_short[1]]. If you smell or hear gas leaking, leave the home immediately and call the gas authorities from outside; don't operate lights, phones or other electronics before leaving.
- [FEMA / Ready.gov: Safety Skills](https://www.ready.gov/safety-skills), US. Supports: If you smell gas, leave and call from outside. [how[1]]. If you smell gas or hear hissing, open a window, get everyone out, shut the gas at the outside main valve if you can, and call the gas company from a neighbour's home. Only a qualified professional should turn it back on.
- [Technical Safety BC (formerly BC Safety Authority): Information Bulletin: Annual Servicing for Gas Appliances](https://www.technicalsafetybc.ca/regulatory-resources/regulatory-notices/information-bulletin-annual-servicing-gas-appliances), CA. Supports: If you smell gas, leave and call from outside. [how[1]]. If you smell gas, open doors and windows, don't turn on lights or appliances that could spark, get everyone out, and call the gas utility or propane supplier from outside or a neighbour's house. *Bulletin dated May 19, 2010; still published.*
- [Government of Alberta: Safety Tips: Natural Gas and Propane Safety](https://open.alberta.ca/dataset/8eb475db-c941-4c9d-8336-8f5afef1a80b/resource/ebf6f68a-5c01-4a6c-b716-8b06bcbd996d/download/safety-tips-natural-gas-and-propane-safety.pdf), CA. Supports: If you smell gas, leave and call from outside. [how[1]]. If you smell gas, don't use any electric switches and leave right away, leaving the door open, then call the gas or propane supplier once you are out. *One-page PDF.*

**Not verified**

- c1 (grease fire in the oven) and the "yellow, flickering flames" sign have no verified source in this batch. Kitchen fire sources come in batch 2.
- The self-clean advice about pet birds is not a safety claim for people; not checked.

**Proposed text changes**

- `how[1].text`
  - Now: Check burner flames are mostly blue and even. Yellow, flickering flames or a gas smell mean you should call a gas technician.
  - Proposed: Check burner flames are mostly blue and even; if they burn yellow or flicker, call a gas technician. If you smell gas, don't touch light switches. Leave the home and call your gas utility from outside.
  - Why: A gas smell is an emergency in every source (CPSC, Ready.gov, Technical Safety BC, Alberta), not a reason to book a technician. Adds the missing step in the sources' words.
- `how_short[1]`
  - Now: Gas burners burning yellow or smelling? Call a gas technician.
  - Proposed: Yellow flames? Call a gas technician. Smell gas? Get out and call from outside.
  - Why: Same reason.

**Your decision**

- Approve the gas-smell step (recommended).
- Keep "yellow, flickering flames" without a source for now, or wait for batch 2.

## Leads not cited

- https://www.quebec.ca/en/public-safety-emergencies/fire-safety/fire-prevention/heaters/heating-wood: Search lead; returns "page not found" (404).
- https://www2.gov.bc.ca/gov/content/safety/emergency-management/education-programs-toolkits/social-media-toolkits/heating-safety: Search lead; returns 404.
- https://dec.ny.gov/news/press-releases/2024/10/dec-reminds-property-owners-to-prioritize-home-heating-safety-this-winter-by-inspecting-oil-fuel-tanks-and-equipment-for-leaks-and-spills: Behind a bot check (CAPTCHA); not read.
