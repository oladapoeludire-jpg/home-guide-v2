# Step 6: Climate data plan (report only)

Generated 2026-11-28. Research and planning only: no task files changed, nothing built. Every address below was opened in this step. Machine-readable version: `climate-step6.json`.

Already decided: Canada by postal-code prefix (first 3 characters), US by 5-digit ZIP, each matched to its nearest suitable weather station; one lookup table built ahead of time and shipped with the code; only the 16 flags in `climate_flags.json`.

## Summary

- The tasks use 12 climate dates (plus 32 "flexible" timings that need no climate data). last_frost (49) and first_frost (26) matter most.
- Both countries publish 30-year station normals that cover the dates and the eight weather flags, but not in the same shape: ECCC's 1991–2020 pages lack the threshold counts that its 1981–2010 pages and NCEI's 1991–2020 files have. I recommend computing the missing Canadian counts from ECCC daily and hourly data so both countries use 1991–2020.
- Only `climate_requires` can hide a task. 14 safety tasks are gated that way (alone or as one option in an OR); for those flags an unknown value should count as applying. 2 flags (ice_dam_risk, radon_zone) are boost-only and can never hide a task.
- Flooding, termites, Canadian hail and Canadian wildfire are the weakest areas. Flooding can't be decided from a postal code at all; I propose asking the buyer.
- No temperatures appear in task text today; I propose a validator check for future °C/°F pairs.

## 1. Climate dates the tasks use

Counted from every task's `timing` (170 tasks). The counts are tasks: no task uses the same date twice, so tasks and timing entries are equal. A task can use more than one date.

| Date | Uses | Offsets (days) | Canada (ECCC) | US (NCEI) | When it doesn't apply / fallback |
|---|---|---|---|---|---|
| last_frost | 49 | -14 to 60 | ECCC 1981–2010 normals: date with 50% probability that the last spring minimum of 0 °C or lower is on or after it. (1991–2020 pages show no frost dates; the build can recompute 1991–2020 from ECCC daily data.) | NCEI 1991–2020 ANN-TMIN-PRBLST-T32FP50 (50% date for the last 32 °F). | Use only where frost happens in at least half of years (US: ANN-TMIN-PRBOCC-LSTH032 ≥ 50; Canada: all five stations checked have frost every year; the build must still apply the gate). Frost-free places (e.g. Miami; Phoenix, where 32 °F happens in 17.5% of years): proposal is to anchor to 1 March. No official basis; decision needed. |
| first_frost | 26 | -30 to 60 | ECCC 1981–2010: 50% date for the first fall minimum of 0 °C or lower. | NCEI ANN-TMIN-PRBFST-T32FP50. | Same gate as last_frost. Frost-free places: proposal is 1 December. No official basis; decision needed. |
| heating_season_start | 19 | -45 to 0 | Old project rule: date the normal daily mean temperature falls below 10 °C (50 °F), interpolated between mid-month 1991–2020 values. | Same rule on NCEI 1991–2020 monthly means. | Applies where the monthly mean drops below 10 °C. Where it never does (Phoenix, Miami, Houston): proposal is 1 November so heating checks still appear for homes with heat. No official basis. |
| heating_season_end | 2 | 0 to 14 | Mean rises back above 10 °C. | Same. | As above. Proposal: 1 March. |
| cooling_season_start | 10 | -30 to 30 | Old project rule: normal daily maximum reaches 20 °C (68 °F). | Same rule on NCEI. | Applies where the maximum is below 20 °C for part of the year. Where it is 20 °C or more all year (Miami): proposal is 1 April. The rule gives Phoenix January 19 and Houston February 16, which is early; decision needed on a warmer threshold for hot places. |
| cooling_season_end | 3 | 7 to 14 | Maximum falls below 20 °C. | Same. | As above. Proposal: 1 November. |
| snowmelt | 18 | -21 to 30 | Old project rule: normal mean snow depth falls below 1 cm in spring (ECCC normals have monthly average snow depth). Interim in this report: date the normal mean rises above 0 °C. | NCEI monthly snow-depth normals where the station has them; same interim rule. | Only where the station has snowfall. All 18 uses already fall back to last_frost in the task data; keep that. |
| leaf_drop | 5 | 7 to 14 | No ECCC dataset. Old project rule: 21 days after the mean first fall frost (this report uses the 50% date). | Same rule on NCEI first-frost date. | Needs first_frost. Frost-free places: proposal is 1 December. No official basis. |
| humid_season_start | 1 | 0 to 0 | No official definition. Proposal: first month when days with humidex ≥ 30 average at least 1 (ECCC normals). | Same, computed from hourly data. | Only where high_humidity applies. cooling_season_start. |
| hail_season_start | 1 | -14 to -14 | Old project rule: first month averaging at least 0.5 days with hail (ECCC 1981–2010 normals, principal stations; not checked in this step). | Proposal: first month with at least 10% of the yearly SPC hail reports within 100 km. No official basis. | Only where hail_prone applies. Proposal: 1 May. |
| hurricane_season_start | 1 | -30 to -30 | Atlantic season start, June 1 (NHC climatology). | June 1 (NHC). | Only where hurricane_prone applies. None needed. |
| wildfire_season_start | 1 | -30 to -30 | No official start date found. Proposal: first month the Fire Weather Index normal passes a level to be set from CWFIS data. | No national start date found. Proposal: 1 May where wildfire_risk applies. | Only where wildfire_risk applies. Proposal: 1 May. |

Not climate dates: `flexible` anchors (23) and `next_anchor` rules on flexible (9). The one `next_anchor` rule on heating_season_start is counted in its 19. Seasons: heating 2, cooling 3, humid 1, year 4. After-events (no date needed; shown when the event happens): heavy_snow 2, flood 2, freeze_warning 1, heavy_rain 1, power_outage 1, hailstorm 1, high_wind 1, wildfire_smoke 1.

The `heating` and `cooling` seasons use the heating and cooling season dates above; `humid` uses humid_season_start; `year` needs no date.

## 2. How each flag is used

| Flag | Requires (can hide) | Safety tasks it can hide | Boost only | Safety tasks boosted |
|---|---|---|---|---|
| hard_freeze | 8 | pipe-freeze-warning | 11 | 3 |
| heavy_snow | 7 | after-heavy-snow-roof, garage-floor-care, heating-vents-after-snow, heating-vents-clear | 14 | 8 |
| freeze_thaw | 1 | garage-floor-care | 18 | 3 |
| ice_dam_risk | 0 | — | 7 | 5 |
| heavy_rain | 3 | after-flood, humid-season-humidity-check | 41 | 12 |
| high_humidity | 2 | humid-season-humidity-check | 22 | 5 |
| flood_prone | 2 | after-flood, flood-season-prep | 17 | 7 |
| hail_prone | 2 | — | 4 | 3 |
| hurricane_prone | 2 | hurricane-season-prep, wind-warning-actions | 8 | 6 |
| high_wind | 1 | wind-warning-actions | 18 | 10 |
| tornado_prone | 2 | tornado-shelter-plan, wind-warning-actions | 1 | 1 |
| extreme_heat | 1 | extreme-heat-prep | 19 | 5 |
| drought | 1 | — | 5 | 3 |
| wildfire_risk | 2 | wildfire-defensible-space, wildfire-smoke-actions | 16 | 9 |
| termite_zone | 2 | — | 8 | 4 |
| radon_zone | 0 | — | 2 | 2 |

