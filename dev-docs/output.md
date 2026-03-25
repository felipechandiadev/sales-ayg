Portada

---

  Tabla de Contenidos 

## Tabla de Contenidos

-   **I. INTRODUCCIÓN Y VISIÓN DEL NEGOCIO**
-   1.1 Resumen Ejecutivo  
    1.2 Alcance del Proyecto y Módulos  
    1.3 Perfiles de Usuario y Roles **1.4 Características Implementadas**  
    **1.5 Integración de Capas**  
    
-   **II. REQUERIMIENTOS DEL SISTEMA**
-   Documentación integrada en Capítulo I (Secciones 1.2 a 1.3)
-   **III. ARQUITECTURA Y STACK TECNOLÓGICO**
-   3.1 Diagrama de Arquitectura General  
    3.2 Backend (NestJS + PostgreSQL)  
    3.3 Mobile Seller (PWA Next.js)  
    3.4 Web Admin Panel (PWA Next.js)  
    3.5 Infraestructura y Servicios
-   **IV. MODELO DE DATOS Y ENTIDADES**
-   4.1 Diagrama Entidad-Relación (DER)  
    4.2 Identidades (User, Person)  
    4.3 Transacciones Comerciales (Sale, Invoice, Payment)  
    4.4 Productos (Product, Unit)  
    4.5 Comisiones y Reportes
-   **V. DISEÑO DE INTERFACES (UI/UX)**
-   5.1 Aplicación Móvil del Vendedor  
    5.2 Panel Administrativo Web  
    5.3 Design System y Componentes  
    5.4 Flujos de Usuario Principales
-   **VI. SEGURIDAD Y AUDITORÍA**
-   6.1 Autenticación y Autorización (JWT, RBAC)  
    6.2 Trazabilidad y Logs de Auditoría  
    6.3 Encriptación y Protección de Datos  
    6.4 Cumplimiento Normativo
-   **VII. PLAN DE DESPLIEGUE Y MANTENIMIENTO**
-   7.1 Estrategia de Testing  
    7.2 Plan de Despliegue (MVP, V1.0, V2.0)  
    7.3 Monitoreo y Mantenimiento  
    7.4 Disaster Recovery y Backups

---

  Introducción y Visión  .cover { display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; page-break-after: always; text-align: center; } .cover-content { max-width: 600px; } .cover h1 { font-size: 48px; font-weight: bold; margin: 0 0 20px 0; letter-spacing: 2px; } .cover-subtitle { font-size: 24px; font-weight: 300; margin: 0 0 40px 0; opacity: 0.95; } .cover-divider { width: 80px; height: 2px; background: white; margin: 40px auto; opacity: 0.7; } .cover-description { font-size: 16px; line-height: 1.8; margin: 40px 0; opacity: 0.9; } .cover-spacer { height: 60px; } .cover-document { font-size: 14px; margin: 20px 0 0 0; opacity: 0.85; } .cover-date { font-size: 13px; margin: 10px 0 0 0; opacity: 0.75; }

## I. INTRODUCCIÓN Y VISIÓN DEL NEGOCIO

Este documento constituye el **Documento Maestro de Diseño de Software (SDD) v2.0** para **Sales AYG**, un sistema integral de gestión de ventas y cobranzas diseñado específicamente para empresas en Chile. La plataforma integra operación offline-first en el campo con centralización administrativa en web, permitiendo a vendedores operar sin dependencia de conectividad y a administradores tener visibilidad en tiempo real del negocio.

### 1.1 Objetivos Estratégicos de la Aplicación

**Objetivo Primario:**  
Transformar la operación de venta en campo de reactiva a ágil, eliminando la dependencia de conectividad permanente y centralizando el control crediticio y cobranzas en el administrador, permitiendo que vendedores dediquen 100% de su tiempo a vender en lugar de gestionar papeleta y oficina.

#### Objetivos Específicos por Stakeholder

Actor

Objetivo

**Vendedor (Campo)**

• Crear órdenes de venta seleccionando clientes y productos sin interrupciones por falta de conexión  
• Consultar saldo y disponibilidad de crédito de clientes antes de vender  
• Registrar pagos en terreno con comprobante digital  
• Acceder a historial de ventas propias y estado de comisiones  
• Reducir tiempo administrativo en campo (sin papeles, sin viajes a oficina)

**Administrador**

• Tener visibilidad en tiempo real de ventas, recaudación y estado de clientes  
• Controlar límites de crédito y prevenir ventas a clientes en riesgo  
• Gestionar vendedores, sus clientes asignados y comisiones  
• Generar reportes de desempeño y análisis financiero  
• Mantener auditoría completa de transacciones para cumplimiento fiscal  
• Calcular y liquidar comisiones automáticamente

**Empresa**

• Aumentar volumen de ventas reduciendo fricción operacional  
• Mejorar tasa de recaudación mediante control de crédito centralizado  
• Reducir costos administrativos (menos personal de back office)  
• Obtener inteligencia de negocio: qué vende, dónde, a quién, cuándo  
• Facilitar auditoría y cumplimiento fiscal (SII, tributario)

### 1.2 Resumen Ejecutivo de Módulos

Sales AYG está compuesto por **8 módulos funcionales integrados** que cubren el ciclo completo de venta, cobranza, contabilidad y gestión multimedia. Cada módulo es autónomo pero interconectado a través de una API REST centralizada.

#### Módulo 1: Gestión de Ventas (Mobile & Web)

**Objetivo:** Permitir creación de órdenes de venta en campo sin dependencia de conectividad, con control de estados y numeración fiscal para cumplimiento contable.

-   **Creación de Nota de Venta (Estado DRAFT):** Interface intuitiva para ingresar pedidos seleccionando clientes y productos. El sistema calcula totales, IVA y términos de pago automáticamente. La venta se crea en estado DRAFT (borrador) sin número de factura.
-   **Edición en Estado DRAFT:** Mientras la venta está en DRAFT, el vendedor puede:
    -   Agregar/eliminar productos
    -   Cambiar cantidades y precios
    -   Modificar términos de pago
    -   Cambiar cliente (si está permitido por límite de crédito)
    -   Cancelar completamente la venta
-   **Vinculación de Clientes:** Cada venta debe estar asociada obligatoriamente a un cliente registrado. Sistema valida límite de crédito disponible antes de permitir agregar la venta a DRAFT.
-   **Asignación de Número de Factura (Cambio a CONFIRMED):** Cuando la venta se cursa (se asigna número de factura VTA-XXXXX), cambia de DRAFT a CONFIRMED. En este momento:
    -   La venta se bloquea para edición
    -   Se registra automáticamente en contabilidad (doble partida)
    -   Se suma a la deuda del cliente (impacta estado de cuenta)
    -   Se incluye en cálculo de comisiones del vendedor
    -   Se activa el contador de vencimiento (según términos de pago)
-   **Sincronización Offline-First:** La app móvil permite registrar ventas en DRAFT SIN conexión. Los datos se almacenan localmente en IndexedDB y se sincronizan automáticamente cuando detecta red disponible (Service Worker + Background Sync API). Cambios a CONFIRMED requieren conexión.
-   **Historial de Cambios:** La entidad de venta mantiene registro inmutable de:
    -   Quién creó/modificó la venta (usuario + timestamp)
    -   Cambios en productos, cantidades, precios
    -   Cambio de estado DRAFT → CONFIRMED (fecha, número asignado)
    -   Anulaciones o cancelaciones posteriores
-   **Impresión y Comprobantes:** En cualquier estado:
    -   DRAFT: Puede imprimirse como "Presupuesto" o "Nota de Venta (Borrador)" sin número de factura
    -   CONFIRMED: Se imprime como factura legal (VTA-XXXXX) con todos los datos fiscales
    -   Se puede reimprimir en cualquier momento (cumplimiento SII)
-   **Consulta de Historial:** Vendedores visualizan sus ventas pasadas listadas por estado (DRAFT, CONFIRMED, CANCELLED) y pueden referenciar transacciones previas con mismo cliente.

#### Módulo 2: Clientes y Gestión de Crédito

**Objetivo:** Mantener registro maestro de clientes y gestionar crédito de forma centralizada para mitigar riesgo de incobrables.

-   **Registro Maestro de Clientes:** Captura completa de datos legales (Nombre/Razón Social, RUT, Dirección, Giro, Teléfono, Email) para personas naturales y jurídicas. Incluye información de contacto principal y representante legal si aplica.
-   **Gestión de Límites de Crédito:** Administrador asigna monto máximo de crédito por cliente. El sistema calcula exposición = deuda pendiente + orden en curso. Si exposición ≥ límite, bloquea nueva venta.
-   **Estado de Cuenta Automático:** Reporte en tiempo real por cliente que muestra:
    -   Límite de crédito asignado
    -   Deuda pendiente (suma de facturas no pagadas)
    -   Disponible = Límite - Deuda
    -   Historial de últimas 10 transacciones (venta/pago)
    -   Deuda vencida (facturas con más de X días sin pagar)
-   **Bloqueo por Morosidad:** Sistema impide creación de nuevas ventas si cliente excede límite de crédito O tiene facturas vencidas. El bloqueo se levanta manualmente por administrador tras cobro o renegociación.
-   **Terminos de Pago por Cliente:** Configurable (Ej: 30 días neto, contado, 15/EOM). Define automáticamente fecha de vencimiento en cada factura.

#### Módulo 3: Pagos y Recaudación

**Objetivo:** Registrar cobros en forma rápida y flexible, manteniendo trazabilidad e integración automática con deuda del cliente.

-   **Registro de Pagos en Terreno:** Vendedor ingresa abonos o pagos totales especificando:
    -   Cliente
    -   Monto
    -   Medio (Efectivo, Transferencia, Cheque, Letra)
    -   Referencia (número de cheque, recibo de transferencia, etc)
    -   Fecha de cobro
-   **Gestión de Estados de Pago:** Cada pago puede ser PENDING (en proceso de validación), CONFIRMED (aceptado) o VOIDED (anulado). El administrador aprueba pagos antes de actualizar deuda.
-   **Carga de Comprobantes:** Capacidad de adjuntar notas o referencias a pagos para facilitar conciliación bancaria. Soporte para foto del recibo en app mobile.
-   **Aplicación de Pagos a Deuda:** Al aprobar pago, sistema aplica a la factura más antigua (FIFO) o permite aplicar manualmente a factura específica.
-   **Actualización Automática de Deuda:** Al registrar pago, saldo pendiente del cliente se actualiza inmediatamente en estado de cuenta. Disponibilidad de crédito se recalcula para siguientes ventas.
-   **Registro Offline de Pagos:** En móvil, pago se registra localmente y se sincroniza cuando hay conexión. Backend valida y confirma.
-   **Depósito de Caja (Entrega de Efectivo):** Flujo para que vendedor entregue dinero en efectivo acumulado:
    -   Vendedor solicita depósito especificando monto total recolectado en caja
    -   Puede adjuntar foto/comprobante de referencia
    -   Sistema registra solicitud con estado PENDING (en espera de validación)
    -   Administrador recibe solicitud y certifica recepción del efectivo físico
    -   Al validar, sistema genera automáticamente asientos contables (débito Banco, crédito Caja Vendedores)
    -   Estado pasa a RECEIVED → CONFIRMED, caja del vendedor se vacía
    -   Operación soporta offline-first: vendedor solicita localmente, se sincroniza cuando hay conexión

##### Características Técnicas del Motor de Cobranzas

##### Gestión de Crédito

-   ✅ Asignación de límite de crédito por cliente (creditLimit campo en Customer)
-   ✅ Monitoreo de exposición: currentBalance vs creditLimit → availableCredit
-   ✅ Consulta de resumen de cuenta: GET /customers/:id/statement
-   ⚠️ Bloqueo automático de cliente al alcanzar límite (lógica existe pero NO se aplica en createSale)
-   ✅ Desbloqueo manual por administrador: PATCH /customers/:id (web admin)

##### Registro de Recaudación

-   ✅ Métodos de pago: Enum CASH | TRANSFER | CHEQUE | LETTER en Payment
-   ✅ Endpoint POST /payments para registrar cobro
-   ✅ Endpoint POST /transactions/payment para pagos por transacción
-   ✅ Comprobante impreso/digital: Backend genera receipt → Web-admin descarga PDF + Mobile comparte con API share
-   ❌ Aplicación de pagos a deudas específicas (Sin asignación granular, paga en contra)
-   ❌ Registro offline con sincronización (Sin IndexedDB)

##### Control de Mora

-   ✅ Campo dueDate en DebtCommitment
-   ✅ Enum DebtStatus: PENDING | PAID | VOIDED
-   ❌ Cálculo automático de días en mora (Manual: debe comparar TODAY vs dueDate)
-   ❌ Alertas de documentos próximos a vencer (Sin scheduled tasks)
-   ❌ Reporte de deuda vencida categorizada (Sin endpoint de reporte de mora)
-   ❌ Bloqueo temporal automático (Sin lógica en createSale)

**CRÍTICO - BUG en MVP:** El método checkCreditAvailability() existe en customer.service pero NO se invoca en transaction.service.createSale(). Las ventas se crean sin validar límite de crédito.  
**Acción:** Vincular validación en endpoint POST /transactions/sale antes de crear deuda.

##### Módulo de Comisiones

Las comisiones están diseñadas solo sobre Recaudación. Se incentiva a vendedores por dinero efectivamente cobrado.

-   **Sobre Recaudación:** Porcentaje del monto efectivamente cobrado (incentiva cobros) — ❌ NO EXISTE

#### Módulo 4: Contabilidad

**Objetivo:** Mantener registro automático de transacciones contables con doble partida, asegurando cumplimiento fiscal e integridad financiera.

-   **Doble Partida Automática:** Cada venta confirmada genera asientos contables automáticamente (débito a activos, crédito a ingresos e IVA). Garantiza SUM(débitos) = SUM(créditos) en todo momento.
-   **Plan de Cuentas Integrado:** Sistema opera con 6 cuentas operacionales:
    -   `1.1.01` Cuentas por Cobrar (cliente con pago diferido)
    -   `1.1.02` Caja Vendedores (dinero en terreno)
    -   `1.1.03` Banco (depósitos)
    -   `1.1.04` Cheques por Cobrar (cheques a fecha)
    -   `2.1.01` IVA Débito Fiscal 19% (obligación fiscal)
    -   `4.1.01` Ventas (ingresos neto)
-   **Cálculo Automático de IVA 19%:** Sistema desglosa monto total en neto e IVA. Neto = Total / 1.19. IVA = Total - Neto. Cálculo aplicado en toda venta confirmada.
-   **Generación de Asientos por Flujo:**
    -   **Venta Confirmada (SALE):** 3 asientos (débito AR/Cash, crédito Ingresos, crédito IVA)
    -   **Pago Cliente (CUSTOMER\_PAYMENT):** Asientos reversores (débito Cash, crédito AR)
    -   **Nota de Crédito (CREDIT\_NOTE):** Reversión proporcional de asientos originales
    -   **Anulación Venta (VOID\_ADJUSTMENT):** Reversión total de todos los asientos
-   **Libro Mayor (Ledger):** Registro inmutable de cada asiento individual con referencia a transacción que lo originó. Permite trazabilidad completa de movimientos contables.
-   **Compromisos de Deuda:** Registro automático de cada cuota con fecha de vencimiento, método de pago (CASH/CHECK/TRANSFER) y estado (PENDING/PAID). Sirve para caja proyectada.
-   **Cumplimiento Fiscal:** Numeración secuencial de facturas (VTA-00001), IVA 19% calculado, datos listos para declaración ante SII.

#### Módulo 5: Catálogo de Productos

**Objetivo:** Mantener catálogo centralizado de productos accesible desde campo sin conexión.

-   **Catálogo Centralizado:** Gestión de productos con:
    -   Código único (SKU)
    -   Descripción
    -   Categoría (ej: Arroz, Legumbres, Granos)
    -   Unidad de medida (saco, palet, kg, unidad)
    -   Precio base
    -   Imagen de producto
    -   Estado (Activo/Inactivo)
-   **Caché Local (Offline):** Catálogo se descarga en móvil para consulta sin conexión. Service Worker mantiene lista de últimos productos vendidos para búsqueda rápida.
-   **Búsqueda Avanzada:** Por nombre, código, categoría o término libre. Autocomplete en campo de búsqueda.

#### Módulo 6: Administración e Inteligencia (Web Admin)

**Objetivo:** Proporcionar visibilidad ejecutiva y herramientas de gestión para administrador y supervisores.

