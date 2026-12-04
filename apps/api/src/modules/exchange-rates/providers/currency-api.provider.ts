import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import { ExchangeRateProvider } from './exchange-rate-provider.interface';
import { ProviderFetchError } from './provider-fetch.error';
import { ProviderRate, PublicCatalogRate } from '../types/exchange-rate.types';

/**
 * Consumer of the internal `currency-api` service.
 *
 * The provider is asked for one price per homepage pair and for the `ask`
 * side, so the value we persist matches what a consumer would pay. Every
 * response carries the snapshot it came from: mixing snapshots across pairs
 * would let one currency be priced minutes apart from another, so a mixed
 * response is treated as a provider failure rather than silently accepted.
 */
export const CURRENCY_API_PAIRS = ['USD', 'CAD', 'AUD', 'EUR', 'AED', 'OMR', 'TRY'] as const;

type CurrencyApiPriceItem = {
  symbol?: string;
  status?: string;
  price?: number | string | null;
  quote_currency?: string | null;
  source?: string | null;
  source_updated_at?: string | null;
};

type CurrencyApiPricePayload = {
  price?: CurrencyApiPriceItem | null;
  snapshot_id?: string | null;
  prices?: CurrencyApiPriceItem[] | null;
  error?: unknown;
};

@Injectable()
export class CurrencyApiProvider implements ExchangeRateProvider {
  readonly name = 'currency-api';
  private readonly logger = new Logger(CurrencyApiProvider.name);

  constructor(private readonly config: ConfigService) {}

