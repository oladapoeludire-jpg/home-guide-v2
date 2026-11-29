# Climate Step 8 fixes: results

Applied with `scripts/climate/full/fix_step8.py`, an overlay on the build checkpoints (the checkpoints are unchanged). Tables below are printed by `scripts/climate/full/report_step8b.py`. Downloads for these fixes: 135 MB, all within the 0.5 GB limit (US daily records for the recent-frost rule and Canadian stations for the frost estimates).

**Decision 2 (population-weighted points for very large FSAs) is not done.** The official source, the Statistics Canada 2021 Geographic Attribute File ([Open Government Portal record](https://open.canada.ca/data/en/dataset/1b3653d7-a48e-4001-8046-e6964bebe286), Open Government Licence – Canada), downloads from a Statistics Canada page that shows a "Verify you are human" check, and I won't try to get past it. X0A, X1A and the other northern FSAs below still use their area centroids, so their frost estimates will change once the points move.

## 1. Frost dates in places without usable frost data

Places fixed: **479**, not 394. The 394 had no frost data at all. Another 85 (all US) had a hard-freeze flag but still got the frost-free fallback, because their stations have frost in every month and so no 50% date. Your rule ("never the fallback where the hard-freeze flag applies") covers them. Fairbanks and Aspen are in this group.

How each was filled:

- 277 from the nearest postal code with real (calculated) frost dates, within 100 km and 300 m of elevation. I read "neighbouring" as within the build's widest matching distance, 100 km.
- 193 from the nearest station with real 50% frost dates and within 300 m of elevation (US: NCEI normals stations; Canada: ECCC daily stations whose record can reach 20 years, summarised the same way as the build). 101 of these stations are 100–300 km away and 92 are more than 300 km away.
- **9 found nothing within 300 m of elevation.** Their frost dates are now "unknown" (`????` in the lookup), not 1 March / 1 December. All are mountain points: 80420, 80438, 80444, 81211 and 81612 (Colorado, points at 3,800–4,030 m), and V0B, V0C, V1A and V1R (BC, points at 1,760–2,100 m). Near the BC points, the stations within 300 m of elevation that have a long enough record are mostly fire lookouts. Those are staffed in summer, so they don't give complete years. See decisions needed.

Only real build dates are borrowed, so an estimate never comes from another estimate. Leaf drop and the snowmelt fallback were recalculated from the new dates. In the lookup, these entries end in `e` (estimated), and the provenance file names the postal code or station, distance and elevation difference for each.

## 2. Spot-check

Rural FSAs in the estimated set: 29; picked: A0K, B0C, G0G, J0M, L0B, N0K, P0L, R0A, T0H, V0B

| Place | Point (lat, lon, elev) | Frost before | Frost now (last / first) | First frost for fall prep | How | Freeze | Heat |
|---|---|---|---|---|---|---|---|
| 99701 | 67.3758, -149.728, 1171 m | 03-01 / 12-01 | 06-04 / 09-01 | 09-01 | estimated: station USC00506147 NABESNA, AK US (637 km, -281 m) | yes | ? |
| 81611 | 39.1582, -106.6686, 3547 m | 03-01 / 12-01 | 06-16 / 09-09 | 09-09 | estimated: borrowed from 80440 (53 km, -212 m) | yes | · |
| X1A | 63.9477, -112.432, 466 m | 03-01 / 12-01 | 05-24 / 09-21 | 09-13 | estimated: station 2204100 YELLOWKNIFE A (193 km, -260 m) | ? | ? |
| X0A | 74.0502, -80.8135, none m | 03-01 / 12-01 | 07-11 / 08-23 | 08-23 | estimated: station 2403201 POND INLET A (176 km, elevation of the place unknown) | ? | ? |
| A0K | 52.0786, -57.2057, 356 m | 03-01 / 12-01 | 06-05 / 09-25 | 09-25 | estimated: station 8403097 ROCKY HARBOUR CS (283 km, -288 m) | ? | ? |
| B0C | 46.6398, -60.547, 372 m | 03-01 / 12-01 | 05-25 / 10-17 | 10-17 | estimated: borrowed from B1P (67 km, -280 m) | ? | ? |
| G0G | 51.3866, -63.6121, 463 m | 03-01 / 12-01 | 06-09 / 09-18 | 09-18 | estimated: station 8501130 CHURCHILL FALLS (244 km, -24 m) | ? | ? |
| J0M | 58.6379, -73.9833, 259 m | 03-01 / 12-01 | 06-14 / 09-10 | 09-06 | estimated: station 7113534 KUUJJUAQ A (330 km, -219 m) | ? | ? |
| L0B | 44.0712, -78.7561, 312 m | 03-01 / 12-01 | 04-29 / 10-14 | 10-14 | estimated: borrowed from L1C (13 km, -139 m) | ? | ? |
| N0K | 43.5012, -81.1631, 347 m | 03-01 / 12-01 | 04-30 / 10-15 | 10-15 | estimated: borrowed from N4Z (21 km, +17 m) | ? | ? |
| P0L | 50.4356, -82.6857, 104 m | 03-01 / 12-01 | 06-05 / 09-17 | 09-17 | estimated: station 6073975 KAPUSKASING A (115 km, +122 m) | ? | ? |
| R0A | 49.2547, -96.4585, 308 m | 03-01 / 12-01 | 05-08 / 09-30 | 09-30 | estimated: borrowed from 56735 (40 km, -6 m) | ? | ? |
| T0H | 57.5597, -116.7541, 417 m | 03-01 / 12-01 | 05-31 / 09-05 | 09-01 | estimated: station 3073146 HIGH LEVEL A (120 km, -79 m) | ? | ? |
| V0B | 49.6956, -115.5253, 2097 m | 03-01 / 12-01 | unknown / unknown | unknown | unknown: no neighbour or station with real frost dates within 300 m of elevation | ? | ? |

Town stations for comparison (NCEI 1991–2020 normals, 50% dates at 0 °C):

- 99701: FAIRBANKS INTL AP, AK US (132 m): 05-13 / 09-13
- 81611: ASPEN 1SW, CO US (2492 m): 06-02 / 09-23

What this shows:

- **Fairbanks (99701) and Aspen (81611) are still doubtful, because of where their points sit, not because of the frost rule.** The Census internal point for ZIP 99701 is at 67.4° N and 1,171 m in the Brooks Range, about 290 km north of Fairbanks. The nearest station within 300 m of that elevation is Nabesna, 637 km away. ZIP 81611's point is at 3,547 m, about 1,100 m above the town. Both estimates are later in spring and earlier in fall than the town stations. **Large US ZIPs have the same problem as large FSAs.** Decision 2 covers only FSAs, so I haven't changed any US points.
- Yellowknife (X1A) now uses Yellowknife A, which matches the city even though the FSA centroid is 193 km away.
- Iqaluit (X0A) uses Pond Inlet, nearest to its Arctic-islands centroid. It will change when decision 2 is done.
- The rural FSAs got dates from nearby postal codes or from stations 115–330 km away. V0B (point at 2,097 m) is one of the 9 unknowns.
- The other flags for these places (hard freeze, snow and so on) are still unknown, because no station near them has the data. Your decision covered frost dates only. Unknown still counts as applying for safety tasks.

## 3. US extreme heat from NCEI normals

Where the daily stations gave no answer, the build now takes the first NCEI 1991–2020 normals station, in the usual matching order, that reports the average number of days with a maximum at or above 90 °F (32.2 °C). The cut-off was set by code against the 4,007 stations that have both measures:

- 0.1 days a year or more: the daily data agreed it was "yes" every time (3,942 stations). It missed 31 stations where the daily data said yes.
- 0 days a year: the stations split 34 "no" and 31 "yes", so these stay unknown.

Result: 7,604 ZIPs are now "yes". 119 stay unknown because the station reports 0, and 165 because no normals station is within the matching limits. US extreme heat unknowns went from 7,888 to 284.

**Licence:** the [AWS Open Data registry entry](https://registry.opendata.aws/noaa-climate-normals) for the normals says NOAA data "are open to the public and can be used as desired". It also sets conditions: NOAA requests attribution, the data must not imply NOAA endorsement, and changed data must not be presented as original NOAA data. The [NCEI metadata for the 1991–2020 annual/seasonal normals](https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ncdc%3AC01619/html) gives a citation and a no-warranty statement, and no restriction on use. Neither page uses the word "commercial", but "used as desired" places no limit on commercial use. To do: credit NOAA NCEI in the app and don't imply endorsement.

## 4. Earlier-of-two first frost (`first_frost_prep`)

New date `first_frost_prep`: the earlier of the 1991–2020 and 2011–2020 first fall frost. Both medians come from the same station's daily summary, and the recent one needs at least 8 complete years. Complete years with no fall frost count as "after 31 December", so warm years aren't dropped, and if either median has no regular fall frost, nothing changes. The difference is then applied to the place's first frost date. If the place's own station has too few recent years, the difference comes from the nearest station that has enough, within the build's matching limits.

- 6,361 places moved earlier.
- 27,450 kept the 1991–2020 date, because recent frosts came later or on the same day.
- 16,273 of these took the difference from a nearby station, not their own. That goes slightly beyond your decision and is easy to reverse.
- 1,623 kept their first frost date for another reason: 1,297 are frost-free (fallback), 317 have no station with enough recent years nearby, and 9 have unknown frost dates.

Checked against the Step 8 table (section 6): Calgary +8, Halifax +2, Toronto 0, Winnipeg +5 and Minneapolis +8 are unchanged. Denver is now −2 (was −1, a half-day rounding difference). Vancouver is now −6 (was −3), because its frost-free years now count.

Fall preparation tasks are chosen by rule: any timing tied to first frost with a negative offset (done before the frost). 17 tasks now use `first_frost_prep`: heat-pump-outdoor-clear, well-water-test, outdoor-tap-winterize, pipe-insulate, sump-pump-test, attic-inspect, rodent-proofing, mobile-home-skirting, window-check, exterior-vent-hoods, outdoor-furniture-store, sprinkler-winterize, driveway-walkway-check, hot-tub-drain-refill, generator-service, garage-door-tuneup, winter-supplies. For tasks with a spring date as well (for example well-water-test), only the fall timing changed. Timings on the frost day or after it stay on the 1991–2020 date. That includes heating-vents-clear (a safety task, on the frost day), gfci-test and yard-equipment-service. Leaf-drop timings also still follow the 1991–2020 first frost. Validator: 170 tasks, 65 safety tasks, 0 schema errors.

## 5. Shorter lookup file

`data/climate/lookup.json` is now **2.90 MB** (was 22.6 MB), or 0.32 MB gzipped. Each entry is one string:

- 16 flag characters (1 yes, 0 no, ? unknown);
- 13 dates as MMDD (`????` where unknown);
- a confidence letter (n normal, l low, f ZIP3 fallback);
- `e` if the frost dates are estimated.

The file lists the short flag and date codes with their full names. Every entry was decoded and checked against the long form before writing. Running `build_full.py assemble` now applies these fixes too, so it can't write back the old format. I couldn't test that hook, because I'm not allowed to run build_full.py.

## 6. Unknown counts, before and after

| Flag | CA before | CA now | US before | US now |
|---|---|---|---|---|
| hard_freeze | 87 | 87 | 307 | 307 |
| heavy_snow | 106 | 106 | 573 | 573 |
| freeze_thaw | 91 | 91 | 307 | 307 |
| ice_dam_risk | 153 | 153 | 548 | 548 |
| heavy_rain | 87 | 87 | 160 | 160 |
| high_humidity | 226 | 226 | 4,906 | 4,906 |
| flood_prone | 1,643 | 1,643 | 33,791 | 33,791 |
| hail_prone | 53 | 53 | 330 | 330 |
| hurricane_prone | 0 | 0 | 202 | 202 |
| high_wind | 125 | 125 | 368 | 368 |
| tornado_prone | 0 | 0 | 221 | 221 |
| extreme_heat | 88 | 88 | 7,888 | 284 |
| drought | 675 | 675 | 71 | 71 |
| wildfire_risk | 1,055 | 1,055 | 202 | 202 |

estimated: 479, frost dates unknown: 9

lookup.json: 2.90 MB, 36,330 entries

Only extreme heat changed. Your decisions changed dates, not the other flags.

## Decisions needed

1. **Decision 2 (StatCan file):** either click through the human check in the browser pane so I can download the Geographic Attribute File, or choose StatCan's population ecumene boundaries instead (official and open, but not weighted by population).
2. **The 9 mountain places with unknown frost dates:** leave them unknown, or drop the 300 m check for these only and take the nearest station with real frost dates. Most will also be fixed by better points.
3. **Large US ZIPs (Fairbanks, Aspen):** use population-weighted points for very large ZIPs too? The Census Bureau's 2020 centres of population by block group would be the source. Not started.
4. **Recent-frost change from a nearby station** (16,273 places): keep it, or use the 1991–2020 date wherever the place's own station has too few recent years?