-   **Gestión de Vendedores:**
    -   Registro de perfiles con datos personales y bancarios (para liquidación de comisiones)
    -   Asignación de clientes (qué clientes puede vender cada vendedor). Cuando un vendedor ingresa un nuevo cliente en el sistema, el cliente queda automáticamente asociado al vendedor que lo creó
    -   Supervisión de actividad: ventas del día, pagos cobrados, comisión acumulada
    -   Desactivación/reactivación de vendedor
-   **Panel de Recepción de Caja:** Centro de control para validación de depósitos de efectivo:
    -   **Solicitudes Pendientes:** Tabla de depósitos en espera con vendedor, monto, fecha de solicitud
    -   **Validación Individual:** Admin revisa cada solicitud, certifica recepción física del efectivo, registra firma digital (audit trail)
    -   **Generación de Asientos:** Al validar, sistema automáticamente genera asientos contables (débito Banco, crédito Caja Vendedores)
    -   **Histórico de Depósitos:** Listado permanente de todos los depósitos procesados con montos, fechas, usuario validador
    -   **Reconciliación de Caja:** Widget en Dashboard mostrando "Caja pendiente por recibir" por vendedor. Alerta si monto supera límite configurable
    -   **Reportes:** "Movimientos de Caja por Vendedor" para auditoría posterior
-   **Motor de Comisiones:**
    -   Generación de reportes de desempeño por vendedor (ventas totales, recaudación, comisión calculada)
    -   Cálculo manual de comisiones: % fijo sobre venta
    -   Futuro (V1.0): Comisiones escalonadas por volumen, sobre recaudación, con castigos/penalizaciones
    -   Liquidación mensual: Generación de CD (Resumen) y comprobante de pago
-   **Control de Roles y Permisos:** Definición de niveles de acceso:
    -   ADMIN: Acceso completo a sistema, gestión de usuarios, configuración
    -   SELLER: Acceso limitado a vender, registrar pagos, consultar propios datos
-   **Dashboard Ejecutivo:** Widgets de:
    -   Ventas del período (acumulado, tendencia mes anterior)
    -   Recaudación (% de cobranza vs venta)
    -   Top vendedores (ranking por venta)
    -   Clientes morosos (deuda vencida)
    -   Comisiones pendientes (por liquidar)
-   **Reportabilidad Global:**
    -   Ventas por período (diario, semanal, mensual)
    -   Cobranzas y recaudación acumulada
    -   Movimientos financieros por cliente
    -   Desempeño por vendedor
    -   Exportación a Excel/PDF para presentación a directiva

#### Módulo 7: Seguridad y Auditoría

**Objetivo:** Proteger datos, mantener trazabilidad completa y cumplir con regulaciones fiscales (SII).

-   **Autenticación Protegida:**
    -   Acceso mediante usuario y contraseña (email/RUT)
    -   Validación de tokens JWT con expiración configurable
    -   Sesiones seguras con refresh tokens
    -   Cambio de contraseña obligatorio en primer login
-   **Autorización Basada en Roles:** Cada endpoint valida rol del usuario (ADMIN/SELLER) antes de permitir acceso. Vendedor solo ve sus propios datos.
-   **Encriptación de Datos Sensibles:**
    -   Contraseñas: Bcrypt (nunca en texto plano)
    -   HTTPS: Todo tráfico entre cliente y servidor cifrado
-   **Trazabilidad de Datos (Soft Delete):** El sistema marca registros como eliminados (deleted\_at timestamp) en lugar de borrarlos físicamente. Permite:
    -   Recuperar datos accidentalmente eliminados
    -   Mantener integridad histórica de transacciones
    -   Cumplir con auditoría contable requerida por SII
-   **Auditoría de Transacciones:**
    -   Registro de quién, cuándo y qué modificó cada documento
    -   Campos created\_at, updated\_at y user tracking en todas las transacciones
    -   Log inmutable de cambios en precios, descuentos, anulaciones
-   **Cumplimiento Fiscal:**
    -   Numeración de documentos secuencial (NV-0001, VTA-0001, NC-0001)
    -   Asiento automático en contabilidad (Doble Partida) para cada transacción
    -   Cálculo automático de IVA (10% en Chile)
    -   Datos necesarios para declaración ante SII

#### Módulo 8: Gestión Multimedia

**Objetivo:** Centralizar almacenamiento y gestión de archivos multimedia (imágenes de productos, comprobantes, recibos, facturas) con soporte dual cloud y local, garantizando escalabilidad y disponibilidad offline.

-   **Entidad Media:** Registro centralizado de todos los archivos multimedia del sistema:
    -   `id` (UUID): Identificador único del media
    -   `url`: Dirección final del archivo (CloudFlare o local)
    -   `type`: ENUM (IMAGE | PDF | RECEIPT | PRODUCT\_IMAGE)
    -   `mimeType`: application/pdf, image/jpeg, image/png, etc
    -   `size`: Tamaño en bytes del archivo
    -   `fileName`: Nombre original del archivo subido
    -   `storagePath`: Ruta interna de almacenamiento (local o bucket)
    -   `storageProvider`: ENUM (CLOUDFLARE | LOCAL)
    -   `uploadedBy`: FK a User (quién subió el archivo)
    -   `uploadedAt`: Timestamp de carga
    -   `metadata`: JSON con datos adicionales (dimensiones imagen, páginas PDF, etc)
-   **Relaciones de Multimedia:** Los archivos se vinculan a entidades del negocio mediante relaciones polimórficas o tablas puente:
    -   **Imagen de Producto:** Product hasMany Media (tipo PRODUCT\_IMAGE)
    -   **Comprobante de Pago:** Payment hasMany Media (tipo RECEIPT)
    -   **Factura/Recibo de Venta:** Sale hasMany Media (tipo PDF)
    -   **Documentos de Cliente:** Customer hasMany Media (RUT, certificado, etc)
-   **Almacenamiento Dual - CloudFlare R2:**
    -   Bucket en CloudFlare R2 con versionado y replicación automática
    -   URLs públicas generadas por CloudFlare CDN (baja latencia global)
    -   Soporte para transformación de imágenes en tránsito (resize, crop, format)
    -   Lifecycle policy: Archivos antiguos archivados a storage más económico
    -   Endpoint: POST /media/upload → detecta tipo y sube a CloudFlare
-   **Almacenamiento Local (Fallback):**
    -   Directorio local configurable: /storage/media/{year}/{month}/{day}/{uuid}
    -   Usado cuando: CloudFlare no disponible, desarrollo local, modo offline
    -   Servidor HTTP estático sirve archivos lokales: GET /media/serve/{mediaId}
    -   Sistema intenta Cloud primero, fallback a Local automático
-   **Upload de Comprobantes (Mobile & Web):**
    -   Cámara móvil: Foto de recibo/comprobante bancario en terreno
    -   Web admin: Arrastrar & soltar PDF de factura/comprobante
    -   Compresión automática de imágenes (max 2MB después de resize a 1920px)
    -   OCR opcional en backend: Extrae texto de recibos para búsqueda
    -   Vinculación automática: Foto se adjunta a Payment creado hace menos de 5 minutos
-   **Imagen de Productos:**
    -   Upload por admin en web: Foto del producto para catálogo
    -   Generación automática de thumbnails: 50x50, 200x200, 400x400
    -   Cache en móvil: Imágenes se descargan con catálogo para offline
    -   Versioning: Al actualizar producto, imagen anterior se archiva (no elimina)
    -   Endpoint GET /products/{id}/image retorna versión optimizada según dispositivo
-   **Sincronización Offline-First:**
    -   Service Worker cachea últimas imágenes descargadas (tamaño máximo 500MB)
    -   Upload en móvil: Archivo se guarda localmente, se envía en background cuando hay conexión
    -   IndexedDB almacena metadata de Media localmente con flag "pendingUpload"
    -   Sincronización inteligente: Retintos exponenciales en caso de fallo
-   **Endpoints de Multimedia:**
    -   POST /media/upload: Upload de archivo, retorna Media entity con URL
    -   GET /media/:id: Metadata del archivo (no descarga)
    -   GET /media/serve/:id: Descarga o visualiza archivo (con expiry configurable)
    -   DELETE /media/:id: Marca como eliminado (soft delete), archiva en bucket
    -   GET /products/:id/media: Listado de imágenes de producto
    -   GET /payments/:id/media: Listado de comprobantes adjuntos a pago
-   **Seguridad y Cumplimiento:**
    -   Validación de tipo de archivo: Whitelist de extensiones permitidas (.pdf, .jpg, .png)
    -   Escaneo de malware en upload: Integración con ClamAV (opcional)
    -   Control de acceso: Solo propietario del media puede descargarlo (RBAC)
    -   URLs perdurables: Links generados no expiran, pero se pueden revocar manualmente
    -   Auditoría: Log de quién descargó cada archivo y cuándo

#### Módulo 9: Sistema de Notificaciones

**Objetivo:** Proporcionar un sistema de notificaciones centralizado, en tiempo real y multiplataforma (Web + Mobile) que informe a usuarios sobre eventos críticos del negocio.

-   **Entidad Notification:** Registro centralizado de notificaciones del sistema
    -   `id` (UUID): Identificador único
    -   `userId` (FK): Receptor de la notificación
    -   `type`: Enum (TRANSACTION\_CONFIRMED, PAYMENT\_APPROVED, CUSTOMER\_BLOCKED, COMMISSION\_CALCULATED, DEBT\_ABOUT\_TO\_EXPIRE, SYNC\_COMPLETED, etc)
    -   `title`: Título corto de la notificación
    -   `message`: Cuerpo/descripción
    -   `action`: Ruta o deeplink (Ej: /transactions/123)
    -   `priority`: HIGH | NORMAL | LOW (controla cómo se muestra)
    -   `isRead`: Boolean (marca si usuario vio la notificación)
    -   `channels`: JSON configurable {web: true, mobile: true, email: true}
-   **Canales de Entrega:**
    -   **WebSocket (Tiempo Real Web):** Socket.io para notificaciones instantáneas en web admin
    -   **Push Mobile:** Firebase Cloud Messaging (FCM) para notificaciones en background en mobile
    -   **Email:** SendGrid/AWS SES para notificaciones críticas y resúmenes
    -   **In-App Inbox:** Bandeja de notificaciones en DB, consultable por usuario
-   **Tipos de Notificaciones Automáticas:**
    -   TRANSACTION\_CONFIRMED: Venta confirmada (admin + vendedor)
    -   PAYMENT\_APPROVED: Pago aprobado (vendedor)
    -   CUSTOMER\_BLOCKED: Cliente bloqueado por crédito (admin)
    -   COMMISSION\_CALCULATED: Comisión calculada (vendedor)
    -   DEBT\_ABOUT\_TO\_EXPIRE: Factura próxima a vencer (admin)
    -   SYNC\_COMPLETED: Sincronización offline completada (mobile)
-   **Endpoints de Notificaciones:**
    -   GET /notifications: Listar notificaciones del usuario
    -   GET /notifications/:id: Obtener detalle de notificación
    -   PATCH /notifications/:id/read: Marcar como leída
    -   DELETE /notifications/:id: Eliminar notificación
    -   GET /notifications/stats: Estadísticas (total, unreadCount)
-   **Preferencias de Notificaciones:**
    -   Usuario puede configurar qué notificaciones recibe por canal
    -   Silenciar notificaciones por período (mute until)
    -   Filtro por tipo en bandeja de notificaciones

#### Módulo 10: Sincronización en Tiempo Real (WebSockets)

**Objetivo:** Proporcionar comunicación bidireccional en tiempo real entre backend y clientes (web + mobile) para sincronización de datos y notificaciones instantáneas.

-   **Gateway WebSocket (Socket.io):**
    -   Namespace /notifications: Notificaciones y eventos en tiempo real
    -   Namespace /sync: Sincronización de datos offline-first
    -   Autenticación JWT en conexión para validar usuario
    -   Fallback a long-polling si WebSocket no disponible
    -   Reconexión automática con exponential backoff
-   **Eventos WebSocket Principales:**
    -   **Server → Clients:** notification:received, system:status, sync:batch-ready
    -   **Clients → Server:** notification:mark-as-read, sync:request, ping
    -   Broadcasts selectivos: Por usuario, por rol (admin/seller), globales
-   **Sincronización Offline-First vía WebSocket:**
    -   Mobile detecta conexión disponible
    -   Envía lote de cambios locales (transacciones DRAFT, pagos pendientes)
    -   Backend procesa y confirma
    -   Backend emite sync:batch-ready con cambios del servidor
    -   Mobile actualiza estado local automáticamente
-   **Implementación Web (Next.js):**
    -   Hook useNotifications para consumir notificaciones en tiempo real
    -   Componente NotificationCenter con toast/alerts
    -   Conexión Socket.io establecida en layout root
-   **Implementación Mobile (React Native):**
    -   NotificationSocket client con manejo de lifecycle (suspend/resume)
    -   Firebase Cloud Messaging para notificaciones cuando app está en background
    -   Almacenamiento local de eventos pendientes en IndexedDB
-   **Seguridad WebSocket:**
    -   Validación JWT en handshake
    -   Rate limiting por usuario
    -   Validación de permisos (usuario solo puede acceder a sus datos)
    -   Encriptación TLS/SSL en producción

### 1.3 Arquitectura de Implementación: Backend (NestJS + PostgreSQL)

#### 1.3.1 Visión Arquitectónica: Domain-Driven Design (DDD)

Sales AYG implementa una arquitectura **Domain-Driven Design (DDD)** con 14 módulos especializados que soportan todo el flujo operacional. Cada módulo representa un **bounded context** (contexto delimitado) independiente, con responsabilidades claramente definidas y sin acoplamiento directo entre ellos.

**Principios DDD Implementados:**  
✅ **Ubiquitous Language:** Términos de negocio consistentes (Sale, Payment, DebtCommitment, Ledger)  
✅ **Bounded Contexts:** Cada módulo es independiente (Auth, Customer, Transaction, Accounting, Media)  
✅ **Entities & Value Objects:** Entidades con identidad única (Customer, Sale) + Value Objects sin identidad (BankAccount, DebtCommitment)  
✅ **Aggregate Roots:** Sale es raíz agregada que controla SaleItems, Ledger Entries, DebtCommitments

#### 1.3.2 Estructura de Carpetas y Capas

Cada módulo en `/backend/src/modules/` sigue la estructura de 4 capas DDD:

backend/src/modules/{módulo}/
├── domain/                    (Lógica de negocio PURA)
│   ├── {entidad}.entity.ts    (Entidad + métodos del dominio)
│   └── {vo}.value-object.ts   (Objetos de valor inmutables)
│
├── application/               (Orquestación de casos de uso)
│   ├── {módulo}.service.ts    (Servicios con lógica de aplicación)
│   └── {caso-uso}.usecase.ts  (Casos de uso específicos, OPCIONAL)
│
├── dto/                       (Data Transfer Objects con validación)
│   ├── create-{entidad}.dto.ts
│   ├── update-{entidad}.dto.ts
│   └── {entidad}.dto.ts       (Respuesta API)
│
├── presentation/              (Controladores HTTP)
│   ├── {módulo}.controller.ts (Endpoints REST)
│   ├── {módulo2}.controller.ts(Múltiples controllers si es necesario)
│   └── filters/               (Filtros específicos de módulo)
│
└── {módulo}.module.ts         (Orquestador NestJS)

#### 1.3.3 Las 4 Capas DDD Explicadas

##### 📦 CAPA 1: DOMAIN (Lógica de Negocio Pura)

**Responsabilidad:** Contiene entidades y reglas de negocio sin dependencias externas.  
**Ubicación:** `modules/{módulo}/domain/`

-   **Sin dependencias:** NO inyecta bases de datos, servicios HTTP, frameworks
-   **Métodos de negocio:** Representa acciones reales del dominio (Sale.confirm(), Customer.updateCreditLimit())
-   **Validaciones invariantes:** Reglas que SIEMPRE deben cumplirse (deuda ≤ límite crédito)
-   **Ejemplo Sale entity:**
    
    class Sale {
      id: UUID;
      customerId: UUID;
      items: SaleItem\[\]; // Array de ítems
      
      confirm(): void {
        if (this.status !== DRAFT) throw Error('Already confirmed');
        this.status = CONFIRMED;
        this.confirmedAt = new Date();
      }
      
      calculateTotal(): number {
        return this.items.reduce((sum, item) => sum + item.amount, 0);
      }
    }
    

##### 💼 CAPA 2: APPLICATION (Orquestación y Casos de Uso)

