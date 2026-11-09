# 📁 Módulo de Multimedia - Documentación Completa

## Tabla de Contenidos
1. [Descripción General](#descripción-general)
2. [Arquitectura y Estructura](#arquitectura-y-estructura)
3. [Capas del Módulo](#capas-del-módulo)
4. [Entidad de Base de Datos](#entidad-de-base-de-datos)
5. [Data Transfer Objects (DTOs)](#data-transfer-objects-dtos)
6. [Servicios de Aplicación](#servicios-de-aplicación)
7. [Servicios de Infraestructura](#servicios-de-infraestructura)
8. [Controlador y Endpoints](#controlador-y-endpoints)
9. [Repositorio](#repositorio)
10. [Flujos de Negocio](#flujos-de-negocio)
11. [Configuración Requerida](#configuración-requerida)
12. [Uso en Otros Módulos](#uso-en-otros-módulos)

---

## Descripción General

El módulo de **Multimedia** es responsable de gestionar la carga, almacenamiento, descarga y eliminación de archivos multimedia en el sistema. Soporta almacenamiento dual:
- **Cloudflare R2** (almacenamiento en la nube)
- **Local Storage** (fallback local)

### Responsabilidades Principales
- 📤 **Carga de archivos**: Subir archivos a Cloudflare R2 o almacenamiento local
- 📥 **Descarga de archivos**: Descargar archivos almacenados
- 🗑️ **Eliminación de archivos**: Borrado lógico (soft delete) de registros
- 🔍 **Consulta de archivos**: Buscar archivos por entidad o por ID
- 🏥 **Health Check**: Verificar estado de conectividad con servicios de almacenamiento
- 🏷️ **Metadatos**: Almacenar información adicional del archivo

### Casos de Uso
- Subir imágenes o documentos asociados a productos
- Cargar documentos fiscales o comprobantes
- Almacenar facturas o reportes generados
- Adjuntar archivos a transacciones o pedidos
- Gestionar multimedia de cualquier entidad del sistema

---

## Arquitectura y Estructura

El módulo sigue la arquitectura **DDD (Domain-Driven Design)** con separación de responsabilidades:

```
backend/src/modules/media/
├── media.module.ts                 (Configuración del módulo)
├── domain/
│   └── media.entity.ts            (Entidad de dominio)
├── application/
│   ├── media.service.ts           (Servicio principal - orquestador)
│   ├── media-read.service.ts      (Servicio de lectura)
│   ├── media-write.service.ts     (Servicio de escritura)
│   └── dto/
│       └── create-media.dto.ts    (DTO para creación)
├── infrastructure/
│   ├── media.repository.ts        (Repositorio de datos)
│   ├── cloudflare-r2.service.ts   (Cliente de Cloudflare R2)
│   └── local-storage.service.ts   (Almacenamiento local)
└── presentation/
    └── media.controller.ts        (Controlador HTTP)
```

### Principios de Arquitectura
- **Separación de capas**: Cada capa tiene responsabilidades claras
- **Inyección de dependencias**: Uso de decoradores NestJS
- **Patrón Repository**: Abstracción del acceso a datos
- **Servicios desacoplados**: Lógica de almacenamiento intercambiable
- **Soft Delete**: Eliminación lógica para auditoría

---

## Capas del Módulo

### 1. **Capa de Dominio (Domain Layer)**
Contiene las reglas de negocio y la entidad `Media`.

**Responsabilidades:**
- Definir la estructura de datos de un archivo multimedia
- Validar reglas de negocio relacionadas con archivos

### 2. **Capa de Aplicación (Application Layer)**
Implementa los casos de uso del módulo.

**Servicios:**
- `MediaService`: Orquestador principal
- `MediaReadService`: Operaciones de consulta
- `MediaWriteService`: Operaciones de creación/actualización

**Responsabilidades:**
- Coordinar entre infraestructura y dominio
- Implementar lógica de negocio (fallback a almacenamiento local)
- Gestionar metadatos de archivo

### 3. **Capa de Infraestructura (Infrastructure Layer)**
Gestiona la persistencia y acceso a servicios externos.

**Componentes:**
- `MediaRepository`: Acceso a base de datos
- `CloudflareR2Service`: Cliente S3 para Cloudflare R2
- `LocalStorageService`: Almacenamiento en disco local

**Responsabilidades:**
- Persistencia en PostgreSQL
- Comunicación con Cloudflare R2
- Gestión del sistema de archivos local

### 4. **Capa de Presentación (Presentation Layer)**
Expone los endpoints HTTP del API.

**Componentes:**
- `MediaController`: Controlador HTTP

**Endpoints:**
- `POST /media/upload`: Cargar archivo
- `GET /media/download/:id`: Descargar archivo
- `DELETE /media/:id`: Eliminar archivo
- `GET /media/health`: Health check básico
- `GET /media/health/check`: Verificar conexión con R2

---

## Entidad de Base de Datos

### Tabla: `media`

```sql
CREATE TABLE media (
  id UUID PRIMARY KEY,
  originalName VARCHAR NOT NULL,
  fileName VARCHAR NOT NULL,
  mimeType VARCHAR NOT NULL,
  size BIGINT NOT NULL,
  cloudflareUrl VARCHAR,
  localPath VARCHAR,
  storageType VARCHAR NOT NULL ('CLOUDFLARE' | 'LOCAL'),
  entityType VARCHAR NOT NULL,
  entityId VARCHAR NOT NULL,
  metadata JSON,
  createdAt TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP NOT NULL DEFAULT NOW(),
  deletedAt TIMESTAMP
);

-- Índices para optimizar consultas
CREATE INDEX idx_entity ON media(entityType, entityId);
CREATE INDEX idx_entity_type ON media(entityType);
CREATE INDEX idx_storage_type ON media(storageType);
CREATE INDEX idx_created_at ON media(createdAt);
```

### Campo: `Media` Entity

```typescript
@Entity('media')
export class Media {
  @PrimaryGeneratedColumn('uuid')
  id: string;                              // UUID único del archivo

  @Column({ type: 'varchar' })
  originalName: string;                    // Nombre original del archivo
                                          // Ej: "document.pdf", "photo.jpg"

  @Column({ type: 'varchar' })
  fileName: string;                        // Nombre procesado con timestamp
                                          // Ej: "1774500603724-document.pdf"

  @Column({ type: 'varchar' })
  mimeType: string;                        // Tipo MIME del archivo
                                          // Ej: "application/pdf", "image/jpeg"

  @Column({ type: 'bigint' })
  size: number;                            // Tamaño en bytes

  @Column({ type: 'varchar', nullable: true })
  cloudflareUrl?: string;                  // URL pública en Cloudflare R2
                                          // Ej: "https://pub-xxxxx.r2.dev/media/..."

  @Column({ type: 'varchar', nullable: true })
  localPath?: string;                      // Ruta local al archivo (fallback)
                                          // Ej: "/storage/media/2026/04/19/..."

  @Column({ type: 'varchar' })
  storageType: 'CLOUDFLARE' | 'LOCAL';    // Tipo de almacenamiento usado

  @Column({ type: 'varchar' })
  entityType: string;                      // Tipo de entidad asociada
                                          // Ej: "PRODUCT", "TRANSACTION", "INVOICE"

  @Column({ type: 'varchar' })
  entityId: string;                        // ID de la entidad asociada
                                          // Ej: UUID del producto

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, any>;          // Datos adicionales
                                          // Ej: { uploadedAt: "2026-04-19T...", custom: "..." }

  @CreateDateColumn()
  createdAt: Date;                         // Fecha de creación automática

  @UpdateDateColumn()
  updatedAt: Date;                         // Fecha de última actualización

  @DeleteDateColumn()
  deletedAt?: Date;                        // Soft delete: fecha de eliminación lógica
}
```

### Características de la Entidad

| Característica | Detalle |
|---|---|
| **PK** | `id` (UUID) |
| **Soft Delete** | Soportado mediante `@DeleteDateColumn()` |
| **Auditoría** | `createdAt`, `updatedAt`, `deletedAt` |
| **Índices** | 4 índices para optimizar búsquedas |
| **Almacenamiento Dual** | Cloudflare R2 (principal) + Local (fallback) |
| **Asociación Polimórfica** | `entityType` + `entityId` para relacionar con cualquier entidad |

---

## Data Transfer Objects (DTOs)

### CreateMediaDto

**Ubicación:** `application/dto/create-media.dto.ts`

```typescript
export class CreateMediaDto {
  @IsString()
  @IsNotEmpty()
  entityType!: string;          // REQUERIDO: Tipo de entidad
                                // Valores: "PRODUCT", "TRANSACTION", etc.

  @IsString()
  @IsNotEmpty()
  entityId!: string;            // REQUERIDO: ID de la entidad

  @IsString()
  description?: string;         // OPCIONAL: Descripción adicional del archivo
}
```

### Validaciones
- ✅ `entityType`: No vacío, debe ser string
- ✅ `entityId`: No vacío, debe ser string
- ⚠️ `description`: Opcional, string

### Ejemplo de Uso
```json
{
  "entityType": "PRODUCT",
  "entityId": "550e8400-e29b-41d4-a716-446655440000",
  "description": "Foto frontal del producto"
}
```

---

## Servicios de Aplicación

### 1. MediaService (Orquestador)

**Ubicación:** `application/media.service.ts`

**Responsabilidad:** Orquestar lecturas y escrituras delegando a servicios especializados.

```typescript
@Injectable()
export class MediaService {
  constructor(
    private readonly readService: MediaReadService,
    private readonly writeService: MediaWriteService,
  ) {}

  // Delega a writeService
  async uploadFile(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number; filename?: string },
    createMediaDto: CreateMediaDto,
  ): Promise<Media>

  // Delega a readService
  async findByEntity(entityType: string, entityId: string): Promise<Media[]>

  // Delega a readService
  async findById(id: string): Promise<Media>

  // Delega a writeService
  async delete(id: string): Promise<void>

  // Delega a readService
  getMediaUrl(media: Media): string
}
```

**Métodos Principales:**

| Método | Parámetros | Retorna | Descripción |
|---|---|---|---|
| `uploadFile()` | `file`, `createMediaDto` | `Media` | Carga un archivo y registra en BD |
| `findByEntity()` | `entityType`, `entityId` | `Media[]` | Busca archivos por entidad |
| `findById()` | `id` | `Media` | Busca archivo por ID |
| `delete()` | `id` | `void` | Elimina archivo (soft delete) |
| `getMediaUrl()` | `media` | `string` | Obtiene URL accesible del archivo |

---

### 2. MediaReadService (Lecturas)

**Ubicación:** `application/media-read.service.ts`

**Responsabilidad:** Operaciones de lectura y consulta de archivos.

```typescript
@Injectable()
export class MediaReadService {
  constructor(private readonly mediaRepository: MediaRepository) {}

  async findByEntity(entityType: string, entityId: string): Promise<Media[]>
  // Busca todos los archivos asociados a una entidad

  async findById(id: string): Promise<Media>
  // Busca un archivo por ID, lanza NotFoundException si no existe

  getMediaUrl(media: Media): string
  // Retorna la URL accesible del archivo (Cloudflare o local)
}
```

**Ejemplos de Uso:**

```typescript
// Obtener todas las fotos de un producto
const photos = await mediaReadService.findByEntity('PRODUCT', productId);

// Obtener un archivo específico
const media = await mediaReadService.findById(mediaId);

// Obtener URL para mostrar en cliente
const url = mediaReadService.getMediaUrl(media);
// Retorna: "https://pub-xxxxx.r2.dev/media/..." o "/storage/media/..."
```

---

### 3. MediaWriteService (Escrituras)

**Ubicación:** `application/media-write.service.ts`

**Responsabilidad:** Operaciones de escritura, carga y eliminación de archivos.

```typescript
@Injectable()
export class MediaWriteService {
  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly cloudflareService: CloudflareR2Service,
    private readonly localStorageService: LocalStorageService,
  ) {}

  async uploadFile(file, createMediaDto): Promise<Media>
  // 1. Intenta subir a Cloudflare R2
  // 2. Si falla, usa almacenamiento local (fallback)
  // 3. Guarda registro en BD con metadata

  async delete(id: string): Promise<void>
  // 1. Obtiene el archivo
  // 2. Elimina del almacenamiento (Cloudflare o local)
  // 3. Ejecuta soft delete en BD
}
```

**Lógica de Carga (Flujo Importante):**

```
Archivo recibido
    ↓
┌─→ Intenta Cloudflare R2
│   ├─ ✅ Éxito → URL pública Cloudflare
│   └─ ❌ Error → Fallback a Local Storage
│
└─→ Almacenamiento Local
    ├─ Crea directorio /YYYY/MM/DD
    └─ Guarda con timestamp: UNIX-originalName.ext
    
    ↓
Registra en BD con metadata:
{
  originalName: "document.pdf",
  fileName: "1774500603724-document.pdf",
  mimeType: "application/pdf",
  size: 245632,
  cloudflareUrl o localPath: URL correspondiente,
  storageType: "CLOUDFLARE" | "LOCAL",
  entityType, entityId,
  metadata: { uploadedAt: "2026-04-19T..." }
}
```

**Lógica de Eliminación (Soft Delete):**

```
Solicitud DELETE /media/:id
    ↓
Obtiene archivo de BD
    ↓
┌─→ Si storageType = "CLOUDFLARE"
│   └─ Elimina de R2 (extrae key de URL)
│
└─→ Si storageType = "LOCAL"
    └─ Elimina archivo del disco
    
    ↓
Ejecuta softDelete() en BD
→ Establece deletedAt = NOW()
```

---

## Servicios de Infraestructura

### 1. CloudflareR2Service

**Ubicación:** `infrastructure/cloudflare-r2.service.ts`

**Responsabilidad:** Gestionar carga y eliminación de archivos en Cloudflare R2.

**Dependencias:**
- `@aws-sdk/client-s3`: Cliente S3 compatible con R2
- `ConfigService`: Lectura de variables de entorno

**Configuración Requerida:**

```bash
R2_ENDPOINT=https://xxxxxxxx.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=xxxxxxxxxxxxxxxxxxxxxx
R2_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxxxxxxxx
R2_BUCKET_NAME=sales-ayg-media
R2_PUBLIC_URL=https://pub-xxxxxxxx.r2.dev
```

**Métodos Principales:**

```typescript
async uploadFile(fileBuffer: Buffer, fileName: string, mimeType: string): Promise<string>
// Retorna: URL pública del archivo en R2
// Formato: "https://pub-xxxxx.r2.dev/media/1774500603724-document.pdf"

async deleteFile(fileUrl: string): Promise<void>
// Extrae la key de la URL y elimina del bucket

async healthCheck(): Promise<boolean>
// Verifica conectividad con Cloudflare R2
```

**Proceso de Carga a Cloudflare R2:**

```
uploadFile()
    ↓
Valida S3Client inicializado
    ↓
Genera key única:
  "media/{timestamp}-{nombre_sanitizado}"
  Ej: "media/1774500603724-document_pdf"
    ↓
Carga a R2 con PutObjectCommand
  - Bucket: sales-ayg-media
  - ContentType: application/pdf
  - Metadata: { uploaded-at, original-name }
    ↓
Construye URL pública:
  "{R2_PUBLIC_URL}/{key}"
  Ej: "https://pub-xxxxx.r2.dev/media/1774500603724-document_pdf"
    ↓
Retorna URL
```

**Manejo de Errores:**

| Error | Causa | Acción |
|---|---|---|
| S3Client no inicializado | R2_ENDPOINT o credenciales no configuradas | Lanza BadRequestException |
| R2_BUCKET_NAME no configurado | Variable faltante | Lanza BadRequestException |
| Fallo en upload | Error de conectividad o permisos | Lanza InternalServerErrorException |
| Fallo en delete | No es crítico | Solo registra en logs |

**Health Check:**

```typescript
async healthCheck(): Promise<boolean> {
  // Verifica que S3Client esté inicializado
  // Intenta listar bucket
  // Retorna true si todo OK
}
```

---

### 2. LocalStorageService

**Ubicación:** `infrastructure/local-storage.service.ts`

**Responsabilidad:** Gestionar almacenamiento local de archivos (fallback).

**Configuración Requerida:**

```bash
LOCAL_STORAGE_PATH=./storage/media  # Por defecto
```

**Métodos Principales:**

```typescript
async uploadFile(fileBuffer: Buffer, fileName: string): Promise<string>
// Retorna: Ruta relativa del archivo almacenado
// Formato: "/storage/media/2026/04/19/1774500603724-document.pdf"

async deleteFile(filePath: string): Promise<void>
// Elimina archivo del disco
```

**Proceso de Carga Local:**

```
uploadFile()
    ↓
Obtiene fecha actual
    ↓
Construye directorio:
  "{basePath}/YYYY/MM/DD"
  Ej: "./storage/media/2026/04/19"
    ↓
Crea directorio recursivamente
  mkdir -p ./storage/media/2026/04/19
    ↓
Genera nombre único:
  "{timestamp}-{originalFileName}"
  Ej: "1774500603724-document.pdf"
    ↓
Escribe archivo en:
  "./storage/media/2026/04/19/1774500603724-document.pdf"
    ↓
Retorna ruta relativa:
  "/storage/media/2026/04/19/1774500603724-document.pdf"
```

**Estructura de Directorios:**

```
storage/
└── media/
    ├── 2026/
    │   ├── 04/
    │   │   ├── 19/
    │   │   │   ├── 1774500603724-document.pdf
    │   │   │   ├── 1774500603725-image.jpg
    │   │   │   └── ...
    │   │   └── 20/
    │   │       └── ...
    │   └── 05/
    └── ...
```

**Ventajas del Almacenamiento Jerárquico:**
- 📁 Organización temporal clara
- ⚡ Mejor rendimiento del filesystem
- 🔧 Fácil limpieza de archivos antiguos
- 📊 Facilita estadísticas por período

---

### 3. MediaRepository

**Ubicación:** `infrastructure/media.repository.ts`

**Responsabilidad:** Abstracción del acceso a datos usando TypeORM.

```typescript
@Injectable()
export class MediaRepository {
  constructor(
    @InjectRepository(Media)
    private readonly repo: Repository<Media>,
  ) {}

  async findByEntity(entityType: string, entityId: string): Promise<Media[]>
  // SELECT * FROM media WHERE entityType = ? AND entityId = ?
  // ORDER BY createdAt DESC

  async findActive(): Promise<Media[]>
  // SELECT * FROM media WHERE deletedAt IS NULL
  // ORDER BY createdAt DESC

  async findBySizeGreaterThan(size: number): Promise<Media[]>
  // SELECT * FROM media WHERE size > ?
  // ORDER BY size DESC (archivos grandes primero)

  create(media: Partial<Media>): Media
  // Crea instancia en memoria (no guarda)

  async save(media: Media): Promise<Media>
  // INSERT o UPDATE en BD

  async softDelete(id: string): Promise<void>
  // UPDATE media SET deletedAt = NOW() WHERE id = ?

  async findOne(options: any): Promise<Media | null>
  // SELECT * FROM media WHERE ... (opciones TypeORM)
}
```

**Ejemplos de Uso:**

```typescript
// Buscar todos los archivos de un producto
const mediaList = await repo.findByEntity('PRODUCT', productId);

// Buscar archivo por ID
const media = await repo.findOne({ where: { id: mediaId } });

// Archivos no eliminados
const active = await repo.findActive();

// Archivos mayores a 10MB
const largeFiles = await repo.findBySizeGreaterThan(10 * 1024 * 1024);

// Guardar nuevo archivo
const media = repo.create({ originalName: "file.pdf", ... });
await repo.save(media);

// Soft delete
await repo.softDelete(mediaId);
```

---

## Controlador y Endpoints

**Ubicación:** `presentation/media.controller.ts`

### Endpoints Disponibles

#### 1. Health Check Básico
```http
GET /media/health
```

**Respuesta:**
```json
{
  "status": "ok",
  "service": "media",
  "timestamp": "2026-04-19T15:30:45.123Z"
}
```

**Propósito:** Verificar que el servicio está activo.

---

#### 2. Cargar Archivo (Upload)
```http
POST /media/upload
Authorization: Bearer {JWT_TOKEN}
Content-Type: multipart/form-data

file: <archivo binario>
entityType: PRODUCT
entityId: 550e8400-e29b-41d4-a716-446655440000
```

**Parámetros:**

| Parámetro | Tipo | Ubicación | Requerido | Descripción |
|---|---|---|---|---|
| `file` | Binary | Body (multipart) | ✅ Sí | Archivo a cargar (cualquier tipo) |
| `entityType` | String | Body (form data) | ✅ Sí | Tipo de entidad (PRODUCT, TRANSACTION, etc.) |
| `entityId` | String | Body (form data) | ✅ Sí | ID de la entidad |

**Respuesta Exitosa (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "fileName": "1774500603724-document.pdf",
  "mimeType": "application/pdf",
  "fileSize": 245632,
  "fileUrl": "https://pub-xxxxx.r2.dev/media/1774500603724-document.pdf",
  "uploadedAt": "2026-04-19T15:30:45.123Z"
}
```

**Errores Posibles:**

| Código | Error | Causa |
|---|---|---|
| 400 | No file provided | No se envió archivo |
| 400 | entityType and entityId are required | Falta entityType o entityId |
| 400 | Error saving media | Error al guardar en BD |
| 401 | Unauthorized | No tiene JWT token válido |
| 500 | Internal Server Error | Error inesperado |

**Ejemplo con cURL:**
```bash
curl -X POST http://localhost:3000/media/upload \
  -H "Authorization: Bearer TOKEN" \
  -F "file=@document.pdf" \
  -F "entityType=PRODUCT" \
  -F "entityId=550e8400-e29b-41d4-a716-446655440000"
```

**Flujo de Procesamiento:**

```
Solicitud POST /media/upload
    ↓
FileInterceptor captura el archivo
    ↓
Validación:
  ✓ Archivo presente
  ✓ entityType no vacío
  ✓ entityId no vacío
  ✓ JWT válido
    ↓
Delega a mediaService.uploadFile()
    ↓
MediaWriteService intenta Cloudflare, si falla usa Local
    ↓
Guarda registro en BD con metadata
    ↓
Retorna respuesta con URL accesible
```

---

#### 3. Descargar Archivo (Download)
```http
GET /media/download/{id}
Authorization: Bearer {JWT_TOKEN}
```

**Parámetros:**

| Parámetro | Tipo | Ubicación | Descripción |
|---|---|---|---|
| `id` | UUID | Path | ID del archivo a descargar |

**Respuesta Exitosa (200):**
- Headers:
  ```
  Content-Type: {mimeType del archivo}
  Content-Disposition: attachment; filename="{originalName}"
  Content-Length: {tamaño en bytes}
  ```
- Body: Archivo binario

**Flujo de Descarga:**

```
GET /media/download/:id
    ↓
Busca archivo en BD
    ↓
Si no existe → 404 NotFoundException
    ↓
Según storageType:
  
  ├─ CLOUDFLARE:
  │  ├─ Fetch desde cloudflareUrl
  │  ├─ Si falla → 404 NotFoundException
  │  └─ Stream respuesta
  │
  └─ LOCAL:
     ├─ Lee archivo del disco
     ├─ Si no existe → 404 NotFoundException
     └─ Stream respuesta
         
    ↓
Establece headers HTTP:
  Content-Type: mimeType
  Content-Disposition: attachment; filename=originalName
  Content-Length: size
    ↓
Stream archivo al cliente
```

**Propósito:** Descargar archivo con nombre original.

---

#### 4. Health Check Cloudflare
```http
GET /media/health/check
```

**Respuesta:**
```json
{
  "status": "healthy",
  "cloudflareR2": "✅ Connected",
  "timestamp": "2026-04-19T15:30:45.123Z"
}
```

**O en caso de error:**
```json
{
  "status": "unhealthy",
  "cloudflareR2": "❌ Connection failed",
  "timestamp": "2026-04-19T15:30:45.123Z"
}
```

**Propósito:** Verificar conexión y configuración de Cloudflare R2.

---

#### 5. Eliminar Archivo (Delete)
```http
DELETE /media/{id}
Authorization: Bearer {JWT_TOKEN}
```

**Parámetros:**

| Parámetro | Tipo | Ubicación | Descripción |
|---|---|---|---|
| `id` | UUID | Path | ID del archivo a eliminar |

**Respuesta Exitosa (200):**
```json
{
  "message": "Media deleted successfully",
  "id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Errores Posibles:**

| Código | Error | Causa |
|---|---|---|
| 404 | Not Found | Archivo no existe |
| 401 | Unauthorized | No tiene JWT token válido |

**Propósito:** Eliminar archivo (soft delete) y liberarlo del almacenamiento.

---

## Repositorio

El `MediaRepository` actúa como capa de abstracción para acceder a datos.

### Métodos Disponibles

| Método | Parámetros | Retorna | Descripción |
|---|---|---|---|
| `findByEntity(entityType, entityId)` | string, string | `Media[]` | Todos los archivos de una entidad |
| `findActive()` | - | `Media[]` | Archivos no eliminados |
| `findBySizeGreaterThan(size)` | number | `Media[]` | Archivos mayores a cierto tamaño |
| `create(media)` | Partial<Media> | `Media` | Crea instancia (sin guardar) |
| `save(media)` | Media | `Media` | Persiste en BD |
| `softDelete(id)` | string | `void` | Marca como eliminado |
| `findOne(options)` | any | `Media \| null` | Búsqueda con opciones TypeORM |

### Casos de Uso del Repositorio

**Caso 1: Obtener fotos de un producto**
```typescript
const productPhotos = await mediaRepository.findByEntity('PRODUCT', productId);
// Retorna: [Media, Media, Media, ...]
```

**Caso 2: Validar antes de eliminar**
```typescript
const media = await mediaRepository.findOne({ where: { id: mediaId } });
if (!media) throw new NotFoundException();

// Proceder con eliminación
await mediaRepository.softDelete(mediaId);
```

**Caso 3: Encontrar archivos grandes para optimizar**
```typescript
const largeFiles = await mediaRepository.findBySizeGreaterThan(50 * 1024 * 1024); // 50MB
// Retorna: [Media, Media, ...] ordenados por tamaño DESC
```

---

## Flujos de Negocio

### Flujo 1: Cargar y Almacenar Archivo

```
┌─────────────────────────────────────┐
│   Cliente sube archivo              │
│   POST /media/upload                │
│   + JWT Token                       │
│   + entityType, entityId            │
└──────────────┬──────────────────────┘
               ↓
        ┌──────────────────┐
        │ MediaController  │
        │ uploadFile()     │
        └────────┬─────────┘
                 ↓
      ┌──────────────────────┐
      │  MediaService        │
      │  uploadFile()        │
      │  (orquestador)       │
      └────────┬─────────────┘
               ↓
      ┌──────────────────────┐
      │ MediaWriteService    │
      │ uploadFile()         │
      └────────┬─────────────┘
               ↓
        ┌──────────────────────────┐
        │ Intenta Cloudflare R2    │
        │ cloudflareService        │
        │ .uploadFile()            │
        └────────┬──────────────────┘
            /    |    \
        ✅ /     |      \ ❌
          /      |        \
         ↓       │         ↓
    URL R2  TIMEOUT   Fallback Local
    (nube)   o ERROR  localStorageService
         ↓       |      .uploadFile()
         ↓       ↓      ↓
         └───┬───┴──┬───┘
             ↓      ↓
         ┌──────────────────┐
         │ MediaRepository  │
         │ .save()          │
         │ (persiste en BD) │
         └────────┬─────────┘
                  ↓
         ┌──────────────────┐
         │ BD: Tabla media  │
         │ INSERT nuevo     │
         │ archivo record   │
         └────────┬─────────┘
                  ↓
         ┌──────────────────┐
         │ Retorna respuesta│
         │ con URL          │
         │ accesible        │
         └────────┬─────────┘
                  ↓
      ┌───────────────────────┐
      │ Cliente recibe URL    │
      │ para acceder archivo  │
      └───────────────────────┘
```

### Flujo 2: Descargar Archivo

```
┌──────────────────────────────────┐
│  Cliente descarga archivo        │
│  GET /media/download/{id}        │
│  + JWT Token                     │
└─────────────┬────────────────────┘
              ↓
     ┌────────────────────┐
     │ MediaController    │
     │ downloadMedia()    │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ MediaService       │
     │ findById(id)       │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ MediaRepository    │
     │ .findOne()         │
     └────────┬───────────┘
              ↓
         ¿Existe?
           /  \
         ✅ / \ ❌
          /    \
         ↓      → 404 NotFoundException
         
    ┌────────────────────┐
    │ Según storageType  │
    └────────┬───────────┘
         /        \
      ✅/          \❌
      /             \
     ↓               ↓
  CLOUDFLARE       LOCAL
  
  fetch()           fs.readFile()
  desde URL         del disco
       ↓                 ↓
       ↓────────┬────────↓
               ↓
     ┌────────────────────┐
     │ Stream a cliente   │
     │ Headers:           │
     │ - Content-Type     │
     │ - Content-Disp.    │
     │ - Content-Length   │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ Archivo descargado │
     │ por cliente        │
     └────────────────────┘
```

### Flujo 3: Eliminar Archivo

```
┌──────────────────────────────────┐
│  Cliente solicita eliminación    │
│  DELETE /media/{id}              │
│  + JWT Token                     │
└─────────────┬────────────────────┘
              ↓
     ┌────────────────────┐
     │ MediaController    │
     │ deleteMedia()      │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ MediaService       │
     │ delete(id)         │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ MediaWriteService  │
     │ delete(id)         │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ MediaRepository    │
     │ .findOne()         │
     └────────┬───────────┘
              ↓
          ¿Existe?
            /  \
          ✅/    \❌ → return
           /      \
          ↓        
    ┌──────────────────┐
    │ Según storageType│
    └────────┬─────────┘
         /         \
       ✅/           \❌
       /              \
      ↓                ↓
   CLOUDFLARE        LOCAL
   
   extractKey()     fs.unlink()
   desde URL        del disco
   
   S3Client         (puede fallar,
   .deleteObject()  solo log)
   
       ↓                ↓
       └────────┬───────┘
               ↓
     ┌────────────────────┐
     │ MediaRepository    │
     │ .softDelete()      │
     │ (UPDATE deletedAt) │
     └────────┬───────────┘
              ↓
     ┌────────────────────┐
     │ Confirmación       │
     │ archivos eliminado │
     └────────────────────┘
```

---

## Configuración Requerida

### Variables de Entorno

**Para Cloudflare R2:**

```bash
# .env o variables del sistema

# Cloudflare R2 (S3 Compatible)
R2_ENDPOINT=https://xxxxxxxx.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=xxxxxxxxxxxxxxxxxxxxxx
R2_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxxxxxxxx
R2_BUCKET_NAME=sales-ayg-media
R2_PUBLIC_URL=https://pub-xxxxxxxx.r2.dev

# Almacenamiento Local (fallback)
LOCAL_STORAGE_PATH=./storage/media
```

### Configuración del Módulo

**`media.module.ts`:**

```typescript
@Module({
  imports: [
    TypeOrmModule.forFeature([Media]),  // Registra entidad
    ConfigModule,                       // Para leer variables de entorno
  ],
  providers: [
    MediaService,                       // Orquestador
    MediaReadService,                   // Lecturas
    MediaWriteService,                  // Escrituras
    MediaRepository,                    // Acceso a datos
    CloudflareR2Service,                // Cliente Cloudflare
    LocalStorageService,                // Almacenamiento local
  ],
  controllers: [MediaController],       // Endpoints HTTP
  exports: [
    MediaService,                       // Para otros módulos
    MediaReadService,
    MediaWriteService,
    MediaRepository,
  ],
})
export class MediaModule {}
```

### Registrar en App Module

**`src/app.module.ts`:**

```typescript
import { MediaModule } from './modules/media/media.module';

@Module({
  imports: [
    // ... otros módulos
    MediaModule,  // Agregar módulo
  ],
})
export class AppModule {}
```

---

## Uso en Otros Módulos

### Ejemplo 1: Usar MediaService en Products

**`modules/product/application/product.service.ts`:**

```typescript
import { MediaService } from '@modules/media/application/media.service';

@Injectable()
export class ProductService {
  constructor(
    private readonly mediaService: MediaService,
  ) {}

  async getProductWithPhotos(productId: string) {
    const product = await this.productRepository.findById(productId);
    
    // Obtener fotos del producto
    const photos = await this.mediaService.findByEntity('PRODUCT', productId);
    
    return {
      ...product,
      photos: photos.map(p => ({
        id: p.id,
        url: this.mediaService.getMediaUrl(p),
        uploadedAt: p.createdAt,
      })),
    };
  }

  async deleteProduct(productId: string) {
    // Eliminar todas las fotos del producto
    const photos = await this.mediaService.findByEntity('PRODUCT', productId);
    
    for (const photo of photos) {
      await this.mediaService.delete(photo.id);
    }
    
    // Eliminar producto
    await this.productRepository.delete(productId);
  }
}
```

**`modules/product/product.module.ts`:**

```typescript
import { MediaModule } from '@modules/media/media.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product]),
    MediaModule,  // ← Importar MediaModule
  ],
  providers: [ProductService, ProductRepository],
  controllers: [ProductController],
})
export class ProductModule {}
```

---

### Ejemplo 2: Usar en Transactions

**`modules/transaction/application/transaction.service.ts`:**

```typescript
import { MediaService } from '@modules/media/application/media.service';

@Injectable()
export class TransactionService {
  constructor(
    private readonly mediaService: MediaService,
  ) {}

  async attachReceiptToTransaction(
    transactionId: string,
    receiptMediaId: string,
  ) {
    const receipt = await this.mediaService.findById(receiptMediaId);
    
    if (!receipt) {
      throw new NotFoundException('Receipt not found');
    }
    
    // Actualizar transacción
    return this.transactionRepository.update(transactionId, {
      receiptMediaId,
      receiptUrl: this.mediaService.getMediaUrl(receipt),
    });
  }

  async getTransactionWithReceipt(transactionId: string) {
    const transaction = await this.transactionRepository.findById(transactionId);
    
    if (transaction.receiptMediaId) {
      const receipt = await this.mediaService.findById(transaction.receiptMediaId);
      return {
        ...transaction,
        receipt: {
          id: receipt.id,
          url: this.mediaService.getMediaUrl(receipt),
        },
      };
    }
    
    return transaction;
  }
}
```

---

### Ejemplo 3: Upload desde API Client Frontend

**Frontend (Next.js):**

```typescript
// features/products/services/products.service.ts

export const productsService = {
  async uploadPhoto(productId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('entityType', 'PRODUCT');
    formData.append('entityId', productId);

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/media/upload`,
      {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) throw new Error('Upload failed');
    return response.json();
    // Retorna: { id, fileName, mimeType, fileUrl, uploadedAt }
  },
};
```

---

## Resumen de Características

| Característica | Detalle |
|---|---|
| **Almacenamiento Dual** | Cloudflare R2 (principal) + Local (fallback) |
| **Soft Delete** | Archivos marcados como eliminados, no se borran |
| **Asociación Polimórfica** | `entityType` + `entityId` para cualquier entidad |
| **Metadatos** | JSON flexible para datos adicionales |
| **Health Checks** | Verificar estado de servicios |
| **Índices Optimizados** | Búsquedas rápidas por entidad |
| **Auditoría** | `createdAt`, `updatedAt`, `deletedAt` automáticos |
| **Seguridad** | JWT Guard en todos los endpoints |
| **Escalabilidad** | Soporta archivos grandes con streaming |
| **Fallback Automático** | Si Cloudflare falla, usa almacenamiento local |

---

## Troubleshooting

### Problema: Upload siempre va a Local Storage

**Causa:** Cloudflare R2 no está configurado correctamente.

**Solución:**
1. Verificar variables de entorno:
   ```bash
   echo $R2_ENDPOINT
   echo $R2_ACCESS_KEY_ID
   echo $R2_SECRET_ACCESS_KEY
   echo $R2_BUCKET_NAME
   ```

2. Probar health check:
   ```bash
   curl http://localhost:3000/media/health/check
   ```

3. Verificar logs: `CloudflareR2Service` debe mostrar inicialización exitosa

---

### Problema: Download retorna 404

**Causa:** Archivo no existe o URL no es accesible.

**Solución:**
1. Verificar que el archivo existe:
   ```bash
   SELECT * FROM media WHERE id = '{mediaId}';
   ```

2. Validar URL:
   - Si CLOUDFLARE: Verificar que R2_PUBLIC_URL es accesible
   - Si LOCAL: Verificar que el archivo existe en disco

3. Revisar permisos de lectura en LOCAL_STORAGE_PATH

---

### Problema: DELETE falla pero archivo se marca como eliminado

**Causa:** Eliminación del almacenamiento falla, pero soft delete en BD se ejecuta de todas formas.

**Comportamiento Esperado:** Así está diseñado. El archivo se marca como eliminado aunque no se haya borrado del almacenamiento. Los logs muestran el error si es crítico.

---

## Casos de Uso Comunes

1. **Subir foto de producto** → `POST /media/upload` con `entityType=PRODUCT`
2. **Obtener fotos de producto** → Usar `MediaReadService.findByEntity('PRODUCT', productId)`
3. **Descargar factura** → `GET /media/download/{id}`
4. **Eliminar archivo** → `DELETE /media/{id}`
5. **Verificar conectividad R2** → `GET /media/health/check`

---

## Conclusión

El módulo de Multimedia es un sistema robusto y flexible para gestionar archivos en el backend. Proporciona:

- ✅ Almacenamiento cloud escalable (Cloudflare R2)
- ✅ Fallback local automático
- ✅ Asociación con cualquier entidad del sistema
- ✅ Auditoría completa (soft delete)
- ✅ Seguridad con JWT Guard
- ✅ Fácil integración en otros módulos

Su arquitectura DDD permite mantenimiento y escalabilidad sin comprometer las responsabilidades de cada capa.
