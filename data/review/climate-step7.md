# Step 7: Climate decisions and pilot table

Generated 2026-11-28. Pilot for the 10 test places only. Output: `data/climate/pilot.json` (every date, every flag, the station and source behind each value). Scripts: `scripts/climate/`. Raw downloads are kept outside the repo.

## Decisions applied

1. **Canada from ECCC daily data, 1991–2020.** Frost dates, hard-freeze share, freeze-thaw days, 30 °C days, 25 mm days, snowfall and snow depth are calculated from ECCC daily observations; humidex days from ECCC hourly observations. US values come from NCEI 1991–2020 normals, with GHCN-Daily for 30 °C days and snow depth and NCEI hourly data for humidex. Method below.
2. **hard_freeze:** −2 °C (28 °F) or colder in at least half of years.
3a. **After-event safety tasks:** `climate_requires` removed from these six tasks (they fire on a weather alert, so they stay in every guide):

   - heating-vents-after-snow: was `heavy_snow`, now none
   - pipe-freeze-warning: was `hard_freeze`, now none
   - after-heavy-snow-roof: was `heavy_snow`, now none
   - wind-warning-actions: was `high_wind|hurricane_prone|tornado_prone`, now none
   - after-flood: was `flood_prone|heavy_rain`, now none
   - wildfire-smoke-actions: was `wildfire_risk`, now none

   No extreme-heat after-event task exists; extreme-heat-prep is a seasonal task (timed before the cooling season), so it is in 3b instead. well-test-after-flood and outage-generator-safety are after-event safety tasks that already had no `climate_requires`.
3b. Proposals only: see below.
4. **high_wind:** switched to official maps, but neither could be read from this computer (see Blocked). high_wind is "unknown" in all 10 places; it now only boosts tasks, so nothing is hidden.
5. **Fallback dates** applied: last frost 1 March, first frost 1 December, heating 1 November to 1 March, cooling 1 April to 1 November, leaf drop 1 December, hail and wildfire seasons 1 May.
6. **Cooling season:** a hot place is one where every month's normal maximum is 15 °C (59 °F) or more. There the season starts when the normal maximum reaches 29 °C (84 °F) and ends when it falls back below it; elsewhere the threshold stays 20 °C (68 °F). Before and after below.
7. **Station matching:** nearest station within 50 km and 150 m of elevation, widening to 100 km and 300 m. Each value is matched on its own, so a missing value comes from the nearest station that has it; the station is recorded per value.
8. **Flooding:** flood question added to the Stage 1 intake spec (`docs/intake-stage1.md`, screen 7b). `flood_prone` shows as "unknown" here because the buyer's answer decides it.
9. **radon_zone:** applies everywhere. 10. **termite_zone:** off everywhere. 11. **Unknown:** counts as applying for any flag a safety task depends on (used in the hidden-tasks table).

## Pilot table: flags

| Place | hard_freeze | heavy_snow | freeze_thaw | ice_dam_risk | heavy_rain | high_humidity | extreme_heat | high_wind |
|---|---|---|---|---|---|---|---|---|
| Calgary | yes | yes | yes | yes | no | no | no | unknown |
| Halifax | yes | unknown | yes | unknown | yes | yes | no | unknown |
| Toronto | yes | unknown | no | no | yes | yes | yes | unknown |
| Vancouver | yes | no | no | no | yes | no | no | unknown |
| Winnipeg | yes | unknown | yes | unknown | no | yes | yes | unknown |
| Phoenix | no | no | no | no | no | unknown | yes | unknown |
| Miami | no | no | no | no | yes | unknown | yes | unknown |
| Denver | yes | yes | yes | yes | no | unknown | yes | unknown |
| Minneapolis | yes | yes | yes | yes | yes | unknown | yes | unknown |
| Houston | yes | no | no | no | yes | unknown | unknown | unknown |

In all 10 places: radon_zone yes, termite_zone no, flood_prone decided at intake; hail_prone, hurricane_prone, tornado_prone, drought and wildfire_risk unknown (not built in the pilot; no cut-offs decided yet).

## Pilot table: dates

"*" = fallback date or fallback anchor (see `pilot.json` for the reason).

