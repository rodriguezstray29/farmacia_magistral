import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { IsPasswordStrong } from '../../../common/validators/password-strength.validator.js';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @MinLength(8)
  @IsPasswordStrong()
  newPassword: string;
}