**Responsabilidad:** Orquesta el dominio para implementar casos de uso completos. Maneja persistencia, transacciones, auditoría.  
**Ubicación:** `modules/{módulo}/application/`

-   **Inyecta dependencias:** Accede a repositorios, servicios auditría, otros módulos
-   **Implementa transacciones:** @Transaction() para garantizar ACID en operaciones multi-paso
-   **Genera eventos:** Publica eventos de dominio (SaleConfirmedEvent → Accounting crea asientos)
-   **Audita cambios:** Registra quién hizo qué y cuándo
-   **Ejemplo TransactionService.createSale():**
    
    @Injectable()
    class TransactionService {
      async createSale(dto: CreateSaleDto, userId: string): Promise<Sale> {
        // 1. Validar negocio (límite crédito)
        const customer = await this.customerRepo.findOne(dto.customerId);
        if (customer.availableCredit < dto.total) throw CreditExceeded();
        
        // 2. Crear entidad del dominio
        const sale = new Sale();
        sale.customerId = dto.customerId;
        sale.items = dto.items.map(i => new SaleItem(i));
        
        // 3. Persistir
        const saved = await this.saleRepo.save(sale);
        
        // 4. Auditar
        await this.auditService.log({
          action: 'CREATE\_SALE',
          entityId: saved.id,
          userId,
          metadata: { total: saved.calculateTotal() }
        });
        
        // 5. Publicar evento para Accounting
        this.eventBus.publish(new SaleCreatedEvent(saved.id));
        
        return saved;
      }
    }
    

##### 📝 CAPA 3: DTO (Data Transfer Objects)

**Responsabilidad:** Valida datos que entran/salen de la API. NO son entidades.  
**Ubicación:** `modules/{módulo}/dto/`

-   **class-validator decorators:** @IsString(), @IsNumber(), @IsEmail(), @ValidateNested()
-   **Transformación de tipos:** String → Number, nested objects, arrays tipados
-   **Ejemplo CreateSaleDto:**
    
    class CreateSaleDto {
      @IsUUID()
      customerId: string;
      
      @ValidateNested({ each: true })
      @Type(() => CreateSaleItemDto)
      items: CreateSaleItemDto\[\];
      
      @IsEnum(\['TRANSFER', 'CASH', 'CHECK', 'LETTER'\])
      paymentMethod: string;
      
      @IsOptional()
      @IsString()
      notes?: string;
    }
    

##### 🌐 CAPA 4: PRESENTATION (Controladores HTTP)

**Responsabilidad:** Mapea HTTP requests/responses. Aplica Guards (autenticación, autorización).  
**Ubicación:** `modules/{módulo}/presentation/`

-   **@Controller() decorators:** Define rutas base y Guards
-   **NO contiene lógica:** Solo mapea DTOs → Services → respuestas
-   **Guardrails:** @UseGuards(JwtAuthGuard, RolesGuard) para validar usuario y roles
-   **Ejemplo TransactionController.createSale():**
    
    @Controller('transactions')
    @UseGuards(JwtAuthGuard, RolesGuard)
    export class TransactionController {
      constructor(private transactionService: TransactionService) {}
      
      @Post('sale')
      @Roles('SELLER', 'ADMIN')
      async createSale(
        @Body() dto: CreateSaleDto,
        @GetUser() user: AuthUser,
      ): Promise<SaleDto> {
        const sale = await this.transactionService.createSale(dto, user.id);
        return SaleMapper.toDto(sale); // Mapear entidad → DTO
      }
    }
    

#### 1.3.4 Los 14 Módulos: Estructura Detallada (Entidades Reales)

**Arquitectura de Composición de Entidades:**

-   **Person**: Entidad base que representa una persona natural o jurídica (RUT, correo, región, comuna, datos bancarios)
-   **User** = Person + User (credenciales) → Se asigna rol `ADMIN`. Al registrar ADMIN, se crea Person + User automáticamente
-   **Seller** = Person + User (con rol `SELLER`) + Seller (comisión, historial). Al registrar vendedor, se crea Person + User + Seller en cascada
-   **Customer** = Person + Customer (crédito, deuda, vendedor asignado). Sin User/credenciales. Al registrar cliente, se crea Person + Customer

_Nota: Cada User y Seller tiene asociada UNA Person. Un Customer tiene asociada UNA Person pero NO es usuario del sistema. Person es la entidad de datos comunes (identidad, contacto, ubicación)._

A continuación, cada módulo con estructura interna, casos de uso y responsabilidades:

Flujos de Creación (Composición en Cascada):

Cuando se registra...

Se crean automáticamente

Endpoint

**ADMIN (User)**

1\. `Person` (identidad)  
2\. `User` (credenciales, rol=ADMIN)

`POST /users`

**SELLER (Seller)**

1\. `Person` (identidad)  
2\. `User` (credenciales, rol=SELLER)  
3\. `Seller` (comisión, historial)

`POST /sellers`

**CUSTOMER (Customer)**

1\. `Person` (identidad)  
2\. `Customer` (crédito, deuda)  
_(sin User/login)_

`POST /customers`

Módulo

Entidades Principales

Casos de Uso (Application Layer)

Endpoints Principales

Estado

**Auth**

N/A

-   Validar credenciales username/pass
-   Generar JWT con expiración configurable
-   Refresh token seguro
-   Validar 2FA (si aplica)
-   Sesiones seguras (HTTPS/cert pinning)
-   Cambio contraseña obligatorio 1er login

`POST /auth/login`  
`POST /auth/refresh`  
`POST /auth/verify-2fa`

✅

**User**

User  
Person (FK)  
Rol: ADMIN

-   Registrar ADMIN (crea Person + User)
-   Cambiar contraseña c/ validación
-   Validar credenciales (encry Bcrypt)
-   Actualizar perfil (Person datos)
-   Desactivar/reactivar usuario
-   Soft delete (trazabilidad)
-   Listar con filtros rol/estado
-   Autorización rol-based (RBAC)

`POST /users`  
`GET /users/:id`  
`PATCH /users/:id`  
`DELETE /users/:id`

✅

**Person**  
(Entidad Base)

Person  
(Núcleo identidad)

-   Crear persona natural/jurídica
-   Validar RUT/RUN único (constraint DB)
-   Gestionar cuentas bancarias (JSON)
-   Registrar representante legal
-   Buscar por documento (fuzzy search)
-   Listar con filtros región/comuna
-   Actualizar datos contacto
-   Historial de cambios (audit trail)
-   Soft delete para trazabilidad fiscal

`POST /persons`  
`GET /persons/:id`  
`GET /persons/rut/:rut`  
`PATCH /persons/:id`

✅

**Customer**

Customer  
Person (FK)  
Sin User

-   Registrar cliente (crea Person + Customer)
-   Asignar límite de crédito inicial
-   Calcular deuda actual (sum facturas)
-   Generar estado de cuenta automático
-   Asignar vendedor responsable
-   Consultar crédito disponible (Límite - Deuda)
-   Bloqueo automático por morosidad
-   Desbloqueo manual admin
-   Configurar términos de pago por cliente
-   Listar clientes activos/morosos

`POST /customers`  
`GET /customers/:id`  
`GET /customers/:id/statement`  
`PATCH /customers/:id`

✅

**Product**

Product  
Unit (FK)  
Category (FK)  
Media (FK)

-   Crear producto con SKU único
-   Actualizar descripción/precio
-   Asignar categoría (con jerarquía)
-   Asignar unidad de medida
-   Gestionar código barras EAN/UPC
-   Subir imagen a CloudFlare R2
-   Activar/desactivar producto
-   Búsqueda avanzada (nombre/código/categoría)
-   Autocomplete en punto de venta
-   Caché local (offline) sincronizable

`POST /products`  
`GET /products/sku/:sku`  
`GET /products/barcode/:ean`  
`PATCH /products/:id`

✅

**Transaction**

Transaction  
DebtCommitment  
Ledger (FK)

-   Crear Nota de Venta (DRAFT)
-   Editar productos en DRAFT
-   Validar límite de crédito cliente
-   Cambiar cantidad/precio/términos
-   Confirmar venta (DRAFT→CONFIRMED)
-   Asignar número factura secuencial
-   Crear deuda automáticamente
-   Generar doble partida (contable)
-   Crear nota de crédito
-   Anular/revertir transacción
-   Generar recibo PDF con QR
-   Sincronización offline-first (IndexedDB)
-   Historial de cambios (audit)

`POST /transactions/sale`  
`GET /transactions/:id`  
`PATCH /transactions/:id`  
`POST /transactions/credit-note`

✅

**Payment**

Payment  
DebtCommitment  
Customer (FK)

-   Registrar pago cliente (4 métodos)
-   Especificar CASH/TRANSFER/CHEQUE/LETTER
-   Adjuntar referencia (comprobante)
-   Estados pago: PENDING/CONFIRMED/VOIDED
-   Validación admin antes de confirmar
-   Aplicación a factura (FIFO o manual)
-   Cálculo automático de deuda residual
-   Recalcular crédito disponible
-   Depósito de caja (flujo completo)
-   Generar asientos contables auto
-   Comprobante digital + PDF
-   Sincronización offline (IndexedDB)

`POST /payments`  
`POST /transactions/payment`  
`POST /payments/deposit`  
`PATCH /payments/:id`

⚠️ 60%

**Seller**

Seller  
User (FK)  
Person (FK)  
Rol: SELLER

-   Registrar vendedor (crea Person + User + Seller)
-   Asignar porcentaje comisión %
-   Listar clientes asignados (auto al crear)
-   Calcular comisión acumulada por período
-   Reporte desempeño vendedor (ventas/cobros)
-   Historial de comisiones (JSON tracking)
-   Cambiar contraseña (User)
-   Desactivar/reactivar vendedor
-   Caja pendiente por recibir (monitor)
-   Desempeño vs metas (KPI)

`POST /sellers`  
`GET /sellers/:id`  
`GET /sellers/:id/performance`  
`PATCH /sellers/:id`

✅

**Category**

Category  
self-join (parentId)

-   Crear categoría principal
-   Crear subcategoría (parentId)
-   Jerarquía ilimitada padre-hijo
-   Actualizar nombre/descripción
-   Buscar por nombre (fuzzy)
-   Listar árbol completo
-   Obtener productos en categoría
-   Activar/desactivar categoría
-   Caché local sincronizable

`GET /categories`  
`GET /categories/:id/products`  
`POST /categories`  
`PATCH /categories/:id`

✅

**Unit**

Unit  
self-join (baseUnitId)

-   Crear unidad base (kg, litro, unidad)
-   Crear unidad derivada c/ conversión
-   Definir factor de conversión
-   Especificar dimension (MASS/VOLUME/COUNT)
-   Permitir/prohibir decimales
-   Validar conversión en cantidad producto
-   Listar unidades activas por dimensión
-   Obtener productos usando unidad

`GET /units`  
`GET /units/by-dimension/:dim`  
`POST /units`  
`PATCH /units/:id`

✅

**Region**

Enums (sin entidad DB)  
16 regiones Chile

-   Listar 16 regiones de Chile
-   Obtener comunas por región
-   Buscar región/comuna por nombre
-   Filtro geográfico vendedores
-   Filtro geográfico clientes
-   Distribucion territorial análisis
-   Enum para localización persons

`GET /regions`  
`GET /regions/:name`  
`GET /regions/:id/communes`

✅

**Accounting**

Ledger (FK)  
DebtCommitment(FK)

-   Generar doble partida automática
-   Crear asientos inmutables (audit)
-   Plan de cuentas: 6 cuentas operacionales
-   Desglozar neto vs IVA 19% automático
-   Calcular IVA por transacción
-   Asientos por tipo: SALE/PAYMENT/CREDIT\_NOTE/VOID
-   Libro mayor (ledger) trazable
-   Reversión de asientos
-   Balance de prueba
-   Reportes fiscales para SII

`GET /accounting/ledger`  
`GET /accounting/trial-balance`  
`GET /accounting/journal`

✅

**Company**

Company

-   Obtener datos legales (RUT/razón social)
-   Gestionar cuentas bancarias

`GET /company`  
`PATCH /company`

✅

**Media**

🔄 FUTURO  
(No implementado)

-   Upload archivo (IMG/PDF)
-   Almacenamiento dual (CloudFlare R2 + Local)
-   Generar thumbnails (resize)
-   Vincular polimórfico a entidades
-   Descarga con control RBAC
-   Versioning archivos
-   OCR automático comprobantes
-   Metadata imagen (dimensiones)
-   Gestión de ciclo vida archivos

`POST /media/upload`  
`GET /media/:id`  
`DELETE /media/:id`  
`POST /media/:id/ocr`

❌

#### 1.3.5 Shared: Código Reutilizable

Ubicación: `/backend/src/shared/`

**Capas Horizontales Compartidas:**  

-   `shared/domain/`: BaseEntity (createdAt, updatedAt, id), enums comunes (TransactionType, PaymentMethod)
-   `shared/guards/`: JwtAuthGuard (valida token), RolesGuard (valida rol), OwnershipGuard (solo propietario accede)
-   `shared/decorators/`: @GetUser(), @Roles(), @Public() para marcar endpoints sin autenticación
-   `shared/filters/`: HttpExceptionFilter formatea errores uniformemente
-   `shared/interceptors/`: TransformInterceptor envuelve respuestas en { data, meta }
-   `shared/utils/`: validateRut(), formatCLP(), calculateIVA(), calculateDebtCommitment()
-   `shared/enums/`: TransactionStatus (DRAFT, CONFIRMED), PaymentMethod (CASH, TRANSFER), UserRole (ADMIN, SELLER)
-   `shared/types/`: Interfaces globales (AuthUser, PaginationParams, ApiResponse)

#### 1.3.6 Patrones Avanzados

##### 🔄 UseCase Pattern (Para Lógica Compleja)

Cuando un caso de uso es muy complejo (múltiples pasos, transacciones, eventos), se crea una clase UseCase específica en lugar de poner lógica directamente en Service:

// modules/transaction/application/usecases/confirm-sale.usecase.ts
@Injectable()
export class ConfirmSaleUseCase {
  constructor(
    private saleRepo: SaleRepository,
    private customerService: CustomerService,
    private accountingService: AccountingService,
    private eventBus: EventBus,
  ) {}
  
  async execute(saleId: UUID): Promise<Sale> {
    // Paso 1: Obtener venta
    const sale = await this.saleRepo.findById(saleId);
    
    // Paso 2: Validar negocio
    await this.customerService.validateCreditAvailable(sale.customerId, sale.total);
    
    // Paso 3: Confirmar (delegar al dominio)
    sale.confirm();
    
    // Paso 4: Persistir
    const confirmed = await this.saleRepo.save(sale);
    
    // Paso 5: Crear asientos contables
    await this.accountingService.generateSaleEntries(confirmed);
    
    // Paso 6: Publicar evento (otros módulos se enterar)
    this.eventBus.publish(new SaleConfirmedEvent(confirmed.id));
    
    return confirmed;
  }
}

##### 📢 Event-Driven Architecture (Comunicación entre Módulos)

Los módulos NO se llaman directamente entre sí. En su lugar, publican EVENTOS que otros módulos escuchan:

-   **Transaction publishes:** SaleConfirmedEvent → Accounting crea asientos
-   **Payment publishes:** PaymentConfirmedEvent → Customer actualiza deuda
-   **Accounting publishes:** LedgerEntryCreatedEvent → Analytics calcula reportes
-   **Ventaja:** Desacoplamiento, escalabilidad, posibilidad de múltiples listeners sincronizados

##### 🔒 Mappers y DTOs

Para convertir Entidades ↔ DTOs sin exponer estructura interna:

class SaleMapper {
  static toDto(entity: Sale): SaleDto {
    return {
      id: entity.id,
      customerId: entity.customerId,
      status: entity.status,
      total: entity.calculateTotal(),
      createdAt: entity.createdAt,
      // NO exponemos: internal fields, passwords, etc
    };
  }
  
  static toDomainEntity(dto: CreateSaleDto): Sale {
    const sale = new Sale();
    sale.customerId = dto.customerId;
    sale.items = dto.items.map(i => new SaleItem(i));
    return sale;
  }
}

#### 1.3.7 Ciclo de Vida de una Transacción: Sale Completa

**Usuario:** Vendedor en terreno crea y confirma una venta

