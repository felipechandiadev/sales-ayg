import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository , IsNull, FindOneOptions } from 'typeorm';
import { Media } from '../domain/media.entity';

@Injectable()
export class MediaRepository {
  constructor(
    @InjectRepository(Media)
    private readonly repo: Repository<Media>,
  ) {}

  async findByEntity(entityType: string, entityId: string): Promise<Media[]> {
    return this.repo.find({
      where: { entityType, entityId },
      order: { createdAt: 'DESC' },
    });
  }

  async findActive(): Promise<Media[]> {
    return this.repo.find({
      where: { deletedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });
  }

  async findBySizeGreaterThan(size: number): Promise<Media[]> {
    return this.repo
      .createQueryBuilder('media')
      .where('media.size > :size', { size })
      .orderBy('media.size', 'DESC')
      .getMany();
  }

  create(media: Partial<Media>): Media {
    return this.repo.create(media);
  }

  async save(media: Media): Promise<Media> {
    return this.repo.save(media);
  }

  async softDelete(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }

  async findOne(options: FindOneOptions<Media>): Promise<Media | null> {
    return this.repo.findOne(options);
  }
}
