import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IsCpfOrCnpj, OnlyDigits } from './document';
import { Trim } from './trim';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @Trim()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  /**
   * CPF do cliente (RF-101). Só pode ser definido **uma vez**: a tela "Meu Perfil"
   * deixa o campo editável enquanto a conta não tem documento e o trava depois de
   * salvo. A regra de "definir só uma vez" é garantida no UsersService.
   */
  @ApiPropertyOptional({ example: '11144477735' })
  @OnlyDigits()
  @IsOptional()
  @IsCpfOrCnpj()
  document?: string;

  @ApiPropertyOptional({ description: 'Obrigatória para trocar a senha' })
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @ApiPropertyOptional({ minLength: 8 })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword?: string;
}
