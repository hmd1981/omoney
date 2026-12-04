export type ExchangeRatesSchedulerState = {
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  nextRetryAt: string | null;
  consecutiveFailures: number;
  backoffSec: number;
  refreshIntervalSec: number;
};

export const SCHEDULER_STATE_KEY = 'exchange-rates:scheduler:state';
export const SCHEDULER_LOCK_KEY = 'exchange-rates:scheduler:lock';
export const PROVIDER_INFLIGHT_KEY = 'exchange-rates:provider:navasan:inflight';

export function emptySchedulerState(refreshIntervalSec: number): ExchangeRatesSchedulerState {
  return {
    lastSuccessAt: null,
    lastAttemptAt: null,
    lastError: null,
    lastHttpStatus: null,
    nextRetryAt: null,
    consecutiveFailures: 0,
    backoffSec: 0,
    refreshIntervalSec
  };
}
