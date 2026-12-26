// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * AUD formatting helpers.
 *
 * Australian convention: `$1,500.00` — comma thousands separator, dot
 * decimal separator, `$` prefix. `Intl.NumberFormat('en-AU', …)` emits
 * `$1,500.00` with no space, which is what invoices expect; we normalise
 * any non-breaking space just in case.
 */

const audFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const audNumberFormatter = new Intl.NumberFormat('en-AU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format an amount as `$1,500.00`. Negative values render `-$1,500.00`. */
export function formatAUD(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return audFormatter.format(safe).replace(/\u00a0/g, '');
}

/** Format an amount without the currency symbol: `1,500.00`. */
export function formatAUDNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return audNumberFormatter.format(safe);
}

/**
 * Parse an AUD string back to a number. Accepts `$1,500.00`, `A$1,500.00`,
 * `1,500.00`, `1500` and `$ 1,500.00`. Returns NaN when there are no digits.
 */
export function parseAUD(input: string): number {
  const cleaned = (input ?? '')
    .replace(/a?\$/gi, '')
    .replace(/\s/g, '')
    .trim();
  if (!/\d/.test(cleaned)) return NaN;
  return Number(cleaned.replace(/,/g, ''));
}
