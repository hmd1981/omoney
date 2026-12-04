import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { ExchangeRatesCache } from './exchange-rates.cache';
import { ExchangeRatesController } from './exchange-rates.controller';
import { ExchangeRatesService } from './exchange-rates.service';
import { ExchangeRatesScheduler } from './exchange-rates.scheduler';
import { CompositeRateProvider } from './providers/composite-rate.provider';
import { ManualRateProvider } from './providers/manual-rate.provider';
import { NavasanProvider } from './providers/navasan.provider';
import { CurrencyApiProvider } from './providers/currency-api.provider';

@Module({
  controllers: [ExchangeRatesController],
  providers: [
    PrismaService,
    ExchangeRatesCache,
    ExchangeRatesService,
    ExchangeRatesScheduler,
    NavasanProvider,
    ManualRateProvider,
    CurrencyApiProvider,
    CompositeRateProvider
  ],
  exports: [ExchangeRatesService, ExchangeRatesScheduler]
})
export class ExchangeRatesModule {}
