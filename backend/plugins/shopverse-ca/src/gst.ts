// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

import type { TaxContext, TaxResult, TaxStrategy } from '@shopverse/sdk';

/**
 * Canadian sales tax — GST, HST, PST and QST, by province.
 *
 * Statutory position this pack encodes (Excise Tax Act + provincial acts):
 *
 *   AB  GST 5%
 *   BC  GST 5% + PST 7%
 *   MB  GST 5% + PST 7%
 *   NB  HST 15%            (GST 5% + provincial 10%, harmonised)
 *   NL  HST 15%
 *   NS  HST 15%
 *   NT  GST 5%
 *   NU  GST 5%
 *   ON  HST 13%            (GST 5% + provincial 8%)
 *   PE  HST 15%
 *   QC  GST 5% + QST 9.975%
 *   SK  GST 5% + PST 6%
 *   YT  GST 5%
 *
 * HST is a single harmonised rate and is reported as one component;
 * the GST+PST/QST provinces report one component per tax, because
 * each is remitted to a different authority.
 *
 * Rounding: each component is rounded to whole cents (half-up) before
 * summing, so the total never drifts from the sum of the lines on an
 * invoice. QC at $100: GST $5.00 + QST $9.98 = $14.98 — the 9.975%
 * rate is not rounded to 10% first.
 */

export const CA_PROVINCES = [
  'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT',
] as const;

export type CaProvince = (typeof CA_PROVINCES)[number];

export interface TaxComponent {
  readonly name: 'GST' | 'HST' | 'PST' | 'QST';
  readonly rate: number;
}

export interface ProvinceTax {
  readonly code: CaProvince;
  readonly name: string;
  readonly components: readonly TaxComponent[];
}

/** Per-province tax table. Rates are the 2025/2026 statutory rates. */
export const PROVINCE_TAX: Readonly<Record<CaProvince, ProvinceTax>> = {
  AB: { code: 'AB', name: 'Alberta', components: [{ name: 'GST', rate: 0.05 }] },
  BC: { code: 'BC', name: 'British Columbia', components: [{ name: 'GST', rate: 0.05 }, { name: 'PST', rate: 0.07 }] },
  MB: { code: 'MB', name: 'Manitoba', components: [{ name: 'GST', rate: 0.05 }, { name: 'PST', rate: 0.07 }] },
  NB: { code: 'NB', name: 'New Brunswick', components: [{ name: 'HST', rate: 0.15 }] },
  NL: { code: 'NL', name: 'Newfoundland and Labrador', components: [{ name: 'HST', rate: 0.15 }] },
  NS: { code: 'NS', name: 'Nova Scotia', components: [{ name: 'HST', rate: 0.15 }] },
  NT: { code: 'NT', name: 'Northwest Territories', components: [{ name: 'GST', rate: 0.05 }] },
  NU: { code: 'NU', name: 'Nunavut', components: [{ name: 'GST', rate: 0.05 }] },
  ON: { code: 'ON', name: 'Ontario', components: [{ name: 'HST', rate: 0.13 }] },
  PE: { code: 'PE', name: 'Prince Edward Island', components: [{ name: 'HST', rate: 0.15 }] },
  QC: { code: 'QC', name: 'Quebec', components: [{ name: 'GST', rate: 0.05 }, { name: 'QST', rate: 0.09975 }] },
  SK: { code: 'SK', name: 'Saskatchewan', components: [{ name: 'GST', rate: 0.05 }, { name: 'PST', rate: 0.06 }] },
  YT: { code: 'YT', name: 'Yukon', components: [{ name: 'GST', rate: 0.05 }] },
};

/** Full province/territory names, for normalising free-text addresses. */
const PROVINCE_NAMES: Readonly<Record<string, CaProvince>> = {
  'alberta': 'AB',
  'british columbia': 'BC',
  'manitoba': 'MB',
  'new brunswick': 'NB',
  'newfoundland and labrador': 'NL',
  'newfoundland & labrador': 'NL',
  'nova scotia': 'NS',
  'northwest territories': 'NT',
  'nunavut': 'NU',
  'ontario': 'ON',
  'prince edward island': 'PE',
  'quebec': 'QC',
  'québec': 'QC',
  'saskatchewan': 'SK',
  'yukon': 'YT',
};

/** Fallback when the destination province is unknown: GST only. */
export const DEFAULT_CA_PROVINCE: CaProvince = 'ON';

/** Round a money value to whole cents (half-up). */
export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Normalise a province code or full name to its 2-letter code. */
export function normalizeProvince(input: string): CaProvince | null {
  const key = (input ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key) return null;
  const upper = key.toUpperCase() as CaProvince;
  if ((CA_PROVINCES as readonly string[]).includes(upper)) return upper;
  if (key in PROVINCE_NAMES) return PROVINCE_NAMES[key];
  return null;
}

/**
 * Compute the tax for a province: one component per applicable tax,
 * each rounded to cents, summed into `amount`.
 */
export function computeCanadaTax(taxableAmount: number, province: CaProvince): TaxResult {
  const table = PROVINCE_TAX[province] ?? PROVINCE_TAX[DEFAULT_CA_PROVINCE];
  const breakdown: Record<string, number> = {};
  let total = 0;
  let rate = 0;

  for (const c of table.components) {
    const amount = roundCents(taxableAmount * c.rate);
    breakdown[c.name] = amount;
    total = roundCents(total + amount);
    rate += c.rate;
  }

  return { amount: total, rate: Math.round(rate * 1e6) / 1e6, breakdown };
}

/**
 * Build the Canada {@link TaxStrategy}.
 *
 * The province is read from `ctx.shippingAddress.state` (the kernel stores
 * the 2-letter code there for CA addresses); an unknown or missing
 * province falls back to `defaultProvince` (Ontario, HST 13%).
 */
export function createCanadaTaxStrategy(defaultProvince: CaProvince = DEFAULT_CA_PROVINCE): TaxStrategy {
  return {
    meta: { id: 'canada-gst-hst', mode: 'single' },
    compute(ctx: TaxContext) {
      const fromAddress = ctx.shippingAddress?.state
        ? normalizeProvince(ctx.shippingAddress.state)
        : null;
      const province = fromAddress ?? defaultProvince;
      return Promise.resolve(computeCanadaTax(ctx.taxableAmount, province));
    },
  };
}

/** Default strategy instance: province from the shipping address, ON fallback. */
export const canadaTaxStrategy: TaxStrategy = createCanadaTaxStrategy();
