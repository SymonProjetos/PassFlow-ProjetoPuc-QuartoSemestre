# 💻 Etapa 3: Interface Web Responsiva (Front-end Web)

Este documento serve como diretriz mestre de interface e repositório de evidências para a **Etapa 3: Desenvolvimento do Front-end Web**. Ele foi estruturado para orientar o desenvolvimento prático do cliente web, documentar a arquitetura e permitir o acompanhamento e a autogestão das atividades pela equipe.

---

## 🎯 Rubricas de Avaliação desta Etapa

Ao final desta Etapa, cada aluno será avaliado individualmente nestas 6 competências:

1. **H21a-ADS-CST - Aplicar corretamente os padrões de codificação para o desenvolvimento da API.**: Gerenciar e documentar serviços de TI, de forma clara e objetiva (Reavaliação teórica e prática a partir do gerenciamento de serviços no frontend web em [src/frontend/](../src/frontend/)).
2. **H21b-ADS-CST - Aplicar corretamente os padrões de codificação para o desenvolvimento da aplicação web.**: Desenvolver uma arquitetura de aplicação distribuída (Integração dinâmica do cliente web com as APIs do backend distribuído desenvolvidas na Etapa 2, medido no código em [src/frontend/](../src/frontend/) e na seção [Fluxo de Dados e Integração com Backend](#3-fluxo-de-dados-e-integração-com-backend)).
3. **H22a-ADS-CST - Utilizar corretamente Framework web MVC.**: Gerenciar uma arquitetura de aplicação distribuída, testando, implantando e avaliando a solução (Processo de empacotamento, otimização de build estático e elaboração da proposta de deploy automatizado do front-end Web, medido na seção [Instruções de Implantação e DevOps Web](#5-instruções-de-implantação-e-devops-web)).
4. **H23c-ADS-CST - Implementar o projeto de interface e o fluxo de telas do sistema de uma aplicação web.**: Planejar e documentar uma aplicação Web, de forma clara e objetiva (Reavaliação/ajustes de planejamento, diagramação e design, medido em [docs/frontend-web.md](frontend-web.md)).
5. **H24c-ADS-CST - Elaborar e documentar o projeto de interface e o fluxo de telas do sistema de uma aplicação web.**: Desenvolver uma aplicação Web (Construção de telas e componentes funcionais baseados no layout responsivo planejado, consumo de dados assíncronos e controle de estados locais, medido em [src/frontend/](../src/frontend/) e na seção [Desenvolvimento de Páginas e Componentes](#2-desenvolvimento-de-páginas-e-componentes)).
6. **H27b-ADS-CST - Desenvolver testes de integração.**: Gerenciar uma aplicação Web, testando, implantando e avaliando a solução (Escrita de suítes de testes automatizados unitários de componentes ou de interface de ponta a ponta, e auditoria de qualidade/performance no ecossistema web, medido na seção [Estratégia e Relatório de Testes Web](#4-estratégia-e-relatório-de-testes-web)).

---

## 📅 QUADRO DE CONTRIBUIÇÃO REAL (ETAPA 3)

Tabela oficial com a distribuição de tarefas, acompanhamento de entregas e autoria do código da aplicação web em [src/frontend/](../src/frontend/).

- **Status admitidos**: `⌛ Não Iniciado` | `📝 Em Progresso` | `✔️ Entregue`
- **Autoria Git**: Indica a existência de commits dos respectivos estudantes nos arquivos relacionados.

**Atividades Semanais desta Etapa**:
- `ATV3.1` — Desenvolvimento de Funcionalidades - Web (Semanas 10 a 12)
- `ATV3.2` — Testes e Qualidade - Front-End Web (Semana 13)

| Rubrica Curricular | ID Tarefa | Atividade Semanal | Descrição Detalhada da Tarefa | Estudante Responsável | GitHub Username | Status de Entrega | Evidência/Seção Temática | Autoria Git |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **H37b** | `T3.1` | `ATV3.1` | Configuração do Projeto Web (Next.js 16 + TypeScript, fontes, tokens de design) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Instalação/README](../src/frontend/README.md) | [x] |
| **H37b** | `T3.2` | `ATV3.1` | Estilização Global, Layout Base Responsivo e Temas (CSS) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 1.1](#11-identidade-visual-da-interface-web) | [x] |
| **H37b** | `T3.3a` | `ATV3.1` | Telas Core de Apresentação e Descoberta: Landing Page B2B, Catálogo e Busca de Eventos (RF-107) e Detalhes do Evento (RF-108) | Luísa Helena Reis Guimarães | `lhrg13` | `✔️ Entregue` | [Seção 2.1](#21-telas-implementadas) | [x] |
| **H37b** | `T3.3b` | `ATV3.1` | Telas de Identidade e Autenticação: Login, Cadastro, Recuperação de Senha e Minha Conta (RF-101, RF-102, RF-103) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 2.1](#21-telas-implementadas) | [x] |
| **H37b** | `T3.3c` | `ATV3.1` | Telas de Checkout, Escolha de Ingressos, Reserva e Integração de Pagamento (RF-109, RF-111, RF-112) | Ana Beatriz Rodrigues de Araújo | `anabeatrizrod` | `✔️ Entregue` | [Seção 2.1](#21-telas-implementadas) | [x] |
| **H37b** | `T3.3d` | `ATV3.1` | Telas de Carteira Digital, QR Code Dinâmico, Transferência de Ingressos, Reembolso e Painel do Organizador (RF-113, RF-114, RF-115, RF-116, RF-119, RF-120) | Symon Silva Lima | `SymonSL7` | `✔️ Entregue` | [Seção 2.1](#21-telas-implementadas) | [x] |
| **H37b** | `T3.3e` | `ATV3.1` | Portaria responsiva, leitura e validação de ingresso (RF-117/RF-118), cabeçalho próprio e integração da rota | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Portaria](evidencias-portaria-web.md) | [x] |
| **H37b** | `T3.3f` | `ATV3.1` | Cadastro, edição, detalhes e controles operacionais dos eventos no painel do organizador (RF-104, RF-105, RF-106) e visualização de assentos indisponíveis | Gustavo Gomes Pereira Herreira | `GustavoHerreira` | `✔️ Entregue` | [Detalhes do evento](../src/frontend/src/app/painel/%5BeventId%5D/detalhes/EventDetails.tsx) | [x] |
| **H35b** | `T3.4` | `ATV3.1` | Consumo Assíncrono da API backend (Axios + camada `src/api/`) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 3.2](#32-serviços-de-chamada-à-api) | [x] |
| **H37b** | `T3.5` | `ATV3.1` | Gerenciamento de Estado Global do Cliente (Auth, Contextos, Rotas Privadas) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 2.2](#22-rotas-e-estado-de-autenticação) | [x] |
| **H37c** | `T3.6` | `ATV3.2` | Suíte de Testes Automatizados (Jest + React Testing Library — 185 testes / 36 suítes) | Luísa Helena Reis Guimarães, Arthur Gomes Chagas, Symon Silva Lima, Ana Beatriz Rodrigues de Araújo, Gustavo Gomes Pereira Herreira | `lhrg13`, `arthurgchagaspuc2`, `SymonSL7`, `anabeatrizrod`, `GustavoHerreira` | `✔️ Entregue` | [Seção 4.1](#41-arquivos-de-testes-e-resultado-da-execução) | [x] |
| **H37c** | `T3.6b` | `ATV3.2` | Testes e comprovações da Portaria: rota, perfis, câmera, catálogo, recusas, desktop e mobile (41 testes / 6 suítes) | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Comprovações](evidencias-portaria-web.md) | [x] |
| **H35c** | `T3.7` | `ATV3.1` | Configuração de Build, Otimização (Assets, Caching) e Docker Container | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 5.1](#51-conteinerização-da-aplicacao-web) | [x] |
| **H37c** | `T3.8` | `ATV3.2` | Proposta de Implantação e Pipeline de CI/CD Web | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 5.2](#52-proposta-de-infraestrutura-de-deploy-e-automação-de-builds) | [x] |

---

# 1. Escopo e Diretrizes da Interface Web

O cliente web do PassFlow foi construído em **Next.js 16 (App Router) com React 19 e TypeScript**, localizado no diretório [src/frontend/](../src/frontend/). A escolha tecnológica alinha o front-end ao restante do ecossistema da aplicação, garantindo tipagem compartilhada de contratos de API e eliminando a fricção de troca de linguagens entre camadas.

Na topologia distribuída da plataforma, o navegador web atua como cliente unificado através do **API Gateway**: todas as requisições são direcionadas para `http://localhost:3000/api/v1`, cabendo ao gateway o roteamento transparente para os microsserviços (`identity-service`, `catalog-service`, `orders-service`, etc.). O front-end desconhece os endereços individuais dos microsserviços, isolando a infraestrutura e unificando políticas de CORS, autenticação e sessão.

A aplicação front-end é executada na porta **3100**, configurada como origem padrão permitida nas políticas de segurança (`CORS_ORIGINS`) e nos links de callback do backend.

### Diretrizes Globais de UX e Acessibilidade

1. **Feedback Contextual Localizado:** Erros de validação são exibidos junto a cada campo específico. Erros globais da API (ex: credenciais inválidas, falha de conexão) aparecem em cartões de alerta no topo do formulário.
2. **Validação Prévia no Cliente:** Esquemas do `zod` replicam as restrições dos DTOs do backend para evitar tráfego de rede desnecessário.
3. **Gerenciamento Transparente de Estado de Carga:** Botões e ações assíncronas indicam progresso visualmente e desabilitam re-submissões para evitar duplicidade de chamadas.
4. **Acessibilidade Nativa (WCAG 2.2):** Uso de rótulos acessíveis em todos os campos, leitores de tela suportados via atributos `aria-invalid`, `aria-describedby` e `role="alert"`, além de contraste visual elevado.
5. **Internacionalização:** Interface integralmente em português brasileiro (PT-BR).

## 1.1. Identidade Visual da Interface Web

> ⚠️ **Paleta de Cores e Tokens de Design:** A interface adota o sistema de design baseado em variáveis CSS globais declaradas em [`globals.css`](../src/frontend/src/styles/globals.css). As cores seguem a **identidade visual oficial do PassFlow** — azul-marinho como cor primária e verde-limão como acento. Como nenhum componente escreve cor direto no CSS (tudo sai dos tokens), reajustar a marca é editar apenas este bloco.

| Token CSS | Valor Hexadecimal | Aplicação no Sistema |
| :--- | :--- | :--- |
| `--pf-ink` | `#002e62` | Azul-marinho da marca: texto, títulos e botões de ação primária |
| `--pf-accent` | `#a5c63a` | Verde-limão: acento, ações de confirmação (ex.: modal de troca de e-mail) e logotipo |
| `--pf-accent-soft` | `#e4fd97` | Verde-claro: realces e áreas decorativas |
| `--pf-accent-contrast` | `#002e62` | Texto/ícone sobre o acento (marinho sobre o limão) |
| `--pf-muted` | `#6b7280` | Subtítulos, textos auxiliares e estados desabilitados |
| `--pf-border` | `#e5e7eb` | Separadores, divisores e bordas de formulários |
| `--pf-surface` | `#ffffff` | Fundo principal de cartões, modais e containers |
| `--pf-surface-alt` | `#f3f4f6` | Fundo secundário, destaques de tabela e áreas de seleção |
| `--pf-background` | `#fdfcfc` | Fundo quase-branco da aplicação |
| `--pf-danger` | `#b42318` | Alertas de erro, validações falhas e ações destrutivas |
| `--pf-success` | `#067647` | Mensagens de confirmação, status ativo e ingressos válidos |

**Tipografia e Recursos Gráficos**

- **Roboto**: Fonte primária do produto (interface, tabelas e relatórios).
- **Baloo Bhaina 2**: Fonte estilizada exclusiva da marca e do logotipo PassFlow.
- **Logotipo**: símbolo do ingresso (corpo azul-marinho, "P" vazado e picote verde-limão) + "Pass" (marinho) / "Flow" (limão), desenhado em SVG no componente [`Logo.tsx`](../src/frontend/src/components/Logo.tsx). Arquivos da marca em [`public/img/`](../src/frontend/public/img/) (logo, ícone e favicon em `src/app/icon.png`).
- **Ícones**: Biblioteca **Bootstrap Icons** importada via CSS global.

---

# 2. Desenvolvimento de Páginas e Componentes

*(Esta seção atende diretamente às rubricas **H37b** e **H23c**)*

## 2.1. Telas Implementadas

A plataforma web cobre a jornada completa de compradores, organizadores e administradores, além de oferecer suporte responsivo à validação de entrada na portaria dentro do painel de gestão.

| Tela / Módulo | Rota | Requisito Funcional | Arquivo Fonte | Responsável Técnico |
| :--- | :--- | :---: | :--- | :--- |
| **Landing Page B2B** | `/landing` (ou `/`) | - | `src/app/page.tsx` | Luísa Helena Reis Guimarães (`lhrg13`) |
| **Catálogo & Busca de Eventos [HOME]** | `/` (ou `/events`) | **RF-107** | `src/app/events/page.tsx` | Luísa Helena Reis Guimarães (`lhrg13`) |
| **Detalhes do Evento** | `/events/[id]` | **RF-108** | `src/app/events/[id]/page.tsx` | Luísa Helena Reis Guimarães (`lhrg13`) |
| **Acesse sua Conta (Login)** | `/login` | **RF-102** | `src/app/login/LoginForm.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Crie a sua Conta (Cadastro)** | `/cadastro` | **RF-101** | `src/app/cadastro/RegisterForm.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Esqueceu a Senha?** | `/esqueci-senha` | **RF-102, RF-120** | `src/app/esqueci-senha/ForgotPasswordForm.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Redefinição de Senha** | `/reset-password` | **RF-102, RF-120** | `src/app/reset-password/ResetPasswordForm.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Minha Conta / Perfil** | `/minha-conta` | **RF-101, RF-103** | `src/app/minha-conta/AccountPage.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Confirmação de E-mail** | `/confirmar-email` | **RF-101** | `src/app/confirmar-email/ConfirmEmailForm.tsx` | Arthur Gomes Chagas (`arthurgchagaspuc2`) |
| **Checkout de Ingressos** | `/checkout` | **RF-109, RF-111** | `src/app/checkout/CheckoutPage.tsx` | Ana Beatriz Rodrigues de Araújo (`anabeatrizrod`) |
| **Sucesso do Pagamento** | `/payment/success` | **RF-111, RF-112** | `src/app/payment/success/page.tsx` | Ana Beatriz Rodrigues de Araújo (`anabeatrizrod`) |
| **Cancelamento de Pagamento** | `/payment/cancel` | **RF-111, RF-112** | `src/app/payment/cancel/page.tsx` | Ana Beatriz Rodrigues de Araújo (`anabeatrizrod`) |
| **Carteira Digital & Meus Ingressos** | `/carteira` | **RF-113** | `src/app/carteira/WalletPage.tsx` | Ana Beatriz Rodrigues de Araújo (`anabeatrizrod`) |
| **Detalhes do Ingresso, QR Code & Ações** | `/carteira/[id]` | **RF-114, RF-115, RF-116** | `src/app/carteira/[id]/TicketDetail.tsx` | Symon Silva Lima (`SymonSL7`) |
| **Cadastro, Edição e Detalhes de Eventos** | `/painel/eventos/novo`, `/painel/eventos/[id]`, `/painel/[eventId]/detalhes` | **RF-104, RF-105, RF-106** | `src/app/painel/eventos/`, `EventDetails.tsx` | Gustavo Gomes Pereira Herreira (`GustavoHerreira`) |
| **Painel de Indicadores (Dashboard)** | `/painel` | **RF-119** | `src/app/painel/ExecutiveReport.tsx` | Symon Silva Lima (`SymonSL7`) |
| **Gestão de Eventos (Visão Geral)** | `/painel/eventos` | **RF-119** | `src/app/painel/EventsPanel.tsx` | Symon Silva Lima (`SymonSL7`) |
| **Dashboard do Evento** | `/painel/[eventId]` | **RF-119** | `src/app/painel/[eventId]/EventDashboard.tsx` | Symon Silva Lima (`SymonSL7`) |
| **Relatórios Financeiros** | `/painel/relatorios` | **RF-119** | `src/app/painel/relatorios/FinancialReport.tsx` | Symon Silva Lima (`SymonSL7`) |
| **Portaria e Validação de Entrada** | `/painel/portaria` (redirect `/portaria`) | **RF-117, RF-118** | `src/app/painel/portaria/` | Érico Augusto Silva e Souza (`Erico-AS`) |
| **Central de Ajuda e Contato** | `/ajuda`, `/contato` | **RF-120** | `src/app/ajuda/page.tsx` | Symon Silva Lima (`SymonSL7`) |

---

### Detalhamento das Entregas por Integrante da Equipe

#### 🔴 Entregas de Ana Beatriz Rodrigues de Araújo (`@anabeatrizrod`)

1. **Checkout e Reserva de Ingressos (`/checkout` — `RF-109`, `RF-111`):**
   - Esteira de finalização de compra com temporizador de reserva garantida de assento/lote (prevenção de *overbooking*).
   - Formulário de dados do comprador e seleção de formas de pagamento (Pix, Cartão de Crédito).
   - Integração de validação de cupons de desconto e exibição detalhada de taxas de conveniência.

2. **Telas de Feedback de Pagamento (`/payment/success`, `/payment/cancel` — `RF-111`, `RF-112`):**
   - Telas de retorno para confirmação de transação aprovada (com geração imediata de atalho para a carteira digital) ou alertas de cancelamento/recusa de pagamento com opções de nova tentativa.

3. **Carteira Digital e Meus Ingressos (`/carteira` — `RF-113`):**
   - Listagem centralizada de ingressos ativos e passados do comprador com filtros por status (Válido, Utilizado, Cancelado, Transferido) e histórico de pedidos.

---

#### 🔵 Entregas de Arthur Gomes Chagas (`@arthurgchagaspuc2`)

1. **Autenticação e Identidade (`/login`, `/cadastro` — `RF-101`, `RF-102`):**
   - Formulários com validação rigorosa no cliente utilizando `react-hook-form` e `zod`.
   - Alternância dinâmica de cadastro entre Pessoa Física (CPF) e Pessoa Jurídica (CNPJ) com formatação automática de máscaras e checagem de dígitos verificadores.
   - Suporte a cookies `HttpOnly` para persistência segura da sessão.

2. **Recuperação de Senha e Gestão de Perfil (`/esqueci-senha`, `/reset-password`, `/minha-conta`, `/confirmar-email` — `RF-101`, `RF-103`, `RF-120`):**
   - Fluxo de recuperação de senha por e-mail com tokens temporários de redefinição e confirmação de endereço de e-mail.
   - Painel do usuário para atualização de dados pessoais, alteração de senha, gestão de equipe operacional e exclusão definitiva de conta com confirmação por modal de segurança (LGPD).

---

#### 🟣 Entregas de Érico Augusto Silva e Souza (`@Erico-AS`)

1. **Portaria Responsiva e Validação de Entrada (`/painel/portaria` — `RF-117`, `RF-118`):**
   - Implementação da tela de controle de acesso responsiva (desktop e mobile web) integrada ao painel de gestão, com cabeçalho próprio, seleção de evento, leitura de QR Code via câmera, validação manual de código e histórico da sessão.
   - Integração com os endpoints de validação atômica de ingressos (`POST /tickets/validate`) e interpretação clara dos motivos de recusa (ingresso já utilizado, cancelado ou inválido).

---

#### 🟠 Entregas de Gustavo Gomes Pereira Herreira (`@GustavoHerreira`)

1. **Cadastro, Edição e Controles Operacionais de Eventos (`/painel/eventos/novo`, `/painel/eventos/[id]`, `/painel/[eventId]/detalhes` — `RF-104`, `RF-105`, `RF-106`):**
   - Fluxo completo exclusivo da plataforma Web para criação, configuração e edição de eventos pelos organizadores.
   - Parametrização de informações gerais (título, descrição, categoria, data/horário, endereço e banner), definição de modalidades (`Lugar marcado`, `Setor único` ou `Múltiplos setores`), configuração de setores, lotes, preços, visualização de assentos indisponíveis e controles operacionais de vendas e check-in.

---

#### 🟢 Entregas de Luísa Helena Reis Guimarães (`@lhrg13`)

1. **Landing Page B2B (`src/app/page.tsx`):**
   - Página institucional e comercial desenvolvida para atração de organizadores de eventos e produtores culturais.
   - Apresenta as vantagens tecnológicas do PassFlow (emissão instantânea de QR Code, controle antifraude, taxa transparente e relatórios em tempo real) com chamadas de ação claras (CTAs) e design responsivo.

2. **Catálogo e Busca de Eventos [HOME] (`src/app/events/page.tsx` — `RF-107`):**
   - Vitrine principal da plataforma responsável por listar todos os eventos ativos recebidos do `catalog-service`.
   - Incorpora barra de pesquisa dinâmica por texto livre (nome, artistas, descrição), filtros simultâneos por categoria, faixa de datas e localização, integração com `LocationProvider` para ordenação por proximidade geográfica, estados de carregamento (*skeletons*) e tratamento gracioso para resultados vazios.

3. **Detalhes do Evento (`src/app/events/[id]/page.tsx` — `RF-108`):**
   - Interface completa de apresentação individual do evento selecionado, exibindo banner oficial, data, horário, local detalhado, produtor responsável e descrição expandida.
   - Tabela/mapa interativo de setores e categorias de ingressos (Pista, VIP, Camarote, assentos PcD) com atualização de lotes e disponibilidade em tempo real e integração direta com o checkout.

---

#### 🟡 Entregas de Symon Silva Lima (`@SymonSL7`)

1. **Detalhes do Ingresso e Ações (`/carteira/[id]` — `RF-114`, `RF-115`, `RF-116`):**
   - Visualização detalhada do ingresso individual com geração de QR Code dinâmico em SVG seguro para validação na entrada do evento.
   - Funcionalidades de transferência de titularidade de ingresso via e-mail do destinatário e solicitação de reembolso direto na plataforma.

2. **Painel do Organizador, Relatórios e Notificações (`/painel`, `/painel/eventos`, `/painel/[eventId]`, `/painel/relatorios`, `/ajuda` — `RF-119`, `RF-120`):**
   - Dashboard executivo com gráficos e cartões contendo métricas de vendas, receita acumulada, taxa de conversão e check-ins efetuados em tempo real.
   - Módulo de acompanhamento de eventos cadastrados, relatórios financeiros detalhados, integração com disparo de notificações automáticas (`RF-120`) e central de ajuda/suporte (`/ajuda`, `/contato`).

---

## 2.2. Rotas e Estado de Autenticação

O gerenciamento da sessão do usuário ocorre centralizadamente através do `AuthProvider` (`src/providers/auth.provider.tsx`).

```typescript
// Exemplo conceitual da verificação de sessão no AuthProvider
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User null |>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // A checagem envia os cookies HttpOnly automaticamente
    api.get('/users/me')
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider !!user isAuthenticated: loading, user, value="{{" }}>
      {children}
    </AuthContext.Provider>
  );
};
```

**Segurança dos Tokens:** Os tokens JWT emitidos pelo backend são armazenados exclusivamente em cookies com flag `HttpOnly`. Isso previne que scripts maliciosos de terceiros executados no navegador consigam acessar credenciais ou tokens de acesso.

---

## 2.3. Portaria — RF-117/RF-118

A Portaria usa `/painel/portaria`; `/portaria` é um redirecionamento de compatibilidade. A integração no layout do painel seleciona exclusivamente o cabeçalho e a navegação próprios da Portaria, com o logo oficial. O conteúdo é responsivo em desktop e celular, sem o recuo fixo do menu de outras páginas. O atalho **Gerenciar equipe** leva a `/painel/configuracoes`.

A entrega de Érico Augusto Silva e Souza (`Erico-AS`) compreende leitura de QR, validação manual, interpretação das recusas e histórico da sessão (RF-117/RF-118), além dos testes específicos e das comprovações. A revisão passou em 185 testes web / 36 suítes, dos quais 41 testes / 6 suítes são da Portaria. [Relatório, prints desktop/mobile e vídeo](evidencias-portaria-web.md).

---

# 3. Fluxo de Dados e Integração com Backend

*(Esta seção atende diretamente à rubrica **H35b**)*

## 3.1. Arquitetura de Comunicação Cliente-Servidor

O diagrama abaixo ilustra o fluxo de dados entre os componentes do Front-end Web, o API Gateway e os serviços de backend.

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário / Navegador
    participant Web as Front-end (Next.js)
    participant Gateway as API Gateway (:3000)
    participant Catalog as catalog-service
    participant Order as orders-service
    participant Identity as identity-service

    Note over User, Catalog: Fluxo de Descoberta e Catálogo (Luísa)
    User->>Web: Acessa Home / Catálogo (/events)
    Web->>Gateway: GET /api/v1/events?search=...
    Gateway->>Catalog: Consulta catálogo de eventos ativos
    Catalog-->>Gateway: Retorna lista de eventos e metadados
    Gateway-->>Web: Resposta JSON 200 OK
    Web-->>User: Renderiza Vitrine de Eventos (RF-107)

    User->>Web: Seleciona Evento (/events/:id)
    Web->>Gateway: GET /api/v1/events/:id
    Gateway->>Catalog: Busca detalhes, lotes e disponibilidade
    Catalog-->>Gateway: Detalhes do evento e setores
    Gateway-->>Web: Resposta JSON 200 OK
    Web-->>User: Exibe Detalhes e Ingressos (RF-108)

    Note over User, Order: Fluxo de Autenticação & Compra (Arthur / Ana Beatriz)
    User->>Web: Inicia Checkout / Login
    Web->>Gateway: POST /api/v1/auth/login
    Gateway->>Identity: Valida credenciais do usuário
    Identity-->>Gateway: Sucesso + Set-Cookie (HttpOnly JWT)
    Gateway-->>Web: 200 OK
    Web->>Gateway: POST /api/v1/orders (Reserva ingressos)
    Gateway->>Order: Processa reserva e pagamento
    Order-->>Gateway: Confirmação do pedido
    Gateway-->>Web: 201 Created
    Web-->>User: Exibe Confirmação de Compra (RF-111)
```

## 3.2. Serviços de Chamada à API

As requisições HTTP são centralizadas no cliente Axios [`src/lib/axios.ts`](../src/frontend/src/lib/axios.ts), pré-configurado com a baseURL do API Gateway e a opção `withCredentials: true` para o envio automático dos cookies de sessão.

---

# 4. Estratégia e Relatório de Testes Web

*(Esta seção atende diretamente à rubrica **H37c**)*

A qualidade da aplicação web é garantida por uma suíte completa de testes de componentes e integração automatizados.

## 4.1. Arquivos de Testes e Resultado da Execução

- **Frameworks e Utilitários:** Jest, React Testing Library, `@testing-library/user-event` e `axios-mock-adapter`.
- **Comando de Execução:** `cd src/frontend && npm test`
- **Métricas Finais:** **36 suítes de teste | 185 testes individuais | 100% de aprovação (0 falhas).**

### Tabela de Cobertura de Testes da Interface Web

| Arquivo de Teste | Módulo / Componente Testado | Funcionalidades e Requisitos Cobertos | Status |
| :--- | :--- | :--- | :---: |
| `HomePage.test.tsx` | `src/app/events/page.tsx` | **RF-107:** Renderização do catálogo, busca textual, aplicação de filtros por categoria e suporte a geolocalização. | ✔️ Passou |
| `EventsPage.test.tsx` | `src/app/events/page.tsx` | **RF-107:** Listagem paginada de eventos, estados de carregamento (*skeleton*) e mensagem de catálogo vazio. | ✔️ Passou |
| `EventDetail.test.tsx` | `src/app/events/[id]/page.tsx` | **RF-108:** Exibição de preços, setores, mapa de assentos, lotes e navegação para reserva de ingressos. | ✔️ Passou |
| `LoginForm.test.tsx` | `src/app/login/LoginForm.tsx` | **RF-102:** Validação de campos obrigatórios, autenticação com sucesso e exibição de erros de credenciais. | ✔️ Passou |
| `RegisterForm.test.tsx` | `src/app/cadastro/RegisterForm.tsx` | **RF-101:** Validação de formulário PF/PJ, verificação de máscaras de CPF/CNPJ e envio de cadastro. | ✔️ Passou |
| `AccountPage.test.tsx` | `src/app/minha-conta/AccountPage.tsx` | **RF-101, RF-103:** Atualização de perfil, alteração de senha e modal de confirmação para exclusão de conta. | ✔️ Passou |
| `CheckoutPage.test.tsx` | `src/app/checkout/CheckoutPage.tsx` | **RF-109, RF-111:** Validação de timer de reserva, cupom de desconto, seleção de pagamento e emissão do pedido. | ✔️ Passou |
| `WalletPage.test.tsx` | `src/app/carteira/WalletPage.tsx` | **RF-113, RF-116:** Exibição da lista de ingressos comprados, histórico de transações e botão de cancelamento. | ✔️ Passou |
| `TicketDetail.test.tsx` | `src/app/carteira/[id]/TicketDetail.tsx` | **RF-114, RF-115:** Gerador de QR Code dinâmico em SVG, transferência de titularidade e bloqueio de uso duplo. | ✔️ Passou |
| `EventDetails.test.tsx` | `src/app/painel/[eventId]/detalhes/EventDetails.tsx` | **RF-104, RF-105, RF-106:** Detalhes do evento, controles operacionais de vendas/check-in e assentos indisponíveis. | ✔️ Passou |
| `ExecutiveReport.test.tsx` | `src/app/painel/ExecutiveReport.tsx` | **RF-119:** Renderização dos gráficos de desempenho, indicadores financeiros e exportação de dados. | ✔️ Passou |
| `PortariaPage.test.tsx` (6 suítes) | `src/app/painel/portaria/` | **RF-117, RF-118:** Leitura de QR Code, validação manual, perfis de acesso, recusas e histórico (41 testes). | ✔️ Passou |
| `auth.provider.test.tsx` | `src/providers/auth.provider.tsx` | Manutenção do estado do usuário autenticado, recuperação de sessão via `/users/me` e logout. | ✔️ Passou |
| `axios.test.ts` | `src/lib/axios.ts` | Interceptação de respostas 401, renovação de requisições e inclusão de credenciais. | ✔️ Passou |

---

# 5. Instruções de Implantação e DevOps Web

*(Esta seção atende diretamente à rubrica **H35c**)*

## 5.1. Conteinerização da Aplicação Web

O empacotamento da aplicação web utiliza um [`Dockerfile`](../src/frontend/Dockerfile) otimizado em três estágios (*multi-stage build*) para garantir imagens leves e seguras para produção.

```dockerfile
# Estágio 1: Dependências
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Estágio 2: Build da Aplicação
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Estágio 3: Imagem Final de Execução
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3100
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3100
CMD ["node", "server.js"]
```

### Comandos para Build e Execução Local via Docker:

```bash
# Navegar até o diretório do front-end
cd src/frontend

# Construir a imagem Docker
docker build -t passflow-web .

# Executar o container na porta 3100
docker run -p 3100:3100 passflow-web
```

---

## 5.2. Proposta de Infraestrutura de Deploy e Automação de Builds

A automação de entrega contínua está implementada no repositório através do workflow GitHub Actions [`.github/workflows/web-ci.yml`](../.github/workflows/web-ci.yml), garantindo validação automatizada a cada alteração no código.

```yaml
name: Web Front-end CI

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
          cache-dependency-path: src/frontend/package-lock.json

      - name: Instalar Dependências
        run: cd src/frontend && npm ci

      - name: Checagem de Tipos (TypeScript)
        run: cd src/frontend && npm run typecheck

      - name: Executar Suíte de Testes Automatizados
        run: cd src/frontend && npm test -- --ci

      - name: Build de Produção Next.js
        run: cd src/frontend && npm run build
```

---

# 6. Referências Acadêmicas e de Engenharia

1. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Projeto de Software*. Belo Horizonte: PUC Minas, [s.d.].
2. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Arquitetura de Software Distribuída*. Belo Horizonte: PUC Minas, [s.d.].
3. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: APIs e Web Services*. Belo Horizonte: PUC Minas, [s.d.].
4. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Cloud Computing*. Belo Horizonte: PUC Minas, [s.d.].
5. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Teste de Software*. Belo Horizonte: PUC Minas, [s.d.].
6. **NIELSEN, Jakob**. *Projetando Websites*: Usabilidade Desenvolvido por Jakob Nielsen. Rio de Janeiro: Campus, 2000.
7. **KRUG, Steve**. *Não me faça pensar*: Uma abordagem de bom senso à usabilidade na Web. Rio de Janeiro: Alta Books, 2014.
8. **VERCEL**. *Next.js Documentation — App Router and Architecture*. Disponível em: https://nextjs.org/docs.
9. **REACT HOOK FORM**. *Building Performant Forms with React Hook Form*. Disponível em: https://react-hook-form.com/docs.
10. **ZOD**. *TypeScript-first schema validation with static type inference*. Disponível em: https://zod.dev.
11. **TESTING LIBRARY**. *React Testing Library Guiding Principles*. Disponível em: https://testing-library.com/docs.
12. **W3C**. *Web Content Accessibility Guidelines (WCAG) 2.2*. Disponível em: https://www.w3.org/TR/WCAG22/.
13. **BRASIL**. *Lei nº 13.709, de 14 de agosto de 2018* (Lei Geral de Proteção de Dados Pessoais - LGPD).