1.  **1\. POST /transactions/sale-order** (Crear DRAFT)
    -   Controller recibe CreateSaleDto (customerId, items\[\], paymentMethod)
    -   Valida DTO → class-validator comprueba tipos
    -   TransactionService.saveDraft() llamado con userId
    -   Service valida: ¿cliente existe? ¿productos válidos?
    -   Crea instancia Sale (status=DRAFT)
    -   Guarda en BD con insertedId
    -   Audita: { action: 'SALE\_DRAFT\_CREATED', saleId, userId }
    -   Retorna SaleDto
2.  **2\. PATCH /transactions/sale/:id** (Editar DRAFT)
    -   Validar usuario es propietario (OwnershipGuard)
    -   Validar estado es DRAFT → si no, error 400
    -   Agregar/editar items delegado a dominio Sale.addItem()
    -   Persistir cambios
    -   Audita cambios específicos
3.  **3\. POST /transactions/sale/:id/confirm** (Cambiar a CONFIRMED)
    -   ConfirmSaleUseCase.execute() orquesta 7 pasos:
    -   ✅ Obtener Sale
    -   ✅ Validar cliente: disponible crédito ≥ total
    -   ✅ Validar productos: todos existen y activos
    -   ✅ Validar método pago: enum válido
    -   ✅ Llamar sale.confirm() → status = CONFIRMED
    -   ✅ Obtener próximo #VTA → company.getNextSequential()
    -   ✅ Asignar sale.documentNumber = 'VTA-00123'
    -   ✅ Persistir cambios
    -   ✅ Crear DebtCommitment + fecha vencimiento
    -   ✅ Publicar SaleConfirmedEvent
    -   ✅ Auditar
4.  **4\. EventBus dispara SaleConfirmedEvent**
    -   AccountingService escucha → crea 3 asientos contables
    -   CustomerService escucha → actualiza deuda cliente
    -   SellerService escucha → suma a ventas vendedor
    -   MediaService escucha → asocia comprobantes si existen
5.  **5\. GET /transactions/:id/pdf** (Descargar recibo)
    -   Validar usuario (propietario o admin)
    -   Generar PDF con datos sale + asientos contables
    -   Retornar como descarga

**📊 Resumen Arquitectura Backend:** 14 módulos DDD independientes, capas bien definidas (Domain, Application, DTO, Presentation), event-driven para comunicación, transacciones ACID garantizadas, auditoría completa, API RESTful documentada con OpenAPI 3.0.

### 1.4 Detalle Técnico: Flujos Contables en Operación

El Módulo 4 (Contabilidad) integra doble partida automática en **9 transacciones distribuidas en 3 fases**. Cada una genera asientos contables inmutables que garantizan integridad financiera. La selección de cuentas se determina automáticamente según el **método de pago** en la transacción.

-   **MVP (5 transacciones)** ✅ Completamente implementadas: SALE\_ORDER, SALE, CUSTOMER\_PAYMENT, CREDIT\_NOTE, VOID\_ADJUSTMENT
-   **V1.0 (4 transacciones)** ⏳ Planificadas para próxima versión: PAYMENT\_REVERSAL, WRITE\_OFF, CASH\_SETTLEMENT, ADVANCE\_PAYMENT
-   **V2.0+ (4 transacciones opcionales)** ❌ Futuro: DEBIT\_NOTE, DISCOUNT\_APPLICATION, MANUAL\_ADJUSTMENT, EXCHANGE

**📌 Nota Operativa:** En MVP actual, para registrar entregas de efectivo del vendedor, se usa el flujo CUSTOMER\_PAYMENT con método CASH. Cuando CASH\_SETTLING y otras transacciones V1.0 se implementen, tendrán sus propios endpoints dedicados. Para reversiones de pago y gestión de incobrables, use CREDIT\_NOTE o VOID\_ADJUSTMENT según corresponda.

#### Transacción 1: Venta Confirmada (SALE)

Cuando un vendedor cursa una venta (asigna número VTA-000001 y cambia DRAFT a CONFIRMED), el backend genera automáticamente 3 asientos contables. **La cuenta de débito depende del método de pago:**

1.  **Se asigna número de factura** secuencial (VTA-000001, VTA-000002, etc.)
2.  **Se crea compromiso de deuda** con fecha de vencimiento según términos de pago
3.  **Se generan 3 asientos (doble partida garantizada)** con regla de selección de cuenta:
    -   **DÉBITO SEGÚN MÉTODO DE PAGO:**
        -   Si es **TRANSFER** (pago diferido) → `1.1.01 Ctas x Cobrar`
        -   Si es **CASH** (pago inmediato en efectivo) → `1.1.02 Caja Vendedores`
        -   Si es **CHECK** (cheque a fecha) → `1.1.04 Cheques x Cobrar`
        -   Si es **LETTER** (letra de cambio) → `1.1.04 Cheques x Cobrar`
    -   **CRÉDITO:** Ventas (neto de IVA) = Monto / 1.19
    -   **CRÉDITO:** IVA Débito Fiscal 19% = Monto - (Monto / 1.19)
4.  **Se actualiza saldo del cliente:** Deuda aumenta en Total (con IVA)
5.  **Se calcula disponible de crédito:** Nuevo disponible = Límite - Nueva Deuda

**📌 Ejemplo de SALE con TRANSFER (pago diferido 30 días):**  
Total factura: $11,900  
Neto: $10,000 | IVA: $1,900  
`DÉBITO 1.1.01 (Ctas x Cobrar) = $11,900`  
`CRÉDITO 4.1.01 (Ventas) = $10,000`  
`CRÉDITO 2.1.01 (IVA Débito) = $1,900`  
✅ **Verificación:** Débitos $11,900 = Créditos $10,000 + $1,900 ✅

#### Transacción 2: Pago de Cliente (CUSTOMER\_PAYMENT)

Al registrar un pago por una deuda, el sistema crea asientos inversores que reducen la deuda. **La cuenta de débito depende del método de pago:**

-   **Si cliente paga vía TRANSFER (transferencia bancaria):**
    -   `DÉBITO 1.1.03 (Banco)` = Monto pagado
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = Monto pagado
-   **Si cliente paga vía CASH (efectivo):**
    -   `DÉBITO 1.1.02 (Caja Vendedores)` = Monto pagado
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = Monto pagado
-   **Si cliente paga vía CHECK (cheque cobrado):**
    -   `DÉBITO 1.1.03 (Banco)` = Monto del cheque
    -   `CRÉDITO 1.1.04 (Cheques x Cobrar)` = Monto del cheque
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = Monto pagado (acredita deuda)
-   **Resultado:** Deuda del cliente se reduce o se elimina, disponible de crédito se recupera
-   **Estado de compromiso:** Se marca como PAID y se cierra

**📌 Ejemplo de CUSTOMER\_PAYMENT con TRANSFER ($11,900):**  
`DÉBITO 1.1.03 (Banco) = $11,900`  
`CRÉDITO 1.1.01 (Ctas x Cobrar) = $11,900`  
✅ **Resultado:** Deuda cliente = $0, disponible crédito se recupera

#### Transacción 3: Nota de Crédito por Devolución (CREDIT\_NOTE)

Por devolución, descuento o ajuste de producto, el sistema crea asientos inversores proporcionales:

-   **Si cliente devuelve 50% de compra original Total $11,900:**
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = $5,950 (reduce deuda)
    -   `DÉBITO 4.1.01 (Ventas)` = $5,000 (reversa 50% de ingreso)
    -   `DÉBITO 2.1.01 (IVA Débito)` = $950 (reversa 50% de IVA)
-   **Resultado Operativo:**
    -   Deuda cliente se reduce en $5,950
    -   Ingresos y IVA se revierten proporcionalmente
    -   Saldo en ledger mantiene integridad de doble partida

#### Transacción 4: Anulación Total de Venta (VOID\_ADJUSTMENT)

Cuando se anula totalmente una venta (error de entrada, cliente rechaza), se crean asientos completamente inversores que revierten la venta original:

-   **Si se anula venta original de $11,900 pagadera a TRANSFER:**
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = $11,900 (deuda a $0)
    -   `DÉBITO 4.1.01 (Ventas)` = $10,000 (reversa 100% ingreso)
    -   `DÉBITO 2.1.01 (IVA Débito)` = $1,900 (reversa 100% IVA)
-   **Resultado:** Venta se anula completamente, deuda cliente baja a $0, asientos quedan inmutables en ledger

#### Transacción 6: Liquidación de Caja de Vendedor (CASH\_SETTLEMENT) ⏳ V1.0

Cuando un vendedor debe entregar efectivo recaudado a administración (liquidar su caja), se registra un CASH\_SETTLEMENT. Este flujo permite que el backend genere automáticamente asientos de transferencia entre caja vendedor y cuenta bancaria con auditoría completa.

-   **Escenario:** Vendedor "Juan Pérez" solicita liquidación de $5,000 en efectivo acumulado
-   **Admin valida recepción de efectivo y confirma CASH\_SETTLEMENT**
-   **Sistema genera automáticamente 2 asientos:**
    -   `DÉBITO 1.1.03 (Banco)` = $5,000 (ingresa dinero a banco central)
    -   `CRÉDITO 1.1.02 (Caja Vendedores)` = $5,000 (reduce efectivo en poder del vendedor)
-   **Resultado:** Dinero transferido de caja vendedor a banco con trazabilidad completa. Ledger inmutable. Vendedor confirma entrega.

**Ejemplo de asiento (véase en Matriz de Referencia):**  
Dr. 1.1.03 (Banco) | $5,000  
Cr. 1.1.02 (Caja Vendedores) | $5,000  
_Liquidación de vendedor Juan Pérez - Ref. CASH-000012_

#### Transacción 7: Reverso de Pago (PAYMENT\_REVERSAL) ⏳ V1.0

Cuando un pago se recibe en error, se rechaza un cheque, o una transferencia es reversada por el banco, se necesita PAYMENT\_REVERSAL para deshacer el asiento original del CUSTOMER\_PAYMENT. Esto es crítico para operaciones de cobranza y reconciliación bancaria.

-   **Escenario:** Cliente "Distribuidora ABC" pagó $10,000 por transferencia, pero se rechaza la transferencia (fondos insuficientes)
-   **Sistema original registró CUSTOMER\_PAYMENT:**
    -   `DÉBITO 1.1.03 (Banco)` = $10,000
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = $10,000
    -   Deuda del cliente se redujo a $0
-   **Al procesar PAYMENT\_REVERSAL, sistema genera 2 asientos inversos:**
    -   `CRÉDITO 1.1.03 (Banco)` = $10,000 (devuelve dinero a banco - refleja rechazo del banco)
    -   `DÉBITO 1.1.01 (Ctas x Cobrar)` = $10,000 (reestablece deuda del cliente)
-   **Resultado:** Deuda vuelve a $10,000, banco se corrige, cliente reingresa a cobranza. Ledger muestra completo historial: pago + reverso.

**Casos de uso para PAYMENT\_REVERSAL:**  
• Cheque rechazado en cláring  
• Transferencia reversada (fondos insuficientes)  
• Pago registrado a cliente equivocado (error de vendedor)  
• Pago duplicado (cliente pagó dos veces)  
**Nota:** Sistema mantiene auditoría: quién revirtió, cuándo, razón

#### Transacción 8: Castigo de Deuda (WRITE\_OFF) ⏳ V1.0

Cuando una deuda no se puede cobrar (cliente moroso >180 días), esta se castiga (write-off) para reconocer la pérdida contable. En Chile, esto tiene implicaciones SII: se requiere documentación de cobranza fallida para que SII autorice deductibilidad del gasto.

-   **Escenario:** Cliente "Distribuidora XYZ" tiene deuda de $25,000 desde hace 240 días, cobranza agotada
-   **Admin autoriza WRITE\_OFF después de revisar historial de cobranza**
-   **Sistema genera 2 asientos:**
    -   `DÉBITO 4.2.01 (Gasto por Incobrables)` = $25,000 (reconoce pérdida)
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = $25,000 (remueve deuda incobrable del balance)
-   **Resultado:** Deuda desaparece de CxC, pérdida se registra en income statement. Si el cliente paga después, se registra como ingreso extraordinario.

**Implicaciones SII (Chile):**  
• Requiere documentación de intentos de cobranza fallida  
• Se devenga como gasto en el año de castigo  
• Si cliente paga después: se registra como ingreso no operacional  
• Cumplimiento: Sistema mantiene logs de cobranza intentada

#### Transacción 9: Depósito/Anticipo de Cliente (ADVANCE\_PAYMENT) ⏳ V1.0

Cuando un cliente entrega dinero como depósito de garantía o anticipo (sin venta realizada aún), esto se registra como PASIVO (deuda DE LA EMPRESA hacia el cliente), no como CxC. Cuando la venta se realiza, el depósito reduce la deuda del cliente.

-   **Escenario:** Cliente "Supermercado Premium" ordena $50,000 en productos, requiere día 20. Entrega $15,000 como anticipo hoy (día 1).
-   **Sistema registra ADVANCE\_PAYMENT de $15,000:**
    -   `DÉBITO 1.1.03 (Banco)` = $15,000 (ingresa dinero)
    -   `CRÉDITO 2.2.01 (Depósitos de Clientes - Pasivo)` = $15,000 (empresa debe devolver o aplicar a compra)
-   **Día 20: Cliente recibe venta de $50,000 totales (con 19% IVA)**
    -   Neto = $50,000 / 1.19 = $42,016
    -   IVA = $50,000 - $42,016 = $7,984
    -   Sistema APLICA depósito: cliente debe pagar solo $35,000 más ($50,000 - $15,000)
-   **Asientos al aplicar depósito:**
    -   `DÉBITO 2.2.01 (Depósitos de Clientes - Pasivo)` = $15,000 (reduce pasivo)
    -   `CRÉDITO 1.1.01 (Ctas x Cobrar)` = $15,000 (reduce deuda para compra de $50,000)
-   **Resultado:** Cliente tiene CxC de $35,000, no $50,000. Si cliente cancela, deuda se resuelve en 2 pagos: $15,000 + $35,000.

**Distinción Crítica PASIVO vs DEUDA:**  
• **PASIVO (Depósito):** Empresa debe dinero a cliente (reversible sin venta)  
• **DEUDA (CxC):** Cliente debe dinero a empresa (por venta)  
  
Si cliente se arrepiente, devuelve el depósito y no compra: se revierte con asientos inversos.  
Si compra después: se aplica a la deuda y se reduce CxC.

#### Resumen: 9 Transacciones Contables (MVP + V1.0 + V2.0 Opcional)

Tipo

Transacción

Propósito

Asientos

Fase

Estado

`SALE_ORDER`

Nota de Venta (DRAFT)

Crear borrador editable sin afectar deuda

0 asientos

MVP

✅ Activo

`SALE`

Venta Confirmada

Confirmar venta, crear deuda, generar asientos

3 asientos

MVP

✅ Activo

`CUSTOMER_PAYMENT`

Pago de Cliente

Registrar pago y reducir deuda

2 asientos

MVP

✅ Activo

`CREDIT_NOTE`

Nota de Crédito

Ajustar venta (devolución, descuento)

3 asientos (inversos)

MVP

✅ Activo

`VOID_ADJUSTMENT`

Anulación de Venta

Revertir toda la venta y sus asientos

3 asientos (inversos)

MVP

✅ Activo

`PAYMENT_REVERSAL`

Reverso de Pago

Deshacer pago (error, cheque rechazado, transferencia reversada)

2 asientos (inversos)

V1.0

⏳ Desarrollo

`WRITE_OFF`

Castigo de Deuda

Reconocer incobrables (deuda >180 días sin cobro) para SII

2 asientos

V1.0

⏳ Desarrollo

`ADVANCE_PAYMENT`

Depósito/Anticipo

Registrar dinero de cliente antes de venta (pasivo hasta consumo)

2+ asientos

V1.0

⏳ Desarrollo

`CASH_SETTLEMENT`

Liquidación de Caja Vendedor

Transferir efectivo recaudado de vendedor a banco

2 asientos

V1.0

⏳ Desarrollo

#### Matriz de Referencia: Asientos Contables por Método de Pago (Transacciones 1-9)

Transacción

Método Pago

Asientos

Asiento de DÉBITO

Asiento de CRÉDITO

`SALE`  
✅ MVP

**TRANSFER**

3 asientos

`Dr. 1.1.01` Ctas x Cobrar = Total+IVA

`Cr. 4.1.01` Ventas = Neto  
`Cr. 2.1.01` IVA = 19%

**CASH**

3 asientos

`Dr. 1.1.02` Caja Vendedores = Total+IVA

