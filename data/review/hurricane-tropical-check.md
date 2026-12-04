# Hurricane flag: counting only storms still tropical (check for Dapo, 2026-12-04)

Rule tested (review of 3be2592): a Canadian FSA is hurricane-prone when at least 3 Atlantic storms passed within 200 km in 1991–2020 while still tropical (HURDAT2 status TS or HU) with winds of 34 knots or more. Today any status counts (post-tropical, subtropical, remnant lows).

**Not applied.** It drops Toronto, but also most of Atlantic Canada outside Nova Scotia and PEI, so it waits for Dapo.

- Canada now: 676 FSAs yes. Under this rule: 151 yes (NS 77, NB 47, NL 19, PE 7, QC 1). 525 change from yes to no; none change from no to yes.
- US ZIPs: none change. The US flag comes from FEMA's National Risk Index rating, not a storm count, so Gulf and Atlantic coasts keep it (Miami, Houston: yes).

| Place | Storms within 200 km, any status | Still tropical | Now | Tropical-only rule | Any status, 5 or more |
|---|---|---|---|---|---|
| Toronto (M5V) | 3 | 0 | yes | no | no |
| Montréal (H2X) | 3 | 0 | yes | no | no |
| Halifax (B3H) | 19 | 8 | yes | yes | yes |
| Sydney NS (B1P) | 15 | 5 | yes | yes | yes |
| Charlottetown (C1A) | 18 | 6 | yes | yes | yes |
| Moncton (E1C) | 13 | 4 | yes | yes | yes |
| Saint John (E2L) | 13 | 5 | yes | yes | yes |
| Fredericton (E3B) | 7 | 1 | yes | **no** | yes |
| St. John's (A1C) | 23 | 6 | yes | yes | yes |
| Corner Brook (A2H) | 12 | 2 | yes | **no** | yes |
| Gaspé (G4X) | 6 | 1 | yes | **no** | yes |

**Other rules checked** (Canadian FSAs that would be yes): tropical, at least 1 storm: 221 (NB 106, NL 27, NS 77, PE 7, QC 4; adds 2 NB FSAs that are no today). Any status, at least 5 storms: 215 (NB 96, NL 32, NS 77, PE 7, QC 3; Ontario 0). Any status with winds of 50 knots or more, at least 3: 207 (NB 90, NL 32, NS 77, PE 7, QC 1).

## Every FSA that changes from yes to no under the tropical-only rule

**NB (57):** E1N, E1V, E1W, E1X, E2A, E2V, E3A, E3B, E3C, E3E, E3G, E3N, E3Y, E3Z, E4A, E4B, E4C, E4Y, E5A, E5C, E5L, E6A, E6B, E6C, E6E, E6G, E6H, E6J, E6K, E6L, E7G, E7H, E7J, E7K, E7L, E7M, E7N, E7P, E8A, E8C, E8E, E8G, E8J, E8K, E8L, E8M, E8N, E8P, E8R, E8S, E8T, E9A, E9B, E9C, E9E, E9G, E9H

**NL (13):** A0C, A0G, A0H, A0J, A0K, A0L, A0N, A1V, A2A, A2B, A2H, A2N, A8A

