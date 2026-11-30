# Climate Step 8: population-weighted points

Scripts: `scripts/climate/full/pop_points.py` makes the points and writes `data/climate/points_override.json`. `build_full.py` reads that file. Dapo reran the build for the moved places only, then `fix_step8.py` was rerun. Tables are printed by `scripts/climate/full/report_step8b.py`.

## How the points were made

- **Canada:** Statistics Canada 2021 Geographic Attribute File (`2021_92-151_X.zip`, which Dapo saved). Block populations were added up to dissemination areas, each placed at the DA's population-weighted point. Each DA was then put into its FSA using the 2021 FSA boundaries the build already uses. Licence: Open Government Licence – Canada.
- **US:** Census Bureau 2020 centres of population by block group (`CenPop2020_Mean_BG.txt`, from the [Centers of Population 2020 page](https://www.census.gov/geographies/reference-files/time-series/geo/centers-population.2020.html)). Each centre was put into its ZIP area (ZCTA) using the 2020 ZCTA boundaries from [TIGERweb](https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/tigerWMS_Census2020/MapServer/84), simplified to about 1 km.
- **The point used:** among the populated points in an area, the one with the smallest population-weighted distance to everyone else. It always lands where people live, even when communities are far apart (X0A lands on Iqaluit). A plain average of positions could fall on empty land between towns.
- **Which places move (rule set by code):** a place moves only if its population-weighted point is more than 50 km from its old point, or more than 150 m higher or lower. Those are the build's first matching limits; smaller shifts wouldn't change which stations match. Elevations were looked up only where the new point is at least 5 km away.

Result:
- **150 FSAs move:** 74 for distance and 76 for elevation.
- **1066 ZIPs move:** 23 for distance and 1043 for elevation.

The rest keep their points.

Why Fairbanks went wrong: ZIP 99701 has two separate pieces, and the Census internal point was in the smaller one, in the Brooks Range. So the check covered every ZIP, not only large ones.

What these points don't cover:
- **Population outside the boundaries:** 29,391 people in Canada and 13,779,892 in the US (about 4%) fall outside every simplified boundary, mostly along coasts and water edges. Their areas still got a point from the rest of their population.
- **ZIPs with no block-group centre inside:** these keep the Census internal point. 81612 (the Aspen Highlands area, point at 3,832 m) is one of them, and it's now the only place with unknown frost dates.

## Spot-check

| Place | Point (lat, lon, elev) | Frost before | Frost now (last / first) | First frost for fall prep | How | Freeze | Heat |
|---|---|---|---|---|---|---|---|
| 99701 | 64.8404, -147.7261, 135 m | 05-16 / 09-06 | 05-16 / 09-06 | 09-06 | calculated | yes | yes |
| 81611 | 39.1928, -106.8223, 2405 m | 06-02 / 09-23 | 06-02 / 09-23 | 09-23 | calculated | yes | yes |
| X1A | 62.4464, -114.3869, 200 m | 05-24 / 09-21 | 05-24 / 09-21 | 09-13 | calculated | yes | yes |
| X0A | 63.7531, -68.5218, 35 m | 06-20 / 09-04 | 06-20 / 09-04 | 09-04 | calculated | yes | · |
| A0K | 50.8606, -56.1249, 4 m | 05-29 / 10-07 | 05-29 / 10-07 | 10-07 | calculated | yes | · |
| B0C | 46.6929, -60.4241, 71 m | 05-25 / 10-25 | 05-25 / 10-25 | 10-25 | calculated | yes | yes |
| G0G | 50.2551, -63.6037, 16 m | 05-28 / 09-23 | 05-28 / 09-23 | 09-23 | calculated | yes | · |
| J0M | 56.5506, -76.5359, 35 m | 03-01 / 12-01 | 06-15 / 09-29 | 09-29 | estimated: station 7103536 KUUJJUARAPIK A (160 km, -23 m) | ? | ? |
| L0B | 44.0712, -78.7561, 312 m | 03-01 / 12-01 | 04-29 / 10-14 | 10-14 | estimated: borrowed from L1C (13 km, -139 m) | ? | ? |
| N0K | 43.5012, -81.1631, 347 m | 03-01 / 12-01 | 04-30 / 10-15 | 10-15 | estimated: borrowed from N4Z (21 km, +17 m) | ? | ? |
| P0L | 49.3787, -82.1723, 245 m | 06-10 / 09-06 | 06-10 / 09-06 | 09-06 | calculated | yes | yes |
| R0A | 49.2547, -96.4585, 308 m | 03-01 / 12-01 | 05-08 / 09-30 | 09-30 | estimated: borrowed from 56735 (40 km, -6 m) | ? | ? |
| T0H | 56.1031, -117.8528, 647 m | 05-21 / 09-14 | 05-21 / 09-14 | 09-11 | calculated | yes | yes |
| V0B | 49.5331, -115.476, 840 m | 05-14 / 09-22 | 05-14 / 09-22 | 09-16 | calculated | yes | yes |

Town stations for comparison (NCEI 1991–2020 normals, 50% dates at 0 °C):

- 99701: FAIRBANKS INTL AP, AK US (132 m): 05-13 / 09-13
- 81611: ASPEN 1SW, CO US (2492 m): 06-02 / 09-23

Fairbanks now uses its own normals station and comes within 3 to 7 days of Fairbanks airport. Aspen uses Aspen 1SW, the town station. Yellowknife and Iqaluit now use their own stations. 6 of the 10 rural FSAs (A0K, B0C, G0G, P0L, T0H, V0B) moved and now have calculated dates and flags. J0M also moved, but still needs an estimate, now from Kuujjuarapik, 160 km away. L0B, N0K and R0A didn't move and keep their estimated frost dates.

## Unknown counts

"Before" is the original Step 8 build (d093022), before any fixes.

| Flag | CA before | CA now | US before | US now |
|---|---|---|---|---|
| hard_freeze | 87 | 46 | 307 | 215 |
| heavy_snow | 106 | 60 | 573 | 452 |
| freeze_thaw | 91 | 49 | 307 | 215 |
| ice_dam_risk | 153 | 107 | 548 | 425 |
| heavy_rain | 87 | 40 | 160 | 118 |
| high_humidity | 226 | 182 | 4,906 | 4,605 |
| flood_prone | 1,643 | 1,643 | 33,791 | 33,791 |
| hail_prone | 53 | 12 | 330 | 334 |
| hurricane_prone | 0 | 0 | 202 | 204 |
| high_wind | 125 | 74 | 368 | 369 |
| tornado_prone | 0 | 0 | 221 | 234 |
| extreme_heat | 88 | 46 | 7,888 | 217 |
| drought | 675 | 588 | 71 | 73 |
| wildfire_risk | 1,055 | 1,061 | 202 | 204 |

Frost dates are estimated in 315 places (was 479) and unknown in 1 (was 9).

**Small increases in the US hazard counts:**
- tornado_prone: 13 more unknown. At their new points these ZIPs fall in census tracts where FEMA gives no tornado rating (for example Anchorage, 99503).
- hail_prone: 4 more.
- hurricane_prone, wildfire_risk and drought: 2 more each, because 2 moved ZIPs (for example 99663) got no FEMA result at their new point.
- high_wind: 1 more.

Unknown still counts as applying for safety tasks.

## Downloads

The download log ended at 19.90 GB. This task, from the first Step 8 fixes to now, downloaded about 0.97 GB:
- 135 MB for the frost and heat fixes;
- about 33 MB for the points (the Census files, plus Dapo's 9.8 MB StatCan file);
- about 0.8 GB for rebuilding the moved places, after Dapo raised the cap to 21 GB.

The data folder is 0.86 GB. `lookup.json` is still 2.90 MB.
