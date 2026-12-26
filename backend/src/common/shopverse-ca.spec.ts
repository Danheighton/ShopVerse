// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * shopverse-ca — Canada region pack unit tests.
 *
 * Covers the per-province GST/HST/PST/QST TaxStrategy (every province in
 * the table, component rounding, QC's 9.975% QST), the CAD formatter and
 * parser, and the Canadian postal-code validator.
 */

import {
  CA_PROVINCES,
  PROVINCE_TAX,
  computeCanadaTax,
  createCanadaTaxStrategy,
  normalizeProvince,
  roundCents,
} from '../../plugins/shopverse-ca/src/gst';
import { formatCAD, formatCADNumber, parseCAD } from '../../plugins/shopverse-ca/src/cad';
import {
  formatCanadianAddress,
  isValidPostalCode,
  normalizePostalCode,
  validateCanadianAddress,
} from '../../plugins/shopverse-ca/src/address';

describe('shopverse-ca — GST/HST/PST/QST', () => {
  it('has a table entry for all 13 provinces and territories', () => {
    expect(CA_PROVINCES).toHaveLength(13);
    for (const p of CA_PROVINCES) expect(PROVINCE_TAX[p].components.length).toBeGreaterThan(0);
  });

  it('Ontario: $100 → $13 HST', () => {
    const r = computeCanadaTax(100, 'ON');
    expect(r.amount).toBe(13);
    expect(r.rate).toBe(0.13);
    expect(r.breakdown).toEqual({ HST: 13 });
  });

  it('Quebec: $100 → $5 GST + $9.98 QST = $14.98', () => {
    const r = computeCanadaTax(100, 'QC');
    expect(r.amount).toBe(14.98);
    expect(r.rate).toBe(0.14975);
    expect(r.breakdown).toEqual({ GST: 5, QST: 9.98 });
  });

  it('Alberta: $100 → $5 GST only', () => {
    const r = computeCanadaTax(100, 'AB');
    expect(r.amount).toBe(5);
    expect(r.breakdown).toEqual({ GST: 5 });
  });

  it('BC: $100 → $5 GST + $7 PST', () => {
    const r = computeCanadaTax(100, 'BC');
    expect(r.amount).toBe(12);
    expect(r.breakdown).toEqual({ GST: 5, PST: 7 });
  });

  it('SK: $100 → $5 GST + $6 PST', () => {
    expect(computeCanadaTax(100, 'SK').breakdown).toEqual({ GST: 5, PST: 6 });
  });

  it('HST provinces all charge 15% except Ontario', () => {
    for (const p of ['NB', 'NL', 'NS', 'PE'] as const) {
      expect(computeCanadaTax(100, p).breakdown).toEqual({ HST: 15 });
    }
    expect(computeCanadaTax(100, 'ON').breakdown).toEqual({ HST: 13 });
  });

  it('GST-only provinces charge 5%', () => {
    for (const p of ['AB', 'NT', 'NU', 'YT'] as const) {
      expect(computeCanadaTax(100, p).amount).toBe(5);
    }
  });

  it('rounds each component to cents before summing', () => {
    // 19.99 * 0.05 = 0.9995 → 1.00 ; 19.99 * 0.09975 = 1.994 → 1.99
    const r = computeCanadaTax(19.99, 'QC');
    expect(r.breakdown).toEqual({ GST: 1, QST: 1.99 });
    expect(r.amount).toBe(2.99);
    expect(roundCents(0.9995)).toBe(1);
  });

  it('the total always equals the sum of the rounded components', () => {
    for (const p of CA_PROVINCES) {
      for (const base of [0.01, 7.77, 19.99, 123.45, 999.99]) {
        const r = computeCanadaTax(base, p);
        const sum = Object.values(r.breakdown ?? {}).reduce((a, b) => a + b, 0);
        expect(roundCents(r.amount)).toBe(roundCents(sum));
      }
    }
  });

  it('normalises province codes and full names', () => {
    expect(normalizeProvince('on')).toBe('ON');
    expect(normalizeProvince('Ontario')).toBe('ON');
    expect(normalizeProvince('québec')).toBe('QC');
    expect(normalizeProvince('British Columbia')).toBe('BC');
    expect(normalizeProvince('Atlantis')).toBeNull();
  });

  it('takes the province from the shipping address, falling back to ON', async () => {
    const strategy = createCanadaTaxStrategy();
    expect(strategy.meta).toEqual({ id: 'canada-gst-hst', mode: 'single' });

    const qc = await strategy.compute({
      taxableAmount: 100,
      currency: 'CAD',
      shippingAddress: { line1: '1 Rue Ste-Catherine', city: 'Montréal', state: 'QC', postalCode: 'H3B 1A7', country: 'CA' } as never,
      userId: null,
    });
    expect(qc.amount).toBe(14.98);

    const none = await strategy.compute({
      taxableAmount: 100,
      currency: 'CAD',
      shippingAddress: null,
      userId: null,
    });
    expect(none.amount).toBe(13);
  });
});

describe('shopverse-ca — CAD formatting', () => {
  it('formats en-CA with a comma separator and 2 decimals', () => {
    expect(formatCAD(1500)).toBe('$1,500.00');
    expect(formatCAD(0)).toBe('$0.00');
  });

  it('formats numbers without the currency symbol', () => {
    expect(formatCADNumber(1500)).toBe('1,500.00');
  });

  it('parses the common CAD spellings', () => {
    expect(parseCAD('$1,500.00')).toBe(1500);
    expect(parseCAD('CA$1,500.00')).toBe(1500);
    expect(parseCAD('1500')).toBe(1500);
    expect(parseCAD('1 500,00 $')).toBe(1500);
    expect(Number.isNaN(parseCAD(''))).toBe(true);
  });

  it('round-trips through formatCAD → parseCAD', () => {
    for (const n of [0, 9.99, 1500, 99999.99]) {
      expect(parseCAD(formatCAD(n))).toBe(n);
    }
  });
});

describe('shopverse-ca — address validation', () => {
  const valid = {
    street: '12 King St W',
    city: 'Toronto',
    province: 'ON',
    postalCode: 'M5H 2N2',
  };

  it('accepts a well-formed address and canonicalises province + postal code', () => {
    const r = validateCanadianAddress({ ...valid, province: 'ontario', postalCode: 'm5h2n2' });
    expect(r.valid).toBe(true);
    expect(r.normalized).toEqual(valid);
  });

  it('normalises the postal code to A1A 1A1', () => {
    expect(normalizePostalCode('m5h2n2')).toBe('M5H 2N2');
    expect(normalizePostalCode('m5h-2n2')).toBe('M5H 2N2');
  });

  it('validates the postal code shape and designator letter', () => {
    expect(isValidPostalCode('M5H 2N2')).toBe(true);
    expect(isValidPostalCode('V6B 1A1')).toBe(true); // Vancouver, BC
    expect(isValidPostalCode('M5H2N2')).toBe(true);
    expect(isValidPostalCode('M5H 2N')).toBe(false);
    expect(isValidPostalCode('M5H 2N2 2')).toBe(false);
    expect(isValidPostalCode('Z5H 2N2')).toBe(false); // Z is not a designator
    expect(isValidPostalCode('12345')).toBe(false);
  });

  it('rejects an unknown province', () => {
    const r = validateCanadianAddress({ ...valid, province: 'Atlantis' });
    expect(r.valid).toBe(false);
    expect(r.errors.join(' ')).toMatch(/province/);
  });

  it('reports every missing field at once', () => {
    const r = validateCanadianAddress({ street: 'x' });
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('formats a one-line display address', () => {
    expect(formatCanadianAddress(valid)).toBe('12 King St W, Toronto, ON M5H 2N2');
  });
});