`Cr. 4.1.01` Ventas = Neto  
`Cr. 2.1.01` IVA = 19%

`CUSTOMER_PAYMENT`  
✅ MVP

**TRANSFER**

2 asientos

`Dr. 1.1.03` Banco = Monto

`Cr. 1.1.01` Ctas x Cobrar = Monto

**CASH**

2 asientos

`Dr. 1.1.02` Caja Vendedores = Monto

`Cr. 1.1.01` Ctas x Cobrar = Monto

**CHECK**

2 asientos

`Dr. 1.1.03` Banco = Monto

`Cr. 1.1.04` Cheques x Cobrar = Monto

`CREDIT_NOTE`  
✅ MVP

Por devolución (inverso)

`Dr. 4.1.01` Ventas = Neto  
`Dr. 2.1.01` IVA = 19%

`Cr. 1.1.01` Ctas x Cobrar = Total

Se generan 3 asientos inversos

Reduce deuda cliente, devuelve ventas e IVA

`VOID_ADJUSTMENT`  
✅ MVP

Anulación (inverso absoluto)

`Cr. 1.1.01/02/04` (todas cuentas inverso)

`Dr. 4.1.01` Ventas  
`Dr. 2.1.01` IVA

Se generan 3 asientos inversos

Anula 100% venta y la deuda del cliente

`PAYMENT_REVERSAL`  
⏳ V1.0

**Cualquiera**

2 asientos (inverso)

`Dr. 1.1.01` Ctas x Cobrar = Monto

`Cr. 1.1.03/02/04` Banco/Caja/Cheques = Monto

`WRITE_OFF`  
⏳ V1.0

**N/A**

2 asientos

`Dr. 4.2.01` Gasto Incobrables = Deuda

`Cr. 1.1.01` Ctas x Cobrar = Deuda

`ADVANCE_PAYMENT`  
⏳ V1.0

**Depósito**

2 asientos

`Dr. 1.1.02/03` Caja/Banco = Anticipo

`Cr. 2.2.01` Depósitos (Pasivo) = Anticipo

**Aplicación**

2 asientos más

`Dr. 2.2.01` Depósitos = Aplica

`Cr. 1.1.01` Ctas x Cobrar = Aplica

`CASH_SETTLEMENT`  
⏳ V1.0

**CASH**

2 asientos

`Dr. 1.1.03` Banco = Liquidación

`Cr. 1.1.02` Caja Vendedores = Liquidación

#### Registros en Base de Datos: Tablas Contables

La contabilidad se almacena en **3 tablas principales**:

-   **transactions:** Todas las operaciones (SALE\_ORDER, SALE, CUSTOMER\_PAYMENT, CREDIT\_NOTE, VOID\_ADJUSTMENT, CASH\_SETTLING) con número único, estado (DRAFT/CONFIRMED), método de pago, y usuario responsable. Relacionada a cliente, vendedor, y cada asiento generado.
-   **ledger:** Libro Mayor. Cada fila es UN asiento (DÉBITO o CRÉDITO a una cuenta). Relacionada a transacción que la originó. Inmutable: no se puede editar retroactivamente. Incluye: cuenta, monto, descripción, fecha, transacción\_id.
-   **debt\_commitments:** Compromisos de deuda. Registra cada cuota con fecha de vencimiento, método de pago original (CASH/CHECK/TRANSFER/LETTER), estado (PENDING/PAID/OVERDUE), y referencia de pago. Solo se genera para transacciones de SALE, CREDIT\_NOTE y VOID\_ADJUSTMENT.

#### Plan de Cuentas Actual y Planeado: 6 Cuentas Operacionales (MVP) + 2 Planeadas (V1.0)

Código

Cuenta

Descripción

Fase

Flujo D/C

`1.1.01`

Ctas x Cobrar

Clientes con pago diferido (efectivo común, transferencia)

MVP

**D:** Venta | **C:** Pago

`1.1.02`

Caja Vendedores

Dinero en poder de vendedores en terreno (efectivo)

MVP

**D:** CASH | **C:** Settlement

`1.1.03`

Banco

Depósitos en cuentas corrientes/vista

MVP

**D:** Pago | **C:** Gasto

`1.1.04`

Cheques x Cobrar

Cheques a fecha sin cobrar, cliente debe cheque

MVP

**D:** Venta CHECK | **C:** Cobro

`2.1.01`

IVA Débito Fiscal

19% obligación fiscal a pagar SII

MVP

**C:** Venta | **D:** Devolución

`2.2.01`

Depósitos de Clientes

Anticipos/depósitos recibidos de clientes (PASIVO - empresa debe)

V1.0

**C:** Anticipo | **D:** Aplicación

`4.1.01`

Ventas

Ingresos por venta (neto de IVA)

MVP

**C:** Venta | **D:** Devolución

`4.2.01`

Gasto Incobrables

Pérdida por deuda incobrable (write-off de clientes morosos)

V1.0

**D:** Write-off | **C:** Reversa

**📌 Nota IVA:** El monto total incluye IVA 19%. Sistema desglosa automáticamente:  
`Neto = Total / 1.19` | `IVA = Total - Neto`

#### Hoja de Ruta: Transacciones y Cuentas por Fase de Implementación

MVP ✅ Completado

V1.0 ⏳ En Desarrollo

V2.0 y Futuro

🏢 TRANSACCIONES

• SALE\_ORDER (borrador)  
• SALE (confirmada)  
• CUSTOMER\_PAYMENT  
• CREDIT\_NOTE  
• VOID\_ADJUSTMENT

• PAYMENT\_REVERSAL (cheque rechazado)  
• WRITE\_OFF (incobrables >180d)  
• CASH\_SETTLEMENT (liquidación)  
• ADVANCE\_PAYMENT (depósitos)

• DEBIT\_NOTE (ajuste al alza)  
• DISCOUNT\_APPLICATION  
• MANUAL\_ADJUSTMENT  
• EXCHANGE (cambio/devolución)

📊 CUENTAS CONTABLES

• 1.1.01 CxC  
• 1.1.02 Caja Vendedores  
• 1.1.03 Banco  
• 1.1.04 Cheques x Cobrar  
• 2.1.01 IVA Débito  
• 4.1.01 Ventas

• 2.2.01 Depósitos de Clientes  
• 4.2.01 Gasto Incobrables  
• Expandir a 15+ cuentas

• Activos Fijos  
• Depreciación  
• Gastos Operacionales  
• Pasivos Largo Plazo  
• Total 40+ cuentas finales

📈 REPORTERÍA

• Libro Mayor (ledger)  
• Transacciones confirmadas  
• IVA 19% automático

• Balance Sheet  
• Income Statement  
• Trial Balance

• Cash Flow  
• Ratios Financieros  
• Análisis Activo/Pasivo

🔒 INTEGRIDAD

• Doble partida garantizada  
• Secuencia inmutable  
• Ledger inmodificable

• Auditoría de cambios  
• Período contable/Cierre  
• Validación SII

• Reconsiliación Banco-Ledger  
• Reconciliación automática  
• Compliance tributario

**📖 Documentación Técnica Completa:** Para detalles implementación, DTOs, ejemplos JSON, cálculos avanzados, y roadmap contable completo (MVP/V1.0/V2.0+), consulte `/CONTABILIDAD.md` en raíz del proyecto.  
  
**Resumen de Fases:**  
✅ **MVP:** 5 transacciones, 6 cuentas, doble partida garantizada  
⏳ **V1.0:** +4 transacciones críticas (reversales, incobrables, anticipos, liquidación)  
❌ **V2.0+:** Reportería avanzada, +4 transacciones opcionales, 40+ cuentas finales

### 1.5 Ventajas Competitivas y Diferenciadores

**1\. Operación Offline-First Genuina**  
A diferencia de competidores que requieren conexión permanente, Sales AYG permite crear órdenes, registrar pagos y consultar datos en zonas sin cobertura. Sincronización automática cuando hay red.

**2\. Single PWA Codebase**  
Una única codebase Next.js alimenta tanto app móvil como web admin. Mantenimiento simplificado, despliegues automáticos, actualizaciones transparentes (sin App Store).

**3\. Control de Crédito Integrado**  
Bloqueo automático de ventas a clientes en riesgo. Admin tiene visibilidad centralizada. Reduce incobrables y mejora tasa de recaudación.

**4\. Contabilidad Integrada**  
Cada venta genera asiento contable automático (doble partida). SII-ready con numeración secuencial e IVA calculado. No requiere sincronización manual con contable.

### 1.6 Visión a Largo Plazo

Sales AYG es la base de una plataforma de gestión integral para distribuidoras. Roadmap futuro incluye:

-   **Reportería Contable (V1.0):** Balance Sheet, Income Statement, Trial Balance, Flujo de Caja proyectado
-   **Portal de Cliente (V2.0):** Clientes consultan deuda, descargan facturas, pagan online
-   **Logística (V2.0):** Seguimiento de despachos, confirmación de entrega con GPS
-   **BI/Analytics (V1.5):** Dashboards predictivos, análisis de estacionalidad de ventas
-   **Integraciones (V1.0+):** API para contadores, integraciones con bancos para pagos automáticos
-   **Multi-empresa (V2.0):** Soporte para franquicias o cadenas de distribuidoras

**Filosofía de Diseño:**  
Sales AYG está diseñado para simplicidad y velocidad de operación. Cada feature responde a un paso del proceso de venta real. No hay "features porque sí". Todo converge a un objetivo: **Vender más, cobrar mejor, administrar menos.**

## III. ARQUITECTURA Y STACK TECNOLÓGICO

### 3.1 Stack Tecnológico Completo

Capa

Componente

Tecnología

Versión

**Backend API**

Framework REST

NestJS

v9+

**ORM**

DB Abstraction

TypeORM

v0.3+

**Base de Datos**

RDBMS Principal

PostgreSQL

14+

**Autenticación**

Token Auth

JWT + Bcrypt

RS256

**Web Admin**

SPA Framework

Next.js

v14+

**Mobile Seller**

Cross-platform

React Native + Expo

v50+

**Almacenamiento Cloud**

Object Storage

CloudFlare R2

S3 Compatible

**Offline Storage (Mobile)**

Local DB

IndexedDB + SQLite

Standard

### 3.2 Arquitectura de Capas (DDD)

El backend sigue **Domain-Driven Design (DDD)** con arquitectura de capas:

-   **Presentation Layer (Controllers):** Endpoints HTTP, validación de DTOs, serialización de respuestas
-   **Application Layer (Services):** Casos de uso, orquestación de lógica de negocio, transacciones
-   **Domain Layer (Entities):** Modelos de negocio puros, lógica de dominio, reglas invariantes
-   **Infrastructure Layer (Repositories):** Persistencia, acceso a datos, implementación de interfaces de dominio

**Flujo de Datos:** HTTP Request → Controller → Service (Caso de Uso) → Domain Logic → Repository → PostgreSQL

### 3.3 Entidades Backend - Modelo de Datos Completo

A continuación se describe cada entidad con sus campos, tipos de datos, constraints y relaciones:

#### 3.3.1 PERSON (Entidad Base de Identidad)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único, generado como UUID

`type`

ENUM

No

No

NATURAL | JURIDICA (distingue personas naturales vs empresas)

`firstName`

VARCHAR(100)

No (N)

No

Primer nombre (natural) o nombre comercial (jurídica)

`lastName`

VARCHAR(100)

Sí

No

Apellido/segundo nombre (solo naturales)

`businessName`

VARCHAR(150)

Sí

No

Razón social (jurídicas)

`documentType`

ENUM

No

No

RUT | RUN | PASSPORT | CI\_EXTRANJERO

`documentNumber`

VARCHAR(20)

No

Sí

RUT sin guiones (XX.XXX.XXX-X → XXXXXXXX-X), único constraintdocumento

`email`

VARCHAR(100)

Sí

No

Email contacto principal

`phone`

VARCHAR(15)

Sí

No

Teléfono (formato +56 o sin código)

`address`

VARCHAR(200)

Sí

No

Dirección postal física

`region`

ENUM

No

No

RegionEnum (16 regiones Chile)

`commune`

ENUM

No

No

CommuneEnum (comuna dependiente de región)

`bankAccounts`

JSON

Sí

No

Array de cuentas bancarias \[{bank, account, type}\]

`createdAt`

TIMESTAMP

No

No

Timestamp de creación (auto)

`updatedAt`

TIMESTAMP

No

No

Timestamp de última actualización (auto on UPDATE)

`deletedAt`

TIMESTAMP

Sí

No

Soft delete (trazabilidad, si NULL = activo)

**Relaciones:**

-   `OneToOne ← User` (Un User referencia una Person, usuario del sistema)
-   `OneToOne ← Customer` (Un Customer referencia una Person, pero sin acceso login)
-   `OneToOne ← Seller.User` (Un Seller referencia un User que a su vez referencia Person)

#### 3.3.2 USER (Credenciales y Autenticación)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`personId`

UUID (FK)

No

Sí

Referencia a Person (OneToOne)

`userName`

VARCHAR(50)

No

Sí

Nombre de usuario único (email o RUT)

`pass`

VARCHAR(255)

No

No

Contraseña hasheada con Bcrypt

`mail`

VARCHAR(100)

No

No

Email del usuario para notificaciones

`rol`

ENUM

No

No

ADMIN | SELLER (rol RBAC)

`isActive`

BOOLEAN

No

No

true = activo, false = desactivado

`createdAt`

TIMESTAMP

No

No

Timestamp de creación

`updatedAt`

TIMESTAMP

No

No

Timestamp última actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `OneToOne → Person (personId)` (referencia la identidad)
-   `OneToOne ← Seller` (un Seller tiene un User)

#### 3.3.3 CUSTOMER (Clientes con Crédito)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`personId`

UUID (FK)

No

Sí

Referencia a Person (OneToOne)

`creditLimit`

DECIMAL(15,2)

No

No

$ Límite máximo de crédito asignado

`currentBalance`

DECIMAL(15,2)

No

No

$ Deuda actual (sum de facturas pendientes)

`paymentTermsDays`

INTEGER

No

No

Días para pago (Ej: 30 = neto 30)

`assignedSellerId`

UUID (FK)

Sí

No

Vendedor responsable (ManyToOne Seller)

`isBlocked`

BOOLEAN

No

No

true = bloqueado por morosidad

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `OneToOne → Person (personId)` (referencia identidad)
-   `ManyToOne → Seller (assignedSellerId)` (1 vendedor puede tener N clientes)
-   `OneToMany ← Transaction` (un cliente puede tener múltiples transacciones/ventas)
-   `OneToMany ← Payment` (un cliente puede tener múltiples pagos)
-   `OneToMany ← DebtCommitment` (deudas del cliente)

#### 3.3.4 SELLER (Vendedores)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`userId`

UUID (FK)

No

Sí

Referencia a User (OneToOne, rol=SELLER)

`commissionPercentage`

DECIMAL(5,2)

No

No

% de comisión (Ej: 2.50)

`commissionHistory`

JSON

Sí

No

Array de comisiones by period \[{month, percentage, amount}\]

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `OneToOne → User (userId)` (credenciales con rol=SELLER, que a su vez referencia Person)
-   `OneToMany ← Customer` (vendedor tiene muchos clientes asignados)
-   `OneToMany ← Transaction` (vendedor crea muchas ventas)

#### 3.3.5 PRODUCT (Catálogo de Productos)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`name`

VARCHAR(150)

No

No

Nombre descriptivo de producto

`description`

TEXT

Sí

No

Descripción detallada

`sku`

VARCHAR(50)

No

Sí

Código único Stock Keeping Unit

`barcode`

VARCHAR(20)

Sí

Sí

EAN/UPC código de barras

`price`

DECIMAL(12,2)

No

No

$ Precio unitario de venta

`categoryId`

UUID (FK)

Sí

No

Referencia a Category (ManyToOne)

`unitId`

UUID (FK)

No

No

Referencia a Unit (ManyToOne unidad medida)

`imageUrl`

VARCHAR(500)

Sí

No

URL CloudFlare R2 imagen producto

`imageKey`

VARCHAR(200)

Sí

No

Storage path en R2 (para delete)

`isActive`

BOOLEAN

No

No

true = disponible venta

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `ManyToOne → Category (categoryId)` (varios productos en una categoría)
-   `ManyToOne → Unit (unitId)` (varios productos usan misma unidad)
-   `OneToMany ← Media` (un producto puede tener múltiples imágenes)

#### 3.3.6 CATEGORY (Categorías de Productos)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`name`

VARCHAR(100)

No

No