| Place | last frost | first frost | heating start | heating end | cooling start | cooling end | snowmelt | leaf drop | humid start | hail start | hurricane start | wildfire start |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | May 19 | Sep 19 | Sep 22 | May 17 | Jun 16 | Sep 5 | Apr 17 | Oct 10 | Jul 1 | May 1* | Jun 1 | May 1* |
| Halifax | Apr 26 | Nov 2 | Oct 16 | May 18 | Jun 24 | Sep 16 | Apr 26* | Nov 23 | Jun 1 | May 1* | Jun 1 | May 1* |
| Toronto | Apr 13 | Nov 6 | Oct 21 | Apr 25 | May 22 | Sep 23 | Apr 13* | Nov 27 | May 1 | May 1* | Jun 1 | May 1* |
| Vancouver | Feb 27 | Nov 25 | Oct 25 | Apr 10 | Jun 13 | Sep 10 | Feb 2 | Dec 16 | Jul 1 | May 1* | Jun 1 | May 1* |
| Winnipeg | May 24 | Sep 23 | Sep 27 | May 11 | May 27 | Sep 13 | May 24* | Oct 14 | May 1 | May 1* | Jun 1 | May 1* |
| Phoenix | Mar 1* | Dec 1* | Nov 1* | Mar 1* | Apr 10 | Oct 27 | Mar 1* | Dec 1* | Apr 10* | May 1* | Jun 1 | May 1* |
| Miami | Mar 1* | Dec 1* | Nov 1* | Mar 1* | May 29 | Oct 10 | Mar 1* | Dec 1* | May 29* | May 1* | Jun 1 | May 1* |
| Denver | Apr 30 | Oct 12 | Oct 22 | Apr 14 | Apr 28 | Oct 14 | Mar 26 | Nov 2 | Apr 28* | May 1* | Jun 1 | May 1* |
| Minneapolis | Apr 23 | Oct 16 | Oct 11 | Apr 25 | May 13 | Sep 22 | Apr 23* | Nov 6 | May 13* | May 1* | Jun 1 | May 1* |
| Houston | Feb 2 | Dec 25 | Nov 1* | Mar 1* | May 8 | Oct 6 | Feb 2* | Jan 15 | May 8* | May 1* | Jun 1 | May 1* |

## Values and stations

**Calgary** (T2P; point 51.058, -113.681, 1003.0 m)
- % of years ≤ −2 °C: 100.0 (29 years) — CALGARY INT'L CS (3031094)
- % of years with frost: 100.0 (29 years) — CALGARY INT'L CS (3031094)
- snowfall cm/yr: 145.5 (28 years) — CALGARY INT'L CS (3031094)
- days ≥ 10 cm snow: 2.32 (28 years) — CALGARY INT'L CS (3031094)
- freeze-thaw days: 131.3 (29 years) — CALGARY INT'L CS (3031094)
- days ≥ 25 mm: 2.2 (29 years) — CALGARY INT'L CS (3031094)
- days humidex ≥ 30: 8.2 (30 years) — CALGARY INT'L CS (3031094)
- days ≥ 30 °C: 6.0 (29 years) — CALGARY INT'L CS (3031094)
- % of years with a 30 °C day: 96.6 (29 years) — CALGARY INT'L CS (3031094)
- Stations: CALGARY INT'L CS (3031094), 23.0 km, +78.9 m, joined with 3031093, 3031092

**Halifax** (B3J; point 44.642, -63.572, 18.0 m)
- % of years ≤ −2 °C: 100.0 (30 years) — SHEARWATER RCS (8205092)
- % of years with frost: 100.0 (30 years) — SHEARWATER RCS (8205092)
- snowfall cm/yr: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- days ≥ 10 cm snow: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- freeze-thaw days: 90.5 (30 years) — SHEARWATER RCS (8205092)
- days ≥ 25 mm: 15.1 (30 years) — SHEARWATER RCS (8205092)
- days humidex ≥ 30: 21.3 (29 years) — SHEARWATER RCS (8205092)
- days ≥ 30 °C: 1.6 (30 years) — SHEARWATER RCS (8205092)
- % of years with a 30 °C day: 73.3 (30 years) — SHEARWATER RCS (8205092)
- Stations: SHEARWATER RCS (8205092), 4.5 km, +27.3 m, joined with 8205090, 8205091

