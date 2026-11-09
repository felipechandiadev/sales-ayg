import { IsString, MinLength, MaxLength } from 'class-validator';

export class ChangePasswordDto {
  // Not length-checked: accounts created earlier may hold shorter values.
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(255)
  newPassword!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(255)
  confirmPassword!: string;
}