Nombre categoría (Ej: Arroz, Legumbres)

`description`

TEXT

Sí

No

Descripción de categoría

`parentId`

UUID (FK)

Sí

No

Self-join para jerarquía (subcategoría)

`isActive`

BOOLEAN

No

No

true = categoria disponible

`imagePath`

VARCHAR(300)

Sí

No

URL imagen categoría (CloudFlare R2)

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `ManyToOne → Category (parentId - Self-join)` (categorías anidadas)
-   `OneToMany ← Category` (una categoría tiene muchas subcategorías)
-   `OneToMany ← Product` (una categoría tiene muchos productos)

#### 3.3.7 UNIT (Unidades de Medida)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`name`

VARCHAR(50)

No

Sí

Ej: kilogramo, litro, unidad, saco

`symbol`

VARCHAR(10)

No

Sí

Ej: kg, L, un, saco

`dimension`

ENUM

No

No

MASS | VOLUME | COUNT (clasificación)

`conversionFactor`

DECIMAL(10,4)

No

No

Factor conversión a unidad base

`allowDecimals`

BOOLEAN

No

No

true = permite .5, false = solo enteros

`isBase`

BOOLEAN

No

No

true = unidad base, factor=1

`baseUnitId`

UUID (FK)

Sí

No

Self-join referencia unidad base

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

**Relaciones:**

-   `ManyToOne → Unit (baseUnitId - Self-join)` (unidades derivadas apuntan a base)
-   `OneToMany ← Unit` (unidad base tiene unidades derivadas)
-   `OneToMany ← Product` (múltiples productos usan una unidad)

#### 3.3.8 TRANSACTION (Ventas/Transacciones)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

ID único

`documentNumber`

VARCHAR(20)

Sí (DRAFT)

Sí

VTA-00001 al confirmar, NULL en DRAFT

`type`

ENUM

No

No

SALE | CREDIT\_NOTE

`status`

ENUM

No

No

DRAFT | CONFIRMED | CANCELLED

`customerId`

UUID (FK)

No

No

Referencia customer (ManyToOne)

`userId`

UUID (FK)

No

No

Vendedor quién crea la venta

`amount`

DECIMAL(15,2)

No

No

$ Total incluyendo IVA

`netAmount`

DECIMAL(15,2)

No

No

$ Monto sin IVA (amount / 1.19)

`taxAmount`

DECIMAL(15,2)

No

No

$ IVA 19%

`dueDate`

DATE

No

No

Calculada: hoy + paymentTermsDays

`paymentMethod`

ENUM

No

No

CASH | TRANSFER | CHEQUE | CREDIT

`metadata`

JSON

Sí

No

Datos adicionales {items, descuentos, notas}

`relatedTransactionId`

UUID (FK)

Sí

No

Para CREDIT\_NOTE referencia SALE original

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `ManyToOne → Customer (customerId)` (cliente de venta)
-   `ManyToOne → User (userId)` (vendedor creador)
-   `OneToMany ← DebtCommitment` (crea deuda al confirmar)
-   `OneToMany ← Ledger` (genera asientos contables)
-   `ManyToOne → Transaction (relatedTransactionId)` (credit notes referencian sales)

#### 3.3.9 DEBTCOMMITMENT (Compromisos de Deuda)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

ID único

`transactionId`

UUID (FK)

No

No

Venta que origina deuda

`customerId`

UUID (FK)

No

No

Cliente deudor

`amount`

DECIMAL(15,2)

No

No

$ Monto deuda (= transaction.amount)

`dueDate`

DATE

No

No

Fecha vencimiento

`status`

ENUM

No

No

PENDING | PAID | VOIDED

`paymentMethod`

ENUM

Sí

No

CASH | TRANSFER | CHEQUE | LETTER

`referenceNumber`

VARCHAR(50)

Sí

No

Nº cheque/transferencia

`paymentTransactionId`

UUID (FK)

Sí

No

Payment que paga esta deuda

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

**Relaciones:**

-   `ManyToOne → Transaction (transactionId)` (deuda originada en venta)
-   `ManyToOne → Customer (customerId)` (cliente deudor)
-   `ManyToOne → Payment (paymentTransactionId)` (pago que cancela deuda)

#### 3.3.10 PAYMENT (Pagos/Cobranzas)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

ID único

`customerId`

UUID (FK)

No

No

Cliente que paga

`supplier`

VARCHAR(100)

Sí

No

Banco/supplier del pago

`amount`

DECIMAL(15,2)

No

No

$ Monto pagado

`paymentDate`

DATE

No

No

Fecha registro del pago

`createdAt`

TIMESTAMP

No

No

Timestamp creación

**Relaciones:**

-   `ManyToOne → Customer (customerId)` (cliente que efectúa pago)
-   `OneToMany ← DebtCommitment` (pago cancela deudas)

#### 3.3.11 LEDGER (Libro Mayor Contable)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

ID único asiento

`accountCode`

VARCHAR(20)

No

No

Código cuenta (1.1.01, 2.1.01, etc)

`debit`

DECIMAL(15,2)

No

No

$ Débito (0 si no aplica)

`credit`

DECIMAL(15,2)

No

No

$ Crédito (0 si no aplica)

`transactionId`

UUID (FK)

Sí

No

Referencia venta/pago origen

`customerId`

UUID (FK)

Sí

No

Cliente afectado (si aplica)

`description`

VARCHAR(200)

No

No

Descripción del asiento

`createdAt`

TIMESTAMP

No

No

Timestamp creación

**Relaciones:**

-   `ManyToOne → Transaction (transactionId)` (asientos generados por venta/pago)
-   `ManyToOne → Customer (customerId)` (cliente afectado si aplica)

#### 3.3.12 COMPANY (Datos de la Empresa)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

ID único (solo 1 record)

`razonSocial`

VARCHAR(150)

No

No

Razón social legal

`rut`

VARCHAR(20)

No

Sí

RUT empresa sin guiones

`giro`

VARCHAR(100)

No

No

Giro/rubro empresa

`direccionLegal`

VARCHAR(200)

No

No

Dirección legal registrada

`bankAccounts`

JSON

Sí

No

Cuentas bancarias \[{bank, account, type}\]

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

**Relaciones:**

-   Ninguna (singleton, contiene config global)

#### 3.3.13 MEDIA (Archivos y Multimedia)

Campo

Tipo

Nullable

Unique

Descripción

`id`

UUID

No

Sí (PK)

Identificador único

`fileName`

VARCHAR(255)

No

No

Nombre original archivo

`fileKey`

VARCHAR(300)

No

Sí

Path en CloudFlare R2 (único)

`url`

VARCHAR(500)

No

No

URL pública CloudFlare R2

`fileType`

VARCHAR(50)

No

No

MIME type (image/jpeg, application/pdf)

`fileSize`

BIGINT

No

No

Tamaño en bytes

`entityType`

VARCHAR(50)

No

No

Polimorfismo: PRODUCT, CUSTOMER, PERSON, TRANSACTION, etc

`entityId`

UUID

No

No

ID de entidad vinculada (sin FK directo)

`width`

INTEGER

Sí

No

Ancho imagen (px, solo imágenes)

`height`

INTEGER

Sí

No

Alto imagen (px, solo imágenes)

`thumbnailUrl`

VARCHAR(500)

Sí

No

URL thumbnail (generado automático)

`uploadedBy`

UUID (FK)

No

No

Usuario que uploadeó

`isPublic`

BOOLEAN

No

No

true = público, false = requiere auth

`createdAt`

TIMESTAMP

No

No

Timestamp creación

`updatedAt`

TIMESTAMP

No

No

Timestamp actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete

**Relaciones:**

-   `ManyToOne → User (uploadedBy)` (usuario que subió archivo)
-   `Polimórfica (entityType + entityId)` (vincula a Product, Customer, Person, Transaction, etc sin FK directo)

**Notas sobre Relaciones:** Todas las tablas incluyen timestamps de auditoría (`createdAt`, `updatedAt`, `deletedAt`). Los `deletedAt` implementan soft-delete para cumplimiento fiscal. Las relaciones se implementan con Foreign Keys en la base de datos PostgreSQL.

---

  Requerimientos 

## II. REQUERIMIENTOS DEL SISTEMA

_Documentación detallada integrada en Capítulo I - Secciones 1.2 a 1.3_

---

  Arquitectura 

## III. ARQUITECTURA Y STACK TECNOLÓGICO

### 3.1 Diagrama de Arquitectura General

El sistema está organizado como un **monorepo con tres aplicaciones independientes** que se comunican exclusivamente a través de una API REST centralizada.

Arquitectura Macro - Componentes Principales

```
┌─────────────────────────────────────────┐
│      Backend API (NestJS)               │
│  - REST Endpoints                       │
│  - Business Logic                       │
│  - JWT Authentication                   │
│  - PostgreSQL Database                  │
│  - Transactional Consistency            │
└───────────────┬─────────────────────────┘
        │                       │
        │                       │
    ┌───▼──────┐         ┌─────▼──────┐
    │ Mobile   │         │ Web Admin  │
    │ Seller   │         │ Panel      │
    │(PWA)     │         │(PWA)       │
    │Next.js   │         │Next.js     │
    │+ NextAuth│         │+ NextAuth  │
    └──────────┘         └────────────┘
```

### 3.2 Arquitectura Basada en Eventos (Event-Driven)

**Patrón:** Desacoplamiento de módulos mediante emisión y consumo de eventos asíncronos.

-   **Event Emitters (NestJS):**
    -   TransactionModule emite: TransactionCreatedEvent, TransactionConfirmedEvent, TransactionCancelledEvent
    -   PaymentModule emite: PaymentProcessedEvent, PaymentFailedEvent
    -   CustomerModule emite: CustomerCreatedEvent, CustomerDebtUpdatedEvent
    -   CommissionModule emite: CommissionCalculatedEvent
-   **Event Listeners (Handlers):**
    -   AccountingModule escucha: TransactionConfirmedEvent → Genera asientos contables
    -   DebtCommitmentModule escucha: TransactionConfirmedEvent → Calcula deuda pendiente
    -   NotificationModule escucha: Todos los eventos → Crea notificaciones
    -   SyncModule escucha: TransactionConfirmedEvent → Fuerza resincronización mobile
-   **Implementación con RxJS:**
    -   EventBus centralizado usando EventEmitter de NestJS
    -   Listeners registrados al iniciar módulos
    -   Error handling con reintentos exponenciales
    -   Dead Letter Queue (DLQ) para eventos fallidos
-   **Beneficios del patrón:**
    -   Desacoplamiento entre módulos de negocio
    -   Facilita adición de nuevos listeners sin modificar existentes
    -   Auditoría completa de cambios de estado
    -   Sincronización en tiempo real (WebSocket)

### 3.3 Arquitectura de WebSockets en Tiempo Real

**Patrón:** Comunicación bidireccional en tiempo real usando Socket.io para notificaciones y sincronización.

-   **Gateway WebSocket (Backend):**
    -   NotificationsGateway: Gestiona conexiones de clientes y emite notificaciones
    -   Namespaces: /notifications (eventos), /sync (sincronización)
    -   Autenticación JWT para validar usuario en handshake
    -   User - Socket mapping para broadcasts selectivos
-   **Cliente Web (Next.js):**
    -   Socket.io-client en layout raíz
    -   Context + Hook useNotifications para consumir eventos
    -   Auto-reconexión con exponential backoff
    -   Fallback a long-polling si WebSocket falla
-   **Cliente Mobile (React Native):**
    -   Socket.io-client con soporte para React Native
    -   Sincronización automática cuando vuelve a conectarse
    -   Firebase Cloud Messaging para notificaciones en background
    -   LocalDB (SQLite + IndexedDB) para datos offline
-   **Eventos principales:**
    -   **Server → Client:** notification:received, sync:batch, system:alert
    -   **Client → Server:** notification:read, sync:request, heartbeat
    -   **Broadcast tipos:** Usuario específico, Rol (admin/seller), Global

### 3.4 Mobile Seller (PWA de Next.js)

#### Responsabilidades

-   Interfaz de toma de pedidos (offline-first)
-   Almacenamiento local de órdenes pendientes (IndexedDB / LocalStorage)
-   Sincronización automática cuando hay conexión
-   Consulta de catálogo de clientes y productos (caché local con Service Worker)
-   Registro de pagos en campo
-   Escaneo de códigos de barras (acceso a cámara vía Web APIs)
-   Instalable en home screen (PWA manifest)

#### Característica Clave: Progressive Web App (PWA)

La aplicación es una PWA accesible desde dispositivos móviles y escritorio:

-   **Offline-first:** Service Worker cachea requests y permite operación sin conexión
-   **IndexedDB:** Almacena órdenes localmente con sincronización automática
-   **Responsive:** Interfaz adaptada para pantallas pequeñas (mobile) y grandes (tablet/desktop)
-   **Installable:** Puede instalarse desde navegador a home screen (APK-like experience)
-   **Push Notifications:** Web Push API para notificaciones de órdenes confirmadas
-   **Resolución de conflictos:** Timestamp del servidor gana en sincronización

#### Stack Mobile PWA

-   **Framework:** Next.js 16.1.6 (routing, SSR, API routes)
-   **Autenticación:** NextAuth (sesiones JWT-based)
-   **UI:** React 19.2.3 + Tailwind CSS + componentes responsivos
-   **State:** Zustand + React Query
-   **Storage:** IndexedDB (via dexie.js) + LocalStorage
-   **Offline:** Service Worker (workbox) + Background Sync API
-   **HTTP:** Axios con retry logic automático
-   **Lenguaje:** TypeScript

#### Ventajas PWA vs App Nativa

Aspecto

Ventaja PWA

**Distribución**

URL única, sin App Store, instalación instantánea

**Actualizaciones**

Automáticas y transparentes (no requiere re-deploy en stores)

**Mantenimiento**

Una única codebase (web) vs código separado (iOS + Android)

**Debugging**

DevTools del navegador, no necesita emuladores costosos

**Offline**

Service Workers proveen experiencia offline comparable a app nativa

**Performance**

Carga inicial ~100KB gzipped, actualizaciones incrementales (Delta Sync)

### 3.5 Web Admin Panel (PWA de Next.js)

#### Responsabilidades

-   Dashboard ejecutivo (métricas de ventas, recaudación, comisiones)
-   Gestión de usuarios y roles
-   Aprobación de créditos y ajustes de límites
-   Reportes de comisiones por vendedor
-   Monitoreo de clientes morosos
-   Configuración de parámetros del sistema
-   Acceso desde desktop y tablets (pantalla completa optimizada)

#### Diferencias con Mobile PWA

-   **Layout:** Optimizado para pantallas grandes (desktop first)
-   **Features:** Algunas features offline son opcionales (admin suele tener conexión)
-   **Charts:** Carga más pesada de visualizaciones (aprox 200KB gzipped)
-   **Permisos:** Solo accesible a usuarios con rol ADMIN

#### Stack Web Admin

-   **Framework:** Next.js 16.1.6 (compartido con Mobile PWA)
-   **Autenticación:** NextAuth v5 (sesiones seguras con JWT refresh tokens)
-   **UI:** React 19.2.3 + Tailwind CSS + shadcn/ui para componentes avanzados
-   **State:** Zustand + React Query (SWR para datos en tiempo real)
-   **Charts:** Recharts / Chart.js para visualizaciones de reportes
-   **Tables:** TanStack Table v8 (sorting, filtering, pagination avanzada)
-   **Lenguaje:** TypeScript

### 3.6 Infraestructura y Servicios

Componente

Descripción

Opciones

**Hosting Backend**

Servidor NestJS con APIs REST

AWS/Azure/DigitalOcean (Docker container)

**Base de Datos**

PostgreSQL con backups automáticos

AWS RDS / Azure Database / Self-hosted

**Hosting PWA (Mobile + Web Admin)**

Servidor Next.js con SSR (App Router)

Vercel (native Next.js) / AWS Amplify / Azure App Service

**Distribution Mobile PWA**

URL única (PWA), accesible desde navegador o instalable a home screen

No requiere App Store; distribución web estándar

**CDN**

Distribución de assets (si necesario)

CloudFront / Azure CDN / Cloudflare

**Monitoreo**

Logs, métricas y alertas

CloudWatch / Datadog / ELK Stack

**Escalabilidad Horizontal:** Backend puede escalar horizontalmente usando load balancer (nginx/HAProxy). Sesiones y estado se pueden distribuir con Redis cache.

---

  Modelo de Datos 

## IV. MODELO DE DATOS

