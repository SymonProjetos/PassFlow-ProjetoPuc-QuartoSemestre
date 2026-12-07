/**
 * Captura as telas do APLICATIVO MÓVEL (React Native/Expo) para a documentação
 * da Etapa 4 (docs/frontend-mobile.md). As imagens vão para docs/img/mobile/ e
 * têm o prefixo `mobile-` — não confundir com as versões responsivas do cliente
 * web em docs/img/web/ (`web-...-mobile.png`), que são o site num viewport estreito.
 *
 * Como o app roda em React Native, usamos o alvo web do Expo (react-native-web)
 * para renderizar as mesmas telas num Chromium headless. O backend NÃO precisa
 * estar no ar: as chamadas ao API Gateway são respondidas aqui com dados de
 * exemplo, então as telas são as reais e as imagens saem sempre iguais.
 *
 *   npx expo export --platform web        # gera dist/
 *   node scripts/screenshots.mjs          # serve dist/ e captura as telas
 *
 * Requer o Playwright disponível localmente (como no e2e do front-end):
 *   npm i -D @playwright/test@1.64.1 && npx playwright install chromium
 */
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const DIST = join(fileURLToPath(new URL('../dist', import.meta.url)));
const OUT = process.argv[2] ?? join(fileURLToPath(new URL('../../../docs/img/mobile', import.meta.url)));
const PORT = Number(process.env.MOBILE_SHOT_PORT ?? 8099);
const BASE = `http://localhost:${PORT}`;

if (!existsSync(join(DIST, 'index.html'))) {
  console.error(`dist/ não encontrado. Rode antes:  npx expo export --platform web`);
  process.exit(1);
}

const TYPES = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

/** Servidor estático com fallback para index.html (SPA do expo-router). */
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = join(DIST, path);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (path.startsWith('/_expo') || path.includes('.')) {
      res.writeHead(404);
      return res.end('not found');
    }
    file = join(DIST, 'index.html');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

/** Perfil de comprador devolvido no lugar do identity-service (GET /users/me). */
const PERFIL = {
  id: '6650f0c2a1b2c3d4e5f60720',
  name: 'Mariana Lopes',
  email: 'marianalopes@email.com',
  role: 'customer',
  document: '11144477735',
  contactEmail: null,
  phone: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

/** Perfil de organizador (exibe selo e a "Gestão de Equipe"). */
const PERFIL_ORG = {
  ...PERFIL,
  id: '6650f0c2a1b2c3d4e5f60721',
  name: 'Mariana Costa',
  email: 'mariana@eventos.com.br',
  role: 'organizer',
  document: '17825044401',
};

/** Equipe de exemplo devolvida no lugar do identity-service (GET /users/me/team). */
const EQUIPE = [
  { id: 'm1', name: 'Rafael Nunes', email: 'rafael@eventos.com.br', role: 'org_admin', createdAt: '2026-10-01T12:00:00.000Z' },
  { id: 'm2', name: 'Pedro Alves', email: 'pedro.portaria@eventos.com.br', role: 'gate_operator', createdAt: '2026-10-02T12:00:00.000Z' },
  { id: 'm3', name: 'Juliana Costa', email: 'juliana.portaria@eventos.com.br', role: 'gate_operator', createdAt: '2026-10-03T12:00:00.000Z' },
  { id: 'm4', name: 'Carlos Mendes', email: 'carlos.bilheteria@eventos.com.br', role: 'box_office', createdAt: '2026-10-04T12:00:00.000Z' },
];

/** Injeta uma sessão salva (o AuthContext lê estas chaves no boot) e mocka a API. */
async function autenticar(context, perfil) {
  await context.addInitScript((user) => {
    try {
      localStorage.setItem('passflow.token', 'token-de-exemplo');
      localStorage.setItem(
        'passflow.user',
        JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role }),
      );
    } catch {
      /* private mode */
    }
  }, perfil);
  await context.route('**/api/v1/users/me/team', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(EQUIPE) }),
  );
  await context.route('**/api/v1/users/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(perfil) }),
  );
}

