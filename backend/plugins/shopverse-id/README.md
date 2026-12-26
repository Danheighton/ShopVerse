# @shopverse/plugin-indonesia — Indonesia region pack

Pajak Pertambahan Nilai (PPN), rupiah formatting and Indonesian address
validation for ShopVerse. Mirrors `shopverse-us` and `shopverse-india`.

## What it registers

A single `TaxStrategy` (`indonesia-ppn`):

| Case | Rate | Notes |
|---|---|---|
| Standard goods and services | **11%** | UU HPP (Law 7/2021), effective 1 April 2022 |
| Luxury goods (*barang mewah*) | **12%** | PMK 96/2025 — opt in with `createPpnTaxStrategy({ isLuxury: true })` |
| Exempt categories | **0%** | `health`, `education`, `social`, `religious`, `financial-services`, `insurance`, `staples` |

Tax is rounded to the **nearest whole rupiah** — IDR has no circulating
minor unit, so unlike `shopverse-india` (2-decimal paise) the result is an
integer. The result carries `breakdown: { PPN: amount }` for invoice and
audit rendering.

## Enable it

`TaxStrategy` is single-mode: exactly one region pack may be active. In
`backend/plugins.config.ts`:

```ts
{ id: '@shopverse/plugin-indonesia', source: 'workspace',
  workspacePath: './plugins/shopverse-id/src', enabled: true },
// and set enabled: false on plugin-india and plugin-us
```

With no region pack enabled, orders fall back to `StoreSettings.taxRate`.

## Using the helpers directly

```ts
import { formatIDR, parseIDR, validateIndonesianAddress, computePpn } from '@shopverse/plugin-indonesia';

formatIDR(1500000);            // 'Rp1.500.000'
parseIDR('Rp 1.500.000');      // 1500000
computePpn(100000);             // { amount: 11000, rate: 0.11, breakdown: { PPN: 11000 } }

validateIndonesianAddress({
  street: 'Jl. Merdeka No. 1',
  village: 'Kel. Menteng',
  district: 'Kec. Menteng',
  city: 'Jakarta Pusat',
  province: 'DKI Jakarta',
  postalCode: '10110',
});
// { valid: true, errors: [], normalized: { … province: 'DKI Jakarta', postalCode: '10110' } }
```

The address validator accepts the 38 provinces plus common aliases
(`jabar`, `jogja` → `DI Yogyakarta`, `jakarta` → `DKI Jakarta`, …) and
rejects postal codes outside the 10110–99974 range.

## Out of scope

PPN DTP / DPP *nilai lain* (the 11/12 × 11% effective rate for property and
vehicles), e-Faktur numbering and the NSFP sequence, and carrier pincode
serviceability. Those are roadmap items, not part of this pack.

## Tests

`backend/src/common/shopverse-id.spec.ts` covers PPN rounding and rates,
exempt categories, luxury rate, the IDR round-trip and the address validator.
Run from `backend/`: `npx jest shopverse-id`.
