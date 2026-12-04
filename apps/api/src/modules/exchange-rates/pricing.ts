import { HomepagePairConfig, ProviderRate } from './types/exchange-rate.types';

export type OverrideInput = {
  enabled: boolean;
  frozen: boolean;
  manualMarketRateToman: number | null;
  buyMarkupPercent: number | null;
  sellMarkupPercent: number | null;
  fixedBuyRateToman: number | null;
  fixedSellRateToman: number | null;
};

export type SettingsInput = {
  globalBuyMarkupPercent: number;
  globalSellMarkupPercent: number;
};

export type PricingResult = {
  marketRateIrr: number | null;
  marketRateToman: number | null;
  buyRateToman: number | null;
  sellRateToman: number | null;
  sourceProvider: string;
  sourceKey: string | null;
  sourceTimestamp: Date | null;
  changeAmount: number | null;
  direction: 'up' | 'down' | 'stable' | 'unknown';
  unavailable: boolean;
  stale: boolean;
};

/** Rounds a market rate by the configured spread; direction -1 = buy, +1 = sell. */
export function applyMarkup(rate: number, direction: -1 | 1, percent: number): number {
  return Math.round(rate * (1 + (direction * percent) / 100));
}

/**
 * Derives the publishable rate for one pair.
 *
 * Precedence is explicit and auditable, strongest first:
 *   1. a manual override (operator-set market rate),
 *   2. a frozen override (reuse the prior snapshot value),
 *   3. the provider value converted from Rial to Toman.
 *
 * Returns nulls rather than guessing when no basis exists.
 */
export function computeSnapshotRate(params: {
  pair: HomepagePairConfig;
  rate: ProviderRate | undefined;
  priorMarketRateToman: number | null;
  override: OverrideInput | null | undefined;
  settings: SettingsInput;
  providerName: string;
}): PricingResult {
  const { pair, rate, priorMarketRateToman, override, settings, providerName } = params;

  const manualRateToman = override?.manualMarketRateToman ?? null;
  const providerMarketRateIrr = rate?.marketRateIrr ?? null;
  const useManual = Boolean(override?.enabled && manualRateToman !== null);
  const frozenMarketRateToman = override?.frozen && priorMarketRateToman !== null ? priorMarketRateToman : null;

  const marketRateToman = useManual
    ? manualRateToman
    : frozenMarketRateToman ?? (providerMarketRateIrr === null ? null : providerMarketRateIrr / 10);
  const marketRateIrr = marketRateToman === null ? null : marketRateToman * 10;

  // A zero/NaN markup falls back to the global default instead of silently
  // collapsing the spread to nothing.
  const buyMarkup =
    override?.buyMarkupPercent !== undefined && override?.buyMarkupPercent !== null
      ? Number(override.buyMarkupPercent) || Number(settings.globalBuyMarkupPercent)
      : Number(settings.globalBuyMarkupPercent);
  const sellMarkup =
    override?.sellMarkupPercent !== undefined && override?.sellMarkupPercent !== null
      ? Number(override.sellMarkupPercent) || Number(settings.globalSellMarkupPercent)
      : Number(settings.globalSellMarkupPercent);

  const buyRateToman =
    marketRateToman === null
      ? null
      : override?.fixedBuyRateToman
        ? Number(override.fixedBuyRateToman)
        : applyMarkup(marketRateToman, -1, buyMarkup);
  const sellRateToman =
    marketRateToman === null
      ? null
      : override?.fixedSellRateToman
        ? Number(override.fixedSellRateToman)
        : applyMarkup(marketRateToman, 1, sellMarkup);

  const providerChangeAmountToman =
    rate?.providerChangeAmount === null || rate?.providerChangeAmount === undefined
      ? null
      : rate.providerChangeAmount / 10;
  const changeAmount =
    providerChangeAmountToman ??
    (marketRateToman === null || priorMarketRateToman === null
      ? null
      : marketRateToman - priorMarketRateToman);

  const direction: PricingResult['direction'] =
    changeAmount === null ? 'unknown' : changeAmount > 0 ? 'up' : changeAmount < 0 ? 'down' : 'stable';

  const unavailable =
    marketRateToman === null || (!useManual && !frozenMarketRateToman && (rate?.unavailable ?? true));

  return {
    marketRateIrr,
    marketRateToman,
    buyRateToman,
    sellRateToman,
    sourceProvider: useManual ? 'manual-override' : frozenMarketRateToman !== null ? 'frozen' : providerName,
    sourceKey: useManual ? `ADMIN_${pair.baseCurrency}_TOMAN` : rate?.sourceKey ?? null,
    sourceTimestamp: rate?.sourceTimestamp ?? null,
    changeAmount,
    direction,
    unavailable,
    stale: rate?.providerStale === true
  };
}

/** True when a timestamp is older than the configured freshness window. */
export function isStaleByAge(updatedAt: Date | string, staleAfterSec: number, now = Date.now()): boolean {
  const timestamp = updatedAt instanceof Date ? updatedAt.getTime() : Date.parse(updatedAt);
  if (!Number.isFinite(timestamp)) return true;
  return now - timestamp > staleAfterSec * 1000;
}
