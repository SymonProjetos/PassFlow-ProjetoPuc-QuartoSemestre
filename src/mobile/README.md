# 📱 App Mobile PassFlow

Aplicativo em **React Native + TypeScript** com **Expo (SDK 57)** e **Expo Router**. Consome sempre o **API Gateway** do [backend](../backend/README.md).

Telas prontas:

| Tela | RF | Rota | Onde está o código |
| :--- | :--- | :--- | :--- |
| **Home / Catálogo e busca de eventos** | RF-107 | `/eventos` (Home `/`) | [`src/features/catalog/EventsCatalogScreen.tsx`](src/features/catalog/EventsCatalogScreen.tsx) |
| **Detalhes do evento e mapa de assentos** | RF-108 | `/eventos/[id]` | [`src/features/catalog/EventDetailScreen.tsx`](src/features/catalog/EventDetailScreen.tsx) |
| **Validação de Entrada** (portaria) | RF-117, RF-118 | `/portaria` → `/portaria/scanner` | [`src/features/checkin/`](src/features/checkin/) |
| **Acesse sua conta** (login) | RF-102 | `/login` | [`src/app/login.tsx`](src/app/login.tsx) |
| **Crie a sua conta** (cadastro) | RF-101 | `/cadastro` | [`src/app/cadastro.tsx`](src/app/cadastro.tsx) |
| **Esqueceu a senha?** | RF-102 | `/esqueci-senha` | [`src/app/esqueci-senha.tsx`](src/app/esqueci-senha.tsx) |
| **Meu Perfil** | RF-101, RF-103 | `/minha-conta` | [`src/app/minha-conta.tsx`](src/app/minha-conta.tsx) |
| **Comprar ingressos / Checkout** | RF-109, RF-111, RF-112 | `/comprar` → `/checkout` → `/pagamento/sucesso` ou `/pagamento/cancelamento` | [`src/features/commerce/`](src/features/commerce/) |
| **Carteira digital** | RF-113, RF-115, RF-116, RF-120 | `/carteira` | [`src/features/commerce/WalletScreen.tsx`](src/features/commerce/WalletScreen.tsx) |
| **Detalhe do ingresso (QR dinâmico)** | RF-114, RF-115, RF-120 | `/carteira/[id]` | [`src/features/commerce/TicketDetailScreen.tsx`](src/features/commerce/TicketDetailScreen.tsx) |
| **Dashboard do organizador** | RF-119 | `/painel` | [`src/features/dashboard/OrganizerDashboardScreen.tsx`](src/features/dashboard/OrganizerDashboardScreen.tsx) |

---

## 1. Como rodar

**Pré-requisitos:** Node.js 20+, o backend rodando (veja o [manual do backend](../backend/README.md)) e, para usar no celular, o app **Expo Go** (Play Store / App Store) no **mesmo Wi-Fi** do computador.

```bash
cd src/mobile
npm install
cp .env.example .env
```

No `.env`, aponte para o gateway. **No celular físico, `localhost` não funciona** (lá, localhost é o próprio celular):

| Onde o app roda | `EXPO_PUBLIC_API_URL` |
| :--- | :--- |
| Celular físico (Expo Go) | `http://<IP da sua máquina>:3000/api/v1` (Windows: `ipconfig` → "Endereço IPv4") |
| Emulador Android | `http://10.0.2.2:3000/api/v1` |
| Simulador iOS / navegador | `http://localhost:3000/api/v1` |

```bash
npm start
```

Leia o QR code do terminal com o Expo Go (Android) ou com a câmera (iPhone). Para ver no navegador, aperte `w` (ou rode `npm run web`). Na web não há leitura pela câmera, mas dá para validar digitando o código.

> **Navegador + backend:** o gateway precisa liberar a origem do Expo Web. No `.env` do backend, `CORS_ORIGINS` deve incluir `http://localhost:8081` (já é o padrão do `.env.example`). No celular não há CORS.

### Usuário de portaria

A tela só aceita usuários com perfil **`gate_operator`** (ou `admin`). Cadastre um usuário normalmente e:
- **Enquanto o PR #9 (identity) não entrar:** troque o `role` dele para `"gate_operator"` no banco (Atlas ou Compass → `identity_db` → `users`) e faça login de novo.
- **Depois do PR #9:** um `admin` cria o operador pela API, com `POST /api/v1/users`.

---

## 2. Validação de Entrada (RF-117 / RF-118)

**Fluxo:** login → **escolher o evento** → **apontar a câmera para o QR** → resultado em tela cheia.

| Resultado | Cor | Quando |
| :--- | :---: | :--- |
| Entrada liberada · Setor X · Assento Y | 🟩 verde | Primeiro uso de um ingresso válido do evento |
| Ingresso já utilizado · *Entrada registrada às 21:07* | 🟥 vermelho | Segunda leitura do mesmo ingresso (RF-118) |
| Ingresso inválido / cancelado / de outro evento / código inválido | 🟥 vermelho | Código inexistente, reembolsado, de outro evento ou QR que não é do PassFlow |
| Sem conexão / erro | 🟨 amarelo | A entrada **não** foi registrada: leia de novo |

