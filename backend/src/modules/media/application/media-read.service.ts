import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaRepository } from '../infrastructure/media.repository';
import { Media } from '../domain/media.entity';

@Injectable()
export class MediaReadService {
  constructor(private readonly mediaRepository: MediaRepository) {}

  async findByEntity(entityType: string, entityId: string): Promise<Media[]> {
    return this.mediaRepository.findByEntity(entityType, entityId);
  }

  async findById(id: string): Promise<Media> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) throw new NotFoundException(`Media #${id} not found`);
    return media;
  }

  getMediaUrl(media: Media): string {
    return media.storageType === 'CLOUDFLARE'
      ? media.cloudflareUrl || ''
      : media.localPath || '';
  }
}
