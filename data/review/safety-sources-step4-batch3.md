# Step 4: batch 3 sources (drinking water, radon, lead and water heaters)

Report only. Nothing in `data/tasks/` or `data/raw/` was changed by this report. Pages read 2026-11-28. Machine-readable version: `safety-sources-step4-batch3.json`.

## Batch 3 summary

| id | priority | status | sources (CA / US) | text change proposed? | my decision needed? |
|---|---|---|---|---|---|
| well-water-test | 5 | partial | 3 (2 / 1) | yes | yes |
| well-test-after-flood | 5 | verified | 4 (3 / 1) | yes | yes |
| radon-test | 5 | verified | 2 (1 / 1) | no | no |
| well-cap-inspect | 4 | verified | 2 (1 / 1) | no | no |
| lead-service-line | 4 | partial | 3 (2 / 1) | yes | yes |
| lead-paint-check | 4 | partial | 2 (1 / 1) | yes | yes |
| radon-system-check | 4 | verified | 2 (1 / 1) | no | no |
| wh-relief-valve-test | 4 | partial | 2 (1 / 1) | yes | yes |
| septic-drainfield-care | 3 | verified | 2 (1 / 1) | no | yes |

Totals: 5 verified, 4 partial, 0 none.

## well-water-test

**Status: partial.** Priority 5.

**Safety claims**

- c1 (why): Most contaminants can't be seen or tasted; private well owners are responsible for their own water.
- c2 (why): Test yearly.
- c3 (how[0], how[1], how_short[0], how_short[1]): Use an accredited lab or the health unit; test at least for bacteria (total coliform and E. coli) and nitrate.

**Sources**

