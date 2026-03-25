import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaRepository } from '../infrastructure/media.repository';
import { CloudflareR2Service } from '../infrastructure/cloudflare-r2.service';
import { LocalStorageService } from '../infrastructure/local-storage.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { Media } from '../domain/media.entity';

@Injectable()
export class MediaService {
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
      url = await this.cloudflareService.uploadFile(
        file.buffer,
        file.originalname,
        file.mimetype,
      );
    } catch (error) {
      console.warn('CloudFlare upload fallback to local storage');
      url = await this.localStorageService.uploadFile(
        file.buffer,
        file.originalname,
      );
      storageType = 'LOCAL';
    }

    const mediaData: Partial<Media> = {
      originalName: file.originalname,
      fileName: file.filename || `${Date.now()}-${file.originalname}`,
      mimeType: file.mimetype,
      size: file.size,
      cloudflareUrl: storageType === 'CLOUDFLARE' ? url : undefined,
      localPath: storageType === 'LOCAL' ? url : undefined,
      storageType,
      entityType: createMediaDto.entityType,
      entityId: createMediaDto.entityId,
      metadata: {
        uploadedAt: new Date().toISOString(),
      },
    };

    const media = this.mediaRepository.create(mediaData);
    return this.mediaRepository.save(media);
  }

  async findByEntity(entityType: string, entityId: string): Promise<Media[]> {
    return this.mediaRepository.findByEntity(entityType, entityId);
  }

  async findById(id: string): Promise<Media> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) throw new NotFoundException(`Media #${id} not found`);
    return media;
  }

  async delete(id: string): Promise<void> {
    const media = await this.findById(id);

    if (media.storageType === 'CLOUDFLARE' && media.cloudflareUrl) {
      await this.cloudflareService.deleteFile(media.cloudflareUrl);
    } else if (media.storageType === 'LOCAL' && media.localPath) {
      await this.localStorageService.deleteFile(media.localPath);
    }

    await this.mediaRepository.softDelete(id);
  }

  getMediaUrl(media: Media): string {
    return media.storageType === 'CLOUDFLARE'
      ? media.cloudflareUrl || ''
      : media.localPath || '';
  }
}
