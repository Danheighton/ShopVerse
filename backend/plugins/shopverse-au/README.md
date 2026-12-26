# @shopverse/plugin-australia — Australia region pack

GST, AUD formatting and Australian state/postcode validation for ShopVerse.
Mirrors `shopverse-us`, `shopverse-india` and `shopverse-id`.

## What it registers

A single `TaxStrategy` (`australia-gst`):

| Case | Rate | Notes |
|---|---|---|
| Standard taxable supply | **10%** | A New Tax System (GST) Act 1999, s 9-70 — flat nationwide |
| GST-free supplies | **0%** | `health`, `medical`, `education`, `childcare`, `food`, `exports`, `religious` |

The taxable amount is the GST-exclusive base (`TaxContext.taxableAmount`),
so `$100.00` → `$10.00` GST. Amounts are rounded to whole cents (half-up);
AUD has a circulating minor unit, so unlike `shopverse-id` (whole rupiah)
the result keeps 2 decimals. The result carries `breakdown: { GST: amount }`.

Australia has no state-level sales tax, so the strategy is flat and does
not consult the shipping address.

## Enable it

`TaxStrategy` is single-mode: exactly one region pack may be active. In
`backend/plugins.config.ts`:

```ts
{ id: '@shopverse/plugin-australia', source: 'workspace',
  workspacePath: './plugins/shopverse-au/src', enabled: true },
// and set enabled: false on plugin-india and plugin-us
```

With no region pack enabled, orders fall back to `StoreSettings.taxRate`.

## Using the helpers directly

```ts
import { formatAUD, parseAUD, validateAustralianAddress, computeGst } from '@shopverse/plugin-australia';

formatAUD(1500);                 // '$1,500.00'
parseAUD('A$1,500.00');          // 1500
computeGst(100);                  // { amount: 10, rate: 0.1, breakdown: { GST: 10 } }

validateAustralianAddress({
  street: '12 Smith St',
  suburb: 'Darwin City',
  state: 'NT',
  postcode: '0800',
});
// { valid: true, errors: [], normalized: { … state: 'NT', postcode: '0800' } }
```

The state normaliser accepts the 8 abbreviations and their full names
(`new south wales` → `NSW`, `victoria` → `VIC`, …). Postcodes are kept
as strings so the leading zero of NT postcodes (08xx) survives.

## Out of scope

Mixed-tax apportionment, product-level GST classification, wine equalisation
tax (WET), luxury car tax (LCT), and the GST-free export evidence rules.
Those are roadmap items, not part of this pack.

## Tests

`backend/src/common/shopverse-au.spec.ts` covers the 10% GST, cent
rounding, GST-free categories, the AUD round-trip, state canonicalisation
and the postcode validator. Run from `backend/`: `npx jest shopverse-au`.
