# Step 7d: Canadian hazards and tornado cut-off

Generated 2026-11-28. Pilot for the 10 test places. Output: `data/climate/pilot.json`. Compared with the Step 7c pilot (commit 43aec54). Downloads so far: 205.7 MB of the 300 MB limit.

## What was applied

1. **Canadian hazards** (proposed cut-offs, applied to the 5 Canadian places):
   - **Hurricane:** NOAA National Hurricane Center HURDAT2 Atlantic best tracks (the official Atlantic record; it covers storms reaching Canada; the Canadian Hurricane Centre publishes forecasts, not a historical track file that I could find). Rule: at least 3 storms with winds of 34 knots (tropical-storm force) or more, at any stage including post-tropical, whose centre passed within 200 km in 1991–2020. The 34-knot level is the tropical-storm wind threshold; 200 km and "3 in 30 years" are my proposal.
   - **Tornado:** Northern Tornadoes Project (Western University, with ECCC) event summaries, which start in 2017. Rule: at least 1 tornado over land within 50 km. **Licence warning:** the NTP layer is CC BY-NC 4.0 (non-commercial). Using it in a paid guide needs NTP's permission; the older ECCC 1980–2009 database is, by NTP's account, out of date.
   - **Wildfire:** NRCan Canadian National Fire Database (fire points, Open Government Licence per its metadata). Rule: at least 1 wildfire of 200 ha or more (the size NRCan uses for its large-fire set) within 50 km in 1991–2020; prescribed burns excluded. The database depends on what each agency reported.
   - **Drought:** AAFC Canadian Drought Monitor (monthly since November 2002). Rule: D1 (moderate) drought or worse in at least 10% of analysed months. AAFC describes D1 as an event that occurs every 5–10 years. The service gives class numbers without a value table; I read -1 as none, 0–4 as D0–D4 and 5 as "not analysed", which matches the legend order and the 2021 Prairie drought (Calgary reached D3 in July 2021).
2. **US tornado cut-off** lowered to FEMA NRI "Relatively Low" or higher. Change in the 10 places: **Miami** goes from no to yes (rating Relatively Low). Houston, Denver and Minneapolis were already yes; Phoenix (Very Low) stays no.
3. **NBC wind cut-off** (0.55 kPa, 1-in-50) and 4. **dew-point rule** (10 days at 18 °C / 65 °F) are accepted; no change in values.

## 5. Proposal: FEMA "No Rating" for wildfire and drought (not applied)

All 5 US ZIP points sit in downtown census tracts that FEMA rates "No Rating" for wildfire and drought, so both flags are unknown there (and count as applying for safety tasks). I could not find FEMA's definition of "No Rating" on a page I could open, so I do not want to read it as "no risk".

- **Wildfire:** when the tract says "No Rating" (or "Insufficient Data"), fall back to the USDA Forest Service Wildfire Risk to Communities "Risk to Homes" data (official, much finer than a tract), using the cut-off you choose for it. Reason: wildfire-defensible-space is a safety task, so a blank rating should not decide it, and Risk to Homes is the US source Step 6 already named for this flag. Until that is built, keep "unknown" (shown).
- **Drought:** when the tract says "No Rating", use the U.S. Drought Monitor county history with the same rule as Canada (D1 or worse in at least 10% of weeks since 2000). Reason: it puts both countries on the same kind of measure, and drought only boosts tasks or gates drought-care (not a safety task), so a wrong default costs little.
- **Everything else** ("Not Applicable") stays "no", as now.

## Flags

| Place | hard_freeze | heavy_snow | freeze_thaw | ice_dam_risk | heavy_rain | high_humidity | extreme_heat | high_wind | hurricane_prone | tornado_prone | hail_prone | wildfire_risk | drought |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Calgary | yes | yes | yes | yes | no | no | yes | no | no | yes | yes | no | yes |
| Halifax | yes | yes | yes | yes | yes | yes | yes | yes | yes | yes | no | yes | no |
| Toronto | yes | yes | yes | yes | yes | yes | yes | no | yes | yes | no | no | yes |
| Vancouver | yes | yes | yes | yes | yes | no | yes | no | no | yes | no | yes | yes |
| Winnipeg | yes | yes | yes | yes | no | yes | yes | no | no | yes | no | yes | yes |
| Phoenix | no | no | no | no | no | yes | yes | yes | no | no | yes | unknown | unknown |
| Miami | no | no | no | no | yes | yes | yes | no | yes | yes | no | unknown | unknown |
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


