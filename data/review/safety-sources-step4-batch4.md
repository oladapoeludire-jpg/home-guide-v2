# Step 4: batch 4 sources (electrical, ladders, structures and garage doors)

Report only. Nothing in `data/tasks/` or `data/raw/` was changed by this report. Pages read 2026-11-28. Machine-readable version: `safety-sources-step4-batch4.json`.

## Batch 4 summary

| id | priority | status | sources (CA / US) | text change proposed? | my decision needed? |
|---|---|---|---|---|---|
| mobile-home-level-anchors | 5 | partial | 1 (0 / 1) | yes | yes |
| garage-door-safety-test | 5 | partial | 1 (0 / 1) | no | yes |
| electrical-panel-check | 4 | verified | 3 (1 / 2) | no | yes |
| gfci-test | 4 | verified | 3 (1 / 2) | no | no |
| old-wiring-inspection | 4 | partial | 3 (1 / 2) | yes | yes |
| gutter-clean | 4 | verified | 4 (2 / 2) | yes | yes |
| deck-structure-check | 4 | partial | 2 (1 / 1) | no | yes |
| balcony-check-report | 4 | verified | 3 (2 / 1) | no | no |
| chimney-exterior-check | 3 | partial | 1 (1 / 0) | yes | yes |
| porch-check | 3 | partial | 2 (1 / 1) | no | yes |
| garage-door-tuneup | 3 | partial | 2 (0 / 2) | no | yes |

Totals: 4 verified, 7 partial, 0 none.

## mobile-home-level-anchors

**Status: partial.** Priority 5.

**Safety claims**

- c1 (why): Loose tie-downs leave a manufactured home vulnerable in high winds.
- c2 (how[1], how_short[1]): Check tie-down straps and anchors for rust, slack or damage.
- c3 (how[2], how_short[1]): Have a licensed installer re-level or tension the straps; check again after windstorms.

**Sources**

