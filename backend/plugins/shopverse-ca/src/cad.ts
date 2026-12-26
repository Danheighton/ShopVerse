// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * CAD formatting helpers.
 *
 * Canadian convention: `$1,500.00` (en-CA) or `1 500,00 $` (fr-CA).
 * `Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })`
 * emits `$1,500.00`; the fr-CA form is available via `formatCAD(amount, 'fr-CA')`.
 * Non-breaking spaces emitted by ICU are normalised to ordinary spaces.
 */

const formatters = new Map<string, Intl.NumberFormat>();

function moneyFormatter(locale: string): Intl.NumberFormat {
  let f = formatters.get(locale);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(locale, f);
  }
  return f;
}

/** Format an amount as `$1,500.00` (en-CA default) or the given locale. */
export function formatCAD(amount: number, locale: 'en-CA' | 'fr-CA' = 'en-CA'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return moneyFormatter(locale).format(safe).replace(/\u00a0/g, ' ');
}

/** Format an amount without the currency symbol: `1,500.00`. */
export function formatCADNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-CA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Parse a CAD string back to a number. Accepts `$1,500.00`, `CA$1,500.00`,
 * `1,500.00`, `1 500,00 $` (fr-CA) and `1500`. NaN when there are no digits.
 */
export function parseCAD(input: string): number {
  let s = (input ?? '').replace(/[a-z]*\$/gi, '').replace(/\s/g, '').trim();
  if (!/\d/.test(s)) return NaN;
  // fr-CA writes a decimal comma ("1500,00"); en-CA uses a comma as the
  // thousands separator ("1,500.00"). The trailing `,dd` is the tell.
  if (/,\d{1,2}$/.test(s)) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(/,/g, '');
  }
  return Number(s);
}
