# Climate summary coverage

The full build streams raw data. It downloads one station or file, computes the summary below, deletes the raw file, then moves to the next one. These summaries are all that's kept, so cut-offs can change later without downloading again, but **only within the levels listed here**. If a cut-off or measure falls outside them, I'll say so before rebuilding, because it would need the raw data again.

The period is 1991–2020 unless noted. Every count is stored **per year**, together with the number of valid days that year, so the completeness rule (90% of days, 20 years) and any "share of years" rule can be recomputed.

## Daily station data (ECCC daily in Canada; GHCN-Daily in the US)

| Measure | Levels kept (per year) |
|---|---|
| Days with minimum at or below | 0, −1, −2, −5, −10, −20, −30 °C |
| Days with maximum at or below | 0 °C |
| Freeze-thaw days (max > 0 °C and min at or below the level) | 0, −1, −2 °C |
| Days with maximum at or above | 20, 25, 27, 29, 30, 32, 35, 38 °C |
| Days with precipitation at or above | 1, 5, 10, 25, 50, 75, 100 mm |
| Days with rain at or above | 10, 25, 50 mm (Canada only; GHCN has no separate rain) |
| Days with snowfall at or above | 1, 2, 5, 10, 15, 25, 50 cm |
| Days with snow on the ground at or above | 1, 5, 10, 25, 50 cm |
| Totals | annual precipitation (mm); annual snowfall (cm); annual rain (mm, Canada only) |
| Frost dates by year | last spring day and first fall day with a minimum at or below 0, −2 and −5 °C (spring = Jan 1 to Jul 31, fall = Aug 1 to Dec 31), or "none" |
| Monthly means by year | mean daily maximum, minimum and (max + min) / 2 for each month, with the number of valid days |
| Snow depth by day of year | the 30-year average snow depth for each day of the year (one 365-value series per station) |

## Hourly station data (ECCC hourly in Canada; NOAA Global Hourly in the US)

May to September only. Every count is kept per year **and per month**, with valid days (days with at least 20 hourly readings).

| Measure | Levels kept |
|---|---|
| Days whose highest dew point reaches | 14, 16, 18, 20, 22 °C |
| Days whose highest humidex reaches | 25, 30, 35, 40 |

Both countries count only hours at 20 °C or warmer. In Canada the dew point is worked back from ECCC humidex, which ECCC reports only at 20 °C or warmer and humidex 25 or more. That rule covers every dew-point level above for those hours.

## Other sources, kept as compact summaries

| Source | What is kept |
|---|---|
| NOAA NCEI 1991–2020 normals (US) | the two archive files are kept whole (84 MB; see below) |
| AAFC Canadian Drought Monitor | the monthly class (−1 none, 0–4 D0–D4, 5 not analysed) at every FSA point, November 2002 to December 2025 |
| U.S. Drought Monitor | per county: weeks in the period, and weeks with at least 10, 25, 50 and 75% of the county at D0, D1, D2, D3 and D4 or worse (2000–2025) |
| FEMA National Risk Index | per ZCTA point: tract ID, NRI version, and the risk rating and risk score for strong wind, hurricane, tornado, hail, wildfire, drought, riverine flooding, coastal flooding, heat wave, cold wave and winter weather |
| Forest Service Wildfire Risk to Communities | per ZCTA point: the Risk to Homes value, plus the state and national percentile tables (Supplements file, kept whole) |
| NRCan fire points (CNFDB) | kept whole for 1991–2020 (point data), so the distance and size can change |
| NOAA HURDAT2 | kept whole (6.8 MB), so the radius, wind level and count can change |
| NBC 2020 Table C-2 | the extracted table (all columns, 1-in-10 and 1-in-50 wind, snow loads) plus your PDF |
| ECCC 1981–2010 normals, days with hail | annual and monthly values for every station that has them |
| Point elevations and station lists | kept whole |

## Not covered (would need raw data again)

- Thresholds between or beyond the levels above (for example, days at or above 31 °C, or snowfall of 7 cm).
- Daily data before 1991 or after 2020.
- Hourly measures other than dew point and humidex (wind, relative humidity, visibility), and hourly data for October to April.
- Multi-day spells (for example, 3 days in a row above 30 °C).
- Any change to the US drought rule that needs the weekly series itself (for example, consecutive weeks).
