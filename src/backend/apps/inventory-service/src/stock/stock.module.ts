import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogEventsConsumer } from './catalog-events.consumer';
import { StockController } from './stock.controller';
import { SeatHold, SeatHoldSchema, SectorStock, SectorStockSchema } from './stock.schemas';
import { StockService } from './stock.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SectorStock.name, schema: SectorStockSchema },
      { name: SeatHold.name, schema: SeatHoldSchema },
    ]),
  ],
  controllers: [StockController, CatalogEventsConsumer],
  providers: [StockService],
  exports: [StockService, MongooseModule],
})
export class StockModule {}
