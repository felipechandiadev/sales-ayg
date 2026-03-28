import { Injectable, BadRequestException } from '@nestjs/common';
import { MediaRepository } from '../infrastructure/media.repository';
import { CloudflareR2Service } from '../infrastructure/cloudflare-r2.service';
import { LocalStorageService } from '../infrastructure/local-storage.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { Media } from '../domain/media.entity';
import { DateTimeUtil, TimestampUtil } from '@shared/utils/date-time.util';

@Injectable()
export class MediaWriteService {
  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly cloudflareService: CloudflareR2Service,
    private readonly localStorageService: LocalStorageService,
  ) {}

  async uploadFile(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    createMediaDto: CreateMediaDto,
  ): Promise<Media> {
    let url: string;
    let storageType: 'CLOUDFLARE' | 'LOCAL' = 'CLOUDFLARE';

    try {
      url = await this.cloudflareService.uploadFile(file.buffer, file.originalname, file.mimetype);
    } catch (error) {
      url = await this.localStorageService.uploadFile(file.buffer, file.originalname);
      storageType = 'LOCAL';
    }

    const mediaData: Partial<Media> = {
      originalName: file.originalname,
      fileName: file.filename || `${DateTimeUtil.now().toMillis()}-${file.originalname}`,
      mimeType: file.mimetype,
      size: file.size,
      cloudflareUrl: storageType === 'CLOUDFLARE' ? url : undefined,
      localPath: storageType === 'LOCAL' ? url : undefined,
      storageType,
      entityType: createMediaDto.entityType,
      entityId: createMediaDto.entityId,
      metadata: {
        uploadedAt: TimestampUtil.now(),
      },
    };

    const media = this.mediaRepository.create(mediaData);
    try {
      return await this.mediaRepository.save(media);
    } catch (err) {
      throw new BadRequestException('Error saving media: ' + (err as Error).message);
    }
  }

  async delete(id: string): Promise<void> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) return;

    if (media.storageType === 'CLOUDFLARE' && media.cloudflareUrl) {
      await this.cloudflareService.deleteFile(media.cloudflareUrl);
    } else if (media.storageType === 'LOCAL' && media.localPath) {
      await this.localStorageService.deleteFile(media.localPath);
    }

    await this.mediaRepository.softDelete(id);
  }
}
