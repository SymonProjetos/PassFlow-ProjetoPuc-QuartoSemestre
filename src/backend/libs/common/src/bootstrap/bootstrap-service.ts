import { Logger, Type, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from '../filters/all-exceptions.filter';
import { QueueName } from '../messaging/events';

export const API_PREFIX = 'api/v1';

export interface BootstrapOptions {
  /** nome do serviço (logs e Swagger) */
  name: string;
  /** variável de ambiente com a porta HTTP, ex.: IDENTITY_PORT */
  portEnv: string;
  defaultPort: number;
  /** fila RabbitMQ que este serviço CONSOME (opcional) */
  consumeQueue?: QueueName;
  /** preserva o corpo HTTP original para validar assinaturas de webhook. */
  rawBody?: boolean;
}

/**
 * Inicialização padrão de todo microsserviço:
 * - prefixo /api/v1, validação de DTOs, formato de erro único
 * - IP real do cliente atrás do gateway (trust proxy)
 * - Swagger em /docs
 * - (opcional) consumidor RabbitMQ — app híbrida HTTP + mensageria
 */
export async function bootstrapService(appModule: Type<unknown>, opts: BootstrapOptions) {
  const app = await NestFactory.create<NestExpressApplication>(appModule, {
    rawBody: opts.rawBody ?? false,
  });
  const config = app.get(ConfigService);
  const logger = new Logger(opts.name);

  // IP real do cliente (req.ip) a partir do X-Forwarded-For do gateway. Só confia
  // no cabeçalho quando a conexão vem da própria máquina ou de rede privada (onde
  // o gateway roda); quem chama o serviço direto pela internet não forja o IP.
  app.set('trust proxy', config.get<string>('TRUST_PROXY', 'loopback, uniquelocal'));

  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle(`PassFlow — ${opts.name}`)
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  if (opts.consumeQueue) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [config.getOrThrow<string>('RABBITMQ_URL')],
        queue: `${config.get<string>('DEV_PREFIX', '')}${opts.consumeQueue}`,
        queueOptions: { durable: true },
      },
    });
  }

  const port = Number(config.get(opts.portEnv, opts.defaultPort));
  await app.listen(port);
  logger.log(`HTTP em http://localhost:${port}/${API_PREFIX} — Swagger em /docs`);

  // A fila conecta DEPOIS do HTTP e sem bloquear: se o RabbitMQ estiver fora,
  // a API continua atendendo e o Nest tenta reconectar sozinho.
  if (opts.consumeQueue) {
    app
      .startAllMicroservices()
      .then(() => logger.log(`Consumindo fila "${opts.consumeQueue}"`))
      .catch((err: Error) => logger.error(`RabbitMQ indisponível: ${err.message}`));
  }
}
