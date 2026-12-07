# 💻 PassFlow Web (Front-end Web)

Cliente web do PassFlow, em **Next.js 16 (App Router) + TypeScript**. Consome as APIs
distribuídas pelo **API Gateway** (`src/backend/apps/api-gateway`) e não fala com
nenhum microsserviço diretamente.

O planejamento de telas e as decisões de design estão em
[docs/frontend-web.md](../../docs/frontend-web.md); os contratos consumidos estão em
[docs/backend-apis.md](../../docs/backend-apis.md).

---

## ✅ O que já está implementado

Identidade, checkout, carteira digital, pós-venda e painel do organizador:

| Tela | Rota | Requisito | Endpoints |
| :--- | :--- | :---: | :--- |
| Acesse sua conta | `/login` | RF-102 | `POST /auth/login` |
| Crie a sua conta | `/cadastro` | RF-101 | `POST /auth/register` |
| Esqueceu a senha? | `/esqueci-senha` | RF-102, RF-120 | `POST /auth/forgot-password` |
| Criar nova senha | `/reset-password?token=…` | RF-102, RF-120 | `POST /auth/reset-password` |
| Minha conta | `/minha-conta` | RF-101, RF-103 | `GET`/`PATCH`/`DELETE /users/me` |
| Checkout e pagamento | `/checkout`, `/payment/*` | RF-109, RF-111, RF-112 | `POST /reservations`, `POST /orders` |
| Carteira digital, pedidos e reembolso | `/carteira` | RF-113, RF-115, RF-116, RF-120 | `GET /tickets/me`, `GET /orders/me`, `POST /orders/:id/refund`, `GET /events/:id` |
| QR Code e transferência | `/carteira/[id]` | RF-114, RF-115, RF-120 | `GET /tickets/:id`, `POST /tickets/:id/transfer`, `GET /events/:id` |
| Painel do organizador | `/painel` | RF-119 | `GET /events/mine` |
| Indicadores do evento | `/painel/[eventId]` | RF-119 | `GET /events/:id`, `GET /dashboard/events/:eventId` |
| (sair) | — | RF-102 | `POST /auth/logout` |
| Ajuda e Contato | `/ajuda`, `/contato` | RF-120 | — |

> A rota `/reset-password` precisa continuar com este caminho: é o destino do link
> enviado por e-mail (`PASSWORD_RESET_URL` no `.env` do backend).

---

## 🛠️ Como executar

### Portaria — RF-117 e RF-118

A rota `/painel/portaria` permite selecionar um evento publicado, ler seu QR Code pela
câmera ou digitar o código do ingresso. A operação de leitura exige uma conta com perfil
`gate_operator`, conforme a autorização do backend em `POST /tickets/validate`.
Organizador e administrador da organização recebem orientação e atalhos para
equipe e eventos, sem controles para registrar entradas.
Após entrar, o operador encontra o atalho **Portaria** no menu principal.

O cabeçalho desta rota é próprio (`src/app/painel/portaria/PortariaHeader.tsx`), com CSS
isolado. O layout o seleciona somente na Portaria e mantém o cabeçalho original
nas demais páginas.

O catálogo é paginado: o módulo extrai `items` e carrega as páginas seguintes.

O resultado distingue entrada liberada, ingresso já utilizado, cancelado,
inexistente e de outro evento. A próxima leitura depende de uma ação explícita
do operador, evitando o reenvio contínuo do mesmo QR. Em falhas de rede, a tela
não libera a entrada nem repete automaticamente uma operação que pode já ter
sido registrada. O código mantém maiúsculas e minúsculas conforme o ingresso.

