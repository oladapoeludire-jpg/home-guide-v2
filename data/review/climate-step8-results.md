# Step 8 results: full climate build review

The full build finished on 2026-11-29: 36,330 entries, 18.93 GB downloaded, data folder 0.80 GB. Output: `data/climate/lookup.json` (22.6 MB; larger than the 5 MB estimate because each entry carries the full flag and date names, and it can be shortened before shipping) and `data/climate/provenance.jsonl.gz` (9.0 MB, the station and source behind every value).

## 1. What the 36,330 entries are

| Kind | Entries |
|---|---|
| Canadian forward sortation areas (FSAs) | 1,643 |
| US ZIP Code Tabulation Areas (ZCTAs) | 33,791 |
| US 3-digit ZIP fallbacks (`850*` and so on), used for ZIPs with no ZCTA | 896 |
| **Total** | **36,330** |

Confidence: Canada 1,260 normal and 383 low; US 16,610 normal and 17,181 low. "Low" means a core value (frost, monthly temperature, freeze-thaw or dew point) is missing or came from a station 50–100 km away. All 896 ZIP3 entries are marked "fallback".

## 2. Spot-check of 50 places

Y = applies, · = does not apply, ? = unknown (counts as applying for safety tasks). Frost dates are last spring / first fall. "Hides" lists safety tasks that `climate_requires` would leave out.

