# Typical lifespans: sources

Report only. Pages read 2026-11-30. Machine-readable version: [`data/costs/lifespan-sources.json`](../costs/lifespan-sources.json), next to the cost sources. Nothing in `data/tasks/`, `data/raw/` or the worksheet spec changed. `data/systems.json` isn't written yet: it waits for your choices below.

Your order: (1) Natural Resources Canada or Health Canada, (2) US Department of Energy (DOE) or ENERGY STAR, (3) InterNACHI chart, (4) manufacturer or insurer. Canadian first where Canada has one. City governments count as official (your Step 2 rule).

## Headline

- **Canada has federal figures for only two systems:** heat pump (NRCan, 15 to 20 years) and central AC (NRCan, "15 years or longer"). Health Canada has none. For everything else I offer the US federal figure for both countries.
- **DOE covers water heaters, furnaces, boiler, heat pump and AC.** Two of its sources are infographics from about 2014 and 2016.
- **No government source covers roofs.** InterNACHI is the top source there, but it gives single figures for asphalt and splits flat roofs by membrane.
- **InterNACHI is usually lower than DOE**, sometimes a lot (AC 7 to 15 vs 15 to 20; tankless 10 vs 20+). Boiler goes the other way (40 vs 15 to 30).
- **No source splits furnaces by fuel.** DOE's one furnace figure lists gas, propane, oil and electricity.

## Recommended figures

"Old" is the unsourced figure from the old PRODUCT.md §6.1, for comparison only.

| System | Recommend | Source | Old | Decision? |
|---|---|---|---|---|
| Water heater, tank | 10–15 | DOE: "Most storage water heaters last 10-15 years" | 8–12 | Yes: InterNACHI says 6 to 12 |
| Water heater, tankless | 20+ (no range exists) | DOE: "tankless water heaters can last more than 20 years"; ENERGY STAR: "a life expectancy of 20 years" | 15–20 | Yes: InterNACHI says 10 |
| Furnace (gas, oil, electric) | 15–30 | DOE heating infographic: furnaces "LIFE EXPECTANCY 15-30 years", fuel "Natural gas, propane, heating oil, electricity" | 15–20 (none for electric) | No |
| Boiler | 15–30 | DOE heating infographic: boilers "15-30 years" | 20–30 | Yes: InterNACHI says 40 |
| Heat pump | 15–20 | NRCan: "Air-source heat pumps have a service life of between 15 and 20 years." | 10–15 | No |
| Central AC | 15–20 | DOE cooling infographic: central "LIFE SPAN: 15-20 years". NRCan: "15 years or longer." | 10–15 | Yes: InterNACHI says 7 to 15 |
| Roof, asphalt | 15–30 | Allstate Canada: "Asphalt shingles last anywhere from 15 to 30 years, depending on type (basic vs. architectural)" | 20–25 | Yes: see below |
| Roof, metal | 40–80 | InterNACHI: "Metal 40 to 80" | 40–70 | Yes: Allstate Canada says 30 to 45 |
| Roof, cedar shake | 30–40 | Cedar Shake & Shingle Bureau: "The average life span is approximately 30 – 40 years." | 25–30 | Yes: see below |
| Roof, flat | your pick | InterNACHI by membrane (below) | 15–25 | Yes |
| Sump pump | about 10 (no official range) | City of Calgary: "Replace your pump every 10 years, or sooner." Wawanesa: "a life expectancy of approximately 10 years." | none | Yes |

## Every source read

