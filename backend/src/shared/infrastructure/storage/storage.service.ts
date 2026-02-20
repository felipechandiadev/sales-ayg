import { Injectable, BadRequestException } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class StorageService {
    private s3Client: S3Client;
    private bucketName = process.env.R2_BUCKET_NAME;
    private publicDomain = process.env.R2_PUBLIC_DOMAIN;

    constructor() {
        const endpoint = process.env.R2_ENDPOINT;
        const accessKeyId = process.env.R2_ACCESS_KEY_ID;
        const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

        if (!endpoint || !accessKeyId || !secretAccessKey || !this.bucketName) {
            throw new Error(
                'Cloudflare R2 environment variables are not configured',
            );
        }

        this.s3Client = new S3Client({
            region: 'auto',
            endpoint: endpoint,
            credentials: {
                accessKeyId: accessKeyId,
                secretAccessKey: secretAccessKey,
            },
        });
    }

    async uploadFile(
        file: any,
        folder: string,
    ): Promise<{ url: string; key: string }> {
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

            const publicUrl = `${this.publicDomain}/${fileKey}`;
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

        try {
            await this.s3Client.send(
                new DeleteObjectCommand({
                    Bucket: this.bucketName,
                    Key: key,
                }),
            );
        } catch (error) {
            console.error(
                'Error deleting file from Cloudflare R2:',
                (error as Error).message,
            );
            // Don't throw, just log - file deletion failure shouldn't break the app
        }
    }
}
