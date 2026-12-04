import { Controller, Get, Header } from '@nestjs/common';
import { ExchangeRatesScheduler } from './exchange-rates.scheduler';
import { ExchangeRatesService } from './exchange-rates.service';
import { PublicCatalogRate, PublicExchangeRate } from './types/exchange-rate.types';

@Controller('exchange-rates')
export class ExchangeRatesController {
  constructor(
    private readonly exchangeRates: ExchangeRatesService,
    private readonly scheduler: ExchangeRatesScheduler
  ) {}

  @Get('homepage')
  @Header('Cache-Control', 'no-store, max-age=0, must-revalidate')
  homepage(): Promise<PublicExchangeRate[]> {
    return this.exchangeRates.homepageRates();
  }

  @Get('catalog')
  @Header('Cache-Control', 'no-store, max-age=0, must-revalidate')
  catalog(): Promise<PublicCatalogRate[]> {
    return this.exchangeRates.catalogRates();
  }

  // Served from the scheduler's cached state, never by calling the provider.
  @Get('status')
  status() {
    return this.scheduler.getDiagnostics();
  }
}
