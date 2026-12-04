import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma.service';
import { CompositeRateProvider } from './providers/composite-rate.provider';
import { ExchangeRatesCache } from './exchange-rates.cache';
import {
  HOMEPAGE_PAIRS,
  ProviderRate,
  PublicCatalogRate,
  PublicExchangeRate
} from './types/exchange-rate.types';
import { computeSnapshotRate, isStaleByAge } from './pricing';

/**
 * Result of one scheduled refresh.
 *
 * `persisted` is the important field: it says whether *new provider data* was
 * written. A refresh that keeps last-known-good data is NOT a success, even
 * though it does not throw — reporting it as one is what previously let a
 * 15-hour outage show green health.
 */
export type ScheduledRefreshOutcome = {
  persisted: boolean;
  dataUpdatedAt: string | null;
  reason?: string;
};

@Injectable()
export class ExchangeRatesService {
  private readonly logger = new Logger(ExchangeRatesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly cache: ExchangeRatesCache,
    private readonly provider: CompositeRateProvider
  ) {}

  async homepageRates(): Promise<PublicExchangeRate[]> {
    const cached = await this.cache.getHomepage().catch(() => null);
    if (cached?.length) return this.markStaleIfNeeded(cached);

    const snapshots = await this.latestSnapshots();
    if (snapshots.length) return snapshots;

    return this.refreshFromManualOnly();
  }

  async catalogRates(): Promise<PublicCatalogRate[]> {
    const homepage = await this.homepageRates();
    const cached = await this.cache.getCatalog().catch(() => null);
    if (cached?.length) {
      return this.mergeHomepageCurrenciesIntoCatalog(cached, homepage);
    }

    const fromSnapshots = await this.catalogFromLatestSnapshots();
    if (fromSnapshots.length) {
      return this.mergeHomepageCurrenciesIntoCatalog(fromSnapshots, homepage);
    }

    return [];
  }

  async providerHealth() {
    const providers = await this.provider.providersHealth();
    const active = this.provider.activeProviderName();
    return {
      provider: active,
      healthy: providers.find((entry) => entry.provider === active)?.healthy ?? false,
      providers
    };
  }

  providerName(): string {
    return this.provider.activeProviderName();
  }

  async getSettings() {
    return this.prisma.exchangeRateSettings.upsert({
      where: { id: 'global' },
      update: {},
      create: {
        id: 'global',
        enableLiveRates: true,
        defaultProvider: this.config.get<string>('EXCHANGE_RATE_DEFAULT_PROVIDER', 'currency-api'),
        fallbackProvider: this.config.get<string>('EXCHANGE_RATE_FALLBACK_PROVIDER', 'manual'),
        staleAfterSec: Number(this.config.get<string>('EXCHANGE_RATE_STALE_AFTER_SEC', '300')),
        globalBuyMarkupPercent: Number(this.config.get<string>('EXCHANGE_RATE_BUY_MARKUP_PERCENT', '0.75')),
        globalSellMarkupPercent: Number(this.config.get<string>('EXCHANGE_RATE_SELL_MARKUP_PERCENT', '0.75'))
      }
    });
  }

  async updateSettings(data: {
    enableLiveRates?: boolean;
    defaultProvider?: string;
    fallbackProvider?: string;
    staleAfterSec?: number;
    globalBuyMarkupPercent?: number;
    globalSellMarkupPercent?: number;
  }) {
    return this.prisma.exchangeRateSettings.upsert({
      where: { id: 'global' },
      update: data,
      create: {
        id: 'global',
        enableLiveRates: data.enableLiveRates ?? true,
        defaultProvider: data.defaultProvider ?? this.config.get<string>('EXCHANGE_RATE_DEFAULT_PROVIDER', 'currency-api'),
        fallbackProvider: data.fallbackProvider ?? this.config.get<string>('EXCHANGE_RATE_FALLBACK_PROVIDER', 'manual'),
        staleAfterSec: data.staleAfterSec ?? Number(this.config.get<string>('EXCHANGE_RATE_STALE_AFTER_SEC', '300')),
        globalBuyMarkupPercent: data.globalBuyMarkupPercent ?? Number(this.config.get<string>('EXCHANGE_RATE_BUY_MARKUP_PERCENT', '0.75')),
        globalSellMarkupPercent: data.globalSellMarkupPercent ?? Number(this.config.get<string>('EXCHANGE_RATE_SELL_MARKUP_PERCENT', '0.75'))
      }
    });
  }