- [Health Canada: Well water and your health: Test your well water](https://www.canada.ca/en/health-canada/services/environment/drinking-water/well/test.html), CA. Supports: Well owners are responsible for testing their water. [why]; Use an accredited lab or the health unit; test for bacteria. [how[0], how[1], how_short[0], how_short[1]]. Test your well at least once every 6 months for microbial contamination (E. coli and total coliforms), and more often for vulnerable households; check with public health about chemicals such as nitrate. Only tests through an accredited lab or the public health unit are reliable.
- [Government of Ontario (Ministry of Agriculture, Food and Agribusiness): Disinfecting private water wells](https://www.ontario.ca/page/disinfecting-private-water-wells), CA. Supports: Well owners are responsible for testing their water. [why]. Owners are responsible for regular testing; Ontario recommends at least three tests a year, and Public Health Ontario tests well water for bacteria at no charge.
- [U.S. Environmental Protection Agency (EPA): Protect Your Home's Water](https://www.epa.gov/privatewells/protect-your-homes-water), US. Supports: Test yearly. [why]; Use an accredited lab or the health unit; test for bacteria. [how[0], how[1], how_short[1]]. Test a private well every year for total coliform bacteria, nitrates, total dissolved solids and pH, using a certified lab or the local health department.

**Not verified**

- "Yearly" matches US guidance (EPA). Health Canada says at least every 6 months for bacteria, and Ontario recommends three times a year.

**Proposed text changes**

- `why`
  - Now: You can't see or taste most contaminants. Private well owners are responsible for their own water safety, and a yearly test catches problems early.
  - Proposed: You can't see or taste most contaminants. Private well owners are responsible for their own water safety, and regular testing catches problems early.
  - Why: Removes "yearly" from the reason so the text doesn't contradict Health Canada; how often the task repeats is set separately (see the decision).

**Your decision**

- Testing frequency: keep the task yearly (EPA), or make it every 6 months for bacteria (Health Canada). Ontario recommends three times a year. Canadian guidance first would mean every 6 months; this changes the task's frequency field, which the engine reads.
- Approve dropping "yearly" from the "why" either way.

## well-test-after-flood

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Floodwater can carry sewage and chemicals into a well; don't drink it until a test shows it's safe.
- c2 (how[0], how_short[0]): Use bottled or boiled water until you have results.
- c3 (how[1], how_short[1]): If the wellhead was under water, have the well shock disinfected by a professional or as the health unit advises.
- c4 (how[2], how_short[1]): Test for bacteria after disinfection, and again a few weeks later.
- c5 ((missing)): Don't turn on the well pump after a flood; wet equipment is a shock risk.

**Sources**

- [Health Canada: Well water and health: Well safety during and after emergencies](https://www.canada.ca/en/health-canada/services/environment/drinking-water/well/safety-during-after-emergencies.html), CA. Supports: Don't use the well water until it's tested after a flood. [why, how[0]]; Test and disinfect the well after a flood. [how[1], how[2], how_short[1]]. During a flood, don't use well water for drinking, cooking, bathing or brushing teeth. After a flood, don't turn on the well pump because of the shock risk from wet equipment; test for microbial contaminants and shock disinfect if needed, and ask public health about chemical testing. *Found through a link on Health Canada's "Test your well water" page.*
- [Health Canada: Well water and your health: Treat your well water](https://www.canada.ca/en/health-canada/services/environment/drinking-water/well/treat.html), CA. Supports: Have the well shock disinfected, with help if needed. [how[1]]. Shock disinfect a well contaminated with E. coli; a licensed well contractor can help the first time. Warns of shock risk when working with water near electricity.
- [Health Canada: Well water and your health: Test your well water](https://www.canada.ca/en/health-canada/services/environment/drinking-water/well/test.html), CA. Supports: Use boiled or bottled water until results show it is safe. [how[0], how_short[0]]; Test after floods. [how[2]]. If a sample has E. coli, boil drinking and cooking water or use another safe source until tests show it is safe; heavy rain and floods are times to test.
- [U.S. Environmental Protection Agency (EPA): Protect Your Home's Water](https://www.epa.gov/privatewells/protect-your-homes-water), US. Supports: Don't use the well water until it's tested after a flood. [why, how[0]]; Test and disinfect the well after a flood. [how[1]]. Stay away from a flooded well pump to avoid electric shock, don't drink or wash with water from a flooded well, and contact the local health department about inspecting and testing it.

**Not verified**

- "Again a few weeks later" is not stated by the sources opened (an Alberta health page in search results says so, but it was not read).

**Proposed text changes**

- `how[1].text`
  - Now: If the wellhead was under water, have the well disinfected (shock chlorinated) by a professional or as your health unit advises.
  - Proposed: Don't turn on the well pump until it's been checked; wet equipment can give a shock. If the wellhead was under water, have the well disinfected (shock chlorinated) by a professional or as your health unit advises.
  - Why: Health Canada and EPA both warn about electric shock from a flooded pump; the task leaves it out.

**Your decision**

- Approve the pump-shock warning.
- Keep or cut "again a few weeks later" (no verified source).

## radon-test

**Status: verified.** Priority 5.

**Safety claims**

- c1 (why): Radon is an invisible, odourless radioactive gas; testing is the only way to know your level.
- c2 (how[0], how_short[0]): Use a long-term test (three months or longer).
- c3 (how[1], how_short[0]): Place it on the lowest lived-in floor, away from drafts and the kitchen; fall and winter are best.
- c4 (how[2], how_short[1]): Above the guideline, contact a certified radon mitigation professional.
- c5 (how[3]): Retest after major renovations.

**Sources**

- [Health Canada: Radon Reduction Guide for Canadians](https://www.canada.ca/content/dam/hc-sc/migration/hc-sc/ewh-semt/alt_formats/pdf/pubs/radiation/radon_canadians-canadiens/radon_canadians-canadien-eng.pdf), CA. Supports: Testing is the only way to know your radon level. [why]; Use a long-term test of at least three months. [how[0], how_short[0]]; Test on the lowest lived-in level in fall or winter. [how[1], how_short[0]]; Above the guideline, hire a certified mitigation professional. [how[2], how_short[1]]; Retest after renovations. [how[3]]. The only way to know is to test. Do a long-term test of at least three months in fall or winter, on the lowest level where people spend at least 4 hours a day. Above the Canadian guideline, hire a C-NRPP certified professional; retest after remodelling. *PDF guide; the title is its cover heading.*
- [U.S. Environmental Protection Agency (EPA): A Citizen's Guide to Radon: The Guide to Protecting Yourself and Your Family from Radon](https://www.epa.gov/sites/default/files/2016-12/documents/2016_a_citizens_guide_to_radon.pdf), US. Supports: Use a long-term test of at least three months. [how[0]]; Test on the lowest lived-in level, away from drafts and the kitchen. [how[1]]; Above the guideline, hire a certified mitigation professional. [how[2]]. Long-term tests (more than 90 days) best show the year-round average. Place the kit on the lowest lived-in level in a regularly used room, not the kitchen or bathroom, away from drafts. Fix the home at or above EPA's action level, using a qualified or state-certified contractor. Also test an area before a major renovation such as finishing a basement. *PDF guide (2016 edition).*

Note: "Certified" is supported in Canada (C-NRPP) and in the US (state-certified or privately certified), so the credentials rule doesn't change it.

## well-cap-inspect

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): A cracked casing or loose cap lets surface water, insects and animals into drinking water.
- c2 (how[0], how_short[0]): The cap is secure, vented and screened; the casing has no cracks.
- c3 (how[1], how_short[1]): Ground slopes away from the well.
- c4 (how[2], how_short[1]): Keep fuel, fertilizer, pesticides and pet waste well away.

**Sources**

- [Health Canada: Well water and health: Protect and maintain your well](https://www.canada.ca/en/health-canada/services/environment/drinking-water/well/protect-maintain.html), CA. Supports: A damaged cap or casing lets contamination in. [why]; Check the cap is secure and the vent screened. [how[0], how_short[0]]; Ground slopes away from the well. [how[1], how_short[1]]; Keep fuel, fertilizer, pesticides and animal waste away. [how[2], how_short[1]]. Inspect the well at least once a year: the cap is secure and watertight, the vent is screened and unblocked, there are no cracks or gaps around the casing, and the ground slopes away. Keep fertilizers, herbicides, fuel, oil, chemicals and animal waste a safe distance away.
- [U.S. Environmental Protection Agency (EPA): Protect Your Home's Water](https://www.epa.gov/privatewells/protect-your-homes-water), US. Supports: Check the cap is secure and the vent screened. [how[0]]; Ground slopes away from the well. [how[1]]; Keep fuel, fertilizer, pesticides and animal waste away. [how[2]]. Slope the ground so runoff drains away, install a well cap or sanitary seal, check for cracked casing or a broken cap, and avoid using fuels, pesticides and fertilizers near the well.

## lead-service-line

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): Lead in drinking water is a health risk, especially for children and in pregnancy.
- c2 (how[0], how_short[0]): A lead pipe is dull grey and soft, and shows a shiny scratch when scraped with a key.
- c3 (how[1], how_short[0]): Ask your water utility whether your service line is lead.
- c4 (how[2], how_short[1]): Until you know, run the cold tap until it is colder, and use only cold water for drinking and cooking.

**Sources**

- [Health Canada: Reduce your exposure to lead](https://www.canada.ca/en/health-canada/services/home-garden-safety/reduce-your-exposure-lead.html), CA. Supports: Lead is a health risk, especially for children and in pregnancy. [why]; A lead pipe is greyish-black and soft. [how[0]]; Run the tap until cold and use only cold water. [how[2], how_short[1]]. Children absorb lead more easily and it passes the placenta. A lead service line is greyish-black, soft and easily dented when scraped with a knife. Let tap water run until it is cold before drinking or cooking, and don't use hot tap water for either.
- [Health Canada: Drinking water: what about lead?](https://www.canada.ca/en/health-canada/services/environmental-workplace-health/reports-publications/water-quality/what-about-lead.html), CA. Supports: A lead pipe is greyish-black and soft. [how[0], how_short[0]]; Ask your water utility. [how[1], how_short[0]]; Run the tap until cold and use only cold water. [how[2]]. Ask your municipality or utility whether you have a lead service line; you can also look for a greyish-black, soft pipe that dents or scrapes easily with a knife. Run the tap until it is cold before using water that has sat for hours, and use only cold water for drinking and cooking.
- [U.S. Environmental Protection Agency (EPA): Basic Information about Lead in Drinking Water](https://www.epa.gov/ground-water-and-drinking-water/basic-information-about-lead-drinking-water), US. Supports: Ask your water utility. [how[1]]; Run the tap until cold and use only cold water. [how[2], how_short[1]]. Find out from your water utility (or a licensed plumber) whether your service line is lead; flush pipes before drinking and use only cold water for drinking, cooking and formula. Boiling does not remove lead.

**Not verified**

- The "shiny silver scratch when scraped gently with a key" test is not how the sources describe it; they say greyish-black, soft and easily dented or scraped with a knife.

**Proposed text changes**

- `how[0].text`
  - Now: Look at the pipe where water enters the house, before the meter. Lead is dull grey, soft, and shows a shiny silver scratch when scraped gently with a key.
  - Proposed: Look at the pipe where water enters the house, before the meter. A lead pipe is greyish-black and soft, and dents or scratches easily.
  - Why: Matches Health Canada's description; avoids an unsourced test method.
- `how[2].text`
  - Now: Until you know, run the cold tap until it feels colder before drinking, and use only cold water for cooking and drinking.
  - Proposed: Until you know, run the cold tap until it's cold before drinking, and use only cold water for cooking and drinking. Boiling doesn't remove lead.
  - Why: "Until it's cold" is Health Canada's wording; EPA adds that boiling doesn't help, which people often assume it does.

**Your decision**

- Approve the pipe description and the cold-water wording.

## lead-paint-check

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): Homes built before 1980 may have lead-based paint.
- c2 (why): Scraping, sanding or heat-stripping creates dust that is especially dangerous for children and in pregnancy.
- c3 (how[0], how_short[0]): Test painted surfaces with an approved test kit or a certified inspector before work.
- c4 (how[1], how_short[1]): If lead is present, hire a contractor certified in lead-safe work practices.
- c5 (how[2]): Keep children and pregnant people away, and never dry-sand or use an open flame on old paint.

**Sources**

- [Health Canada: Reduce your exposure to lead](https://www.canada.ca/en/health-canada/services/home-garden-safety/reduce-your-exposure-lead.html), CA. Supports: Older homes may have lead-based paint. [why]; Sanding or heat creates lead dust and fumes. [why]; Have the paint tested by a certified inspector or a lab. [how[0], how_short[0]]; Keep children and pregnant people away; no sanders, heat guns or open flame. [how[2]]. Homes built before 1960 probably have lead paint, and exterior paint up to 1990 may too. Have suspect paint tested by a certified inspector or send chips to a lab. Don't use sanders, heat guns or blowlamps on old paint, and keep children and pregnant women away from the work.
- [U.S. Environmental Protection Agency (EPA): Post-Disaster Renovations and Lead-Based Paint](https://www.epa.gov/lead/post-disaster-renovations-and-lead-based-paint), US. Supports: Older homes may have lead-based paint. [why]; Sanding or heat creates lead dust and fumes. [why]; Hire a lead-safe certified contractor. [how[1], how_short[1]]; Keep children and pregnant people away; no sanders, heat guns or open flame. [how[2]]. In homes built before 1978, contractors disturbing paint must be certified and follow lead-safe practices; sanding, cutting and demolition create lead dust that is especially harmful to pregnant people and young children. Keep them out of the work area and use wet methods or HEPA-equipped tools.

**Not verified**

- "Before 1980" matches neither country: Health Canada says before 1960 (and exterior paint up to 1990); EPA uses 1978.
- "Approved test kit" is not in the pages read; Health Canada names a certified inspector or a lab test of paint chips.
- Lead-safe contractor certification is a US (EPA) requirement; no Canadian equivalent was found.

**Proposed text changes**

- `why`
  - Now: Homes built before 1980 may have lead-based paint. Scraping, sanding or heat-stripping it creates dust that's especially dangerous for children and during pregnancy.
  - Proposed: Older homes may have lead-based paint: in Canada, most homes built before 1960 and some exterior paint up to 1990; in the US, homes built before 1978. Scraping, sanding or heat-stripping it creates dust that's especially dangerous for children and during pregnancy.
  - Why: Uses the years each country's source gives instead of 1980, which neither states.
- `how[0].text`
  - Now: Before any scraping, sanding or demolition, test painted surfaces with an approved test kit or hire a certified inspector.
  - Proposed: Before any scraping, sanding or demolition, have painted surfaces tested by a certified inspector or send paint chips to a lab.
  - Why: Health Canada names these two methods; test kits were not in the sources read.
- `how[1].text`
  - Now: If lead is present, hire a contractor certified in lead-safe work practices, or follow official lead-safe guidance closely.
  - Proposed: If lead is present, hire a contractor trained in lead-safe work practices (in the US, an EPA lead-safe certified firm), or follow official lead-safe guidance closely.
  - Why: Certification is a US requirement; follows your credentials rule for Canada.
- `how[2].text`
  - Now: Keep children and pregnant people away from the work area, and never dry-sand or use an open flame on old paint.
  - Proposed: Keep children and pregnant people away from the work area. Don't dry-sand, use a heat gun or use an open flame on old paint.
  - Why: Health Canada also rules out heat guns.

**Your decision**

- Approve the four wording changes (years, testing method, contractor wording, heat guns).

## radon-system-check

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): The system only works while the fan runs; a quiet failure lets radon climb back up.
- c2 (how[0], how_short[0]): Check the U-tube manometer: uneven liquid levels mean it is working; level liquid means the fan may have stopped.
- c3 (how[2], how_short[1]): Retest as your contractor recommends, and after renovations.

**Sources**

- [Health Canada: Radon Reduction Guide for Canadians](https://www.canada.ca/content/dam/hc-sc/migration/hc-sc/ewh-semt/alt_formats/pdf/pubs/radiation/radon_canadians-canadiens/radon_canadians-canadien-eng.pdf), CA. Supports: Check the manometer regularly; level liquid means the system is not working. [how[0], how_short[0]]; Retest as recommended and after renovations. [how[2], how_short[1]]. Radon systems need occasional maintenance: look at the manometer regularly; equal levels on both sides of the U-tube mean the system isn't working. Ask your contractor about re-testing, and retest after remodelling. *PDF guide; the title is its cover heading.*
- [U.S. Environmental Protection Agency (EPA): How do I know if my radon mitigation system is working properly?](https://www.epa.gov/radon/how-do-i-know-if-my-radon-mitigation-system-working-properly), US. Supports: The fan can fail and need replacing. [why]; Retest as recommended and after renovations. [how[2], how_short[1]]. Fans may last five years or more and may then need repair or replacement; retest at least every two years to make sure radon levels stay low.

**Not verified**

- "Listen for the fan running" (how[1]) is not stated in the pages read.

## wh-relief-valve-test

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): The relief valve stops dangerous pressure build-up; a stuck valve is a serious hazard.
- c2 (how[0], how_short[0]): Put a bucket under the discharge pipe and stand clear; the water is scalding.
- c3 (how[1], how_short[0]): Lift the lever briefly; water should flow, then stop.
- c4 (how[2], how_short[1]): If nothing comes out or it keeps dripping, call a plumber.

**Sources**

- [U.S. Department of Energy (Oak Ridge National Laboratory): No Regrets Remodeling, 2nd Edition](https://www1.eere.energy.gov/buildings/publications/pdfs/building_america/no_regrets_remodeling_ornl.pdf), US. Supports: Test the relief valve once a year. [how[1], how_short[0]]; Have a plumber do the first test, and call one about problems. [how[2], how_short[1]]; Discharged water can be steaming hot. [how[0]]. Test the temperature and pressure relief valve once a year, having a plumber do it the first time; if the valve is gushing steaming hot water, don't shut off the water, because water above boiling risks an explosion. *Long PDF handbook for homeowners published by DOE's Building America program.*
- [Technical Safety BC (formerly BC Safety Authority): Information Bulletin: Annual Servicing for Gas Appliances](https://www.technicalsafetybc.ca/regulatory-resources/regulatory-notices/information-bulletin-annual-servicing-gas-appliances), CA. Supports: The relief valve is a safety control checked in yearly service. [why]. Lists checking the water heater's temperature and pressure relief valve as part of the yearly service checklist for hot water heaters. *Bulletin dated May 19, 2010; still published.*

**Not verified**

- No Canadian page I could open describes a homeowner lever test (a Natural Resources Canada water heater guide in search results returns an empty challenge page to scripted access).
- The bucket and "stand clear" steps are sensible but not stated in the pages read.

**Proposed text changes**

- `how[0].text`
  - Now: Put a bucket under the discharge pipe and stand clear; the water is scalding.
  - Proposed: Have a plumber show you this test the first time. Put a bucket under the discharge pipe and stand clear; the water is scalding.
  - Why: DOE's handbook says to have a plumber do the first test.

**Your decision**

- Accept partial (US-only) support for a DIY lever test, or make the task "Pro" and fold the valve check into a yearly water heater service.
- If it stays DIY, approve adding "have a plumber show you the first time".

## septic-drainfield-care

**Status: verified.** Priority 3.

**Safety claims**

- c1 (why): Soggy ground, odours or lush green strips are signs of failure; failing systems can contaminate water.
- c2 (how[1], how_short[1]): Keep cars, sheds and deep-rooted trees off the drain field; point downspouts and sump water away.
- c3 (how[2]): Call a septic professional if you see warning signs.

**Sources**

- [Government of Nova Scotia (Nova Scotia Environment): A Homeowner's Guide to Septic Systems](https://novascotia.ca/nse/wastewater/docs/homeowners.guide.to.septic.systems.pdf), CA. Supports: Soggy ground, backups or bright green strips are signs of failure; failure can pollute wells. [why, how[0], how_short[0]]; Keep vehicles and tree roots off the drain field. [how[1], how_short[1]]; Call a septic professional about warning signs. [how[2]]. Signs of failure include pooling water or muddy soil, backups and strips of bright green grass over the drainfield; some failures pollute wells and streams unseen. Don't drive or park on any part of the system, and keep roots away. Check with a septic professional if you suspect a problem. *PDF guide; the title is its cover heading.*
- [U.S. Environmental Protection Agency (EPA): How to Care for Your Septic System](https://www.epa.gov/septic/how-care-your-septic-system), US. Supports: Keep vehicles and tree roots off the drain field. [how[1], how_short[1]]; Keep roof drains and sump water away from the drain field. [how[1]]. Don't park or drive on the drainfield, plant trees far enough away that roots can't reach it, and keep roof drains and sump pumps away from it.

**Not verified**

- Odours are not named in the pages read (both name pooling water, backups and green grass).

**Your decision**

- Keep septic-drainfield-care marked as safety (the hazard is contaminated well water), or set it to false like septic-pump-inspect.

## Leads not cited

- https://natural-resources.canada.ca/sites/nrcan/files/oee/files/pdf/equipment/WaterHeaterGuide_e.pdf: Search lead for the relief valve test; returns an empty challenge page to scripted access.
- https://www.cdc.gov/drinking-water/safety/guidelines-for-testing-well-water.html: Blocks scripted access; EPA covered the same US guidance, so it was not opened in a browser.
