import { DynamicModule, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy, ClientsModule, Transport } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { QueueName } from './events';

/**
 * Registra clientes RabbitMQ para as filas em que o serviço PUBLICA eventos.
 * O token de injeção é o próprio nome da fila:
 *
 *   imports: [MessagingModule.register([QUEUES.TICKETS])]
 *   constructor(@Inject(QUEUES.TICKETS) private readonly tickets: ClientProxy) {}
 */
@Module({})
export class MessagingModule {
  static register(queues: QueueName[]): DynamicModule {
    const clients = ClientsModule.registerAsync(
      queues.map((queue) => ({
        name: queue,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ as const,
          options: {
            urls: [config.getOrThrow<string>('RABBITMQ_URL')],
            queue: `${config.get<string>('DEV_PREFIX', '')}${queue}`,
            queueOptions: { durable: true },
          },
        }),
      })),
    );
    return { module: MessagingModule, imports: [clients], exports: [clients] };
  }
}

/** Publica um evento e aguarda a entrega ao broker (propaga erro de conexão). */
export function publishEvent<T>(client: ClientProxy, pattern: string, payload: T): Promise<void> {
  return lastValueFrom(client.emit(pattern, payload), { defaultValue: undefined });
}
