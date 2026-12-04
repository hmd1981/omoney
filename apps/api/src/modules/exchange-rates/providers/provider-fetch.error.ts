export type ProviderFetchErrorOptions = {
  statusCode?: number | null;
  retryAfterSec?: number;
};

export class ProviderFetchError extends Error {
  readonly statusCode?: number | null;
  readonly retryAfterSec?: number;

  constructor(message: string, options?: ProviderFetchErrorOptions) {
    super(message);
    this.name = 'ProviderFetchError';
    this.statusCode = options?.statusCode;
    this.retryAfterSec = options?.retryAfterSec;
  }
}