Decisões pensadas para o operador (persona Diego: em pé, com fila, pouca luz e internet ruim):
- **Seleção do evento antes de ler:** o backend recusa ingresso de outro evento (`wrong_event`).
- **O resultado ocupa a tela inteira**, com cor forte, ícone e vibração diferente para cada caso. Ele some sozinho (2s no verde, 3,5s nos outros) ou com um toque, para a fila andar.
- **Não há "vermelho falso":** a câmera lê o mesmo QR várias vezes por segundo. Uma validação por vez, e o mesmo código é ignorado por 4s depois do resultado ([`scan-guard.ts`](src/features/checkin/scan-guard.ts)). Código **digitado** sempre valida.
- **Lanterna**, **digitação manual** (para QR danificado ou sem permissão de câmera) e **contador** de liberados e bloqueados.
- **Duplicidade garantida no servidor:** quem impede dois operadores de liberarem o mesmo ingresso ao mesmo tempo é o backend, com uma atualização atômica no MongoDB. O app só exibe o resultado.
- **Sem validação offline:** sem internet, o app avisa em amarelo e não libera nada. Validar offline exigiria sincronizar a lista de ingressos no aparelho e aceitaria risco de entrada duplicada entre portões.

---

## 3. Estrutura e onde colocar o seu código

```
src/mobile/
├── app.json              ← nome, permissões (câmera) e plugins do Expo
├── .env.example          ← EXPO_PUBLIC_API_URL
└── src/
    ├── app/              ← ROTAS (Expo Router): cada arquivo é uma tela
    │   ├── _layout.tsx           ← provedor de sessão (AuthProvider) + navegação
    │   ├── index.tsx             ← decide o destino conforme a sessão/perfil
    │   ├── login.tsx · cadastro.tsx · esqueci-senha.tsx · minha-conta.tsx  ← identidade (RF-101/102/103)
    │   ├── __tests__/            ← testes das telas de identidade (o roteador ignora)
    │   └── portaria/             ← área do operador (só gate_operator/admin)
    │       ├── _layout.tsx       ← bloqueia quem não é operador
    │       ├── index.tsx         ← escolher o evento
    │       └── scanner.tsx       ← validação de entrada
    ├── features/         ← a tela de verdade, com componentes, regras e testes
    │   ├── checkin/              ← RF-117/118
    │   └── commerce/             ← compra/checkout/Stripe e carteira RF-109/111/112/113
    ├── components/ui/    ← kit visual (logo, fundo da marca, botão, campos, cartão, alerta)
    ├── services/         ← chamadas à API (uma função por endpoint)
    │   ├── api.ts                ← cliente Axios (http) + apiFetch: baseURL, token, timeout, ApiError
    │   ├── auth.ts · profile.ts · events.ts · checkin.ts · commerce.ts
    │   └── secure-storage.ts     ← sessão criptografada no aparelho (RNF-206)
    ├── contexts/AuthContext.tsx  ← useAuth(): user, signIn, signUp, signOut
    ├── config/env.ts
    └── theme.ts                  ← cores da marca e espaçamentos
```

**Integração Mobile de compra e carteira:**
- `/comprar` consulta eventos e disponibilidade (`GET /events`, `GET /inventory/events/:id`) e solicita a reserva temporária (`POST /reservations`).
- `/checkout` consulta o prazo real da reserva, envia o pedido (`POST /orders`) e abre a URL HTTPS do Stripe Checkout retornada pelo backend. O app não recebe nem armazena dados de cartão ou chaves Stripe.
- Ao voltar ao app, o checkout consulta `GET /orders/:id`; só direciona à tela de sucesso depois que o backend confirmar `paid`. O processamento Stripe e a confirmação continuam sendo responsabilidade do backend/webhook.
- `/carteira` carrega `GET /tickets/me` e `GET /orders/me`; exibe QR Code de ingressos válidos, permite transferência via `POST /tickets/:id/transfer` e solicitação de reembolso via `POST /orders/:id/refund`.

**Para criar outra tela nova:**
1. **Chamada à API:** em `src/services/` (ex.: `tickets.ts`), use `apiFetch<Tipo>('/tickets/me')`. Ele já envia o token, aplica o timeout e transforma erros em `ApiError` (com `status` e `isNetworkError`).
2. **Tela:** em `src/features/<funcionalidade>/`, com componentes e regras. Deixe as regras em funções puras, fáceis de testar, como em [`feedback.ts`](src/features/checkin/feedback.ts).
3. **Rota:** em `src/app/`, um arquivo fino que só renderiza a feature (como [`portaria/scanner.tsx`](src/app/portaria/scanner.tsx)). **Não coloque testes nem componentes dentro de `src/app/`**: todo arquivo ali vira rota.
4. **Usuário logado:** `const { user, signOut } = useAuth()`.
5. **Pacotes:** instale sempre com `npx expo install <pacote>`, que escolhe a versão compatível com o SDK.

