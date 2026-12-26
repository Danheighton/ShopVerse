// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * shopverse-id — Indonesia region pack unit tests.
 *
 * Covers the PPN TaxStrategy (standard 11%, luxury 12%, exempt 0%, whole-
 * rupiah rounding), the IDR formatter/parser round-trip, and the Indonesian
 * address validator (province canonicalisation, kode pos range, missing
 * fields).
 */

import {
  PPN_RATE,
  PPN_LUXURY_RATE,
  computePpn,
  createPpnTaxStrategy,
  resolvePpnRate,
  roundRupiah,
} from '../../plugins/shopverse-id/src/ppn';
import { formatIDR, formatIDRNumber, parseIDR } from '../../plugins/shopverse-id/src/idr';
import {
  INDONESIA_PROVINCES,
  formatIndonesianAddress,
  isValidPostalCode,
  normalizeProvince,
  validateIndonesianAddress,
} from '../../plugins/shopverse-id/src/address';

describe('shopverse-id — PPN', () => {
  it('uses the 11% statutory standard rate', () => {
    expect(PPN_RATE).toBe(0.11);
    expect(PPN_LUXURY_RATE).toBe(0.12);
  });

  it('computes 11% on a taxable amount', () => {
    const r = computePpn(100000);
    expect(r.rate).toBe(0.11);
    expect(r.amount).toBe(11000);
    expect(r.breakdown).toEqual({ PPN: 11000 });
  });

  it('rounds to the nearest whole rupiah, not to 2 decimals', () => {
    // 33333 * 0.11 = 3666.63 → 3667
    expect(computePpn(33333).amount).toBe(3667);
    expect(Number.isInteger(computePpn(1234567).amount)).toBe(true);
    expect(roundRupiah(3666.5)).toBe(3667);
  });

  it('applies 12% to luxury goods when opted in', () => {
    const r = computePpn(1000000, { isLuxury: true });
    expect(r.rate).toBe(0.12);
    expect(r.amount).toBe(120000);
  });

  it('applies 0% to exempt categories, case-insensitively', () => {
    for (const category of ['health', 'EDUCATION', ' Staples ', 'religious']) {
      const r = computePpn(100000, { category });
      expect(r.rate).toBe(0);
      expect(r.amount).toBe(0);
      expect(r.breakdown).toBeUndefined();
    }
  });

  it('falls back to the standard rate for an unknown category', () => {
    expect(resolvePpnRate({ category: 'electronics' })).toBe(PPN_RATE);
  });

  it('honours an explicit rate override', () => {
    expect(computePpn(100000, { rate: 0.05 }).amount).toBe(5000);
  });

  it('compute() resolves to the same result as computePpn()', async () => {
    const strategy = createPpnTaxStrategy();
    expect(strategy.meta).toEqual({ id: 'indonesia-ppn', mode: 'single' });
    const res = await strategy.compute({
      taxableAmount: 100000,
      currency: 'IDR',
      shippingAddress: null,
      userId: null,
    });
    expect(res.amount).toBe(11000);
    expect(res.rate).toBe(0.11);
  });

  it('keeps 2 decimals for a non-IDR currency', async () => {
    const strategy = createPpnTaxStrategy();
    const res = await strategy.compute({
      taxableAmount: 10.01,
      currency: 'USD',
      shippingAddress: null,
      userId: null,
    });
    expect(res.amount).toBe(1.1);
  });
});

describe('shopverse-id — IDR formatting', () => {
  it('formats with a dot separator and no space after Rp', () => {
    expect(formatIDR(1500000)).toBe('Rp1.500.000');
    expect(formatIDR(0)).toBe('Rp0');
  });

  it('formats numbers without the currency symbol', () => {
    expect(formatIDRNumber(1500000)).toBe('1.500.000');
  });

  it('parses the common IDR spellings', () => {
    expect(parseIDR('Rp1.500.000')).toBe(1500000);
    expect(parseIDR('Rp 1.500.000')).toBe(1500000);
    expect(parseIDR('1.500.000,50')).toBe(1500000.5);
    expect(parseIDR('1500000')).toBe(1500000);
    expect(Number.isNaN(parseIDR(''))).toBe(true);
  });

  it('round-trips through formatIDR → parseIDR', () => {
    for (const n of [0, 999, 1500000, 99999999]) {
      expect(parseIDR(formatIDR(n))).toBe(n);
    }
  });
});

describe('shopverse-id — address validation', () => {
  const valid = {
    street: 'Jl. Merdeka No. 1',
    village: 'Kel. Menteng',
    district: 'Kec. Menteng',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10110',
  };

  it('lists 38 provinces', () => {
    expect(INDONESIA_PROVINCES).toHaveLength(38);
  });

  it('accepts a well-formed address and returns it normalised', () => {
    const r = validateIndonesianAddress({ ...valid, province: '  dki jakarta ' });
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.normalized).toEqual({ ...valid, province: 'DKI Jakarta' });
  });

  it('canonicalises common province aliases', () => {
    expect(normalizeProvince('jabar')).toBe('Jawa Barat');
    expect(normalizeProvince('jogja')).toBe('DI Yogyakarta');
    expect(normalizeProvince('jakarta')).toBe('DKI Jakarta');
    expect(normalizeProvince('Atlantis')).toBeNull();
  });

  it('rejects an unknown province', () => {
    const r = validateIndonesianAddress({ ...valid, province: 'Atlantis' });
    expect(r.valid).toBe(false);
    expect(r.errors.join(' ')).toMatch(/province/);
  });

  it('validates kode pos', () => {
    expect(isValidPostalCode('10110')).toBe(true);
    expect(isValidPostalCode(' 10110 ')).toBe(true);
    expect(isValidPostalCode('1011')).toBe(false);
    expect(isValidPostalCode('1011A')).toBe(false);
    expect(isValidPostalCode('99974')).toBe(true); // Papua, the top of the range
    expect(isValidPostalCode('99999')).toBe(false);
    expect(isValidPostalCode('00001')).toBe(false);
    expect(isValidPostalCode('09999')).toBe(false);
  });

  it('reports every missing field at once', () => {
    const r = validateIndonesianAddress({ street: 'x' });
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('formats a one-line display address', () => {
    expect(formatIndonesianAddress(valid)).toBe(
      'Jl. Merdeka No. 1, Kel. Menteng, Kec. Menteng, Jakarta Pusat, DKI Jakarta 10110',
    );
  });
});
