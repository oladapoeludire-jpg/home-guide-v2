# Step 7b: Apply cut-offs and fill gaps

Generated 2026-11-28. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7 pilot (commit b7bcc4b).

## What was applied

1. **Downloads:** cap raised to 200 MB. Total downloaded for the climate work so far: 197.9 MB (raw files outside the repo). Added: US humidex, more Canadian snowfall candidates (up to 30 stations) and more GHCN-Daily candidates (up to 15).
2. **FEMA National Risk Index:** read from FEMA's own ArcGIS Online organisation (the one behind fema.maps.arcgis.com, linked from FEMA's Geospatial Resource Center page https://gis-fema.hub.arcgis.com/pages/indices-and-tools). Layer `National_Risk_Index_Census_Tracts`, version "December 2025". US high_wind now uses its strong-wind risk rating for the census tract at the ZIP point. The cut-off "Relatively Moderate or higher" is my choice and needs your review.
3. **3b cut-offs applied:** heavy_snow = a 10 cm (4 in) snowfall at least every two years on average (≥ 0.5 days a year); freeze_thaw ≥ 10 days a year; extreme_heat = a 30 °C (86 °F) day in at least 1 year in 10; high_humidity ≥ 5 humidex-30 days a year. The carbon monoxide line moved from garage-floor-care to garage-door-tuneup (twice a year, every home with an attached garage), with its 5 sources.
4. **Leaf drop:** capped at 15 December. Where first frost + 21 days lands later, the fallback 1 December is used (listed below).
5. Rebuilt the pilot table and the hidden-tasks list (below).

### Task changes

- **garage-door-tuneup:** new how step "Never run a car or fuel-powered equipment inside the garage, even with the door open." and short line "Never run engines in the garage, even with the door open." Sources moved: Health Canada, Government of Ontario, CDC, CPSC, EPA (now pointing at how[4] and how_short[2]).
- **garage-floor-care:** that line removed; short line now "Fill cracks and check the floor drain." It has no safety content left, so I set `safety` to false and it now has no verified sources (the 5 were all about carbon monoxide). Say if you'd rather keep it marked safety.

## Flags

| Place | hard_freeze | heavy_snow | freeze_thaw | ice_dam_risk | heavy_rain | high_humidity | extreme_heat | high_wind |
|---|---|---|---|---|---|---|---|---|
| Calgary | yes | yes | yes | yes | no | yes | yes | unknown |
| Halifax | yes | yes | yes | yes | yes | yes | yes | unknown |
| Toronto | yes | yes | yes | yes | yes | yes | yes | unknown |
| Vancouver | yes | yes | yes | yes | yes | yes | yes | unknown |
| Winnipeg | yes | yes | yes | yes | no | yes | yes | unknown |
| Phoenix | no | no | no | no | no | yes | yes | yes |
| Miami | no | no | no | no | yes | yes | yes | no |
| Denver | yes | yes | yes | yes | no | yes | yes | yes |
| Minneapolis | yes | yes | yes | yes | yes | yes | yes | no |
| Houston | yes | no | no | no | yes | yes | yes | no |

All places: radon_zone yes, termite_zone no, flood_prone decided at intake; hail, hurricane, tornado, drought and wildfire unknown (no cut-offs decided). FEMA NRI ratings for those hazards are recorded in pilot.json for the US places, for later.

## Dates

"*" = fallback (reason in pilot.json).

| Place | last frost | first frost | heating start | heating end | cooling start | cooling end | snowmelt | leaf drop | humid start | hail start | hurricane start | wildfire start |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | May 19 | Sep 19 | Sep 22 | May 17 | Jun 16 | Sep 5 | Apr 17 | Oct 10 | Jul 1 | May 1* | Jun 1 | May 1* |
| Halifax | Apr 26 | Nov 2 | Oct 16 | May 18 | Jun 24 | Sep 16 | Apr 7 | Nov 23 | Jun 1 | May 1* | Jun 1 | May 1* |
| Toronto | Apr 13 | Nov 6 | Oct 21 | Apr 25 | May 22 | Sep 23 | Mar 27 | Nov 27 | May 1 | May 1* | Jun 1 | May 1* |
| Vancouver | Feb 27 | Nov 25 | Oct 25 | Apr 10 | Jun 13 | Sep 10 | Feb 2 | Dec 1* | Jul 1 | May 1* | Jun 1 | May 1* |
| Winnipeg | May 24 | Sep 23 | Sep 27 | May 11 | May 27 | Sep 13 | Apr 24 | Oct 14 | May 1 | May 1* | Jun 1 | May 1* |
| Phoenix | Mar 1* | Dec 1* | Nov 1* | Mar 1* | Apr 10 | Oct 27 | Mar 1* | Dec 1* | May 1 | May 1* | Jun 1 | May 1* |
| Miami | Mar 1* | Dec 1* | Nov 1* | Mar 1* | May 29 | Oct 10 | Mar 1* | Dec 1* | May 1 | May 1* | Jun 1 | May 1* |
| Denver | Apr 30 | Oct 12 | Oct 22 | Apr 14 | Apr 28 | Oct 14 | Mar 26 | Nov 2 | May 1 | May 1* | Jun 1 | May 1* |
| Minneapolis | Apr 23 | Oct 16 | Oct 11 | Apr 25 | May 13 | Sep 22 | Apr 17 | Nov 6 | May 1 | May 1* | Jun 1 | May 1* |
| Houston | Feb 2 | Dec 25 | Nov 1* | Mar 1* | May 8 | Oct 6 | Feb 2* | Dec 1* | May 1 | May 1* | Jun 1 | May 1* |