| Place | Frz | Snw | FT | Ice | Rain | Hum | Heat | Wind | Hur | Tor | Hail | Fire | Drt | Frost | Conf. | Safety tasks hidden |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| St. John's NL (A1C) | Y | Y | Y | Y | Y | Y | · | ? | Y | · | · | ? | ? | 06-01 / 10-19 | normal | tornado-shelter-plan, extreme-heat-prep |
| Charlottetown PE (C1A) | Y | Y | Y | Y | Y | Y | Y | · | Y | · | · | ? | Y | 05-19 / 10-17 | normal | tornado-shelter-plan |
| Halifax NS (B3J) | Y | Y | Y | Y | Y | Y | Y | Y | Y | · | · | Y | · | 04-26 / 11-02 | normal | tornado-shelter-plan |
| Moncton NB (E1C) | Y | Y | Y | Y | Y | Y | Y | · | Y | Y | Y | ? | · | 05-18 / 10-04 | normal | none |
| Fredericton NB (E3B) | Y | Y | Y | Y | Y | Y | Y | · | Y | Y | · | Y | · | 05-12 / 09-27 | normal | none |
| Quebec City QC (G1R) | Y | Y | Y | Y | Y | Y | Y | · | Y | Y | · | ? | · | 05-03 / 10-06 | normal | none |
| Montreal QC (H2Y) | Y | Y | Y | Y | Y | Y | Y | · | Y | Y | · | ? | Y | 04-19 / 10-28 | normal | none |
| Ottawa ON (K1P) | Y | Y | Y | Y | Y | Y | Y | · | · | Y | · | ? | · | 04-30 / 10-09 | normal | hurricane-season-prep |
| Toronto ON (M5H) | Y | Y | Y | Y | Y | Y | Y | · | Y | Y | · | ? | Y | 04-13 / 11-06 | normal | none |
| Sudbury ON (P3E) | Y | Y | Y | Y | Y | Y | Y | · | · | Y | · | Y | ? | 05-17 / 10-03 | normal | hurricane-season-prep |
| Thunder Bay ON (P7B) | Y | Y | Y | Y | · | Y | Y | · | · | Y | · | Y | ? | 05-31 / 09-18 | normal | hurricane-season-prep |
| Winnipeg MB (R3C) | Y | Y | Y | Y | · | Y | Y | · | · | Y | · | Y | ? | 05-24 / 09-23 | normal | hurricane-season-prep |
| Regina SK (S4P) | Y | Y | Y | Y | · | Y | Y | · | · | Y | · | Y | ? | 05-21 / 09-15 | normal | hurricane-season-prep |
| Saskatoon SK (S7K) | Y | ? | Y | ? | · | · | Y | · | · | Y | · | Y | ? | 05-18 / 09-15 | normal | hurricane-season-prep |
| Calgary AB (T2P) | Y | Y | Y | Y | · | · | Y | · | · | Y | Y | ? | Y | 05-19 / 09-19 | normal | hurricane-season-prep |
| Banff AB (T1L) | Y | Y | Y | Y | · | · | Y | · | · | Y | · | Y | ? | 06-18 / 09-01 | normal | hurricane-season-prep |
| Edmonton AB (T5J) | Y | Y | Y | Y | · | · | Y | · | · | Y | Y | Y | ? | 05-08 / 09-28 | normal | hurricane-season-prep |
| Vancouver BC (V6C) | Y | Y | Y | Y | Y | · | Y | · | · | · | · | Y | ? | 02-27 / 11-25 | normal | hurricane-season-prep, tornado-shelter-plan |
| Victoria BC (V8W) | Y | Y | · | · | · | · | Y | Y | · | · | Y | ? | ? | 02-26 / 12-03 | normal | hurricane-season-prep, tornado-shelter-plan |
| Kelowna BC (V1Y) | Y | Y | Y | Y | · | · | Y | · | · | · | · | Y | ? | 05-01 / 10-11 | normal | hurricane-season-prep, tornado-shelter-plan |
| Prince George BC (V2L) | Y | Y | Y | Y | · | · | Y | · | · | · | Y | Y | ? | 05-14 / 09-22 | normal | hurricane-season-prep, tornado-shelter-plan |
| Whistler BC (V8E) | Y | Y | Y | Y | Y | ? | Y | · | · | · | · | Y | ? | 05-14 / 10-04 | low | hurricane-season-prep, tornado-shelter-plan |
| Whitehorse YT (Y1A) | Y | Y | Y | Y | · | · | Y | ? | · | · | · | Y | ? | 06-23 / 08-16 | low | hurricane-season-prep, tornado-shelter-plan |
| Yellowknife NT (X1A) | ? | ? | ? | ? | ? | ? | ? | ? | · | · | ? | Y | ? | 03-01 / 12-01 | low | hurricane-season-prep, tornado-shelter-plan |
| Iqaluit NU (X0A) | ? | ? | ? | ? | ? | ? | ? | ? | · | · | ? | ? | ? | 03-01 / 12-01 | low | hurricane-season-prep, tornado-shelter-plan |
| Phoenix AZ (85004) | · | · | · | · | · | Y | Y | Y | · | · | Y | · | Y | 03-01 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Flagstaff AZ (86001) | Y | Y | Y | Y | Y | ? | Y | · | · | · | · | Y | Y | 06-11 / 09-25 | low | hurricane-season-prep, tornado-shelter-plan |
| Miami FL (33130) | · | · | · | · | Y | Y | Y | · | Y | Y | · | · | Y | 03-01 / 12-01 | normal | wildfire-defensible-space |
| Key West FL (33040) | · | · | · | · | Y | Y | Y | · | Y | · | · | · | Y | 03-01 / 12-01 | normal | tornado-shelter-plan, wildfire-defensible-space |
| Houston TX (77002) | Y | · | · | · | Y | Y | ? | · | Y | Y | · | · | Y | 02-02 / 12-25 | normal | wildfire-defensible-space |
| New Orleans LA (70112) | Y | · | · | · | Y | Y | ? | · | Y | Y | Y | · | Y | 02-01 / 12-31 | normal | wildfire-defensible-space |
| Atlanta GA (30303) | Y | · | Y | · | Y | Y | Y | · | · | Y | Y | · | Y | 03-24 / 11-08 | normal | hurricane-season-prep, wildfire-defensible-space |
| Denver CO (80202) | Y | Y | Y | Y | · | · | Y | Y | · | Y | Y | · | Y | 04-30 / 10-12 | normal | hurricane-season-prep, wildfire-defensible-space |
| Aspen CO (81611) | Y | Y | Y | Y | · | ? | · | · | · | · | · | Y | · | 03-01 / 12-01 | low | hurricane-season-prep, tornado-shelter-plan, extreme-heat-prep |
| Salt Lake City UT (84111) | Y | Y | Y | Y | · | · | Y | · | · | · | · | · | Y | 03-31 / 11-08 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Las Vegas NV (89101) | Y | · | Y | · | · | · | Y | · | · | · | · | · | Y | 02-01 / 12-08 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Los Angeles CA (90012) | · | · | · | · | · | Y | Y | · | · | · | · | · | Y | 03-01 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| San Diego CA (92101) | · | · | · | · | · | Y | Y | · | · | · | · | · | Y | 03-01 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| San Francisco CA (94102) | · | · | · | · | Y | · | Y | · | · | · | · | · | Y | 03-01 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Seattle WA (98101) | Y | · | Y | · | · | · | Y | · | · | · | · | · | Y | 03-13 / 11-17 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Portland OR (97204) | Y | · | Y | · | Y | · | Y | · | · | · | · | · | Y | 02-25 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Anchorage AK (99501) | Y | Y | Y | Y | · | · | Y | ? | · | ? | · | · | · | 05-01 / 09-29 | normal | hurricane-season-prep, wildfire-defensible-space |
| Fairbanks AK (99701) | Y | ? | Y | ? | · | ? | ? | · | · | · | · | Y | · | 03-01 / 12-01 | low | hurricane-season-prep, tornado-shelter-plan |
| Honolulu HI (96813) | · | · | · | · | Y | Y | Y | · | · | · | · | · | Y | 03-01 / 12-01 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Minneapolis MN (55401) | Y | Y | Y | Y | Y | Y | Y | · | · | Y | Y | · | Y | 04-23 / 10-16 | normal | hurricane-season-prep, wildfire-defensible-space |
| Duluth MN (55802) | Y | Y | Y | Y | Y | Y | Y | · | · | · | · | · | Y | 05-14 / 10-12 | low | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |
| Chicago IL (60602) | Y | Y | Y | Y | Y | Y | ? | · | · | Y | Y | · | Y | 04-10 / 11-05 | normal | hurricane-season-prep, wildfire-defensible-space |
| Buffalo NY (14202) | Y | Y | Y | Y | Y | Y | Y | · | · | Y | · | · | · | 04-24 / 10-26 | normal | hurricane-season-prep, wildfire-defensible-space |
| New York NY (10007) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | · | · | Y | 03-30 / 11-20 | normal | wildfire-defensible-space |
| Boston MA (02108) | Y | Y | Y | Y | Y | Y | Y | · | · | · | · | · | Y | 04-04 / 11-09 | normal | hurricane-season-prep, tornado-shelter-plan, wildfire-defensible-space |

