# Plan format changelog

Versions follow three numbers (docs/architecture.md, Block 3):
- **Major:** a breaking change (a field renamed, removed or changed in meaning). Every writer has to change.
- **Minor:** a new optional field. Old writers keep working.
- **Patch:** wording in the schema's descriptions only.

## 1.0.0 (2026-12-01)

First version, from docs/architecture.md and the worksheet spec's "What the writer step needs from the engine".
- `meta`: plan, engine, data, lookup and answers versions, and `as_of` (the engine's "today").
- `home`: first name, postal code and lookup key, country, province or state, place name ("near …" or "in …"), home type, year built, and every answer after defaults.
- `units`: currency and its Service log heading, temperature unit, date format.
- `climate`: the climate box (flags that apply, unknown flags, dates, confidence, frost group, estimated mark).
- `tasks`, `after_storm`: resolved task text with dates, repeat rule and season windows.
- `systems`: My home and What's coming rows.
- `emergency`: shutoffs, who to call, contractor trades.
- `credits`: lines every writer must print (GeoNames, Forest Service).
