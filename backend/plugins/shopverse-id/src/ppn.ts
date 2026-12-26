// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

import type { TaxContext, TaxResult, TaxStrategy } from '@shopverse/sdk';

/**
 * PPN — Pajak Pertambahan Nilai, Indonesia's value-added tax.
 *
 * Statutory position this pack encodes:
 *   - Standard rate: 11% (UU HPP / Law 7/2021, effective 1 April 2022).
 *   - Luxury goods (barang mewah, PMK 96/2025): 12%. Selected by the
 *     `isLuxury` flag on the strategy options, not inferred from the cart —
 *     the luxury classification is a goods-level attribute the kernel does
 *     not carry.
 *   - Exempt: a small set of categories (health, education, social, religious,
 *     some staples) which are passed through at 0.
 *
 * Rounding: rupiah has no circulating minor unit, so tax is rounded to the
 * nearest whole rupiah rather than to 2 decimals (compare shopverse-india,
 * which keeps 2 decimals because paise are real money).
 *
 * Roadmap (deliberately out of scope for this pack): PPN DTP / DPP nilai lain
 * (11/12 × 11% effective rate) for the property and vehicle sectors,
 * e-Faktur invoice numbering, and the NSFP sequence.
 */

/** Standard PPN rate, effective 1 April 2022 (UU HPP). */
export const PPN_RATE = 0.11;

/** PPN rate on luxury goods (barang mewah). */
export const PPN_LUXURY_RATE = 0.12;

/**
 * Categories exempt from PPN (UU HPP art. 4A). Matched case-insensitively
 * against the optional `category` hint on the strategy options.
 */
export const PPN_EXEMPT_CATEGORIES: ReadonlySet<string> = new Set([
  'health',
  'education',
  'social',
  'religious',
  'financial-services',
  'insurance',
  'staples',
]);

export interface PpnOptions {
  /** Override the standard rate. Defaults to {@link PPN_RATE}. */
  readonly rate?: number;
  /** Override the luxury-goods rate. Defaults to {@link PPN_LUXURY_RATE}. */
  readonly luxuryRate?: number;
  /** True when the line is a luxury good (barang mewah) → 12%. */
  readonly isLuxury?: boolean;
  /** Optional category hint; a value in {@link PPN_EXEMPT_CATEGORIES} → 0. */
  readonly category?: string;
}

/** Round to the nearest whole rupiah — IDR has no minor unit in practice. */
export function roundRupiah(value: number): number {
  return Math.round(value);
}

/** Resolve the PPN rate for a set of options (0 for exempt categories). */
export function resolvePpnRate(options: PpnOptions = {}): number {
  if (options.category) {
    const cat = options.category.trim().toLowerCase();
    if (PPN_EXEMPT_CATEGORIES.has(cat)) return 0;
  }
  if (options.isLuxury) return options.luxuryRate ?? PPN_LUXURY_RATE;
  return options.rate ?? PPN_RATE;
}

/** Pure PPN computation, exported so it can be unit-tested without Nest. */
export function computePpn(taxableAmount: number, options: PpnOptions = {}): TaxResult {
  const rate = resolvePpnRate(options);
  const amount = roundRupiah(taxableAmount * rate);
  return {
    amount,
    rate,
    breakdown: rate === 0 ? undefined : { PPN: amount },
  };
}

/**
 * Build the PPN {@link TaxStrategy} registered by this pack.
 *
 * `TaxContext.currency` is expected to be IDR; a non-IDR context still
 * computes the rate (the kernel converts or stores in store currency — see
 * TaxContext.taxableAmount), it simply is not rounded as rupiah.
 */
export function createPpnTaxStrategy(options: PpnOptions = {}): TaxStrategy {
  return {
    meta: { id: 'indonesia-ppn', mode: 'single' },
    compute(ctx: TaxContext) {
      const rate = resolvePpnRate(options);
      const raw = ctx.taxableAmount * rate;
      const amount = ctx.currency === 'IDR' ? roundRupiah(raw) : Math.round(raw * 100) / 100;
      return Promise.resolve({
        amount,
        rate,
        breakdown: rate === 0 ? undefined : { PPN: amount },
      });
    },
  };
}

/** Default strategy instance: standard 11% PPN. */
export const indonesiaPpnTaxStrategy: TaxStrategy = createPpnTaxStrategy();
