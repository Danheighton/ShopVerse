// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * @shopverse/plugin-indonesia — Indonesia region pack.
 *
 * Registers a PPN TaxStrategy (11% standard, 12% luxury, exempt categories
 * at 0%), and exports the IDR formatting helpers and the Indonesian address
 * validator. See shopverse-id.module.ts and README.md.
 */

export { ShopverseIdPluginModule } from './shopverse-id.module';
export {
  PPN_RATE,
  PPN_LUXURY_RATE,
  PPN_EXEMPT_CATEGORIES,
  roundRupiah,
  resolvePpnRate,
  computePpn,
  createPpnTaxStrategy,
  indonesiaPpnTaxStrategy,
} from './ppn';
export type { PpnOptions } from './ppn';
export { formatIDR, formatIDRNumber, parseIDR } from './idr';
export {
  INDONESIA_PROVINCES,
  normalizeProvince,
  normalizePostalCode,
  isValidPostalCode,
  validateIndonesianAddress,
  formatIndonesianAddress,
} from './address';
export type { IndonesianAddress, AddressValidationResult } from './address';
