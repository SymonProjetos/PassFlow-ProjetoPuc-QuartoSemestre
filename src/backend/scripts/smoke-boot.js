/**
 * Teste de inicialização: roda o build (dist/) de cada serviço e confere que ele
 * não cai ao carregar os módulos. Pega erros que o tsc e o Jest não pegam, como
 * schemas Mongoose sem `type` explícito (o webpack compila arquivo por arquivo e
 * perde o tipo de enums importados).
 *
 * Não precisa de MongoDB nem de RabbitMQ: aponta para endereços inexistentes, e a
 * conexão só é tentada depois que todos os módulos já carregaram.
 *
 * Uso: npm run build && npm run smoke
 */
const { spawn } = require('child_process');
const path = require('path');

const SERVICES = [
  'api-gateway',
  'identity-service',
  'catalog-service',
  'inventory-service',
  'orders-service',
  'tickets-service',
];
const ALIVE_AFTER_MS = 6000;

function check(service) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join('dist', 'apps', service, 'main.js')], {
      env: {
        ...process.env,
        MONGO_URI: 'mongodb://127.0.0.1:1',
        RABBITMQ_URL: 'amqp://127.0.0.1:1',
        JWT_SECRET: 'smoke-test',
        PAYMENT_PROVIDER: 'stripe',
        STRIPE_SECRET_KEY: 'sk_test_smoke',
        STRIPE_WEBHOOK_SECRET: 'whsec_smoke',
        PAYMENT_SUCCESS_URL: 'http://localhost:3100/payment/success',
        PAYMENT_CANCEL_URL: 'http://localhost:3100/payment/cancel',
        PASSWORD_RESET_URL: 'http://localhost:3100/reset-password',
        GATEWAY_PORT: '0',
      },
    });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));

    const timer = setTimeout(() => {
      child.kill();
      resolve({ service, ok: true });
    }, ALIVE_AFTER_MS);

    child.on('exit', (code) => {
      clearTimeout(timer);
      // eslint-disable-next-line no-control-regex
      const clean = output.replace(/\x1b\[[0-9;]*m/g, '');
      const error = clean.split('\n').find((l) => /Error/.test(l)) ?? `saiu com código ${code}`;
      resolve({ service, ok: false, error: error.trim() });
    });
  });
}

(async () => {
  const results = await Promise.all(SERVICES.map(check));
  for (const r of results) {
    console.log(`${r.ok ? '✔' : '✖'} ${r.service}${r.ok ? '' : ` — ${r.error}`}`);
  }
  if (results.some((r) => !r.ok)) process.exit(1);
})();
