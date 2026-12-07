import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from './trim';

/**
 * PATCH /users/me/organization (RF-101) — Configurações da Conta do organizador
 * (Perfil da Empresa). Todos os campos são opcionais: a tela atualiza só o que
 * foi informado. O financeiro fica a cargo do Stripe e não é tratado aqui.
 */
export class UpdateOrganizationDto {
  @ApiPropertyOptional({ description: 'Nome da empresa/organização' })
  @Trim()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ description: 'E-mail de contato, distinto do e-mail de login' })
  @Trim()
  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  contactEmail?: string;

  @ApiPropertyOptional({ description: 'Telefone de contato (livre, com ou sem máscara)' })
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}
