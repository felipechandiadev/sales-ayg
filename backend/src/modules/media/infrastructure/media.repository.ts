import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from '../domain/media.entity';

@Injectable()
export class MediaRepository extends Repository<Media> {
  constructor(
    @InjectRepository(Media)
    private readonly repo: Repository<Media>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByEntity(entityType: string, entityId: string): Promise<Media[]> {
    return this.repo.find({
      where: { entityType, entityId },
      order: { createdAt: 'DESC' },
    });
  }

  async findActive(): Promise<Media[]> {
    return this.repo.find({
      where: { deletedAt: null as any },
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
}