  upsertOverride(
    baseCurrency: string,
    data: {
      enabled?: boolean;
      frozen?: boolean;
      manualMarketRateToman?: number | null;
      buyMarkupPercent?: number | null;
      sellMarkupPercent?: number | null;
      fixedBuyRateToman?: number | null;
      fixedSellRateToman?: number | null;
      reason?: string | null;
    }
  ) {
    return this.prisma.exchangeRateOverride.upsert({
      where: { baseCurrency_quoteCurrency: { baseCurrency, quoteCurrency: 'TOMAN' } },
      update: data,
      create: {
        baseCurrency,
        quoteCurrency: 'TOMAN',
        ...data
      }
    });
  }

  /**
   * One scheduled refresh. Never throws for "no usable data" — it reports
   * `persisted: false` instead, so the caller records a failure rather than a
   * success. Last-known-good snapshots are always kept.
   */
  async refreshScheduledRates(): Promise<ScheduledRefreshOutcome> {
    const settings = await this.getSettings();
    if (!settings.enableLiveRates) {
      const snapshots = await this.latestSnapshots();
      return {
        persisted: false,
        dataUpdatedAt: this.newestUpdatedAt(snapshots),
        reason: 'live rates are disabled'
      };
    }

    const { provider, rates } = await this.provider.fetchLatestRates();
    const hasUsableRate = rates.some(
      (rate) => !rate.unavailable && rate.marketRateIrr !== null && rate.marketRateIrr > 0
    );
    if (!hasUsableRate) {
      const snapshots = await this.latestSnapshots();
      const reason = `No usable market rates from provider "${provider}"`;
      this.logger.warn(`${reason}; keeping last-known-good snapshots`);
      return { persisted: false, dataUpdatedAt: this.newestUpdatedAt(snapshots), reason };
    }

    const homepage = await this.normalizeAndPersist(provider, rates);
    const catalog = await this.provider.fetchCatalogRates();
    await this.cache.setCatalog(this.mergeHomepageCurrenciesIntoCatalog(catalog, homepage), this.cacheTtlSec());
    return {
      persisted: true,
      dataUpdatedAt: this.newestUpdatedAt(homepage) ?? new Date().toISOString()
    };
  }

  private async refreshFromProvider(): Promise<PublicExchangeRate[]> {
    const { provider, rates } = await this.provider.fetchLatestRates();
    return this.normalizeAndPersist(provider, rates);
  }

  private async refreshFromManualOnly(): Promise<PublicExchangeRate[]> {
    const manual = await this.provider.fetchLatestRates();
    return this.normalizeAndPersist(manual.provider, manual.rates);
  }

