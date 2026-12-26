// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * IDR formatting helpers.
 *
 * Rupiah uses `.` as the thousands separator and `,` as the decimal
 * separator, and prices are conventionally written without a space after
 * the currency symbol: `Rp1.500.000`. `Intl.NumberFormat('id-ID', …)`
 * emits a non-breaking space (`Rp\u00a01.500.000`), which breaks string
 * comparisons, CSV exports and some invoice templates — so we strip it.
 */

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const idrNumberFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Format an amount as `Rp1.500.000`. Negative values render `-Rp1.500.000`. */
export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return idrFormatter.format(safe).replace(/\u00a0/g, '');
}

/** Format an amount without the currency symbol: `1.500.000`. */
export function formatIDRNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return idrNumberFormatter.format(safe);
}

/**
 * Parse an IDR string back to a number. Accepts `Rp1.500.000`,
 * `Rp 1.500.000`, `1.500.000`, `1.500.000,50` and `1500000`.
 * Returns NaN when the input has no digits.
 */
export function parseIDR(input: string): number {
  const cleaned = (input ?? '')
    .replace(/rp/gi, '')
    .replace(/\s/g, '')
    .trim();
  if (!/\d/.test(cleaned)) return NaN;
  // `1.500.000,50` → `1500000.50`; `1.500.000` → `1500000`
  const normalized = cleaned.replace(/\./g, '').replace(',', '.');
  return Number(normalized);
}
