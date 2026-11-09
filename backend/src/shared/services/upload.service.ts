import { Logger, Injectable } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

const logger = new Logger('UploadService');

@Injectable()
export class UploadService {
  private s3Client: S3Client;
  private bucketName: string;
  private publicUrl: string;

  constructor() {
    // Initialize R2 client
    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: process.env.R2_ENDPOINT || '',
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
    });

    this.bucketName = process.env.R2_BUCKET_NAME || 'real-estate-platform';
    this.publicUrl = process.env.R2_PUBLIC_URL || '';
  }

  /**
   * Upload file to Cloudflare R2
   * @param file - File buffer
   * @param originalName - Original file name
   * @param folder - Optional folder prefix (e.g., 'products', 'users')
   * @returns Public URL of uploaded file
   */
  async uploadFile(
    file: Buffer,
    originalName: string,
    folder?: string,
  ): Promise<string> {
    try {
      // Generate unique filename
      const fileExtension = originalName.split('.').pop() || 'bin';
      const fileName = `${randomUUID()}.${fileExtension}`;
      const key = folder ? `${folder}/${fileName}` : fileName;

      // Upload to R2
      const command = new PutObjectCommand({
        Bucket: this.bucketName!,
        Key: key,
        Body: file,
        ContentType: this.getContentType(fileExtension),
      });

      await this.s3Client.send(command);

      // Return public URL
      return `${this.publicUrl}/${key}`;
    } catch (error) {
      logger.error('Error uploading file to R2:', error);
      throw new Error('Failed to upload file');
    }
  }

  /**
   * Get content type based on file extension
   */
  private getContentType(extension: string): string {
    const contentTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',
      pdf: 'application/pdf',
    };

    return contentTypes[extension?.toLowerCase()] || 'application/octet-stream';
  }
}
