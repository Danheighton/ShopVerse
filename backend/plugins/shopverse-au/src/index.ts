// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * @shopverse/plugin-australia — Australia region pack.
 *
 * Registers a GST TaxStrategy (10% flat nationwide, GST-free categories at
 * 0%), and exports the AUD formatting helpers and the Australian
 * state/postcode validator. See shopverse-au.module.ts and README.md.
 */

export { ShopverseAuPluginModule } from './shopverse-au.module';
export {
  GST_RATE,
  GST_FREE_CATEGORIES,
  roundCents,
  resolveGstRate,
  computeGst,
  createGstTaxStrategy,
  australiaGstTaxStrategy,
} from './gst';
export type { GstOptions } from './gst';
export { formatAUD, formatAUDNumber, parseAUD } from './aud';
export {
  AU_STATES,
  normalizeState,
  normalizePostcode,
  isValidPostcode,
  validateAustralianAddress,
  formatAustralianAddress,
} from './address';
export type { AustralianAddress, AddressValidationResult } from './address';
