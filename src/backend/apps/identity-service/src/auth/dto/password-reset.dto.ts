import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty() @IsEmail() email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ minLength: 64, maxLength: 64 })
  @IsString()
  @Length(64, 64)
  @Matches(/^[0-9a-f]+$/i)
  token: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(72) newPassword: string;
}