**Leaf drop capped:** Vancouver: fallback (rule gave Dec 16, after the 15 December cap); Houston: fallback (rule gave Jan 15 the next year, after the 15 December cap).

## Values behind the flags

| Place | ≤ −2 °C (% yrs) | 10 cm snow days | freeze-thaw days | 25 mm days | humidex-30 days | 30 °C (% yrs) | NRI strong wind |
|---|---|---|---|---|---|---|---|
| Calgary | 100.0 | 2.32 | 131.3 | 2.2 | 8.2 | 96.6 | n/a (Canada) |
| Halifax | 100.0 | 5.17 | 90.5 | 15.1 | 21.3 | 73.3 | n/a (Canada) |
| Toronto | 100.0 | 2.64 | 58.0 | 5.1 | 49.6 | 100.0 | n/a (Canada) |
| Vancouver | 82.1 | 1.45 | 14.5 | 12.8 | 5.4 | 46.4 | n/a (Canada) |
| Winnipeg | 100.0 | 2.11 | 78.8 | 3 | 40.1 | 100.0 | n/a (Canada) |
| Phoenix | 0.8 | 0.0 | 0.6 | 0.9 | 144.7 | 100.0 | Relatively Moderate |
| Miami | 0.0 | 0.0 | 0.0 | 17.2 | 152.6 | 100.0 | Very Low |
| Denver | 100.0 | 2.6 | 136.5 | 1.8 | 60.3 | 100.0 | Relatively Moderate |
| Minneapolis | 100.0 | 1.8 | 74.9 | 8.1 | 71.6 | 100.0 | Relatively Low |
| Houston | 54.6 | 0.0 | 4.8 | 19.6 | 148.3 | 100.0 | Relatively Low |

Stations for each value are in pilot.json. Stations that changed since Step 7:

- **Halifax**: snowfall_cm: ST MARGARET'S BAY (8204800, 26.7 km, -0.6 m); snowmelt: HALIFAX STANFIELD INT'L A (8202250, 27.0 km, +127.4 m); snow10_days: ST MARGARET'S BAY (8204800, 26.7 km, -0.6 m)
- **Toronto**: snowfall_cm: TORONTO NORTH YORK (615S001, 16.2 km, +102.0 m); snowmelt: TORONTO NORTH YORK (615S001, 16.2 km, +102.0 m); snow10_days: TORONTO NORTH YORK (615S001, 16.2 km, +102.0 m)
- **Winnipeg**: snowfall_cm: STONY MOUNTAIN (5022791, 14.3 km, -2.8 m); snowmelt: OAKBANK (5022051, 30.4 km, +6.6 m); snow10_days: STONY MOUNTAIN (5022791, 14.3 km, -2.8 m)
- **Phoenix**: snowmelt: TEMPE ASU (USC00028499, 14.0 km, +23.7 m); humidex30_days: PHOENIX SKY HARBOR INTL AIRPORT (72278023183, 6.7 km, +7.2 m)
- **Miami**: humidex30_days: MIAMI INTERNATIONAL AIRPORT (72202012839, 11.6 km, -0.1 m)
- **Denver**: humidex30_days: DENVER INTERNATIONAL AIRPORT (72565003017, 31.1 km, +63.1 m)
- **Minneapolis**: snowmelt: NEW HOPE (USC00215838, 9.0 km, +21.7 m); humidex30_days: MINNEAPOLIS-ST PAUL INTERNATIONAL AP (72658014922, 11.6 km, -1.2 m)
- **Houston**: heat30_days: HOUSTON HOBBY AP 72244 (USW00012918, 15.5 km, -0.8 m); heat30_share: HOUSTON HOBBY AP 72244 (USW00012918, 15.5 km, -0.8 m); humidex30_days: G BUSH INTERCONTINENTAL AP/HOUSTON AP (72243012960, 25.3 km, +13.3 m)