Only 5 safety tasks can still be hidden: hurricane-season-prep, tornado-shelter-plan, flood-season-prep (never hidden; the buyer decides), extreme-heat-prep and wildfire-defensible-space.

## 3. Missing or doubtful data

1. **Frost-free fallback dates in cold places.** In 394 places (307 US ZIPs, 87 FSAs), no station within the limits has frost data, so the build used the frost-free fallback dates (1 March and 1 December). That is wrong for cold places. Examples: Fairbanks 99701, Aspen 81611, Yellowknife X1A, Iqaluit X0A, and rural FSAs such as A0K, A0N and B0C. Proposal: when the cause is missing data (not a frost-free climate), take the frost dates from the nearest station beyond 100 km, or from the median of neighbouring postal codes, and mark them low confidence.
2. **Giant northern FSA points.** The FSA area centroid can land far from where people live. X0A (Iqaluit and much of Nunavut) puts its point at 74° N in the Arctic islands; it is also the only place with no elevation. Proposal: use a population-weighted point, or the main community, for very large FSAs.
3. **US extreme heat unknown in 7,888 ZIPs.** Under Cut 1, the 30 °C share is tried at only 3 daily stations per ZIP, and many coop stations fail the 20-year completeness rule. Unknown counts as applying, so extreme-heat-prep still shows; but the flag also boosts 19 tasks. The summaries could fill most of these from the NCEI normals 90 °F counts as a fallback.
4. **Canadian wildfire unknown in 1,055 FSAs** (no agency fire record of any size within 50 km: southern farm and city areas). **Canadian drought unknown in 675** (mostly the North, which the Drought Monitor does not analyse).
5. **Houston and other warm places:** the GHCN daily summary has too few complete years of fall frost to compare recent years; the NCEI normals date is used in the table.
6. **Hurricane in Canada** comes out yes for Toronto and Halifax but not Ottawa (fewer than 3 storms within 200 km), as the accepted rule says.

## 4. Unknowns per flag

| Flag | Canada (of 1,643) | US (of 33,791) |
|---|---|---|
| flood_prone | 1,643 (decided at intake) | 33,791 (decided at intake) |
| wildfire_risk | 1,055 | 202 |
| drought | 675 | 71 |
| high_humidity | 226 | 4,906 |
| extreme_heat | 88 | 7,888 |
| ice_dam_risk | 153 | 548 |
| heavy_snow | 106 | 573 |
| high_wind | 125 | 368 |
| freeze_thaw | 91 | 307 |
| hard_freeze | 87 | 307 |
| heavy_rain | 87 | 160 |
| hail_prone | 53 | 330 |
| tornado_prone | 0 (province rule) | 221 |
| hurricane_prone | 0 | 202 |
| radon_zone, termite_zone | 0 (fixed) | 0 (fixed) |

