import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { MediaService } from '../application/media.service';
import { CreateMediaDto } from '../application/dto/create-media.dto';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    @Body() createMediaDto: CreateMediaDto,
  ) {
    return this.mediaService.uploadFile(file, createMediaDto);
  }

  @Get(':entityType/:entityId')
  async getMediaByEntity(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
  ) {
    return this.mediaService.findByEntity(entityType, entityId);
  }

  @Get('file/:id')
  async getMediaById(@Param('id') id: string) {
    const media = await this.mediaService.findById(id);
    return {
      id: media.id,
      url: this.mediaService.getMediaUrl(media),
      mimeType: media.mimeType,
      originalName: media.originalName,
    };
  }

  @Delete(':id')
  async deleteMedia(@Param('id') id: string) {
    await this.mediaService.delete(id);
    return { message: 'Media deleted' };
  }
}
