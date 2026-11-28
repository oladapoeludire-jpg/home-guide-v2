# Step 4: batch 2 sources (fire, alarms and escape)

Report only. Nothing in `data/tasks/` or `data/raw/` was changed by this report. Pages read 2026-11-28. Machine-readable version: `safety-sources-step4-batch2.json`.

## Updated batch plan

Batch 6 is folded into batch 5, and the six tasks you set to `safety: false` are out of the plan.

| batch | topic | state | tasks | priority 5 |
|---|---|---|---|---|
| 1 | Carbon monoxide and fuel-burning appliances | done (sources attached) | 10 | 7 |
| 2 | Fire, alarms and escape | this report | 12 | 3 |
| 3 | Drinking water, radon, lead and water heaters | not started | 9 | 3 |
| 4 | Electrical, ladders, structures and garage doors | not started | 11 | 2 |
| 5 | Water damage, mould, pests, pools, heat and wildfire | not started | 11 | 3 |

- Batch 3: well-water-test, well-test-after-flood, radon-test, well-cap-inspect, lead-service-line, lead-paint-check, radon-system-check, wh-relief-valve-test, septic-drainfield-care
- Batch 4: mobile-home-level-anchors, garage-door-safety-test, electrical-panel-check, gfci-test, old-wiring-inspection, gutter-clean, deck-structure-check, balcony-check-report, chimney-exterior-check, porch-check, garage-door-tuneup
- Batch 5: after-flood, pool-safety-check, wildfire-defensible-space, basement-moisture-check, crawlspace-inspect, extreme-heat-prep, wildfire-smoke-actions, humid-season-humidity-check, rodent-proofing, pool-water-check, hot-tub-filter

## Batch 1 follow-up: "yellow, flickering flames"

Keep the yellow-flame line (sources found) but drop "or flicker". Also attach these three sources to oven-range-check, which also covers its grease-fire "why".

