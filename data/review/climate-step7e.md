# Step 7e: Province tornado rule, wildfire fix, US fallbacks

Generated 2026-11-28. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7d pilot (commit 994d07e). Downloads so far: 206.3 MB of the 300 MB limit.

## What was applied

1. **Tornado (Canada), by province or territory.** Northern Tornadoes Project data removed from the build (non-commercial licence). Source: Get Prepared (Public Safety Canada), "Tornadoes – Get prepared" (https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared/hazards-emergencies/tornados/how-prepare.html), which says tornadoes have been recorded in every province and territory but are most common in southern Alberta, Saskatchewan, Manitoba, Ontario, Quebec and western New Brunswick. The Public Safety Canada tornado page from search results now returns "page not found", and no ECCC page on where tornadoes occur came up in search, so Get Prepared is the one source.
   - **Flag applies (whole province):** Alberta, Saskatchewan, Manitoba, Ontario, Quebec, New Brunswick. The page names "southern" and "western" parts but draws no line, so the unclear northern and eastern parts default to applying.
   - **Flag does not apply:** British Columbia, Nova Scotia, Prince Edward Island, Newfoundland and Labrador, Yukon, Northwest Territories, Nunavut. The page is clear that tornadoes are recorded there but not common.
   - **Change in the 5 places:** Calgary yes (AB), Toronto yes (ON), Winnipeg yes (MB): no change. **Halifax and Vancouver change from yes to no.**
2. **Wildfire (Canada).** A lower size limit does not help: NRCan's fire database has no wildfire of any size within 50 km of Calgary or Toronto in 1991–2020, so the gap is in agency reporting near those cities, not fire size. New rule: yes if a wildfire of 200 ha or more was recorded within 50 km; no if only smaller fires were recorded; **unknown (so the task shows) if no fire of any size was recorded**. Calgary and Toronto become unknown, so wildfire-defensible-space shows there. No change in the other 8 places from this rule.
3. **Hurricane cut-off** accepted (Toronto stays yes).
4. **US fallbacks for FEMA "No Rating":**
   - **Drought:** U.S. Drought Monitor county statistics (weekly, 2000–2025). A week counts if D1 or worse covers at least half the county; the flag applies at 10% of weeks or more (the Canadian rule). Result: Phoenix 61%, Denver 30%, Minneapolis 23%, Houston 19%, Miami 14%, so all 5 are yes.
   - **Wildfire:** Forest Service Wildfire Risk to Communities, Risk to Homes, read from the federal GeoPlatform image service listed on data.gov. The Forest Service's own server returned "forbidden". The image service holds reclassed values and publishes no class table. At all 5 downtown ZIP points it returns class 0, so I could not tell "no risk" from "not mapped". I kept those as **unknown** (task shows), matching your rule that unclear means the flag applies. A class of 1 or more would count as yes. The full build needs the class table, or the Forest Service rasters themselves (large state files), to settle downtown points.
5. **AAFC drought mapping** accepted and recorded (pilot.json source note and `scripts/climate/hazards_ca.py`). How it was worked out: the Canadian Drought Monitor image service returns class numbers but no value table. Its legend lists, in order, D0 Abnormally dry, D1 Moderate, D2 Severe, D3 Extreme, D4 Exceptional and "Drought not analyzed". Sampled values ran from -1 to 5. Reading them as -1 = none, 0 to 4 = D0 to D4 and 5 = not analysed matches the legend order. It also matches known events: Calgary went 0, 1, 2, 3 from April to July 2021, peaking at D3 in July in the 2021 Prairie drought. Months marked 5, or with no value, are left out of the share.

## Flags