## What changed from the Step 7c table

| Place | Flag | Step 7c | Step 7d | Why |
|---|---|---|---|---|
| Calgary | hurricane_prone | unknown | no | 0 Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020 |
| Calgary | tornado_prone | unknown | yes | 6 tornadoes over land within 50 km in the NTP record (2017 on) |
| Calgary | wildfire_risk | unknown | no | 0 wildfires of 200 ha or more within 50 km, 1991–2020 |
| Calgary | drought | unknown | yes | D1 (moderate) drought or worse in 28.6% of 276 months, Nov 2002 to Dec 2025 |
| Halifax | hurricane_prone | unknown | yes | 19 Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020 |
| Halifax | tornado_prone | unknown | yes | 1 tornadoes over land within 50 km in the NTP record (2017 on) |
| Halifax | wildfire_risk | unknown | yes | 3 wildfires of 200 ha or more within 50 km, 1991–2020 |
| Halifax | drought | unknown | no | D1 (moderate) drought or worse in 1.1% of 182 months, Nov 2002 to Dec 2025 |
| Toronto | hurricane_prone | unknown | yes | 3 Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020 |
| Toronto | tornado_prone | unknown | yes | 4 tornadoes over land within 50 km in the NTP record (2017 on) |
| Toronto | wildfire_risk | unknown | no | 0 wildfires of 200 ha or more within 50 km, 1991–2020 |
| Toronto | drought | unknown | yes | D1 (moderate) drought or worse in 17.7% of 164 months, Nov 2002 to Dec 2025 |
| Vancouver | hurricane_prone | unknown | no | 0 Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020 |
| Vancouver | tornado_prone | unknown | yes | 1 tornadoes over land within 50 km in the NTP record (2017 on) |
| Vancouver | wildfire_risk | unknown | yes | 1 wildfires of 200 ha or more within 50 km, 1991–2020 |
| Vancouver | drought | unknown | yes | D1 (moderate) drought or worse in 14.5% of 276 months, Nov 2002 to Dec 2025 |
| Winnipeg | hurricane_prone | unknown | no | 0 Atlantic storms with winds of 34 knots or more passed within 200 km, 1991–2020 |
| Winnipeg | tornado_prone | unknown | yes | 8 tornadoes over land within 50 km in the NTP record (2017 on) |
| Winnipeg | wildfire_risk | unknown | yes | 2 wildfires of 200 ha or more within 50 km, 1991–2020 |
| Winnipeg | drought | unknown | yes | D1 (moderate) drought or worse in 22.8% of 276 months, Nov 2002 to Dec 2025 |
| Miami | tornado_prone | no | yes | FEMA NRI TRND_RISKR 'Relatively Low' for tract 12086003605 (December 2025) (cut-off lowered to Relatively Low) |

## Safety tasks each place still hides

Unknown counts as applying. Only tasks with `climate_requires` can be hidden.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| extreme-heat-prep | extreme_heat | shown | shown | shown | shown | shown | shown | shown | shown | shown | shown |
| flood-season-prep | flood_prone | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |
| hurricane-season-prep | hurricane_prone | hidden | shown | shown | hidden | hidden | hidden | shown | hidden | hidden | shown |
| tornado-shelter-plan | tornado_prone | shown | shown | shown | shown | shown | hidden | shown | shown | shown | shown |
| wildfire-defensible-space | wildfire_risk | hidden | shown | hidden | shown | shown | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) | shown (unknown) |

- **Calgary**: hurricane-season-prep, wildfire-defensible-space
- **Halifax**: none
- **Toronto**: wildfire-defensible-space
- **Vancouver**: hurricane-season-prep
- **Winnipeg**: hurricane-season-prep
- **Phoenix**: hurricane-season-prep, tornado-shelter-plan
- **Miami**: none
- **Denver**: hurricane-season-prep
- **Minneapolis**: hurricane-season-prep
- **Houston**: none

## Still open

- **Unknown flags left:** Phoenix wildfire_risk; Phoenix drought; Miami wildfire_risk; Miami drought; Denver wildfire_risk; Denver drought; Minneapolis wildfire_risk; Minneapolis drought; Houston wildfire_risk; Houston drought. Each counts as applying for safety tasks.
- **NTP licence:** the Canadian tornado result uses non-commercial data; needs NTP's permission before launch.
- **Canadian Hurricane Centre:** no historical track product found; HURDAT2 used instead.