### 4.1 Entidad: NOTIFICATION

**Tabla:** `notification`  
**Descripción:** Registro centralizado de todos los eventos de notificación del sistema. Proporciona una bandeja de entrada auditable y recuperable para usuarios.

#### Estructura de Campos

Campo

Tipo

Nuleable

Único

Descripción

`id`

UUID

No

Sí (PK)

Identificador único de la notificación

`userId`

UUID (FK)

No

No

Usuario que recibe la notificación (FK → User.id)

`type`

ENUM

No

No

Tipo de notificación (ver enumeration abajo)

`title`

VARCHAR(150)

No

No

Título corto de la notificación

`message`

TEXT

No

No

Cuerpo/descripción de la notificación

`icon`

VARCHAR(50)

Sí

No

Ícono de la notificación (Ej: "check", "alert", "info")

`action`

VARCHAR(255)

Sí

No

Ruta o deeplink donde ir al hacer clic (Ej: "/transactions/123")

`priority`

ENUM ('HIGH', 'NORMAL', 'LOW')

No

No

Nivel de prioridad (controla visualización y urgencia)

`isRead`

BOOLEAN

No

No

Indica si el usuario ha visto la notificación

`readAt`

TIMESTAMP

Sí

No

Momento en que el usuario marcó como leído

`channels`

JSON

No

No

Canales por los que fue enviada {web: bool, mobile: bool, email: bool}

`sentAt`

TIMESTAMP

Sí

No

Momento en que se envió la notificación al usuario

`metadata`

JSON

Sí

No

Datos contextuales según tipo (transactionId, paymentId, customerId, etc)

`createdAt`

TIMESTAMP

No

No

Timestamp de creación (DEFAULT: now())

`updatedAt`

TIMESTAMP

No

No

Timestamp de última actualización

`deletedAt`

TIMESTAMP

Sí

No

Soft delete timestamp (NULL si no está borrada)

#### Enumerations

**NotificationType:** Categorías de notificaciones automáticas del sistema

Tipo

Descripción

Roles

TRANSACTION\_CONFIRMED

Venta/transacción confirmada

Admin, Seller (propietario)

TRANSACTION\_CANCELLED

Venta/transacción cancelada

Admin, Seller (propietario)

PAYMENT\_APPROVED

Pago confirmado en el sistema

Admin, Seller (propietario)

PAYMENT\_DECLINED

Pago rechazado o fallido

Admin, Seller (propietario)

CUSTOMER\_BLOCKED

Cliente bloqueado por crédito límite excedido

Admin, Seller

CUSTOMER\_UNBLOCKED

Cliente desbloqueado (crédito recuperado)

Admin, Seller

CUSTOMER\_DEBT\_UPDATED

Deuda del cliente actualizada

Admin

COMMISSION\_CALCULATED

Comisión de vendedor calculada

Seller

COMMISSION\_PAID

Comisión pagada al vendedor

Seller

DEBT\_ABOUT\_TO\_EXPIRE

Factura próxima a vencer (7 días antes)

Admin, Seller

DEBT\_OVERDUE

Factura vencida

Admin

SYNC\_COMPLETED

Sincronización offline completada

Mobile User

SYNC\_FAILED

Sincronización falló (requiere reintentar)

Mobile User

SYSTEM\_ALERT

Alerta de sistema (mantenimiento, cambios, etc)

Admin, All Users

MANUAL\_NOTIFICATION

Notificación manual enviada por admin

Cualquier usuario (admin specifies)

#### Relaciones

-   **FK: User (userId)**
    -   Relación: ManyToOne
    -   Referencia: `user.id`
    -   Comportamiento: Delete Cascade (borrar notificaciones si usuario se borra)
    -   Índice: idx\_notification\_user\_id para búsquedas rápidas
-   **Polimórfica (metadata.entityType + metadata.entityId)**
    -   Puede referenciar: Transaction, Payment, Customer, Commission, DebtCommitment
    -   Almacenado en: `metadata` JSON campo
    -   Ejemplo: `{"entityType": "Transaction", "entityId": "uuid-123", "transactionId": "uuid-123"}`

#### Índices y Optimizaciones

-   **idx\_notification\_user\_id:** (userId) - Búsquedas por usuario
-   **idx\_notification\_user\_created:** (userId, createdAt DESC) - Ordenado por fecha
-   **idx\_notification\_is\_read:** (userId, isRead) - Filtros de leídas/no leídas
-   **idx\_notification\_type:** (type) - Filtros por tipo de notificación

#### Notas de Implementación

-   **Soft Delete:** Usa columna `deletedAt` para borrado lógico. Las notificaciones nunca se borran físicamente.
-   **Auditoría:** Todas las notificaciones quedan registradas para historial completo de eventos.
-   **Retención:** Considerar política de retención (borrado lógico después de 90 días).
-   **Canales JSON:** Estructura: `{"web": true, "mobile": true, "email": false}`
-   **Priority Impact:** Notificaciones HIGH muestran inmediatamente; NORMAL en bandeja; LOW como resumen.
-   **WebSocket Real-Time:** Al crear notificación, EventListener en NotificationModule emite evento vía Socket.io al usuario.

---

  Interfaces y UX 

## V. DISEÑO DE INTERFACES (UI/UX)

### 5.1 Aplicación Móvil del Vendedor (PWA)

La PWA móvil es la herramienta principal del vendedor en campo. Accesible desde navegador o instalable a home screen como app nativa. Debe ser intuitiva, rápida y funcionar completamente offline con sincronización automática.

#### Características PWA

-   **URL Única:** https://mobile.sales-ayg.com (acceso directo vía navegador)
-   **Installable:** Botón "Instalar" en navegador → app en home screen (sin App Store)
-   **Offline:** Service Worker cachea UI y permite crear órdenes sin conexión
-   **Responsive:** Optimizada para teléfonos (320px+), tablets y pequeños laptops
-   **Notificaciones:** Web Push para alertas de órdenes confirmadas (opt-in)
-   **Cámara:** Acceso a cámara para escanear códigos de barras (via Web APIs)

#### Pantallas Principales

Pantalla

Funcionalidad

Entrada/Salida

**Login**

Autenticación con usuario/contraseña

Token JWT guardado localmente

**Dashboard**

Vista de clientes asignados, órdenes pendientes, comisión acumulada

\-

**Clientes**

Búsqueda de clientes, filtros, historial de compras

Seleccionar cliente

**Nueva Orden**

Agregar productos (búsqueda/escaneo), cantidad, términos de pago

Objeto Order (draft)

**Mis Órdenes**

Lista de órdenes (pendientes, enviadas, confirmadas)

Filtros por estado

**Registrar Pago**

Forma para ingresar pago, método, referencia

Objeto Payment

**Mi Perfil**

Datos personales, comisión del mes, historial de liquidaciones

\-

**Configuración**

Frecuencia de sincronización, método de pago predeterminado, sobre offline

\-

#### Flujo Principal: Crear Nueva Orden

```
1. Abrir app → Login
   └─ Si ya logged: ir a Dashboard
   
2. Dashboard → Botón "Nueva Orden"

3. Seleccionar Cliente
   ├─ Búsqueda rápida (autocomplete)
   ├─ Ver saldo disponible de crédito
   ├─ Ver historial reciente
   └─ Si límite alcanzado: mostrar alerta

4. Agregar Productos
   ├─ Campo búsqueda (nombre/código)
   ├─ Click/Escanear código de barras
   ├─ Seleccionar cantidad
   └─ Aplicar descuento si aplica

5. Revisar Orden (resumen)
   ├─ Ítems agregados
   ├─ Montos parciales
   ├─ Total final
   └─ Términos de pago

6. Confirmar Orden
   ├─ Si hay conexión: enviar inmediatamente
   ├─ Si sin conexión: guardar localmente
   └─ Mostrar comprobante/referencia

7. Volver a Dashboard
```

### 5.2 Panel Administrativo Web

El panel web es la interfaz para administradores y gerentes de ventas. Proporciona visibilidad en tiempo real y herramientas de control.

#### Módulos Principales

Módulo

Funcionalidad

Rol

**Dashboard**

Métricas: ventas en el mes, recaudación, clientes activos, comisiones

Todos

**Ventas**

Tabla de órdenes (filtrable), estado, detalles, aprobación

Manager

**Clientes**

CRUD de clientes, límite de crédito, saldo deuda, historial

Manager

**Cobranzas**

Tabla de recaudación, clientes morosos, bloqueos, alertas

Manager

**Comisiones**

Cálculo mensual, aprobación, registración de liquidaciones

Admin

**Vendedores**

Gestión de usuarios vendedor, asignación de clientes, desactivación

Admin

**Reportes**

Generación y descarga de reportes (PDF, CSV)

Todos

**Auditoría**

Logs de cambios (precios, anulaciones, descuentos)

Admin

#### Dashboard Ejecutivo (Principales Widgets)

-   **Ventas del período:** Monto total, comparativo mes anterior, gráfico de tendencia
-   **Recaudación:** Monto cobrado, % de cobranza, deuda pendiente
-   **Top Vendedores:** Ranking por monto de venta, comisión acumulada
-   **Clientes Morosos:** Tabla de clientes con deuda vencida, alertas
-   **Comisiones Pendientes:** Total a liquidar en el período actual, ranking de comisiones

### 5.3 Design System y Componentes

Ambas aplicaciones (mobile y web) usan un Design System consistente con principios comunes:

#### Componentes Compartidos

-   **Forms:** Inputs, selects, date pickers con validación en tiempo real
-   **Tables:** DataGrid con sorting, paginación, filtros avanzados
-   **Cards:** Containers reutilizables con shadow y espaciado
-   **Modals:** Diálogos para confirmación y formas
-   **Alerts:** Notificaciones (info, warning, error, success)
-   **Buttons:** Primary, secondary, danger con estados (normal, disabled, loading)
-   **Loading:** Spinners y skeleton screens

#### Paleta de Colores

-   **Primario:** #3b82f6 (azul) - Acciones principales
-   **Secundario:** #1e40af (azul oscuro) - Elemento activo
-   **Éxito:** #10b981 (verde) - Operaciones exitosas
-   **Advertencia:** #f59e0b (ámbar) - Alertas no críticas
-   **Error:** #ef4444 (rojo) - Errores y límites alcanzados
-   **Neutral:** #6b7280 (gris) - Texto secundario

### 5.4 Flujos de Usuario Principales

#### Flujo 1: Vendedor Crea y Sincroniza Orden

```
├─ Abrir App (offline OK)
├─ Navigate a "Nueva Orden"
├─ Seleccionar Cliente
├─ Agregar 3-5 productos
├─ Confirmar (sin conexión: guarda localmente)
├─ Mostrar comprobante
├─ App detecta conexión → Sincroniza automáticamente
├─ Backend confirma orden
└─ Notificación al vendedor
```

#### Flujo 2: Administrador Aprueba Orden y Ajusta Crédito

```
├─ Log in a Web Admin
├─ Ir a Ventas → Órdenes Pendientes
├─ Ver orden no confirmada
├─ Click en orden → Ver detalles
├─ Revisar: cliente, monto, límite de crédito disponible
├─ Si OK: Click "Confirmar"
├─ Si límite insuficiente: Click "Ajustar Límite" → Form
├─ Confirmar cambios
└─ Sistema actualiza deuda y notifica vendedor
```

**Usabilidad:** Tanto mobile como web deben ser intuitivas y requieren mínima capacitación. Mobile enfatiza velocidad y click mínimos. Web enfatiza control y visibilidad de datos.

### 5.5 Centro de Notificaciones (Notification Center)

**Ubicación en Web Admin:** Header derecho (icono de campana con contador de no leídas)

-   **Componentes:**
    -   NotificationBell: Icono con badge rojo (contador de notificaciones no leídas)
    -   NotificationDropdown: Panel desplegable con lista de últimas 10 notificaciones
    -   NotificationCenter (full page): Bandeja completa con filtros y búsqueda
    -   NotificationToast: Alert temporal (3s) al recibir notificación en tiempo real
-   **Funcionalidades:**
    -   Listar notificaciones ordenadas por fecha descendente
    -   Marcar como leída / Marcar todas como leídas
    -   Filtrar por tipo (TRANSACTION, PAYMENT, CUSTOMER, etc)
    -   Filtrar por estado (leídas / no leídas)
    -   Click en notificación → navega a la entidad relacionada (ej: /transactions/id)
    -   Eliminar notificación individual o todas
-   **Indicadores Visuales:**
    -   **Color por prioridad:** HIGH=rojo, NORMAL=azul, LOW=gris
    -   **Icono por tipo:** Checkmark ✓ para confirmada, ⚠️ para alerta, etc
    -   **Estado leído:** Fuente normal (leído) vs bold (no leído)
-   **Comportamiento Real-Time:**
    -   Notificación nueva aparece en tiempo real (Socket.io)
    -   Badge se actualiza automáticamente
    -   Toast notification suena/vibra para alertas HIGH

---

  Seguridad y Auditoría 

## VI. SEGURIDAD Y AUDITORÍA

### 6.1 Autenticación y Autorización (JWT, RBAC)

#### Flujo de Autenticación

```
1. Usuario ingresa username + password en app
   
2. Backend valida credenciales
   ├─ Busca User en BD
   └─ Compara password hasheado con bcrypt
   
3. Si válido: Backend genera JWT token
   ├─ Header: { alg: "HS256", typ: "JWT" }
   ├─ Payload: { userId, rol, email, exp: ahora + 24h }
   └─ Signature: HMAC-SHA256 con secret key
   
4. Cliente almacena token
   ├─ Mobile PWA: IndexedDB / LocalStorage
   └─ Web Admin: Secure httpOnly cookie (NextAuth)
   
5. Futuras requests: Incluir Authorization header
   ├─ Authorization: Bearer <token>
   └─ Backend valida firma antes de procesar
```

#### Control de Acceso Basado en Roles (RBAC)

Rol

Permisos

Restricciones

**ADMIN**

Acceso total: gestionar vendedores, aprobar créditos, ajustar límites, ver reportes, auditoría

Ninguna

**SELLER**

Crear órdenes, registrar pagos, consultar clientes asignados, ver comisión acumulada

Solo ve clientes asignados, propias órdenes, sin acceso a reportes globales

**Tokens Expirados:** Si el token expira, el cliente debe re-autenticarse. El backend puede emitir refresh tokens de mayor duración para mejorar UX sin sacrificar seguridad.

### 6.2 Trazabilidad y Logs de Auditoría

La auditoría es crítica para cumplimiento fiscal y control interno. Se registran todos los cambios sensibles:

#### Eventos Auditados

-   **Login:** Usuario, hora, IP (si aplica)
-   **Creación de Orden:** Usuario, cliente, montos, fecha
-   **Cambios de Precio:** Producto, precio anterior, nuevo precio, usuario, fecha
-   **Ajustes de Límite de Crédito:** Cliente, límite anterior, nuevo, usuario, motivo
-   **Anulación de Documentos:** Tipo (orden, factura), usuario, motivo
-   **Cambios de Rol:** Usuario, rol anterior, nuevo, admin que cambió, fecha
-   **Deactivación de Usuario:** Usuario, fecha, admin

#### Tabla de Auditoría

```
AuditLog {
  id: UUID
  entidad: String        // "Order", "CreditLimit", "Price"
  accion: String        // "CREATE", "UPDATE", "DELETE"
  usuarioId: UUID       // Quién hizo el cambio
  datosAntes: JSON      // Estado anterior
  datosDespues: JSON    // Estado nuevo
  razon: String         // Motivo del cambio
  timestamp: DateTime   // Inmutable
  ipAddress: String     // De dónde se hizo (si aplicable)
}
```

### 6.3 Encriptación y Protección de Datos

Dato

Protección

Justificación

**Password**

Hasheado con bcrypt (rounds=10)

Nunca se almacena en claro

**Tokens JWT**

Firmados con HMAC-SHA256, secret key seguro

No pueden ser falsificados

**Datos en Tránsito**

HTTPS/TLS 1.2+ obligatorio

Cifrado end-to-end

**Base de Datos**

PostgreSQL en servidor seguro, backups encriptados

Acceso restringido por IP/VPN

**IndexedDB (PWA Mobile)**

Cifrado a nivel de navegador; para sensible: use encriptación en-app

Base de datos local para órdenes offline

### 6.4 Cumplimiento Normativo

#### Regulaciones Aplicables (Chile)