## What changed from the Step 7 table

| Place | Flag | Step 7 | Step 7b | Why |
|---|---|---|---|---|
| Calgary | high_humidity | no | yes | new cut-off (3b) |
| Calgary | extreme_heat | no | yes | new cut-off (3b) |
| Halifax | heavy_snow | unknown | yes | value now found (more downloads, more stations tried) |
| Halifax | ice_dam_risk | unknown | yes | value now found (more downloads, more stations tried) |
| Halifax | extreme_heat | no | yes | new cut-off (3b) |
| Toronto | heavy_snow | unknown | yes | value now found (more downloads, more stations tried) |
| Toronto | freeze_thaw | no | yes | new cut-off (3b) |
| Toronto | ice_dam_risk | no | yes | follows heavy_snow and freeze_thaw |
| Vancouver | heavy_snow | no | yes | new cut-off (3b) |
| Vancouver | freeze_thaw | no | yes | new cut-off (3b) |
| Vancouver | ice_dam_risk | no | yes | follows heavy_snow and freeze_thaw |
| Vancouver | high_humidity | no | yes | new cut-off (3b) |
| Vancouver | extreme_heat | no | yes | new cut-off (3b) |
| Winnipeg | heavy_snow | unknown | yes | value now found (more downloads, more stations tried) |
| Winnipeg | ice_dam_risk | unknown | yes | value now found (more downloads, more stations tried) |
| Phoenix | high_humidity | unknown | yes | value now found (more downloads, more stations tried) |
| Phoenix | high_wind | unknown | yes | FEMA NRI strong wind rating 'Relatively Moderate' for tract 04013113100 (December 2025) |
| Miami | high_humidity | unknown | yes | value now found (more downloads, more stations tried) |
| Miami | high_wind | unknown | no | FEMA NRI strong wind rating 'Very Low' for tract 12086003605 (December 2025) |
| Denver | high_humidity | unknown | yes | value now found (more downloads, more stations tried) |
| Denver | high_wind | unknown | yes | FEMA NRI strong wind rating 'Relatively Moderate' for tract 08031001704 (December 2025) |
| Minneapolis | high_humidity | unknown | yes | value now found (more downloads, more stations tried) |
| Minneapolis | high_wind | unknown | no | FEMA NRI strong wind rating 'Relatively Low' for tract 27053126202 (December 2025) |
| Houston | high_humidity | unknown | yes | value now found (more downloads, more stations tried) |
| Houston | extreme_heat | unknown | yes | value now found (more downloads, more stations tried) |
| Houston | high_wind | unknown | no | FEMA NRI strong wind rating 'Relatively Low' for tract 48201980700 (December 2025) |

## Safety tasks each place still hides

Unknown counts as applying. Only tasks with `climate_requires` can be hidden.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| extreme-heat-prep | extreme_heat | shown | shown | shown | shown | shown | shown | shown | shown | shown | shown |
| flood-season-prep | flood_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| heating-vents-clear | heavy_snow | shown | shown | shown | shown | shown | hidden | hidden | shown | shown | hidden |
| humid-season-humidity-check | high_humidity|heavy_rain | shown | shown | shown | shown | shown | shown | shown | shown | shown | shown |
| hurricane-season-prep | hurricane_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| tornado-shelter-plan | tornado_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| wildfire-defensible-space | wildfire_risk | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |

- **Calgary**: none
- **Halifax**: none
- **Toronto**: none
- **Vancouver**: none
- **Winnipeg**: none
- **Phoenix**: heating-vents-clear
- **Miami**: heating-vents-clear
- **Denver**: none
- **Minneapolis**: none
- **Houston**: heating-vents-clear

garage-floor-care is no longer a safety task, so it is not in this list.

## Still open

- **Unknown flags left:** Calgary high_wind; Halifax high_wind; Toronto high_wind; Vancouver high_wind; Winnipeg high_wind.
- **NBC wind loads (Canada):** still blocked (publications.gc.ca archive notice). high_wind is unknown in the 5 Canadian places; it only boosts tasks.
- **high_wind cut-off (US):** "Relatively Moderate or higher" on FEMA NRI strong wind is my proposal.
