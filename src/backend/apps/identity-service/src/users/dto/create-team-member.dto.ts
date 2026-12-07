import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@passflow/common';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from './trim';

/**
 * Perfis que um ORGANIZADOR pode atribuir ao montar a própria equipe: o Administrador
 * da Organização (que ajuda a gerenciar a organização) e os operadores de portaria e
 * bilheteria. Continua de fora o ADMIN de sistema e o próprio ORGANIZER, para que a
 * Gestão de Equipe não vire um caminho de escalonamento de privilégio — e um ORG_ADMIN
 * só pode criar operadores, nunca outro ORG_ADMIN (ver UsersController.addTeamMember).
 */
export const ORGANIZER_ASSIGNABLE_ROLES = [
  UserRole.ORG_ADMIN,
  UserRole.GATE_OPERATOR,
  UserRole.BOX_OFFICE,
] as const;

/** POST /users/me/team (RF-101) — organizador adiciona um membro à equipe. */
export class CreateTeamMemberDto {
  @ApiProperty({ example: 'Ana Souza' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 'ana.souza@email.com' })
  @Trim()
  @IsEmail()
  @MaxLength(160)
  email: string;

  @ApiProperty({ enum: ORGANIZER_ASSIGNABLE_ROLES })
  @IsIn(ORGANIZER_ASSIGNABLE_ROLES)
  role: (typeof ORGANIZER_ASSIGNABLE_ROLES)[number];
}
