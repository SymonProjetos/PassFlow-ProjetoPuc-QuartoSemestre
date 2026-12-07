/**
 * Captura as telas do cliente web para a documentação da Etapa 3
 * (docs/frontend-web.md, seção 2.1).
 *
 *   npm run build && npm start      # num terminal
 *   npm run screenshots             # noutro
 *
 * O backend NÃO precisa estar no ar: as chamadas ao API Gateway são
 * respondidas aqui com dados de exemplo, então as telas são as reais e as
 * imagens saem sempre iguais — o que evita ruído de diff no repositório.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.SCREENSHOT_BASE_URL ?? 'http://localhost:3100';
const API = 'http://localhost:3000/api/v1';
const OUT = process.argv[2] ?? '../../docs/img/web';

/** Perfil devolvido no lugar do identity-service (mesmo formato de GET /users/me). */
const PERFIL = {
  id: '6650f0c2a1b2c3d4e5f60718',
  name: 'Eventos Extraordinários',
  email: 'mariana@email.com',
  role: 'organizer',
  document: '11222333000181',
  contactEmail: 'contato@eventosextra.com',
  phone: '(31) 99999-9999',
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

/** Perfil de CLIENTE devolvido em GET /users/me (tela "Meu Perfil"). */
const CLIENTE = {
  id: '6650f0c2a1b2c3d4e5f60720',
  name: 'Mariana Lopes',
  email: 'mariana@email.com',
  role: 'customer',
  document: '11144477735',
  contactEmail: null,
  phone: null,
  createdAt: '2026-10-06T14:32:00.000Z',
  updatedAt: '2026-10-06T15:10:00.000Z',
};

/** Equipe devolvida em GET /users/me/team (Gestão de Equipe). */
const EQUIPE = [
  { id: 'm0', name: 'Beatriz Almeida', email: 'beatriz.almeida@eventosextra.com', role: 'org_admin', createdAt: '2026-10-06T10:00:00.000Z' },
  { id: 'm1', name: 'João Silva', email: 'joao.silva@passflow.com', role: 'box_office', createdAt: '2026-10-07T10:00:00.000Z' },
  { id: 'm2', name: 'Maria Fernandes', email: 'maria.f@passflow.com', role: 'gate_operator', createdAt: '2026-10-08T10:00:00.000Z' },
  { id: 'm3', name: 'Ricardo Santos', email: 'ricardo.santos@passflow.com', role: 'gate_operator', createdAt: '2026-10-09T10:00:00.000Z' },
];

/** Dados de exemplo para eventos, ingressos e pedidos (RF-109, RF-111, RF-112, RF-113). */
const EVENTO_EXEMPLO = {
  id: 'ev1',
  title: 'Festival PassFlow 2026',
  description: 'O maior festival de música e tecnologia de Minas Gerais.',
  status: 'published',
  category: 'show',
  city: 'Belo Horizonte',
  venue: { name: 'Esplanada Mineirão', city: 'Belo Horizonte' },
  startsAt: '2026-11-20T21:00:00.000Z',
  kind: 'general_admission',
  sectors: [
    { id: 'sec1', name: 'Pista VIP', capacity: 500, priceCents: 15000 },
    { id: 'sec2', name: 'Camarote Open Bar', capacity: 100, priceCents: 35000 },
  ],
};

const INGRESSO_EXEMPLO = {
  id: 'tkt1',
  code: '9f8e7d6c5b4a39281706f5e4d3c2b1a0',
  issueKey: 'ord1:0:0',
  orderId: 'ord1',
  userId: '6650f0c2a1b2c3d4e5f60720',
  eventId: 'ev1',
  sectorId: 'sec1',
  seatId: 'A-12',
  status: 'valid',
  usedAt: null,
  createdAt: '2026-10-25T14:00:00.000Z',
};

const PEDIDO_EXEMPLO = {
  id: 'ord1',
  userId: '6650f0c2a1b2c3d4e5f60720',
  reservationId: 'res1',
  status: 'paid',
  totalCents: 15000,
  paidAt: '2026-10-25T14:00:00.000Z',
  items: [
    {
      eventId: 'ev1',
      sectorId: 'sec1',
      seatId: 'A-12',
      quantity: 1,
      unitPriceCents: 15000,
    },
  ],
  createdAt: '2026-10-25T13:58:00.000Z',
};

const CORS = {
  'access-control-allow-origin': BASE,
  'access-control-allow-credentials': 'true',
  'content-type': 'application/json',
};

/** Responde no lugar do backend: as telas são reais, só os dados são de exemplo. */
async function mockApi(page, { autenticado, cliente }) {
  await page.route(`${API}/**`, async (route) => {
    const url = route.request().url();

    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: { ...CORS, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
      });
    }

    if (url.includes('/users/me/team')) {
      const metodo = route.request().method();
      if (metodo === 'POST') {
        const corpo = JSON.parse(route.request().postData() ?? '{}');
        return route.fulfill({
          status: 201,
          headers: CORS,
          body: JSON.stringify({
            id: 'novo-membro',
            name: corpo.name ?? 'Ana Souza',
            email: corpo.email ?? 'ana.souza@email.com',
            role: corpo.role ?? 'gate_operator',
            createdAt: '2026-11-05T10:00:00.000Z',
            temporaryPassword: 'Px7f-29tqA',
          }),
        });
      }
      if (metodo === 'DELETE') return route.fulfill({ status: 204, headers: CORS, body: '' });
      return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify(EQUIPE) });
    }

    if (url.includes('/users/me')) {
      return autenticado
        ? route.fulfill({
            status: 200,
            headers: CORS,
            body: JSON.stringify(cliente ? CLIENTE : PERFIL),
          })
        : route.fulfill({
            status: 401,
            headers: CORS,
            body: JSON.stringify({ statusCode: 401, message: 'Sessão encerrada' }),
          });
    }

    if (url.includes('/events')) {
      if (url.endsWith('/events') || url.includes('/events?')) {
        return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify([EVENTO_EXEMPLO]) });
      }
      return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify(EVENTO_EXEMPLO) });
    }

    if (url.includes('/tickets')) {
      if (url.includes('/tickets/me')) {
        return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify([INGRESSO_EXEMPLO]) });
      }
      return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify(INGRESSO_EXEMPLO) });
    }

    if (url.includes('/orders')) {
      return route.fulfill({ status: 200, headers: CORS, body: JSON.stringify([PEDIDO_EXEMPLO]) });
    }

    if (url.includes('/reservations')) {
      return route.fulfill({
        status: 200,
        headers: CORS,
        body: JSON.stringify({
          id: 'res1',
          userId: '6650f0c2a1b2c3d4e5f60720',
          eventId: 'ev1',
          status: 'pending',
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          items: [{ sectorId: 'sec1', quantity: 2 }],
          createdAt: new Date().toISOString(),
        }),
      });
    }

    return route.fulfill({ status: 204, headers: CORS, body: '' });
  });
}

