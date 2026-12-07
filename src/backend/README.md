# 📦 Backend PassFlow — Manual da Equipe

API Gateway + 5 microsserviços em **NestJS + TypeScript**, com **MongoDB** (um banco por serviço) e **RabbitMQ** para mensagens assíncronas. Arquitetura definida em [docs/contexto.md, seção 4](../../docs/contexto.md#4-arquitetura-da-solução).

**Sumário:** [Visão geral](#visão-geral) · [0. Pré-requisitos](#0-pré-requisitos) · [1. Configurar](#1-configurar-uma-vez-só) · [2. Executar](#2-executar) · [3. Onde colocar o seu código](#3-onde-colocar-o-seu-código) · [4. Como implementar uma demanda](#4-como-implementar-uma-demanda-passo-a-passo) · [5. Regras do projeto](#5-regras-do-projeto) · [6. Fluxo no Git](#6-fluxo-no-git) · [7. Para quem faz o front](#7-para-quem-faz-o-front-web-e-mobile) · [8. Problemas comuns](#8-problemas-comuns) · [9. Por que MongoDB](#9-por-que-mongodb)

---

## Visão geral

```
Web (Next.js) / Mobile (React Native)
        │  HTTPS/JSON — SEMPRE pelo gateway
        ▼
  api-gateway :3000 ──┬──▶ identity-service  :3001 ─▶ identity_db   (usuários, login, notificações)
                      ├──▶ catalog-service   :3002 ─▶ catalog_db    (eventos, setores, assentos)
                      ├──▶ inventory-service :3003 ─▶ inventory_db  (estoque e reservas)
                      ├──▶ orders-service    :3004 ─▶ orders_db     (pedidos, pagamentos, relatórios)
                      └──▶ tickets-service   :3005 ─▶ tickets_db    (ingressos, validação na portaria)

RabbitMQ (eventos assíncronos):
  catalog   ── event.published ─────────▶ inventory      (cria o estoque do evento)
  orders    ── order.paid ──────────────▶ tickets        (emite os ingressos)
                                       ▶ inventory      (confirma a reserva)
                                       ▶ identity       (e-mail de confirmação)
  orders    ── order.cancelled ─────────▶ inventory      (devolve a vaga)
  inventory ── reservation.expired ────▶ orders         (cancela pedido não pago)
```

### Estrutura de pastas

```
src/backend/
├── apps/                          ← um serviço por pasta (cada um é um processo separado)
│   ├── api-gateway/src/
│   │   ├── routes.ts              ← tabela prefixo → serviço (registre prefixos novos aqui)
│   │   ├── dashboard.controller.ts← agrega vendas + público para o Dashboard (RF-119)
│   │   └── edge-auth.middleware.ts
│   ├── identity-service/src/
│   │   ├── auth/                  ← cadastro, login, recuperação de senha (RF-101, RF-102)
│   │   ├── users/                 ← perfil, atualização, exclusão de conta (RF-101, RF-103)
│   │   └── notifications/         ← e-mails disparados por eventos (RF-120)
│   ├── catalog-service/src/
│   │   └── events/                ← eventos, setores, mapa de assentos, busca (RF-104 a RF-108)
│   ├── inventory-service/src/
│   │   ├── stock/                 ← estoque por setor, assentos ocupados, disponibilidade (RF-108)
│   │   └── reservations/          ← reserva temporária e expiração (RF-109, RF-110)
│   ├── orders-service/src/
│   │   ├── orders/                ← pedido, histórico, reembolso (RF-111, RF-116)
│   │   ├── payments/              ← parceiro de pagamento e webhook (RF-111, RF-112)
│   │   └── reports/               ← vendas por evento para o dashboard (RF-119)
│   └── tickets-service/src/
│       ├── tickets/               ← carteira, QR, transferência (RF-113, RF-114, RF-115)
│       └── checkin/               ← validação na portaria, público presente (RF-117, RF-118, RF-119)
├── libs/common/src/               ← código compartilhado, importado como '@passflow/common'
│   ├── auth/                      ← @Public, @Roles, @CurrentUser, UserRole, guards JWT
│   ├── database/mongo.ts          ← mongoConnection(), defaultJson, isDuplicateKeyError
│   ├── messaging/events.ts        ← nomes das filas/eventos e o formato de cada mensagem
│   ├── pipes/                     ← ParseObjectIdPipe
│   ├── bootstrap/, filters/, health/
├── .env.example                   ← modelo das variáveis de ambiente
├── docker-compose.yml             ← OPCIONAL
└── Dockerfile                     ← usado no deploy
```

Dentro de cada funcionalidade, o padrão é sempre o mesmo:

| Arquivo | Para quê |
| :--- | :--- |
| `*.controller.ts` | Rotas HTTP. Só recebe a requisição, valida e chama o service. **Sem regra de negócio.** |
| `*.service.ts` | Regra de negócio e acesso ao banco. |
| `*.schema.ts` | Formato do documento no MongoDB (Mongoose). |
| `dto/*.dto.ts` | Formato e validação do corpo da requisição (`class-validator`). |
| `*.consumer.ts` | Recebe mensagens do RabbitMQ (`@EventPattern`). |
| `*.spec.ts` | Testes de unidade, ao lado do arquivo testado. |
| `*.module.ts` | Liga tudo acima. |

---

## 0. Pré-requisitos

- **Node.js 20 ou superior** → https://nodejs.org (confira com `node -v`)
- **Git**
- Um editor (VS Code recomendado)

**Escolha um dos dois caminhos** para o banco (MongoDB) e a fila (RabbitMQ):

| Caminho | Precisa de | Configuração |
| :--- | :--- | :--- |
| **Nuvem (padrão)** | Só Node | Atlas + CloudAMQP gratuitos (seções 1.2 a 1.4) |
| **Docker ou Podman** | [Docker Desktop](https://www.docker.com/products/docker-desktop) ou [Podman](https://podman.io) | Banco e fila rodam na sua máquina, sem criar contas (seção 1.6) |

---

## 1. Configurar (uma vez só)

### 1.1 Instalar as dependências

```bash
cd src/backend
npm install
cp .env.example .env
```

### 1.2 MongoDB Atlas (banco)

> Basta **uma pessoa** criar o cluster e passar a URI para o grupo **em mensagem privada**. **Nunca** coloque a URI no Git.

1. Crie a conta em https://www.mongodb.com/cloud/atlas/register
2. **Create** → escolha **M0 (Free)** → região mais próxima (ex.: São Paulo) → **Create Deployment**
3. Em **Security → Database Access**: crie um usuário e uma senha (guarde a senha)
4. Em **Security → Network Access**: **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`). Serve para o desenvolvimento; em produção, restrinja.
5. Em **Database → Connect → Drivers**: copie a string `mongodb+srv://...`, troque `<db_password>` pela senha e cole em `MONGO_URI` no seu `.env`

### 1.3 CloudAMQP (RabbitMQ)

1. Crie a conta em https://www.cloudamqp.com → **Create New Instance** → plano **Little Lemur (Free)**
2. Abra a instância e copie a **AMQP URL** (`amqps://...`) para `RABBITMQ_URL` no `.env`

### 1.4 Seu prefixo pessoal

Como todos usam o mesmo Atlas e o mesmo CloudAMQP, defina no seu `.env`:

```
DEV_PREFIX=seunome_
```

Assim seus bancos (`seunome_identity_db`) e suas filas (`seunome_tickets_events`) ficam separados dos colegas. **Sem isso, o serviço de um colega pode consumir as suas mensagens.**

### 1.5 Recuperação de senha e e-mails (identity-service)

O link de redefinição de senha (RF-102) e as notificações (RF-120) são enviados por e-mail via [EmailJS](https://dashboard.emailjs.com). No `.env`:

```
PASSWORD_RESET_URL=http://localhost:3100/reset-password
EMAILJS_SERVICE_ID=...
EMAILJS_TEMPLATE_ID=...
EMAILJS_PUBLIC_KEY=...
EMAILJS_PRIVATE_KEY=...
```

- `PASSWORD_RESET_URL` é a tela do front que recebe o token (o backend acrescenta `?token=...`). É **obrigatória**: sem ela o identity-service não sobe. Em produção, aponte para o domínio real do front.
- As chaves do EmailJS são passadas em mensagem privada, como a `MONGO_URI`. Sem elas, o serviço funciona normalmente, mas o e-mail não é enviado (aparece só um aviso no log).

### 1.6 Caminho alternativo: Docker ou Podman

Em vez de Atlas e CloudAMQP, o MongoDB e o RabbitMQ rodam em contêineres **na sua máquina**. Não precisa criar conta nem usar `DEV_PREFIX`, porque o banco é só seu. Pule as seções 1.2 a 1.4 (a 1.5 continua valendo).

> **Podman:** em todos os comandos abaixo, troque `docker compose` por `podman compose`.

Há dois modos:

**Modo A: banco e fila no Docker, serviços com Node** (recomendado para programar, porque tem hot reload)

1. Suba o banco e a fila:
   ```bash
   docker compose up -d mongo rabbitmq
   ```
2. No `.env`, use:
   ```
   MONGO_URI=mongodb://localhost:27017
   RABBITMQ_URL=amqp://passflow:passflow@localhost:5672
   DEV_PREFIX=
   ```
3. Rode os serviços normalmente com `npm run dev` (seção 2).

**Modo B: tudo em contêiner** (para testar como vai rodar no servidor)

1. Suba tudo:
   ```bash
   docker compose up --build
   ```
   Na primeira vez demora alguns minutos, porque baixa as imagens e compila os 6 serviços.
2. Configure as variáveis Stripe no `.env` (veja `.env.example`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e as URLs de sucesso/cancelamento. Para receber webhooks localmente, use o Stripe CLI conforme o [roteiro de testes](ROTEIRO-DE-TESTES.md). No Modo B, o Compose lê essas variáveis do `.env` do diretório `src/backend`.
3. **Não tem hot reload**: mudou o código, rode `docker compose up --build` de novo.

**Comandos úteis (os dois modos):**

| Para quê | Comando |
| :--- | :--- |
| Ver o que está rodando | `docker compose ps` |
| Ver o log de um serviço | `docker compose logs -f identity-service` |
| Parar tudo (mantém os dados) | `docker compose down` |
| Parar e **apagar os dados** do banco | `docker compose down -v` |

**Ver os dados do banco** (substitui a tela do Atlas): instale o [MongoDB Compass](https://www.mongodb.com/products/compass) e conecte em `mongodb://localhost:27017`.
**Painel do RabbitMQ:** http://localhost:15672 (usuário `passflow`, senha `passflow`).

---

## 2. Executar

```bash
npm run dev
```

Sobe o gateway e os 5 serviços juntos, com hot reload e logs coloridos por serviço. Para subir só um serviço: `npm run start:identity` (ou `start:catalog`, `start:inventory`, `start:orders`, `start:tickets`, `start:gateway`).

> **Com Docker:** no Modo A, suba antes `docker compose up -d mongo rabbitmq` e depois rode `npm run dev`. No Modo B, `docker compose up --build` já sobe tudo, sem `npm run dev`. Veja a seção 1.6.

| Verifique | Endereço |
| :--- | :--- |
| Tudo no ar? | http://localhost:3000/api/v1/health → todos os serviços como `"up"` |
| API (front usa sempre esta) | http://localhost:3000/api/v1 |
| Documentação interativa (Swagger) | identity http://localhost:3001/docs · catalog :3002/docs · inventory :3003/docs · orders :3004/docs · tickets :3005/docs |

### Teste rápido

```bash
# 1. cadastrar um organizador (copie o accessToken da resposta)
curl -X POST http://localhost:3000/api/v1/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Rafael\",\"email\":\"rafael@teste.com\",\"password\":\"senhaForte123\",\"role\":\"organizer\"}"

# 2. ver o próprio perfil
curl http://localhost:3000/api/v1/users/me -H "Authorization: Bearer COLE_O_TOKEN_AQUI"
```

No Swagger (`/docs`), clique em **Authorize** e cole o token para testar as rotas protegidas pelo navegador.

### Roteiro de testes dos fluxos

Para validar tudo com o ambiente de verdade (nuvem ou Docker), incluindo os fluxos pela fila (publicação de evento, pagamento, expiração de reserva, portaria), siga o **[ROTEIRO-DE-TESTES.md](ROTEIRO-DE-TESTES.md)**.

### Testes e qualidade (rode antes de abrir PR)

```bash
npm test            # testes de unidade
npm run lint        # padrão de código
npm run typecheck   # erros de tipo
npm run build       # compila os 6 serviços
npm run smoke       # sobe o build de cada serviço e confere que nenhum cai ao iniciar
```

O GitHub Actions ([backend-ci.yml](../../.github/workflows/backend-ci.yml)) roda todos eles em todo PR. PR com CI vermelho não entra.

> O `smoke` existe porque alguns erros só aparecem no build real, que é compilado arquivo por arquivo: os testes e o `typecheck` passam, mas o serviço cai ao subir (exemplo: `CannotDetermineTypeError` em schema).

---

## 3. Onde colocar o seu código

**Todas as rotas já existem.** As que ainda não foram implementadas respondem **`501 Not Implemented`** e têm um comentário `TODO(RF-xxx)` no service, com a sugestão de como fazer. Seu trabalho é substituir o `throw new NotImplementedException(...)` pela implementação.

> 💡 No VS Code, `Ctrl+Shift+F` → `TODO(RF-109)` leva direto ao ponto de cada requisito.

| RF | Tela (front) | Rota(s) | Onde implementar | Situação |
| :--- | :--- | :--- | :--- | :---: |
| RF-101 | Cadastro de Usuário | `POST /auth/register` | `identity-service/src/auth/auth.service.ts` | ✅ pronto |
| RF-101 | Perfil / Minha Conta | `GET /users/me` | `identity-service/src/users/users.service.ts` | ✅ pronto |
| RF-101 | Perfil / Minha Conta | `PATCH /users/me` | `identity-service/src/users/users.service.ts` → `updateProfile` | ✅ pronto |
| RF-101 | (admin) | `POST /users` | `identity-service/src/users/users.service.ts` → `createStaff` | ✅ pronto |
| RF-102 | Login | `POST /auth/login` | `identity-service/src/auth/auth.service.ts` | ✅ pronto |
| RF-102 | Login | `POST /auth/forgot-password`, `POST /auth/reset-password` | `identity-service/src/auth/auth.service.ts` | ✅ pronto (link enviado por e-mail via EmailJS) |
| RF-103 | Perfil / Minha Conta | `DELETE /users/me` | `identity-service/src/users/users.service.ts` → `deleteAccount` | ✅ pronto |
| RF-104 | Cadastro e Edição de Eventos | `POST /events` | `catalog-service/src/events/events.service.ts` → `create` | ✅ pronto |
| RF-104 | Cadastro e Edição de Eventos | `PATCH /events/:id`, `POST /events/:id/cancel` | `events.service.ts` → `update`, `cancel` | ✅ pronto |
| RF-104 | Cadastro e Edição de Eventos | `POST /events/:id/publish` | `events.service.ts` → `publish` | ✅ pronto |
| RF-104 | Meus Eventos (organizador) | `GET /events/mine` | `events.service.ts` → `listByOrganizer` | ✅ pronto |
| RF-105/106 | Cadastro e Edição de Eventos | `PUT /events/:id/sectors` | `events.service.ts` → `replaceSectors` | ✅ pronto |
| RF-107 | Catálogo e Busca [HOME] | `GET /events?q=&category=&city=&from=&to=` | `events.service.ts` → `listPublished` | ✅ pronto |
| RF-108 | Detalhes do Evento | `GET /events/:id` + `GET /inventory/events/:eventId` | catalog `findById` + inventory `stock/stock.service.ts` → `availability` | ✅ pronto |
| RF-109 | Checkout | `POST /reservations` | `inventory-service/src/reservations/reservations.service.ts` → `create` | 🔧 **TODO (crítico)** |
| RF-109 | Checkout | `GET /reservations/:id`, `DELETE /reservations/:id` | `reservations.service.ts` | ✅ pronto |
| RF-110 | — (automático) | job a cada 30s | `reservations.service.ts` → `expireOverdue` | ✅ pronto |
| RF-111 | Checkout | `POST /orders` | `orders-service/src/orders/orders.service.ts` → `create` + `payments/payment-gateway.ts` | 🔧 TODO |
| RF-112 | — (parceiro chama) | `POST /payments/webhook` | `orders-service/src/payments/payments.controller.ts` | ✅ pronto |
| RF-113 | Carteira / Meus Ingressos | `GET /tickets/me`, `GET /orders/me` | `tickets-service/src/tickets/tickets.service.ts` | ✅ pronto |
| RF-114 | Detalhes do Ingresso | `GET /tickets/:id` (campo `code` = conteúdo do QR) | `tickets.service.ts` → `findOne` | ✅ pronto |
| RF-115 | Detalhes do Ingresso | `POST /tickets/:id/transfer` | `tickets.service.ts` → `transfer` | 🔧 TODO |
| RF-116 | Detalhes do Ingresso | `POST /orders/:id/refund` | `orders.service.ts` → `requestRefund` | 🔧 TODO |
| RF-117/118 | Validação de Entrada | `POST /tickets/validate` | `tickets-service/src/checkin/checkin.service.ts` → `validate` | ✅ pronto |
| RF-119 | Dashboard e Indicadores | `GET /dashboard/events/:eventId` (gateway) | `orders-service/src/reports/reports.controller.ts` + `checkin.service.ts` → `attendance` | 🔧 TODO |
| RF-120 | — (automático) | fila `notifications_events` | `identity-service/src/notifications/notifications.consumer.ts` | 🔧 TODO |

Todas as rotas começam com `http://localhost:3000/api/v1`.

---

## 4. Como implementar uma demanda (passo a passo)

Exemplo: **RF-115, transferir ingresso**.

1. **Crie a branch:** `git checkout main && git pull && git checkout -b feat/rf-115-transferencia`
2. **Encontre o ponto:** `Ctrl+Shift+F` → `TODO(RF-115)` → `tickets.service.ts`. O comentário diz o que fazer.
3. **Confira o DTO** (`dto/transfer-ticket.dto.ts`). Se precisar de campo novo, adicione com os decorators de validação (`@IsEmail()`, `@IsString()`...) e `@ApiProperty()` (aparece no Swagger).
4. **Implemente no service**, substituindo o `throw new NotImplementedException(...)`. Use as exceções do Nest para erros: `NotFoundException` (404), `ForbiddenException` (403), `ConflictException` (409), `BadRequestException` (400).
5. **Escreva o teste** em `tickets.service.spec.ts`, ao lado do service. Use [checkin.service.spec.ts](apps/tickets-service/src/checkin/checkin.service.spec.ts) como modelo (ele simula o banco com `jest.fn()`).
6. **Teste de verdade** pelo Swagger (`http://localhost:3005/docs`) ou pelo gateway.
7. **Rode** `npm test && npm run lint && npm run typecheck`
8. **Abra o PR** (seção 6).

### Precisa de uma rota nova?

1. Adicione o método no controller da funcionalidade (`@Get`, `@Post`...).
2. Se o **prefixo** for novo (ex.: `/api/v1/cupons`), registre-o em [apps/api-gateway/src/routes.ts](apps/api-gateway/src/routes.ts). Senão o gateway não encaminha.
3. Rotas fixas (`/me`, `/mine`, `/validate`) devem vir **antes** de rotas com parâmetro (`/:id`) no mesmo controller.

### Precisa de dados de outro serviço?

**Nunca** acesse o banco de outro serviço. Existem duas formas:

- **Na hora (síncrono):** chame a API do outro serviço via HTTP, repassando o token do usuário:
  ```ts
  const res = await fetch(`${this.config.get('CATALOG_SERVICE_URL')}/api/v1/events/${eventId}`, {
    headers: { authorization: req.headers.authorization },
  });
  ```
- **Reagindo a algo (assíncrono):** declare o evento em [libs/common/src/messaging/events.ts](libs/common/src/messaging/events.ts) (nome, fila e formato da mensagem). Publique com `publishEvent(cliente, EVENTS.X, dados)` e consuma com `@EventPattern(EVENTS.X)` num `*.consumer.ts`. Veja [orders.service.ts](apps/orders-service/src/orders/orders.service.ts) (publica) e [tickets/order-events.consumer.ts](apps/tickets-service/src/tickets/order-events.consumer.ts) (consome).

---

## 5. Regras do projeto

| Regra | Como |
| :--- | :--- |
| **Toda rota exige login** por padrão | Use `@Public()` para liberar (ex.: catálogo) |
| **Restringir por perfil** | `@Roles(UserRole.ORGANIZER)`. Perfis: `customer`, `organizer`, `gate_operator`, `box_office`, `admin` (admin passa em tudo) |
| **Usuário logado** | `@CurrentUser() user: AuthUser` → `user.id`, `user.email`, `user.role` |
| **Ids** | São `ObjectId` do MongoDB (string de 24 caracteres). Em parâmetros de rota use `@Param('id', ParseObjectIdPipe)`; em DTOs, `@IsMongoId()` |
| **Novo schema** | `@Schema({ timestamps: true, toJSON: defaultJson })`. Assim a resposta sai com `id` em vez de `_id` |
| **Campo `enum` ou tipo composto no schema** | Declare o tipo explicitamente: `@Prop({ type: String, enum: MeuEnum })`, `@Prop({ type: String, default: null }) campo: string \| null`. Sem isso, o serviço cai ao subir com `CannotDetermineTypeError` |
| **Dinheiro** | Sempre inteiro em **centavos** (`priceCents: 15000` = R$ 150,00) |
| **Concorrência** | Nunca "ler, conferir e depois salvar". Use um único `findOneAndUpdate`/`updateOne` com a condição no filtro (veja `checkin.service.ts` e o comentário em `stock.schemas.ts`) |
| **Mensagens da fila** | O consumidor deve ser **idempotente**: a mesma mensagem pode chegar 2 vezes |
| **Segredos** | Só no `.env`. Nunca no código, nunca no Git |
| **Senhas e tokens** | Nunca em logs nem em respostas |
| **Erros** | Lance exceções do Nest. O formato da resposta já é padronizado: `{ statusCode, error, message, path, timestamp }` |

---

## 6. Fluxo no Git

Segue o processo da [seção 5.1 do contexto.md](../../docs/contexto.md#51-estratégia-de-gerenciamento):

1. Uma branch por demanda, a partir da `main` atualizada: `feat/rf-109-reserva`, `fix/login-email-maiusculo`
2. Commits pequenos, com mensagem clara: `feat(inventory): reserva atômica por setor (RF-109)`
3. Abra o PR para a `main` com: o que foi feito, o RF, como testar e print do Swagger ou do teste
4. **Pelo menos 1 colega revisa** antes do merge
5. O CI precisa estar verde
6. Atualize o status da tarefa no quadro da etapa (`docs/backend-apis.md`)

> ⚠️ Cada um commita com a **própria conta**. A avaliação da disciplina usa a autoria dos commits.

---

## 7. Para quem faz o front (web e mobile)

- **URL base:** `http://localhost:3000/api/v1`. Sempre o gateway, nunca a porta de um serviço.
- **Login:** `POST /auth/login` → guarde o `accessToken` e envie em todas as chamadas: `Authorization: Bearer <token>`
- **Perfil do usuário** está dentro do token e em `GET /users/me` (`role` define quais telas mostrar)
- **Erros** sempre vêm como `{ statusCode, message }`. `message` pode ser texto ou lista (erros de validação)
- **401** → token ausente, expirado ou de sessão encerrada (mande para o login) · **403** → perfil sem permissão · **429** → muitas tentativas no login/recuperação de senha (mostre a mensagem e espere) · **501** → rota ainda não implementada no backend
- **Troca de senha** (`PATCH /users/me` com `newPassword`) encerra todas as sessões, inclusive a atual: logo após o `200`, faça `POST /auth/login` com a senha nova e guarde o token novo
- **CORS** já libera `http://localhost:3100` (Next.js) e `http://localhost:8081` (Expo). Outra origem → adicione em `CORS_ORIGINS` no `.env`
- **Contratos:** veja os DTOs e exemplos no Swagger de cada serviço

---

## 8. Problemas comuns

| Sintoma | Causa provável / solução |
| :--- | :--- |
| `MongoServerSelectionError` / timeout ao subir | O IP não está liberado no Atlas (seção 1.2, passo 4) ou a senha na `MONGO_URI` está errada. Senha com `@`, `#` ou `/` precisa ser codificada (`@` → `%40`) |
| Log `Connection to transport failed. Trying to reconnect...` | `RABBITMQ_URL` errada ou RabbitMQ fora do ar. A API HTTP continua funcionando, mas os eventos (emissão de ingresso, expiração, publicação) não circulam até a fila conectar |
| Serviço cai ao subir com `CannotDetermineTypeError` | Campo de schema sem `type` explícito (veja a seção 5). Rode `npm run build && npm run smoke` para reproduzir |
| `EADDRINUSE: address already in use :::3001` | Já existe um processo na porta. Feche o terminal antigo ou mude a porta no `.env` |
| `/health` mostra um serviço `down` | Veja o log daquele serviço no terminal do `npm run dev` (com Docker, Modo B: `docker compose logs -f <serviço>`) |
| `401 Token inválido ou expirado` | Faça login de novo. O `JWT_SECRET` precisa ser igual em todos os serviços (é o mesmo `.env`) |
| `401 Sessão encerrada. Faça login novamente` | A senha foi trocada/redefinida ou a conta excluída depois que o token foi emitido. Faça login de novo |
| `429 Muitas tentativas` no login | Limite de tentativas (10 por e-mail a cada 15 min, 20 por minuto por IP). Espere ou reinicie o identity-service (os contadores ficam em memória) |
| Meus dados sumiram / apareceram dados estranhos | Confira o `DEV_PREFIX` no `.env` |
| `501 Not Implemented` | Rota que ainda está como TODO (seção 3) |

**Só no caminho com Docker ou Podman:**

| Sintoma | Causa provável / solução |
| :--- | :--- |
| `Cannot connect to the Docker daemon` / `docker: command not found` | O Docker Desktop não está aberto (abra e espere ficar "running") ou não está instalado |
| `port is already allocated` / `address already in use` (27017, 5672 ou 300x) | Já existe algo usando a porta: outro MongoDB instalado, um `npm run dev` rodando junto com o Modo B, ou um compose antigo. Rode `docker compose down` e feche o outro processo |
| `ECONNREFUSED 127.0.0.1:27017` no Modo A | O contêiner do banco não está no ar. Rode `docker compose up -d mongo rabbitmq` e confira com `docker compose ps` |
| No Modo B, um serviço fica reiniciando | `docker compose logs -f <serviço>` mostra o erro. Se mudou código, rode `docker compose up --build` para recompilar |
| Quero zerar o banco | `docker compose down -v` apaga os dados. Depois é só subir de novo |

---

## 9. Por que MongoDB

A Etapa 2 exige justificar e implementar um modelo NoSQL (rubricas H25a/H25b). Usamos MongoDB em todos os serviços:

- **Estrutura variável:** evento com lotação por setor (show) e evento com mapa de assentos (cinema) cabem no mesmo documento, cada um com o formato de que precisa (`catalog-service/src/events/event.schema.ts`).
- **Leitura em uma consulta:** evento + local + setores + assentos vêm juntos, sem JOIN. Isso ajuda no tempo de resposta do catálogo (RNF-203).
- **Busca textual** com índice `text` nativo (RF-107).
- **Garantia contra venda duplicada (RNF-202) sem transação:** cada alteração de estoque é **um único comando atômico condicional** num documento (`$inc` com a condição de capacidade no filtro), e assentos usam **índice único** (`eventId + seatCode`). Duas instâncias do serviço nunca vendem a mesma vaga.
- **Um banco por serviço** (database-per-service): cada serviço só enxerga o próprio banco, como pede a arquitetura de microsserviços.