**Toronto** (M5H; point 43.649, -79.382, 85.0 m)
- % of years ≤ −2 °C: 100.0 (30 years) — TORONTO (6158350)
- % of years with frost: 100.0 (30 years) — TORONTO (6158350)
- snowfall cm/yr: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- days ≥ 10 cm snow: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- freeze-thaw days: 58.0 (30 years) — TORONTO (6158350)
- days ≥ 25 mm: 5.1 (30 years) — TORONTO (6158350)
- days humidex ≥ 30: 49.6 (26 years) — TORONTO IS A (AUT) (6158666)
- days ≥ 30 °C: 14.6 (30 years) — TORONTO (6158350)
- % of years with a 30 °C day: 100.0 (30 years) — TORONTO (6158350)
- Stations: TORONTO (6158350), 2.5 km, +27.5 m, joined with 6158355; TORONTO IS A (AUT) (6158666), 2.2 km, -8.5 m, joined with 6158665, 6158667, 6158359

**Vancouver** (V6C; point 49.286, -123.118, 24.0 m)
- % of years ≤ −2 °C: 82.1 (28 years) — VANCOUVER HARBOUR CS (1108446)
- % of years with frost: 100.0 (28 years) — VANCOUVER HARBOUR CS (1108446)
- snowfall cm/yr: 52.4 (20 years) — N VANCOUVER CLEVELAND (110EF56)
- days ≥ 10 cm snow: 1.45 (20 years) — N VANCOUVER CLEVELAND (110EF56)
- freeze-thaw days: 14.5 (28 years) — VANCOUVER HARBOUR CS (1108446)
- days ≥ 25 mm: 12.8 (30 years) — VANCOUVER HARBOUR CS (1108446)
- days humidex ≥ 30: 5.4 (22 years) — VANCOUVER HARBOUR CS (1108446)
- days ≥ 30 °C: 0.8 (28 years) — VANCOUVER HARBOUR CS (1108446)
- % of years with a 30 °C day: 46.4 (28 years) — VANCOUVER HARBOUR CS (1108446)
- Stations: VANCOUVER HARBOUR CS (1108446), 1.0 km, -21.5 m, joined with 1105669; N VANCOUVER CLEVELAND (110EF56), 8.2 km, +133.0 m, joined with 110EFNN, 110N6FF

**Winnipeg** (R3C; point 50.003, -97.261, 239.0 m)
- % of years ≤ −2 °C: 100.0 (29 years) — WINNIPEG A CS (502S001)
- % of years with frost: 100.0 (29 years) — WINNIPEG A CS (502S001)
- snowfall cm/yr: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- days ≥ 10 cm snow: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- freeze-thaw days: 78.8 (29 years) — WINNIPEG A CS (502S001)
- days ≥ 25 mm: 3 (29 years) — WINNIPEG A CS (502S001)
- days humidex ≥ 30: 40.1 (30 years) — WINNIPEG A CS (502S001)
- days ≥ 30 °C: 12.0 (29 years) — WINNIPEG A CS (502S001)
- % of years with a 30 °C day: 100.0 (29 years) — WINNIPEG A CS (502S001)
- Stations: WINNIPEG A CS (502S001), 9.6 km, -0.3 m, joined with 5023222, 5023224, 5023223, 5023226, 5023227

**Phoenix** (85004; point 33.452, -112.070, 332.0 m)
- % of years ≤ −2 °C: 0.8 — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- % of years with frost: 17.5 — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- snowfall cm/yr: 0.0 — SOUTH PHOENIX (USC00028112)
- days ≥ 10 cm snow: 0.0 — SOUTH PHOENIX (USC00028112)
- freeze-thaw days: 0.6 — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- days ≥ 25 mm: 0.9 — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- days humidex ≥ 30: unknown — not downloaded: the 100 MB download cap was reached
- days ≥ 30 °C: 197.6 (30 years) — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- % of years with a 30 °C day: 100.0 (30 years) — PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183)
- Stations: PHOENIX SKY HARBOR INTL AP GSN 72278 (USW00023183), 6.7 km, +5.4 m; SOUTH PHOENIX (USC00028112), 7.8 km, +20.0 m

