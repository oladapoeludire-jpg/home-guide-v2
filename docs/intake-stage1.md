# Intake spec: Stage 1 (before the guide)

Spec only; no form is built yet. Carried over from the Stage 1 intake approved in the old guide project (PRODUCT.md §12, approved 2026-11-09), with one change from Step 7: a flood question (screen 7b) moves here from Stage 2.

## Form rules
- "Takes about 2 minutes" at the top, with a progress bar.
- One question per screen on mobile; each tick-box list is a single screen.
- Every question has a "Not sure" option, except postal code (required) and the delivery fields.
- Follow-ups appear only when relevant.

## Screens

| # | Screen | Answers | Feeds |
|---|--------|---------|-------|
| 1 | ZIP / postal code | text (required) | climate lookup (first 3 characters in Canada, 5-digit ZIP in the US), `province` |
| 2 | Home type | detached, townhouse, condo, mobile, not sure | `home_type` |
| 3 | Year built | before 1950, 1950–79, 1980–99, 2000–14, 2015+, not sure | `year_built` |
| 4 | Main heating + age | gas/propane furnace, oil furnace, electric furnace, boiler, heat pump, ductless mini-split, electric baseboard, in-floor, wood stove, other, not sure · age ranges | `heating_type` |
| 4a | *Only if boiler:* fuel | gas, oil, electric, not sure | `boiler_fuel` |
| 5 | Cooling | central AC, heat pump, mini-split, window units, evaporative, none, not sure | `cooling_type` |
| 6 | Water heater + age | gas tank, electric tank, gas tankless, electric tankless, heat pump, not sure · age ranges | `water_heater_type` |
| 7 | Foundation | finished basement, unfinished basement, crawl space, slab, not sure | `foundation` |
| 7a | *Only if basement or crawl space:* tick any | sump pump, backwater valve, window wells, French drain, not sure | matching `has_*` flags |
| **7b** | **Flooding: Has your home ever flooded, or is it in or near a mapped flood area?** | **yes, no, not sure** | **`flood_prone`** |
| 8 | How long have you owned the home? | less than 1 year, 1–5, more than 5, not sure | First 90 days vs Catch-up |
| 9 | Inside your home: tick any (one screen) | wood fireplace, gas fireplace, wood stove, chimney, whole-house humidifier, dehumidifier, radon system, generator, water leak sensors, skylights, gutters, attached garage, dishwasher, garbage disposal, gas stove, clothes dryer | matching `has_*` flags |
| 10 | Outside your home: tick any (one screen) | deck (wood / composite), porch, balcony, patio (concrete / pavers / stone), fence, pergola or gazebo, shed, retaining wall, lawn or garden, sprinkler system, pool, hot tub, gas grill, trees that could reach the house or power lines, private well, septic system | matching `has_*` flags, `deck_material`, `patio_material`, `water_source`, `sewer` |
| – | First name and email | for delivery | |

## Flood question (7b): how the answer is used
- `flood_prone` comes from this answer, not from the postal code, because flood zones are set street by street.
- **yes** or **not sure** (or no answer): `flood_prone` applies. Flood tasks (for example flood-season-prep) show.
- **no**: `flood_prone` does not apply, and tasks that require it are left out.
- The after-event task after-flood no longer depends on `flood_prone` (Step 7); it stays in every guide.
- Shown to everyone, including condo owners (units on lower floors and parking levels can flood).

## Safe default
Flood unanswered or "Not sure": treated as yes (the flood task shows). This replaces the old Stage 2 default ("region-level flood flag only").