**ON (219):** K7K, K7L, K7M, K7P, L0J, L0R, L0S, L2E, L2G, L2H, L2J, L2M, L2N, L2P, L2R, L2S, L2T, L2V, L2W, L3B, L3C, L3K, L3L, L3M, L3P, L3R, L3S, L3T, L3X, L4A, L4B, L4C, L4E, L4G, L4H, L4J, L4K, L4L, L4S, L4T, L4V, L4W, L4X, L4Y, L4Z, L5A, L5B, L5C, L5E, L5G, L5H, L5J, L5K, L5L, L5M, L5N, L5R, L5S, L5T, L5V, L5W, L6A, L6B, L6C, L6E, L6G, L6H, L6J, L6K, L6L, L6M, L6P, L6R, L6S, L6T, L6V, L6W, L6X, L6Y, L6Z, L7A, L7B, L7L, L7M, L7N, L7P, L7R, L7S, L7T, L8B, L8E, L8G, L8H, L8J, L8K, L8L, L8M, L8N, L8P, L8R, L8S, L8T, L8V, L8W, L9A, L9B, L9C, L9E, L9G, L9H, L9K, L9T, M1B, M1C, M1E, M1G, M1H, M1J, M1K, M1L, M1M, M1N, M1P, M1R, M1S, M1T, M1V, M1W, M1X, M2H, M2J, M2K, M2L, M2M, M2N, M2P, M2R, M3A, M3B, M3C, M3H, M3J, M3K, M3L, M3M, M3N, M4A, M4B, M4C, M4E, M4G, M4H, M4J, M4K, M4L, M4M, M4N, M4P, M4R, M4S, M4T, M4V, M4W, M4X, M4Y, M5A, M5B, M5C, M5E, M5G, M5H, M5J, M5M, M5N, M5P, M5R, M5S, M5T, M5V, M6A, M6B, M6C, M6E, M6G, M6H, M6J, M6K, M6L, M6M, M6N, M6P, M6R, M6S, M8V, M8W, M8X, M8Y, M8Z, M9A, M9B, M9C, M9L, M9M, M9N, M9P, M9R, M9V, M9W, N0A, N0E, N1A, N3W, N3Y, N4B, N4G, N5H, N5L, N5P, N5R

**QC (236):** G0A, G0C, G0G, G0M, G0N, G0P, G0R, G0S, G0Y, G1B, G1C, G1E, G1G, G1H, G1J, G1K, G1L, G1M, G1N, G1P, G1R, G1S, G1T, G1V, G1W, G1X, G1Y, G2A, G2B, G2C, G2E, G2G, G2J, G2K, G2L, G2M, G2N, G3A, G3B, G3C, G3E, G3G, G3H, G3J, G3K, G3L, G3M, G3N, G3S, G3Z, G4A, G4X, G5A, G5V, G5X, G5Y, G5Z, G6A, G6B, G6C, G6E, G6G, G6H, G6J, G6K, G6L, G6P, G6R, G6S, G6T, G6V, G6W, G6X, G6Y, G6Z, G7A, H1A, H1B, H1C, H1E, H1G, H1H, H1J, H1K, H1L, H1M, H1N, H1P, H1R, H1S, H1T, H1V, H1W, H1X, H1Y, H1Z, H2A, H2B, H2C, H2E, H2G, H2H, H2J, H2K, H2L, H2M, H2N, H2P, H2R, H2S, H2T, H2V, H2W, H2X, H2Y, H2Z, H3A, H3B, H3C, H3E, H3G, H3H, H3J, H3K, H3L, H3M, H3N, H3P, H3R, H3S, H3T, H3V, H3W, H3X, H3Y, H3Z, H4A, H4B, H4C, H4E, H4G, H4H, H4J, H4K, H4L, H4M, H4N, H4P, H4R, H4S, H4T, H4V, H4W, H4X, H7G, H7N, H7V, H7W, H8N, H8P, H8R, H8S, H8T, H8Y, H8Z, H9A, H9B, H9G, H9H, H9J, H9K, H9P, H9R, H9S, H9W, H9X, J0A, J0C, J0H, J0J, J0L, J0S, J1S, J1T, J1Z, J2A, J2B, J2C, J2E, J2N, J2R, J2S, J2T, J2W, J2X, J2Y, J3A, J3B, J3E, J3G, J3H, J3L, J3M, J3N, J3V, J3X, J3Y, J3Z, J4B, J4G, J4H, J4J, J4K, J4L, J4M, J4N, J4P, J4R, J4S, J4T, J4V, J4W, J4X, J4Y, J4Z, J5A, J5B, J5C, J5R, J6J, J6K, J6N, J6R, J6S, J6T, J7W

Made with a check script that reads data/climate/lookup.json, provenance.jsonl.gz and the HURDAT2 file the climate build keeps. Nothing in data/climate was changed.

## Decision (review of c7cdd66)

Applied instead: 5 or more storms of any status within 200 km, 1991–2020 (`scripts/climate/full/fix_step10.py`, lookup `step10`). 215 Canadian FSAs keep the flag and 461 drop, including Toronto and Montréal. US unchanged.