const TELAS = [
  { nome: 'mobile-login', rota: '/login', espera: 'Acesse sua conta' },
  { nome: 'mobile-cadastro', rota: '/cadastro', espera: 'Crie a sua conta' },
  {
    nome: 'mobile-cadastro-organizador',
    rota: '/cadastro',
    espera: 'Crie a sua conta',
    acao: async (page) => {
      await page.getByText('Quero Criar Eventos').click();
      await page.getByText('CPF ou CNPJ', { exact: true }).waitFor();
    },
  },
  { nome: 'mobile-esqueci-senha', rota: '/esqueci-senha', espera: 'Esqueceu a senha?' },
  // Meu Perfil (menu) — comprador e organizador (com selo + Gestão de Equipe).
  { nome: 'mobile-meu-perfil', rota: '/minha-conta', espera: 'Meu Perfil', perfil: PERFIL },
  { nome: 'mobile-meu-perfil-organizador', rota: '/minha-conta', espera: 'Meu Perfil', perfil: PERFIL_ORG },
  // Dados da Conta e Segurança (subtela) + modais.
  { nome: 'mobile-dados-conta', rota: '/minha-conta/dados', espera: 'Dados Cadastrais', perfil: PERFIL },
  {
    nome: 'mobile-dados-alterar-email',
    rota: '/minha-conta/dados',
    espera: 'Dados Cadastrais',
    perfil: PERFIL,
    acao: async (page) => {
      // Dois "Alterar" (NOME e E-MAIL); o segundo abre o modal de troca de e-mail.
      await page.getByText('Alterar').nth(1).click();
      await page.getByText('Alterar E-mail').waitFor();
    },
  },
  {
    nome: 'mobile-dados-exclusao',
    rota: '/minha-conta/dados',
    espera: 'Dados Cadastrais',
    perfil: PERFIL,
    acao: async (page) => {
      await page.getByText('Excluir Conta').click();
      await page.getByText('Tem certeza?').waitFor();
    },
  },
  // Gestão de Equipe (organizador): lista e cadastro de novo membro.
  { nome: 'mobile-equipe', rota: '/minha-conta/equipe', espera: 'Gestão de Equipe', perfil: PERFIL_ORG },
  {
    nome: 'mobile-equipe-novo-membro',
    rota: '/minha-conta/equipe',
    espera: 'Gestão de Equipe',
    perfil: PERFIL_ORG,
    acao: async (page) => {
      await page.getByText('Adicionar').click();
      await page.getByText('Novo Membro').waitFor();
    },
  },
];

await mkdir(OUT, { recursive: true });
await new Promise((resolve) => server.listen(PORT, resolve));

const browser = await chromium.launch();
const falhas = [];

for (const tela of TELAS) {
  const arquivo = `${OUT}/${tela.nome}.png`;
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'pt-BR',
  });
  if (tela.perfil) await autenticar(context, tela.perfil);
  const page = await context.newPage();
  try {
    // O index.tsx redireciona conforme a sessão; abrimos a rota direta (SPA).
    await page.goto(`${BASE}${tela.rota}`, { waitUntil: 'networkidle' });
    await page.getByText(tela.espera, { exact: false }).first().waitFor();
    if (tela.acao) await tela.acao(page);
    await page.waitForTimeout(400);
    await page.screenshot({ path: arquivo });
    console.log(`✔ ${arquivo}`);
  } catch (erro) {
    console.log(`✘ ${arquivo} — ${erro?.message?.split('\n')[0] ?? erro}`);
    falhas.push(tela.nome);
  } finally {
    await context.close();
  }
}

await browser.close();
server.close();

if (falhas.length) {
  console.error(`\n${falhas.length} tela(s) falharam: ${falhas.join(', ')}`);
  process.exit(1);
}