| System | Source | Exact quote | Page date |
|---|---|---|---|
| Tank | [DOE Energy Saver guide](https://www.energy.gov/sites/default/files/2022-08/energy-saver-guide-2022.pdf), p. 23 | "Most storage water heaters last 10-15 years" | 2022-08 |
| Tank | [InterNACHI chart](https://www.nachi.org/life-expectancy.htm) | "Water Heater (conventional) 6 to 12" | none shown |
| Tankless | DOE Energy Saver guide, p. 23 | "tankless water heaters can last more than 20 years" | 2022-08 |
| Tankless | [ENERGY STAR gas tankless](https://www.energystar.gov/products/whole_home_tankless_gas_water_heaters/benefits-savings) | "Tankless water heaters have a life expectancy of 20 years" | none shown |
| Tankless | InterNACHI | "Instant (on-demand) Water Heater 10" | none shown |
| Furnace | [DOE heating infographic](https://www.energy.gov/sites/prod/files/2014/01/f6/homeHeating.pdf) | Furnaces: "LIFE EXPECTANCY 15-30 years" | about 2014 |
| Furnace | InterNACHI | "Furnace 15 to 25" | none shown |
| Boiler | DOE heating infographic | Boilers: "LIFE EXPECTANCY 15-30 years" | about 2014 |
| Boiler | InterNACHI | "Boiler 40" (also "Hot-Water and Steam-Radiant Boiler 40") | none shown |
| Heat pump | [NRCan heat pump guide](https://natural-resources.canada.ca/energy-efficiency/energy-star/heating-cooling-heat-pump) | "Air-source heat pumps have a service life of between 15 and 20 years." (ground-source: "about 20 to 25 years") | 2025-12-24 |
| Heat pump | DOE heating infographic | Heat pumps: "LIFE EXPECTANCY 15 years" | about 2014 |
| Heat pump | InterNACHI | "Heat Pump 10 to 15" | none shown |
| Central AC | [NRCan Air Conditioning Your Home](https://natural-resources.canada.ca/energy-efficiency/energy-star/air-conditioning-your-home) | "The life expectancy of a central air conditioner is 15 years or longer." | 2025-01-07 |
| Central AC | [DOE cooling infographic](https://www.energy.gov/sites/prod/files/2016/11/f34/Energy%20Saver%20101%20Infographic%20Home%20Cooling_0.pdf) | Central: "LIFE SPAN: 15-20 years" | about 2016 |
| Central AC | InterNACHI | "Air Conditioner (central) 7 to 15" | none shown |
| Asphalt | [Allstate Canada](https://www.allstate.ca/resources/at-home/recognize-the-signs-to-replace-your-roof) | "Asphalt shingles last anywhere from 15 to 30 years, depending on type (basic vs. architectural)" | 2022-11-15 |
| Asphalt | InterNACHI | "Asphalt Shingles (3-tab) 20"; "Asphalt (architectural) 30" | none shown |
| Asphalt | [City of Calgary roofs](https://www.calgary.ca/environment/resources/climate-ready-measures--roofs.html) | standard 3-tab: "Most products have a life expectancy of up to 20 years." | 2026-11-04 |
| Metal | InterNACHI | "Metal 40 to 80" | none shown |
| Metal | Allstate Canada | "Metal roofing last between 30 and 45 years" | 2022-11-15 |
| Cedar | [Cedar Shake & Shingle Bureau FAQ](https://www.cedarbureau.org/literature-education/product-faq/) | "The average life span is approximately 30 – 40 years." (answer to "What is the average life span of a cedar roof?") | none shown |
| Cedar | Allstate Canada | "Cedar shakes and shingles last anywhere from 30 to 50 years (depending on thickness and quality)" | 2022-11-15 |
| Cedar | InterNACHI | "Wood 25" (generic wood roofing) | none shown |
| Flat | InterNACHI | "BUR (built-up roofing) 30"; "EPDM ... Rubber 15 to 25"; "Modified Bitumen 20"; "TPO 7 to 20" | none shown |
| Flat | Allstate Canada | "Rubber roofing last 10-16 years" | 2022-11-15 |
| Sump | [City of Calgary water management](https://www.calgary.ca/environment/resources/climate-ready-measures-drainage-and-water-management.html) | "Replace your pump every 10 years, or sooner." | 2026-11-04 |
| Sump | [Wawanesa](https://www.wawanesa.com/canada/blog/sump-pump-basics) | "Sump pumps have a life expectancy of approximately 10 years." | none shown |
| Sump | InterNACHI | "Sump Pump 7" | none shown |
| Sump | [Zoeller](https://zoellerpumps.com/case-study/three-decades-running/) | "The answer is seven to ten years depending on the application." | none shown |

Notes on the sources:

- The two DOE infographics are designed posters. I matched each figure to its heading by where the text sits on the page, since the plain text runs together.
- The Zoeller line is on a case-study page about a 31-year-old pump in a septic system. It answers the general question of how long a pump should last, so I've kept it as a cross-check only.
- The Cedar Shake & Shingle Bureau speaks for cedar manufacturers, so it sits in tier 4 with manufacturers. Its figure covers cedar roofs in general. It adds that shakes generally last longer than shingles.
- The Calgary "rubber roof 30-50 years" line is about rubber shingles made from recycled tires, not flat membranes, so I didn't use it.
- Lines like "replace a furnace over 15 years old" (ENERGY STAR) and Calgary's "metal lasts up to four times longer than asphalt" aren't lifespans, so I didn't use them.

## Decisions for you

1. **Tank water heater:** DOE 10–15 (recommended) or InterNACHI 6 to 12?
2. **Tankless:** no source gives a range. Recommend "20+ years" (DOE), with 20 as the number in the Sheet (ENERGY STAR). InterNACHI says 10.
3. **Boiler:** DOE 15–30 (recommended) or InterNACHI 40?
4. **Central AC:** DOE 15–20 (recommended; NRCan's "15 years or longer" agrees) or InterNACHI 7 to 15?
5. **Asphalt roof:** InterNACHI ranks higher but only gives single figures by type (3-tab 20, architectural 30). I won't join them into a range myself. Recommend Allstate Canada's own 15–30, which matches them. Or show by type, or show 20 (InterNACHI 3-tab, and Calgary's "up to 20").
6. **Metal roof:** InterNACHI 40–80 (recommended) or Allstate Canada 30 to 45?
7. **Cedar shake:** Cedar Shake & Shingle Bureau 30–40 (recommended). Allstate Canada says 30 to 50. InterNACHI's "Wood 25" is generic, not cedar.
8. **Flat roof:** pick one. My lean is EPDM 15 to 25 (common rubber membrane on houses; same as the old figure). Other options: show by membrane, or Allstate Canada's rubber 10-16.
9. **Sump pump:** no official range. Recommend "about 10 years" (City of Calgary and Wawanesa, both Canadian). The only range is Zoeller's 7–10 (manufacturer). InterNACHI says 7.

## Gaps

- **Canada, all systems except heat pump and AC:** no NRCan or Health Canada lifespan found. NRCan's "Keeping the Heat In" (whole guide, opened) has none.
- **Not read:** NRCan's [Heating with Gas](https://natural-resources.canada.ca/sites/nrcan/files/energy/pdf/energystar/Heating_With_Gas.pdf) and [Water Heater Guide](https://natural-resources.canada.ca/sites/nrcan/files/oee/files/pdf/equipment/WaterHeaterGuide_e.pdf) PDFs. NRCan's bot check stops curl, and opening PDFs in the browser pane isn't an option. Search snippets don't show a lifespan in either. If you'd like them checked, save them from Safari into `~/home-guide-climate-raw/` and I'll read them.
- **Furnace by fuel:** no source gives separate gas, oil or electric figures.
- **Not asked for, still no figure:** electric baseboard, in-floor heating, wood stove, heat pump water heater (listed as gaps in the worksheet spec). DOE's heating infographic does give "Electric heating: 20+ years" if you want it later.

## Decisions applied (Dapo, 2026-11-30)

Asphalt 15–30 (Allstate Canada); flat roof 15–25 (EPDM, shown as "flat roof"); open-ended figures shown as the source says ("20+ years" tankless, "about 10 years" sump pump); NRCan PDFs skipped, DOE figures stand; my other recommendations applied (tank 10–15, boiler 15–30, central AC 15–20, metal 40–80, cedar 30–40). Status rule: OK below the low end, Watch from low to high, Plan to replace past the high end; open-ended figures are Watch from the stated number. Written to `data/systems.json`; worksheet spec updated.

## Review of 3be2592 (Dapo, 2026-12-04)

- **Electric baseboards: applied.** 20+ years, from the US Department of Energy's home heating sheet (the same sheet as the furnace and boiler figures). Its Electric heating column covers electric resistance heating, which is what baseboards are: "FUEL Electricity ... LIFE EXPECTANCY 20+ years". Open-ended, so no Plan to replace status. There are no cost rows for baseboards.
- **Tile or slate roof: waiting for Dapo.** InterNACHI's life expectancy table (the source for the metal and flat roof figures, read 2026-12-04) gives "Clay/Concrete 100+" and "Slate 60 to 150". The two differ, so there's no single honest figure for "tile or slate". The options: split the roof question into tile (clay or concrete) and slate, or show the lower end both share, "60+ years".

- **Tile or slate roof: applied (review of c7cdd66).** "60+ years" for both, the lower end InterNACHI's two rows share. No form question added.