Requires counts include tasks where the flag is one option in an OR (for example `high_wind|hurricane_prone|tornado_prone`).

## 3. Proposed cut-offs for the weather flags

**hard_freeze**: A hard freeze (daily minimum −2 °C / 28 °F or colder) happens in at least half of years.  
Canada: Build: share of years 1991–2020 with at least one day ≤ −2 °C, from ECCC daily data. Interim in this report: 1981–2010 normal days with minimum < −2 °C (needs ≥ 1).  
US: NCEI 1991–2020 annual normals: ANN-TMIN-PRBOCC-LSTH028 (probability of 28 °F or lower in a year) ≥ 50.  
Why: 28 °F is the hard-freeze level the National Weather Service uses; the Charleston, WV office says Hard Freeze products ended in fall 2024 and the 28 °F level was a growing-season (plant) criterion, so it is not an official pipe-burst threshold. No Canadian or US agency publishes a pipe-burst temperature that I could open. −2 °C and 28 °F (−2.2 °C) agree within 1 degree.  
Old project: January normal daily minimum ≤ −5 °C.

**heavy_snow**: Normal annual snowfall of at least 100 cm (39 in).  
Canada: ECCC 1991–2020 normals: annual snowfall (cm).  
US: NCEI 1991–2020 normals: ANN-SNOW-NORMAL (inches) × 2.54.  
Why: Same rule as the old project. No agency publishes an annual-snowfall threshold for "heavy snow" climates; NWS warning criteria are per storm (for example 4–6 in at Charleston, WV; 6 in at Gray, ME). Both countries publish annual snowfall the same way, so the rule is comparable.  
Old project: normal annual snowfall ≥ 100 cm.

**freeze_thaw**: At least 60 days a year when the maximum is above 0 °C (32 °F) and the minimum is 0 °C (32 °F) or lower.  
Canada: ECCC normals: days with minimum ≤ 0 °C minus days with maximum ≤ 0 °C (exact: every day with maximum ≤ 0 also has minimum ≤ 0).  
US: NCEI normals: ANN-TMIN-AVGNDS-LSTH032 minus ANN-TMAX-AVGNDS-LSTH032 (NCEI says LSTH means "less than or equal to").  
Why: ECCC defines freezing as 0 °C or lower. The count is the locked flag definition ("daily max above, min below") computed exactly the same way in both countries. 60 days keeps the old project number; there is no official freeze-thaw day threshold.  
Old project: ≥ 60 days, using an upper-bound estimate; the subtraction above is exact.

