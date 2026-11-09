import { Logger, Injectable, BadRequestException } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';

const logger = new Logger('StorageService');

@Injectable()
export class StorageService {
    private s3Client: S3Client | null = null;
    private bucketName = process.env.R2_BUCKET_NAME;
    private publicUrl = process.env.R2_PUBLIC_URL;
    private isConfigured = false;

    constructor() {
        const endpoint = process.env.R2_ENDPOINT;
        const accessKeyId = process.env.R2_ACCESS_KEY_ID;
        const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

        if (!endpoint || !accessKeyId || !secretAccessKey || !this.bucketName || !this.publicUrl) {
            logger.warn(
                '⚠️  Cloudflare R2 environment variables are not configured. Storage features will be disabled.',
            );
            this.isConfigured = false;
            return;
        }

        this.s3Client = new S3Client({
            region: 'auto',
            endpoint: endpoint,
            credentials: {
                accessKeyId: accessKeyId,
                secretAccessKey: secretAccessKey,
            },
        });
        this.isConfigured = true;
        logger.log('✅ Cloudflare R2 storage configured successfully');
    }

    async uploadFile(
        file: any,
        folder: string,
    ): Promise<{ url: string; key: string }> {
        if (!this.isConfigured || !this.s3Client) {
            logger.warn('⚠️  R2 storage not configured, skipping file upload');
            // fallback: save locally to public folder if R2 not available
        try {
            const timestamp = Date.now();
            const sanitizedFileName = file.originalname
                .replace(/[^a-zA-Z0-9._-]/g, '_')
                .toLowerCase();
            const fileKey = `${folder}/${timestamp}-${sanitizedFileName}`;
            const uploadDir = path.join(process.cwd(), 'public', folder);
            fs.mkdirSync(uploadDir, { recursive: true });
            const localPath = path.join(uploadDir, `${timestamp}-${sanitizedFileName}`);
            fs.writeFileSync(localPath, file.buffer);
            const baseUrl = process.env.BACKEND_URL || 'http://localhost:3001';
            const publicUrl = `${baseUrl}/uploads/${fileKey}`;
            return { url: publicUrl, key: fileKey };
        } catch (err) {
            logger.error('Error saving file locally:', err);
            return { url: '', key: '' };
        }
        }

        if (!file) {
            throw new BadRequestException('No file uploaded');
        }

        const timestamp = Date.now();
        const sanitizedFileName = file.originalname
            .replace(/[^a-zA-Z0-9._-]/g, '_')
            .toLowerCase();
        const fileKey = `${folder}/${timestamp}-${sanitizedFileName}`;

        try {
            await this.s3Client.send(
                new PutObjectCommand({
                    Bucket: this.bucketName,
                    Key: fileKey,
                    Body: file.buffer,
                    ContentType: file.mimetype,
                }),
            );

            const publicUrl = `${this.publicUrl}/${fileKey}`;
            return { url: publicUrl, key: fileKey };
        } catch (error) {
            throw new BadRequestException(
                'Error uploading file to Cloudflare R2: ' +
                    (error as Error).message,
            );
        }
    }

    async deleteFile(key: string): Promise<void> {
        if (!key) {
            return; // Silently skip if no key
        }

        if (!this.isConfigured || !this.s3Client) {
            // local fallback - remove file from public folder
            try {
                const fullPath = path.join(process.cwd(), 'public', key);
                if (fs.existsSync(fullPath)) {
                    fs.unlinkSync(fullPath);
                }
            } catch (err) {
                logger.error('Error deleting local file:', err);
            }
            return;
        }

        try {
            await this.s3Client.send(
                new DeleteObjectCommand({
                    Bucket: this.bucketName,
                    Key: key,
                }),
            );
        } catch (error) {
            logger.error(
                'Error deleting file from Cloudflare R2:',
                (error as Error).message,
            );
            // Don't throw, just log - file deletion failure shouldn't break the app
        }
    }
}
