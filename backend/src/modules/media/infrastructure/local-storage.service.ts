import { Logger, Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';

const logger = new Logger('LocalStorageService');

@Injectable()
export class LocalStorageService {
  private basePath: string;

  constructor(private readonly configService: ConfigService) {
    this.basePath = this.configService.get('LOCAL_STORAGE_PATH', './storage/media');
  }

  async uploadFile(fileBuffer: Buffer, fileName: string): Promise<string> {
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');

      const dir = path.join(this.basePath, year.toString(), month, day);
      await fs.mkdir(dir, { recursive: true });

      const uniqueFileName = `${Date.now()}-${fileName}`;
      const filePath = path.join(dir, uniqueFileName);

      await fs.writeFile(filePath, fileBuffer);

      return `/storage/media/${year}/${month}/${day}/${uniqueFileName}`;
    } catch (error) {
      throw new BadRequestException('Local storage upload failed');
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      const fullPath = path.join(this.basePath, filePath);
      await fs.unlink(fullPath);
    } catch (error) {
      logger.error('Local delete failed:', error);
    }
  }
}