**Miami** (33130; point 25.769, -80.203, 1.5 m)
- % of years ≤ −2 °C: 0.0 — MIAMI BEACH (USW00092811)
- % of years with frost: 0.2 — MIAMI BEACH (USW00092811)
- snowfall cm/yr: 0.0 — MIAMI BEACH (USW00092811)
- days ≥ 10 cm snow: 0.0 — MIAMI BEACH (USW00092811)
- freeze-thaw days: 0.0 — MIAMI BEACH (USW00092811)
- days ≥ 25 mm: 17.2 — MIAMI BEACH (USW00092811)
- days humidex ≥ 30: unknown — not downloaded: the 100 MB download cap was reached
- days ≥ 30 °C: 123.1 (23 years) — MIAMI BEACH (USW00092811)
- % of years with a 30 °C day: 100.0 (23 years) — MIAMI BEACH (USW00092811)
- Stations: MIAMI BEACH (USW00092811), 8.2 km, -1.2 m

**Denver** (80202; point 39.752, -104.998, 1584.1 m)
- % of years ≤ −2 °C: 100.0 — DENVER WATER DEPT (USC00052223)
- % of years with frost: 100.0 — DENVER WATER DEPT (USC00052223)
- snowfall cm/yr: 103.4 — DENVER WATER DEPT (USC00052223)
- days ≥ 10 cm snow: 2.6 — DENVER WATER DEPT (USC00052223)
- freeze-thaw days: 136.5 — DENVER WATER DEPT (USC00052223)
- days ≥ 25 mm: 1.8 — DENVER WATER DEPT (USC00052223)
- days humidex ≥ 30: unknown — not downloaded: the 100 MB download cap was reached
- days ≥ 30 °C: 86.4 (23 years) — DENVER WATER DEPT (USC00052223)
- % of years with a 30 °C day: 100.0 (23 years) — DENVER WATER DEPT (USC00052223)
- Stations: DENVER WATER DEPT (USC00052223), 2.6 km, +9.4 m

**Minneapolis** (55401; point 44.985, -93.270, 255.7 m)
- % of years ≤ −2 °C: 100.0 — LOWER ST ANTHONY FALLS (USC00214884)
- % of years with frost: 100.0 — LOWER ST ANTHONY FALLS (USC00214884)
- snowfall cm/yr: 102.6 — U OF MN ST PAUL (USC00218450)
- days ≥ 10 cm snow: 1.8 — U OF MN ST PAUL (USC00218450)
- freeze-thaw days: 74.9 — LOWER ST ANTHONY FALLS (USC00214884)
- days ≥ 25 mm: 8.1 — LOWER ST ANTHONY FALLS (USC00214884)
- days humidex ≥ 30: unknown — not downloaded: the 100 MB download cap was reached
- days ≥ 30 °C: 38.6 (27 years) — LOWER ST ANTHONY FALLS (USC00214884)
- % of years with a 30 °C day: 100.0 (27 years) — LOWER ST ANTHONY FALLS (USC00214884)
- Stations: LOWER ST ANTHONY FALLS (USC00214884), 2.0 km, -25.9 m; U OF MN ST PAUL (USC00218450), 7.1 km, +40.0 m

**Houston** (77002; point 29.757, -95.366, 14.2 m)
- % of years ≤ −2 °C: 54.6 — HOUSTON-PORT (USC00414326)
- % of years with frost: 90.2 — HOUSTON-PORT (USC00414326)
- snowfall cm/yr: 0.0 — HOUSTON HTS (USC00414321)
- days ≥ 10 cm snow: 0.0 — HOUSTON HTS (USC00414321)
- freeze-thaw days: 4.8 — HOUSTON-PORT (USC00414326)
- days ≥ 25 mm: 19.6 — HOUSTON HTS (USC00414321)
- days humidex ≥ 30: unknown — not downloaded: the 100 MB download cap was reached
- days ≥ 30 °C: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- % of years with a 30 °C day: unknown — not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily)
- Stations: HOUSTON-PORT (USC00414326), 8.4 km, -8.4 m; HOUSTON HTS (USC00414321), 7.0 km, +5.6 m

## What changed from the Step 6 table, and why

