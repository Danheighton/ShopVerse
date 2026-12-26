// Copyright 2026 Vivek Negi. Licensed under the Business Source License 1.1 (BSL).
// See LICENSE in the project root for license information.

import {
  Injectable,
  Logger,
  Module,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { PluginStrategyRegistry } from '../../../src/common/plugin-strategy.registry';
import type { TaxStrategy } from '@shopverse/sdk';
import { PPN_RATE, indonesiaPpnTaxStrategy } from './ppn';

const PLUGIN_ID = '@shopverse/plugin-indonesia';

/**
 * shopverse-id — Indonesia region pack.
 *
 * Registers the PPN (Pajak Pertambahan Nilai) TaxStrategy: 11% standard
 * (UU HPP, effective 1 April 2022), 12% on luxury goods, 0% on the exempt
 * categories in {@link PPN_EXEMPT_CATEGORIES}. Amounts are rounded to the
 * nearest whole rupiah because IDR has no minor unit in practice.
 *
 * Disabled by default: TaxStrategy is single-mode, so an Indonesia operator
 * enables this entry in backend/plugins.config.ts and disables plugin-india
 * (flat GST) and plugin-us (per-state sales tax). A store with no region
 * pack active falls back to StoreSettings.taxRate.
 *
 * The pack also ships the IDR formatting helpers (idr.ts) and the Indonesian
 * address validator (address.ts) for callers that want them directly.
 */
@Injectable()
class ShopverseIdBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger('ShopverseId');

  constructor(private readonly strategies: PluginStrategyRegistry) {}

  onApplicationBootstrap(): void {
    this.strategies.register('TaxStrategy', PLUGIN_ID, indonesiaPpnTaxStrategy as TaxStrategy);
    this.logger.log(`Registered Indonesia PPN TaxStrategy (${PPN_RATE * 100}%)`);
  }
}

@Module({
  providers: [ShopverseIdBootstrap],
})
export class ShopverseIdPluginModule {}
