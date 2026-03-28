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
import { CloudflareR2Service } from '../infrastructure/cloudflare-r2.service';

@Controller('media')
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly cloudflareR2Service: CloudflareR2Service,
  ) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    @Body() createMediaDto: CreateMediaDto,
  ) {
    return this.mediaService.uploadFile(file, createMediaDto);
  }

  /**
   * Health check for Cloudflare R2 connection
   * GET /media/health/check
   */
  @Get('health/check')
  async healthCheck() {
    const isHealthy = await this.cloudflareR2Service.healthCheck();
    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      cloudflareR2: isHealthy ? '✅ Connected' : '❌ Connection failed',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get media for a specific product
   * GET /media/product/:productId
   */
  @Get('product/:productId')
  async getProductMedia(@Param('productId') productId: string) {
    console.log(`[MediaController] GET /product/${productId}`);
    const media = await this.mediaService.findByEntity('product', productId);
    console.log(`[MediaController] Found ${media.length} images for product ${productId}`);
    return {
      data: media,
      timestamp: new Date().toISOString(),
    };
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

  @Get(':entityType/:entityId')
  async getMediaByEntity(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
  ) {
    const media = await this.mediaService.findByEntity(entityType, entityId);
    return {
      data: media,
      timestamp: new Date().toISOString(),
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteMedia(@Param('id') id: string) {
    await this.mediaService.delete(id);
    return { message: 'Media deleted' };
  }
}
