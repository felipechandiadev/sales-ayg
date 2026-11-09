import { BadRequestException } from '@nestjs/common';
import { ALLOWED_UPLOAD_MIME_TYPES } from '../constants/upload';

type AllowedMime = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

const startsWith = (buffer: Buffer, bytes: number[], offset = 0): boolean =>
  buffer.length >= offset + bytes.length && bytes.every((b, i) => buffer[offset + i] === b);

/**
 * Detects the real type of a file from its leading bytes (magic numbers).
 * Returns null when the content matches none of the accepted types.
 * The declared MIME type cannot be trusted; compare it with this result.
 */
export function detectMimeType(buffer: Buffer): AllowedMime | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) return 'image/gif';
  if (startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) && startsWith(buffer, [0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  if (startsWith(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf';
  return null;
}

/** True only when the file's real content matches its declared MIME type. */
export function contentMatchesDeclaredType(buffer: Buffer, declaredMime: string): boolean {
  return detectMimeType(buffer) === declaredMime;
}

/** Throws 400 when a provided file's content does not match its declared type. */
export function assertUploadedContent(file: { buffer: Buffer; mimetype: string } | undefined): void {
  if (!file) return;
  if (!contentMatchesDeclaredType(file.buffer, file.mimetype)) {
    throw new BadRequestException('El contenido del archivo no corresponde a su tipo');
  }
}
