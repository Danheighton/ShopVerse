# shopverse-id — Indonesia region pack

`@shopverse/plugin-indonesia` · tier: pluggable · surface: `TaxStrategy` (+ helpers)

## What it does

- **PPN `TaxStrategy`** — 11% standard (UU HPP, effective 1 April 2022),
  12% on luxury goods (*barang mewah*), 0% on the exempt categories.
  Rounded to the nearest whole rupiah; result carries
  `breakdown: { PPN: amount }`.
- **IDR helpers** — `formatIDR`, `formatIDRNumber`, `parseIDR`
  (`Rp1.500.000`, dot thousands separator, no space after `Rp`).
- **Address validator** — `validateIndonesianAddress`, the 38 provinces
  with aliases, and a kode pos range check (10110–99974).

## Enable

`TaxStrategy` is single-mode. In `backend/plugins.config.ts` set
`enabled: true` on `@shopverse/plugin-indonesia` and `enabled: false` on
`plugin-india` and `plugin-us`.

## Layout

| Path | What |
|---|---|
| `backend/plugins/shopverse-id/src/ppn.ts` | PPN rates, `computePpn`, `createPpnTaxStrategy` |
| `backend/plugins/shopverse-id/src/idr.ts` | IDR formatting and parsing |
| `backend/plugins/shopverse-id/src/address.ts` | Provinces, kode pos, address validation |
| `backend/plugins/shopverse-id/src/shopverse-id.module.ts` | Bootstrap registering the strategy |
| `backend/src/common/shopverse-id.spec.ts` | 20 unit tests |

## Out of scope

PPN DTP / DPP *nilai lain*, e-Faktur numbering, NSFP sequence, carrier
pincode serviceability.
