import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import {
  ExchangeRatesSchedulerState,
  SCHEDULER_STATE_KEY,
  emptySchedulerState
} from './exchange-rates.scheduler-state';
import { PublicCatalogRate, PublicExchangeRate } from './types/exchange-rate.types';

const HOMEPAGE_KEY = 'exchange-rates:homepage';
const CATALOG_KEY = 'exchange-rates:catalog';

@Injectable()
export class ExchangeRatesCache implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      // Fail fast: a stalled Redis must never hold up a request.
      maxRetriesPerRequest: 1,
      enableReadyCheck: true
    });
  }

  async getHomepage(): Promise<PublicExchangeRate[] | null> {
    const value = await this.redis.get(HOMEPAGE_KEY);
    return value ? (JSON.parse(value) as PublicExchangeRate[]) : null;
  }

  async setHomepage(rates: PublicExchangeRate[], ttlSec: number): Promise<void> {
    await this.redis.set(HOMEPAGE_KEY, JSON.stringify(rates), 'EX', ttlSec);
  }

  async getCatalog(): Promise<PublicCatalogRate[] | null> {
    const value = await this.redis.get(CATALOG_KEY);
    return value ? (JSON.parse(value) as PublicCatalogRate[]) : null;
  }

  async setCatalog(rates: PublicCatalogRate[], ttlSec: number): Promise<void> {
    await this.redis.set(CATALOG_KEY, JSON.stringify(rates), 'EX', ttlSec);
  }

  async setIfMissing(key: string, value: string, ttlSec: number): Promise<unknown> {
    return this.redis.set(key, value, 'EX', ttlSec, 'NX');
  }

  async getCounter(key: string): Promise<number> {
    return Number((await this.redis.get(key)) ?? 0);
  }

  async incrementCounter(key: string, ttlSec: number): Promise<number> {
    const count = await this.redis.incr(key);
    if (count === 1) await this.redis.expire(key, ttlSec);
    return count;
  }

  async acquireLock(key: string, token: string, ttlSec: number): Promise<string | null> {
    return this.redis.set(key, token, 'EX', ttlSec, 'NX');
  }

  /**
   * Releases a lock only when we still hold it, so an expired lock that was
   * re-acquired by another instance is never released by mistake.
   */
  async releaseLock(key: string, token: string): Promise<void> {
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      end
      return 0
    `;
    await this.redis.eval(script, 1, key, token);
  }

  async getSchedulerState(refreshIntervalSec: number): Promise<ExchangeRatesSchedulerState> {
    const raw = await this.redis.get(SCHEDULER_STATE_KEY);
    if (!raw) return emptySchedulerState(refreshIntervalSec);
    try {
      const parsed = JSON.parse(raw) as Partial<ExchangeRatesSchedulerState>;
      return { ...emptySchedulerState(refreshIntervalSec), ...parsed, refreshIntervalSec };
    } catch {
      return emptySchedulerState(refreshIntervalSec);
    }
  }

  async setSchedulerState(state: ExchangeRatesSchedulerState): Promise<void> {
    // No TTL: the state must outlive a restart so backoff is not reset.
    await this.redis.set(SCHEDULER_STATE_KEY, JSON.stringify(state));
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }
}
