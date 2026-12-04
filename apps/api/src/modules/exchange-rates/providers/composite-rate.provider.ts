import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ExchangeRateProvider } from './exchange-rate-provider.interface';
import { ManualRateProvider } from './manual-rate.provider';
import { NavasanProvider } from './navasan.provider';
import { CurrencyApiProvider } from './currency-api.provider';
import { ProviderRate, PublicCatalogRate } from '../types/exchange-rate.types';

@Injectable()
export class CompositeRateProvider {
  constructor(
    private readonly config: ConfigService,
    private readonly navasan: NavasanProvider,
    private readonly manual: ManualRateProvider,
    private readonly currencyApi: CurrencyApiProvider
  ) {}

  /**
   * Tries providers in configured priority order and keeps the first that
   * returns at least one usable rate. A provider that throws (auth, timeout,
   * non-2xx) is skipped so one broken upstream cannot take pricing down.
   */
  async fetchLatestRates(): Promise<{ provider: string; rates: ProviderRate[] }> {
    const providers = this.providersByPriority();
    for (const provider of providers) {
      try {
        const rates = await provider.fetchLatestRates();
        if (rates.some((rate) => !rate.unavailable)) return { provider: provider.name, rates };
      } catch {
        continue;
      }
    }
    return { provider: this.manual.name, rates: await this.manual.fetchLatestRates() };
  }

  providersHealth(): Promise<Array<{ provider: string; healthy: boolean }>> {
    return Promise.all(
      this.providersByPriority().map(async (provider) => ({
        provider: provider.name,
        healthy: await provider.healthCheck()
      }))
    );
  }

  async fetchCatalogRates(): Promise<PublicCatalogRate[]> {
    const active = this.activeProvider();
    if (active instanceof CurrencyApiProvider) return active.fetchCatalogRates();
    if (active instanceof NavasanProvider) return active.fetchCatalogRates();
    return [];
  }

  activeProviderName(): string {
    return this.activeProvider().name;
  }

  private activeProvider(): ExchangeRateProvider {
    return this.providersByPriority()[0] ?? this.manual;
  }

  private providersByPriority(): ExchangeRateProvider[] {
    const map: Record<string, ExchangeRateProvider> = {
      'currency-api': this.currencyApi,
      navasan: this.navasan,
      manual: this.manual
    };
    const defaultProvider = this.config.get<string>('EXCHANGE_RATE_DEFAULT_PROVIDER', 'currency-api');
    const fallbackProvider = this.config.get<string>('EXCHANGE_RATE_FALLBACK_PROVIDER', 'manual');
    return [defaultProvider, fallbackProvider]
      .map((name) => map[name])
      .filter(
        (provider, index, providers): provider is ExchangeRateProvider =>
          Boolean(provider) && providers.indexOf(provider) === index
      );
  }
}