- [U.S. Environmental Protection Agency (EPA): Sources of Combustion Products](https://www.epa.gov/indoor-air-quality-iaq/sources-combustion-products), US. A persistent yellow-tipped flame usually means the burner is out of adjustment and giving off more pollutants; ask the gas company to adjust it so the flame tip is blue.
- [Manitoba Office of the Fire Commissioner: Prevention Post](https://firecomm.gov.mb.ca/docs/prevention_post_1.pdf), CA. Lists a yellow burner flame instead of the normal clear blue as a sign of carbon monoxide in the home.
- [U.S. Consumer Product Safety Commission (CPSC): Avoid Kitchen Fires: Keep Stovetops Clean and Clear](https://www.cpsc.gov/s3fs-public/3001_Stove_SafetyAlert_v10.pdf?VersionId=xH8sKk5wnN.bucSj_0PgOQEbluaKpj2E), US. Keep the oven and stovetop clean of grease and dust; cooking is the most frequent cause of home fires.

- `how[1].text`
  - Now: Check burner flames are mostly blue and even; if they burn yellow or flicker, call a gas technician. If you smell gas, don't touch light switches. Leave the home and call your gas utility from outside.
  - Proposed: Check burner flames are mostly blue; if they burn yellow instead of blue, call a gas technician. If you smell gas, don't touch light switches. Leave the home and call your gas utility from outside.
  - Why: EPA and Manitoba support a yellow flame (instead of blue) as the warning sign. "Flicker" has no source.

## Batch 2 summary

| id | priority | status | sources (CA / US) | text change proposed? | my decision needed? |
|---|---|---|---|---|---|
| alarm-test-monthly | 5 | verified | 4 (2 / 2) | no | no |
| alarm-batteries-dates | 5 | verified | 4 (2 / 2) | no | no |
| alarm-coverage-check | 5 | verified | 5 (3 / 2) | yes | yes |
| heating-clearance | 4 | verified | 4 (2 / 2) | no | no |
| wood-burning-ash-check | 4 | partial | 3 (2 / 1) | yes | yes |
| basement-egress-check | 4 | verified | 3 (1 / 2) | no | no |
| dryer-vent-clean | 4 | verified | 4 (1 / 3) | no | no |
| baseboard-heater-clean | 3 | partial | 2 (1 / 1) | no | yes |
| range-hood-filter | 3 | partial | 1 (0 / 1) | no | yes |
| extinguisher-check | 3 | verified | 3 (1 / 2) | no | no |
| fire-escape-drill | 3 | verified | 3 (1 / 2) | no | no |
| grill-safety-check | 3 | verified | 4 (3 / 1) | no | no |

Totals: 9 verified, 3 partial, 0 none.

## alarm-test-monthly

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Smoke and CO alarms only protect you if they work.
- c2 (how[0], how[1], how_short[0]): Test every smoke and CO alarm monthly with the test button.
- c3 (how[3], how_short[1]): Replace the battery or the alarm right away if it does not sound.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Test every smoke and CO alarm monthly with the test button. [how[0], how[1], how_short[0]]; Replace the battery or the alarm if it does not sound. [how[3], how_short[1]]. Test smoke alarms every month with the test button; if one doesn't sound, check or replace the battery, and replace the alarm if it still fails. Maintain working smoke and CO alarms.
- [Government of Nova Scotia (Office of the Fire Marshal): Fire Safety for the Holiday Season and Year Round](https://news.novascotia.ca/en/2024/12/20/fire-safety-holiday-season-and-year-round-0), CA. Supports: Test every smoke and CO alarm monthly with the test button. [how[0], how[1]]. Test smoke alarms, and test carbon monoxide alarms at least once a month. *Government news release, December 20, 2024.*
- [U.S. Fire Administration (FEMA): Smoke Alarms](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/), US. Supports: Smoke alarms only protect you if they work. [why]; Test every smoke and CO alarm monthly with the test button. [how[0], how_short[0]]. Test every smoke alarm monthly, whatever its power source; a smoke alarm with a dead or missing battery is the same as no alarm.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: Test every smoke and CO alarm monthly with the test button. [how[1]]. Test CO alarms as the manufacturer says; the test button checks the circuitry, not the sensor.

**Not verified**

- "Check that pressing one sets off the others" (how[2]) is not stated as a test step; sources only recommend interconnected alarms.

## alarm-batteries-dates

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why, how[1], how_short[1]): Replace smoke alarms 10 years after their manufacture date.
- c2 (how[0], how_short[0]): Replace replaceable batteries in smoke and CO alarms (hardwired alarms have backup batteries).
- c3 (how[2], how_short[1]): Replace CO alarms at the manufacturer's end-of-life date.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Replace smoke alarms every 10 years. [why, how[1], how_short[1]]; Replace alarm batteries at least once a year. [how[0], how_short[0]]. Smoke alarms wear out; replace them every 10 years as the manufacturer says. Install a new battery at least once a year or as recommended, and give hardwired alarms a battery backup.
- [U.S. Fire Administration (FEMA): Smoke Alarms](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/), US. Supports: Replace smoke alarms every 10 years. [why, how[1], how_short[1]]; Replace alarm batteries at least once a year. [why, how[0]]. Replace smoke alarms 10 years from the manufacture date; hardwired alarms usually have a backup battery to replace yearly; sealed 10-year alarms don't need battery changes.
- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: Replace CO alarms at the manufacturer's end-of-life date. [how[2], how_short[1]]. Replace batteries and the CO alarm as the manufacturer recommends, and check the expiry date.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: Replace CO alarms at the manufacturer's end-of-life date. [how[2]]. CO alarms have a recommended replacement age, found in the product literature or from the manufacturer.

Note: The 10-year figure is stated by both Ontario and USFA, so it meets the "no new numbers" rule.

## alarm-coverage-check

**Status: verified.** Priority 5.

**Safety claims**

- c1 (how[0], how_short[0]): Smoke alarm on every level, inside each bedroom and outside each sleeping area.
- c2 (how[1], how_short[1]): CO alarm outside sleeping areas and on each level with a fuel-burning appliance or attached garage.
- c3 (how[2]): Interconnected alarms give the earliest warning.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Smoke alarm on every level and outside each sleeping area. [how[0], how_short[0]]. By law every Ontario home must have a working smoke alarm on every storey and outside all sleeping areas.
- [U.S. Fire Administration (FEMA): Smoke Alarms](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/), US. Supports: Smoke alarm on every level and inside and outside each bedroom. [how[0], how_short[0]]; Interconnected alarms all sound together. [how[2]]. Put smoke alarms inside and outside each bedroom and sleeping area and on every level; choose interconnected alarms so all sound when one does.
- [Government of Ontario: Carbon monoxide safety](https://www.ontario.ca/page/carbon-monoxide-safety), CA. Supports: CO alarm outside sleeping areas and on every level. [how[1], how_short[1]]. Where the rules apply, a CO alarm must be next to each sleeping area and, from January 1, 2026, on every storey, including storeys without bedrooms.
- [Health Canada: Carbon monoxide: Preventing exposure](https://www.canada.ca/en/health-canada/services/air-quality/pollutants/carbon-monoxide/preventing-exposure.html), CA. Supports: CO alarm outside sleeping areas. [how[1], how_short[1]]. Install at least one CO alarm with battery backup; the most important place is the hallway outside sleeping areas.
- [U.S. Consumer Product Safety Commission (CPSC): Carbon-Monoxide-Questions-and-Answers](https://www.cpsc.gov/Safety-Education/Safety-Education-Centers/Carbon-Monoxide-Information-Center/Carbon-Monoxide-Questions-and-Answers), US. Supports: CO alarm outside sleeping areas and on every level. [how[1]]. Install battery or battery-backup CO alarms on every level of the home and outside sleeping areas, following the manufacturer's instructions; not in kitchens or above fuel-burning appliances.

**Not verified**

- "Inside each bedroom" is US guidance (USFA). Ontario's law requires every storey and outside sleeping areas, not inside bedrooms.

**Proposed text changes**

- `how[1].text`
  - Now: Check there's a CO alarm outside sleeping areas and on each level with a fuel-burning appliance or an attached garage, following the manufacturer's placement guide.
  - Proposed: Check there's a CO alarm outside sleeping areas and on every level of the home, following the manufacturer's placement guide.
  - Why: Ontario (since January 2026) and CPSC both say every level, not only levels with a fuel-burning appliance. The step already only shows to homes with a CO source.

**Your decision**

- Approve "every level of the home" for CO alarms.

## heating-clearance

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why, how[0], how_short[0]): Keep anything that can burn away from the furnace, boiler and water heater.
- c2 (how[1], how_short[1]): Don't store paint, gasoline or solvents in the same room.

**Sources**

- [Government of Alberta: Safety Tips: Natural Gas and Propane Safety](https://open.alberta.ca/dataset/8eb475db-c941-4c9d-8336-8f5afef1a80b/resource/ebf6f68a-5c01-4a6c-b716-8b06bcbd996d/download/safety-tips-natural-gas-and-propane-safety.pdf), CA. Supports: Keep anything that can burn away from the furnace and water heater. [why, how[0], how_short[0]]. Keep the area around the furnace and water heater clear; furniture, trash and other combustibles there can catch fire. *One-page PDF.*
- [U.S. Fire Administration (FEMA): Basement and Garage Fire Safety](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/basement-and-garage/), US. Supports: Keep anything that can burn away from the furnace and water heater. [how[0], how_short[0]]. Keep anything that can burn a set distance (it gives 3 feet) from the furnace, oil burner, wood stove, water heater and other heat-producing equipment.
- [Canadian Centre for Occupational Health and Safety (CCOHS): Garages - Fuel Safety](https://www.ccohs.ca/oshanswers/safety_haz/garages/fuel.html), CA. Supports: Keep fuel and solvents away from heating equipment. [how[1], how_short[1]]. Store gasoline away from heat and ignition sources, naming the furnace and hot water tank.
- [U.S. Consumer Product Safety Commission (CPSC): CPSC Promotes Fuel Container Safety During National Consumer Protection Week (March 5-11)](https://www.cpsc.gov/Newsroom/News-Releases/2023/CPSC-Promotes-Fuel-Container-Safety-During-National-Consumer-Protection-Week-March-5-11), US. Supports: Keep fuel and solvents away from heating equipment. [how[1], how_short[1]]. Never store gas cans inside the house or basement, or near fuel-burning appliances, pilot lights or heaters.

Note: Sources give 3 feet (US) and 1 metre (Ontario, for space heaters). The task says to follow the equipment label, so no number was added.

## wood-burning-ash-check

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): Hot coals stay hot for days, and ashes in the wrong container start house fires.
- c2 (how[0], how_short[0]): Put cold ashes in a metal can with a tight lid, stored outside away from the house.
- c3 (how[2], how_short[1]): Keep the fireplace screen or doors in place.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Put cooled ashes in a lidded metal can stored outside. [how[0], how_short[0]]; Keep the fireplace screen in place. [how[2]]. Let ashes cool, then empty them into a metal container with a tight-fitting lid kept outside; always use a fire screen in front of a fireplace.
- [Government of Nova Scotia (Office of the Fire Marshal): Fire Safety for the Holiday Season and Year Round](https://news.novascotia.ca/en/2024/12/20/fire-safety-holiday-season-and-year-round-0), CA. Supports: Put cooled ashes in a lidded metal can stored outside. [how[0], how_short[0]]. Store cooled ashes in a tightly covered metal container kept outside, a set distance (it gives 3 m) from homes and other buildings. *Government news release, December 20, 2024.*
- [U.S. Fire Administration (FEMA): Fireplace and Wood Stove Safety](https://www.usfa.fema.gov/downloads/pdf/publications/fireplace_woodstove_safety_card.pdf), US. Supports: Put cooled ashes in a lidded metal can stored outside. [how[0], how_short[0]]. Put ashes in a metal container with a lid and place it outside a set distance (it gives 10 feet) from the home. *PDF card; the title is its heading.*

**Not verified**

- c1 "hot coals can stay hot for days" has no verified source (the Quebec page that said so is gone).
- Door gasket and glass checks (how[1]) are not sourced; they relate to smoke, not fire.

**Proposed text changes**

- `why`
  - Now: Hot coals can stay hot for days, and ashes put in the wrong container start house fires. Worn door gaskets let smoke into the room.
  - Proposed: Ashes put in the wrong container can start house fires. Worn door gaskets let smoke into the room.
  - Why: The "hot for days" claim has no verified source. Cut it or let me keep looking.

**Your decision**

- Cut "hot coals can stay hot for days" (no source found).

## basement-egress-check

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): A basement bedroom needs a second way out; stuck windows, bars or blocked wells can trap people.
- c2 (how[0], how_short[0]): Each basement bedroom window opens fully and easily.
- c3 (how[1], how_short[1]): Keep the window well clear; bars need a quick release.
- c4 (how[2], how_short[1]): Include the route in your fire escape plan.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Bedrooms need a second way out. [why]; Windows should open easily; bars need a quick release. [how[0], how[1], how_short[0]]; Include the route in your fire escape plan. [how[2]]. Show two ways out of every room; a window may be the second exit, so make sure windows open easily and that security bars have a quick release.
- [FEMA / Ready.gov: Home Fires](https://www.ready.gov/home-fires), US. Supports: Windows should open easily; bars need a quick release. [how[0], how[1]]. Find two ways out of each room; make sure windows aren't stuck, screens come out quickly and security bars can be opened.
- [U.S. Fire Administration (FEMA): Home Fire Escape Plans](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/home-fire-escape-plans/), US. Supports: Keep exits clear. [how[1], how_short[1]]; Include the route in your fire escape plan. [how[2]]. Include all doors and windows in the escape plan and make sure they are not blocked.

**Not verified**

- "Without tools or a key" is not stated in the pages read (it appears in an NFPA tip sheet that blocks scripted access).

## dryer-vent-clean

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): Lint past the lint screen is a common cause of dryer fires.
- c2 (how[1], how_short[0]): Clean the duct and vent opening.
- c3 (how[2], how_short[1]): Check the outside vent flap opens and isn't blocked.
- c4 (how[3]): Replace plastic or foil ducts with rigid or semi-rigid metal duct.

**Sources**

- [Health Canada: Electrical product safety](https://www.canada.ca/en/health-canada/services/home-safety/electrical-products.html), CA. Supports: Lint in the dryer and exhaust piping can start a fire. [why]. Dryers have filters and screens that need regular cleaning; lint left in the screen and exhaust piping can ignite.
- [U.S. Fire Administration (FEMA): Clothes Dryer Fire Safety](https://www.usfa.fema.gov/downloads/pdf/publications/clothes_dryer_fire_safety_flyer.pdf), US. Supports: Lint in the dryer and exhaust piping can start a fire. [why]; Check the outside vent opens and the duct isn't crushed. [how[2], how_short[1]]. Not cleaning the lint filter and vents raises the risk of a dryer fire. Clean the filter every cycle and behind the dryer, check the venting isn't damaged, crushed or restricted, and make sure the outdoor vent opens when the dryer runs. *PDF flyer.*
- [U.S. Fire Administration (FEMA): Basement and Garage Fire Safety](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/basement-and-garage/), US. Supports: Clean the duct and vent opening. [how[1], how_short[0]]. Clean lint filters every use and the dryer vent ductwork every year.
- [U.S. Consumer Product Safety Commission (CPSC): Overheated Clothes Dryers Can Cause Fires](https://www.cpsc.gov/s3fs-public/5022.pdf), US. Supports: Lint in the dryer and exhaust piping can start a fire. [why]; Clean the duct and vent opening. [how[1]]; Check the outside vent opens and the duct isn't crushed. [how[2]]; Replace plastic or foil ducts with rigid or semi-rigid metal duct. [how[3]]. Lint in the dryer or duct can block airflow and cause a fire. Clean the vent and duct periodically, check exhaust air leaves the outside vent, and replace plastic or foil accordion duct with rigid or semi-rigid metal duct. *CPSC Publication 5022 safety alert (PDF); the title is its heading.*

**Not verified**

- "Unplug the dryer (and turn off its gas valve)" (how[0]) is a manufacturer step; not sourced here.
- No Canadian source for metal duct; Health Canada covers the lint hazard only.

## baseboard-heater-clean

**Status: partial.** Priority 3.

**Safety claims**

- c1 (why, how[2], how_short[1]): Curtains or furniture touching a heater are a fire risk; keep them away.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Keep curtains, furniture and bedding away from heaters. [why, how[2], how_short[1]]. Keep space heaters a set distance (it gives 1 metre) from anything that can burn, including curtains, upholstery and clothing.
- [U.S. Fire Administration (FEMA): Heating Fire Safety](https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/heating/), US. Supports: Keep curtains, furniture and bedding away from heaters. [why, how[2], how_short[1]]. Keep anything that can burn a set distance (it gives 3 feet) from all heat sources, naming radiators and space heaters.

**Not verified**

- Neither source names baseboard heaters; both give the general rule for heaters and heat sources.

**Your decision**

- Accept the general heater rule as support for baseboard heaters.

## range-hood-filter

**Status: partial.** Priority 3.

**Safety claims**

- c1 (why): Grease in the hood filter adds fuel for a kitchen fire.

**Sources**

- [U.S. Consumer Product Safety Commission (CPSC): Avoid Kitchen Fires: Keep Stovetops Clean and Clear](https://www.cpsc.gov/s3fs-public/3001_Stove_SafetyAlert_v10.pdf?VersionId=xH8sKk5wnN.bucSj_0PgOQEbluaKpj2E), US. Supports: Grease build-up around the stove is a fire risk. [why]. Cooking is the most frequent cause of home fires; keep the oven and stovetop clean of grease and dust, and keep things that can burn away from hot surfaces. *CPSC safety alert (PDF). The address carries a file version number from the search result.*

**Not verified**

- No government or safety-body page I opened talks about home range hood filters. Fire-code material covers commercial kitchen hoods only. CPSC covers grease on the oven and stovetop, not the hood.

**Your decision**

- Keep range-hood-filter as safety with partial support, or set it to false (it reads as routine cleaning). I lean toward false.

## extinguisher-check

**Status: verified.** Priority 3.

**Safety claims**

- c1 (how[0], how_short[0]): Check the gauge is in the green and the pin and seal are in place.
- c2 (how[1], how_short[1]): Keep one in the kitchen (not beside the stove), on each level and in the garage.
- c3 (how[2]): Replace extinguishers that are discharged, damaged or past their service life.

**Sources**

- [Government of British Columbia (Office of the Fire Commissioner): Get to Know Fire - Get to Know Portable Fire Extinguishers package](https://www2.gov.bc.ca/assets/gov/public-safety-and-emergency-services/public-safety/fire-safety/fire-prevention-and-education/gtkf/gtkf-package-portable_fire_extinguishers.pdf), CA. Supports: Check the gauge and pin monthly. [how[0], how_short[0]]; Keep one in the kitchen (away from the stove) and on every level. [how[1], how_short[1]]; Service or replace failed or used extinguishers. [how[2]]. Keep at least one extinguisher in the kitchen and on every level, away from stoves and heating appliances and close to areas such as the kitchen, bedrooms or garage. Inspect monthly (gauge, damage, pin, weight) and take any that fail for service; disposable ones must be replaced after use. *PDF education package.*
- [U.S. Fire Administration (FEMA): Choosing and Using Fire Extinguishers](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers/), US. Supports: Check the gauge and pin monthly. [how[0]]; Service or replace failed or used extinguishers. [how[2]]. Many extinguishers have a gauge showing whether pressure is too high or low; some can be recharged and others must be replaced when pressure is low.
- [FEMA / Ready.gov: Home Fires](https://www.ready.gov/home-fires), US. Supports: Keep one in the kitchen. [how[1]]. Keep a fire extinguisher in the kitchen.

## fire-escape-drill

**Status: verified.** Priority 3.

**Safety claims**

- c1 (how[0], how_short[0]): Find two ways out of every room.
- c2 (how[1], how_short[0]): Agree on an outside meeting place; keep escape windows and doors easy to open.
- c3 (how[2], how_short[1]): Practise the drill, including at night, and teach children to escape.

**Sources**

- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Find two ways out of every room. [how[0], how_short[0]]; Pick a meeting place outside; keep windows easy to open. [how[1]]; Practise the drill with everyone. [how[2], how_short[1]]. Make a plan showing two ways out of every room, make sure windows open easily, decide who helps young children and others, choose an outside meeting place, and hold a drill twice a year.
- [FEMA / Ready.gov: Practice Your Home Fire Escape Plan](https://www.ready.gov/home-fire-escape-plan), US. Supports: Find two ways out of every room. [how[0]]; Pick a meeting place outside; keep windows easy to open. [how[1]]; Practise the drill with everyone, including at night, and teach children. [how[2], how_short[1]]. Learn two ways out of every room, choose a meeting place a safe distance away, practise at different times of day and night, and help children learn what to do when the alarm sounds.
- [U.S. Fire Administration (FEMA): Home Fire Escape Plans](https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/home-fire-escape-plans/), US. Supports: Pick a meeting place outside; keep windows easy to open. [how[1]]; Practise the drill with everyone. [how[2]]. Include all doors and windows, keep them clear, choose an outside meeting place in front of the home and practise the drill with everyone.

## grill-safety-check

**Status: verified.** Priority 3.

**Safety claims**

- c1 (why): A cracked hose or loose connection can leak gas and cause a fire.
- c2 (how[0], how_short[0]): Leak-test the hose and connections with soapy water; bubbles mean a leak, so close the valve and fix it before use.
- c3 (how[2], how_short[1]): Keep the grill well away from the house, deck railings and branches while in use.

**Sources**

- [Government of Alberta: Safety Tips: Barbecue Safety](https://open.alberta.ca/dataset/8b638ab8-cac5-4d27-8291-03ddf9571ee4/resource/7311d3cd-0438-41bd-87b7-18b36a2142d3/download/safety-tips-barbecue-safety.pdf), CA. Supports: Leak-test with soapy water; close the valve if it bubbles. [how[0], how_short[0]]; Keep the grill away from the house and anything that can burn. [how[2], how_short[1]]. With the appliance off and cylinder valve open, brush a soap-and-water solution over all connections; bubbles mean a leak, so close the valve and call a certified gasfitter, then retest. Replace cracked hoses. Set the barbecue outside, away from the house and combustible materials. *One-page PDF.*
- [Technical Standards and Safety Authority (Ontario): Ready... Set... Sizzle... Safely this BBQ Season!](https://www.tssa.org/ready-set-sizzle-safely-bbq-season), CA. Supports: A cracked hose can leak gas. [why]; Leak-test with soapy water; close the valve if it bubbles. [how[0]]. Replace a cracked or damaged hose; test cylinder connections and hoses with soapy water, and if bubbles appear, tighten or replace parts and test again. *Provincial safety authority.*
- [U.S. Consumer Product Safety Commission (CPSC): Fire It Up Safely: CPSC Recommends Safety Check Before Grilling This Summer](https://www.cpsc.gov/Newsroom/News-Releases/2011/Fire-It-Up-Safely-CPSC-Recommends-Safety-Check-Before-Grilling-This-Summer), US. Supports: A cracked hose can leak gas. [why]; Leak-test with soapy water; close the valve if it bubbles. [how[0], how_short[0]]. Inspect hoses for cracks and leaks; brush soapy solution on connections with the gas on, and if bubbles don't stop after tightening, close the valve and have the grill repaired by a qualified professional. *CPSC news release, 2011. Read in a browser.*
- [Government of Ontario (Office of the Fire Marshal): Fire safety at home](https://www.ontario.ca/page/fire-safety-home), CA. Supports: Keep the grill away from the house and anything that can burn. [how[2]]. Keep combustibles, children and pets well away from a lit barbecue, and don't leave it unattended.

## Leads not cited

- https://natural-resources.canada.ca/sites/www.nrcan.gc.ca/files/energy/pdf/energystar/EnerGuideappliances.pdf: Search lead on dryer lint; the site returns an empty challenge page to scripted access and was not read.
- https://www.nfpa.org/education-and-research/home-fire-safety/escape-planning: NFPA pages and tip sheets were not opened; government sources covered each claim.