-   **Ley 19496:** Protección de derechos del consumidor (si aplica)
-   **Ley 19628:** Protección de datos personales
-   **Normativa SII:** Mantener registros de operaciones comerciales (6 años mínimo)
-   **IFRS:** Estándares de contabilidad para reconocimiento de ingresos

#### Medidas Implementadas

-   Información de clientes no se comparte sin consentimiento
-   Logs de auditoría inmutables por 6 años
-   Eliminación segura de datos (soft delete, no destrucción física)
-   Backup diario de base de datos (encrypted)
-   Respaldo de documentos generados (órdenes, facturas)

**Cumplimiento:** El sistema está diseñado para cumplir con normativas fiscales y de privacidad. Auditoría completa permite responder a eventuales fiscalizaciones.

### 6.5 Seguridad de WebSocket (Comunicación en Tiempo Real)

-   **Autenticación:**
    -   JWT validado en handshake de Socket.io
    -   Extraer userId del token para marcar sesión
    -   Rechazar conexión si JWT inválido o expirado
-   **Autorización:**
    -   Usuario solo puede recibir notificaciones de sí mismo
    -   Admin puede enviar broadcasts globales (endpoints especiales)
    -   Implementar checks: "¿El usuario puede ver esta notificación?"
-   **Rate Limiting:**
    -   Max 100 mensajes/minuto por socket
    -   Throttle broadcasts para no sobrecargar red
-   **Encriptación:**
    -   TLS/SSL obligatorio en producción (WSS:// en vez de WS://)
    -   Payloads no contienen PII sin encriptar
-   **Logging:**
    -   Log all socket connections/disconnections con userId y timestamp
    -   Log intentos fallidos de conexión
    -   Auditar broadcasts de admin

---

  Despliegue y Mantenimiento 

## VII. PLAN DE DESPLIEGUE Y MANTENIMIENTO

### 7.1 Estrategia de Testing

#### Tipos de Tests

Tipo

Responsabilidad

Herramienta

**Unitarios**

Funciones individuales (servicios, repositorios, helpers)

Jest (Backend + Frontend)

**Integración**

Flujos completos (crear orden, procesar pago)

Jest + supertest (API)

**E2E**

Escenarios reales (mobile app completa, web admin)

Detox (mobile), Cypress (web)

**Performance**

Carga de API (1000+ requests/min), tiempo de respuesta

JMeter, Artillery

**Seguridad**

Validación de JWT, inyección SQL, XSS

OWASP ZAP, manual

#### Casos de Test Críticos

-   **Motor de Comisiones:** Cálculo correcto de % venta vs recaudo, descuentos
-   **Límite de Crédito:** Validación cuando cliente intenta exceder
-   **Sincronización Offline:** Orden creada sin conexión se sincroniza correctamente
-   **Cambio de Límite de Crédito:** Si admin reduce límite mid-operación, orden rechazada si la excede
-   **Autenticación:** Token expirado rechazado, refresh funciona

### 7.2 Plan de Despliegue (MVP, V1.0, V2.0)

#### MVP (Minimum Viable Product) - 3 meses

Componente

Scope MVP

**Mobile**

✅ Login, crear orden, registrar pago, sincronización offline-first

**Backend API**

✅ Autenticationación, CRUD básico, transacciones, límite de crédito

**Web Admin**

✅ Dashboard, tabla de órdenes, ajuste de límites de crédito

**Comisiones**

❌ Pospuesto a V1.0

**Logística**

❌ Pospuesto a V2.0

#### V1.0 - 6 meses total (3 meses post-MVP)

-   ✅ Motor completo de comisiones (cálculo y liquidación)
-   ✅ Reportes ejecutivos (PDF, CSV)
-   ✅ Notificaciones push (nuevas órdenes, pagos confirmados)
-   ✅ Historial de clientes y análisis de comportamiento
-   ✅ Mejoras UI/UX basadas en feedback de MVP

#### V2.0 - 10 meses total (4 meses post-V1.0)

-   Módulo de Logística (gestión de stock, despachos) - Opcional
-   Integraciones adicionales con plataformas de pagos
-   Reportes integrados de cobranza (previsión de flujo)
-   Soporte multi-empresa (para franquicias)

### 7.3 Monitoreo y Mantenimiento

#### Monitoreo en Producción

-   **Uptime:** Alertas si backend cae (meta: 99.5%)
-   **Latencia API:** Alerta si respuesta > 500ms (60% de requests)
-   **Errores:** Dashboard de errores 5xx, tracking de stack traces
-   **Base de Datos:** Monitoreo de conexiones, queries lentas, tamaño de BD
-   **Mobile:** Crash reports, sesiones abandonadas, version tracking

#### Ventanas de Mantenimiento

-   **Programado:** Cada domingo 2 AM (fuera de horario laboral)
-   **Duración:** Máximo 1 hora para updates y backups
-   **Notificación:** Email a administradores 24h antes
-   **Rollback:** Procedimiento automático si actualización falla

### 7.4 Disaster Recovery y Backups

#### Estrategia de Backups

Componente

Frecuencia

Ubicación

**Base de Datos**

Cada 6 horas (4x/día)

AWS S3 (geo-redundante, 30 días retención)

**Código Fuente**

Cada push a GitHub

GitHub + AWS CodePipeline

**Logs**

Streaming en tiempo real

CloudWatch / ELK Stack (90 días)

**Certificados SSL**

Anual (renovación automática)

AWS Certificate Manager

#### Procedimiento de Recuperación

```
Escenario: Base de datos corrupta en producción
Tiempo permitido: 4 horas máximo

1. Detección (5 min)
   └─ Alerta automática de checksum inválido

2. Evaluación (15 min)
   ├─ Analizar qué datos se perdieron
   ├─ Revisar últimos backups integros
   └─ Calcular RTO (Recovery Time Objective) = 1 hora

3. Restauración (45 min)
   ├─ Spin-up de nueva instancia BD
   ├─ Restaurar último backup íntegro (máx 6h anterior)
   ├─ Validar integridad
   └─ Redirigir tráfico

4. Sincronización (15 min)
   ├─ Notificar a vendedores de órdenes en cola
   ├─ Re-sincronizar mobile apps automáticamente
   └─ Confirmar todos los datos en fase post-recuperación

5. Post-Mortem (siguiente día)
   ├─ Análisis de causa raíz
   ├─ Mejoras preventivas
   └─ Actualizar procedimientos
```

**SLO (Service Level Objective):** Backend: 99.5% uptime Mobile: Funcionar offline indefinidamente, sincronizar cuando hay conexión Web Admin: 99% uptime (menos crítico)

### 7.5 Roadmap de Tecnología

-   **Y1-Q2:** Actualizar NestJS v10, Node 20 LTS
-   **Y1-Q4:** Migrar a GraphQL API (junto con REST para compatibilidad)
-   **Y2-Q1:** Implementar cache distribuido (Redis) para performance
-   **Y2-Q2:** Agregar analytics (Google Analytics / Segment)
-   **Y2-Q3:** Migrar a Kubernetes (de Docker compose)

**Sostenibilidad:** El plan de despliegue y mantenimiento asegura que Sales AYG pueda crecer desde MVP hasta enterprise sin perder estabilidad ni seguridad.

---

  Event-Driven Architecture 

## X. ARQUITECTURA EVENT-DRIVEN (IMPULSADA POR EVENTOS)

### 10.1 Visión General

**Objetivo:** Desacoplar módulos de negocio mediante emisión y consumo de eventos asíncronos, mejorando escalabilidad, mantenibilidad y capacidad de auditoría del sistema.

**Principio Clave:** Cuando algo importante sucede en el negocio (transacción confirmada, pago aprobado, cliente bloqueado), se emite un evento. Los módulos interesados se suscriben y reaccionan de forma desacoplada.

### 10.2 Catálogo de Eventos Principales

Evento

Módulo Emisor

Módulos Listeners

Contexto

`transaction.created`

TransactionModule

NotificationModule, AuditModule

Nueva transacción registrada

`transaction.confirmed`

TransactionModule

AccountingModule, DebtCommitmentModule, CommissionModule, NotificationModule, SyncModule

Transacción confirmada (pago recibido)

`transaction.cancelled`

TransactionModule

AccountingModule, CommissionModule, NotificationModule

Transacción cancelada

`payment.processed`

PaymentModule

NotificationModule, TransactionModule, AuditModule

Pago procesado exitosamente

`payment.failed`

PaymentModule

NotificationModule, AuditModule

Pago rechazado/falló

`customer.created`

CustomerModule

NotificationModule, AuditModule

Nuevo cliente registrado

`customer.debt-updated`

DebtCommitmentModule

CustomerModule, NotificationModule, SyncModule

Deuda del cliente ha cambiado

`customer.credit-limit-exceeded`

CustomerModule

NotificationModule, TransactionModule

Cliente excedió límite de crédito

`commission.calculated`

CommissionModule

NotificationModule, PaymentModule, AuditModule

Comisión de vendedor calculada

`debt.about-to-expire`

DebtCommitmentModule

NotificationModule

Factura a vencer en 7 días

`sync.requested`

SyncModule

TransactionModule, PaymentModule, CustomerModule

Mobile solicita sincronización

`sync.completed`

SyncModule

NotificationModule, WebSocketModule

Sincronización completada

### 10.3 Estructura de un Evento Estándar

**Interfaz TypeScript:**

```
export interface DomainEvent {
  // Metadatos del evento
  eventId: UUID;
  eventType: string; // Ej: "transaction.confirmed"
  eventVersion: number; // Versionado para evolución
  timestamp: Date;
  
  // Trazabilidad
  aggregateId: UUID; // ID de la entidad raíz (Ej: transactionId)
  aggregateType: string; // Ej: "Transaction"
  userId: UUID; // Usuario que causó el evento
  
  // Datos del evento
  data: Record<string, any>; // Payload específico del dominio
  
  // Correlación (para rastrear cadenas de eventos)
  correlationId: UUID;
  causationId: UUID;
}

// Ejemplo concreto: TransactionConfirmedEvent
export class TransactionConfirmedEvent implements DomainEvent {
  eventId = uuid();
  eventType = 'transaction.confirmed';
  timestamp = new Date();
  
  constructor(
    public aggregateId: UUID, // transactionId
    public userId: UUID,
    public data: {
      transactionId: UUID;
      customerId: UUID;
      totalAmount: number;
      confirmationTime: Date;
      metadata?: Record<string, any>;
    }
  ) {}
}
```

### 10.4 Patrón de Implementación: Event Listener

**Estructura en NestJS:**

```
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class TransactionConfirmedListener {
  constructor(
    private readonly accountingService: AccountingService,
    private readonly debtService: DebtCommitmentService,
    private readonly commissionService: CommissionService,
    private readonly notificationService: NotificationService,
  ) {}

  // Escucha el evento 'transaction.confirmed'
  @OnEvent('transaction.confirmed')
  async handleTransactionConfirmed(event: TransactionConfirmedEvent) {
    try {
      // 1. Generar asientos contables
      await this.accountingService.createFromTransaction(event.data);
      
      // 2. Actualizar deuda del cliente
      await this.debtService.recordFromTransaction(event.data);
      
      // 3. Calcular comisión
      await this.commissionService.calculateCommission(event.data);
      
      // 4. Notificar a usuarios
      await this.notificationService.create({
        type: 'TRANSACTION_CONFIRMED',
        userId: event.userId,
        title: 'Transacción Confirmada',
        message: `Venta de $${event.data.totalAmount} confirmada`,
        metadata: { transactionId: event.data.transactionId },
      });
      
    } catch (error) {
      // Log del error y enqueue para reintento
      console.error('Error procesando transacción confirmada:', error);
      throw error; // NestJS EventEmitter reintentará
    }
  }
}
```

### 10.5 Publicación de Eventos (En Control)

```
// En TransactionController o TransactionService

import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class TransactionService {
  constructor(private eventEmitter: EventEmitter2) {}

  async confirmTransaction(transactionId: UUID, userId: UUID) {
    // Lógica básica
    const transaction = await this.db.transaction.findById(transactionId);
    transaction.status = 'CONFIRMED';
    await transaction.save();

    // Emitir evento DESPUÉS de persistir
    this.eventEmitter.emit('transaction.confirmed', new TransactionConfirmedEvent(
      transactionId,
      userId,
      {
        transactionId,
        customerId: transaction.customerId,
        totalAmount: transaction.totalAmount,
        confirmationTime: new Date(),
      }
    ));

    return transaction;
  }
}
```

### 10.6 Manejo de Errores y Reintentos

Escenario

Comportamiento

Configuración

Listener falla la 1ª vez

NestJS reintenta automáticamente

maxRetries: 3, retryDelay: 1000ms exponencial

Listener falla después de N reintentos

Evento movido a Dead Letter Queue (DLQ)

Almacenado para análisis manual

Listener async tarda demasiado

Timeout + fallback a procesamiento background

timeout: 30s, background: Bull Queue

Evento crítico (TRANSACTION\_CONFIRMED)

Reintento síncrono (bloquea confirmación hasta que todos los listeners terminen)

Transacción de BD envuelve evento + listeners

### 10.7 Integración con WebSockets

**Flujo en tiempo real:**

-   **1\. Evento emitido:** `transaction.confirmed` dispara en backend
-   **2\. Listener en NotificationModule:** Crea registro en DB de Notification
-   **3\. Emisión WebSocket:** NotificationListener emite evento al usuario vía Socket.io
-   **4\. Cliente recibe en real-time:** Toast/Alert en web, Push en mobile

```
// NotificationsGateway (WebSocket)
@Injectable()
export class NotificationsGateway {
  @SubscribeMessage('notification:mark-as-read')
  async markAsRead(client: Socket, data: { notificationId: UUID }) {
    // Cliente marcó como leído
    await this.notificationService.markAsRead(data.notificationId);
    
    // Emitir confirmación
    client.emit('notification:read-confirmed', { notificationId: data.notificationId });
  }

  // Emitir desde backend (vía listener)
  sendNotificationToUser(userId: UUID, notification: Notification) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('notification:received', notification);
    }
  }
}
```

### 10.8 Testing de Eventos

```
describe('TransactionConfirmedListener', () => {
  let listener: TransactionConfirmedListener;
  let eventEmitter: EventEmitter2;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        TransactionConfirmedListener,
        { provide: AccountingService, useValue: mockAccountingService },
      ],
    }).compile();

    listener = module.get(TransactionConfirmedListener);
    eventEmitter = module.get(EventEmitter2);
  });

  it('debería procesar transacción confirmada correctamente', async () => {
    const event = new TransactionConfirmedEvent(
      'txn-123',
      'user-456',
      { transactionId: 'txn-123', customerId: 'cust-789', totalAmount: 1000 }
    );

    // Emitir evento
    await eventEmitter.emitAsync('transaction.confirmed', event);

    // Verificar que servicios fueron llamados
    expect(mockAccountingService.createFromTransaction).toHaveBeenCalledWith(event.data);
  });
});
```

### 10.9 Mejores Prácticas

-   **Listeners idempotentes:** Si un listener se ejecuta 2 veces con el mismo evento, debe producir el mismo resultado
-   **No lanzar excepciones en listeners críticos:** Loguear y continuar a menos que sea crítico (ej: transacción financiera)
-   **Versionado de eventos:** Si cambias estructura de evento, mantén versión anterior para compatibilidad
-   **Correlación:** Usar correlationId para rastrear cadenas de eventos (Ej: evento A causa evento B causa evento C)
-   **Auditoría completa:** Todos los eventos deben loguarse para cumplimiento y debugging
-   **Dead Letter Queue:** Implementar DLQ para eventos que fallen consistentemente

### 10.10 Troubleshooting Eventos

Problema

Causa

Solución

Listener no se ejecuta

Nombre de evento mal escrito en @OnEvent()

Verificar que coincida exactamente con emit()

Datos inconsistentes después del evento

Listener falla pero transacción ya fue persistida

Envolver en transacción BD o usar patrón saga

Notificación no llega al usuario

WebSocket desconectado o socket no encontrado

Verificar userSockets map, implementar fallback a long-polling

Performance degradada

Muchos listeners síncronos esperando secuencialmente

Hacer listeners async donde sea posible, usar Bull Queue para background

### 10.11 Hoja de Ruta de Implementación

-   **Fase 1 (MVP):** Implementar TransactionConfirmedEvent con 3 listeners (Accounting, Debt, Notification)
-   **Fase 2:** Agregar PaymentProcessedEvent, CommissionCalculatedEvent
-   **Fase 3:** Implementar WebSocket real-time + FCM push notifications
-   **Fase 4:** Event Sourcing completo + replicas de lectura