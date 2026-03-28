import { Injectable } from '@nestjs/common';
import { MediaReadService } from './media-read.service';
import { MediaWriteService } from './media-write.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { Media } from '../domain/media.entity';

@Injectable()
export class MediaService {
  constructor(
    private readonly readService: MediaReadService,
    private readonly writeService: MediaWriteService,
  ) {}

  async uploadFile(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    createMediaDto: CreateMediaDto,
  ): Promise<Media> {
    return this.writeService.uploadFile(file, createMediaDto);
  }

  async findByEntity(entityType: string, entityId: string) {
    return this.readService.findByEntity(entityType, entityId);
  }

  async findById(id: string) {
    return this.readService.findById(id);
  }

  async delete(id: string): Promise<void> {
    return this.writeService.delete(id);
  }

  getMediaUrl(media: Media): string {
    return this.readService.getMediaUrl(media);
  }
}