**Elevations:** every US ZIP has one. One FSA is missing it: X0A (its point is in the Arctic islands; see 3.2).

## 5. US wildfire check

**What a value of 0 means.** The Forest Service's methods document for the Wildfire Risk to Communities data (`WRC_V2_Methods_Landscape-wideRisk.pdf`, in `RDS-2020-0016-2_Supplements.zip`, https://www.fs.usda.gov/rds/archive/products/RDS-2020-0016-2/RDS-2020-0016-2_Supplements.zip) explains it:
- Non-burnable land (urban, water, snow and ice, non-burnable farmland, bare ground) gets wildfire likelihood spread into it from nearby large patches of wildland fuel. That spread reaches up to about 1,530 m and fades with distance.
- Where land is non-burnable and that spread is still zero, the document says the value 0 indicates places "where a home would have little-to-no exposure to wildfire due to its distance from a large contiguous patch of burnable vegetation".
- So 0 means minimal risk, not "not mapped". Following your rule, a 0 stays **no**.
- One caveat in the same document: the model does not simulate fire spreading from building to building in cities.

**Wildfire-prone places** (all should be yes):

| Place | ZIP | Result | Decided by |
|---|---|---|---|
| Boulder CO | 80302 | yes | FEMA NRI Very High |
| Paradise CA | 95969 | yes | FEMA NRI Relatively High |
| Santa Rosa CA | 95404 / 95403 / 95401 | yes / yes / yes | FEMA NRI Relatively High / Moderate / Moderate |
| Bend OR | 97701 / 97703 | yes / yes | FEMA NRI Relatively High / Very High |
| Flagstaff AZ | 86001 | yes | FEMA NRI Very High |
| Colorado Springs CO | 80919 (west side) | yes | FEMA NRI Relatively Moderate |
| Colorado Springs CO | **80903 (downtown)** | **no** | FEMA No Rating, then Forest Service value 0 |

Only downtown Colorado Springs (80903) comes out no. Its point is in the developed core, more than about 1.5 km from wildland fuel. The western ZIPs that burned in 2012 (such as 80919) come out yes.

**How many US ZIPs are "no" because of a 0:** **1,429**. FEMA settled 32,013 ZIPs: 8,853 yes and 23,160 no. FEMA gave "No Rating" in 1,576 ZIPs, which went to the Forest Service fallback:
- 1,429 no (value 0)
- 68 no (below the state's 40th percentile)
- 79 yes

202 are unknown (no FEMA tract found).

## 6. Recent-years first frost (proposal only, not applied)

From the station summaries, the median first fall frost (0 °C) for 1991–2020 compared with 2011–2020:

| Place | Station | 1991–2020 | 2011–2020 | Difference | Earlier of the two |
|---|---|---|---|---|---|
| Calgary | 3031094 | Sep 19 | Sep 27 | +8 days | Sep 19 |
| Halifax | 8205092 | Nov 2 | Nov 4 | +2 | Nov 2 |
| Toronto | 6158350 | Nov 6 | Nov 6 | 0 | Nov 6 |
| Vancouver | 1108446 | Nov 25 | Nov 22 | −3 | Nov 22 |
| Winnipeg | 502S001 | Sep 23 | Sep 28 | +5 | Sep 23 |
| Phoenix | USW00023183 | no regular fall frost | none | — | fallback Dec 1 |
| Miami | — | no frost | — | — | fallback Dec 1 |
| Denver | USC00052223 | Oct 10 | Oct 9 | −1 | Oct 9 |
| Minneapolis | USC00214884 | Oct 13 | Oct 21 | +8 | Oct 13 |
| Houston | USC00414326 | too few complete years in the daily summary | — | — | NCEI normals Dec 25 |

Recent fall frosts have mostly come later, so "the earlier of the two" would usually keep the 1991–2020 date. It moves earlier only where the last 10 years were colder (Vancouver −3 days, Denver −1). **Proposal:** for fall preparation tasks, use the earlier of the 1991–2020 and 2011–2020 dates, requiring at least 8 of the 10 recent years to be complete. The summaries already hold every year's frost date, so this needs no new downloads. Not applied.

## Decisions needed

1. Frost dates in places with no data: neighbour or nearest-station fallback (3.1)?
2. Population-weighted or main-community points for very large FSAs (3.2)?
3. Fill US extreme heat from NCEI normals where the daily stations fail (3.3)?
4. Recent-years frost rule (section 6)?
