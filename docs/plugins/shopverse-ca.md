# shopverse-ca — Canada region pack

`@shopverse/plugin-canada` · tier: pluggable · surface: `TaxStrategy` (+ helpers)

## What it does

- **GST/HST/PST/QST `TaxStrategy`** — per-province table for all 13
  provinces and territories, one breakdown component per tax, each rounded
  to cents (QC: GST 5% + QST 9.975%; ON: HST 13%; AB: GST 5%).
- **CAD helpers** — `formatCAD` (en-CA `$1,500.00`, fr-CA `1 500,00 $`),
  `formatCADNumber`, `parseCAD`.
- **Address validator** — `validateCanadianAddress`, 13 provinces with
  full-name normalisation, and `A1A 1A1` postal-code validation with the
  province designator check.

## Enable

`TaxStrategy` is single-mode. In `backend/plugins.config.ts` set
`enabled: true` on `@shopverse/plugin-canada` and `enabled: false` on
`plugin-india` and `plugin-us`.

## Layout

| Path | What |
|---|---|
| `backend/plugins/shopverse-ca/src/gst.ts` | Province table, `computeCanadaTax`, `createCanadaTaxStrategy` |
| `backend/plugins/shopverse-ca/src/cad.ts` | CAD formatting and parsing |
| `backend/plugins/shopverse-ca/src/address.ts` | Provinces, postal codes, address validation |
| `backend/plugins/shopverse-ca/src/shopverse-ca.module.ts` | Bootstrap registering the strategy |
| `backend/src/common/shopverse-ca.spec.ts` | 22 unit tests |

## Out of scope

Quebec book rules, zero-rated exports, provincial point-of-sale rebates,
First Nations GST relief, live rate lookups.
