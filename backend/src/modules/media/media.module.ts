import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Media } from './domain/media.entity';
import { MediaService } from './application/media.service';
import { MediaAccessService } from './application/media-access.service';
import { MediaReadService } from './application/media-read.service';
import { MediaWriteService } from './application/media-write.service';
import { MediaRepository } from './infrastructure/media.repository';
import { CloudflareR2Service } from './infrastructure/cloudflare-r2.service';
import { LocalStorageService } from './infrastructure/local-storage.service';
import { MediaController } from './presentation/media.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Media]), ConfigModule],
  providers: [
    MediaService,
    MediaAccessService,
    MediaReadService,
    MediaWriteService,
    MediaRepository,
    CloudflareR2Service,
    LocalStorageService,
  ],
  controllers: [MediaController],
  exports: [MediaService, MediaReadService, MediaWriteService, MediaRepository],
})
export class MediaModule {}
