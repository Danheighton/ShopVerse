// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * shopverse-au — Australia region pack unit tests.
 *
 * Covers the GST TaxStrategy (10% flat, GST-free categories at 0%, cent
 * rounding), the AUD formatter/parser round-trip, and the Australian
 * state/postcode validator (state canonicalisation, 4-digit postcodes,
 * leading-zero NT postcodes, missing fields).
 */

import {
  GST_RATE,
  computeGst,
  createGstTaxStrategy,
  resolveGstRate,
  roundCents,
} from '../../plugins/shopverse-au/src/gst';
import { formatAUD, formatAUDNumber, parseAUD } from '../../plugins/shopverse-au/src/aud';
import {
  AU_STATES,
  formatAustralianAddress,
  isValidPostcode,
  normalizeState,
  validateAustralianAddress,
} from '../../plugins/shopverse-au/src/address';

describe('shopverse-au — GST', () => {
  it('uses the 10% statutory rate', () => {
    expect(GST_RATE).toBe(0.1);
  });

  it('computes 10% on a GST-exclusive taxable amount', () => {
    const r = computeGst(100);
    expect(r.rate).toBe(0.1);
    expect(r.amount).toBe(10);
    expect(r.breakdown).toEqual({ GST: 10 });
  });

  it('rounds to whole cents, half-up', () => {
    expect(roundCents(10.005)).toBe(10.01);
    expect(computeGst(33.33).amount).toBe(3.33);
    expect(Number.isInteger(computeGst(99.99).amount * 100)).toBe(true);
  });

  it('applies 0% to GST-free categories, case-insensitively', () => {
    for (const category of ['health', 'EDUCATION', ' Food ', 'exports']) {
      const r = computeGst(100, { category });
      expect(r.rate).toBe(0);
      expect(r.amount).toBe(0);
      expect(r.breakdown).toBeUndefined();
    }
  });

  it('falls back to the standard rate for an unknown category', () => {
    expect(resolveGstRate({ category: 'electronics' })).toBe(GST_RATE);
  });

  it('honours an explicit rate override', () => {
    expect(computeGst(100, { rate: 0.05 }).amount).toBe(5);
  });

  it('compute() resolves to the same result as computeGst()', async () => {
    const strategy = createGstTaxStrategy();
    expect(strategy.meta).toEqual({ id: 'australia-gst', mode: 'single' });
    const res = await strategy.compute({
      taxableAmount: 100,
      currency: 'AUD',
      shippingAddress: null,
      userId: null,
    });
    expect(res.amount).toBe(10);
    expect(res.rate).toBe(0.1);
    expect(res.breakdown).toEqual({ GST: 10 });
  });

  it('is flat nationwide — the destination state does not change the rate', async () => {
    const strategy = createGstTaxStrategy();
    for (const state of AU_STATES) {
      const res = await strategy.compute({
        taxableAmount: 250,
        currency: 'AUD',
        shippingAddress: {
          line1: '12 Smith St',
          city: 'Test',
          state,
          postalCode: '2000',
          country: 'AU',
        } as never,
        userId: null,
      });
      expect(res.rate).toBe(0.1);
      expect(res.amount).toBe(25);
    }
  });
});

describe('shopverse-au — AUD formatting', () => {
  it('formats with a comma separator and 2 decimals', () => {
    expect(formatAUD(1500)).toBe('$1,500.00');
    expect(formatAUD(0)).toBe('$0.00');
    expect(formatAUD(12.5)).toBe('$12.50');
  });

  it('formats numbers without the currency symbol', () => {
    expect(formatAUDNumber(1500)).toBe('1,500.00');
  });

  it('parses the common AUD spellings', () => {
    expect(parseAUD('$1,500.00')).toBe(1500);
    expect(parseAUD('A$1,500.00')).toBe(1500);
    expect(parseAUD('$ 1,500.00')).toBe(1500);
    expect(parseAUD('1500')).toBe(1500);
    expect(Number.isNaN(parseAUD(''))).toBe(true);
  });

  it('round-trips through formatAUD → parseAUD', () => {
    for (const n of [0, 9.99, 1500, 99999.99]) {
      expect(parseAUD(formatAUD(n))).toBe(n);
    }
  });
});

describe('shopverse-au — address validation', () => {
  const valid = {
    street: '12 Smith St',
    suburb: 'Darwin City',
    state: 'NT',
    postcode: '0800',
  };

  it('lists the 8 states and territories', () => {
    expect(AU_STATES).toHaveLength(8);
  });

  it('accepts a well-formed address and preserves the leading zero', () => {
    const r = validateAustralianAddress({ ...valid, state: ' northern territory ' });
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.normalized).toEqual({ ...valid, state: 'NT', postcode: '0800' });
  });

  it('canonicalises state names and abbreviations', () => {
    expect(normalizeState('nsw')).toBe('NSW');
    expect(normalizeState('New South Wales')).toBe('NSW');
    expect(normalizeState('victoria')).toBe('VIC');
    expect(normalizeState('Atlantis')).toBeNull();
  });

  it('rejects an unknown state', () => {
    const r = validateAustralianAddress({ ...valid, state: 'Atlantis' });
    expect(r.valid).toBe(false);
    expect(r.errors.join(' ')).toMatch(/state/);
  });

  it('validates postcodes', () => {
    expect(isValidPostcode('2000')).toBe(true);
    expect(isValidPostcode('0800')).toBe(true); // Darwin, NT — leading zero
    expect(isValidPostcode(' 2000 ')).toBe(true);
    expect(isValidPostcode('9999')).toBe(true);
    expect(isValidPostcode('200')).toBe(false);
    expect(isValidPostcode('20000')).toBe(false);
    expect(isValidPostcode('200A')).toBe(false);
    expect(isValidPostcode('0199')).toBe(false);
  });

  it('reports every missing field at once', () => {
    const r = validateAustralianAddress({ street: 'x' });
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('formats a one-line display address', () => {
    expect(formatAustralianAddress(valid)).toBe('12 Smith St, Darwin City, NT 0800');
  });
});
