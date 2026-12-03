import { Global, Module } from '@nestjs/common';
import { AuditService } from './application/audit.service';
import { AuditInterceptor } from './application/audit.interceptor';
import { AuditController } from './presentation/audit.controller';

/** Global: cualquier controlador puede usar `@Audit(...)` y cualquier servicio inyectar `AuditService`. */
@Global()
@Module({
  providers: [AuditService, AuditInterceptor],
  controllers: [AuditController],
  exports: [AuditService, AuditInterceptor],
})
export class AuditModule {}