| Place | hard_freeze | heavy_snow | freeze_thaw | ice_dam_risk | heavy_rain | high_humidity | extreme_heat | high_wind | hurricane_prone | tornado_prone | hail_prone | wildfire_risk | drought |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | yes | yes | yes | yes | no | no | yes | no | no | yes | yes | unknown | yes |
| Halifax | yes | yes | yes | yes | yes | yes | yes | yes | yes | no | no | yes | no |
| Toronto | yes | yes | yes | yes | yes | yes | yes | no | yes | yes | no | unknown | yes |
| Vancouver | yes | yes | yes | yes | yes | no | yes | no | no | no | no | yes | yes |
| Winnipeg | yes | yes | yes | yes | no | yes | yes | no | no | yes | no | yes | yes |
| Phoenix | no | no | no | no | no | yes | yes | yes | no | no | yes | unknown | yes |
| Miami | no | no | no | no | yes | yes | yes | no | yes | yes | no | unknown | yes |
| Denver | yes | yes | yes | yes | no | no | yes | yes | no | yes | yes | unknown | yes |
| Minneapolis | yes | yes | yes | yes | yes | yes | yes | no | no | yes | yes | unknown | yes |
| Houston | yes | no | no | no | yes | yes | yes | no | yes | yes | no | unknown | yes |

All places: radon_zone yes, termite_zone no, flood_prone decided at intake.

## Dates

"*" = fallback (reason in pilot.json).

| Place | last frost | first frost | heating start | heating end | cooling start | cooling end | snowmelt | leaf drop | humid start | hail start | hurricane start | wildfire start |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | May 19 | Sep 19 | Sep 22 | May 17 | Jun 16 | Sep 5 | Apr 17 | Oct 10 | Jun 16* | May 1* | Jun 1 | May 1* |
| Halifax | Apr 26 | Nov 2 | Oct 16 | May 18 | Jun 24 | Sep 16 | Apr 7 | Nov 23 | Jun 1 | May 1* | Jun 1 | May 1* |
| Toronto | Apr 13 | Nov 6 | Oct 21 | Apr 25 | May 22 | Sep 23 | Mar 27 | Nov 27 | Jun 1 | May 1* | Jun 1 | May 1* |
| Vancouver | Feb 27 | Nov 25 | Oct 25 | Apr 10 | Jun 13 | Sep 10 | Feb 2 | Dec 1* | Jun 13* | May 1* | Jun 1 | May 1* |
| Winnipeg | May 24 | Sep 23 | Sep 27 | May 11 | May 27 | Sep 13 | Apr 24 | Oct 14 | Jun 1 | May 1* | Jun 1 | May 1* |
| Phoenix | Mar 1* | Dec 1* | Nov 1* | Mar 1* | Apr 10 | Oct 27 | Mar 1* | Dec 1* | Jul 1 | May 1* | Jun 1 | May 1* |
| Miami | Mar 1* | Dec 1* | Nov 1* | Mar 1* | May 29 | Oct 10 | Mar 1* | Dec 1* | May 1 | May 1* | Jun 1 | May 1* |
| Denver | Apr 30 | Oct 12 | Oct 22 | Apr 14 | Apr 28 | Oct 14 | Mar 26 | Nov 2 | Apr 28* | May 1* | Jun 1 | May 1* |
| Minneapolis | Apr 23 | Oct 16 | Oct 11 | Apr 25 | May 13 | Sep 22 | Apr 17 | Nov 6 | May 1 | May 1* | Jun 1 | May 1* |
| Houston | Feb 2 | Dec 25 | Nov 1* | Mar 1* | May 8 | Oct 6 | Feb 2* | Dec 1* | May 1 | May 1* | Jun 1 | May 1* |

**Leaf drop capped:** Vancouver: fallback (rule gave Dec 16, after the 15 December cap); Houston: fallback (rule gave Jan 15 the next year, after the 15 December cap).

## Values behind the flags

| Place | ≤ −2 °C (% yrs) | 10 cm snow days | freeze-thaw days | 25 mm days | dew point 18 °C days | 30 °C (% yrs) | wind (NRI rating / NBC 1-in-50) |
|---|---|---|---|---|---|---|---|
| Calgary | 100.0 | 2.32 | 131.3 | 2.2 | 0.5 | 96.6 | NBC q50 0.48 kPa |
| Halifax | 100.0 | 5.17 | 90.5 | 15.1 | 26.1 | 73.3 | NBC q50 0.58 kPa |
| Toronto | 100.0 | 2.64 | 58.0 | 5.1 | 54.8 | 100.0 | NBC q50 0.44 kPa |
| Vancouver | 82.1 | 1.45 | 14.5 | 12.8 | 0.6 | 46.4 | NBC q50 0.45 kPa |
| Winnipeg | 100.0 | 2.11 | 78.8 | 3 | 25.6 | 100.0 | NBC q50 0.45 kPa |
| Phoenix | 0.8 | 0.0 | 0.6 | 0.9 | 35.1 | 100.0 | Relatively Moderate |
| Miami | 0.0 | 0.0 | 0.0 | 17.2 | 150.5 | 100.0 | Very Low |
| Denver | 100.0 | 2.6 | 136.5 | 1.8 | 0.3 | 100.0 | Relatively Moderate |
| Minneapolis | 100.0 | 1.8 | 74.9 | 8.1 | 54.5 | 100.0 | Relatively Low |
| Houston | 54.6 | 0.0 | 4.8 | 19.6 | 144.1 | 100.0 | Relatively Low |

