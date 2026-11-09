import { BadRequestException } from '@nestjs/common';

/** Largest accepted upload, in bytes. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** MIME types accepted for uploads. Declared type must also match the file's real signature. */
export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
] as const;

/** Multer file filter: rejects disallowed MIME types before the file is stored in memory. */
export const uploadFileFilter = (
  _req: unknown,
  file: { mimetype: string },
  callback: (error: Error | null, accept: boolean) => void,
): void => {
  if ((ALLOWED_UPLOAD_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(new BadRequestException(`Tipo de archivo no permitido: ${file.mimetype}`), false);
  }
};

/** Multer options shared by every upload route. */
export const uploadOptions = { limits: { fileSize: MAX_UPLOAD_BYTES }, fileFilter: uploadFileFilter };
