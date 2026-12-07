# 🧪 Roteiro de Testes dos Fluxos — Backend PassFlow

Roteiro para validar o backend **com o ambiente de verdade**, principalmente os fluxos que passam pelo **RabbitMQ**. Os testes automáticos (`npm test`, `npm run smoke`) não cobrem isso.

Funciona nos dois caminhos do [README](README.md#0-pré-requisitos). Onde houver diferença, o roteiro indica:

| | ☁️ **Nuvem** | 🐳 **Docker / Podman** |
| :--- | :--- | :--- |
| Banco e fila | Atlas + CloudAMQP | Contêineres na sua máquina |
| Ver/editar dados do banco | Site do Atlas → **Browse Collections** | [MongoDB Compass](https://www.mongodb.com/products/compass) conectado em `mongodb://localhost:27017` |
| Nome dos bancos | Com o seu prefixo: `seunome_orders_db` | Sem prefixo: `orders_db` |

Marque cada ✅ conforme for passando. Se algo falhar, anote o passo e mande **o print do log do serviço** (o terminal do `npm run dev` mostra o nome do serviço em cada linha; no Docker Modo B, use `docker compose logs -f <serviço>`).

> ⏱️ Tempo estimado: 30 a 40 minutos.

---

## Passo 0 — Preparar e subir

1. Atualize a branch:
   ```bash
   git fetch origin
   git checkout feat/backend-foundation
   git pull
   ```
2. Em `src/backend`:
   ```bash
   npm install
   cp .env.example .env
   ```
3. Configure e suba, de acordo com o seu caminho:

   **☁️ Nuvem**
   - No `.env`, preencha (as URIs são passadas pelo Érico em mensagem privada):
     - `MONGO_URI=...`
     - `RABBITMQ_URL=...`
     - `DEV_PREFIX=seunome_` (ex.: `symon_`). **Obrigatório**, para não misturar seus dados com os dos colegas
   - Suba tudo: `npm run dev`

   **🐳 Docker ou Podman, Modo A** (banco e fila no Docker, serviços com Node)
   - No `.env`:
     ```
     MONGO_URI=mongodb://localhost:27017
     RABBITMQ_URL=amqp://passflow:passflow@localhost:5672
     DEV_PREFIX=
     ```
   - Suba o banco e a fila: `docker compose up -d mongo rabbitmq` (Podman: `podman compose up -d mongo rabbitmq`)
   - Suba os serviços: `npm run dev`

   **🐳 Docker ou Podman, Modo B** (tudo em contêiner, sem `.env`)
   - `docker compose up --build` (Podman: `podman compose up --build`). A primeira vez demora alguns minutos.
   - Configure no `.env` do diretório `src/backend` as chaves de teste do Stripe (usadas no Passo 3).
   - ⚠️ Este modo ainda não foi testado de ponta a ponta. Se o `--build` ou algum contêiner falhar, mande o log (`docker compose logs <serviço>`). Isso já é um resultado útil do teste.

**Verificar:**
- [ ] http://localhost:3000/api/v1/health mostra `"status":"ok"` e os 5 serviços `"up"`
- [ ] No log, identity, inventory, orders e tickets mostram `Consumindo fila "..."` (o catalog não consome fila, só publica)
- [ ] No log **não** aparece `Trying to reconnect` (se aparecer, a `RABBITMQ_URL` está errada ou o contêiner do RabbitMQ ainda está subindo; espere alguns segundos)
- [ ] 🐳 Só Docker: `docker compose ps` mostra `mongo` e `rabbitmq` como `healthy` (no Modo B, os 6 serviços também aparecem rodando)

> Nos passos abaixo, "Swagger" é a documentação interativa de cada serviço: identity http://localhost:3001/docs · catalog :3002/docs · inventory :3003/docs · orders :3004/docs · tickets :3005/docs. Para rotas com 🔒, clique em **Authorize** e cole o `accessToken`.

---

## Passo 1 — Cadastro, login e perfil

No Swagger do **identity** (http://localhost:3001/docs):

1. `POST /auth/register` com um **organizador**:
   ```json
   { "name": "Organizador Teste", "email": "org@teste.com", "password": "senhaForte123", "role": "organizer" }
   ```
2. `POST /auth/register` com um **cliente**:
   ```json
   { "name": "Cliente Teste", "email": "cliente@teste.com", "password": "senhaForte123" }
   ```
3. Guarde o `accessToken` dos dois.
4. Com o token do cliente, `GET /users/me` e **guarde o `id`** (usado no Passo 3).

**Verificar:**
- [ ] O cadastro devolve `accessToken` e `user`, **sem** `passwordHash`
- [ ] Repetir o mesmo e-mail dá **409** `"E-mail já cadastrado"`
- [ ] `POST /auth/login` com senha errada dá **401** `"E-mail ou senha inválidos"`
- [ ] `/users/me` devolve `id` (e não `_id`)

**Perfil / Minha Conta e recuperação de senha (RF-101, RF-102, RF-103)** — crie um terceiro usuário só para isto, porque ele será excluído no fim:

1. `PATCH /users/me` com `{ "name": "Novo Nome" }` → devolve o perfil com o nome novo
2. `PATCH /users/me` com `{ "newPassword": "outraSenha123" }` (sem a atual) → **400**; com `currentPassword` errada → **400** `"Senha atual incorreta"`; com a correta → **200**, e o login passa a aceitar só a senha nova
3. `POST /auth/forgot-password` com o e-mail → **204**. Com o EmailJS configurado (README, seção 1.5), chega um e-mail com o link `PASSWORD_RESET_URL?token=...` e o log do identity mostra `[Email] Enviado com sucesso`. O token nunca é gravado em logs.
4. Copie o `token` do link recebido e faça `POST /auth/reset-password` com `{ "token": "<token recebido>", "newPassword": "resetada123" }` → **204**; repetir o mesmo token → **400**. Para receber o e-mail, cadastre o usuário de teste com um endereço que você acesse
5. `DELETE /users/me` → **204**

**Verificar:**
- [ ] `forgot-password` com e-mail inexistente também dá **204** (não revela quem está cadastrado)
- [ ] O link do e-mail aponta para `PASSWORD_RESET_URL` do `.env` (não para um `localhost` fixo)
- [ ] `POST /auth/register` com `"name": "   "` dá **400** (e não 500)
- [ ] Pelo gateway (`http://localhost:3000/api/v1`), com o token obtido **antes** de trocar a senha no item 2, `GET /users/me` dá **401** `"Sessão encerrada. Faça login novamente"` (pode levar até 30 s); com um token de login novo, **200**
- [ ] Pelo gateway, `POST /auth/login` com senha errada 11 vezes seguidas para o mesmo e-mail: da 11ª em diante dá **429** `"Muitas tentativas..."`. Para liberar, espere 15 minutos ou reinicie o identity-service
- [ ] Depois do `DELETE`, `GET /users/me` com o mesmo token dá **404** no Swagger do identity e **401** `"Sessão encerrada..."` pelo gateway (que barra o token em todos os serviços); o login dá **401** e o mesmo e-mail pode ser cadastrado de novo
- [ ] No banco, o documento continua lá com `name: "Usuário removido"`, e-mail `removido+<id>@passflow.invalid` e `deletedAt` preenchido (pedidos e ingressos antigos continuam apontando para o `userId`)
- [ ] `POST /users` (criar operador) com token de cliente dá **403**

---

## Passo 2 — Publicar evento cria o estoque (catalog → fila → inventory)

No Swagger do **catalog** (http://localhost:3002/docs), com o token do **organizador**:

1. `POST /events`:
   ```json
   {
     "title": "Show de Teste",
     "category": "show",
     "kind": "sectored",
     "venue": { "name": "Arena Teste", "city": "Belo Horizonte" },
     "startsAt": "2026-12-10T20:00:00-03:00",
     "sectors": [
       { "name": "Pista", "capacity": 100, "priceCents": 5000 },
       { "name": "Camarote", "capacity": 20, "priceCents": 15000 }
     ]
   }
   ```
2. **Guarde** o `id` do evento e o `id` do setor "Pista" (em `sectors[0].id`).
3. Para testar a edição dos dados básicos, use `PATCH /events/{id}`:
    ```json
    {
       "title": "Show de Teste Atualizado",
       "description": "Evento atualizado pelo Swagger",
       "venue": { "name": "Arena Teste 2", "city": "Belo Horizonte" }
    }
    ```
4. Para testar RF-105/RF-106 antes da publicação, use `PUT /events/{id}/sectors`:
    ```json
    {
       "sectors": [
          {
             "name": "Pista",
             "capacity": 3,
             "priceCents": 5000,
             "seats": [
                { "code": "A1", "row": "A", "number": 1 },
                { "code": "A2", "row": "A", "number": 2 },
                { "code": "PcD", "accessible": true }
             ]
          }
       ]
    }
    ```
5. `POST /events/{id}/publish`
6. Depois de publicado, repita `PUT /events/{id}/sectors` adicionando um assento.
    A resposta esperada é **409 Conflict**, pois o estoque já foi criado.

**Verificar:**
- [ ] Antes de publicar, `GET /events` (sem token) **não** mostra o evento (é rascunho)
- [ ] Depois de publicar, o evento aparece em `GET /events?q=Teste`
- [ ] `PATCH /events/{id}` devolve o evento com o título/local atualizados
- [ ] `PUT /events/{id}/sectors` salva capacidade 3 e os 3 assentos, incluindo o assento acessível
- [ ] Alterar setores depois da publicação devolve **409 Conflict**
- [ ] No navegador, http://localhost:3000/api/v1/inventory/events/{id-do-evento} mostra os 2 setores com `available` **100** e **20**. Este é o teste da fila: o estoque foi criado pela mensagem `event.published`
- [ ] Publicar de novo dá **409**

---

## Passo 3 — Checkout Stripe aprovado emite os ingressos (orders → fila → tickets, inventory, identity)

1. No `.env`, configure `STRIPE_SECRET_KEY` com uma chave `sk_test_...` do painel Stripe e defina as URLs de sucesso e cancelamento.
   A reserva dura pelo menos 35 minutos para respeitar o tempo mínimo de expiração do Checkout Stripe.
2. Em outro terminal, encaminhe os webhooks locais para o serviço orders:
   ```bash
   stripe listen --forward-to localhost:3004/api/v1/payments/webhook
   ```
   Copie o segredo `whsec_...` mostrado pelo Stripe CLI para `STRIPE_WEBHOOK_SECRET` no `.env` e reinicie os serviços.
3. Com o token do cliente, crie uma reserva em `POST /reservations` e depois envie o `id` retornado em `POST /orders`:
   ```json
   { "reservationId": "<id da reserva>" }
   ```
4. Abra o `paymentUrl` retornado pelo pedido. Na tela do Stripe Checkout, use o cartão de teste `4242 4242 4242 4242`, uma validade futura e qualquer CVC.

**Verificar:**
- [ ] O Stripe CLI registra `checkout.session.completed` e o pedido fica com `status: "paid"` e `paidAt` preenchido
- [ ] No banco (Atlas ou Compass), o pedido ficou com `status: "paid"` e `paidAt` preenchido
- [ ] No Swagger do **tickets** (http://localhost:3005/docs), com o token do **cliente**, `GET /tickets/me` mostra **2 ingressos**, cada um com um `code` diferente
- [ ] No log do **identity** aparece `[stub] Confirmação do pedido ... para cliente@teste.com` (notificação, RF-120)
- [ ] Repetir o mesmo evento Stripe não cria ingressos novos (a emissão é idempotente)
- [ ] Webhook com assinatura inválida dá **401**

---

## Passo 4 — Reserva vencida cancela o pedido (inventory → fila → orders)

1. No banco de dados → banco `seunome_inventory_db` (🐳 `inventory_db`) → coleção `reservations` → **Insert Document**:
   ```json
   {
     "userId": "<id do cliente>",
     "eventId": "<id do evento>",
     "status": "pending",
     "expiresAt": { "$date": "2020-01-01T00:00:00Z" },
     "items": []
   }
   ```
2. Copie o `_id` dessa reserva.
3. No banco `seunome_orders_db` (🐳 `orders_db`) → `orders`, insira outro pedido **igual ao do Passo 3**, mas com `"reservationId": "<_id da reserva>"`.
4. Espere até **30 segundos** (o job de expiração roda a cada 30s).

**Verificar:**
- [ ] A reserva ficou com `status: "expired"`
- [ ] O pedido ficou com `status: "cancelled"`
- [ ] No log do inventory aparece `reserva(s) vencida(s) processada(s)`

---

## Passo 5 — Validação na portaria (RF-117/118)

1. No banco de dados → banco `seunome_identity_db` (🐳 `identity_db`) → `users` → edite o **organizador** e troque `role` para `"gate_operator"`.
2. Faça **login de novo** com esse usuário (o perfil vai dentro do token, então o token antigo não serve).
3. Pegue o `code` de um ingresso do Passo 3 (`GET /tickets/me` com o token do cliente).
4. No Swagger do **tickets**, com o token do operador, `POST /tickets/validate`:
   ```json
   { "code": "<code do ingresso>" }
   ```

**Verificar:**
- [ ] 1ª leitura: `"allowed": true`
- [ ] 2ª leitura do mesmo código: `"allowed": false, "reason": "already_used"`
- [ ] Código inventado (ex.: `"code": "0000000000000000"`): `"reason": "not_found"`
- [ ] Com o token do **cliente**, a mesma rota dá **403**

---

## Passo 6 — Resiliência sem RabbitMQ

**☁️ Nuvem:** pare o `npm run dev` (`Ctrl+C`), troque a senha na `RABBITMQ_URL` do `.env` por uma errada e rode `npm run dev` de novo.

**🐳 Docker ou Podman:** com tudo rodando, derrube só o RabbitMQ:
```bash
docker compose stop rabbitmq
```

**Verificar:**
- [ ] O log mostra `Trying to reconnect` (esperado)
- [ ] Mesmo assim, `/health` mostra todos `up` e o **login funciona**
- [ ] ☁️ Volte a `RABBITMQ_URL` correta no final e reinicie o `npm run dev`
- [ ] 🐳 Suba o RabbitMQ de novo com `docker compose start rabbitmq`. Em até 1 minuto, os serviços **reconectam sozinhos** (o log volta a mostrar `Consumindo fila` ou para de mostrar `Trying to reconnect`). Para confirmar, repita o Passo 2 com um evento novo: o estoque deve ser criado

---

## Passo 7 — Rotas ainda não implementadas

- [ ] `PATCH /events/{id}` (catalog, com o token do organizador **guardado no Passo 1**) responde **501** `"... ainda não implementada (RF-104)"`. É o comportamento esperado das rotas que ainda estão como TODO

---

## Resultado

Mande no grupo:
- quais passos passaram ✅ e quais falharam ❌;
- para cada falha: o passo, o que aconteceu e o print do log.

Para limpar os dados de teste: ☁️ no Atlas, apague os bancos que começam com o seu `DEV_PREFIX`; 🐳 no Docker, rode `docker compose down -v` (apaga todo o banco local).
