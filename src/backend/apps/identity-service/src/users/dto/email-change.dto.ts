import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import { Trim } from './trim';

/** POST /users/me/email-change (RF-101) — pede a troca do e-mail de login. */
export class RequestEmailChangeDto {
  @ApiProperty({ example: 'novo@email.com' })
  @Trim()
  @IsEmail()
  @MaxLength(160)
  newEmail: string;

  @ApiProperty({ description: 'Senha atual, para autorizar a troca' })
  @IsString()
  currentPassword: string;
}

/** POST /users/email-change/confirm (RF-101) — confirma a troca pelo token do link. */
export class ConfirmEmailChangeDto {
  @ApiProperty({ minLength: 64, maxLength: 64 })
  @IsString()
  @Length(64, 64)
  @Matches(/^[0-9a-f]+$/i)
  token: string;
}
