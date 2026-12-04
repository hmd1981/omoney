import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { ExchangeRatesScheduler } from './modules/exchange-rates/exchange-rates.scheduler';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exchangeRatesScheduler: ExchangeRatesScheduler
  ) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    // Liveness (DB reachable) is reported as `status`; data freshness is
    // reported separately under `exchangeRates`. Keeping them distinct means a
    // stale upstream does not restart the process, while still being visible
    // to monitoring through `exchangeRates.degraded`.
    const exchangeRates = await this.exchangeRatesScheduler.getDiagnostics();
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      exchangeRates
    };
  }
}
