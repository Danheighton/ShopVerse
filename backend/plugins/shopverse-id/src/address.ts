// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * Indonesian address format.
 *
 * An Indonesian shipping address is four administrative levels plus a
 * 5-digit postal code (kode pos):
 *
 *   street   — Jalan / Gang / RT-RW, building number
 *   village  — kelurahan (urban) or desa (rural)
 *   district — kecamatan
 *   city     — kota (urban) or kabupaten (rural)
 *   province — provinsi (one of the 38 provinces)
 *   postalCode — 5 digits, no letters, no dashes
 *
 * This module validates and normalises that shape. It deliberately does
 * not call an external postal-code service — serviceability lookup is a
 * carrier concern (see the pincode serviceability roadmap in the kernel).
 */

/** The 38 provinces of Indonesia (post-2022 Papua split). */
export const INDONESIA_PROVINCES: readonly string[] = [
  'Aceh',
  'Bali',
  'Banten',
  'Bengkulu',
  'DI Yogyakarta',
  'DKI Jakarta',
  'Gorontalo',
  'Jambi',
  'Jawa Barat',
  'Jawa Tengah',
  'Jawa Timur',
  'Kalimantan Barat',
  'Kalimantan Selatan',
  'Kalimantan Tengah',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Kepulauan Bangka Belitung',
  'Kepulauan Riau',
  'Lampung',
  'Maluku',
  'Maluku Utara',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Papua',
  'Papua Barat',
  'Papua Barat Daya',
  'Papua Pegunungan',
  'Papua Selatan',
  'Papua Tengah',
  'Riau',
  'Sulawesi Barat',
  'Sulawesi Selatan',
  'Sulawesi Tengah',
  'Sulawesi Tenggara',
  'Sulawesi Utara',
  'Sumatera Barat',
  'Sumatera Selatan',
  'Sumatera Utara',
];

const PROVINCE_LOOKUP: ReadonlyMap<string, string> = new Map(
  INDONESIA_PROVINCES.map((p) => [p.toLowerCase(), p]),
);

/** Common aliases accepted on input, mapped to the canonical province name. */
const PROVINCE_ALIASES: Readonly<Record<string, string>> = {
  'diy': 'DI Yogyakarta',
  'jogja': 'DI Yogyakarta',
  'yogyakarta': 'DI Yogyakarta',
  'daerah istimewa yogyakarta': 'DI Yogyakarta',
  'jakarta': 'DKI Jakarta',
  'dki': 'DKI Jakarta',
  'daerah khusus ibukota jakarta': 'DKI Jakarta',
  'jabar': 'Jawa Barat',
  'jateng': 'Jawa Tengah',
  'jatim': 'Jawa Timur',
  'sumut': 'Sumatera Utara',
  'sumbar': 'Sumatera Barat',
  'sumsel': 'Sumatera Selatan',
  'kalsel': 'Kalimantan Selatan',
  'kaltim': 'Kalimantan Timur',
  'sulsel': 'Sulawesi Selatan',
  'sulut': 'Sulawesi Utara',
  'ntb': 'Nusa Tenggara Barat',
  'ntt': 'Nusa Tenggara Timur',
  'kepri': 'Kepulauan Riau',
  'babel': 'Kepulauan Bangka Belitung',
};

export interface IndonesianAddress {
  readonly street: string;
  readonly village: string;
  readonly district: string;
  readonly city: string;
  readonly province: string;
  readonly postalCode: string;
}

export interface AddressValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  /** Present only when `valid` is true; province is canonicalised. */
  readonly normalized?: IndonesianAddress;
}

const POSTAL_CODE_RE = /^\d{5}$/;

/** Canonicalise a province name; returns null when unknown. */
export function normalizeProvince(input: string): string | null {
  const key = (input ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key) return null;
  if (PROVINCE_LOOKUP.has(key)) return PROVINCE_LOOKUP.get(key)!;
  if (key in PROVINCE_ALIASES) return PROVINCE_ALIASES[key];
  return null;
}

/** Normalise a postal code: strip spaces and dashes, keep 5 digits. */
export function normalizePostalCode(input: string): string {
  return (input ?? '').replace(/[\s-]/g, '');
}

/** True when the string is a well-formed Indonesian kode pos. */
export function isValidPostalCode(input: string): boolean {
  const code = normalizePostalCode(input);
  if (!POSTAL_CODE_RE.test(code)) return false;
  // Indonesian postal codes run from 10110 (Jakarta) to 99974 (Papua);
  // the leading digit is never 0 and the code is never 00000.
  const n = Number(code);
  return n >= 10110 && n <= 99974;
}

/** Validate an address against the Indonesian format. */
export function validateIndonesianAddress(input: Partial<IndonesianAddress>): AddressValidationResult {
  const errors: string[] = [];
  const street = (input.street ?? '').trim();
  const village = (input.village ?? '').trim();
  const district = (input.district ?? '').trim();
  const city = (input.city ?? '').trim();
  const postalCode = normalizePostalCode(input.postalCode ?? '');

  if (street.length < 3) errors.push('street is required (min 3 characters)');
  if (village.length < 3) errors.push('village (kelurahan/desa) is required');
  if (district.length < 3) errors.push('district (kecamatan) is required');
  if (city.length < 3) errors.push('city (kota/kabupaten) is required');

  const province = normalizeProvince(input.province ?? '');
  if (!province) errors.push('province must be one of the 38 Indonesian provinces');

  if (!isValidPostalCode(postalCode)) errors.push('postalCode must be a valid 5-digit kode pos');

  if (errors.length) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    normalized: { street, village, district, city, province: province!, postalCode },
  };
}

/** One-line display form: `Jl. Merdeka 1, Kel. Menteng, Kec. Menteng, Jakarta Pusat, DKI Jakarta 10110`. */
export function formatIndonesianAddress(a: IndonesianAddress): string {
  return `${a.street}, ${a.village}, ${a.district}, ${a.city}, ${a.province} ${a.postalCode}`;
}