  private async normalizeAndPersist(provider: string, rates: ProviderRate[]): Promise<PublicExchangeRate[]> {
    const [previous, settings, overrides] = await Promise.all([
      this.latestSnapshotMap(),
      this.getSettings(),
      this.prisma.exchangeRateOverride.findMany()
    ]);
    const overrideMap = new Map(overrides.map((override) => [override.baseCurrency, override]));

    const normalized = await Promise.all(
      HOMEPAGE_PAIRS.map(async (pair) => {
        const rate = rates.find((item) => item.baseCurrency === pair.baseCurrency);
        const prior = previous.get(pair.baseCurrency);
        const override = overrideMap.get(pair.baseCurrency);

        const priced = computeSnapshotRate({
          pair,
          rate,
          priorMarketRateToman: prior?.marketRateToman ? Number(prior.marketRateToman) : null,
          override: override
            ? {
                enabled: override.enabled,
                frozen: override.frozen,
                manualMarketRateToman: override.manualMarketRateToman
                  ? Number(override.manualMarketRateToman)
                  : null,
                buyMarkupPercent: override.buyMarkupPercent ? Number(override.buyMarkupPercent) : null,
                sellMarkupPercent: override.sellMarkupPercent ? Number(override.sellMarkupPercent) : null,
                fixedBuyRateToman: override.fixedBuyRateToman ? Number(override.fixedBuyRateToman) : null,
                fixedSellRateToman: override.fixedSellRateToman ? Number(override.fixedSellRateToman) : null
              }
            : null,
          settings: {
            globalBuyMarkupPercent: Number(settings.globalBuyMarkupPercent),
            globalSellMarkupPercent: Number(settings.globalSellMarkupPercent)
          },
          providerName: provider
        });

        const snapshot = await this.prisma.exchangeRateSnapshot.create({
          data: {
            baseCurrency: pair.baseCurrency,
            quoteCurrency: pair.providerQuoteCurrency,
            displayCurrency: pair.displayQuoteCurrency,
            marketRateIrr: priced.marketRateIrr === null ? null : new Prisma.Decimal(priced.marketRateIrr),
            marketRateToman: priced.marketRateToman === null ? null : new Prisma.Decimal(priced.marketRateToman),
            buyRateToman: priced.buyRateToman === null ? null : new Prisma.Decimal(priced.buyRateToman),
            sellRateToman: priced.sellRateToman === null ? null : new Prisma.Decimal(priced.sellRateToman),
            sourceProvider: priced.sourceProvider,
            sourceKey: priced.sourceKey,
            sourceTimestamp: priced.sourceTimestamp,
            direction: priced.direction,
            changeAmount: priced.changeAmount === null ? null : new Prisma.Decimal(priced.changeAmount),
            stale: priced.stale,
            unavailable: priced.unavailable
          }
        });

        return this.toPublicRate(snapshot);
      })
    );

    await this.cache.setHomepage(normalized, this.cacheTtlSec());
    void this.pruneOldSnapshots();
    return normalized;
  }

  private async latestSnapshotMap() {
    const snapshots = await this.prisma.exchangeRateSnapshot.findMany({
      where: { baseCurrency: { in: HOMEPAGE_PAIRS.map((pair) => pair.baseCurrency) } },
      orderBy: { createdAt: 'desc' },
      distinct: ['baseCurrency']
    });
    return new Map(snapshots.map((snapshot) => [snapshot.baseCurrency, snapshot]));
  }

  /**
   * Keeps snapshot history bounded. Retail data is retained for 24 hours by
   * policy, so only a rolling window per currency is needed for change
   * detection; older rows are pruned by rank.
   */
  private async pruneOldSnapshots(keepPerCurrency = 96): Promise<void> {
    const currencies = HOMEPAGE_PAIRS.map((pair) => pair.baseCurrency);
    try {
      await this.prisma.$executeRaw`
        DELETE FROM "ExchangeRateSnapshot" AS s
        WHERE s."baseCurrency" IN (${Prisma.join(currencies)})
          AND s.id NOT IN (
            SELECT id
            FROM (
              SELECT id,
                ROW_NUMBER() OVER (
                  PARTITION BY "baseCurrency"
                  ORDER BY "createdAt" DESC
                ) AS rn
              FROM "ExchangeRateSnapshot"
              WHERE "baseCurrency" IN (${Prisma.join(currencies)})
            ) AS ranked
            WHERE rn <= ${keepPerCurrency}
          )
      `;
    } catch (error) {
      this.logger.warn(
        `Snapshot retention prune failed: ${error instanceof Error ? error.message : 'unknown error'}`
      );
    }
  }

  private async latestSnapshots(): Promise<PublicExchangeRate[]> {
    const map = await this.latestSnapshotMap();
    return HOMEPAGE_PAIRS.map((pair) => {
      const snapshot = map.get(pair.baseCurrency);
      return snapshot ? this.toPublicRate(snapshot) : this.unavailableRate(pair.baseCurrency);
    });
  }

  private async catalogFromLatestSnapshots(): Promise<PublicCatalogRate[]> {
    const snapshots = await this.latestSnapshots();
    return snapshots
      .filter((rate) => !rate.unavailable && rate.marketRateToman !== null)
      .map((rate) => this.homepageRateToCatalog(rate));
  }

