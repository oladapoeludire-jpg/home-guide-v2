# Intake spec: Stage 1 (before the guide)

Spec only; no form is built yet. Carried over from the Stage 1 intake approved in the old guide project (PRODUCT.md §12, approved 2026-11-09), updated in Step 7 (flood question moved here from Stage 2) and on 2026-11-28 (roof moved here from Stage 2, tick-box lists split into 7 grouped screens, email taken from Stripe checkout).

## Form rules
- "Takes about 2 minutes" at the top, with a progress bar.
- One question per screen on mobile; each tick-box list is a single screen.
- Every question has a "Not sure" option, except postal code (required) and the delivery fields.
- Follow-ups appear only when relevant.

### Stage 1: before the guide (target under 2 minutes; updated 2026-11-28)

One question or one group per screen. Every tick-box screen has a large "None of these" button. Email comes from Stripe checkout and isn't asked again.

| # | Screen | Answers | Feeds |
|---|--------|---------|-------|
| 1 | ZIP / postal code | text (required) | region, climate flags, timing anchors |
| 2 | Home type | detached, townhouse, condo, mobile, not sure | `home_type` |
| 3 | Year built | before 1950, 1950–79, 1980–99, 2000–14, 2015+, not sure | `year_built` |
| 4 | Main heating + age | gas/propane furnace, oil furnace, electric furnace, boiler, heat pump, ductless mini-split, electric baseboard, in-floor, wood stove, other, not sure · age ranges | `heating_type` |
| 4a | *Only if boiler:* fuel | gas, oil, electric, not sure | `boiler_fuel` |
| 5 | Cooling | central AC, heat pump, mini-split, window units, evaporative, none, not sure | `cooling_type` |
| 6 | Water heater + age | gas tank, electric tank, gas tankless, electric tankless, heat pump, not sure · age ranges | `water_heater_type` |
| 7 | Foundation | finished basement, unfinished basement, crawl space, slab, not sure | `foundation` |
| 7a | *Only if basement or crawl space:* tick any | sump pump, backwater valve, window wells, French drain, not sure | matching `has_*` flags |
| 8 | Flood | Has your home flooded, or is it in a mapped flood area? yes, no, not sure ("not sure" counts as yes) | `flood_prone` |
| 9 | Roof + age (moved from Stage 2) | asphalt, metal, tile/slate, wood shake, flat, not sure · age ranges; "not sure" age uses the §6.1 build-year estimate | `roof_material`, `roof_age` |
| 10 | How long have you owned the home? | less than 1 year, 1–5, more than 5, not sure | First 90 days vs Catch-up |
| 11 | Heating and fire | wood fireplace, gas fireplace, wood stove, chimney, generator | `has_*` |
| 12 | Air and water safety | whole-house humidifier, dehumidifier, radon system, water leak sensors | `has_*` |
| 13 | Kitchen and laundry | dishwasher, garbage disposal, gas stove, clothes dryer | `has_*` |
| 14 | Roof and garage | gutters, skylights, attached garage | `has_*` |
| 15 | Outdoor living | deck (wood / composite), porch, balcony, patio (concrete / pavers / stone), pergola or gazebo, gas grill | `has_*`, `deck_material`, `patio_material` |
| 16 | Yard | lawn or garden, sprinkler system, fence, shed, retaining wall, trees that could reach the house or power lines | `has_*` |
| 17 | Pool, well and septic | pool, hot tub, private well, septic system | `has_*`, `water_source`, `sewer` |
| – | First name | for the PDF cover | |

Unticked well and septic mean city water and city sewer. Stage 2 no longer asks about the roof or flooding.

## Flood question (screen 8): how the answer is used
- `flood_prone` comes from this answer, not from the postal code, because flood zones are set street by street.
- **yes** or **not sure** (or no answer): `flood_prone` applies. Flood tasks (for example flood-season-prep) show.
- **no**: `flood_prone` does not apply, and tasks that require it are left out.
- The after-event task after-flood no longer depends on `flood_prone` (Step 7); it stays in every guide.
- Shown to everyone, including condo owners (units on lower floors and parking levels can flood).

## Safe default
Flood unanswered or "Not sure": treated as yes (the flood task shows). This replaces the old Stage 2 default ("region-level flood flag only").
