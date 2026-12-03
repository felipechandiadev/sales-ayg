import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource, IsNull } from 'typeorm';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { User } from '@modules/user/domain/user.entity';
import { RefreshToken } from '../domain/refresh-token.entity';
import { AuditService } from '@modules/audit/application/audit.service';

const logger = new Logger('RefreshTokenService');

export const DEFAULT_ACCESS_TTL = '15m';
export const DEFAULT_REFRESH_TTL_DAYS = 7;

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export interface IssuedTokens {
  access_token: string;
  refresh_token: string;
  user: { id: string; userName: string; mail: string; rol: User['rol'] };
}

/**
 * Emite, rota y revoca refresh tokens.
 * - Rotación: cada refresh entrega un token nuevo y revoca el usado.
 * - Reutilización: presentar un token ya revocado revoca toda la familia (alguien lo copió).
 * - Revocación: al cambiar la contraseña, cerrar sesión o dar de baja al usuario.
 */
@Injectable()
export class RefreshTokenService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private refreshTtlMs(): number {
    const days = Number(this.config.get('REFRESH_TOKEN_TTL_DAYS') ?? DEFAULT_REFRESH_TTL_DAYS);
    return (Number.isFinite(days) && days > 0 ? days : DEFAULT_REFRESH_TTL_DAYS) * 24 * 60 * 60 * 1000;
  }

  signAccess(user: Pick<User, 'id' | 'userName' | 'mail' | 'rol'>): string {
    return this.jwtService.sign({ sub: user.id, userName: user.userName, email: user.mail, role: user.rol });
  }

  /** Crea un refresh token para el usuario; sin `familyId` abre una familia nueva (inicio de sesión). */
  async issue(userId: string, familyId: string = randomUUID()): Promise<string> {
    const token = randomBytes(48).toString('base64url');
    await this.dataSource.getRepository(RefreshToken).save({
      userId,
      familyId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + this.refreshTtlMs()),
    });
    return token;
  }

  async rotate(presented: string): Promise<IssuedTokens> {
    const repo = this.dataSource.getRepository(RefreshToken);
    const record = await repo.findOne({ where: { tokenHash: hashToken(presented) } });
    if (!record) throw new UnauthorizedException('Refresh token inválido');

    if (record.revokedAt) {
      await this.revokeFamily(record.familyId);
      logger.warn(`Refresh token reutilizado: familia ${record.familyId} revocada (usuario ${record.userId})`);
      await this.audit.record({ action: 'auth.refresh_reuse', actorId: record.userId, entityType: 'User', entityId: record.userId, details: { familyId: record.familyId } });
      throw new UnauthorizedException('Refresh token inválido');
    }
    if (record.expiresAt.getTime() <= Date.now()) throw new UnauthorizedException('Refresh token expirado');

    const user = await this.dataSource.getRepository(User).findOne({ where: { id: record.userId } });
    if (!user) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('Usuario no disponible');
    }

    // Revocación atómica: si dos solicitudes presentan el mismo token a la vez, solo una gana.
    const claimed = await repo.update({ id: record.id, revokedAt: IsNull() }, { revokedAt: new Date() });
    if (!claimed.affected) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('Refresh token inválido');
    }

    return {
      access_token: this.signAccess(user),
      refresh_token: await this.issue(user.id, record.familyId),
      user: { id: user.id, userName: user.userName, mail: user.mail, rol: user.rol },
    };
  }

  /** Cierra la sesión a la que pertenece el token (toda su familia). No falla si el token no existe. */
  async logout(presented: string): Promise<void> {
    const record = await this.dataSource.getRepository(RefreshToken).findOne({ where: { tokenHash: hashToken(presented) } });
    if (!record) return;
    await this.revokeFamily(record.familyId);
    await this.audit.record({ action: 'auth.logout', actorId: record.userId, entityType: 'User', entityId: record.userId });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.dataSource.getRepository(RefreshToken).update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  /** Cierra todas las sesiones del usuario (cambio de contraseña o baja). */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.dataSource.getRepository(RefreshToken).update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