  private mergeHomepageCurrenciesIntoCatalog(
    catalog: PublicCatalogRate[],
    homepage: PublicExchangeRate[]
  ): PublicCatalogRate[] {
    const homepageCodes = new Set(HOMEPAGE_PAIRS.map((pair) => pair.baseCurrency));
    const homepageMap = new Map(
      homepage
        .filter((rate) => !rate.unavailable && rate.marketRateToman !== null)
        .map((rate) => [rate.baseCurrency, rate])
    );

    const homepageCatalog = HOMEPAGE_PAIRS.flatMap((pair) => {
      const rate = homepageMap.get(pair.baseCurrency);
      return rate ? [this.homepageRateToCatalog(rate)] : [];
    });

    const supplementalCurrencies = catalog.filter(
      (item) => item.assetType === 'currency' && !homepageCodes.has(item.code)
    );
    const nonCurrencies = catalog.filter((item) => item.assetType !== 'currency');

    return [...homepageCatalog, ...supplementalCurrencies, ...nonCurrencies].sort((left, right) =>
      left.code.localeCompare(right.code)
    );
  }

  private homepageRateToCatalog(rate: PublicExchangeRate): PublicCatalogRate {
    return {
      code: rate.baseCurrency,
      marketRateToman: rate.marketRateToman as number,
      buyRateToman: rate.buyRateToman,
      sellRateToman: rate.sellRateToman,
      changeAmountToman: null,
      sourceKey: rate.sourceKey ?? rate.source,
      sourceTimestamp: rate.updatedAt,
      sourceDate: null,
      assetType: 'currency'
    };
  }

  /** Newest `updatedAt` across the served rates, as ISO, or null when unknown. */
  private newestUpdatedAt(rates: PublicExchangeRate[]): string | null {
    const timestamps = rates
      .map((rate) => Date.parse(rate.updatedAt))
      .filter((value) => Number.isFinite(value));
    if (!timestamps.length) return null;
    return new Date(Math.max(...timestamps)).toISOString();
  }

  private markStaleIfNeeded(rates: PublicExchangeRate[]): PublicExchangeRate[] {
    const staleAfterSec = Number(this.config.get<string>('EXCHANGE_RATE_STALE_AFTER_SEC', '300'));
    return rates.map((rate) => ({
      ...rate,
      stale: rate.stale || isStaleByAge(rate.updatedAt, staleAfterSec)
    }));
  }

  private toPublicRate(
    snapshot: {
      baseCurrency: string;
      marketRateToman: Prisma.Decimal | null;
      buyRateToman: Prisma.Decimal | null;
      sellRateToman: Prisma.Decimal | null;
      sourceProvider: string;
      sourceKey: string | null;
      direction: string;
      unavailable: boolean;
      stale: boolean;
      createdAt: Date;
    },
    forceStale = false
  ): PublicExchangeRate {
    const staleAfterSec = Number(this.config.get<string>('EXCHANGE_RATE_STALE_AFTER_SEC', '300'));
    const stale = forceStale || snapshot.stale === true || isStaleByAge(snapshot.createdAt, staleAfterSec);
    return {
      baseCurrency: snapshot.baseCurrency,
      quoteCurrency: 'TOMAN',
      marketRateToman: snapshot.marketRateToman ? Number(snapshot.marketRateToman) : null,
      buyRateToman: snapshot.buyRateToman ? Number(snapshot.buyRateToman) : null,
      sellRateToman: snapshot.sellRateToman ? Number(snapshot.sellRateToman) : null,
      source: snapshot.sourceProvider,
      sourceKey: snapshot.sourceKey,
      updatedAt: snapshot.createdAt.toISOString(),
      stale,
      unavailable: snapshot.unavailable,
      direction: ['up', 'down', 'stable'].includes(snapshot.direction)
        ? (snapshot.direction as PublicExchangeRate['direction'])
        : 'unknown'
    };
  }

  private unavailableRate(baseCurrency: string): PublicExchangeRate {
    return {
      baseCurrency,
      quoteCurrency: 'TOMAN',
      marketRateToman: null,
      buyRateToman: null,
      sellRateToman: null,
      source: 'unavailable',
      sourceKey: null,
      updatedAt: new Date().toISOString(),
      stale: true,
      unavailable: true,
      direction: 'unknown'
    };
  }

  private cacheTtlSec(): number {
    return this.config.get<number>('EXCHANGE_RATE_CACHE_TTL_SEC', 600);
  }
}
