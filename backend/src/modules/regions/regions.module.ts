import { Module } from '@nestjs/common';
import { RegionsService } from './application/regions.service';
import { RegionsController } from './presentation/regions.controller';

@Module({
  providers: [RegionsService],
  controllers: [RegionsController],
  exports: [RegionsService],
})
export class RegionsModule {}
