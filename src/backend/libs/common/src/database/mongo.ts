import { DynamicModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ToObjectOptions } from 'mongoose';

/**
 * Conexão MongoDB do serviço (database-per-service).
 *
 * Todos os serviços podem usar o MESMO cluster (MONGO_URI), mas cada um grava
 * em um banco próprio, e nenhum serviço lê o banco de outro.
 *
 *   mongoConnection('identity_db')
 *
 * DEV_PREFIX (opcional) é adicionado ao nome do banco (e das filas), para que cada integrante
 * use o cluster compartilhado sem misturar dados: DEV_PREFIX=erico_ → erico_identity_db
 */
export function mongoConnection(dbName: string): DynamicModule {
  return MongooseModule.forRootAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      uri: config.getOrThrow<string>('MONGO_URI'),
      dbName: `${config.get<string>('DEV_PREFIX', '')}${dbName}`,
    }),
  });
}

/**
 * Formato JSON padrão das respostas: `id` (string) no lugar de `_id`, sem `__v`.
 * Use em todo schema: @Schema({ timestamps: true, toJSON: defaultJson })
 */
export const defaultJson: ToObjectOptions = {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret: Record<string, unknown>) => {
    delete ret._id;
    return ret;
  },
};

/** Código de erro do MongoDB para violação de índice único. */
export const MONGO_DUPLICATE_KEY = 11000;

export function isDuplicateKeyError(err: unknown): boolean {
  return (err as { code?: number })?.code === MONGO_DUPLICATE_KEY;
}
