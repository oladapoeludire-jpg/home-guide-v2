# Step 7c: Humidity, hazards and vent fix (plus NBC wind)

Generated 2026-11-28. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7b pilot (commit a7aef20).

## What was applied

1. **heating-vents-clear:** `climate_requires` removed (was `heavy_snow`). It keeps its condition `fuel_burning_heat`, so every home with fuel-burning heat gets it; snow events stay covered by heating-vents-after-snow.
2. **FEMA strong-wind cut-off** accepted (Relatively Moderate or higher). Hurricane check: Miami **yes** (NRI hurricane rating Relatively Moderate) and Houston **yes** (Very High).
3. **garage-floor-care** stays `safety: false`.
4. **high_humidity** now uses dew point: at least 10 days a year (May to September) when the dew point reaches 18 °C (65 °F). NWS La Crosse (https://www.weather.gov/arx/heat_index) lists summer comfort levels: 55 °F or less "dry and comfortable", 55 to 65 °F "becoming sticky with muggy evenings", 65 °F or more "lots of moisture in the air, becoming oppressive". The 65 °F level is official; the 10-day count is my proposal. US dew points come from NCEI hourly data; Canadian ones are worked back from ECCC hourly humidex (ECCC reports humidex when it is 20 °C or warmer and humidex is 25 or more, which covers every hour with a dew point of 18 °C at 20 °C or warmer). Both countries count only hours at 20 °C or warmer, so the two match. humid-season-humidity-check had its `climate_requires` removed, so it shows everywhere.
5. **Hazard flags**, from official sources where I could reach them (rules in pilot.json):
   - US: FEMA National Risk Index census-tract risk ratings (December 2025) for hurricane, tornado, hail, wildfire and drought, with the same cut-off as wind (Relatively Moderate or higher = yes; Relatively Low, Very Low or Not Applicable = no; No Rating or Insufficient Data = unknown).
   - Canada hail: ECCC 1981–2010 climate normals "Days with hail" (the only period with this element), at least 1 day a year = yes; nearest normals station within the matching limits.
   - Canada hurricane, tornado, wildfire and drought: unknown. Missing: NOAA HURDAT2 tracks (6.8 MB) and the Northern Tornadoes Project and AAFC drought files would go past the 200 MB download limit (198.3 MB used); for wildfire there is still no confirmed CWFIS product for exposure near homes.
6. **Canadian wind (your NBC PDF):** Table C-2 is in Volume 1 (Division B, Appendix C, PDF pages 649–677), with 1-in-10 and 1-in-50 hourly wind pressures. I read 477 of its locations (pages whose layout the reader could not line up were skipped, not guessed). Proposed cut-off: **1-in-50 hourly wind pressure of 0.55 kPa or more.** That is where NBC Part 9 (houses) first tightens a rule: Article 9.6.1.3 sets the window glass tables by pressure (below 0.55, below 0.75, below 1.00 kPa). Part 9 then requires roof uplift connectors at 0.8 kPa or more (Article 9.23.3.4) and Part 4 design at 1.2 kPa. The pilot uses each city's own named Table C-2 location, because the table gives names, not coordinates. Results: Halifax 0.58 yes; Calgary 0.48, Vancouver (City Hall) 0.45, Winnipeg 0.45 and Toronto (City Hall) 0.44 no. At 0.8 kPa none of the five would apply.

## Flags

| Place | hard_freeze | heavy_snow | freeze_thaw | ice_dam_risk | heavy_rain | high_humidity | extreme_heat | high_wind | hurricane_prone | tornado_prone | hail_prone | wildfire_risk | drought |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | yes | yes | yes | yes | no | no | yes | no | unknown | unknown | yes | unknown | unknown |
| Halifax | yes | yes | yes | yes | yes | yes | yes | yes | unknown | unknown | no | unknown | unknown |
| Toronto | yes | yes | yes | yes | yes | yes | yes | no | unknown | unknown | no | unknown | unknown |
| Vancouver | yes | yes | yes | yes | yes | no | yes | no | unknown | unknown | no | unknown | unknown |
| Winnipeg | yes | yes | yes | yes | no | yes | yes | no | unknown | unknown | no | unknown | unknown |
| Phoenix | no | no | no | no | no | yes | yes | yes | no | no | yes | unknown | unknown |
| Miami | no | no | no | no | yes | yes | yes | no | yes | no | no | unknown | unknown |
| Denver | yes | yes | yes | yes | no | no | yes | yes | no | yes | yes | unknown | unknown |
| Minneapolis | yes | yes | yes | yes | yes | yes | yes | no | no | yes | yes | unknown | unknown |
| Houston | yes | no | no | no | yes | yes | yes | no | yes | yes | no | unknown | unknown |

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

- **Calgary**: hail_days: CALGARY INT'L A (3031093, 24.5 km, +81.1 m); dew18_days: CALGARY INT'L CS (3031094, 23.0 km, +78.9 m)
- **Halifax**: hail_days: HALIFAX CITADEL (8202220, 1.3 km, +52.1 m); dew18_days: SHEARWATER RCS (8205092, 4.5 km, +27.3 m)
- **Toronto**: hail_days: TORONTO (6158350, 2.5 km, +27.5 m); dew18_days: TORONTO IS A (AUT) (6158666, 2.2 km, -8.5 m)
- **Vancouver**: hail_days: N VANCOUVER WHARVES (1105669, 3.2 km, -17.0 m); dew18_days: VANCOUVER HARBOUR CS (1108446, 1.0 km, -21.5 m)
- **Winnipeg**: hail_days: WINNIPEG RICHARDSON INT'L A (5023222, 9.8 km, -0.3 m); dew18_days: WINNIPEG A CS (502S001, 9.6 km, -0.3 m)
- **Phoenix**: dew18_days: PHOENIX SKY HARBOR INTL AIRPORT (72278023183, 6.7 km, +7.2 m)
- **Miami**: dew18_days: MIAMI INTERNATIONAL AIRPORT (72202012839, 11.6 km, -0.1 m)
- **Denver**: dew18_days: DENVER INTERNATIONAL AIRPORT (72565003017, 31.1 km, +63.1 m)
- **Minneapolis**: dew18_days: MINNEAPOLIS-ST PAUL INTERNATIONAL AP (72658014922, 11.6 km, -1.2 m)
- **Houston**: dew18_days: G BUSH INTERCONTINENTAL AP/HOUSTON AP (72243012960, 25.3 km, +13.3 m)

## What changed from the Step 7 table

| Place | Flag | Step 7 | Step 7b | Why |
|---|---|---|---|---|
| Calgary | high_humidity | yes | no | dew point measure: 0.5 days at 18 °C or more |
| Calgary | high_wind | unknown | no | NBC 2020 Table C-2, Calgary: 1-in-50 hourly wind pressure 0.48 kPa |
| Calgary | hail_prone | unknown | yes | ECCC 1981–2010 normals, days with hail |
| Halifax | high_wind | unknown | yes | NBC 2020 Table C-2, Halifax: 1-in-50 hourly wind pressure 0.58 kPa |
| Halifax | hail_prone | unknown | no | ECCC 1981–2010 normals, days with hail |
| Toronto | high_wind | unknown | no | NBC 2020 Table C-2, Toronto (City Hall): 1-in-50 hourly wind pressure 0.44 kPa |
| Toronto | hail_prone | unknown | no | ECCC 1981–2010 normals, days with hail |
| Vancouver | high_humidity | yes | no | dew point measure: 0.6 days at 18 °C or more |
| Vancouver | high_wind | unknown | no | NBC 2020 Table C-2, Vancouver (City Hall): 1-in-50 hourly wind pressure 0.45 kPa |
| Vancouver | hail_prone | unknown | no | ECCC 1981–2010 normals, days with hail |
| Winnipeg | high_wind | unknown | no | NBC 2020 Table C-2, Winnipeg: 1-in-50 hourly wind pressure 0.45 kPa |
| Winnipeg | hail_prone | unknown | no | ECCC 1981–2010 normals, days with hail |
| Phoenix | hurricane_prone | unknown | no | FEMA NRI HRCN_RISKR 'Very Low' for tract 04013113100 (December 2025) |
| Phoenix | tornado_prone | unknown | no | FEMA NRI TRND_RISKR 'Very Low' for tract 04013113100 (December 2025) |
| Phoenix | hail_prone | unknown | yes | FEMA NRI HAIL_RISKR 'Relatively Moderate' for tract 04013113100 (December 2025) |
| Miami | hurricane_prone | unknown | yes | FEMA NRI HRCN_RISKR 'Relatively Moderate' for tract 12086003605 (December 2025) |
| Miami | tornado_prone | unknown | no | FEMA NRI TRND_RISKR 'Relatively Low' for tract 12086003605 (December 2025) |
| Miami | hail_prone | unknown | no | FEMA NRI HAIL_RISKR 'Very Low' for tract 12086003605 (December 2025) |
| Denver | high_humidity | yes | no | dew point measure: 0.3 days at 18 °C or more |
| Denver | hurricane_prone | unknown | no | FEMA NRI HRCN_RISKR 'Not Applicable' for tract 08031001704 (December 2025) |
| Denver | tornado_prone | unknown | yes | FEMA NRI TRND_RISKR 'Relatively High' for tract 08031001704 (December 2025) |
| Denver | hail_prone | unknown | yes | FEMA NRI HAIL_RISKR 'Very High' for tract 08031001704 (December 2025) |
| Minneapolis | hurricane_prone | unknown | no | FEMA NRI HRCN_RISKR 'Not Applicable' for tract 27053126202 (December 2025) |
| Minneapolis | tornado_prone | unknown | yes | FEMA NRI TRND_RISKR 'Relatively Moderate' for tract 27053126202 (December 2025) |
| Minneapolis | hail_prone | unknown | yes | FEMA NRI HAIL_RISKR 'Relatively Moderate' for tract 27053126202 (December 2025) |
| Houston | hurricane_prone | unknown | yes | FEMA NRI HRCN_RISKR 'Very High' for tract 48201980700 (December 2025) |
| Houston | tornado_prone | unknown | yes | FEMA NRI TRND_RISKR 'Relatively High' for tract 48201980700 (December 2025) |
| Houston | hail_prone | unknown | no | FEMA NRI HAIL_RISKR 'Relatively Low' for tract 48201980700 (December 2025) |

## Safety tasks each place still hides

Unknown counts as applying. Only tasks with `climate_requires` can be hidden.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| extreme-heat-prep | extreme_heat | shown | shown | shown | shown | shown | shown | shown | shown | shown | shown |
| flood-season-prep | flood_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| hurricane-season-prep | hurricane_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | hidden | shown | hidden | hidden | shown |
| tornado-shelter-plan | tornado_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | hidden | hidden | shown | shown | shown |
| wildfire-defensible-space | wildfire_risk | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |

- **Calgary**: none
- **Halifax**: none
- **Toronto**: none
- **Vancouver**: none
- **Winnipeg**: none
- **Phoenix**: hurricane-season-prep, tornado-shelter-plan
- **Miami**: tornado-shelter-plan
- **Denver**: hurricane-season-prep
- **Minneapolis**: hurricane-season-prep
- **Houston**: none

## Still open

- **Unknown flags left:** Calgary hurricane_prone; Calgary tornado_prone; Calgary wildfire_risk; Calgary drought; Halifax hurricane_prone; Halifax tornado_prone; Halifax wildfire_risk; Halifax drought; Toronto hurricane_prone; Toronto tornado_prone; Toronto wildfire_risk; Toronto drought; Vancouver hurricane_prone; Vancouver tornado_prone; Vancouver wildfire_risk; Vancouver drought; Winnipeg hurricane_prone; Winnipeg tornado_prone; Winnipeg wildfire_risk; Winnipeg drought; Phoenix wildfire_risk; Phoenix drought; Miami wildfire_risk; Miami drought; Denver wildfire_risk; Denver drought; Minneapolis wildfire_risk; Minneapolis drought; Houston wildfire_risk; Houston drought. Each counts as applying for safety tasks.
- **Canadian hazards** need more downloads (about 7 MB for hurricane tracks, plus tornado and drought files of unchecked size) beyond the 200 MB limit.
- **NBC table:** 477 of its locations read; the full build will need coordinates for each Table C-2 location (not in the table) to match postal codes.
