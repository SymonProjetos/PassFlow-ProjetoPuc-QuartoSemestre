import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import cookieParser from 'cookie-parser';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { AllExceptionsFilter, readSessionCookieSettings } from '@passflow/common';
import { AppModule } from './app.module';
import { edgeAuthMiddleware } from './edge-auth.middleware';
import { SERVICE_ROUTES } from './routes';
import { SessionCheck } from './session-check';

async function bootstrap() {
  // bodyParser desligado: o corpo precisa chegar intacto ao proxy
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);
  const logger = new Logger('api-gateway');

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({
    origin: config.get<string>('CORS_ORIGINS', 'http://localhost:3100').split(','),
    credentials: true,
  });
  // Só lê cookies (o corpo continua intacto para o proxy): o cliente web manda
  // o JWT no cookie HttpOnly de sessão, que o edge-auth converte em header.
  app.use(cookieParser());

  const identityUrl = config.get<string>('IDENTITY_SERVICE_URL', 'http://localhost:3001');
  const sessionCookie = readSessionCookieSettings((key) => config.get<string>(key));
  app.use(
    edgeAuthMiddleware(app.get(JwtService), new SessionCheck(identityUrl), sessionCookie.name),
  );

  for (const route of SERVICE_ROUTES) {
    const target = config.get<string>(route.urlEnv, route.defaultUrl);
    app.use(
      createProxyMiddleware({
        target,
        changeOrigin: true,
        // envia o IP do cliente em X-Forwarded-For (limite de tentativas por IP no identity)
        xfwd: true,
        pathFilter: route.prefixes,
        proxyTimeout: 10_000,
        on: {
          error: (_err, req, res) => {
            logger.warn(`${route.service} indisponível para ${req.url}`);
            if ('writeHead' in res && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  statusCode: 503,
                  error: 'SERVICE_UNAVAILABLE',
                  message: `${route.service} indisponível`,
                  path: req.url,
                  timestamp: new Date().toISOString(),
                }),
              );
            }
          },
        },
      }),
    );
    logger.log(`${route.prefixes.join(', ')} → ${target}`);
  }

  // TODO(RNF-201): rate limiting por IP/usuário na abertura de vendas concorridas

  const port = Number(config.get('GATEWAY_PORT', 3000));
  await app.listen(port);
  logger.log(`API Gateway em http://localhost:${port}/api/v1`);
}

bootstrap();
