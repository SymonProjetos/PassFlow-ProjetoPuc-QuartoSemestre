import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { defaultJson, UserRole } from '@passflow/common';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, collection: 'users', toJSON: defaultJson })
export class User {
  id: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  /** sempre salvo em minúsculas; índice único impede e-mail duplicado */
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  /** hash bcrypt — select: false garante que nunca sai nas consultas (RNF-206) */
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, required: true, enum: UserRole, default: UserRole.CUSTOMER })
  role: UserRole;

  /**
   * CPF ou CNPJ, só dígitos (RF-101). Dado pessoal: apagado na exclusão da
   * conta (RF-103). Sem índice único — o mesmo CPF pode voltar num cadastro
   * novo depois da exclusão.
   */
  @Prop({ type: String, default: null, trim: true, maxlength: 14 })
  document: string | null;

  /**RF-120 - Push Token */
  @Prop({ required: false })
  pushToken: string;

  /**
   * RF-101 — Configurações da Conta do organizador (Perfil da Empresa).
   * E-mail e telefone de contato da organização, distintos do e-mail de login.
   */
  @Prop({ type: String, default: null, trim: true, maxlength: 160 })
  contactEmail: string | null;

  @Prop({ type: String, default: null, trim: true, maxlength: 20 })
  phone: string | null;

  /**
   * RF-101 — Gestão de Equipe. Id do organizador dono deste membro (portaria/
   * bilheteria). Null para contas que se cadastraram sozinhas ou criadas pelo ADMIN.
   */
  @Prop({ type: String, default: null })
  organizerId: string | null;

  /** SHA-256 do token de redefinição de senha (RF-102) — nunca o token puro */
  @Prop({ type: String, default: null, select: false })
  passwordResetTokenHash: string | null;

  @Prop({ type: Date, default: null, select: false })
  passwordResetExpiresAt: Date | null;

  /**
   * RF-101 — troca de e-mail de login por confirmação. Enquanto o link não é
   * confirmado, o novo e-mail fica aqui (não em `email`), e no banco guarda-se só o
   * SHA-256 do token (nunca o token puro), espelhando a redefinição de senha.
   */
  @Prop({ type: String, default: null, lowercase: true, trim: true, select: false })
  pendingEmail: string | null;

  @Prop({ type: String, default: null, select: false })
  emailChangeTokenHash: string | null;

  @Prop({ type: Date, default: null, select: false })
  emailChangeExpiresAt: Date | null;

  /**
   * Tokens emitidos antes desta data deixam de valer (troca/redefinição de senha e
   * exclusão de conta). Conferido pelo gateway via GET /users/me/session.
   */
  @Prop({ type: Date, default: null, select: false })
  sessionsValidFrom: Date | null;

  /** preenchido quando a conta é excluída e os dados anonimizados (RF-103) */
  @Prop({ type: Date, default: null })
  deletedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

// só usuários com redefinição pendente entram no índice (a busca do reset-password usa ele)
UserSchema.index(
  { passwordResetTokenHash: 1 },
  { partialFilterExpression: { passwordResetTokenHash: { $type: 'string' } } },
);

// idem para a confirmação de troca de e-mail (a busca do confirm usa este índice)
UserSchema.index(
  { emailChangeTokenHash: 1 },
  { partialFilterExpression: { emailChangeTokenHash: { $type: 'string' } } },
);
