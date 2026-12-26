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
import { canadaTaxStrategy } from './gst';

const PLUGIN_ID = '@shopverse/plugin-canada';

/**
 * shopverse-ca — Canada region pack.
 *
 * Registers the GST/HST/PST/QST TaxStrategy: the rate is chosen by the
 * destination province on `shippingAddress.state` — HST 13% (ON) / 15%
 * (NB, NL, NS, PE), GST 5% + QST 9.975% (QC), GST 5% + PST (BC 7%,
 * MB 7%, SK 6%), GST 5% only (AB, NT, NU, YT) — with one breakdown
 * component per tax, each rounded to cents.
 *
 * Disabled by default: TaxStrategy is single-mode, so a Canada operator
 * enables this entry in backend/plugins.config.ts and disables
 * plugin-india / plugin-us. A store with no region pack active falls back
 * to StoreSettings.taxRate.
 *
 * Also ships CAD formatting helpers (cad.ts) and the Canadian
 * province/postal-code validator (address.ts).
 */
@Injectable()
class ShopverseCaBootstrap implements OnApplicationBootstrap {
  private readonly logger = new Logger('ShopverseCa');

  constructor(private readonly strategies: PluginStrategyRegistry) {}

  onApplicationBootstrap(): void {
    this.strategies.register('TaxStrategy', PLUGIN_ID, canadaTaxStrategy as TaxStrategy);
    this.logger.log('Registered Canada GST/HST/PST/QST TaxStrategy (per province)');
  }
}

@Module({
  providers: [ShopverseCaBootstrap],
})
export class ShopverseCaPluginModule {}
