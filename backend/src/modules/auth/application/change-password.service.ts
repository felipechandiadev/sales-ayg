import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { GetUserByIdService } from '@modules/user/application/get-user-by-id.service';
import { UpdateUserService } from '@modules/user/application/update-user.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RefreshTokenService } from './refresh-token.service';
import { AuditService } from '@modules/audit/application/audit.service';
import { verifyPassword } from '@shared/utils/password.util';

/**
 * ChangePasswordService
 *
 * Use case: Change authenticated user's password.
 * Validates current password, checks new password confirmation.
 *
 * @implements execute
 */
@Injectable()
export class ChangePasswordService {
  constructor(
    private readonly getUserByIdService: GetUserByIdService,
    private readonly updateUserService: UpdateUserService,
    private readonly refreshTokens: RefreshTokenService,
    private readonly audit: AuditService,
  ) {}

  async execute(userId: string, data: ChangePasswordDto) {
    if (data.newPassword !== data.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    const storedHash = await this.getUserByIdService.getPasswordHash(userId);

    const { valid } = await verifyPassword(data.currentPassword, storedHash);
    if (!valid) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    await this.updateUserService.execute(userId, { pass: data.newPassword });
    // Las demás sesiones abiertas dejan de renovarse; el access token vigente vence solo.
    await this.refreshTokens.revokeAllForUser(userId);
    await this.audit.record({ action: 'auth.password_change', actorId: userId, entityType: 'User', entityId: userId });

    return { message: 'Contraseña actualizada correctamente' };
  }
}