| Place | Flag | Step 6 | Step 7 | Why |
|---|---|---|---|---|
| Calgary | high_wind | yes | unknown | switched to official maps (decision 4), which could not be read here |
| Halifax | heavy_snow | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |
| Halifax | ice_dam_risk | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |
| Halifax | high_wind | no | unknown | switched to official maps (decision 4), which could not be read here |
| Toronto | heavy_snow | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |
| Toronto | freeze_thaw | yes | no | new station (downtown postal point instead of the airport) and 1991–2020 daily data |
| Toronto | ice_dam_risk | yes | no | new station (downtown postal point instead of the airport) and 1991–2020 daily data |
| Toronto | heavy_rain | no | yes | new station (downtown postal point instead of the airport) and 1991–2020 daily data |
| Toronto | high_wind | yes | unknown | switched to official maps (decision 4), which could not be read here |
| Vancouver | high_wind | no | unknown | switched to official maps (decision 4), which could not be read here |
| Winnipeg | heavy_snow | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |
| Winnipeg | ice_dam_risk | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |
| Phoenix | heavy_snow | unknown | no | filled from the nearest station that has the value (decision 7) |
| Denver | heavy_snow | unknown | yes | filled from the nearest station that has the value (decision 7) |
| Denver | ice_dam_risk | unknown | yes | filled from the nearest station that has the value (decision 7) |
| Houston | extreme_heat | yes | unknown | not found at the nearest stations tried within the matching limits (up to 12 for ECCC daily, 6 for GHCN-Daily) |

Main reasons overall: (1) each place now uses a downtown postal prefix or ZIP point and the nearest station within the limits, not the airport; for example Toronto now uses the downtown TORONTO station (58 freeze-thaw days, below the 60-day line) instead of Pearson (84); (2) Canada moved from 1981–2010 normals to 1991–2020 daily data; (3) high_wind moved to official maps; (4) some values were not found at the stations tried within the limits, which Step 6 did not test.

### Cooling season, before and after (decision 6)

| Place | Hot place? | Before (20 °C) | After |
|---|---|---|---|
| Calgary | no (20 °C) | Jun 16 to Sep 5 | Jun 16 to Sep 5 |
| Halifax | no (20 °C) | Jun 24 to Sep 16 | Jun 24 to Sep 16 |
| Toronto | no (20 °C) | May 22 to Sep 23 | May 22 to Sep 23 |
| Vancouver | no (20 °C) | Jun 13 to Sep 10 | Jun 13 to Sep 10 |
| Winnipeg | no (20 °C) | May 27 to Sep 13 | May 27 to Sep 13 |
| Phoenix | yes (29 °C) | Jan 19 to Dec 10 | Apr 10 to Oct 27 |
| Miami | yes (29 °C) | 1 Apr (fallback) to 1 Nov (fallback) | May 29 to Oct 10 |
| Denver | no (20 °C) | Apr 28 to Oct 14 | Apr 28 to Oct 14 |
| Minneapolis | no (20 °C) | May 13 to Sep 22 | May 13 to Sep 22 |
| Houston | yes (29 °C) | Feb 21 to Dec 3 | May 8 to Oct 6 |

No official start threshold exists; 29 °C is my proposal (a hot-season level well above the 20 °C rule) and is now applied as you asked.

## 3b. Proposed lower cut-offs for safety tasks still gated by climate (report only, not applied)

**heating-vents-clear** (flag: heavy_snow)  
Current: ≥ 100 cm snowfall a year. Proposed: At least one snowfall of 10 cm (4 in) or more every two years on average (≥ 0.5 days a year).  
Basis: NWS Charleston, WV issues a Winter Storm Warning at 4–6 in of snow (the lower end, 4 in ≈ 10 cm, is enough to block a low side-wall vent). ECCC no longer publishes numeric snowfall criteria.
Result in the 10 places: Calgary yes (2.32); Halifax unknown (—); Toronto unknown (—); Vancouver yes (1.45); Winnipeg unknown (—); Phoenix no (0.0); Miami no (0.0); Denver yes (2.6); Minneapolis yes (1.8); Houston no (0.0)

