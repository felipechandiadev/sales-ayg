import { IsString, MinLength, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  userName!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(255)
  pass!: string;
}
