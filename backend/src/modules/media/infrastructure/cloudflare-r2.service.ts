import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class CloudflareR2Service {
  private s3Client: S3Client | null = null;
  private endpoint: string | undefined;
  private accessKeyId: string | undefined;
  private secretAccessKey: string | undefined;
  private bucketName: string | undefined;
  private publicUrl: string | undefined;
  private logger = new Logger('CloudflareR2Service');

  constructor(private readonly configService: ConfigService) {
    // Read R2 configuration from environment
    this.endpoint = this.configService.get('R2_ENDPOINT');
    this.accessKeyId = this.configService.get('R2_ACCESS_KEY_ID');
    this.secretAccessKey = this.configService.get('R2_SECRET_ACCESS_KEY');
    this.bucketName = this.configService.get('R2_BUCKET_NAME');
    this.publicUrl = this.configService.get('R2_PUBLIC_URL');

    // Initialize S3 client if credentials are available
    if (this.endpoint && this.accessKeyId && this.secretAccessKey) {
      this.initializeS3Client();
    }
  }

  private initializeS3Client(): void {
    try {
      this.s3Client = new S3Client({
        region: 'auto',
        endpoint: this.endpoint,
        credentials: {
          accessKeyId: this.accessKeyId!,
          secretAccessKey: this.secretAccessKey!,
        },
      });
      this.logger.log('✅ Cloudflare R2 client initialized successfully');
    } catch (error) {
      this.logger.error('❌ Failed to initialize R2 client:', error);
      throw new InternalServerErrorException('Failed to initialize Cloudflare R2');
    }
  }

  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<string> {
    // Validate credentials and client
    if (!this.s3Client) {
      throw new BadRequestException('Cloudflare R2 client not initialized. Check R2_ENDPOINT and credentials.');
    }

    if (!this.bucketName) {
      throw new BadRequestException('R2_BUCKET_NAME not configured');
    }

    try {
      // Generate unique key with timestamp
      const timestamp = Date.now();
      const sanitizedFileName = fileName.replace(/\s+/g, '_').toLowerCase();
      const key = `media/${timestamp}-${sanitizedFileName}`;

      this.logger.debug(`Uploading to R2: ${key}`);

      // Upload to Cloudflare R2
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: mimeType,
        Metadata: {
          'uploaded-at': new Date().toISOString(),
          'original-name': fileName,
        },
      });

      await this.s3Client.send(command);

      // Construct public URL
      const publicFileUrl = `${this.publicUrl}/${key}`;
      this.logger.log(`✅ File uploaded successfully: ${publicFileUrl}`);

      return publicFileUrl;
    } catch (error) {
      this.logger.error(`❌ R2 upload failed: ${error}`, error);
      throw new InternalServerErrorException('Failed to upload file to Cloudflare R2');
    }
  }

  async deleteFile(fileUrl: string): Promise<void> {
    if (!this.s3Client) {
      this.logger.warn('R2 client not initialized, skipping delete');
      return;
    }

    if (!this.bucketName) {
      this.logger.warn('R2_BUCKET_NAME not configured, skipping delete');
      return;
    }

    try {
      // Extract key from URL
      const key = this.extractKeyFromUrl(fileUrl);

      if (!key) {
        this.logger.warn(`Could not extract key from URL: ${fileUrl}`);
        return;
      }

      this.logger.debug(`Deleting from R2: ${key}`);

      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      this.logger.log(`✅ File deleted successfully: ${key}`);
    } catch (error) {
      this.logger.error(`❌ R2 delete failed: ${error}`, error);
      // Don't throw, just log - deletion failures shouldn't break the app
    }
  }

  private extractKeyFromUrl(fileUrl: string): string | null {
    try {
      // URL format: https://pub-xxxxx.r2.dev/media/1234567890-filename.ext
      if (this.publicUrl && fileUrl.includes(this.publicUrl)) {
        const key = fileUrl.replace(this.publicUrl + '/', '');
        return key || null;
      }

      // Fallback: try to extract from pathname
      const url = new URL(fileUrl);
      const path = url.pathname.replace(/^\//, '');
      return path || null;
    } catch (error) {
      this.logger.error(`Failed to extract key from URL: ${fileUrl}`, error);
      return null;
    }
  }

  /**
   * Check if Cloudflare R2 is properly configured and accessible
   */
  async healthCheck(): Promise<boolean> {
    if (!this.s3Client || !this.bucketName) {
      return false;
    }

    try {
      // Try a simple operation to verify credentials work
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: '.health-check',
        Body: Buffer.from('health-check'),
        ContentType: 'text/plain',
      });

      await this.s3Client.send(command);
      this.logger.log('✅ Cloudflare R2 health check passed');
      return true;
    } catch (error) {
      this.logger.error('❌ Cloudflare R2 health check failed:', error);
      return false;
    }
  }
}