- [NOAA National Weather Service (Weather-Ready Nation): WRN Ambassador Perspective: Why Anchoring Is So Important to Home Safety](https://www.weather.gov/wrn/ambassador-perspective), US. Supports: Proper anchoring keeps a manufactured home on its foundation in high winds. [why]; Older or deteriorated anchors fail. [how[1], how_short[1]]. After tornado and hurricane damage surveys, the author found anchoring was the main difference between manufactured homes that held and those that slid off their foundations; surface "pan" anchors and old, deteriorated soil anchors performed poorly. *A guest article by a manufactured-housing installation trainer, published on weather.gov.*

**Not verified**

- No Canadian source found, and no US agency page I could open gives homeowner inspection steps (a FEMA course page and FEMA P-85 guide were unavailable).
- "Licensed installer" has no source for the word.

**Proposed text changes**

- `how[2].text`
  - Now: Have a licensed installer re-level the home or tension the straps if anything is off. Check again after any severe windstorm.
  - Proposed: Have a qualified installer, licensed where your province or state requires it, re-level the home or tension the straps if anything is off. Check again after any severe windstorm.
  - Why: Applies your credentials rule; "licensed" has no source.

**Your decision**

- Accept partial (US, guest article) support, and approve the installer wording.

## garage-door-safety-test

**Status: partial.** Priority 5.

**Safety claims**

- c1 (why): A door that doesn't reverse can seriously injure a child, pet or anyone under it.
- c2 (how[0], how_short[0]): Close the door on a flat 2x4: it should reverse.
- c3 (how[1], how_short[1]): Break the sensor beam while closing: it should stop and reverse.
- c4 (how[2]): If either test fails, stop using the opener until it's adjusted or repaired.

**Sources**

- [U.S. Consumer Product Safety Commission (CPSC): Non-Reversing Automatic Garage Door Openers Are a Hazard](https://www.cpsc.gov/s3fs-public/garage.pdf), US. Supports: A door that doesn't reverse can trap and kill children. [why]; Close the door on a 2x4: it should reverse. [how[0], how_short[0]]; Openers have an electric eye or edge sensor. [how[1]]; If it fails, stop using the opener until it's fixed. [how[2]]. Openers that don't reverse have trapped and killed children. Test the reverse by placing a 2x4 in the door's path; if it doesn't reverse, disengage the opener until it is adjusted per the manual, repaired or replaced. Newer openers also have an electric eye or edge sensor. *CPSC Publication 523 (PDF); the title is its heading.*

**Not verified**

- No Canadian source found (Health Canada pages only cover individual recalls).
- CPSC describes the sensor but not a test that passes an object through the beam.

**Your decision**

- Accept US-only support.

## electrical-panel-check

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): Scorch marks, buzzing and warm breakers are early signs of a fault that can start a fire.
- c2 (how[2], how_short[1]): Note warm or buzzing outlets, flickering lights and breakers that trip repeatedly.
- c3 (how[3], how_short[1]): Call a licensed electrician; never open the panel yourself.

**Sources**

- [Electrical Safety Authority (Ontario): Homeowner Electrical Safety Handbook: Inside Your Home](https://esasafe.com/assets/files/esasafe/pdf/Homeowner/ESA_Homeowner-Handbook-INSIDE.pdf), CA. Supports: Warm outlets, flickering lights and repeated trips are warning signs. [why, how[2], how_short[1]]; Call a licensed electrician. [how[3], how_short[1]]. Flickering or surging lights can mean a loose connection and a shock or fire risk; overheated plugs or outlets, blown fuses and circuits that trip often point to overloading or faulty wiring. Contact a Licensed Electrical Contractor about any of these. *Provincial safety authority; PDF handbook.*
- [Electrical Safety Foundation International (ESFI): Home Wiring Safety Tips](https://www.esfi.org/home-wiring-safety-tips/), US. Supports: Warm outlets, flickering lights and repeated trips are warning signs. [how[2]]; Call a licensed electrician. [how[3]]. Warning signs include breakers that trip often, dim or flickering lights and sizzling or buzzing sounds; if you see any, call a licensed electrician to inspect the wiring. *Read in a browser.*
- [U.S. Consumer Product Safety Commission (CPSC): HOME ELECTRICAL Safety Checklist](https://www.cpsc.gov/s3fs-public/pdfs/513.pdf), US. Supports: Warm outlets, flickering lights and repeated trips are warning signs. [why, how[2]]; Call a licensed electrician. [how[3]]. Unusually warm outlets or switches may mean a loose connection that can start a fire; stop using them and have an electrician check. *CPSC Publication 513 (PDF, 2008); the title is its cover heading.*

**Not verified**

- "Never open the panel yourself" is not stated in the pages read.

**Your decision**

- Keep "Never open the panel yourself" without a direct source (it is cautious advice), or cut it.

Note: "Licensed electrician" is supported: Ontario requires a Licensed Electrical Contractor, and ESFI says licensed electrician.

## gfci-test

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): GFCIs prevent shocks near water and can fail without any sign.
- c2 (how[1], how_short[0], how_short[1]): Press TEST: power should cut off; press RESET to restore it.
- c3 (how[2], how_short[1]): If one won't trip or reset, stop using it and call an electrician.

**Sources**

- [Electrical Safety Authority (Ontario): Homeowner Electrical Safety Handbook: Inside Your Home](https://esasafe.com/assets/files/esasafe/pdf/Homeowner/ESA_Homeowner-Handbook-INSIDE.pdf), CA. Supports: A faulty GFCI raises the shock risk. [why]; Test GFCIs monthly with the test button. [how[1], how_short[0]]; If power stays on after TEST, the GFCI is defective. [how[2]]. A faulty GFCI increases the risk of shock. Test GFCI outlets monthly or as the manufacturer says; if power stays on after you press TEST, the GFCI is defective. *Provincial safety authority; PDF handbook.*
- [Electrical Safety Foundation International (ESFI): Ground Fault Circuit Interrupters (GFCI)](https://www.esfi.org/ground-fault-circuit-interrupters-gfci/), US. Supports: Test GFCIs monthly with the test button. [how[1], how_short[0], how_short[1]]. Test GFCIs every month (press TEST, then RESET); they should be installed by a licensed, qualified electrician. *Read in a browser.*
- [U.S. Consumer Product Safety Commission (CPSC): HOME ELECTRICAL Safety Checklist](https://www.cpsc.gov/s3fs-public/pdfs/513.pdf), US. Supports: GFCIs can prevent electrocution. [why]; Test GFCIs monthly with the test button. [how[1]]; Replace a GFCI that fails the test. [how[2]]. Test every GFCI once a month as the manufacturer says, and replace one that fails; GFCIs can prevent electrocutions. *CPSC Publication 513 (PDF, 2008); the title is its cover heading.*

## old-wiring-inspection

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): Homes from before 1980 may have knob-and-tube or aluminum wiring or an undersized panel, which can overheat.
- c2 (how[0], how_short[0]): Book a licensed electrician for a safety inspection.
- c3 (how[2]): Keep the report; insurers may ask about wiring type.

**Sources**

- [U.S. Consumer Product Safety Commission (CPSC): Repairing Aluminum Wiring](https://www.cpsc.gov/s3fs-public/516.pdf), US. Supports: Aluminum wiring from that era can overheat at connections. [why]; Have a qualified electrician check it. [how[0], how_short[0]]. Homes wired with aluminum before 1972 were far more likely to have connections reach fire-hazard conditions; aluminum was used in branch circuits from the mid-1960s to the mid-1970s, failing connections give little warning, and a qualified electrician should determine the cause of any problem. *CPSC Publication 516 (PDF, 2011).*
- [Electrical Safety Authority (Ontario): Flash 22-30-FL: Aluminum wiring in residential installations](https://esasafe.com/assets/files/esasafe/pdf/Electrical_Safety_Products/Flash_Notices/22-30-FL.pdf), CA. Supports: Aluminum wiring from that era can overheat at connections. [why]; Insurers may ask about the wiring. [how[2]]. Many insurers won't cover homes built from the mid-1960s to the late 1970s with aluminum wiring unless it is inspected and repaired; the wiring is safe with proper terminations and approved devices. *ESA technical notice (PDF, May 2022).*
- [Electrical Safety Foundation International (ESFI): Home Wiring Safety Tips](https://www.esfi.org/home-wiring-safety-tips/), US. Supports: Older homes should have their wiring inspected. [why, how[0], how_short[0]]. Lists a home 40 or more years old among reasons to have a licensed electrician inspect the wiring. *Read in a browser.*

**Not verified**

- Knob-and-tube wiring and undersized panels are not covered by the pages read (an ESA podcast for contractors mentions knob-and-tube but was not used).
- "Before 1980" is approximate: sources give mid-1960s to late 1970s for aluminum.

**Proposed text changes**

- `why`
  - Now: Homes from before 1980 may have knob-and-tube wiring, aluminum branch wiring or an undersized panel, which can overheat with today's electrical loads.
  - Proposed: Older homes may have outdated wiring. Aluminum branch wiring, used from the mid-1960s to the late 1970s, can overheat at its connections.
  - Why: Matches what CPSC and ESA state; knob-and-tube and undersized panels have no verified source here.

**Your decision**

- Approve the narrower "why", or keep knob-and-tube and panels in it without a source.

## gutter-clean

**Status: verified.** Priority 4.

**Safety claims**

- c1 (how[0], how_short[1]): Use a sturdy ladder on firm, level ground with someone steadying it; hire a pro for second-storey gutters if not comfortable.
- c2 ((missing)): Keep the ladder away from power lines, including the line to the house. Not in the text.

**Sources**

- [Public Safety Canada (Get Prepared): Eavestroughs and downspouts](https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/floods/flood-risk/prevent-flood-damage/eavestroughs-and-downspouts.html), CA. Supports: Don't work alone on a ladder; get help or hire a professional. [how[0], how_short[1]]. Check eavestroughs at least twice a year; for safety, don't work alone, ask a friend for help or hire a professional.
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports: Use a ladder on stable ground with a spotter. [how[0]]; Keep the ladder away from power lines. [how[0]]. For gutter cleaning, have someone spot you, set the ladder on stable ground, never stand on the top rung, and keep the ladder away from power lines. *PDF checklist.*
- [U.S. Consumer Product Safety Commission (CPSC): Ladders and Electricity Don't Mix](https://www.cpsc.gov/s3fs-public/Ladders%20and%20Electricity%20Don't%20Mix.pdf), US. Supports: Keep the ladder away from power lines. [how[0]]. People cleaning gutters use ladders near overhead wires; keep ladders well away from power lines, including the line from the street to the house, and use a non-conductive ladder near wires. *PDF safety alert.*
- [Canadian Centre for Occupational Health and Safety (CCOHS): Ladders - Portable](https://www.ccohs.ca/oshanswers/safety_haz/ladders/portable.html), CA. Supports: Use a ladder on stable ground with a spotter. [how[0]]. Set the ladder on firm, level footing at the right angle and check for overhead power lines first. Written for workers.

**Proposed text changes**

- `how[0].text`
  - Now: Use a sturdy ladder on firm, level ground, follow its label, and have someone steady it. Hire a pro for second-storey gutters if you're not comfortable.
  - Proposed: Use a sturdy ladder on firm, level ground, follow its label, and have someone steady it. Keep the ladder away from power lines, including the line to your house. Hire a pro for second-storey gutters if you're not comfortable.
  - Why: Both CPSC sources warn about power lines during gutter cleaning; the task leaves it out.

**Your decision**

- Approve the power-line line.

## deck-structure-check

**Status: partial.** Priority 4.

**Safety claims**

- c1 (why): Decks can fail at the ledger or where wood has rotted; loose railings can give way.
- c2 (how[1], how[2], how_short[0], how_short[1]): Probe for rot, check fasteners, push on railings and walk the stairs.
- c3 (how[3]): Have a contractor look at rot, rust or wobble before heavy use.

**Sources**

- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports: Deck failures injure people. [why]; Check for loose hardware and rot. [how[1], how[3], how_short[0]]; Have the deck professionally inspected. [how[3]]. Before using a deck, check for loose nails or screws, rotting boards and eroding foundations; collapses of decks, balconies and porches cause injuries. Have the deck professionally inspected if you can. *PDF checklist.*
- [City of Toronto: Property Standards](https://www.toronto.ca/city-government/public-notices-bylaws/bylaw-enforcement/property-standards-keep/), CA. Supports: Decks, guards and handrails must be safe and in good repair. [how[2], how_short[1]]. Under Toronto's bylaw, stairs, porches, decks and balconies, with their guards, handrails and supports, must be kept safe and in good repair.

**Not verified**

- No source covers the ledger board or flashing specifically.
- The Toronto bylaw is municipal and applies to Toronto properties.

**Your decision**

- Accept partial support (ledger detail unsourced).

## balcony-check-report

**Status: verified.** Priority 4.

**Safety claims**

- c1 (why): Loose balcony railings and spalling concrete are safety problems.
- c2 (how[0], how[1], how_short[0], how_short[1]): The railing should not move; look for cracks, rust stains or flaking concrete.
- c3 (how[3], how_short[1]): Report railing movement or spalling to the property manager in writing.

**Sources**

- [Canada Mortgage and Housing Corporation (CMHC): Condominium Buyer's Guide: Physical Evaluation Checklist (For Resale Units)](https://www.cmhc-schl.gc.ca/consumers/home-buying/buying-guides/condominium/physical-evaluation-checklist-for-resale-units), CA. Supports: Railings should be rigid and slabs not breaking up. [how[0], how[1], how_short[0]]. A condo buyer's checklist: balcony railings should be rigid and rust-free, and balcony slabs should not be breaking up. *Federal Crown corporation.*
- [City of Toronto: Property Standards](https://www.toronto.ca/city-government/public-notices-bylaws/bylaw-enforcement/property-standards-keep/), CA. Supports: Balconies and guards must be kept safe. [why]; Report problems to the property manager in writing. [how[3], how_short[1]]. Balconies and their guards must be kept safe and in good repair; tenants should raise concerns with the landlord or property manager in a written request, then call 311 if it isn't fixed.
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports: Balcony failures injure people. [why]. Counts balconies with decks and porches in collapse-related injuries. *PDF checklist.*

**Not verified**

- The Toronto bylaw covers rental housing in Toronto; condo owners elsewhere report through their corporation.

## chimney-exterior-check

**Status: partial.** Priority 3.

**Safety claims**

- c1 (why): A spark arrestor screen stops embers from landing on the roof.
- c2 (how[0], how_short[0]): Check the cap and spark arrestor from the ground with binoculars.
- c3 (how[3]): Have a chimney professional or roofer repair damage.

**Sources**

- [FireSmart Canada (Canadian Interagency Forest Fire Centre): FireSmart Begins at Home Guide](https://firesmartcanada.ca/wp-content/uploads/2023/04/Begins-at-Home-Guide-WEB.pdf), CA. Supports: A spark arrestor reduces escaping sparks and embers. [why, how[0]]. A spark arrestor on the chimney reduces the chance of sparks and embers escaping and starting fires. *National wildfire program run by the Canadian Interagency Forest Fire Centre; PDF guide.*

**Not verified**

- No US source was opened (a FEMA wildfire checklist blocks scripted access).
- The binoculars method has no source; you dropped binoculars from roof-ground-inspection for the same reason.

**Proposed text changes**

- `how[0].text`
  - Now: From the ground with binoculars, check the cap and spark arrestor screen are in place and undamaged.
  - Proposed: From the ground, check the cap and spark arrestor screen are in place and undamaged.
  - Why: Matches your roof-ground-inspection decision.
- `how_short[0]`
  - Now: Check the chimney cap and spark screen with binoculars.
  - Proposed: Check the chimney cap and spark screen from the ground.
  - Why: Same reason.

**Your decision**

- Approve dropping binoculars here too.

## porch-check

**Status: partial.** Priority 3.

**Safety claims**

- c1 (why): Porches rot from the bottom up; loose steps and railings are a fall risk.
- c2 (how[0], how[1], how_short[0], how_short[1]): Probe for rot and fix loose steps and railings.

**Sources**

- [City of Toronto: Property Standards](https://www.toronto.ca/city-government/public-notices-bylaws/bylaw-enforcement/property-standards-keep/), CA. Supports: Porches, steps, guards and handrails must be safe and in good repair. [how[1], how_short[1]]. Stairs, verandas, porches and similar structures, with their treads, guards and handrails, must be kept safe and in good repair.
- [U.S. Consumer Product Safety Commission (CPSC): HOME SAFE - OUTDOOR REPAIRS](https://www.cpsc.gov/s3fs-public/Home_Safe_Outdoor-Repairs_checklist_COVID19_FINAL_0.pdf), US. Supports: Porch failures injure people. [why]; Check for loose hardware and rot. [how[0], how_short[0]]. Counts porches with decks and balconies in collapse-related injuries; check for loose hardware and rotting boards. *PDF checklist.*

**Not verified**

- CPSC's rot and hardware check is written for decks; it is applied to porches here.

**Your decision**

- Accept partial support.

## garage-door-tuneup

**Status: partial.** Priority 3.

**Safety claims**

- c1 (why): Springs and cables are under high tension and can cause serious injury if they fail.
- c2 (how[2], how_short[1]): Never adjust or remove springs or cables yourself; call a technician.

**Sources**

- [U.S. Consumer Product Safety Commission (CPSC): Vote Sheet for Final Rule Garage Door Operators](https://www.cpsc.gov/s3fs-public/FinalRuleAmendSafetyStandardAutomaticResidentialGarageDoorOperators.pdf), US. Supports: Springs and cables are under high tension; weak springs can let the door fall. [why]; Have a qualified service person repair springs and cables. [how[2], how_short[1]]. Required opener warnings: have a qualified service person repair cables, spring assemblies and other hardware; weak or broken springs may let the door fall rapidly, causing injury or death. *Long rulemaking PDF; the relevant lines are the required consumer warning text.*
- [U.S. Consumer Product Safety Commission (CPSC): Non-Reversing Automatic Garage Door Openers Are a Hazard](https://www.cpsc.gov/s3fs-public/garage.pdf), US. Supports: Have a qualified service person repair springs and cables. [how[2]]. Check the springs by moving the door by hand; doors that are unbalanced, bind or stick should be serviced by a professional. *CPSC Publication 523 (PDF); the title is its heading.*

**Not verified**

- No Canadian source found.

**Your decision**

- Accept US-only support.

## Leads not cited

- https://emilms.fema.gov/IS0319a/groups/90.html: Search lead on manufactured home straps; now redirects to a "file not found" page.
- https://www.fema.gov/pdf/hazard/wildfire/wdfrdam.pdf: FEMA wildfire checklist (spark arrestors); blocks scripted access, PDF not readable in the browser.
- https://www2.gov.bc.ca/assets/gov/housing-and-tenancy/strata-housing/strata-guides/guide20.pdf: Marked "Archived" by the province; not cited.
