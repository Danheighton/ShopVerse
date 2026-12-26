# @shopverse/plugin-canada — Canada region pack

GST/HST/PST/QST by province, CAD formatting and Canadian postal-code
validation for ShopVerse. Mirrors `shopverse-us`, `shopverse-india`,
`shopverse-id` and `shopverse-au`.

## Tax table

The rate is chosen by the destination province (`shippingAddress.state`,
2-letter code or full name). One breakdown component per tax; each
component is rounded to whole cents before summing.

| Province | Tax | Rate |
|---|---|---|
| AB | GST | 5% |
| BC | GST 5% + PST 7% | 12% |
| MB | GST 5% + PST 7% | 12% |
| NB | HST | 15% |
| NL | HST | 15% |
| NS | HST | 15% |
| NT | GST | 5% |
| NU | GST | 5% |
| ON | HST | 13% |
| PE | HST | 15% |
| QC | GST 5% + QST 9.975% | 14.975% |
| SK | GST 5% + PST 6% | 11% |
| YT | GST | 5% |

Worked example — `$100.00` in Quebec:

```json
{
  "province": "QC",
  "currency": "CAD",
  "components": [
    { "name": "GST", "rate": 0.05, "amount": 5.00 },
    { "name": "QST", "rate": 0.09975, "amount": 9.98 }
  ],
  "totalTax": 14.98
}
```

The 9.975% QST is applied to the base and then rounded to cents — it is
not rounded to 10% first, and the total is the sum of the rounded
components (no drift between lines and total).

## Enable it

`TaxStrategy` is single-mode: exactly one region pack may be active. In
`backend/plugins.config.ts`:

```ts
{ id: '@shopverse/plugin-canada', source: 'workspace',
  workspacePath: './plugins/shopverse-ca/src', enabled: true },
// and set enabled: false on plugin-india and plugin-us
```

With no region pack enabled, orders fall back to `StoreSettings.taxRate`.

## Helpers

```ts
import { formatCAD, parseCAD, validateCanadianAddress, computeCanadaTax } from '@shopverse/plugin-canada';

formatCAD(1500);                     // '$1,500.00'
formatCAD(1500, 'fr-CA');            // '1 500,00 $'
parseCAD('1 500,00 $');              // 1500
computeCanadaTax(100, 'ON');         // { amount: 13, rate: 0.13, breakdown: { HST: 13 } }
computeCanadaTax(100, 'QC');         // { amount: 14.98, rate: 0.14975, breakdown: { GST: 5, QST: 9.98 } }

validateCanadianAddress({
  street: '12 King St W',
  city: 'Toronto',
  province: 'Ontario',
  postalCode: 'm5h2n2',
});
// { valid: true, errors: [], normalized: { …, province: 'ON', postalCode: 'M5H 2N2' } }
```

The postal-code validator checks the `A1A 1A1` shape and the province
designator letter (K/L/M/N/P = ON, G/H/J = QC, T = AB, …). It does not
verify the code against Canada Post's database.

## Out of scope

Quebec's special rules for books, zero-rated exports, provincial
point-of-sale rebates (e.g. Ontario books), First Nations GST relief, and
live rate lookups. Those are roadmap items, not part of this pack.

## Tests

`backend/src/common/shopverse-ca.spec.ts` covers every province (100 CAD
→ ON 13 HST, QC 5 GST + 9.98 QST, AB 5 GST), component rounding, unknown
province fallback, the CAD round-trip, province normalisation and the
postal-code validator. Run from `backend/`: `npx jest shopverse-ca`.
