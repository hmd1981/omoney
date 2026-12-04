import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { ExchangeRatesCache } from './exchange-rates.cache';
import {
  ExchangeRatesSchedulerState,
  PROVIDER_INFLIGHT_KEY,
  SCHEDULER_LOCK_KEY
} from './exchange-rates.scheduler-state';
import { ExchangeRatesService } from './exchange-rates.service';
import { ProviderFetchError } from './providers/provider-fetch.error';

type MuscatClock = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export type ExchangeRatesDiagnostics = {
  refreshIntervalSec: number;
  staleAfterSec: number;
  staleAgeSec: number | null;
  dataUpdatedAt: string | null;
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  nextRetryAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  consecutiveFailures: number;
  backoffSec: number;
  provider: string;
  inBackoff: boolean;
  degraded: boolean;
};

@Injectable()
export class ExchangeRatesScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ExchangeRatesScheduler.name);
  private interval?: NodeJS.Timeout;
  private tickInProgress = false;

  constructor(
    private readonly config: ConfigService,
    private readonly cache: ExchangeRatesCache,
    private readonly rates: ExchangeRatesService
  ) {}

  onModuleInit() {
    const refreshSec = this.refreshIntervalSec();
    // Poll a few times per refresh window so a missed tick cannot delay a
    // publication by a whole interval; the state gate decides whether to work.
    const tickMs = Math.min(15_000, Math.max(5_000, Math.floor((refreshSec * 1000) / 4)));
    void this.tick();
    this.interval = setInterval(() => void this.tick(), tickMs);
    this.logger.log(`Exchange rate scheduler started (refreshSec=${refreshSec}, tickMs=${tickMs})`);
  }

  onModuleDestroy() {
    if (this.interval) clearInterval(this.interval);
  }

  refreshIntervalSec(): number {
    const configured = Number(this.config.get<string>('EXCHANGE_RATE_REFRESH_SEC', '120'));
    if (!Number.isFinite(configured) || configured < 30) return 120;
    return Math.floor(configured);
  }

  /**
   * Age after which served rates are flagged stale.
   *
   * Defaults to three refresh intervals on purpose. The refresh tick is coarse
   * (up to ~15s late), so a threshold equal to the refresh interval makes the
   * data cross the line for a few seconds in every cycle and shows users a
   * "stale" badge on healthy data. Three intervals tolerates a missed refresh
   * while still surfacing a real outage quickly.
   */
  staleAfterSec(): number {
    const configured = Number(this.config.get<string>('EXCHANGE_RATE_STALE_AFTER_SEC', '900'));
    if (!Number.isFinite(configured) || configured <= 0) return this.refreshIntervalSec() * 3;
    return Math.floor(configured);
  }

  /**
   * Operator-facing health. `staleAgeSec` is the age of the NEWEST PUBLISHED
   * DATA, not of the last attempt — during an outage this keeps growing and the
   * endpoint reports `degraded: true` instead of a misleading green.
   */
  async getDiagnostics(): Promise<ExchangeRatesDiagnostics> {
    const state = await this.cache.getSchedulerState(this.refreshIntervalSec());
    const staleAfterSec = this.staleAfterSec();

    let lastSuccessMs = state.lastSuccessAt ? Date.parse(state.lastSuccessAt) : NaN;
    if (!Number.isFinite(lastSuccessMs)) {
      // No recorded success yet (e.g. fresh deploy): fall back to what is served.
      const served = await this.rates.homepageRates().catch(() => []);
      const timestamps = served
        .map((rate) => Date.parse(rate.updatedAt))
        .filter((value) => Number.isFinite(value));
      if (timestamps.length) lastSuccessMs = Math.max(...timestamps);
    }

    const staleAgeSec = Number.isFinite(lastSuccessMs)
      ? Math.max(0, Math.floor((Date.now() - lastSuccessMs) / 1000))
      : null;
    const inBackoff = state.nextRetryAt ? Date.parse(state.nextRetryAt) > Date.now() : false;

    return {
      refreshIntervalSec: state.refreshIntervalSec,
      staleAfterSec,
      staleAgeSec,
      dataUpdatedAt: Number.isFinite(lastSuccessMs) ? new Date(lastSuccessMs).toISOString() : null,
      lastSuccessAt: state.lastSuccessAt ?? (Number.isFinite(lastSuccessMs) ? new Date(lastSuccessMs).toISOString() : null),
      lastAttemptAt: state.lastAttemptAt,
      nextRetryAt: state.nextRetryAt,
      lastError: state.lastError,
      lastHttpStatus: state.lastHttpStatus,
      consecutiveFailures: state.consecutiveFailures,
      backoffSec: state.backoffSec,
      provider: this.rates.providerName(),
      inBackoff,
      // Any outstanding error, or data older than the freshness window, is a
      // degraded state that operators and alerts must be able to see.
      degraded:
        state.lastError !== null ||
        state.consecutiveFailures > 0 ||
        (staleAgeSec !== null && staleAgeSec > staleAfterSec)
    };
  }

  private async tick(): Promise<void> {
    if (this.tickInProgress) return;
    if (this.config.get<string>('EXCHANGE_RATE_LIVE_ENABLED', 'true') !== 'true') return;

    this.tickInProgress = true;
    const refreshSec = this.refreshIntervalSec();
    const lockToken = randomUUID();
    const lockTtlSec = Math.max(refreshSec + 30, 60);

    try {
      const state = await this.cache.getSchedulerState(refreshSec);
      const now = Date.now();
      if (state.nextRetryAt && Date.parse(state.nextRetryAt) > now) return;
      if (state.lastAttemptAt) {
        const elapsedSec = (now - Date.parse(state.lastAttemptAt)) / 1000;
        if (elapsedSec < refreshSec) return;
      }

      const lock = await this.cache.acquireLock(SCHEDULER_LOCK_KEY, lockToken, lockTtlSec);
      if (!lock) return;
      const providerLock = await this.cache.acquireLock(PROVIDER_INFLIGHT_KEY, lockToken, lockTtlSec);
      if (!providerLock) {
        await this.cache.releaseLock(SCHEDULER_LOCK_KEY, lockToken);
        return;
      }

      try {
        if (!(await this.quotaAllowsRefresh())) return;

        const attemptAt = new Date().toISOString();
        await this.cache.setSchedulerState({ ...state, lastAttemptAt: attemptAt, refreshIntervalSec: refreshSec });

        const outcome = await this.rates.refreshScheduledRates();
        // The upstream call happened whether or not it yielded data, so the
        // quota is consumed either way.
        await this.incrementQuotaOnSuccess();

        if (outcome.persisted) {
          await this.recordSuccess(refreshSec, outcome.dataUpdatedAt);
        } else {
          // Not a success: keep last-known-good, but stop reporting green.
          await this.recordDegraded(refreshSec, outcome.reason ?? 'no usable market rates');
        }
      } catch (error) {
        await this.recordFailure(refreshSec, error);
      } finally {
        await this.cache.releaseLock(PROVIDER_INFLIGHT_KEY, lockToken);
        await this.cache.releaseLock(SCHEDULER_LOCK_KEY, lockToken);
      }
    } catch (error) {
      this.logger.warn(
        `Rate scheduler tick failed: ${error instanceof Error ? error.message : 'unknown error'}`
      );
    } finally {
      this.tickInProgress = false;
    }
  }

  /**
   * Records a real success. `lastSuccessAt` is set to the timestamp of the data
   * that was actually published, so health age tracks the data and not our
   * polling loop.
   */
  private async recordSuccess(refreshSec: number, dataUpdatedAt: string | null): Promise<void> {
    const nowIso = new Date().toISOString();
    await this.cache.setSchedulerState({
      lastSuccessAt: dataUpdatedAt ?? nowIso,
      lastAttemptAt: nowIso,
      lastError: null,
      lastHttpStatus: null,
      nextRetryAt: null,
      consecutiveFailures: 0,
      backoffSec: 0,
      refreshIntervalSec: refreshSec
    });
  }

  /**
   * The provider answered but produced nothing usable. Data is stale while this
   * persists, so it is recorded as a failure (visible in health) while keeping
   * the normal refresh cadence — no exponential backoff, so recovery is picked
   * up on the next tick rather than up to an hour later.
   */
  private async recordDegraded(refreshSec: number, reason: string): Promise<void> {
    const state = await this.cache.getSchedulerState(refreshSec);
    const nowIso = new Date().toISOString();
    await this.cache.setSchedulerState({
      ...state,
      // lastSuccessAt deliberately unchanged: it keeps ageing, truthfully.
      lastAttemptAt: nowIso,
      lastError: reason,
      lastHttpStatus: null,
      nextRetryAt: new Date(Date.now() + refreshSec * 1000).toISOString(),
      consecutiveFailures: state.consecutiveFailures + 1,
      backoffSec: refreshSec,
      refreshIntervalSec: refreshSec
    });
    this.logger.warn(
      `Scheduled rate refresh produced no usable data: ${reason}; retrying in ${refreshSec}s`
    );
  }

  /** A provider/transport failure. Backs off exponentially, honouring Retry-After. */
  private async recordFailure(refreshSec: number, error: unknown): Promise<void> {
    const state: ExchangeRatesSchedulerState = await this.cache.getSchedulerState(refreshSec);
    const failures = state.consecutiveFailures + 1;
    let backoffSec = Math.min(3600, Math.max(refreshSec, 30 * 2 ** Math.min(failures - 1, 6)));
    let lastHttpStatus: number | null = null;
    const lastError = error instanceof Error ? error.message : 'unknown error';

    if (error instanceof ProviderFetchError) {
      lastHttpStatus = error.statusCode ?? null;
      if (error.retryAfterSec) backoffSec = Math.max(backoffSec, error.retryAfterSec);
    }

    const nextRetryAt = new Date(Date.now() + backoffSec * 1000).toISOString();
    await this.cache.setSchedulerState({
      ...state,
      lastAttemptAt: new Date().toISOString(),
      lastError,
      lastHttpStatus,
      consecutiveFailures: failures,
      backoffSec,
      nextRetryAt,
      refreshIntervalSec: refreshSec
    });
    this.logger.warn(
      `Scheduled rate refresh failed: ${lastError}; next retry after ${backoffSec}s (${nextRetryAt})`
    );
  }

  private async quotaAllowsRefresh(): Promise<boolean> {
    const now = this.muscatNow();
    const keys = this.quotaKeys(now);
    const [monthUsed, dayUsed, hourUsed] = await Promise.all([
      this.cache.getCounter(keys.month),
      this.cache.getCounter(keys.day),
      this.cache.getCounter(keys.hour)
    ]);
    const monthLimit = Number(this.config.get<string>('RATE_PROVIDER_MONTHLY_LIMIT', '50000'));
    const dayLimit = Number(this.config.get<string>('RATE_PROVIDER_DAILY_LIMIT', '2000'));
    const hourLimit = Number(this.config.get<string>('RATE_PROVIDER_HOURLY_LIMIT', '60'));

    const daysRemaining = this.daysInMonth(now.year, now.month) - now.day + 1;
    const monthRemaining = Math.max(monthLimit - monthUsed, 0);
    const dailyTarget = Math.min(dayLimit, Math.floor(monthRemaining / Math.max(daysRemaining, 1)));

    if (dailyTarget <= 0 || dayUsed >= dailyTarget || hourUsed >= hourLimit) return false;

    // When the monthly budget is tight, pace the day rather than burning it early.
    if (dailyTarget < dayLimit) {
      const secondsElapsed = now.hour * 3600 + now.minute * 60 + now.second;
      const shouldHaveUsed = Math.floor((secondsElapsed / 86_400) * dailyTarget);
      if (dayUsed >= shouldHaveUsed) return false;
    }
    return true;
  }

  private async incrementQuotaOnSuccess(): Promise<void> {
    const now = this.muscatNow();
    const keys = this.quotaKeys(now);
    await Promise.all([
      this.cache.incrementCounter(keys.month, this.secondsUntilNextMonth(now)),
      this.cache.incrementCounter(keys.day, this.secondsUntilTomorrow(now)),
      this.cache.incrementCounter(keys.hour, this.secondsUntilNextHour(now))
    ]);
  }

  private muscatNow(): MuscatClock {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Muscat',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    });
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date())
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, Number(part.value)])
    );
    return {
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: parts.hour,
      minute: parts.minute,
      second: parts.second
    };
  }

  private quotaKeys(now: MuscatClock) {
    const date = `${now.year}-${this.pad(now.month)}-${this.pad(now.day)}`;
    return {
      month: `exchange-rates:quota:provider:month:${now.year}-${this.pad(now.month)}`,
      day: `exchange-rates:quota:provider:day:${date}`,
      hour: `exchange-rates:quota:provider:hour:${date}T${this.pad(now.hour)}`
    };
  }

  private daysInMonth(year: number, month: number): number {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  private secondsUntilTomorrow(now: MuscatClock): number {
    return 86_400 - (now.hour * 3600 + now.minute * 60 + now.second) + 60;
  }

  private secondsUntilNextHour(now: MuscatClock): number {
    return 3600 - (now.minute * 60 + now.second) + 60;
  }

  private secondsUntilNextMonth(now: MuscatClock): number {
    const remainingDaysAfterToday = this.daysInMonth(now.year, now.month) - now.day;
    return this.secondsUntilTomorrow(now) + remainingDaysAfterToday * 86_400 + 60;
  }

  private pad(value: number): string {
    return String(value).padStart(2, '0');
  }
}