  supportedPairs(): string[] {
    return CURRENCY_API_PAIRS.map((code) => `${code}/IRR`);
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.request('/health/live', { authenticated: false });
      return response !== null;
    } catch {
      return false;
    }
  }

  async fetchLatestRates(): Promise<ProviderRate[]> {
    const results: Array<{ rate: ProviderRate; snapshotId: string | null }> = [];
    for (const symbol of CURRENCY_API_PAIRS) {
      const payload = await this.request(`/v1/prices/${symbol}?quote=IRR&side=ask`);
      const snapshotId = typeof payload.snapshot_id === 'string' ? payload.snapshot_id : null;
      results.push({ rate: this.mapPrice(payload, symbol), snapshotId });
    }
    this.assertSingleSnapshot(results.map((entry) => entry.snapshotId));
    return results.map((entry) => entry.rate);
  }

  private assertSingleSnapshot(ids: Array<string | null>): void {
    const distinct = new Set(ids.filter((id): id is string => Boolean(id)));
    if (distinct.size > 1) {
      this.logger.warn(`Currency API returned mixed snapshots: ${[...distinct].join(',')}`);
      throw new ProviderFetchError('Currency API returned inconsistent snapshots');
    }
  }

  private mapPrice(payload: CurrencyApiPricePayload, symbol: string): ProviderRate {
    const item = this.singleItem(payload);
    if (!item) return this.unavailable(symbol, 'missing_in_response');

    const status = typeof item.status === 'string' ? item.status : 'unavailable';
    const price = this.toNumber(item.price);
    const unit = item.quote_currency === undefined ? 'IRR' : String(item.quote_currency).toUpperCase();
    if (unit !== 'IRR') {
      this.logger.warn(`Unit mismatch for ${symbol}: expected IRR, got ${unit}`);
      return this.unavailable(symbol, 'unit_mismatch');
    }
    if (status === 'unavailable' || price === null || price <= 0) {
      return this.unavailable(
        symbol,
        status === 'unavailable' ? 'source_unavailable' : 'invalid_value',
        this.toDate(item.source_updated_at)
      );
    }

    return {
      baseCurrency: symbol,
      quoteCurrency: 'IRR',
      marketRateIrr: price,
      sourceKey: typeof item.source === 'string' ? item.source : this.name,
      sourceTimestamp: this.toDate(item.source_updated_at),
      sourceDate: null,
      providerChangeAmount: null,
      unavailable: false,
      providerStale: status === 'stale'
    };
  }

  private singleItem(payload: CurrencyApiPricePayload): CurrencyApiPriceItem | null {
    const raw = payload?.price;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    return raw;
  }

  async fetchCatalogRates(): Promise<PublicCatalogRate[]> {
    // The currency API exposes the homepage pairs only; the catalog is built
    // from homepage currencies by the service, so nothing extra is fetched.
    return [];
  }

  private async request(
    path: string,
    options: { authenticated?: boolean } = {}
  ): Promise<CurrencyApiPricePayload> {
    const baseUrl = this.baseUrl();
    const url = `${baseUrl}${path}`;
    const authenticated = options.authenticated !== false;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (authenticated) {
      headers['X-Api-Key'] = this.apiKey();
    }

    const timeoutMs = Number(this.config.get<string>('CURRENCY_API_TIMEOUT_MS', '8000'));
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      Number.isFinite(timeoutMs) ? timeoutMs : 8000
    );

    try {
      const response = await fetch(url, { headers, signal: controller.signal });
      if (response.status === 401 || response.status === 403) {
        throw new ProviderFetchError('Currency API rejected the consumer key', {
          statusCode: response.status
        });
      }
      if (response.status === 429) {
        throw new ProviderFetchError('Currency API rate limited the consumer', {
          statusCode: 429,
          retryAfterSec: this.parseRetryAfter(response.headers.get('retry-after'))
        });
      }
      if (!response.ok) {
        throw new ProviderFetchError(`Currency API returned HTTP ${response.status}`, {
          statusCode: response.status
        });
      }
      const body = (await response.json()) as CurrencyApiPricePayload;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ProviderFetchError('Currency API returned a non-object payload');
      }
      if ('error' in body) {
        throw new ProviderFetchError('Currency API returned an error payload');
      }
      return body;
    } catch (error) {
      if (error instanceof ProviderFetchError) throw error;
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ProviderFetchError('Currency API request timed out');
      }
      throw new ProviderFetchError(
        `Currency API request failed: ${error instanceof Error ? error.name : 'unknown'}`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private extractItems(payload: CurrencyApiPricePayload): CurrencyApiPriceItem[] {
    const raw = payload?.prices;
    if (!Array.isArray(raw)) {
      throw new ProviderFetchError('Currency API payload is missing the prices array');
    }
    return raw.filter((item): item is CurrencyApiPriceItem => Boolean(item) && typeof item === 'object');
  }

  private unavailable(
    baseCurrency: string,
    reason: string,
    timestamp: Date | null = null
  ): ProviderRate {
    this.logger.warn(`Rate unavailable for ${baseCurrency}: ${reason}`);
    return {
      baseCurrency,
      quoteCurrency: 'IRR',
      marketRateIrr: null,
      sourceKey: null,
      sourceTimestamp: timestamp,
      sourceDate: null,
      providerChangeAmount: null,
      unavailable: true
    };
  }

  private assetTypeFor(symbol: string): PublicCatalogRate['assetType'] {
    if (['BTC', 'ETH', 'USDT', 'XRP', 'BCH', 'LTC', 'BNB', 'DOGE'].includes(symbol)) return 'digital';
    if (['SEKKEH', 'BAHAR', 'NIM', 'ROB', '18AYAR'].includes(symbol)) return 'gold';
    return 'currency';
  }

  private baseUrl(): string {
    const configured = this.config.get<string>('CURRENCY_API_BASE_URL', 'http://currency-api:8091');
    return String(configured).replace(/\/+$/, '');
  }

  private apiKey(): string {
    const direct = this.config.get<string>('CURRENCY_API_KEY');
    if (direct && direct.trim()) return direct.trim();

    const file = this.config.get<string>('CURRENCY_API_KEY_FILE') ?? '/run/secrets/currency_api_key';
    try {
      const value = readFileSync(file, 'utf8').trim();
      if (value) return value;
    } catch {
      // fall through to the explicit error below
    }
    throw new ProviderFetchError('Currency API consumer key is not configured');
  }

  private toNumber(value: unknown): number | null {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string') {
      const parsed = Number(value.replaceAll(',', '').trim());
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }

  private toDate(value: unknown): Date | null {
    if (typeof value !== 'string' || !value.trim()) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private toIso(value: unknown): string | null {
    const parsed = this.toDate(value);
    return parsed ? parsed.toISOString() : null;
  }

  private parseRetryAfter(header: string | null): number | undefined {
    if (!header) return undefined;
    const seconds = Number(header);
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
  }
}