Stations for each value are in pilot.json. Stations that changed since Step 7:


## What changed from the Step 7d table

| Place | Flag | Step 7d | Step 7e | Why |
|---|---|---|---|---|
| Calgary | wildfire_risk | no | unknown | no wildfire of any size recorded within 50 km in 1991–2020: treated as a gap in agency reporting, not as no risk (Step 7e) |
| Halifax | tornado_prone | yes | no | province NS: tornadoes recorded but not named as most common by Get Prepared |
| Toronto | wildfire_risk | no | unknown | no wildfire of any size recorded within 50 km in 1991–2020: treated as a gap in agency reporting, not as no risk (Step 7e) |
| Vancouver | tornado_prone | yes | no | province BC: tornadoes recorded but not named as most common by Get Prepared |
| Phoenix | drought | unknown | yes | FEMA NRI DRGT_RISKR 'No Rating' for tract 04013113100 (December 2025); fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in 61.1% of 1357 weeks, 2000–2025 |
| Miami | drought | unknown | yes | FEMA NRI DRGT_RISKR 'No Rating' for tract 12086003605 (December 2025); fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in 13.8% of 1357 weeks, 2000–2025 |
| Denver | drought | unknown | yes | FEMA NRI DRGT_RISKR 'No Rating' for tract 08031001704 (December 2025); fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in 30.1% of 1357 weeks, 2000–2025 |
| Minneapolis | drought | unknown | yes | FEMA NRI DRGT_RISKR 'No Rating' for tract 27053126202 (December 2025); fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in 22.5% of 1357 weeks, 2000–2025 |
| Houston | drought | unknown | yes | FEMA NRI DRGT_RISKR 'No Rating' for tract 48201980700 (December 2025); fallback (Step 7e): U.S. Drought Monitor, D1 or worse over at least half the county in 19.3% of 1357 weeks, 2000–2025 |

## Safety tasks each place still hides

Unknown counts as applying. Only tasks with `climate_requires` can be hidden.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| extreme-heat-prep | extreme_heat | shown | shown | shown | shown | shown | shown | shown | shown | shown | shown |
| flood-season-prep | flood_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| hurricane-season-prep | hurricane_prone | hidden | shown | shown | hidden | hidden | hidden | shown | hidden | hidden | shown |
| tornado-shelter-plan | tornado_prone | shown | hidden | shown | hidden | shown | hidden | shown | shown | shown | shown |
| wildfire-defensible-space | wildfire_risk | shown (unknown) | shown | shown (unknown) | shown | shown | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |

- **Calgary**: hurricane-season-prep
- **Halifax**: tornado-shelter-plan
- **Toronto**: none
- **Vancouver**: hurricane-season-prep, tornado-shelter-plan
- **Winnipeg**: hurricane-season-prep
- **Phoenix**: hurricane-season-prep, tornado-shelter-plan
- **Miami**: none
- **Denver**: hurricane-season-prep
- **Minneapolis**: hurricane-season-prep
- **Houston**: none

## Still open

- **Unknown flags left:** Calgary wildfire_risk; Toronto wildfire_risk; Phoenix wildfire_risk; Miami wildfire_risk; Denver wildfire_risk; Minneapolis wildfire_risk; Houston wildfire_risk. Each counts as applying for safety tasks.
- **US wildfire downtown:** needs the Wildfire Risk to Communities class table or rasters to resolve class 0.
- **Canadian wildfire near Calgary and Toronto:** no agency fire records within 50 km; another source (provincial grass-fire records or NRCan land cover) would be needed to say yes or no.