**heavy_rain**: At least 5 days a year with 25 mm (1 in) or more of precipitation.  
Canada: Build: count days with precipitation ≥ 25 mm from ECCC daily data (I did not read the 1981–2010 "Days with Precipitation" rows, so I can't say whether a 25 mm bin is published). Interim in this report: 1981–2010 "Days with Rainfall ≥ 25 mm" (rain only).  
US: NCEI 1991–2020 normals: ANN-PRCP-AVGNDS-GE100HI (≥ 1.00 in = 25.4 mm). NCEI's metric bins are 1, 5, 10 and 50 mm, so there is no exact 25 mm count.  
Why: ECCC publishes a 25 mm rainfall count and NCEI a 1 in (25.4 mm) count, so the thresholds agree. 5 days keeps the old project number; no agency publishes a "heavy rain climate" threshold I could open. ECCC's old numeric rainfall-warning criteria were replaced by Weather Impact Guides, so I do not cite them.  
Old project: annual rainfall ≥ 1000 mm, or ≥ 5 days with ≥ 25 mm.

**high_humidity**: At least 20 days a year with humidex 30 or more (the start of ECCC's "some discomfort" band), computed the same way in both countries from hourly temperature and dew point.  
Canada: ECCC 1981–2010 normals: "Days with Humidex ≥ 30" (principal stations). Build: compute from ECCC hourly data where the normal is missing.  
US: Not in NCEI normals. Build: compute humidex from NCEI hourly observations (temperature and dew point). Interim in this report: warmest-month normal dew point from NCEI hourly normals, as context only.  
Why: ECCC's humidex page sets 30–39 as "some discomfort". The old project used the same 20-day rule. The US Department of Energy defines hot-humid climates by wet-bulb hours plus more than 20 in (50 cm) of yearly precipitation, but that only covers the Gulf and southeast, which is too narrow for indoor mould and condensation tasks.  
Old project: ≥ 20 days a year with humidex ≥ 30.

**extreme_heat**: At least 10 days a year with a maximum of 30 °C (86 °F) or more.  
Canada: ECCC 1981–2010 normals: days with maximum > 30 °C. Build: same count from 1991–2020 daily data.  
US: NCEI 1991–2020 WMO threshold normals (by-variable files): days with maximum ≥ 30 °C. Interim in this report: days ≥ 90 °F, which is a lower bound (90 °F is hotter than 30 °C), so a "yes" at 90 °F is certain.  
Why: Same rule as the old project. Heat warning criteria differ by region in both countries; no single national cut-off. NCEI publishes a 30 °C count for the WMO, so both countries can use the same threshold.  
Old project: ≥ 10 days a year above 30 °C.

**high_wind**: Proposal A (normals): at least 20 days a year with hourly wind of 52 km/h (28 knots, 32 mph) or more. Proposal B (design maps): use a design-wind or strong-wind hazard map in each country.  
Canada: A: ECCC 1981–2010 normals "Days with Winds ≥ 52 km/h" (principal stations only). B: National Building Code of Canada Table C-2 hourly wind pressures, via the Design Value Explorer.  
US: A: not in NCEI normals; would need hourly observations. B: FEMA National Risk Index, county or census tract (strong-wind rating to be confirmed).  
Why: 52 km/h sits inside the NWS wind-advisory band (sustained 30–39 mph) published by the Charleston, WV office. The locked flag file says design wind maps (ASCE 7 / NBC). ASCE 7 was not searched in this step. Proposal B uses FEMA's National Risk Index for the US; the data.gov record says it covers 18 natural hazards but I did not open the hazard list, so the strong-wind rating still needs checking.  
Old project: ≥ 20 days a year with wind ≥ 28 knots (52 km/h).

**ice_dam_risk**: heavy_snow and freeze_thaw both apply (locked definition in climate_flags.json).  
Canada: Derived.  
US: Derived.  
Why: Already fixed by the locked flag file.  
Same.

None of these is an official threshold that an agency uses for this purpose; I say where each number comes from. The closest official anchors are the NWS 28 °F hard-freeze level, ECCC's humidex "some discomfort" band and the NWS wind-advisory band.

### Results for the 10 places

"unknown" means not decided from this station: the value is missing there or needs data not in the normals. Canadian counts are 1981–2010 and US counts 1991–2020 for now (see section 5, first gap). Cells marked * are provisional (different metric in the two countries; could flip).

| Place | hard_freeze | heavy_snow | freeze_thaw | heavy_rain | high_humidity | extreme_heat | high_wind | ice_dam_risk |
|---|---|---|---|---|---|---|---|---|
| Calgary | yes* | yes | yes | no* | no | no | yes | yes |
| Halifax | yes* | yes | yes | yes* | yes | no | no | yes |
| Toronto | yes* | yes | yes | no* | yes | yes | yes | yes |
| Vancouver | yes* | no | no | yes* | no | no | no | no |
| Winnipeg | yes* | yes | yes | no* | yes | yes | unknown | yes |
| Phoenix | no | unknown | no | no | unknown | yes | unknown | no |
| Miami | no | no | no | yes | unknown | yes | unknown | no |
| Denver | yes | unknown | yes | no | unknown | yes | unknown | unknown |
| Minneapolis | yes | yes | yes | yes | unknown | yes | unknown | yes |
| Houston | yes | no | no | yes | unknown | yes | unknown | no |

Values behind each cell:

**Calgary**, CALGARY INTL A (ECCC 3031092/3031093, 1099.1 m)
- hard_freeze: 163.7 days/yr < −2 °C (1981–2010) → yes* (provisional: days, not share of years)
- heavy_snow: 138.7 cm/yr (1991–2020) → yes
- freeze_thaw: 135.1 days/yr (1981–2010) → yes
- heavy_rain: 1.8 days/yr rain ≥ 25 mm (1981–2010) → no* (provisional: rain only, not precipitation)
- high_humidity: 7.8 days/yr humidex ≥ 30 (1981–2010); July dew point ≈ 9.7 °C from vapour pressure → no
- extreme_heat: 5.1 days/yr > 30 °C (1981–2010) → no
- high_wind: 27.7 days/yr ≥ 52 km/h (1981–2010) → yes (Proposal A only)
- ice_dam_risk: heavy_snow and freeze_thaw → yes

**Halifax**, HALIFAX STANFIELD INT'L A (ECCC 8202250/8202251, 145.4 m)
- hard_freeze: 118.6 days/yr < −2 °C (1981–2010) → yes* (provisional: days, not share of years)
- heavy_snow: 215.2 cm/yr (1991–2020) → yes
- freeze_thaw: 97.5 days/yr (1981–2010) → yes
- heavy_rain: 12.9 days/yr rain ≥ 25 mm (1981–2010) → yes* (provisional: rain only, not precipitation)
- high_humidity: 24.5 days/yr humidex ≥ 30 (1981–2010); July dew point ≈ 14.0 °C from vapour pressure → yes
- extreme_heat: 2.8 days/yr > 30 °C (1981–2010) → no
- high_wind: 13.3 days/yr ≥ 52 km/h (1981–2010) → no (Proposal A only)
- ice_dam_risk: heavy_snow and freeze_thaw → yes

**Toronto**, TORONTO PEARSON INT'L A (ECCC 6158731/6158733, 173.4 m)
- hard_freeze: 106.0 days/yr < −2 °C (1981–2010) → yes* (provisional: days, not share of years)
- heavy_snow: 114.5 cm/yr (1991–2020) → yes
- freeze_thaw: 83.7 days/yr (1981–2010) → yes
- heavy_rain: 4.2 days/yr rain ≥ 25 mm (1981–2010) → no* (provisional: rain only, not precipitation)
- high_humidity: 50.3 days/yr humidex ≥ 30 (1981–2010); July dew point ≈ 15.0 °C from vapour pressure → yes
- extreme_heat: 15.8 days/yr > 30 °C (1981–2010) → yes
- high_wind: 22.2 days/yr ≥ 52 km/h (1981–2010) → yes (Proposal A only)
- ice_dam_risk: heavy_snow and freeze_thaw → yes

**Vancouver**, VANCOUVER INT'L A (ECCC 1108395/1108447, 4.3 m)
- hard_freeze: 20.5 days/yr < −2 °C (1981–2010) → yes* (provisional: days, not share of years)
- heavy_snow: 36.6 cm/yr (1991–2020) → no
- freeze_thaw: 37.5 days/yr (1981–2010) → no
- heavy_rain: 6.6 days/yr rain ≥ 25 mm (1981–2010) → yes* (provisional: rain only, not precipitation)
- high_humidity: 5.0 days/yr humidex ≥ 30 (1981–2010); July dew point ≈ 13.0 °C from vapour pressure → no
- extreme_heat: 0.29 days/yr > 30 °C (1981–2010) → no
- high_wind: 6.6 days/yr ≥ 52 km/h (1981–2010) → no (Proposal A only)
- ice_dam_risk: heavy_snow and freeze_thaw → no

**Winnipeg**, WINNIPEG RICHARDSON INT'L A (ECCC 5023222 (and joined stations), 238.7 m)
- hard_freeze: 171.4 days/yr < −2 °C (1981–2010) → yes* (provisional: days, not share of years)
- heavy_snow: 126.2 cm/yr (1991–2020) → yes
- freeze_thaw: 80.1 days/yr (1981–2010) → yes
- heavy_rain: 3.0 days/yr rain ≥ 25 mm (1981–2010) → no* (provisional: rain only, not precipitation)
- high_humidity: 37.1 days/yr humidex ≥ 30 (1981–2010); July dew point ≈ 15.0 °C from vapour pressure → yes
- extreme_heat: 13.3 days/yr > 30 °C (1981–2010) → yes
- high_wind: not available at this station → unknown (missing)
- ice_dam_risk: heavy_snow and freeze_thaw → yes

**Phoenix**, PHOENIX SKY HARBOR INTL AP, AZ (NCEI USW00023183, 337.4 m)
- hard_freeze: 0.8% of years reach 28 °F (1991–2020) → no
- heavy_snow: not available at this station → unknown (missing)
- freeze_thaw: 0.6 days/yr (1991–2020) → no
- heavy_rain: 0.9 days/yr ≥ 1.00 in (1991–2020) → no
- high_humidity: humidex days not in NCEI normals; warmest-month normal dew point 57.9 °F (14.4 °C, Aug) → unknown (not computed: needs hourly data)
- extreme_heat: 173.4 days/yr ≥ 90 °F (1991–2020; lower bound for ≥ 30 °C) → yes (lower bound for 30 °C, so yes is certain)
- high_wind: not in NCEI normals → unknown (not computed: needs hourly data or FEMA NRI)
- ice_dam_risk: heavy_snow and freeze_thaw → no

**Miami**, MIAMI INTL AP, FL (NCEI USW00012839, 8.8 m)
- hard_freeze: 0.0% of years reach 28 °F (1991–2020) → no
- heavy_snow: 0.0 in = 0.0 cm/yr (1991–2020) → no
- freeze_thaw: 0.0 days/yr (1991–2020) → no
- heavy_rain: 20.6 days/yr ≥ 1.00 in (1991–2020) → yes
- high_humidity: humidex days not in NCEI normals; warmest-month normal dew point 74.4 °F (23.6 °C, Aug) → unknown (not computed: needs hourly data)
- extreme_heat: 91.4 days/yr ≥ 90 °F (1991–2020; lower bound for ≥ 30 °C) → yes (lower bound for 30 °C, so yes is certain)
- high_wind: not in NCEI normals → unknown (not computed: needs hourly data or FEMA NRI)
- ice_dam_risk: heavy_snow and freeze_thaw → no

**Denver**, DENVER INTL AP, CO (NCEI USW00003017, 1650.2 m)
- hard_freeze: 100.0% of years reach 28 °F (1991–2020) → yes
- heavy_snow: not available at this station → unknown (missing)
- freeze_thaw: 134.0 days/yr (1991–2020) → yes
- heavy_rain: 2.0 days/yr ≥ 1.00 in (1991–2020) → no
- high_humidity: humidex days not in NCEI normals; warmest-month normal dew point 48.6 °F (9.2 °C, Jul) → unknown (not computed: needs hourly data)
- extreme_heat: 46.2 days/yr ≥ 90 °F (1991–2020; lower bound for ≥ 30 °C) → yes (lower bound for 30 °C, so yes is certain)
- high_wind: not in NCEI normals → unknown (not computed: needs hourly data or FEMA NRI)
- ice_dam_risk: heavy_snow and freeze_thaw → unknown (missing (heavy_snow unknown))

**Minneapolis**, MINNEAPOLIS/ST PAUL AP, MN (NCEI USW00014922, 265.8 m)
- hard_freeze: 100.0% of years reach 28 °F (1991–2020) → yes
- heavy_snow: 51.2 in = 130.0 cm/yr (1991–2020) → yes
- freeze_thaw: 75.0 days/yr (1991–2020) → yes
- heavy_rain: 6.5 days/yr ≥ 1.00 in (1991–2020) → yes
- high_humidity: humidex days not in NCEI normals; warmest-month normal dew point 60.8 °F (16.0 °C, Jul) → unknown (not computed: needs hourly data)
- extreme_heat: 12.5 days/yr ≥ 90 °F (1991–2020; lower bound for ≥ 30 °C) → yes (lower bound for 30 °C, so yes is certain)
- high_wind: not in NCEI normals → unknown (not computed: needs hourly data or FEMA NRI)
- ice_dam_risk: heavy_snow and freeze_thaw → yes

**Houston**, HOUSTON INTERCONT AP, TX (NCEI USW00012960, 29.0 m)
- hard_freeze: 77.1% of years reach 28 °F (1991–2020) → yes
- heavy_snow: 0.1 in = 0.3 cm/yr (1991–2020) → no
- freeze_thaw: 10.0 days/yr (1991–2020) → no
- heavy_rain: 15.5 days/yr ≥ 1.00 in (1991–2020) → yes
- high_humidity: humidex days not in NCEI normals; warmest-month normal dew point 73.2 °F (22.9 °C, Jul) → unknown (not computed: needs hourly data)
- extreme_heat: 111.3 days/yr ≥ 90 °F (1991–2020; lower bound for ≥ 30 °C) → yes (lower bound for 30 °C, so yes is certain)
- high_wind: not in NCEI normals → unknown (not computed: needs hourly data or FEMA NRI)
- ice_dam_risk: heavy_snow and freeze_thaw → no

### 3b. Which safety tasks the cut-offs would hide in the 10 places

Each safety task's full `climate_requires` checked against the grid above (items are ANDed; `a|b` means either). "shown" = flag applies; "hidden" = it doesn't; "unknown" = a needed value is missing, which under the proposed safety default means shown.

| Task | requires | Calgary | Halifax | Toronto | Vancouver | Winnipeg | Phoenix | Miami | Denver | Minneapolis | Houston |
|---|---|---|---|---|---|---|---|---|---|---|---|
| after-flood | flood_prone|heavy_rain | unknown | shown | unknown | shown | unknown | unknown | shown | unknown | shown | shown |
| after-heavy-snow-roof | heavy_snow | shown | shown | shown | hidden | shown | unknown | hidden | unknown | shown | hidden |
| extreme-heat-prep | extreme_heat | hidden | hidden | shown | hidden | shown | shown | shown | shown | shown | shown |
| flood-season-prep | flood_prone | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| garage-floor-care | heavy_snow|freeze_thaw | shown | shown | shown | hidden | shown | unknown | hidden | shown | shown | hidden |
| heating-vents-after-snow | heavy_snow | shown | shown | shown | hidden | shown | unknown | hidden | unknown | shown | hidden |
| heating-vents-clear | heavy_snow | shown | shown | shown | hidden | shown | unknown | hidden | unknown | shown | hidden |
| humid-season-humidity-check | high_humidity|heavy_rain | hidden | shown | shown | shown | shown | unknown | shown | unknown | shown | shown |
| hurricane-season-prep | hurricane_prone | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| pipe-freeze-warning | hard_freeze | shown | shown | shown | shown | shown | hidden | hidden | shown | shown | shown |
| tornado-shelter-plan | tornado_prone | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| wildfire-defensible-space | wildfire_risk | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| wildfire-smoke-actions | wildfire_risk | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |
| wind-warning-actions | high_wind|hurricane_prone|tornado_prone | shown | unknown | shown | unknown | unknown | unknown | unknown | unknown | unknown | unknown |

Flags not in the weather grid (flood_prone, hurricane_prone, tornado_prone, wildfire_risk) are counted as unknown here because they come from hazard data, not normals.

### Dates for the 10 places (proposed rules)

| Place | last_frost | first_frost | heating_season_start | heating_season_end | cooling_season_start | cooling_season_end | snowmelt | leaf_drop |
|---|---|---|---|---|---|---|---|---|
| Calgary | May 26 (50%, 0 °C, 1981–2010) | Sep 10 (50%, 0 °C, 1981–2010) | Sep 22 | May 16 | Jun 17 | Sep 04 | Mar 25 | Oct 01 |
| Halifax | May 09 (50%, 0 °C, 1981–2010) | Oct 17 (50%, 0 °C, 1981–2010) | Oct 11 | May 15 | Jun 12 | Sep 15 | Mar 20 | Nov 07 |
| Toronto | May 04 (50%, 0 °C, 1981–2010) | Oct 09 (50%, 0 °C, 1981–2010) | Oct 15 | Apr 29 | May 20 | Sep 24 | Mar 12 | Oct 30 |
| Vancouver | Mar 27 (50%, 0 °C, 1981–2010) | Nov 05 (50%, 0 °C, 1981–2010) | Oct 17 | Apr 20 | Jun 19 | Sep 07 | no snowmelt (mean stays above 0 °C): use fallback | Nov 26 |
| Winnipeg | May 24 (50%, 0 °C, 1981–2010) | Sep 22 (50%, 0 °C, 1981–2010) | Sep 27 | May 10 | May 26 | Sep 13 | Apr 03 | Oct 13 |
| Phoenix | frost in only 17.5% of years: use fallback | frost in only 17.5% of years: use fallback | never below 10 °C: use fallback | never below 10 °C: use fallback | Jan 19 | Dec 10 | no snowmelt: use fallback (last_frost) | no regular frost: use fallback |
| Miami | frost in only 0.0% of years: use fallback | frost in only 0.0% of years: use fallback | never below 10 °C: use fallback | never below 10 °C: use fallback | max at or above 20 °C all year: use fallback | max at or above 20 °C all year: use fallback | no snowmelt: use fallback (last_frost) | no regular frost: use fallback |
| Denver | May 05 (50%, 32 °F) | Oct 09 (50%, 32 °F) | Oct 18 | Apr 22 | May 05 | Oct 09 | not available: station has no snowfall normals (match a nearby station for this element) | Oct 30 |
| Minneapolis | Apr 23 (50%, 32 °F) | Oct 18 (50%, 32 °F) | Oct 14 | Apr 22 | May 12 | Sep 25 | Mar 12 | Nov 08 |
| Houston | Feb 13 (50%, 32 °F) | Dec 09 (50%, 32 °F) | never below 10 °C: use fallback | never below 10 °C: use fallback | Feb 16 | Dec 04 | no snowmelt: use fallback (last_frost) | Dec 30 |

Snowmelt here is the interim rule (normal mean rises above 0 °C); the build should use snow depth.

## 4. Official sources

Every address was opened on 2026-11-28. Where a page did not state the licence, years or resolution, I say so instead of guessing.

**Canadian Climate Normals 1991–2020 (station data)** (Environment and Climate Change Canada, CA)  
<https://climate.weather.gc.ca/climate_normals/index_e.html>  
Used for: heavy_snow, heating_season_start, heating_season_end, cooling_season_start, cooling_season_end, snowmelt. Resolution: weather station. Years: 1991–2020. Licence/terms: ECCC says information on the site "is considered public information and may be distributed or copied", with a byline requested (see eccc-data-quality).  
How we'd get it: Station pages reached through the site's own search form; the 1991–2020 pages show monthly temperature, rain, snow, precipitation and snow depth only.  
Note: The 1991–2020 pages I opened have no frost dates, threshold-day counts, humidex, humidity or wind rows.

**Climate Normals 1981–2010** (Environment and Climate Change Canada, CA)  
<https://open.canada.ca/data/en/dataset/746f9469-ab78-5dcc-b165-4b51e8ab8652>  
Used for: last_frost, first_frost, leaf_drop, hard_freeze, freeze_thaw, heavy_rain, high_humidity, extreme_heat, high_wind, humid_season_start. Resolution: weather station (stations with at least 15 years of data). Years: 1981–2010. Licence/terms: Open Government Licence – Canada.  
How we'd get it: Station pages (same search form, 1981–2010 tab) and the MSC GeoMet API collection "climate-normals" (https://api.weather.gc.ca/collections/climate-normals?f=html).  
Note: Has frost dates by probability, days above and below thresholds, days with humidex ≥ 30, relative humidity, vapour pressure and days with winds ≥ 52 km/h at principal stations.

**Technical documentation: Climate Normals** (Environment and Climate Change Canada, CA)  
<https://www.canada.ca/en/environment-climate-change/services/climate-change/canadian-centre-climate-services/display-download/technical-documentation-climate-normals.html>  
Used for: freeze_thaw, last_frost, first_frost. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: States that freezing occurs whenever temperatures fall to 0 °C or lower, and explains the frost-free period.

**Quality of Historical Climate Data (terms of use)** (Environment and Climate Change Canada, CA)  
<https://climate.weather.gc.ca/climate_data/data_quality_e.html>  
Used for: terms. Resolution: n/a. Years: n/a. Licence/terms: Public information; may be distributed or copied; byline acknowledging ECCC requested.  
How we'd get it: Read only.

**Daily and Hourly climate data (Display and download historical climate data)** (Environment and Climate Change Canada, CA)  
<https://www.canada.ca/en/environment-climate-change/services/climate-change/canadian-centre-climate-services/display-download/climate-data.html>  
Used for: hard_freeze, high_humidity, extreme_heat, heavy_rain, high_wind, humid_season_start. Resolution: weather station. Years: full period of record. Licence/terms: Conditions set by "the end-user licence for Environment and Climate Change Canada's data servers" (MSC open data readme).  
How we'd get it: MSC Datamart / GeoMet, described at https://eccc-msc.github.io/open-data/msc-data/climate_obs/readme_climateobs_en ; variables listed at https://www.canada.ca/en/environment-climate-change/services/climate-change/canadian-centre-climate-services/display-download/technical-documentation-hourly-data.html (dew point, relative humidity, wind, humidex).  
Note: Needed in the build to put Canada on 1991–2020 for counts the 1991–2020 normals pages do not show.

**Adjusted and Homogenized Canadian Climate Data – Daily Temperature and Precipitation (AHCCD)** (Environment and Climate Change Canada, CA)  
<https://open.canada.ca/data/en/dataset/d6813de6-b20a-46cc-8990-01862ae15c5f>  
Used for: hard_freeze, extreme_heat, heavy_rain. Resolution: more than 330 temperature and 460 precipitation locations. Years: entire period of observation. Licence/terms: Open Government Licence – Canada.  
How we'd get it: Open Government Portal download.  
Note: Optional cross-check; not needed if station daily data are used.

**Weather Impact Guides** (Environment and Climate Change Canada, CA)  
<https://www.canada.ca/en/services/environment/weather/severeweather/weather-alerts/weather-impact-guides.html>  
Used for: heavy_snow, heavy_rain, high_wind, extreme_heat. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Says the guides replace the former criteria for public weather alerts. The page gives impact levels, not numbers, so there is no current ECCC numeric warning threshold to borrow.

**How to use the Humidex** (Government of Canada (ECCC), CA)  
<https://www.canada.ca/en/services/environment/weather/severeweather/humidex.html>  
Used for: high_humidity. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Humidex 30–39: "some discomfort".

**Design Value Explorer** (Pacific Climate Impacts Consortium (University of Victoria), CA)  
<https://www.uvic.ca/pcic/data-analysis-tools/analysis-tools/design-value-explorer/index.php>  
Used for: high_wind, heavy_snow. Resolution: not stated on the page opened. Years: not stated on the page opened. Licence/terms: not stated on the page opened.  
How we'd get it: Web tool.  
Note: Page says it gives climatic design variables relevant to the National Building Code of Canada. Not a federal agency; the NRC page about it was behind a security check, so I did not cite it.

**Canadian Drought Monitor** (Agriculture and Agri-Food Canada, CA)  
<https://open.canada.ca/data/en/dataset/292646cd-619f-4200-afb1-8b2c52f984a2>  
Used for: drought. Resolution: national map (polygons). Years: monthly; AAFC lead agency since 2002. Licence/terms: Open Government Licence – Canada.  
How we'd get it: Open Government Portal (GeoJSON, shapefile, map services); overview at https://agriculture.canada.ca/en/agricultural-production/weather/canadian-drought-monitor

**Canadian Wildland Fire Information System data catalogue (Fire Weather Index; fire risk)** (Natural Resources Canada, CA)  
<https://cwfis.cfs.nrcan.gc.ca/en/catalogue>  
Used for: wildfire_risk, wildfire_season_start. Resolution: not stated on the page opened. Years: not stated on the page opened. Licence/terms: Open Government Licence – Canada (catalogue's "Data licences and use" link).  
How we'd get it: Catalogue download.  
Note: The older CWFIS fire-weather normals pages from search results now return 404, so I could not confirm a normals product, period or grid size.

**Flood Hazard Identification and Mapping Program** (Natural Resources Canada, CA)  
<https://natural-resources.canada.ca/science-data/science-research/flood-mapping/flood-hazard-identification-mapping-program>  
Used for: flood_prone. Resolution: varies by province and project. Years: 2021–2028 programme. Licence/terms: not stated on the page opened.  
How we'd get it: Maps come from provinces and territories.  
Note: Programme aims to complete flood hazard maps of higher-risk areas with provinces and territories; there is no single national flood map.

**Cross-Canada Survey of Radon Concentrations in Homes – Final Report** (Health Canada, CA)  
<https://www.canada.ca/en/health-canada/services/environmental-workplace-health/reports-publications/radiation/cross-canada-survey-radon-concentrations-homes-final-report-health-canada-2012.html>  
Used for: radon_zone. Resolution: 121 Health Regions. Years: 2-year survey (report 2012); page also cites a 2024 survey. Licence/terms: not stated on the page opened.  
How we'd get it: Report tables.  
Note: 6.9% of Canadians lived above 200 Bq/m³; 54 of 121 Health Regions had 10% or more homes above the guideline.

**NTP Dashboard and 1980–2023 tornado data set** (Northern Tornadoes Project (Western University, with ECCC), CA)  
<https://www.uwo.ca/ntp/blog/2024/new_19802023_tornado_data_set_and_advanced_dashboard.html>  
Used for: tornado_prone. Resolution: individual tornado tracks. Years: 1980–2023 (dashboard from 2017). Licence/terms: not stated on the page opened.  
How we'd get it: Open Data portal described at https://www.uwo.ca/ntp/faqs/where_can_i_find_canadian_tornado_data_and_information.html  
Note: University-run, ECCC partner. NTP says the original ECCC 1980–2009 tornado database is now essentially obsolete.

**2021 Census – Boundary files (includes Census Forward Sortation Areas)** (Statistics Canada, CA)  
<https://open.canada.ca/data/dataset/ef70dc3b-1069-4037-9bce-61f47e628a1d>  
Used for: matching. Resolution: forward sortation area polygons. Years: 2021 Census. Licence/terms: Open Government Licence – Canada.  
How we'd get it: Open Government Portal download.  
Note: Statistics Canada's own catalogue pages showed a security check, so I used the portal record. Polygons only: centroids and elevation must be computed.

**U.S. Climate Normals 1991–2020 (annual/seasonal, monthly, daily, hourly)** (NOAA National Centers for Environmental Information, US)  
<https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals>  
Used for: last_frost, first_frost, hard_freeze, heavy_snow, freeze_thaw, heavy_rain, extreme_heat, heating_season_start, heating_season_end, cooling_season_start, cooling_season_end, snowmelt, leaf_drop, high_humidity. Resolution: weather station (Quick Access covers more than 15,000 stations). Years: 1991–2020 (also 2006–2020). Licence/terms: not stated on the page opened.  
How we'd get it: Bulk CSV by station and by variable in NCEI web folders (e.g. https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/); Quick Access tool at https://www.ncei.noaa.gov/access/us-climate-normals/  
Note: Field meanings from https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/doc/Readme_By-Variable_By-Station_Normals_Files.txt : GRTH/LSTH mean ≥ / ≤; PRBOCC is the probability of a given minimum or lower; WMO files give days ≥ 25/30/35/40 °C. Hourly normals include dew point, heat index and wind.

**Global Historical Climatology Network – Daily (station list and data)** (NOAA National Centers for Environmental Information, US)  
<https://www.ncei.noaa.gov/pub/data/ghcn/daily/readme.txt>  
Used for: matching, high_wind, high_humidity, humid_season_start. Resolution: weather station. Years: period of record. Licence/terms: not stated on the page opened.  
How we'd get it: ghcnd-stations.txt gives latitude, longitude and elevation (metres) for every station.

**Freeze and Frost Dates** (NOAA National Weather Service (Omaha/Valley office), US)  
<https://www.weather.gov/oax/freeze>  
Used for: hard_freeze. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: "Hard freeze occurs when the temperature reaches 28°-or-lower for at least a few hours."

**Frost-Freeze Climatology/Information** (NOAA National Weather Service (Charleston, WV office), US)  
<https://www.weather.gov/rlx/frost-freeze-information>  
Used for: hard_freeze. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Hard Freeze Warning was for 28 °F or less during the growing season; since fall 2024 Hard Freeze products are folded into the Freeze Warning.

**Product Issuance Criteria** (NOAA National Weather Service (Charleston, WV office), US)  
<https://www.weather.gov/rlx/criteria>  
Used for: high_wind, heavy_snow. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Wind Advisory: sustained 30–39 mph or gusts 46–57 mph; High Wind Warning: sustained ≥ 40 mph for an hour or gusts ≥ 58 mph; Winter Storm Warning: 4–6 in or more of snow.

**Climate Zones (Building America)** (U.S. Department of Energy, US)  
<https://www.energy.gov/eere/buildings/climate-zones>  
Used for: high_humidity. Resolution: n/a. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Hot-humid: more than 20 in (50 cm) of yearly precipitation and wet-bulb ≥ 67 °F for 3,000+ hours or ≥ 73 °F for 1,500+ hours in the warmest six months.

**National Risk Index (NRI) Data** (FEMA (Department of Homeland Security), US)  
<https://catalog.data.gov/dataset/national-risk-index-nri-data>  
Used for: high_wind, hail_prone, tornado_prone, hurricane_prone, wildfire_risk, flood_prone, drought. Resolution: county and census tract. Years: dataset last updated 2025-07-01. Licence/terms: https://www.usa.gov/government-works (as listed on data.gov).  
How we'd get it: Download linked from the data.gov record.  
Note: Covers 18 natural hazards. FEMA's own NRI pages (hazards.fema.gov) did not open for me, so I cite the data.gov record only.

**National Flood Hazard Layer** (FEMA (Department of Homeland Security), US)  
<https://catalog.data.gov/dataset/national-flood-hazard-layer>  
Used for: flood_prone. Resolution: parcel-level flood zones. Years: dataset last updated 2025-04-01. Licence/terms: https://www.usa.gov/government-works (as listed on data.gov).  
How we'd get it: Access through FEMA's Map Service Center (https://msc.fema.gov/nfhl, as listed on data.gov).  
Note: Address-level; a 5-digit ZIP or 3-character FSA is too coarse to say a home is in a flood zone.

**Severe Weather GIS (SVRGIS): tornado, hail and wind reports** (NOAA Storm Prediction Center, US)  
<https://www.spc.noaa.gov/gis/svrgis/>  
Used for: tornado_prone, hail_prone, high_wind, hail_season_start. Resolution: individual reports (points and paths). Years: tornadoes 1950–2025; hail and wind 1955–2025. Licence/terms: not stated on the page opened.  
How we'd get it: Shapefile download.

**Atlantic hurricane database (HURDAT2)** (NOAA National Hurricane Center, US/CA)  
<https://www.nhc.noaa.gov/data/>  
Used for: hurricane_prone. Resolution: six-hourly storm positions. Years: Atlantic 1851–2025. Licence/terms: not stated on the page opened.  
How we'd get it: Text file download.  
Note: Covers the whole Atlantic basin, so it also serves Atlantic Canada.

**Tropical Cyclone Climatology** (NOAA National Hurricane Center, US/CA)  
<https://www.nhc.noaa.gov/climo/?text=>  
Used for: hurricane_season_start. Resolution: basin. Years: n/a. Licence/terms: not stated on the page opened.  
How we'd get it: Read only.  
Note: Official Atlantic season: June 1 to November 30.

**Wildfire Risk to Communities: spatial datasets (RDS-2020-0016, 2nd edition; RDS-2020-0060)** (USDA Forest Service, US)  
<https://www.fs.usda.gov/rds/archive/catalog/RDS-2020-0016>  
Used for: wildfire_risk. Resolution: raster (community, county and state summaries in RDS-2020-0060). Years: not stated on the page opened. Licence/terms: not stated on the page opened.  
How we'd get it: Research Data Archive download; metadata at https://www.fs.usda.gov/rds/archive/products/RDS-2020-0060/_metadata_RDS-2020-0060.html  
Note: Includes Risk to Potential Structures ("Risk to Homes"). wildfirerisk.org blocked my browser, so I did not cite it.

**Comprehensive Statistics** (U.S. Drought Monitor (National Drought Mitigation Center with NOAA and USDA), US)  
<https://droughtmonitor.unl.edu/DmData/DataDownload/ComprehensiveStatistics.aspx>  
Used for: drought. Resolution: county (also state, national, urban areas). Years: weekly. Licence/terms: not stated on the page opened.  
How we'd get it: Download or REST services.

**EPA Map of Radon Zones** (U.S. Environmental Protection Agency, US)  
<https://www.epa.gov/radon/epa-map-radon-zones-0>  
Used for: radon_zone. Resolution: county, three zones. Years: developed 1993. Licence/terms: not stated on the page opened.  
How we'd get it: Table on the page (searchable by county or state).  
Note: EPA says the map should not be used to decide whether a home should be tested, and elevated radon has been found in all three zones.

**2024 Gazetteer Files: ZIP Code Tabulation Areas** (U.S. Census Bureau, US)  
<https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2024.html>  
Used for: matching. Resolution: ZIP Code Tabulation Area. Years: based on 2020 Census blocks. Licence/terms: not stated on the page opened.  
How we'd get it: Single file download (about 1 MB).  
Note: Gives an internal point for each ZCTA. ZCTAs are not the same as USPS ZIP codes; PO-box-only and new ZIPs have no ZCTA.

### Source for each flag and date, by country

| Flag or date | Canada | US |
|---|---|---|
| hard_freeze | Climate Normals 1981–2010; Daily and Hourly climate data; Adjusted and Homogenized Canadian Climate Data – Daily Temperature and Precipitation | U.S. Climate Normals 1991–2020; Freeze and Frost Dates; Frost-Freeze Climatology/Information |
| heavy_snow | Canadian Climate Normals 1991–2020; Weather Impact Guides; Design Value Explorer | U.S. Climate Normals 1991–2020; Product Issuance Criteria |
| freeze_thaw | Climate Normals 1981–2010; Technical documentation: Climate Normals | U.S. Climate Normals 1991–2020 |
| ice_dam_risk | derived | derived |
| heavy_rain | Climate Normals 1981–2010; Daily and Hourly climate data; Adjusted and Homogenized Canadian Climate Data – Daily Temperature and Precipitation; Weather Impact Guides | U.S. Climate Normals 1991–2020 |
| high_humidity | Climate Normals 1981–2010; Daily and Hourly climate data; How to use the Humidex | U.S. Climate Normals 1991–2020; Global Historical Climatology Network – Daily; Climate Zones |
| flood_prone | Flood Hazard Identification and Mapping Program | National Risk Index; National Flood Hazard Layer |
| hail_prone | gap | National Risk Index; Severe Weather GIS |
| hurricane_prone | Atlantic hurricane database | National Risk Index; Atlantic hurricane database |
| high_wind | Climate Normals 1981–2010; Daily and Hourly climate data; Weather Impact Guides; Design Value Explorer | Global Historical Climatology Network – Daily; Product Issuance Criteria; National Risk Index; Severe Weather GIS |
| tornado_prone | NTP Dashboard and 1980–2023 tornado data set | National Risk Index; Severe Weather GIS |
| extreme_heat | Climate Normals 1981–2010; Daily and Hourly climate data; Adjusted and Homogenized Canadian Climate Data – Daily Temperature and Precipitation; Weather Impact Guides | U.S. Climate Normals 1991–2020 |
| drought | Canadian Drought Monitor | National Risk Index; Comprehensive Statistics |
| wildfire_risk | Canadian Wildland Fire Information System data catalogue | National Risk Index; Wildfire Risk to Communities: spatial datasets |
| termite_zone | gap | gap |
| radon_zone | Cross-Canada Survey of Radon Concentrations in Homes – Final Report | EPA Map of Radon Zones |
| last_frost | Climate Normals 1981–2010; Technical documentation: Climate Normals | U.S. Climate Normals 1991–2020 |
| first_frost | Climate Normals 1981–2010; Technical documentation: Climate Normals | U.S. Climate Normals 1991–2020 |
| heating_season_start | Canadian Climate Normals 1991–2020 | U.S. Climate Normals 1991–2020 |
| heating_season_end | Canadian Climate Normals 1991–2020 | U.S. Climate Normals 1991–2020 |
| cooling_season_start | Canadian Climate Normals 1991–2020 | U.S. Climate Normals 1991–2020 |
| cooling_season_end | Canadian Climate Normals 1991–2020 | U.S. Climate Normals 1991–2020 |
| snowmelt | Canadian Climate Normals 1991–2020 | U.S. Climate Normals 1991–2020 |
| leaf_drop | Climate Normals 1981–2010 | U.S. Climate Normals 1991–2020 |
| humid_season_start | Climate Normals 1981–2010; Daily and Hourly climate data | Global Historical Climatology Network – Daily |
| hail_season_start | gap | Severe Weather GIS |
| hurricane_season_start | Tropical Cyclone Climatology | Tropical Cyclone Climatology |
| wildfire_season_start | Canadian Wildland Fire Information System data catalogue | gap |

Seen in search results but not cited (could not open, or only in news articles): hazards.fema.gov NRI pages (did not open); Statistics Canada catalogue pages (security check); wildfirerisk.org (blocked); CWFIS fire-weather normals pages (404); Canadian Hurricane Centre climatology pages (404); NRC Design Value Explorer story (security check); NOAA AOML hurricane outlook (403); climatedata.ca freeze-thaw definition (page content did not load); NWS dew-point comfort bands (only in news articles); old ECCC numeric warning criteria (archived; replaced by Impact Guides).

## 5. Gaps and safest fallbacks

**Canadian threshold counts** (CA). The 1991–2020 ECCC normals pages show only monthly temperature, rain, snow, precipitation and snow depth. Frost dates, days above or below thresholds, humidex, humidity and wind are only on the 1981–2010 pages, so Canada and the US would be on different 30-year periods.  
Fallback: Recommend computing the Canadian counts from ECCC daily and hourly data for 1991–2020 in the build. Until then, use 1981–2010 and label it.

**Missing elements at a station** (both). Denver International and Phoenix Sky Harbor have no snowfall normals; Winnipeg Richardson has no wind-day rows; many smaller stations lack humidex and wind.  
Fallback: Match each element separately to the nearest station that has it (see matching), never fill with a guess.

**Humidity (US)** (US). NCEI normals have no humidex or humid-day count; only hourly dew point normals at first-order stations.  
Fallback: Compute humidex days from NCEI hourly observations in the build. high_humidity only hides tasks as one option in an OR with heavy_rain (humid-season-humidity-check is safety), so treat unknown as applies for those two tasks.

**High wind (US)** (US). NCEI normals have no wind-day counts. ASCE 7 design wind maps were not searched in this step.  
Fallback: Count days from hourly observations, or use FEMA NRI (strong-wind rating to be confirmed). high_wind only hides wind-warning-actions (requires high_wind OR hurricane_prone OR tornado_prone); treat unknown as applies for that task.

**Flooding** (both). Flood zones are address-level. A ZIP or FSA mixes flood and non-flood streets. Canada has no national flood map; provinces and municipalities map different areas to different standards (FHIMP is still filling this in to 2028).  
Fallback: Never set flood_prone to false from postal data. Ask the buyer at intake ("Is your home in or near a mapped flood area, or has it flooded before?"), and show flood-season-prep (safety) unless they say no. US: FEMA NRI may help raise the default (its flood ratings still need checking).

**Termites** (both). No federal termite dataset found in either country. Search results for the IRC termite map pointed to private companies and conflicting figure numbers; I opened none of them. Canadian provincial and municipal termite areas were not searched in this step.  
Fallback: termite_zone requires 2 tasks (neither safety) and boosts 8. Proposal: leave it false until a source is chosen, and say so; or ask the buyer. Decision needed.

**Hail (Canada)** (CA). No national Canadian hail dataset opened in this step. The old project used ECCC 1981–2010 "days with hail" (principal stations only), which I did not check.  
Fallback: hail_prone requires 2 tasks (neither safety). Check the ECCC hail normals in the build; where missing, leave false.

**Hurricanes (Canada)** (CA). The Canadian Hurricane Centre climatology pages from search results return "page not found".  
Fallback: Use NHC HURDAT2 tracks, which cover Atlantic Canada. hurricane-season-prep (safety) requires hurricane_prone; where storm-track density is borderline, treat as applies.

**Wildfire (Canada)** (CA). The CWFIS fire-weather normals pages now return 404; the catalogue lists Fire Weather Index data and fire-risk data, but I could not confirm a normals product, period or resolution.  
Fallback: wildfire-defensible-space and wildfire-smoke-actions are safety and require wildfire_risk. Where data are unclear, treat as applies, and offer the buyer a yes/no at intake.

**Radon** (both). EPA says its county map should not decide whether a home is tested, and elevated radon is found in all three zones. Health Canada found high-radon areas across the country; data are by Health Region, which does not line up with FSAs.  
Fallback: radon_zone is boost-only (2 tasks, both safety). Proposal: set radon_zone true everywhere so radon testing always gets the higher priority, matching the locked flag note that both agencies recommend testing every home.

**Postal geography** (both). FSA boundary files and ZCTA files give polygons or internal points but no elevation. ZCTAs do not cover PO-box-only or new ZIPs. Some rural FSAs cover very large areas with very different climates.  
Fallback: Get a population-weighted point for each FSA and ZCTA (2021 dissemination blocks / 2020 census blocks), take elevation from a national elevation model (not yet researched), and map unmatched ZIPs to the nearest ZCTA with a "low confidence" mark that turns on the safety defaults above.

**Frost-free and no-heating places** (US). last_frost and first_frost anchor 75 task timings; in places like Miami and Phoenix there is no regular frost, and the heating rule never triggers in Phoenix, Miami or Houston.  
Fallback: Calendar fallbacks proposed in the dates section; decision needed. Tasks stay in the guide; only their dates move.

## 6. Matching postal codes and ZIPs to stations

1. Point for each postal unit: Canada, the population-weighted centre of each 2021 Census forward sortation area; US, the 2024 Gazetteer internal point of each ZCTA (population-weighted if we use census-block populations). Very large FSAs get extra checks (see spot-checks).
2. Candidate stations: ECCC normals stations (1991–2020, plus 1981–2010 for elements only found there) and NCEI 1991–2020 normals stations. Coordinates and elevation come from the station pages and ghcnd-stations.txt.
3. Per element, not per place: for each element (frost dates, snowfall, humidex days, wind days, etc.) pick the nearest station that has that element with an acceptable completeness code (ECCC codes A–C; NCEI completeness flags).
4. Distance and elevation limits (proposal): nearest within 50 km and within 150 m of elevation of the postal point; widen to 100 km and 300 m if none. The 150 m figure is my proposal (roughly 1 °C of temperature at a typical lapse rate; not checked against a source in this step). No official agency limit found; decision needed.
5. Mountains and coasts: never cross a major ridge or move from coast to inland for temperature elements if a same-side station exists within the wider limit (flag by large elevation difference or by crossing a coastline distance threshold).
6. No good station: mark the place "low confidence". Any flag that a safety task requires (alone or as one option in an OR; see section 2) defaults to applies; other flags default to not applies. Dates use the nearest station beyond the limit, labelled as approximate.
7. Spot-checks: (1) the 10 places in this report must reproduce the station values above; (2) random sample of 50 FSAs and 50 ZCTAs per country, checked by hand against the station map; (3) every FSA/ZCTA where elevation difference > 300 m or distance > 100 km listed for review; (4) compare flag results across neighbouring FSAs/ZIPs and list any isolated "island" result; (5) check known cases: Banff vs Calgary (elevation), Whistler vs Vancouver, Denver vs Boulder foothills, Flagstaff vs Phoenix.

## 7. Temperatures in task text

No temperatures appear in any task title, why, how, how_short or condo_note text, or in any source claim, paraphrase or note (scan of all 170 tasks).

Proposed validator check: Add to scripts/validate.mjs: find every number followed by °C or °F (also "degrees Celsius/Fahrenheit"). Each Celsius value must have a Fahrenheit value in the same sentence, and the reverse. For each pair, require |C − (F − 32) × 5/9| ≤ 1. Report the task id and field for any unpaired or mismatched value as an error. Where a source gives both values, the text must use the source's numbers.

- "−2 °C (28 °F)" passes (28 °F = −2.2 °C)
- "30 °C (86 °F)" passes
- "0 °C (30 °F)" fails (30 °F = −1.1 °C, off by 1.1)
- "18 °C" alone fails (no Fahrenheit value)

## 8. Decisions needed

1. Canadian period: put Canada on 1991–2020 by computing threshold counts from ECCC daily/hourly data (recommended), or accept 1981–2010 normals for those counts?
2. hard_freeze: "at least half of years reach −2 °C / 28 °F" (recommended; Houston yes, Phoenix and Miami no, so pipe-freeze-warning is hidden in Phoenix and Miami), or the old January-minimum ≤ −5 °C rule (which would also hide it in Vancouver and Houston)?
3. The other numbers (heavy_snow ≥ 100 cm, freeze_thaw ≥ 60 days, heavy_rain ≥ 5 days of 25 mm, extreme_heat ≥ 10 days at 30 °C, high_humidity ≥ 20 humidex-30 days) are old-project numbers with no official basis, never calibrated beyond Calgary. Section 3b shows which safety tasks they hide in the 10 places (for example extreme-heat-prep in Calgary, Halifax and Vancouver; the snow-vent and roof-snow tasks in Vancouver). Accept them, or lower the bar for flags that hide safety tasks?
4. high_wind: Proposal A (ECCC wind-day normals, plus counts from US hourly data) or Proposal B (NBC design wind pressures in Canada, FEMA National Risk Index strong wind in the US)?
5. Fallback dates for frost-free and no-heating places (1 March, 1 December, 1 November, 1 April and 1 May as proposed), or another rule?
6. cooling_season_start: keep "max reaches 20 °C" everywhere (gives Phoenix January 19), or use a warmer threshold in hot places?
7. Station matching limits: 50 km and 150 m, widening to 100 km and 300 m?
8. flood_prone: ask the buyer at intake and default to showing flood-season-prep, as proposed?
9. radon_zone: true everywhere (proposed), or follow EPA zone 1 and Health Canada regions?
10. termite_zone: leave false until a source is chosen, or ask the buyer?

## Note on files read

To read official values for the five US sample stations I opened their NCEI by-station files: the annual/seasonal CSVs (about 65–77 KB each) and the hourly-normals CSVs (about 6 MB each, 32 MB in total) to get dew point and wind. They were saved only in my scratch folder, never in the repo, and the hourly files are deleted. Nothing else was downloaded.
