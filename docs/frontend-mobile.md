# 📱 Etapa 4: Interface Móvel Integrada (Front-end Móvel)

Este documento serve como diretriz mestre de interface e repositório de evidências para a **Etapa 4: Desenvolvimento do Front-end Móvel**. Ele foi estruturado para orientar o desenvolvimento prático do aplicativo móvel híbrido ou nativo e permitir o acompanhamento e a auto-gestão das atividades pelos alunos.

---

## 🎯 Rubricas de Avaliação desta Etapa

Ao final desta Etapa, cada aluno será avaliado individualmente nas quatro competências abaixo (incluindo oportunidades de desenvolvimento e reavaliação):

1. **H21c-ADS-CST - Aplicar corretamente os padrões de codificação para o desenvolvimento da aplicação móbile.**: Gerenciar e documentar serviços de TI, de forma clara e objetiva (Reavaliação teórica e prática a partir do gerenciamento de serviços no frontend móvel em [src/mobile/](../src/mobile/)).
2. **H23e-ADS-CST - Implementar o projeto de interface e o fluxo de telas do sistema de uma aplicação móbile.**: Desenvolver uma arquitetura de aplicação distribuída (Integração dinâmica do aplicativo móvel com as APIs do backend distribuído desenvolvidas na Etapa 2, medido no código em [src/mobile/](../src/mobile/) e na seção [Conectividade e Integração de Dados Móveis](#3-conectividade-e-integração-de-dados-móveis)).
3. **H24d-ADS-CST - Elaborar e documentar o projeto de interface e o fluxo de telas do sistema de uma aplicação móbile.**: Gerenciar uma arquitetura de aplicação distribuída, testando, implantando e avaliando a solução (Processo de modelagem de empacotamento, automação teórica de builds nativos e emulação local, medido na seção [Instruções de Implantação e DevOps Móvel](#5-instruções-de-implantação-e-devops-móvel)).
4. **H27c-ADS-CST - Desenvolver testes de sistema.**: Gerenciar uma aplicação móvel, testando, implantando e avaliando a solução (Escrita de suítes de testes unitários móveis, testes de interface móvel ou evidências instrumentadas de emulação bem-sucedida, medido na seção [Estratégia e Relatório de Testes Móveis](#4-estratégia-e-relatório-de-testes-móveis)).

---

## 📅 QUADRO DE CONTRIBUIÇÃO REAL (ETAPA 4)

**Atenção alunos:** Preencham esta tabela para atualizar o andamento das tarefas e quem foi o responsável técnico pela construção do Front-end Móvel. Os nomes, usuários e links de evidências devem corresponder aos entregáveis em [src/mobile/](../src/mobile/).

- **Status admitidos**: `⌛ Não Iniciado` | `📝 Em Progresso` | `✔️ Entregue`
- **Autoria Git**: Indica se há commits desse estudante nos arquivos da tarefa.

**Atividades Semanais desta Etapa** (ver [Cronograma do Semestre](contexto.md#-cronograma-do-semestre-semana--período)):
- `ATV4.1` — Desenvolvimento de Funcionalidades - Mobile (Semanas 14 a 16)
- `ATV4.2` — Testes - Front-End Mobile (Semana 17)

| Rubrica Curricular | ID Tarefa | Atividade Semanal | Descrição Detalhada da Tarefa | Estudante Responsável | GitHub Username | Status de Entrega | Evidência/Seção Temática | Autoria Git |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **H38b** | `T4.1` | `ATV4.1` | Configuração Inicial e Estrutura do App (Expo SDK 58, Expo Router e TypeScript) | Arthur Gomes Chagas, Symon Silva Lima | `arthurgchagaspuc2`, `SymonSL7` | `✔️ Entregue` | [Instalação/README](../src/mobile/README.md) | [x] |
| **H38b** | `T4.2` | `ATV4.1` | Desenvolvimento da Navegação Nativa (Expo Router: rotas `/eventos`, `/eventos/[id]`, guarda `/carteira/_layout.tsx`, `/carteira/[id]`, guarda `/painel/_layout.tsx`, redirecionamento pós-login por perfil em `app/index.tsx`, abas segmentadas e *bottom sheets* como `Selecionar Evento`) | Symon Silva Lima | `SymonSL7` | `✔️ Entregue` | [Seção 2.1](#21-telas-desenvolvidas-e-fluxos-de-gestos) | [x] |
| **H38b** | `T4.3` | `ATV4.1` | Telas de Identidade (RF-101/102/103 — Arthur), Catálogo e Detalhes com Mapa de Assentos (RF-107/108 — Luísa), Checkout e Carteira Digital (RF-109/111/113 — Ana Beatriz), QR Dinâmico, Transferência, Reembolso, Notificações e Dashboard do Organizador (RF-114/115/116/119/120 — Symon) | Arthur Gomes Chagas, Luísa Helena Reis Guimarães, Ana Beatriz Rodrigues de Araújo, Symon Silva Lima | `arthurgchagaspuc2`, `lhrg13`, `anabeatrizrod`, `SymonSL7` | `✔️ Entregue` | [Seção 2.1](#21-telas-desenvolvidas-e-fluxos-de-gestos) | [x] |
| **H38b** | `T4.4` | `ATV4.1` | Integração com Recursos Físicos e Nativos (`AppState`, animações nativas `Animated`, QR vetorial SVG, `RefreshControl`, `KeyboardAvoidingView` e `expo-secure-store`) | Symon Silva Lima | `SymonSL7` | `✔️ Entregue` | [Seção 2.2](#22-integração-de-hardware-e-recursos-nativos) | [x] |
| **H35b** | `T4.5` | `ATV4.1` | Sincronismo Remoto das Rotas de API no Mobile (cliente Axios + sessão segura + catálogo com `AbortController`, disponibilidade/reserva, checkout, carteira, transferência, reembolso e dashboard `GET /events/mine` + `GET /dashboard/events/:eventId`) | Arthur Gomes Chagas, Luísa Helena Reis Guimarães, Ana Beatriz Rodrigues de Araújo, Symon Silva Lima | `arthurgchagaspuc2`, `lhrg13`, `anabeatrizrod`, `SymonSL7` | `✔️ Entregue` | [Seção 3.2](#32-serviço-de-integração-de-rede) | [x] |
| **H38c** | `T4.6` | `ATV4.2` | Desenvolvimento de Testes Móveis de Componentes (telas de identidade, catálogo, detalhes, checkout/carteira, QR dinâmico e dashboard do organizador RF-119) | Arthur Gomes Chagas, Luísa Helena Reis Guimarães, Ana Beatriz Rodrigues de Araújo, Symon Silva Lima | `arthurgchagaspuc2`, `lhrg13`, `anabeatrizrod`, `SymonSL7` | `✔️ Entregue` | [Seção 4.1](#41-suíte-de-testes-mobile) | [x] |
| **H35c** | `T4.7` | `ATV4.1` | Proposta de Pipeline de Build Móvel, Provisionamento (Arthur) e Build do APK Android (Symon) | Arthur Gomes Chagas, Symon Silva Lima | `arthurgchagaspuc2`, `SymonSL7` | `✔️ Entregue` | [Seção 5.1](#51-proposta-de-pipeline-de-build-e-empacotamento-nativo) | [x] |
| **H38c** | `T4.8` | `ATV4.2` | Roteiro de Emulação e Instruções de Execução Local do App | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Seção 5.2](#52-disponibilização-de-ambiente-de-teste-e-emulação-local) | [x] |
| **H38b** | `T4.9` | `ATV4.1` | Lista e detalhes de eventos vinculados, controles operacionais e encerramento (RF-122); ajustes pontuais no mapa e na revisão da compra | Gustavo Gomes Pereira Herreira | `GustavoHerreira` | `✔️ Entregue` | [Eventos do organizador](#1-escopo-e-diretrizes-da-interface-móvel) | [x] |
| **H38c** | `T4.10` | `ATV4.2` | Testes das telas de eventos, mapa, revisão e controles operacionais | Gustavo Gomes Pereira Herreira | `GustavoHerreira` | `✔️ Entregue` | [Testes dos eventos](../src/mobile/src/features/organizer-events/) | [x] |
| **H38b** | `T4.11` | `ATV4.1` | Leitura de QR Code e validação de entrada na portaria (RF-117 e RF-118) | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [PR #77](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/pull/77), [PR #89](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/pull/89) | [x] |
| **H38c** | `T4.12` | `ATV4.2` | Testes automatizados e comprovações da portaria móvel | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Seção 4.2](#42-testes-da-portaria-móvel-rf-117-e-rf-118) | [x] |

---

# 1. Escopo e Diretrizes da Interface Móvel

O aplicativo **PassFlow** foi construído em **React Native (0.88) com Expo (SDK 58)**, utilizando **expo-router** (`typedRoutes: true`) para navegação baseada em arquivos e **TypeScript** com tipagem estrita em [`src/mobile/`](../src/mobile/). Assim como no cliente web, o app comunica-se exclusivamente com o **API Gateway** (`EXPO_PUBLIC_API_URL`, sempre terminando em `/api/v1`), que roteia as requisições para os microsserviços sem expor endereços internos.

---

### Módulo de Identidade (`RF-101`, `RF-102`, `RF-103`)
*Responsável: Arthur Gomes Chagas*

Telas de autenticação e gestão de conta, replicando as práticas do cliente web (validação prévia no cliente, feedback contextual, estados de carregamento e acessibilidade *touch*):
- **Acesse sua conta (`/login`):** Autenticação por e-mail e senha.
- **Crie a sua conta (`/cadastro`):** Cadastro de Cliente (comprador) ou Organizador, com alternância de perfil e validação de CPF/CNPJ.
- **Esqueceu a senha? (`/esqueci-senha`):** Solicitação de link para redefinição de senha.
- **Meu Perfil (`/minha-conta`):** Menu principal com cartão do perfil (avatar, nome, e-mail e selo do papel), acesso a **Dados da Conta e Segurança** (`/minha-conta/dados` — edição de nome, troca de e-mail, troca de senha e exclusão de conta conforme LGPD), **Gestão de Equipe** (`/minha-conta/equipe`, exclusivo para organizador/administrador) e botão **Sair da Conta**.

---

### Módulo de Catálogo e Detalhes de Eventos (`RF-107`, `RF-108`)
*Responsável: Luísa Helena Reis Guimarães*

Vitrine pública de descoberta, chamada institucional B2B e seleção de ingressos para visitantes e clientes:
- **Home / Catálogo de Eventos e Landing Page B2B (`/eventos`):** Página inicial pública com carrossel `Em Destaque`, lista vertical paginada (`FlatList`), busca textual com *debounce* de 350 ms e cancelamento via `AbortController`, chips de categoria (`Todos`, `Shows`, `Teatros`, `Festivais`, `Cinemas`, `Gratuitos`), modal de filtros por cidade/período/modalidade (`Lugar marcado`, `Setor único`, `Múltiplos setores`) e seção B2B para captação de organizadores.
- **Detalhes do Evento e Mapa de Assentos (`/eventos/[id]`):** Consulta paralela de dados do evento e disponibilidade em tempo real com degradação graciosa, data/horário (`America/Sao_Paulo`), endereço, seleção de quantidades por setor (`sectored`) ou mapa interativo de assentos (`seated`, destacando ocupados e acessíveis PcD) e modal de login/cadastro para visitantes.

---

### Módulo de Checkout e Finalização da Compra (`RF-109`, `RF-111`)
*Responsável: Ana Beatriz Rodrigues de Araújo*

Fluxo transacional de revisão da seleção de ingressos, reserva temporária e integração com o gateway de pagamento:
- **Revisão da Compra e Reserva (`RF-109`):** Ao avançar nos detalhes do evento (`/eventos/[id]`), o aplicativo exibe um resumo detalhado dos setores/assentos e valores antes de efetivar a reserva temporária.
- **Checkout e Liberação de Reserva (`RF-111`):** Condução ao fluxo externo de pagamento seguro (Stripe Checkout). Caso o comprador retorne antes de iniciar o pagamento, o app solicita confirmação para liberar a reserva imediatamente; se uma sessão de pagamento já tiver sido iniciada ou seu estado não puder ser confirmado, a reserva permanece ativa até expirar automaticamente.

---

### Módulo de Carteira Digital e Pós-Compra (`RF-113`, `RF-114`, `RF-115`, `RF-116`, `RF-120`)
*Responsáveis: Ana Beatriz Rodrigues de Araújo (`RF-113`) e Symon Silva Lima (`RF-114`, `RF-115`, `RF-116`, `RF-120`)*

Gestão segura dos ingressos adquiridos, pedidos e notificações transacionais:
- **Carteira Digital (`/carteira` — `RF-113`):** Rota protegida por guarda de sessão (`_layout.tsx`) com degradação graciosa se algum evento falhar no catálogo, *pull-to-refresh* (`RefreshControl`), abas `Próximos`, `Passados` e `Pedidos`, transferência de titularidade via `TransferTicketModal` e solicitação de reembolso via `ConfirmModal` com aviso de envio assíncrono de e-mail (`RF-120`).
- **Detalhe do Ingresso e QR Code Dinâmico (`/carteira/[id]` — `RF-114`, `RF-115`, `RF-116`):** Exibe `TicketQrCode` vetorial (`react-native-qrcode-svg`) apenas para ingressos `valid`, camada visual anti-print (selo pulsante `"Ingresso ativo ao vivo"`, barra deslizante e relógio oficial em `America/Sao_Paulo`), revalidação automática via `AppState` e avisos sem QR para ingressos `used`/`cancelled`.

---

### Módulo de Eventos do Organizador (`RF-122`)
*Responsável: Gustavo Gomes Pereira Herreira*

Acompanhamento operacional dos eventos vinculados à organização e controle de disponibilidade de vendas e acesso:
- **Lista e Detalhes de Eventos (`/gestao-eventos` e `/gestao-eventos/[id]`):** Consulta os eventos da organização (para organizador, administrador ou operador) e exibe data, local, setores, lotes, status da portaria e link de divulgação (`EXPO_PUBLIC_WEB_URL`). *(Cadastro e edição permanecem no web — `RF-104/105/106`)*.
- **Controles Operacionais (Vendas e Check-in):** Organizador e administrador podem ativar ou pausar novas vendas e check-in em tempo real (o operador apenas visualiza). Ao pausar vendas de evento publicado, reservas já existentes ainda podem concluir o pagamento; eventos antigos sem flags são tratados como habilitados.
- **Encerramento de Evento:** Apenas o organizador proprietário pode encerrar um evento publicado que já tenha iniciado, mediante confirmação. O encerramento bloqueia novas reservas, pedidos e check-ins (links de pagamento já emitidos permanecem válidos até integração de cancelamento no provedor).

---

### Painel do Organizador (`RF-119`) e Portaria Móvel (`RF-117`, `RF-118`)
*Responsáveis: Symon Silva Lima (Painel) e Érico Augusto Silva e Souza (Portaria)*

Operação em tempo real no dia do evento para a equipe de gestão e controle de acesso:
- **Dashboard do Organizador (`/painel` — `RF-119`):** Layout único focado no **evento ativo do dia ou próximo mais próximo** (passados, rascunhos, cancelados e encerrados ficam ocultos). Perfis de gestão (`organizer`, `org_admin`, `admin`) entram diretamente em `/painel` após o login (protegido por `painel/_layout.tsx`), com seletor/busca em *bottom sheet* (`EventSelectorSheet`), indicadores de público (`Check-ins`), ingressos vendidos, receita líquida, `Lotação por Setor`, `Atividade na Portaria` e atalhos diretos para `/portaria/scanner` (**Acessar Portaria** e **Ver portaria**).
- **Portaria Móvel (`/portaria` e `/portaria/scanner` — `RF-117`, `RF-118`):** O perfil **Operador de Portaria** (`gate_operator`) possui acesso **exclusivo ao aplicativo móvel** (não operando no ambiente web). No app, seleciona um evento da organização e utiliza **Ativar Câmera** (leitura de QR Code mediante permissão) ou **Validar** (digitação manual na própria tela, mesmo com câmera desligada). O backend registra o primeiro uso de forma atômica, bloqueia duplicidades e oculta relatórios consolidados quando o perfil não possui permissão.

---

> **Pilares de Usabilidade e Segurança Móvel:**
> - **Acessibilidade e Ergonomia:** Alvos de toque amplos, rótulos acessíveis (`accessibilityRole`/`accessibilityLabel`), alternância de visibilidade de senha, `KeyboardAvoidingView` para evitar sobreposição do teclado e layouts responsivos para telas estreitas.
> - **Armazenamento Seguro:** A sessão e o token JWT são armazenados de forma criptografada no hardware do dispositivo (Keychain/Keystore via `expo-secure-store`), nunca em texto plano.

---

# 2. Desenvolvimento de Telas e Sensores Móveis

*(Esta seção atende diretamente à rubrica **H38b**)*

As interfaces e os recursos nativos ficam em [src/mobile/](../src/mobile/).

## 2.1. Telas Desenvolvidas e Fluxos de Gestos

A identidade visual segue a marca oficial do PassFlow (azul-marinho `#002e62`, verde-limão `#a5c63a`, verde-claro `#e4fd97` e fundo quase-branco `#fdfcfc`), com a arte decorativa (folha + picote do ingresso) nos cantos das telas de identidade. O design e os tokens semânticos (`surfaceTint`, `backdrop`, `warningSoft`, `urgency`, entre outros) ficam centralizados em [`theme.ts`](../src/mobile/src/theme.ts); os componentes reutilizáveis (logo, fundo da marca, botão, campos com ícone, cartão, alerta com variante `warning`, `ConfirmModal`, avatar com inicial, selo de papel, linha de menu, cabeçalho de subtela e *bottom sheet*) em [`src/components/ui/`](../src/mobile/src/components/ui/).

| Tela / Rota | Requisito | Responsável | Arquivo Fonte | Comportamento |
| :--- | :---: | :--- | :--- | :--- |
| **Acesse sua conta** — `/login` | RF-102 | Arthur Gomes Chagas | [`app/login.tsx`](../src/mobile/src/app/login.tsx) | E-mail e senha com validação prévia; "Lembrar de mim" e link para recuperação; chama `useAuth().signIn`, que guarda o token no armazenamento seguro. |
| **Crie a sua conta** — `/cadastro` | RF-101 | Arthur Gomes Chagas | [`app/cadastro.tsx`](../src/mobile/src/app/cadastro.tsx) | Alternância Comprador/Organizador; campos Nome, E-mail, CPF/CNPJ, Senha e Confirmação; aceite dos termos; valida no cliente e entra já autenticado. |
| **Esqueceu a senha?** — `/esqueci-senha` | RF-102 | Arthur Gomes Chagas | [`app/esqueci-senha.tsx`](../src/mobile/src/app/esqueci-senha.tsx) | Envia o link de redefinição; mostra a mesma confirmação mesmo para e-mail inexistente (não revela quem tem conta). |
| **Meu Perfil** — `/minha-conta` | RF-101, RF-103 | Arthur Gomes Chagas | [`app/minha-conta/index.tsx`](../src/mobile/src/app/minha-conta/index.tsx) | Menu da conta: cartão do perfil ([`Avatar`](../src/mobile/src/components/ui/Avatar.tsx) + nome, e-mail e [`RoleBadge`](../src/mobile/src/components/ui/RoleBadge.tsx) do papel), item **Dados da Conta e Segurança**, item **Gestão de Equipe** (apenas organizador/administrador, com a contagem de membros) e botão **Sair da Conta** que encerra a sessão e volta ao `/login`. |
| **Dados da Conta e Segurança** — `/minha-conta/dados` | RF-101, RF-103 | Arthur Gomes Chagas | [`app/minha-conta/dados.tsx`](../src/mobile/src/app/minha-conta/dados.tsx) | Dados Cadastrais (nome editável, troca de e-mail por modal em dois passos, CPF/CNPJ travado), Segurança (troca de senha, que encerra a sessão) e cartão **Atenção** com exclusão de conta via [`ConfirmModal`](../src/mobile/src/components/ui/ConfirmModal.tsx) (LGPD). |
| **Gestão de Equipe** — `/minha-conta/equipe` | RF-101 | Arthur Gomes Chagas | [`app/minha-conta/equipe.tsx`](../src/mobile/src/app/minha-conta/equipe.tsx) | Lista de membros (protegida por papel), cadastro de novo membro em *bottom sheet* ([`BottomSheet`](../src/mobile/src/components/ui/BottomSheet.tsx): nome, e-mail e tipo de usuário) com exibição da senha temporária, e remoção de membro com confirmação. Segue o contrato real de `/users/me/team`. |
| **Home / Catálogo de Eventos e Landing Page B2B** — `/eventos` | RF-107 | Luísa Helena Reis Guimarães | [`EventsCatalogScreen.tsx`](../src/mobile/src/features/catalog/EventsCatalogScreen.tsx) | Vitrine pública com carrossel `Em Destaque`, lista vertical paginada (`FlatList`), busca com debounce de 350 ms + `AbortController`, chips de categoria, modal de filtros ([`EventFiltersModal.tsx`](../src/mobile/src/features/catalog/EventFiltersModal.tsx)) e chamada B2B para organizadores. |
| **Detalhes do Evento e Checkout** — `/eventos/[id]` | RF-108, RF-109, RF-111 | Luísa Helena Reis Guimarães, Ana Beatriz Rodrigues de Araújo | [`EventDetailScreen.tsx`](../src/mobile/src/features/catalog/EventDetailScreen.tsx) | Carrega evento + disponibilidade em paralelo; seleção por setor ou mapa interativo de assentos ([`SeatMapModal.tsx`](../src/mobile/src/features/catalog/SeatMapModal.tsx)) com destaque para PcD e ocupados; revisão da compra e checkout com integração de pagamento. |
| **Carteira Digital** — `/carteira` | RF-113, RF-115, RF-116, RF-120 | Ana Beatriz Rodrigues de Araújo, Symon Silva Lima | [`WalletScreen.tsx`](../src/mobile/src/features/commerce/WalletScreen.tsx) | Protegida por [`carteira/_layout.tsx`](../src/mobile/src/app/carteira/_layout.tsx); abas `Próximos`, `Passados` e `Pedidos`; degradação graciosa de eventos; transferência via [`TransferTicketModal.tsx`](../src/mobile/src/features/commerce/TransferTicketModal.tsx) e reembolso via `ConfirmModal` com avisos de e-mail em instantes. |
| **Detalhe do Ingresso (QR Dinâmico)** — `/carteira/[id]` | RF-114, RF-115, RF-116, RF-120 | Symon Silva Lima | [`TicketDetailScreen.tsx`](../src/mobile/src/features/commerce/TicketDetailScreen.tsx) | Exibe [`TicketQrCode.tsx`](../src/mobile/src/features/commerce/TicketQrCode.tsx) (SVG + selo pulsante + barra anti-print + relógio `America/Sao_Paulo`) somente quando `valid`; revalida via `AppState`; oculta QR em ingressos `used`/`cancelled` e trata `403`/`404`. |
| **Dashboard do Organizador** — `/painel` | RF-119 | Symon Silva Lima | [`OrganizerDashboardScreen.tsx`](../src/mobile/src/features/dashboard/OrganizerDashboardScreen.tsx) | Protegido por [`painel/_layout.tsx`](../src/mobile/src/app/painel/_layout.tsx); seleciona automaticamente o evento ativo do dia ou o mais próximo (ocultando passados); troca/busca via [`EventSelectorSheet.tsx`](../src/mobile/src/features/dashboard/EventSelectorSheet.tsx); card principal (check-ins, vendidos, receita líquida e **Acessar Portaria**), `Lotação por Setor`, `Atividade na Portaria` (**Ver portaria**), `RefreshControl` e tratamento de erro `502`. |
| **Portaria e Scanner** — `/portaria` e `/portaria/scanner` | RF-117, RF-118 | Érico Augusto Silva e Souza | [Tela da portaria](../src/mobile/src/app/portaria/index.tsx) e [scanner](../src/mobile/src/features/checkin/CheckinScanner.tsx) | Operação exclusiva no app móvel para o **Operador de Portaria** (e acesso compartilhado para Organizador/Admin): seleção de evento, leitura por câmera, validação por código na mesma tela e retorno de entrada liberada, bloqueada ou indisponível. |
| **Gestão de Eventos** — `/gestao-eventos` e `/gestao-eventos/[id]` | RF-122 | Gustavo Gomes Pereira Herreira | [Telas de eventos](../src/mobile/src/features/organizer-events/) | Lista de eventos vinculados, detalhes e controles operacionais conforme o perfil. |
| **Gestão de Vendas Simplificada** — `/vendas` | Gestão do organizador | Symon Silva Lima | [Tela de vendas](../src/mobile/src/app/vendas/index.tsx) | Visão simplificada de vendas da organização em tempo real (disponível para Organizador e Administrador). |

**Fluxo de gestos e navegação:** o [`app/index.tsx`](../src/mobile/src/app/index.tsx) decide o destino após o boot e logo após o login conforme a sessão (`gate_operator` → `/portaria`, com acesso exclusivo ao ambiente móvel; `organizer`, `org_admin` e `admin` → `/painel`; visitantes sem sessão, clientes e bilheteria → `/eventos`). A área da carteira possui guarda dedicada em [`app/carteira/_layout.tsx`](../src/mobile/src/app/carteira/_layout.tsx) que redireciona visitantes para `/login`, enquanto o painel possui guarda de perfil em [`app/painel/_layout.tsx`](../src/mobile/src/app/painel/_layout.tsx) bloqueando quem não pertence à gestão. As listas de catálogo, detalhe de evento, carteira, detalhe do ingresso e dashboard do organizador suportam *pull-to-refresh* (`RefreshControl`); filtros, mapa de assentos e seleção de evento ativo (`EventSelectorSheet`) abrem em *bottom sheets* (`Modal` deslizante com handle superior e toque fora para fechar), enquanto confirmação de exclusão, reembolso, transferência de titularidade e alteração de e-mail usam diálogos nativos centralizados com `KeyboardAvoidingView` onde há entrada de texto. A navegação de "Meu Perfil" para as subtelas (`/minha-conta/dados` e `/minha-conta/equipe`) usa `router.push`, com cabeçalho de voltar (`router.back`) em cada subtela; o *bottom sheet* de novo membro e o de detalhe/remoção na Gestão de Equipe abrem deslizando de baixo com `KeyboardAvoidingView`. Encerrar a sessão — pelo botão **Sair da Conta** de Meu Perfil, pela troca/redefinição de senha, pela exclusão de conta ou por um `401` do backend — limpa o armazenamento seguro e retorna o usuário ao `/login`.

## 2.2. Integração de Hardware e Recursos Nativos

O aplicativo integra os seguintes recursos nativos e de ciclo de vida do dispositivo via Expo e React Native:

- **Câmera e resposta tátil.** [O scanner](../src/mobile/src/features/checkin/CheckinScanner.tsx) usa `expo-camera` para leitura de QR Code e controle da lanterna. A leitura é pausada durante a validação e o operador pode desligar a câmera. O leitor usa `expo-haptics` para sinalizar o resultado.

- **Armazenamento Seguro Criptografado (`expo-secure-store`):** implementado em [`services/secure-storage.ts`](../src/mobile/src/services/secure-storage.ts) para persistir o JWT (`passflow.token`) e o resumo do usuário (`passflow.user`) no Keychain (iOS) / Keystore (Android), atendendo ao RNF-206 (com *fallback* para `localStorage` exclusivamente no alvo `expo web`). Códigos de ingresso (`ticket.code`) nunca são persistidos em armazenamento local nem enviados em parâmetros de rota.
- **Ciclo de Vida do App (`AppState`):** utilizado em [`TicketDetailScreen.tsx`](../src/mobile/src/features/commerce/TicketDetailScreen.tsx) (e no checkout Stripe) para detectar o retorno do aplicativo ao primeiro plano (`state === 'active'`) e revalidar automaticamente o status do ingresso junto ao servidor, identificando validação na portaria ou transferência realizada enquanto o app esteve em segundo plano.
- **Renderização Vetorial SVG e Animações Nativas (`react-native-svg`, `react-native-qrcode-svg` e `Animated`):** [`TicketQrCode.tsx`](../src/mobile/src/features/commerce/TicketQrCode.tsx) gera QR Codes vetoriais de alta definição (`ecl="M"`, `quietZone={16}`) e combina animações executadas na *thread* nativa (`Animated.loop` com `useNativeDriver: true` no selo pulsante e na barra deslizante) com relógio ao vivo no fuso `America/Sao_Paulo` para auxiliar a inspeção visual anti-print na portaria.
- **Navegação Externa e Ergonomia Móvel (`Linking`, `SafeAreaView`, `RefreshControl` e `KeyboardAvoidingView`):** abertura segura da sessão do Stripe Checkout via `Linking.openURL`, respeito às áreas seguras de tela (`react-native-safe-area-context`), atualização por gesto de puxar (`RefreshControl`) inclusive em [`OrganizerDashboardScreen.tsx`](../src/mobile/src/features/dashboard/OrganizerDashboardScreen.tsx) e ajuste automático de modais/*bottom sheets* com teclado virtual aberto (`TransferTicketModal` e [`EventSelectorSheet.tsx`](../src/mobile/src/features/dashboard/EventSelectorSheet.tsx)).

---

# 3. Conectividade e Integração de Dados Móveis

*(Esta seção atende diretamente à rubrica **H35b**)*

## 3.1. Arquitetura de Comunicação Síncrona / Assíncrona

```mermaid
sequenceDiagram
    participant Mobile as App Mobile (Expo)
    participant Gateway as API Gateway (/api/v1)
    participant Catalog as catalog-service / inventory-service
    participant Commerce as orders-service / tickets-service
    participant MQ as RabbitMQ + Notificações (RF-120)

    Mobile->>Gateway: GET /events?q=...&category=...&city=... (AbortController)
    Gateway->>Catalog: Consulta catálogo paginado (sem sectors.seats)
    Catalog-->>Gateway: Catálogo paginado
    Gateway-->>Mobile: 200 { items, total, page, limit }

    par Detalhes do Evento (degradação graciosa)
        Mobile->>Gateway: GET /events/:id
        Mobile->>Gateway: GET /inventory/events/:id (.catch -> null)
    end

    Mobile->>Gateway: POST /tickets/:id/transfer ou POST /orders/:id/refund (Bearer JWT)
    Gateway->>Commerce: Executa transferência (novo code) ou reembolso
    Commerce-->>Gateway: Resultado da operação
    Gateway-->>Mobile: Confirmação imediata na UI
    Commerce-)MQ: TICKET_TRANSFERRED / ORDER_CANCELLED (e-mail e cancelamento assíncrono)
    Mobile->>Gateway: GET /tickets/me (revalidação / pull-to-refresh / AppState)

    Mobile->>Gateway: GET /events/mine (organizador em /painel — RF-119)
    Gateway->>Catalog: Lista eventos do organizador (filtra ativos no cliente)
    Catalog-->>Gateway: Eventos com status e setores
    Gateway-->>Mobile: 200 eventos com status e setores
    Mobile->>Gateway: GET /dashboard/events/:eventId
    Gateway->>Commerce: Agrega vendas, presença por setor e últimos check-ins
    Gateway-->>Mobile: 200 { sales, attendance, financial, recentActivity }

    Mobile->>Gateway: POST /tickets/validate (code, eventId)
    Gateway->>Commerce: Valida e grava o primeiro uso do ingresso
    Commerce-->>Gateway: Resultado permitido ou motivo do bloqueio
    Gateway-->>Mobile: 200 { allowed, ticket ou reason }
```

## 3.2. Serviço de Integração de Rede

A comunicação com o backend é centralizada num único cliente **Axios** em [`services/api.ts`](../src/mobile/src/services/api.ts), espelhando o `src/lib/axios.ts` do cliente web:

- **`baseURL`** sempre no API Gateway (`EXPO_PUBLIC_API_URL`, [`config/env.ts`](../src/mobile/src/config/env.ts)) e **timeout** configurável, para não deixar a tela presa quando a rede do celular oscila.
- **Interceptador de requisição:** injeta o cabeçalho `Authorization: Bearer <token>` automaticamente. Diferente do web (que usa cookie `HttpOnly`), o app guarda o JWT em armazenamento seguro ([`services/secure-storage.ts`](../src/mobile/src/services/secure-storage.ts) → Keychain/Keystore) e o entrega ao cliente pelo `AuthContext`.
- **Interceptador de resposta:** no `401` fora das rotas públicas de login/cadastro, encerra a sessão **e redireciona para `/login`** (token expirado, senha trocada ou conta excluída), espelhando o cliente web — assim a mensagem crua do backend ("Token inválido ou expirado") não fica presa na tela ativa; o cabeçalho `X-Skip-Auth-Redirect` evita esse logout/redirecionamento nas telas de autenticação.
- **Erros padronizados:** toda falha vira um `ApiError` com `status` e `isNetworkError` (status `0` = sem resposta), convertendo a mensagem do backend (incluindo listas de validação) em texto amigável para a UI via `messageFromError`.

Os *services* de domínio usam esse cliente:

- **[`services/auth.ts`](../src/mobile/src/services/auth.ts):** `login`, `register`, `forgotPassword`.
- **[`services/profile.ts`](../src/mobile/src/services/profile.ts):** `getProfile`, `updateProfile`, `requestEmailChange`, `deleteAccount` sobre `/users/me`.
- **[`services/events.ts`](../src/mobile/src/services/events.ts):** `searchEvents(query, signal)` com suporte a `AbortSignal` para evitar *race conditions* na busca com *debounce*, `listPublishedEvents`, `listMyEvents` (`GET /events/mine`), `getEvent` e `resolveEventImageUrl` (resolução de capas relativas contra `API_URL`).
- **[`services/commerce.ts`](../src/mobile/src/services/commerce.ts):** `getAvailability`, `createReservation`, `getReservation`, `cancelReservation`, `createOrder`, `getOrder`, `listOrders`, `requestRefund`, `listTickets`, `getTicket` e `transferTicket`.
- **[`services/dashboard.ts`](../src/mobile/src/services/dashboard.ts):** `getEventDashboard(eventId)` (`GET /dashboard/events/:eventId`), consumindo vendas por setor (`sales`), presença geral e por setor (`attendance.bySector`), dados financeiros (`financial`) e atividade recente da portaria (`recentActivity`, enriquecida no API Gateway com nomes via `identity-service` em degradação graciosa).
- **[Serviço de portaria](../src/mobile/src/services/checkin.ts).** Envia `code` e `eventId` em `POST /tickets/validate`. Os códigos correspondem ao conteúdo do QR e seguem no corpo da requisição. A guarda local reduz leituras repetidas da câmera. O bloqueio de duplicidade entre aparelhos é responsabilidade do servidor.
- **Degradação graciosa e fuso horário:** as telas `/eventos/[id]` e `/carteira` isolam falhas individuais do `inventory-service` e do `catalog-service` (`.catch(() => null)`), deduplicam `eventIds` antes de buscar detalhes e padronizam datas/horários em `America/Sao_Paulo` por meio de [`features/commerce/format.ts`](../src/mobile/src/features/commerce/format.ts) e [`features/dashboard/dashboard.helpers.ts`](../src/mobile/src/features/dashboard/dashboard.helpers.ts) (que também filtra eventos ativos e trata respostas `502` no painel).

---

# 4. Estratégia e Relatório de Testes Móveis

*(Esta seção atende diretamente à rubrica **H38c**)*

A estratégia de validação combina verificação estática de tipos (`tsc --noEmit`) com testes automatizados de unidade e de componentes React Native usando **Jest** (`jest-expo`) e **React Native Testing Library**. Os *services* HTTP (`src/services/**`), o roteador (`expo-router`), o ciclo de vida (`AppState`) e o renderizador SVG (`react-native-qrcode-svg`) são simulados para validar regras de negócio, estados de erro, acessibilidade, timers de *debounce* e guardas de navegação sem exigir que o backend esteja ativo.

## 4.1. Suíte de Testes Mobile

- **Ferramentas**: **Jest** (preset `jest-expo`), **React Native Testing Library** e **TypeScript** (`tsc --noEmit`).
- **Comandos de Execução**: `cd src/mobile && npm run typecheck && npx jest --watchman=false --runInBand` (ou `npm test`).
- **Execução registrada.** O [Mobile CI do PR #89](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/actions/runs/46280742303) passou em 27 suítes e 164 testes, incluindo a tipagem e o Expo Doctor.

### Cenários selecionados da suíte móvel

| Arquivo de Teste | Módulo Testado | Comportamento Validado | Status |
| :--- | :--- | :--- | :---: |
| [`login.test.tsx`](../src/mobile/src/app/__tests__/login.test.tsx) | `app/login.tsx` (RF-102) | Render do formulário, bloqueio com e-mail inválido, autenticação + redirecionamento e mensagem de erro do backend. | ✔️ Passou |
| [`cadastro.test.tsx`](../src/mobile/src/app/__tests__/cadastro.test.tsx) | `app/cadastro.tsx` (RF-101) | Perfil padrão (CPF opcional), campos obrigatórios, senhas divergentes, CPF/CNPJ exigido do organizador e cadastro de comprador. | ✔️ Passou |
| [`minha-conta.test.tsx`](../src/mobile/src/app/__tests__/minha-conta.test.tsx) | `app/minha-conta/index.tsx` (RF-101) | Carregamento do cartão de perfil, navegação para "Dados da Conta e Segurança", **logout pelo botão Sair da Conta** (encerra a sessão e volta ao `/login`) e exibição do selo + "Gestão de Equipe" (com contagem de membros) apenas para a gestão da organização. | ✔️ Passou |
| [`dados-conta.test.tsx`](../src/mobile/src/app/__tests__/dados-conta.test.tsx) | `app/minha-conta/dados.tsx` (RF-101, RF-103) | Carregamento dos dados cadastrais (CPF travado), salvamento do novo nome, solicitação de troca de e-mail com tela de confirmação e exclusão de conta com confirmação → encerramento da sessão e retorno ao login (LGPD). | ✔️ Passou |
| [`equipe.test.tsx`](../src/mobile/src/app/__tests__/equipe.test.tsx) | `app/minha-conta/equipe.tsx` (RF-101) | Listagem de membros com papéis, cadastro de novo membro (nome, e-mail e tipo) com exibição da senha temporária, remoção com confirmação e guarda de acesso para quem não gerencia a organização. | ✔️ Passou |
| [`fields.test.tsx`](../src/mobile/src/components/ui/__tests__/fields.test.tsx) | `components/ui/fields.tsx` | Alternância de visibilidade da senha, campo travado e caixa de seleção. | ✔️ Passou |
| [`catalog.helpers.test.ts`](../src/mobile/src/features/catalog/catalog.helpers.test.ts) | `features/catalog/catalog.helpers.ts` e `resolveEventImageUrl` | Cálculo do menor preço, classificação de modalidade, formatação de endereço, filtro no cliente, datas ISO e resolução de URL de imagem. | ✔️ Passou |
| [`EventsCatalogScreen.test.tsx`](../src/mobile/src/features/catalog/EventsCatalogScreen.test.tsx) | `EventsCatalogScreen.tsx` (RF-107) | Carga inicial da vitrine, *debounce* de 350 ms na busca, categorias e filtro por cidade, estado vazio/erro e navegação para `/eventos/[id]`. | ✔️ Passou |
| [`EventDetailScreen.test.tsx`](../src/mobile/src/features/catalog/EventDetailScreen.test.tsx) | `EventDetailScreen.tsx` e `SeatMapModal.tsx` (RF-108) | Reserva em evento `sectored`, mapa de assentos `seated` (ocupados e PcD), degradação graciosa se `getAvailability` falhar, modal de login para visitante e tratamento `400`/`404`. | ✔️ Passou |
| [`WalletScreen.test.tsx`](../src/mobile/src/features/commerce/WalletScreen.test.tsx) | `carteira/_layout.tsx` e `WalletScreen.tsx` (RF-113, RF-115, RF-116, RF-120) | Guarda de sessão, degradação graciosa em `getEvent`, navegação ao detalhe, transferência (validação, autotransferência, `404` e aviso de e-mail) e reembolso na aba `Pedidos` via `ConfirmModal`. | ✔️ Passou |
| [`TicketDetailScreen.test.tsx`](../src/mobile/src/features/commerce/TicketDetailScreen.test.tsx) | `TicketDetailScreen.tsx` e `TicketQrCode.tsx` (RF-114, RF-115) | Render do QR Code com `code` e relógio ao vivo para `valid`, ocultação do QR em `used`/`cancelled`, tratamento `403`/`404`, revalidação no `AppState` e transferência. | ✔️ Passou |
| [`format.test.ts`](../src/mobile/src/features/commerce/format.test.ts) | `features/commerce/format.ts` | Formatação em `R$`, fuso `America/Sao_Paulo`, código do ingresso, tradução de status, contagem regressiva e classificação de eventos. | ✔️ Passou |
| [`dashboard.helpers.test.ts`](../src/mobile/src/features/dashboard/dashboard.helpers.test.ts) | `features/dashboard/dashboard.helpers.ts` (RF-119) | Filtro de eventos ativos (exclui passados/rascunhos/cancelados/encerrados), ordenação por evento do dia/mais próximo, busca sem acento, receita líquida, lotação por setor e tratamento `502`. | ✔️ Passou |
| [`OrganizerDashboardScreen.test.tsx`](../src/mobile/src/features/dashboard/OrganizerDashboardScreen.test.tsx) | `painel/_layout.tsx`, `OrganizerDashboardScreen.tsx` e `EventSelectorSheet.tsx` (RF-119) | Seleção automática do evento ativo do dia, busca e troca via *bottom sheet*, atalhos para `/portaria/scanner` e `/minha-conta`, estado vazio sem ativos, erro `502` com nova tentativa e guarda de perfil. | ✔️ Passou |

## 4.2. Testes da portaria móvel (RF-117 e RF-118)

No diretório `src/mobile`, execute `npm test -- --runInBand src/features/checkin`. Após as correções do [PR #89](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/pull/89), passaram 34 testes em quatro suítes da portaria.

| Requisito | Cobertura automatizada | Evidência |
| :--- | :--- | :--- |
| RF-117 | Ativação no primeiro toque a partir da portaria, desligamento, leitura simulada somente de QR Code e pausa durante a validação. | [Tela inicial](../src/mobile/src/features/checkin/PortariaScreen.test.tsx) e [scanner](../src/mobile/src/features/checkin/CheckinScanner.test.tsx) |
| RF-118 | Validação na própria tela, código manual com a câmera desligada, normalização, entrada liberada, bloqueio de duplicidade e falha de conexão. | [Testes do scanner](../src/mobile/src/features/checkin/CheckinScanner.test.tsx), [feedback](../src/mobile/src/features/checkin/feedback.test.ts) e [controle de leituras](../src/mobile/src/features/checkin/scan-guard.test.ts) |

**Teste em aparelho físico do [PR #77](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/pull/77), 26/11/2026.** Samsung SM-F741B, Android 17, Expo Go 58.0.6, API local e ingressos fictícios na base de teste.

| Requisito | Ação executada | Resultado observado |
| :--- | :--- | :--- |
| RF-117 | Abrir a portaria e selecionar o evento. | O scanner inicia com a câmera desligada e o campo de código visível. |
| RF-117 e RF-118 | Ativar a câmera e apontar para o QR de um ingresso válido do evento. | A portaria exibiu **Entrada liberada**, informou o setor Pista e registrou a liberação na atividade. |
| RF-118 | Com a câmera desligada, digitar um código válido de outro ingresso do mesmo evento. | A portaria exibiu **Entrada liberada**. |
| RF-118 | Enviar o mesmo código manual pela segunda vez. | A portaria exibiu **Ingresso já utilizado** e aumentou o contador de bloqueados. |

**Revalidação do [PR #89](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/pull/89), 29/11/2026.** No Expo Web com API local, foi validado um código manual, repetido o mesmo código para confirmar o bloqueio e liberado outro ingresso por QR Code com câmera simulada. O leitor foi desligado ao fim.

---

# 5. Instruções de Implantação e DevOps Móvel

*(Esta seção atende diretamente à rubrica **H35c**)*

## 5.1. Proposta de Pipeline de Build e Empacotamento Nativo

O [Mobile CI](../.github/workflows/mobile-ci.yml) usa Node.js 22 e executa `npm ci`, `npm run typecheck`, `npm test -- --ci` e `npx expo-doctor` em alterações do aplicativo. O workflow automatizado valida qualidade e integridade, enquanto a geração e distribuição do APK Android de instalação (conduzida por **Symon Silva Lima**) é documentada no [README do projeto](../README.md).

Para produzir novas versões de teste (proposta estruturada por **Arthur Gomes Chagas**), utiliza-se o EAS Build com um perfil de distribuição interna, após a aprovação no CI. Configura-se o endereço do gateway do ambiente de teste, gera-se o APK no Android e, no iOS físico, registram-se os dispositivos autorizados para provisionamento do build, identificando o commit de cada artefato para vincular os testes à versão distribuída.

## 5.2. Disponibilização de Ambiente de Teste e Emulação Local

1. Inicie o [backend](../src/backend/README.md) e confirme o endereço do API Gateway.
2. Em `src/mobile`, execute `npm ci` com Node.js 22. Copie [`.env.example`](../src/mobile/.env.example) para `.env` e ajuste `EXPO_PUBLIC_API_URL` para o ambiente da tabela abaixo.
3. Execute `npm start`. No Android, use o emulador do Android Studio ou abra o QR de desenvolvimento no Expo Go compatível com o SDK 58. No iOS, use o Expo Go em aparelho físico ou o simulador do Xcode no macOS. Para rodar no navegador, execute `npm run web` e inclua a origem local do Expo Web no `CORS_ORIGINS` do gateway.
4. Para a portaria, entre com um operador vinculado à organização de um evento publicado e habilitado para check-in. Use ingressos fictícios. Valide um pelo leitor, valide outro por digitação e repita um código para comprovar o bloqueio de duplicidade.

| Ambiente | `EXPO_PUBLIC_API_URL` com servidor local |
| :--- | :--- |
| Celular físico na mesma rede Wi-Fi | `http://<IP-do-computador>:3000/api/v1` |
| Emulador padrão do Android Studio | `http://10.0.2.2:3000/api/v1` |
| Simulador iOS no mesmo Mac ou navegador local | `http://localhost:3000/api/v1` |

---

# 6. Referências Acadêmicas e de Engenharia

1. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Projeto de Software*. Belo Horizonte: PUC Minas, [s.d.].
2. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Arquitetura de Software Distribuída*. Belo Horizonte: PUC Minas, [s.d.].
3. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: APIs e Web Services*. Belo Horizonte: PUC Minas, [s.d.].
4. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Cloud Computing*. Belo Horizonte: PUC Minas, [s.d.].
5. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Teste de Software*. Belo Horizonte: PUC Minas, [s.d.].
6. **Google**. [Material Design](https://m3.material.io/).
7. **Apple**. [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/).
8. **Expo**. [Camera](https://docs.expo.dev/versions/latest/sdk/camera/), [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) e [distribuição interna com EAS Build](https://docs.expo.dev/build/internal-distribution/).
9. **React Native**. [Documentação oficial](https://reactnative.dev/docs/getting-started).
