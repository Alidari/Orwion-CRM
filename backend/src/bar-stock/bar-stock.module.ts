import { Module } from '@nestjs/common';
import { BarStockController } from './bar-stock.controller';
import { BarStockService } from './bar-stock.service';

@Module({
  controllers: [BarStockController],
  providers: [BarStockService]
})
export class BarStockModule {}
