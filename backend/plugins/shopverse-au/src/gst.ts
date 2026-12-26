// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

import type { TaxContext, TaxResult, TaxStrategy } from '@shopverse/sdk';

/**
 * GST — Australia's Goods and Services Tax.
 *
 * Statutory position this pack encodes (A New Tax System (Goods and Services
 * Tax) Act 1999):
 *   - Standard rate: 10% (s 9-70), flat nationwide. There is no state-level
 *     sales tax in Australia — the states are funded through the GST
 *     distribution, not their own rate.
 *   - GST-free supplies (s 38-…): basic food, health, education, childcare,
 *     medical, exports. Selected via the optional `category` hint, because
 *     the kernel cart does not carry an Australian GST classification.
 *   - Taxable amount is GST-exclusive (the kernel's TaxContext.taxableAmount
 *     is the pre-tax base), so GST = round(taxableAmount × 0.10, 2).
 *
 * Rounding: cents, half-up (Math.round on the cent value), matching how
 * Australian invoices are issued. Unlike shopverse-id (whole rupiah),
 * AUD has a circulating minor unit.
 */

/** Standard GST rate (A New Tax System (GST) Act 1999, s 9-70). */
export const GST_RATE = 0.1;

/** GST-free supply categories (s 38-…). Matched case-insensitively. */
export const GST_FREE_CATEGORIES: ReadonlySet<string> = new Set([
  'health',
  'medical',
  'education',
  'childcare',
  'food',
  'exports',
  'religious',
]);

export interface GstOptions {
  /** Override the rate. Defaults to {@link GST_RATE}. */
  readonly rate?: number;
  /** Optional category hint; a value in {@link GST_FREE_CATEGORIES} → 0. */
  readonly category?: string;
}

/** Round a money value to whole cents (half-up). */
export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Resolve the GST rate for a set of options (0 for GST-free supplies). */
export function resolveGstRate(options: GstOptions = {}): number {
  if (options.category) {
    const cat = options.category.trim().toLowerCase();
    if (GST_FREE_CATEGORIES.has(cat)) return 0;
  }
  return options.rate ?? GST_RATE;
}

/** Pure GST computation, exported so it can be unit-tested without Nest. */
export function computeGst(taxableAmount: number, options: GstOptions = {}): TaxResult {
  const rate = resolveGstRate(options);
  const amount = roundCents(taxableAmount * rate);
  return {
    amount,
    rate,
    breakdown: rate === 0 ? undefined : { GST: amount },
  };
}

/**
 * Build the GST {@link TaxStrategy} registered by this pack.
 *
 * GST is flat nationwide, so the shipping address is not consulted — the
 * strategy returns the same rate for every destination. A non-AUD context
 * still computes the rate; the kernel converts or stores in store currency.
 */
export function createGstTaxStrategy(options: GstOptions = {}): TaxStrategy {
  return {
    meta: { id: 'australia-gst', mode: 'single' },
    compute(ctx: TaxContext) {
      const rate = resolveGstRate(options);
      const amount = roundCents(ctx.taxableAmount * rate);
      return Promise.resolve({
        amount,
        rate,
        breakdown: rate === 0 ? undefined : { GST: amount },
      });
    },
  };
}

/** Default strategy instance: standard 10% GST. */
export const australiaGstTaxStrategy: TaxStrategy = createGstTaxStrategy();
