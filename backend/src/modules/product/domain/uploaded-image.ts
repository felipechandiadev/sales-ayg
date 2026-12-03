/** Archivo de imagen que llega por multipart (lo que usa el servicio de medios). */
export interface UploadedImage {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
  filename?: string;
}