O visual segue o [wireframe de portaria no Figma](https://www.figma.com/design/69EzKAR3jHMaL3CCN3euis/PassFlow?node-id=292-6625).
Os cartões e a navegação se reorganizam no celular. Os indicadores e o histórico
se referem às últimas 50 validações da sessão neste dispositivo e evento; não
representam os totais de outros operadores. Trocar de evento ou recarregar limpa
esse histórico local, preservando os registros confirmados no backend.

No computador, use `http://localhost:3100/painel/portaria`. Para a câmera no navegador
do celular, publique o site e a API com HTTPS e configure as origens permitidas
no backend. Um endereço HTTP da rede local pode servir a digitação manual,
mas não oferece o contexto seguro necessário à câmera. A câmera só é solicitada
após **Ativar câmera**, não usa áudio e é encerrada ao sair ou mudar para código
manual. A leitura usa [jsQR](https://github.com/cozmo/jsQR).

Os testes de `src/app/painel/portaria/__tests__` verificam permissões por perfil,
contratos de validação, recusas, falha de conexão, bloqueio de reenvio e liberação
da câmera. São testes com dependências simuladas; a câmera física e a integração
com banco real exigem validação adicional no ambiente de execução.


As [comprovações de testes da Portaria](../../docs/evidencias-portaria-web.md)
incluem resultados automatizados e capturas de navegador com API simulada.

### 1. Requisitos

- Node.js 22 ou superior
- O backend rodando: siga o [README do backend](../backend/README.md).
  O cliente web espera o gateway em `http://localhost:3000/api/v1`.

### 2. Instalar e configurar

```bash
cd src/frontend
npm install
cp .env.example .env.local
```

Variáveis (todas públicas — `NEXT_PUBLIC_*` vai para o bundle do navegador, então
**nenhum segredo entra aqui**):

| Variável | Padrão | Para que serve |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api/v1` | Base das chamadas ao API Gateway |
| `NEXT_PUBLIC_REQUEST_TIMEOUT_MS` | `10000` | Tempo máximo de espera por resposta |

### 3. Rodar em desenvolvimento

```bash
npm run dev     # http://localhost:3100
```

A porta **3100** não é opcional em desenvolvimento: é a origem liberada no
`CORS_ORIGINS` e a base do `PASSWORD_RESET_URL` do backend.

### 4. Testes e verificações

```bash
npm run typecheck   # tsc --noEmit
npm test            # Jest + React Testing Library
npm run build       # build de produção
```

### 5. Screenshots da documentação

As imagens da [Etapa 3](../../docs/frontend-web.md#21-telas-implementadas) são geradas por um script com Playwright, não capturadas à mão:

```bash
npx playwright install chromium   # só na primeira vez
npm run build && npm start        # num terminal
npm run screenshots               # noutro
```

O backend **não** precisa estar no ar: o script responde às chamadas do gateway com dados de exemplo, então as telas são as reais e as imagens saem sempre iguais. Ele grava em `docs/img/web/` e falha se alguma tela não renderizar ou se houver erro no console do navegador.

Vale rodar antes de abrir um *pull request*: o `jsdom` dos testes não aplica CSS, então defeitos visuais (contraste, `:hover`, quebra de layout) só aparecem aqui.

### 6. Docker

```bash
docker build -t passflow-web .
docker run -p 3100:3100 passflow-web
```

Imagem multi-stage: instala as dependências, gera o build `standalone` do Next e
na imagem final roda apenas `server.js` com um usuário sem privilégios.

---

## 🗂️ Organização do código

```
src/
├── api/                  uma função por endpoint do gateway
│   ├── auth/             login, cadastro e recuperação de senha
│   └── user/             perfil e exclusão de conta
├── app/                  rotas do App Router (uma pasta por tela)
├── components/           componentes de interface reaproveitados
├── lib/axios.ts          cliente HTTP único (token, timeout, 401)
├── providers/            estado global (AuthProvider)
├── styles/               tokens de design e fontes
└── utils/
    ├── constants/        campos zod reaproveitados pelos formulários
    ├── enums/            rotas da API, rotas do app, perfis, chaves locais
    ├── helpers/          máscara de CPF/CNPJ e mensagens de erro
    └── types/            tipos dos contratos da API
```

## 🔒 Sessão

O JWT **não passa pelo JavaScript**. No login e no cadastro o backend grava o token num cookie `HttpOnly` + `SameSite=Lax`; o navegador o reenvia sozinho (`withCredentials`) e o API Gateway o converte em `Authorization` antes de repassar aos microsserviços.

Consequências práticas para quem mexe no código:

- Não existe `setAccessToken` nem interceptor de `Authorization` — se você sentir falta de um, provavelmente está resolvendo o problema errado. Há um teste que falha se esse ponto de acesso voltar.
- Para saber se há sessão, o `AuthProvider` chama `GET /users/me` na abertura: `200` é sessão viva, `401` é visitante anônimo.
- Para sair, chame `POST /auth/logout` — o front não consegue apagar um cookie que não enxerga.
- Nada de sessão vai para `localStorage`. A única coisa guardada lá é o e-mail do "Lembrar de mim".
- Os atributos do cookie são configurados no `.env` do **backend** (`SESSION_COOKIE_*`), com padrões que já funcionam em desenvolvimento. Veja [docs/frontend-web.md](../../docs/frontend-web.md#52-proposta-de-infraestrutura-de-deploy-e-automação-de-builds).

O motivo: `localStorage` é legível por qualquer script da página, então um XSS entregaria a sessão inteira. O aplicativo móvel pode guardar o token porque lá existe armazenamento protegido pelo sistema (`expo-secure-store`); no navegador não há equivalente.

---

**Regras do projeto**

1. Toda chamada HTTP passa por `src/lib/axios.ts` — nada de `fetch` solto na tela.
2. Cada endpoint vira uma função em `src/api/<domínio>/<ação>.api.ts`.
3. Caminhos de rota ficam nos enums (`RoutesApi`, `AppRoutes`), nunca escritos à mão.
4. Formulários usam `react-hook-form` + `zod`; os limites repetem os DTOs do backend
   (`src/utils/constants/zod-fields.constant.ts`).
5. A interface é escrita em português, incluindo mensagens de erro.

---

## 🎨 Identidade visual

- **Tipografia**: `Roboto` no produto e `Baloo Bhaina 2` no logotipo PassFlow.
  As duas são servidas pelo próprio projeto (`public/fonts`) via `next/font/local`,
  então o build não depende do Google Fonts.
- **Ícones**: [Bootstrap Icons](https://icons.getbootstrap.com/) — o símbolo da marca
  é o `ticket-perforated`.
- **Paleta**: ⚠️ **provisória** — tirada dos wireframes (monocromática, preto sobre
  branco) até a identidade visual oficial do PassFlow ser definida. Todas as cores
  são tokens CSS no bloco `:root` de `src/styles/globals.css` e nenhum componente
  tem cor escrita direto no estilo, então adotar a paleta oficial é trocar esse
  único bloco.
