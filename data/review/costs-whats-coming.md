# What's coming: cost range sources

Report only. Pages read 2026-11-30. Machine-readable version: [`data/costs/whats-coming-sources.json`](../costs/whats-coming-sources.json). Nothing in `data/tasks/`, `data/raw/` or the worksheet spec changed. Cost ranges stay in the PDF only.

There was no cost data in v2 before this (the old project's `systems.json` has different, unsourced numbers and wasn't used), so this is a new file.

## Headline

- **Canada (HomeStars):** all 5 figures you listed are on their pages, but every page also gives other, higher figures somewhere else on the same page. The biggest gap is AC and heat pump.
- **US (Angi):** none verified. Every Angi page shows a Cloudflare "Verify you are human" check, in the browser and with curl. I didn't try to get past it. The URLs below are exactly as search results gave them.
- **Cross-checks:** Canada furnace (Home Depot Canada) and roof (IKO) and US furnace (HomeGuide) and roof (This Old House) found. US metal roof shows a big difference.

## Canada (CAD, HomeStars)

All pages say "Updated on 21/08/2026".

| System | Your figure | Page quote | Status | Same page also says |
|---|---|---|---|---|
| Water heater, tank | $1,200–$2,800+ | "a standard hot water tank replacement typically costs $1,200 to $2,800+" ([page](https://www.homestars.com/heating/price-guides/hot-water-tank-replacement-cost)) | on page, conflict | tables: $1,100 to $3,000+ |
| Water heater, tankless | $3,500–$6,500+ | "tankless systems generally run $3,500 to $6,500+" (same page) | on page, conflict | tables: $3,000 to $6,500+ |
| Furnace | $4,000–$6,750 | "The average total cost ranges between $4,000 and $6,750" ([page](https://www.homestars.com/heating/price-guides/furnace-replacement-cost)) | on page, conflict | intro "around $4,000 and $7,000+"; installation section "between $4,000 and $7,500"; not gas-specific |
| Roof, asphalt | $5,000–$15,000 | "between $5,000 and $15,000" ([page](https://www.homestars.com/roofing/price-guides/roofing-cost)) | on page, conflict | per-size table, national average: $10,000–$24,000 for 2,000 sq ft |
| Roof, metal | $10,000–$30,000 | "ranging from $10,000 to $30,000" (same page) | on page, conflict | per-size table: $13,000–$28,000 for 2,000 sq ft |
| Central AC | $3,000–$7,000 | "Central air conditioners usually cost $3,000 to $7,000" ([page](https://www.homestars.com/heating/price-guides/heating-cooling-cost)) | FAQ only | **cost table: $5,000 – $8,000** |
| Heat pump | $4,000–$8,000 | "heat pumps typically run $4,000 to $8,000" (same page) | FAQ only | **cost table: $7,500 – $15,000+** |
| Sump pump | $300–$1,200 | "The sump pump replacement cost in Canada ranges from $300 to $1,200" ([page](https://www.homestars.com/home-constructions-renovations/price-guides/sump-pump-cost)) | on page | this is replacement; new installs $700–$2,000; headline "around $1,200" |

The sump pump page lives under `home-constructions-renovations/`, not `heating/`.

## US (USD, Angi): not verified

All blocked by the bot check. Nothing below was read.

| System | Your figure | URL from search |
|---|---|---|
| Water heater | $881–$1,827 | https://angi.com/articles/how-much-does-water-heater-installation-cost.htm |
| Furnace, gas | $3,800–$10,000 | https://www.angi.com/articles/common-gas-furnace-prices.htm |
| Roof, overall | $5,910–$13,392 | https://www.angi.com/articles/how-much-does-roof-replacement-cost.htm |
| Roof, metal | $6,043–$18,345 | https://www.angi.com/articles/how-much-does-metal-roofing-cost.htm |
| Roof, asphalt | (you asked if it exists) | https://www.angi.com/articles/how-much-does-shingle-roof-cost.htm (yes, a separate shingle page exists) |
| AC | $3,887–$8,073; ductwork $3,000–$7,500 | https://www.angi.com/articles/how-much-does-installing-new-ac-cost.htm |
| Sump pump | $309–$755 | https://www.angi.com/articles/how-much-does-sump-pump-replacement-cost.htm |
| Boiler (gap) | – | https://www.angi.com/articles/how-much-does-boiler-installation-cost.htm |
| Tankless (gap) | – | https://www.angi.com/articles/how-much-does-tankless-water-heater-cost.htm |
| Cedar shake (gap) | – | https://www.angi.com/articles/how-much-does-cedar-shake-roof-cost.htm |
| Flat roof (gap) | – | https://www.angi.com/articles/how-much-does-flat-roof-replacement-cost.htm |

Unverified hint: search snippets for the water heater page showed $883–$1,807 (labelled 2024 data), and a sister page showed $881–$1,826. Your $881–$1,827 may have moved slightly. Needs the live page.

## Gaps

| Gap | Country | Source | Figure | Note |
|---|---|---|---|---|
| Boiler | CA | [Enercare 2026 Boilers Buyer's Guide](https://www.enercare.ca/ontario/heating/buyers-guide-boilers) | "starts at approximately $11,750" | One Ontario installer's starting price, not a range. HomeStars has no boiler price guide. |
| Cedar shake | CA | [HomeStars new roof cost](https://www.homestars.com/roofing/price-guides/new-roof-cost) | $14 – $20 per sq ft | Per sq ft only. HomeStars' [roof replacement page](https://www.homestars.com/roofing/price-guides/roof-replacement) says $7 - $15. I didn't multiply into totals. |
| Flat roof | CA | HomeStars new roof cost (above) | $7 – $12+ per sq ft (EPDM/TPO) | Per sq ft only. |
| Boiler | US | [HomeGuide](https://homeguide.com/costs/boiler-replacement-cost) | $3,200 to $9,000 | Readable stand-in while Angi is blocked. |
| Tankless | US | [HomeGuide](https://homeguide.com/costs/tankless-water-heater-installation-cost) | $1,400 to $5,600 | Gas $2,100–$5,600, electric $1,400–$3,000. Stand-in. |
| Cedar shake | US | [This Old House](https://www.thisoldhouse.com/roofing/new-roof-cost) | $26,302 average (2,000 sq ft) | Average only. Stand-in. |
| Flat roof | US | [This Old House](https://www.thisoldhouse.com/roofing/flat-roof-replacement-cost) | $11,311 to $37,709 (2,000 sq ft) | Stand-in. Angi snippet (unverified) was far lower, $3,332–$11,558. |

## Cross-checks (independent of Angi Inc.)

HomeStars, Angi and HomeAdvisor are all Angi Inc. brands, so I rejected any second source that credits one of them (list in the JSON).

| System | Country | Source | Figure | Versus your figure |
|---|---|---|---|---|
| Furnace | CA | [Home Depot Canada](https://www.homedepot.ca/en/home/ideas-how-to/heating-and-cooling/cost-install-gas-furnace.html) | $4,100 to $9,500 installed, average $6,800 | High end $2,750 above HomeStars' $6,750. |
| Roof | CA | [IKO](https://www.iko.com/na/blog/how-much-does-a-new-roof-cost/) | city ranges: Toronto $7,000–$31,000, B.C. $7,000–$26,000, Calgary $6,000–$21,000, Montreal $6,000–$26,000 CAD | **High ends roughly double** HomeStars' $15,000 asphalt top. Material not stated for Canada. |
| Furnace | US | [HomeGuide](https://homeguide.com/costs/gas-furnace-prices) | $3,800 to $12,000 installed | Same low end, high end $2,000 above. |
| Roof | US | [This Old House](https://www.thisoldhouse.com/roofing/new-roof-cost) (Homewyse data) | averages for 2,000 sq ft: asphalt $10,319, metal $38,593 | Asphalt fits inside Angi's listed range. **Metal average is about double** the top of Angi's listed $6,043–$18,345. |

Rejected as not independent: Carrier Canada furnace and HVAC pages (credit HomeAdvisor; the CAD figures are the US $3,800–$10,000 × 1.35), Carrier Canada boiler (US This Old House figure, no currency), Carrier US furnace pages, and This Old House's furnace page (all HomeAdvisor-based).

## Your decisions

1. **Angi:** you could tick the "Verify you are human" box yourself in the browser pane, then I can read the pages; or save them from Safari, as with the StatCan file; or drop Angi for HomeGuide / This Old House.
2. **HomeStars conflicts:** keep your intro/FAQ figures, or use the table figures (AC $5,000–$8,000, heat pump $7,500–$15,000+)?
3. **Roof spread:** IKO's Canadian and This Old House's US metal figures are well above the current ranges. Widen, or keep and footnote?
4. **Cedar shake and flat roof in Canada:** only per-sq-ft rates exist. Show a per-sq-ft line, or work out a total for a typical roof size?
5. **Canadian boiler:** one Ontario starting price only. Use it, or leave boiler without a cost?

## Decisions applied (2026-11-30)

The JSON now has `pdf_low` / `pdf_high` / `pdf_note` on each entry: the range and note the PDF shows.

| System (Canada) | PDF range | Note | Why |
|---|---|---|---|
| Water heater, tank | $1,100–$3,000+ | | main cost table (decision 2) |
| Water heater, tankless | $3,000–$6,500+ | | main cost table |
| Furnace | $4,000–$6,750+ | can run higher in big cities | table's High-Efficiency row; Home Depot Canada goes to $9,500 |
| Roof, asphalt | $5,000–$15,000 | can run higher in big cities | stated range (tables are by roof size); IKO city ranges go to $21,000–$31,000 |
| Roof, metal | $10,000–$30,000 | can run higher in big cities | as above |
| Central AC | $5,000–$8,000 | | main cost table (was FAQ $3,000–$7,000) |
| Heat pump | $7,500–$15,000+ | | main cost table (was FAQ $4,000–$8,000) |
| Sump pump | $300–$1,200 | | stated replacement range |
| Cedar shake, flat roof, boiler | none | Costs vary widely. Get a quote from a licensed pro. | decision 4 |

US metal roof: no range until the Angi page is confirmed (decision 3).

## My recommendations on the rest (one line each)

- **Furnace and water heater tables:** use the table rows as above (the furnace High-Efficiency row only adds a "+" to your figure).
- **Canadian roof:** keep the stated ranges, since the page's tables are priced by roof size and don't give one comparable range.
- **Sump pump:** keep $300–$1,200, because the forecast is about replacing a pump the buyer already has.
- **"Well above" rule:** add the big-city note only when the cross-check top is 30% or more above ours; that covers Canada furnace and roof, not US furnace (HomeGuide $12,000 is 20% above $10,000).
- **US gaps (boiler, tankless, cedar shake, flat roof):** take them from Angi if it unlocks, otherwise HomeGuide, matching decision 1, and drop the This Old House stand-ins.

## US switched to HomeGuide (2026-11-30, later)

Angi is skipped. HomeGuide is the US primary for every system and This Old House is the cross-check. Same rules: main cost table, and "can run higher in big cities" where the cross-check's top is 30% or more above ours. The earlier Angi rows stay in the JSON marked `skipped_by_decision`; the earlier This Old House and HomeGuide stand-ins were replaced by the rows below.

| System (US) | PDF range (HomeGuide) | Note | HomeGuide page | This Old House cross-check |
|---|---|---|---|---|
| Water heater, tank | $600–$3,100 | | [water heater](https://homeguide.com/costs/water-heater-installation-cost), main table (40–50 gal) | $600–$1,800 for 40–50 gal ([page](https://www.thisoldhouse.com/plumbing/water-heater-installation-cost)) |
| Water heater, tankless | $1,400–$5,600 | | [tankless](https://homeguide.com/costs/tankless-water-heater-installation-cost) | $1,200–$3,500 ([page](https://www.thisoldhouse.com/plumbing/tankless-water-heater-installation-cost)) |
| Furnace, gas | $3,800–$12,000 | | [gas furnace](https://homeguide.com/costs/gas-furnace-prices) | $3,800–$10,000, but based on HomeAdvisor ([page](https://www.thisoldhouse.com/heating-cooling/furnace-cost)) |
| Roof, asphalt | $7,500–$14,000 | | [roof replacement](https://homeguide.com/costs/roof-replacement-cost), by-type table | $10,319 average, 2,000 sq ft ([page](https://www.thisoldhouse.com/roofing/new-roof-cost)) |
| Roof, metal | $7,500–$40,000 | | same table (metal page agrees) | $38,593 average |
| Roof, cedar shake | $12,900–$28,200 | | same table | $26,302 average |
| Roof, flat | $4,000–$16,800 | can run higher in big cities | [flat roof](https://homeguide.com/costs/flat-roof-replacement-cost) | $11,311–$37,709 ([page](https://www.thisoldhouse.com/roofing/flat-roof-replacement-cost)) |
| Central AC | $5,000–$8,300 | | [AC](https://homeguide.com/costs/install-ac-unit-cost), main table, entry-level row | $6,345–$10,575 ([page](https://www.thisoldhouse.com/heating-cooling/air-conditioner-costs)), 27% above |
| Sump pump | $400–$700 | can run higher in big cities | [sump pump](https://homeguide.com/costs/sump-pump-installation-cost), replacement section | $350–$1,000, credits Fixr and Angi ([page](https://www.thisoldhouse.com/plumbing/sump-pump-cost)) |
| Boiler | $3,200–$9,000 | | [boiler](https://homeguide.com/costs/boiler-replacement-cost), installation cost table | $4,500–$10,000 ([page](https://www.thisoldhouse.com/heating-cooling/boiler-replacement-cost)) |

Flags:
- **US cedar shake:** HomeGuide contradicts itself. Its roof table says $12,900–$28,200, but its own cedar page says real cedar costs $25–$30 per sq ft, which is $50,000–$60,000 for a 2,000 sq ft roof.
- **US sump pump:** the HomeGuide page was written in August 2023, the oldest in the set.
- **US AC:** the main table's entry-level row is used. The same page lists central AC by type at $5,300–$10,500.

My recommendations (one line each):
- **US cedar shake:** show no range, same as Canada ("Costs vary widely. Get a quote from a licensed pro."), because HomeGuide's two pages disagree by about double.
- **US sump pump note:** drop the big-city note, since the only cross-check above it leans on Angi data.
- **AC at 27% above:** keep it without a note, unless you want the line at 25%.
- **US heat pump:** not on your US list; if the PDF needs one, HomeGuide's AC page gives air-source $8,000–$15,000 installed.

## Final decisions (2026-11-30)

- **US cedar shake:** no range; show "Costs vary widely. Get a quote from a licensed pro."
- **US metal roof:** no range (too wide to help); same message.
- **US sump pump:** $400–$700, no big-city note; source page dated 2023-08-26 (noted in the JSON).
- **US furnace:** $3,800–$12,000; no independent cross-check yet (This Old House's figure is HomeAdvisor-based).
- **US AC:** no note (under the 30% rule, now confirmed).

US flat roof keeps its big-city note. Cost sources task closed.


---

## Round 2 (2026-12-02): missing systems

Dapo asked for HomeStars first for Canada, then Angi/HomeAdvisor for the US. Angi's oil furnace page showed a "Just a moment..." human check (HTTP 403) and wasn't read. The HomeAdvisor pages opened in the browser pane. All the rows below are in `data/costs/whats-coming-sources.json`.

| System | Country | Range the PDF shows | Page | Conflicts on the page or the same site |
|---|---|---|---|---|
| Oil furnace | CA | $6,750 – $10,000 | HomeStars, How Much Does a New Furnace Cost in Canada? (main table) | none |
| Electric furnace | CA | $2,000 – $7,000 | same page, main table | HomeStars furnace replacement page: "Electric Furnace $1,000 - $3,000" (installation cost) |
| Mini-split | CA | $3,000 – $7,000 (single zone) | HomeStars, HVAC System Costs in Canada in 2026 (main table) | HomeStars heating and cooling page FAQ: $2,000 to $5,000 |
| Oil furnace | US | $6,750 – $10,000 | HomeAdvisor, furnace replacement (furnace-type table) | the same page's text says "or more" |
| Electric furnace | US | $2,240 – $8,116 | HomeAdvisor, electric furnace page (headline range) | HomeAdvisor furnace replacement table: $2,000 – $7,000 |
| Mini-split | US | $3,000 – $8,000 | HomeAdvisor, ductless heat pump page (headline range) | HomeAdvisor mini split AC page gives two different ranges ($2,000 – $14,500 and $700 – $14,500), so it wasn't used |
| Heat pump | US | $4,500 – $8,000 | HomeAdvisor, heat pump page (air-source row of the type table) | the page headline for all types: $4,236 – $7,943 |

**Things to know:**
- **Same numbers in both countries.** HomeStars' Canadian electric and oil furnace figures ($2,000 – $7,000 and $6,750 – $10,000) are the same numbers as HomeAdvisor's US furnace table. Both sites belong to Angi Inc., so the Canadian figures may not be Canadian prices.
- **No cross-checks this round,** so no "can run higher in big cities" notes were considered.


---

## Round 3 (2026-12-02): real Canadian prices; HomeGuide for the US

Dapo's decisions on fcbf555:
- Canadian figures that match HomeAdvisor's US table aren't real Canadian prices.
- The US uses HomeGuide as the primary source and This Old House as the cross-check, as for the other systems.

**Canada**

| System | Before | Now | Source |
|---|---|---|---|
| Oil furnace | $6,750 – $10,000 (HomeStars, same as HomeAdvisor US) | **$4,000 – $8,000** | Enbridge Sustain (Enbridge Inc., a Canadian utility company that sells and leases heating equipment), "What Does a New Furnace Cost in Canada?" (22 June 2026): "Oil furnaces and electric furnace replacements can vary by province, but average costs typically range between $4,000 and $8,000." |
| Electric furnace | $2,000 – $7,000 (HomeStars, same as HomeAdvisor US) | **$4,000 – $8,000** | same page and sentence: one range for oil and electric together |
| Mini-split | $3,000 – $7,000 (HomeStars) | unchanged | no match found on the HomeAdvisor pages that open |
| Heat pump | $7,500 – $15,000+ (HomeStars) | unchanged | no match found on the HomeAdvisor pages that open |

- **Home Depot Canada:** its furnace pages give gas furnace prices only, with no oil or electric figure.
- **Carrier Canada:** gives oil furnaces "$6,750 - $10,000" in search results, the same HomeAdvisor numbers, so it wasn't used.
- **The match check:** the HomeAdvisor pages compared were the HVAC hub, heat pump, ductless heat pump, mini split AC and furnace replacement pages. Angi's pages sit behind a human check and couldn't be compared.

**US** (HomeAdvisor rows dropped)

| System | Now (HomeGuide) | Cross-check (This Old House) |
|---|---|---|
| Oil furnace | $2,500 – $6,000 (headline "Average replacement cost") | $6,750 – $10,000, based on HomeAdvisor, so not independent |
| Electric furnace | $1,900 – $5,600 | $2,000 – $7,000, based on HomeAdvisor, so not independent |
| Mini-split | $2,000 – $4,000 (single zone; page dated September 2024) | $3,250 single-zone average (Homewyse and a survey): inside the range |
| Heat pump | $10,000 – $25,000+ (air source) | $8,007 average (Homewyse and a survey): below the range |

No big-city notes were added. The only cross-check well above its range (oil furnace, 67% above) isn't independent.

### Cost rows the PDF shows with no independent cross-check

| Country | System | Range shown (source) | Why |
|---|---|---|---|
| CA | ac_central | $5,000 – $8,000 (HomeStars (Angi Inc.)) | no cross-check |
| CA | furnace_electric | $4,000 – $8,000 (Enbridge Sustain (Enbridge Inc.)) | no cross-check |
| CA | furnace_oil | $4,000 – $8,000 (Enbridge Sustain (Enbridge Inc.)) | no cross-check |
| CA | heat_pump | $7,500 – $15,000+ (HomeStars (Angi Inc.)) | no cross-check |
| CA | mini_split | $3,000 – $7,000 (HomeStars (Angi Inc.)) | no cross-check |
| CA | roof_metal | $10,000 – $30,000 (HomeStars (Angi Inc.)) | no cross-check |
| CA | sump_pump | $300 – $1,200 (HomeStars (Angi Inc.)) | no cross-check |
| CA | water_heater_tank | $1,100 – $3,000+ (HomeStars (Angi Inc.)) | no cross-check |
| CA | water_heater_tankless | $3,000 – $6,500+ (HomeStars (Angi Inc.)) | no cross-check |
| US | furnace_electric | $1,900 – $5,600 (HomeGuide) | cross-check not independent: This Old House |
| US | furnace_gas | $3,800 – $12,000 (HomeGuide) | cross-check not independent: This Old House |
| US | furnace_oil | $2,500 – $6,000 (HomeGuide) | cross-check not independent: This Old House |
| US | sump_pump | $400 – $700 (HomeGuide) | cross-check not independent: This Old House |

Canadian metal roof: its "can run higher in big cities" note came from the IKO city ranges, which are filed as an asphalt cross-check because IKO does not say what material they cover.


### US heat pump corrected (2026-12-02)

Dapo asked whether $10,000 – $25,000+ is HomeGuide's replacement figure for an air-source heat pump.

**It isn't.**
- That figure is on HomeGuide's general heat pump page, in the "Average cost installed" table.
- The table's footnote says "*Including air handler installation".
- The page gives no separate replacement figure.

**The row now uses HomeGuide's dedicated air-source page:** "How Much Does an Air-Source Heat Pump Cost? (2026)", dated 5 December 2025, at **$4,000 – $12,000**.
- The headline, the main table by home size, and the "Central ducted air-source heat pump" row all give that range.
- Its cost breakdown has no ductwork; the page says new ductwork adds to the cost.
- The page doesn't use the word "replacement".
- This Old House's $8,007 average falls inside it, so there's no note.

**Enbridge Sustain:** the source note now says it sells furnaces and furnace leases (lease-to-own, "$0 upfront costs"). It stays on the no-independent-cross-check list.
