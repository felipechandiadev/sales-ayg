import { Public } from '@shared/decorators/public.decorator';
import { uploadOptions } from '@shared/constants/upload';
import { assertUploadedContent } from '@shared/utils/file-signature.util';
import { Logger,
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Res,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as fs from 'fs/promises';
import * as path from 'path';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { MediaService } from '../application/media.service';
import { CreateMediaDto } from '../application/dto/create-media.dto';
import { CloudflareR2Service } from '../infrastructure/cloudflare-r2.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';
import { MediaAccessService } from '../application/media-access.service';
import { CurrentUser } from '@shared/decorators/current-user.decorator';
import { AuthContext } from '@modules/auth/domain/auth.interface';

const logger = new Logger('MediaController');

@Controller('media')
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly cloudflareR2Service: CloudflareR2Service,
    private readonly access: MediaAccessService,
  ) {}

  @Public()
  @Get('health')
  health() {
    return { status: 'ok', service: 'media', timestamp: new Date().toISOString() };
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', uploadOptions))
  async uploadFile(
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    @Body('entityType') entityType: string | undefined,
    @Body('entityId') entityId: string | undefined,
    @CurrentUser() user: AuthContext,
  ) {
    await this.access.assertCanUpload(entityType ?? '', entityId ?? '', user);
    if (!file) throw new BadRequestException('Falta el archivo');
    assertUploadedContent(file);
    logger.log('[MediaController] POST /upload', {
      fileName: file?.originalname,
      mimeType: file?.mimetype,
      size: file?.size,
      entityType,
      entityId,
    });

    if (!file) {
      logger.error('[MediaController] No file provided');
      throw new Error('No file provided');
    }

    if (!entityType || !entityId) {
      logger.error('[MediaController] Missing required fields:', { entityType, entityId });
      throw new Error('entityType and entityId are required');
    }

    try {
      const createMediaDto = new CreateMediaDto();
      createMediaDto.entityType = entityType;
      createMediaDto.entityId = entityId;

      const media = await this.mediaService.uploadFile(file, createMediaDto);
      logger.log('[MediaController] File uploaded successfully:', media.id);
      return {
        id: media.id,
        fileName: media.fileName,
        mimeType: media.mimeType,
        fileSize: media.size,
        fileUrl: media.cloudflareUrl || media.localPath || '',
        uploadedAt: media.metadata?.uploadedAt,
      };
    } catch (error) {
      logger.error('[MediaController] Upload error:', error);
      throw error;
    }
  }

  /**
   * Health check for Cloudflare R2 connection
   * GET /media/health/check
   */
  @Public()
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
   * Download media file by ID
   * GET /media/download/:id
   * Returns downloadable file or redirect URL to Cloudflare
   */
  @Get('download/:id')
  @UseGuards(JwtAuthGuard)
  async downloadMedia(
    @Param('id') id: string,
    @Res() res: Response,
    @CurrentUser() user: AuthContext,
  ) {
    logger.log('[MediaController] GET /download/:id', { id });

    try {
      const media = await this.mediaService.findById(id);
      await this.access.assertCanRead(media.entityType, media.entityId, user);

      if (!media) {
        logger.error('[MediaController] Media not found:', id);
        throw new NotFoundException(`Media with id ${id} not found`);
      }

      logger.log('[MediaController] Media found:', {
        id: media.id,
        storageType: media.storageType,
        cloudflareUrl: media.cloudflareUrl ? 'yes' : 'no',
        localPath: media.localPath ? 'yes' : 'no',
      });

      // For Cloudflare R2 files - fetch from R2 and stream to client
      if (media.storageType === 'CLOUDFLARE' && media.cloudflareUrl) {
        logger.log('[MediaController] Downloading from Cloudflare R2:', media.cloudflareUrl);
        
        try {
          // Fetch the file from Cloudflare R2
          const cloudflareResponse = await fetch(media.cloudflareUrl);
          
          if (!cloudflareResponse.ok) {
            logger.error('[MediaController] Cloudflare fetch failed:', {
              status: cloudflareResponse.status,
              statusText: cloudflareResponse.statusText,
            });
            throw new NotFoundException(`Failed to fetch from Cloudflare: ${cloudflareResponse.status}`);
          }
          
          const fileBuffer = await cloudflareResponse.arrayBuffer();
          
          // Set response headers for download
          res.setHeader('Content-Type', media.mimeType || 'application/octet-stream');
          res.setHeader('Content-Disposition', `attachment; filename="${media.originalName}"`);
          res.setHeader('Content-Length', fileBuffer.byteLength);
          
          logger.log('[MediaController] Sending Cloudflare file:', {
            fileName: media.originalName,
            size: fileBuffer.byteLength,
            mimeType: media.mimeType,
          });
          
          return res.send(Buffer.from(fileBuffer));
        } catch (cloudflareError) {
          logger.error('[MediaController] Error fetching from Cloudflare:', cloudflareError);
          throw new NotFoundException('Failed to download file from Cloudflare');
        }
      }

      // For local storage files - read and send the content directly
      if (media.storageType === 'LOCAL' && media.localPath) {
        const basePath = process.env.LOCAL_STORAGE_PATH || './public/uploads';
        const fullPath = path.join(basePath, media.localPath.replace(/^\/.*?uploads\//, '').replace(/^\//,''));

        logger.log('[MediaController] Serving local file:', {
          localPath: media.localPath,
          basePath,
          fullPath,
        });

        try {
          // Check if file exists
          const fileContent = await fs.readFile(fullPath);
          
          // Set response headers for download
          res.setHeader('Content-Type', media.mimeType || 'application/octet-stream');
          res.setHeader('Content-Disposition', `attachment; filename="${media.originalName}"`);
          res.setHeader('Content-Length', fileContent.length);
          
          logger.log('[MediaController] Sending local file:', {
            fileName: media.originalName,
            size: fileContent.length,
          });

          return res.send(fileContent);
        } catch (fsError) {
          logger.error('[MediaController] Error reading local file:', {
            path: fullPath,
            error: fsError,
          });
          throw new NotFoundException(`File not found at ${fullPath}`);
        }
      }

      logger.error('[MediaController] No valid storage for media:', {
        storageType: media.storageType,
        hasCloudflare: !!media.cloudflareUrl,
        hasLocal: !!media.localPath,
      });
      throw new BadRequestException('No valid storage URL for media');
    } catch (error) {
      logger.error('[MediaController] Download error:', error);
      throw error;
    }
  }

  /**
   * Helper to check if file exists
   */
  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get media for a specific product
   * GET /media/product/:productId
   */
  @Get('product/:productId')
  async getProductMedia(@Param('productId') productId: string) {
    logger.log(`[MediaController] GET /product/${productId}`);
    const media = await this.mediaService.findByEntity('product', productId);
    logger.log(`[MediaController] Found ${media.length} images for product ${productId}`);
    return {
      data: media,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('file/:id')
  async getMediaById(@Param('id') id: string, @CurrentUser() user: AuthContext) {
    const media = await this.mediaService.findById(id);
    await this.access.assertCanRead(media.entityType, media.entityId, user);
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
    @CurrentUser() user: AuthContext,
  ) {
    await this.access.assertCanRead(entityType, entityId, user);
    const media = await this.mediaService.findByEntity(entityType, entityId);
    return {
      data: media,
      timestamp: new Date().toISOString(),
    };
  }

  @Roles(UserRole.ADMIN)

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteMedia(@Param('id') id: string) {
    await this.mediaService.delete(id);
    return { message: 'Media deleted' };
  }
}
