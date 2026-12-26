// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * Canadian address format.
 *
 *   street     — unit / street number + street name (e.g. "12 King St W")
 *   city       — municipality
 *   province   — one of the 13 provinces and territories (2-letter code or
 *                full name, e.g. "ON" / "Ontario")
 *   postalCode — A1A 1A1: letter-digit-letter, space, digit-letter-digit
 *                (Canada Post format; the space is optional on input and
 *                canonical on output)
 *
 * The first character of the postal code is the province/territory
 * designator (K/L/M/N/P = ON, G/H/J = QC, T = AB, V = BC, R = MB, E = NB,
 * B = NS, C = PE, A = NL, X = NT/NU, Y = YT). The validator checks the
 * shape and that the first letter is one of the valid designators — it
 * does not verify the code exists in Canada Post's database.
 */

export const CA_PROVINCES: readonly string[] = [
  'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT',
];

const PROVINCE_NAMES: Readonly<Record<string, string>> = {
  alberta: 'AB',
  'british columbia': 'BC',
  manitoba: 'MB',
  'new brunswick': 'NB',
  'newfoundland and labrador': 'NL',
  'nova scotia': 'NS',
  'northwest territories': 'NT',
  nunavut: 'NU',
  ontario: 'ON',
  'prince edward island': 'PE',
  quebec: 'QC',
  'québec': 'QC',
  saskatchewan: 'SK',
  yukon: 'YT',
};

/** Valid first letters of a Canadian postal code (province designators). */
const VALID_FIRST_LETTERS = 'ABCEGHJKLMNPRSTVXY';

export interface CanadianAddress {
  readonly street: string;
  readonly city: string;
  readonly province: string;
  readonly postalCode: string;
}

export interface AddressValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  /** Present only when `valid` is true; province and postal code canonical. */
  readonly normalized?: CanadianAddress;
}

/** Canonicalise a province code or full name to its 2-letter code. */
export function normalizeProvince(input: string): string | null {
  const key = (input ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key) return null;
  const upper = key.toUpperCase();
  if (CA_PROVINCES.includes(upper)) return upper;
  if (key in PROVINCE_NAMES) return PROVINCE_NAMES[key];
  return null;
}

/** Normalise a postal code to the canonical `A1A 1A1` form (uppercase, one space). */
export function normalizePostalCode(input: string): string {
  const raw = (input ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (raw.length === 6) return `${raw.slice(0, 3)} ${raw.slice(3)}`;
  return raw;
}

/** True when the string is a well-formed Canadian postal code. */
export function isValidPostalCode(input: string): boolean {
  const raw = (input ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(raw)) return false;
  return VALID_FIRST_LETTERS.includes(raw[0]);
}

/** Validate an address against the Canadian format. */
export function validateCanadianAddress(input: Partial<CanadianAddress>): AddressValidationResult {
  const errors: string[] = [];
  const street = (input.street ?? '').trim();
  const city = (input.city ?? '').trim();
  const postalCode = normalizePostalCode(input.postalCode ?? '');

  if (street.length < 3) errors.push('street is required (min 3 characters)');
  if (city.length < 2) errors.push('city is required');

  const province = normalizeProvince(input.province ?? '');
  if (!province) errors.push('province must be one of the 13 Canadian provinces and territories');

  if (!isValidPostalCode(postalCode)) errors.push('postalCode must be a valid Canadian postal code (A1A 1A1)');

  if (errors.length) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    normalized: { street, city, province: province!, postalCode },
  };
}

/** One-line display form: `12 King St W, Toronto, ON M5H 2N2`. */
export function formatCanadianAddress(a: CanadianAddress): string {
  return `${a.street}, ${a.city}, ${a.province} ${a.postalCode}`;
}
