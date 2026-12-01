# Five Texas places with 1 March / 1 December frost dates: checked, no change

Checked 2026-12-01 at Dapo's request (Step 9 report, open item 4). No downloads: everything below comes from the NCEI 1991–2020 normals archive the climate build already keeps (`~/home-guide-climate-raw/full/keep/ncei_normals_annualseasonal.tar.gz`). **Result: the dates are real station data, not the old backups, so nothing was changed.**

## The five places

| ZIP | Point | Last frost | First frost | First frost (fall prep) | Where the dates come from |
|---|---|---|---|---|---|
| 78132 | 29.76 N, 98.19 W, 296 m | Mar 1 | Dec 1 | Nov 28 | Canyon Dam, TX (NCEI USC00411429), 11.3 km away |
| 78133 | 29.88 N, 98.25 W, 297 m | Mar 1 | Dec 1 | Nov 28 | Canyon Dam, 6.0 km away |
| 78623 | 29.96 N, 98.22 W, 321 m | Mar 1 | Dec 1 | Nov 28 | Canyon Dam, 10.7 km away |
| 78070 | 29.89 N, 98.41 W, 328 m | Mar 1 | Dec 1 | Nov 28 | Borrowed from 78133 (15 km): no frost data at its own stations (Step 8 frost estimate rule) |
| 78676 | 30.04 N, 98.16 W, 327 m | Mar 1 | Dec 1 | Nov 28 | Borrowed from 78623 (11 km), same rule |

## What looked wrong, and what the source says

These five places matched the old backup dates exactly, so they looked like backups. They aren't.

**The source.** NOAA NCEI U.S. Climate Normals 1991–2020, annual/seasonal file for Canyon Dam, TX (USC00411429; 29.8608 N, 98.1958 W, 304.8 m), the same file the build read. NCEI's per-station copy is listed at https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/.

| Field | Value |
|---|---|
| ANN-TMIN-PRBLST-T32FP50 (50% chance of a later spring 32 °F) | **03/01** |
| ANN-TMIN-PRBFST-T32FP50 (50% chance of an earlier fall 32 °F) | **12/01** |
| ANN-TMIN-PRBOCC-LSTH032 (years with a 32 °F) | 100% |
| Years of data, completeness flag | 25 years, flag S (standard) |

**The values hang together:**
- Spring: the 40% and 60% dates are 03/04 and 02/25.
- Fall: the 40% and 60% dates are 11/28 and 12/05.
- The 50% growing season is 276 days, which is 1 March to 1 December.

So the dates fall on the 1st by chance, not because of a fallback.

**Nearby NCEI stations agree.** Within 45 km, last frost runs Feb 21 to Mar 20 and first frost Nov 10 to Dec 5:

| Station | Distance | Elevation | Last frost | First frost |
|---|---|---|---|---|
| Canyon Dam (used) | 0 km | 305 m | Mar 1 | Dec 1 |
| New Braunfels | 22.6 km | 220 m | Mar 8 | Nov 18 |
| New Braunfels WFO | 23.7 km | 191 m | Feb 25 | Nov 25 |
| Austin San Antonio | 23.8 km | 193 m | Mar 1 | Nov 26 |
| San Marcos | 23.9 km | 203 m | Feb 28 | Nov 29 |
| Blanco | 33.5 km | 399 m | Mar 20 | Nov 10 |
| Randolph AFB | 36.0 km | 232 m | Feb 21 | Dec 5 |
| San Antonio Intl AP | 44.9 km | 241 m | Feb 26 | Nov 28 |

Canyon Dam's first frost is on the late side, probably because Canyon Lake is next to it. That's a guess; the source doesn't say. Under our rules (real station data first, the nearest station within the matching limits), Canyon Dam stays.

## One date that is a fixed rule

`leaf_drop` is Dec 1 in all five places. It isn't a frost backup. The leaf-drop rule (first frost + 21 days) gives Dec 22, which is past the 15 December cap Dapo set in Step 7b. Capped dates use the fixed Dec 1. Nothing to change unless you want a different cap.

## Changes

None to the lookup or the climate scripts. The Step 9 report's open item 4 is marked closed.
