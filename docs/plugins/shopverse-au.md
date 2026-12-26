# shopverse-au — Australia region pack

`@shopverse/plugin-australia` · tier: pluggable · surface: `TaxStrategy` (+ helpers)

## What it does

- **GST `TaxStrategy`** — 10% flat nationwide (A New Tax System (GST) Act
  1999, s 9-70), 0% on the GST-free categories. Rounded to whole cents;
  result carries `breakdown: { GST: amount }`.
- **AUD helpers** — `formatAUD` (`$1,500.00`), `formatAUDNumber`, `parseAUD`.
- **Address validator** — `validateAustralianAddress`, the 8 states and
  territories with abbreviations and full names, and a 4-digit postcode
  check (0200–9999, leading zeros preserved).

## Enable

`TaxStrategy` is single-mode. In `backend/plugins.config.ts` set
`enabled: true` on `@shopverse/plugin-australia` and `enabled: false` on
`plugin-india` and `plugin-us`.

## Layout

| Path | What |
|---|---|
| `backend/plugins/shopverse-au/src/gst.ts` | GST rate, `computeGst`, `createGstTaxStrategy` |
| `backend/plugins/shopverse-au/src/aud.ts` | AUD formatting and parsing |
| `backend/plugins/shopverse-au/src/address.ts` | States, postcodes, address validation |
| `backend/plugins/shopverse-au/src/shopverse-au.module.ts` | Bootstrap registering the strategy |
| `backend/src/common/shopverse-au.spec.ts` | 22 unit tests |

## Out of scope

Mixed-tax apportionment, product-level GST classification, wine
equalisation tax, luxury car tax, GST-free export evidence rules.