const TELAS = [
  { nome: 'web-login', rota: '/login', espera: 'Acesse sua conta' },
  { nome: 'web-cadastro-cliente', rota: '/cadastro', espera: 'Crie a sua conta' },
  {
    nome: 'web-cadastro-organizador',
    rota: '/cadastro',
    espera: 'Crie a sua conta',
    acao: async (page) => {
      await page.getByRole('tab', { name: 'Quero Criar Eventos' }).click();
      await page.getByLabel('CPF/CNPJ').waitFor();
    },
  },
  { nome: 'web-esqueci-senha', rota: '/esqueci-senha', espera: 'Esqueceu a senha?' },
  {
    nome: 'web-reset-password',
    rota: `/reset-password?token=${'a'.repeat(64)}`,
    espera: 'Criar nova senha',
  },
  // As telas de "Configurações da Conta" do organizador (Perfil da Empresa e
  // Gestão de Equipe) migraram para /painel/configuracoes — um painel de desktop,
  // documentado junto do restante do painel do organizador, não com as telas de
  // identidade desta etapa.
  {
    nome: 'web-meu-perfil',
    rota: '/minha-conta',
    espera: 'Meu Perfil',
    autenticado: true,
    cliente: true,
  },
  {
    nome: 'web-meu-perfil-alterar-email',
    rota: '/minha-conta',
    espera: 'Meu Perfil',
    autenticado: true,
    cliente: true,
    acao: async (page) => {
      await page.getByRole('button', { name: 'Alterar', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('heading', { name: 'Alterar e-mail' }).waitFor();
      await dialog.getByLabel('Novo e-mail').fill('mariana.nova@email.com');
      await dialog.getByLabel('Senha atual').fill('senhaForte123');
    },
  },
  {
    nome: 'web-meu-perfil-exclusao',
    rota: '/minha-conta',
    espera: 'Meu Perfil',
    autenticado: true,
    cliente: true,
    acao: async (page) => {
      await page.getByRole('button', { name: 'Eliminar Conta' }).click();
      await page.getByRole('heading', { name: 'Tem a certeza?' }).waitFor();
    },
  },
  {
    nome: 'web-confirmar-email',
    rota: `/confirmar-email?token=${'a'.repeat(64)}`,
    espera: 'E-mail alterado!',
  },
  {
    nome: 'web-login-erro',
    rota: '/login',
    espera: 'Acesse sua conta',
    acao: async (page) => {
      await page.getByLabel('E-mail').fill('nao-e-email');
      await page.getByRole('button', { name: 'Login' }).click();
      await page.getByText('Informe um e-mail válido').waitFor();
    },
  },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

// Falhas são acumuladas e NÃO interrompem o restante: uma tela quebrada (ex.: de
// outra entrega) não deve impedir a geração de todas as demais, inclusive das
// versões mobile, que rodam no segundo passo. No fim, o processo sai com código
// 1 se alguma tela falhou, para a falha continuar visível na integração contínua.
const falhas = [];

for (const largura of [1440, 390]) {
  const sufixo = largura === 390 ? '-mobile' : '';
  const context = await browser.newContext({
    viewport: { width: largura, height: largura === 390 ? 844 : 900 },
    // 1x: as imagens vão para a documentação, onde são exibidas reduzidas.
    // Em 2x o conjunto passa de 3 MB no repositório sem ganho de leitura.
    deviceScaleFactor: 1,
    locale: 'pt-BR',
  });

  for (const tela of TELAS) {
    const arquivo = `${OUT}/${tela.nome}${sufixo}.png`;
    const page = await context.newPage();
    const erros = [];
    page.on('console', (m) => {
      // O 401 da conferência de sessão é esperado em quem não entrou.
      const esperado = m.text().includes('401');
      if (m.type() === 'error' && !esperado) erros.push(m.text());
    });

    try {
      await mockApi(page, { autenticado: tela.autenticado ?? false, cliente: tela.cliente ?? false });
      await page.goto(`${BASE}${tela.rota}`, { waitUntil: 'networkidle' });
      await page.getByText(tela.espera, { exact: false }).first().waitFor();
      if (tela.acao) await tela.acao(page);

      // Tira o ponteiro de cima do último elemento clicado: sem isso a imagem
      // sai com um estado :hover que não representa a tela em repouso.
      await page.mouse.move(0, 0);

      // Volta ao topo antes de capturar. O cabeçalho é `position: sticky`, e numa
      // captura `fullPage` o navegador costura o documento inteiro mantendo o
      // elemento fixo na posição de rolagem — ele apareceria no meio da imagem.
      // Para quem usa a tela isso não acontece: o cabeçalho fica no topo da janela.
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForFunction(() => window.scrollY === 0);

      await page.waitForTimeout(250); // deixa as fontes assentarem

      await page.screenshot({ path: arquivo, fullPage: true });
      console.log(`${erros.length ? '!' : '✔'} ${arquivo}${erros.length ? ` — console: ${erros.join(' | ')}` : ''}`);
      if (erros.length) falhas.push(`${arquivo} — console: ${erros.join(' | ')}`);
    } catch (erro) {
      const motivo = erro?.message?.split('\n')[0] ?? String(erro);
      console.log(`✘ ${arquivo} — ${motivo}`);
      falhas.push(`${arquivo} — ${motivo}`);
    } finally {
      await page.close();
    }
  }
  await context.close();
}

await browser.close();

if (falhas.length) {
  console.error(`\n${falhas.length} tela(s) falharam:`);
  for (const falha of falhas) console.error(`  - ${falha}`);
  process.exit(1);
}
