// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * Australian address format.
 *
 *   street   — unit / street number + street name (e.g. "12 Smith St")
 *   suburb   — suburb or town (e.g. "Darwin City")
 *   state    — one of the 8 states and territories (NSW, VIC, QLD, WA, SA,
 *              TAS, ACT, NT), accepted as an abbreviation or a full name
 *   postcode — 4 digits (e.g. 2000 Sydney, 0800 Darwin, 3000 Melbourne)
 *
 * The postcode range runs from 0200 (Northern Territory) to 9999; a
 * leading zero is valid (NT postcodes are 08xx) and must be preserved,
 * so postcodes are strings, never numbers.
 */

export const AU_STATES: readonly string[] = [
  'NSW',
  'VIC',
  'QLD',
  'WA',
  'SA',
  'TAS',
  'ACT',
  'NT',
];

const STATE_NAMES: Readonly<Record<string, string>> = {
  'new south wales': 'NSW',
  'victoria': 'VIC',
  'queensland': 'QLD',
  'western australia': 'WA',
  'south australia': 'SA',
  'tasmania': 'TAS',
  'australian capital territory': 'ACT',
  'northern territory': 'NT',
};

export interface AustralianAddress {
  readonly street: string;
  readonly suburb: string;
  readonly state: string;
  readonly postcode: string;
}

export interface AddressValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  /** Present only when `valid` is true; state is canonicalised. */
  readonly normalized?: AustralianAddress;
}

/** Canonicalise a state name or abbreviation to its 2–3 letter code. */
export function normalizeState(input: string): string | null {
  const key = (input ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!key) return null;
  const upper = key.toUpperCase();
  if (AU_STATES.includes(upper)) return upper;
  if (key in STATE_NAMES) return STATE_NAMES[key];
  return null;
}

/** Strip spaces and dashes; keep the digits (and any leading zero). */
export function normalizePostcode(input: string): string {
  return (input ?? '').replace(/[\s-]/g, '');
}

/** True when the string is a well-formed Australian postcode. */
export function isValidPostcode(input: string): boolean {
  const code = normalizePostcode(input);
  if (!/^\d{4}$/.test(code)) return false;
  const n = Number(code);
  return n >= 200 && n <= 9999; // 0200 (NT) … 9999
}

/** Validate an address against the Australian format. */
export function validateAustralianAddress(
  input: Partial<AustralianAddress>,
): AddressValidationResult {
  const errors: string[] = [];
  const street = (input.street ?? '').trim();
  const suburb = (input.suburb ?? '').trim();
  const postcode = normalizePostcode(input.postcode ?? '');

  if (street.length < 3) errors.push('street is required (min 3 characters)');
  if (suburb.length < 2) errors.push('suburb is required');

  const state = normalizeState(input.state ?? '');
  if (!state) errors.push('state must be one of NSW, VIC, QLD, WA, SA, TAS, ACT, NT');

  if (!isValidPostcode(postcode)) errors.push('postcode must be a valid 4-digit Australian postcode');

  if (errors.length) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    normalized: { street, suburb, state: state!, postcode },
  };
}

/** One-line display form: `12 Smith St, Darwin City, NT 0800`. */
export function formatAustralianAddress(a: AustralianAddress): string {
  return `${a.street}, ${a.suburb}, ${a.state} ${a.postcode}`;
}