**garage-floor-care** (flag: freeze_thaw (with heavy_snow))  
Current: ≥ 60 freeze-thaw days a year. Proposed: At least 10 freeze-thaw days a year. Also worth considering: move its carbon-monoxide line ("never run an engine in a closed garage") into a task every home with an attached garage gets, since that hazard has nothing to do with climate.  
Basis: No official freeze-thaw threshold found. 10 days keeps the salt-and-crack task wherever freezing nights happen regularly.
Result in the 10 places: Calgary yes (131.3); Halifax yes (90.5); Toronto yes (58.0); Vancouver yes (14.5); Winnipeg yes (78.8); Phoenix no (0.6); Miami no (0.0); Denver yes (136.5); Minneapolis yes (74.9); Houston no (4.8)

**extreme-heat-prep** (flag: extreme_heat)  
Current: ≥ 10 days a year at 30 °C. Proposed: A day of 30 °C (86 °F) or more in at least 1 year in 10.  
Basis: Heat warning criteria are set region by region in both countries, so there is no single official number to use. Heat illness can happen in any place that sees a hot spell at all, including places that rarely do (the 2021 heat in British Columbia).
Result in the 10 places: Calgary yes (96.6); Halifax yes (73.3); Toronto yes (100.0); Vancouver yes (46.4); Winnipeg yes (100.0); Phoenix yes (100.0); Miami yes (100.0); Denver yes (100.0); Minneapolis yes (100.0); Houston unknown (—)

**humid-season-humidity-check** (flag: high_humidity (OR heavy_rain))  
Current: ≥ 20 days a year with humidex 30+. Proposed: At least 5 days a year with humidex 30 or more.  
Basis: ECCC's humidex scale starts "some discomfort" at 30. Indoor moisture problems are not limited to the most humid places; 5 days keeps the check wherever humid spells happen every summer.
Result in the 10 places: Calgary yes (8.2); Halifax yes (21.3); Toronto yes (49.6); Vancouver yes (5.4); Winnipeg yes (40.1); Phoenix unknown (—); Miami unknown (—); Denver unknown (—); Minneapolis unknown (—); Houston unknown (—)

**hurricane-season-prep** (flag: hurricane_prone)  
Current: no cut-off yet (unknown, so shown). Proposed: Applies where the centre of any Atlantic tropical storm, hurricane or post-tropical storm passed within 200 km in 1991–2020 (NOAA HURDAT2 tracks, which cover Atlantic Canada too).  
Basis: No official "hurricane-prone" area that I opened; US building codes define hurricane-prone regions, but I have not opened them. Not calculated in the pilot.

**tornado-shelter-plan** (flag: tornado_prone)  
Current: no cut-off yet (unknown, so shown). Proposed: Applies where at least one tornado was recorded within 50 km in 1991–2020 (NOAA SPC reports; Northern Tornadoes Project data in Canada).  
Basis: No official threshold found. Not calculated in the pilot.

**wildfire-defensible-space** (flag: wildfire_risk)  
Current: no cut-off yet (unknown, so shown). Proposed: US: any Wildfire Risk to Communities "Risk to Homes" class above the lowest. Canada: a CWFIS wildland-urban interface or fire-weather measure, once a product is confirmed.  
Basis: Not calculated in the pilot.

**flood-season-prep** (flag: flood_prone)  
Current: intake question (decision 8). Proposed: No cut-off needed: the buyer's answer decides; "not sure" counts as yes.  
Basis: Decision 8.

## Safety tasks each place still hides (current cut-offs, after 3a)

Unknown counts as applying (decision 11). Only tasks with `climate_requires` can be hidden.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| extreme-heat-prep | extreme_heat | hidden | hidden | shown | hidden | shown | shown | shown | shown | shown | shown (unknown) |
| flood-season-prep | flood_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| garage-floor-care | heavy_snow|freeze_thaw | shown | shown | shown (unknown) | hidden | shown | hidden | hidden | shown | shown | hidden |
| heating-vents-clear | heavy_snow | shown | shown (unknown) | shown (unknown) | hidden | shown (unknown) | hidden | hidden | shown | shown | hidden |
| humid-season-humidity-check | high_humidity|heavy_rain | hidden | shown | shown | shown | shown | shown (unknown) | shown | shown (unknown) | shown | shown |
| hurricane-season-prep | hurricane_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| tornado-shelter-plan | tornado_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| wildfire-defensible-space | wildfire_risk | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |

