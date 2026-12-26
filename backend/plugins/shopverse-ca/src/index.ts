// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

/**
 * @shopverse/plugin-canada — Canada region pack.
 *
 * Registers a per-province GST/HST/PST/QST TaxStrategy, and exports the
 * CAD formatting helpers and the Canadian province/postal-code validator.
 * See shopverse-ca.module.ts and README.md.
 */

export { ShopverseCaPluginModule } from './shopverse-ca.module';
export {
  CA_PROVINCES,
  PROVINCE_TAX,
  DEFAULT_CA_PROVINCE,
  roundCents,
  normalizeProvince,
  computeCanadaTax,
  createCanadaTaxStrategy,
  canadaTaxStrategy,
} from './gst';
export type { CaProvince, ProvinceTax, TaxComponent } from './gst';
export { formatCAD, formatCADNumber, parseCAD } from './cad';
export {
  normalizePostalCode,
  isValidPostalCode,
  validateCanadianAddress,
  formatCanadianAddress,
} from './address';
export type { CanadianAddress, AddressValidationResult } from './address';
