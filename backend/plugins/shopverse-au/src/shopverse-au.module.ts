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
import { GST_RATE, australiaGstTaxStrategy } from './gst';

const PLUGIN_ID = '@shopverse/plugin-australia';

/**
 * shopverse-au — Australia region pack.
 *
 * Registers the GST TaxStrategy: 10% flat nationwide (A New Tax System
 * (GST) Act 1999, s 9-70), 0% on the GST-free categories in
 * {@link GST_FREE_CATEGORIES}. Rounded to whole cents (AUD has a
 * circulating minor unit).
 *
 * Disabled by default: TaxStrategy is single-mode, so an Australia operator
 * enables this entry in backend/plugins.config.ts and disables plugin-india
 * and plugin-us. A store with no region pack active falls back to
 * StoreSettings.taxRate.
 *
 * Also ships AUD formatting helpers (aud.ts) and the Australian
 * state/postcode validator (address.ts).
 */
@Injectable()
class ShopverseAuBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger('ShopverseAu');

  constructor(private readonly strategies: PluginStrategyRegistry) {}

  onApplicationBootstrap(): void {
    this.strategies.register('TaxStrategy', PLUGIN_ID, australiaGstTaxStrategy as TaxStrategy);
    this.logger.log(`Registered Australia GST TaxStrategy (${GST_RATE * 100}%)`);
  }
}

@Module({
  providers: [ShopverseAuBootstrap],
})
export class ShopverseAuPluginModule {}
