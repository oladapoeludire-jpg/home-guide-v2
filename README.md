# Home Maintenance Guide v2

A personalized home maintenance guide for Dave Says Fix It customers in Canada and the US. A buyer answers a short form, and the engine turns their answers and postal-code climate into a dated plan, delivered as a PDF, a calendar file, a spreadsheet and monthly emails.

This is a fresh build. The only thing carried over from the old guide project is its data. See CLAUDE.md for the product and working rules.

## Folder layout

```
data/               Data block: read-only files the engine reads, plus evidence and review reports
  tasks/              Task list, one JSON file per category
  climate/            Climate lookup (lookup.json, version step9), provenance, termite bands
  costs/              What's coming cost sources; lifespan sources
  systems.json        Typical lifespans (My home, What's coming)
  vocab.json          Intake keys, labels, defaults and derived keys
  emergency.json      Emergency tab rows and Contractors trades (word for word from the worksheet spec)
  places.json         Place names for the City line (from GeoNames)
  schema/             House source format
  review/             Step reports and decisions (not read by the product)
  raw/                Read-only originals from the old project (never edit)
packages/
  plan/               Plan format: plan.schema.json (v1.0.0), types, validatePlan()
  core/               Engine, data loader, answers schema, data validator, pack step
  writers/            Writers that read only the plan: the PDF (docs/writer-pdf.md)
scripts/            Build tools (never run in the product): climate/, places/, checks/
docs/               Specs and the architecture plan (docs/architecture.md)
CLAUDE.md           Project brief and working rules
```

## Commands

Node 24 or later (runs the TypeScript directly). After `npm install`:

```
npm test            # all tests (engine stub, data validator, emergency wording, pack step, plan format)
npm run validate    # check every data file (exit 1 on errors)
npm run typecheck   # TypeScript check
npm run pack-data   # copy the engine data into packages/core/data-packed/ with a manifest
npm run pdf-samples # render sample PDFs from the golden plans into samples/pdf/
npm run golden      # rewrite the five golden plans after a reviewed change (the tests compare them byte for byte)
```