**Telas de identidade (RF-101/102/103):** já implementadas em `src/app/` (`login`, `cadastro`, `esqueci-senha`, `minha-conta`), usando `useAuth()` e os *services* [`auth.ts`](src/services/auth.ts) / [`profile.ts`](src/services/profile.ts). A sessão, o armazenamento seguro e o logout automático em 401 ficam no `AuthContext`.

---

## 4. Testes e verificação

```bash
npm test            # Jest + React Native Testing Library
npm run typecheck   # TypeScript
npx expo-doctor     # dependências e configuração do Expo
```

| Arquivo | O que cobre |
| :--- | :--- |
| [`feedback.test.ts`](src/features/checkin/feedback.test.ts) | Mensagem e cor de cada resposta da API e de cada erro |
| [`scan-guard.test.ts`](src/features/checkin/scan-guard.test.ts) | Uma validação por vez, intervalo do mesmo código, digitação manual |
| [`CheckinScanner.test.tsx`](src/features/checkin/CheckinScanner.test.tsx) | A tela inteira com a câmera simulada: verde, vermelho, amarelo, contadores, digitação, sem permissão |
| [`app/__tests__/login.test.tsx`](src/app/__tests__/login.test.tsx) | Login (RF-102): render, e-mail inválido, autenticação + redirect, erro do backend |
| [`app/__tests__/cadastro.test.tsx`](src/app/__tests__/cadastro.test.tsx) | Cadastro (RF-101): obrigatórios, senhas divergentes, CPF/CNPJ do organizador, comprador válido |
| [`app/__tests__/minha-conta.test.tsx`](src/app/__tests__/minha-conta.test.tsx) | Meu Perfil (RF-101/103): carga do perfil e exclusão de conta com confirmação (LGPD) |
| [`features/commerce/format.test.ts`](src/features/commerce/format.test.ts) | Formatação monetária, fuso `America/Sao_Paulo`, código do ingresso e rótulos de status |
| [`features/commerce/commerce.test.tsx`](src/features/commerce/commerce.test.tsx) | Reserva de ingressos e criação/abertura de pagamento no Stripe |
| [`features/commerce/WalletScreen.test.tsx`](src/features/commerce/WalletScreen.test.tsx) | Guarda da carteira, degradação graciosa, transferência (RF-115/RF-120) e reembolso (RF-116/RF-120) |
| [`features/commerce/TicketDetailScreen.test.tsx`](src/features/commerce/TicketDetailScreen.test.tsx) | QR Code dinâmico, anti-print, revalidação no `AppState`, estados `used`/`cancelled` e transferência |
| [`features/catalog/catalog.helpers.test.ts`](src/features/catalog/catalog.helpers.test.ts) | Helpers puros de catálogo, modalidade, endereço e resolução de imagem |
| [`features/catalog/EventsCatalogScreen.test.tsx`](src/features/catalog/EventsCatalogScreen.test.tsx) | Vitrine pública, busca com debounce, categorias, filtros e navegação (RF-107) |
| [`features/catalog/EventDetailScreen.test.tsx`](src/features/catalog/EventDetailScreen.test.tsx) | Detalhes do evento, mapa de assentos PcD/ocupados, degradação e guarda de visitante (RF-108) |
| [`features/dashboard/dashboard.helpers.test.ts`](src/features/dashboard/dashboard.helpers.test.ts) | Filtro de eventos ativos, prioridade do dia/mais próximo, receita líquida e lotação por setor (RF-119) |
| [`features/dashboard/OrganizerDashboardScreen.test.tsx`](src/features/dashboard/OrganizerDashboardScreen.test.tsx) | Dashboard do organizador, seletor de evento ativo, atalhos para portaria, guarda `/painel` e erro 502 (RF-119) |
| [`components/ui/__tests__/fields.test.tsx`](src/components/ui/__tests__/fields.test.tsx) | Visibilidade da senha, campo travado e caixa de seleção |

O GitHub Actions ([mobile-ci.yml](../../.github/workflows/mobile-ci.yml)) roda o typecheck e os testes em todo PR que mexe em `src/mobile`.

---

## 5. Problemas comuns

| Sintoma | Solução |
| :--- | :--- |
| "Sem conexão com o servidor" no login | O `EXPO_PUBLIC_API_URL` está errado. No celular, use o IP da máquina, não `localhost`. Celular e PC precisam estar no mesmo Wi-Fi, e o backend precisa estar no ar (`/api/v1/health`). Depois de mudar o `.env`, reinicie com `npx expo start --clear` |
| Firewall do Windows bloqueia | Permita o Node.js em redes privadas, ou libere a porta 3000 |
| Login funciona, mas abre "Meu Perfil" em vez da portaria | O usuário não é `gate_operator` (seção 1, "Usuário de portaria"); demais perfis vão para `/minha-conta` |
| Tudo lido dá "Ingresso de outro evento" | O evento selecionado está errado. Use "Trocar evento" |
| No navegador, erro de CORS | Adicione `http://localhost:8081` ao `CORS_ORIGINS` do backend |