- **Calgary**: extreme-heat-prep, humid-season-humidity-check
- **Halifax**: extreme-heat-prep
- **Toronto**: none
- **Vancouver**: extreme-heat-prep, garage-floor-care, heating-vents-clear
- **Winnipeg**: none
- **Phoenix**: garage-floor-care, heating-vents-clear
- **Miami**: garage-floor-care, heating-vents-clear
- **Denver**: none
- **Minneapolis**: none
- **Houston**: garage-floor-care, heating-vents-clear

With the 3b proposals applied, the hidden list would shrink to: Calgary: none; Halifax: none; Toronto: none; Vancouver: none; Winnipeg: none; Phoenix: garage-floor-care, heating-vents-clear; Miami: garage-floor-care, heating-vents-clear; Denver: none; Minneapolis: none; Houston: garage-floor-care, heating-vents-clear. (garage-floor-care also passes in a place if heavy_snow applies.)

## Method

- **Postal point:** Canada, area centroid of the 2021 Census FSA polygon (Statistics Canada boundary service); US, ZCTA internal point (Census 2024 Gazetteer). The full build should population-weight the FSA point.
- **Point elevation:** NRCan Elevation API (CDEM) in Canada, USGS Elevation Point Query Service in the US.
- **Candidate stations:** Canada, ECCC climate stations (station list from MSC GeoMet) with daily data overlapping 1991–2020; for humidex, stations with hourly data. US, NCEI 1991–2020 normals stations (normals and GHCN-Daily) and Global Hourly stations (humidex). Stations within 3 km and 30 m of each other are joined into one series (replacement stations at the same site), the chosen station first.
- **Completeness:** a year counts for a value if at least 90% of its days have data (for humidex, 90% of May–September days with at least 20 hourly readings); a value needs at least 20 such years in 1991–2020, otherwise the next station is tried.
- **Canadian calculations (daily data):** frost dates are the median of each year's last spring and first fall day with a minimum of 0 °C or lower; frost share and hard-freeze share are the percentage of years with at least one day ≤ 0 °C and ≤ −2 °C; freeze-thaw days have max > 0 °C and min ≤ 0 °C; snowmelt is the spring day the average snow depth drops below 1 cm; monthly means use (max + min) / 2.
- **US calculations:** NCEI normals fields ANN-TMIN-PRBLST-T32FP50, ANN-TMIN-PRBFST-T32FP50, ANN-TMIN-PRBOCC-LSTH032, ANN-TMIN-PRBOCC-LSTH028, ANN-TMIN-AVGNDS-LSTH032 minus ANN-TMAX-AVGNDS-LSTH032, ANN-PRCP-AVGNDS-GE100HI, ANN-SNOW-NORMAL, ANN-SNOW-AVGNDS-GE040TI, MLY-TAVG-NORMAL, MLY-TMAX-NORMAL; GHCN-Daily for days ≥ 30 °C and snow depth; humidex from Global Hourly temperature and dew point with the ECCC humidex formula.
- **Season dates:** monthly means placed mid-month and interpolated, as in Step 6.
- **Difference to note:** NCEI frost dates are NCEI's 50% probability dates; the Canadian ones are medians of yearly dates. These should be close but are not the same method.

## Blocked or incomplete

- **Download cap:** the build stopped downloading at 104.9 MB (it checks the total before each file, so the last file took it past 100 MB). Humidex for the 5 US places was not downloaded, and snowfall, snow depth and Houston's 30 °C days were not found within the first stations tried. Finishing needs about 60–70 MB more (US hourly data is about 11 MB a place).
- **NBC wind loads (Canada):** the free NBC 2020 PDF on publications.gc.ca sits behind an "archived" notice that a script can't pass, and the NRC pages show a security check. I did not try to get around either.
- **FEMA National Risk Index (US):** hazards.fema.gov resets the connection from this computer (also in the in-app browser), and the data.gov record links only to that site.
- **Snowfall in Canada:** many ECCC stations served by GeoMet stopped reporting daily snowfall, so Halifax, Toronto and Winnipeg have no station within the limits with 20 complete years among those tried. heavy_snow and ice_dam_risk are unknown there (shown for safety).
- **Not built:** hail, hurricane, tornado, drought and wildfire flags (no cut-offs decided).
- **Odd result to review:** Houston's leaf_drop lands on 15 January (first frost 25 December + 21 days). The old-project rule may need a cap for warm places.

