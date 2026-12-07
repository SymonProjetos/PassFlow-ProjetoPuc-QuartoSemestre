import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@passflow/common';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsCpfOrCnpj, OnlyDigits } from '../../users/dto/document';
import { Trim } from '../../users/dto/trim';

/** Perfis que podem se cadastrar sozinhos. Perfis de equipe são criados por ADMIN. */
export const SELF_REGISTER_ROLES = [UserRole.CUSTOMER, UserRole.ORGANIZER] as const;

export class RegisterDto {
  @ApiProperty({ example: 'Mariana Lopes' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 'mariana@email.com' })
  @IsEmail()
  @MaxLength(160)
  email: string;

  @ApiProperty({ example: 'senhaForte123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72) // limite do bcrypt
  password: string;

  @ApiProperty({ enum: SELF_REGISTER_ROLES, required: false, default: UserRole.CUSTOMER })
  @IsOptional()
  @IsIn(SELF_REGISTER_ROLES)
  role?: (typeof SELF_REGISTER_ROLES)[number];

  /**
   * CPF ou CNPJ, só dígitos. Obrigatório para o organizador — é quem recebe o
   * repasse das vendas e precisa ser identificado na nota. Opcional para o
   * cliente, que informa o documento apenas na compra.
   */
  @ApiProperty({ example: '11144477735', required: false })
  @OnlyDigits()
  @ValidateIf((dto: RegisterDto) => dto.role === UserRole.ORGANIZER || dto.document !== undefined)
  @IsCpfOrCnpj()
  document?: string;
}
