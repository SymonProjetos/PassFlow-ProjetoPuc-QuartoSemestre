# ⚙️ Etapa 2: APIs, Web Services e Persistência de Dados Distribuída

Este documento serve como diretriz mestre de engenharia e repositório de evidências para a **Etapa 2: Desenvolvimento de APIs, Web Services e Persistência**. Ele foi estruturado para orientar o desenvolvimento prático do backend distribuído e permitir o acompanhamento e auto-gestão das atividades pelos alunos.

---

## 🎯 Rubricas de Avaliação desta Etapa

Ao final desta Etapa, cada aluno será avaliado individualmente nestas 6 competências (incluindo oportunidades de desenvolvimento e reavaliação):

1. **H21a-ADS-CST - Aplicar corretamente os padrões de codificação para o desenvolvimento da API.**: Gerenciar e documentar serviços de TI, de forma clara e objetiva (Reavaliação teórica e prática a partir do gerenciamento de serviços no backend em [src/backend/](src/backend/)).
2. **H23a-ADS-CST - Modelar os dados da API dentro do contexto levantado.**: Desenvolver uma arquitetura de aplicação distribuída (Medido no código em [src/backend/](src/backend/) e na seção [Modelagem da Aplicação e Arquitetura de Dados](#2-modelagem-da-aplicacao-e-arquitetura-de-dados)).
3. **H23b-ADS-CST - Definir corretamente os recursos e as rotas da API.**: Gerenciar uma arquitetura de aplicação distribuída, testando, implantando e avaliando a solução (Medido na seção [Instruções de Implantação e DevOps](#5-instrucoes-de-implantacao-e-devops)).
4. **H23d-ADS-CST - Implementar o processo de autenticação de usuário do sistema.**: Desenvolver APIs e Web Services (Medido na seção [Especificação Avançada de Endpoints](#3-especificacao-avancada-de-endpoints) e atualizações no design de contratos).
5. **H24a-ADS-CST - Definir e documentar a arquitetura da aplicação distribuída.**: Planejar e documentar APIs e Web Services, de forma clara e objetiva (Medido em [src/backend/](src/backend/) e na construção real dos endpoints).
6. **H24b-ADS-CST - Projetar a arquitetura baseada em API.**: Gerenciar APIs e Web Services, testando, implantando e avaliando a solução (Medido na seção [Estratégia e Relatório de Testes Automatizados](#4-estrategia-e-relatorio-de-testes-automatizados)).
7. **H25a-ADS-CST - Selecionar e avaliar corretamente o modelo de dados NoSQL para o contexto da aplicação distribuída.**: Planejar e documentar Banco de dados No-SQL, de forma clara e objetiva (Medido em [src/backend/](src/backend/) e na construção real dos endpoints).
8. **H25b-ADS-CST - Implementar corretamente as funcionalidades que envolvem o banco de dados NoSQL para armazenamento e recuperação de dados.**: Planejar e documentar Banco de dados No-SQL, de forma clara e objetiva (Medido em [src/backend/](src/backend/) e na construção real dos endpoints).
9. **H27a-ADS-CST - Desenvolver testes de unidade.**: Gerenciar APIs e Web Services, testando, implantando e avaliando a solução (Medido na seção [Estratégia e Relatório de Testes Automatizados](#4-estrategia-e-relatorio-de-testes-automatizados)).


---

## 📅 QUADRO DE CONTRIBUIÇÃO REAL (ETAPA 2)

**Atenção alunos:** Preencham esta tabela para atualizar o andamento das tarefas e quem foi o responsável técnico pela construção do backend. Os nomes, usuários e links de evidências devem corresponder aos entregáveis em [src/backend/](src/backend/).

- **Status admitidos**: `⌛ Não Iniciado` | `📝 Em Progresso` | `✔️ Entregue`
- **Autoria Git**: Indica se há commits desse estudante nos arquivos da tarefa.

**Atividades Semanais desta Etapa** (ver [Cronograma do Semestre](contexto.md#-cronograma-do-semestre-semana--periodo)):
- `ATV2.1` — Desenvolvimento de Funcionalidades - API (Semanas 5 a 8)
- `ATV2.2` — Testes - API (Semana 9)

| Rubrica Curricular | ID Tarefa | Atividade Semanal | Descrição Detalhada da Tarefa | Estudante Responsável | GitHub Username | Status de Entrega | Evidência/Seção Temática | Autoria Git |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **H36b** | `T2.1` | `ATV2.1` | Configuração do Boilerplate da API, Roteamento e Inicialização |  Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Instalação/README](src/backend/README.md) | [ ] |
| **H36b** | `T2.2` | `ATV2.1` | Modelagem e Persistência de Dados (Conexão DB, ORM, Schemas) | Symon Silva Lima | `SymonSL7` | `✔️ Entregue` | [Seção 2.1](#21-schema-e-diagrama-entidade-relacionamento) | [ ] |
| **H36b** | `T2.3` | `ATV2.1` | Implementação de Endpoints CRUD e Lógica de Negócios Principal | Ana Beatriz Rodrigues de Araújo, Arthur Gomes Chagas, Érico Augusto Silva e Souza, Gustavo Gomes Pereira Herreira, Luísa Helena Reis Guimarães e Symon Silva Lima | `anabeatrizrod, arthurgchagaspuc2, Erico-AS, GustavoHerreira, lhrg13 e SymonSL7` | `✔️ Entregue` | [Seção 3.0](#3-especificacao-avancada-de-endpoints) | [ ] |
| **H36b** | `T2.4` | `ATV2.1` | Mecanismo de Segurança da API (Autenticação/Autorização JWT) | Arthur Gomes Chagas | `arthurgchagaspuc2` | `✔️ Entregue` | [Seção 3.3](#33-seguranca-e-autorizacao) | [ ] |
| **H35b** | `T2.5` | `ATV2.1` | Gateway, Integração de Serviços Web e Clientes HTTP Externos | Ana Beatriz Rodrigues de Araújo | `anabeatrizrod ` | `✔️ Entregue` | [Seção 2.2](#22-integracao-e-infraestrutura-distribuida) | [ ] |
| **H36c** | `T2.6` | `ATV2.2` | Desenvolvimento de Testes Automatizados (Unitários/Integração) | Ana Beatriz Rodrigues de Araújo, Arthur Gomes Chagas, Érico Augusto Silva e Souza, Gustavo Gomes Pereira Herreira, Luísa Helena Reis Guimarães e Symon Silva Lima | `anabeatrizrod, arthurgchagaspuc2, Erico-AS, GustavoHerreira, lhrg13 e SymonSL7` | `✔️ Entregue` | [Seção 4.0](#4-estrategia-e-relatorio-de-testes-automatizados) | [ ] |
| **H35c** | `T2.7` | `ATV2.1` | Construção de Dockerfile e Configuração de docker-compose | Érico Augusto | `Erico-AS` | `✔️ Entregue` | [Seção 5.1](#51-conteinerizacao-de-servicos) | [ ] |
| **H36c** | `T2.8` | `ATV2.2` | Proposta de Implantação e Pipeline de CI/CD Backend | Érico Augusto Silva e Souza | `Erico-AS` | `✔️ Entregue` | [Seção 5.2](#52-proposta-de-infraestrutura-de-deploy-e-ambiente-em-producao) | [ ] |

---

### Contribuição específica — RF-117/RF-118

| Entrega | Responsável | Status | Evidência |
| :--- | :--- | :--- | :--- |
| Aplicativo de portaria, consumo da validação e testes mobile | Érico Augusto Silva e Souza (`Erico-AS`) | ✔️ Implementado; CI aprovado na entrega | [Commit 97c8251](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/commit/97c8251cf238d216db5565ac8bb50bbb5e3a73f4) e [Mobile CI](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/actions/runs/37172299816) |
| Contrato consumido: `POST /api/v1/tickets/validate` | Backend existente; integração documentada nesta entrega mobile | Implementado na branch de referência | [CheckinService](../src/backend/apps/tickets-service/src/checkin/checkin.service.ts) |

A autoria desta entrega mobile não implica autoria exclusiva do endpoint backend preexistente. As tarefas gerais da equipe acima permanecem para preenchimento pelos respectivos responsáveis.

# 1. Escopo e Objetivos do Backend

O ecossistema de microsserviços do PassFlow foi projetado para descentralizar a bilheteria e a gestão de eventos, garantindo alta disponibilidade e desempenho em momentos de pico. O backend é composto por um API Gateway e cinco microsserviços independentes em NestJS e TypeScript (`identity-service`, `catalog-service`, `inventory-service`, `orders-service` e `tickets-service`), organizados em um monorepo.

Cada serviço possui sua própria base lógica isolada em MongoDB (padrão database-per-service), o que elimina gargalos de concorrência e suporta estruturas flexíveis de documentos (como eventos com lotação por setor e mapas de assentos). A mensageria assíncrona é realizada via RabbitMQ para garantir consistência eventual e isolamento de falhas entre os fluxos críticos de pagamento, emissão de ingressos e estoque.

---

# 2. Modelagem da Aplicação e Arquitetura de Dados

*(Esta seção atende diretamente à rubrica **H35b**)*

## 2.1. Schema e Diagrama de Classes

O projeto emprega o MongoDB por meio do Mongoose, utilizando coleções independentes para cada microsserviço. As referências entre domínios distintos são mantidas exclusivamente por identificadores lógicos (`ObjectId` em formato de string), sem chaves estrangeiras relacionais rígidas.

O diagrama abaixo representa as classes de domínio extraídas dos schemas Mongoose implementados em [`src/backend/`](../src/backend/).

```mermaid
classDiagram
    class PapelUsuario {
        <<enumeration>>
        CLIENTE
        ORGANIZADOR
        OPERADOR_PORTARIA
        BILHETERIA
        ADMIN
    }

    class TipoEvento {
        <<enumeration>>
        COM_ASSENTOS
        POR_SETOR
    }

    class StatusEvento {
        <<enumeration>>
        RASCUNHO
        PUBLICADO
        FINALIZADO
        CANCELADO
    }

    class StatusReserva {
        <<enumeration>>
        PENDENTE
        CONFIRMADA
        LIBERADA
        EXPIRADA
    }

    class StatusPedido {
        <<enumeration>>
        AGUARDANDO_PAGAMENTO
        PAGO
        CANCELADO
        REEMBOLSADO
    }

    class StatusBloqueioAssento {
        <<enumeration>>
        BLOQUEADO
        VENDIDO
    }

    class StatusIngresso {
        <<enumeration>>
        VALIDO
        USADO
        CANCELADO
    }

    class Usuario {
        +String id
        +String name
        +String email
        +String passwordHash
        +PapelUsuario role
        +Date createdAt
        +Date updatedAt
    }

    class Evento {
        +String id
        +String title
        +String description
        +String category
        +TipoEvento kind
        +Date startsAt
        +Date endsAt
        +StatusEvento status
        +String organizerId
        +String imageUrl
        +Date createdAt
        +Date updatedAt
    }

    class Local {
        +String name
        +String address
        +String city
    }

    class Setor {
        +String id
        +String name
        +int capacity
        +int priceCents
    }

    class Assento {
        +String code
        +String row
        +int number
        +boolean accessible
    }

    class EstoqueSetor {
        +String id
        +String eventId
        +String sectorId
        +int capacity
        +int reserved
        +int sold
        +Date createdAt
        +Date updatedAt
    }

    class BloqueioAssento {
        +String id
        +String eventId
        +String sectorId
        +String seatCode
        +String reservationId
        +StatusBloqueioAssento status
        +Date createdAt
        +Date updatedAt
    }

    class Reserva {
        +String id
        +String userId
        +String eventId
        +StatusReserva status
        +Date expiresAt
        +Date createdAt
        +Date updatedAt
    }

    class ItemReserva {
        +String sectorId
        +String seatId
        +int quantity
    }

    class Pedido {
        +String id
        +String userId
        +String reservationId
        +StatusPedido status
        +int totalCents
        +String paymentReference
        +Date paidAt
        +Date createdAt
    }

    class ItemPedido {
        +String eventId
        +String sectorId
        +String seatId
        +int quantity
        +int unitPriceCents
    }

    class Ingresso {
        +String id
        +String code
        +String issueKey
        +String orderId
        +String userId
        +String eventId
        +String sectorId
        +String seatId
        +StatusIngresso status
        +Date usedAt
        +String validatedBy
        +Date createdAt
    }

    Usuario --> PapelUsuario
    Evento --> TipoEvento
    Evento --> StatusEvento
    BloqueioAssento --> StatusBloqueioAssento
    Reserva --> StatusReserva
    Pedido --> StatusPedido
    Ingresso --> StatusIngresso

    Evento "1" *-- "1" Local
    Evento "1" *-- "*" Setor
    Setor "1" *-- "*" Assento

    Reserva "1" *-- "*" ItemReserva
    Pedido "1" *-- "*" ItemPedido

    Usuario "1" --> "*" Evento : organizerId
    Usuario "1" --> "*" Reserva : userId
    Usuario "1" --> "*" Pedido : userId
    Usuario "1" --> "*" Ingresso : userId

    Evento "1" --> "*" EstoqueSetor : eventId
    Evento "1" --> "*" BloqueioAssento : eventId
    Evento "1" --> "*" Reserva : eventId

    Reserva "1" --> "1" Pedido : reservationId
    Reserva "1" --> "*" BloqueioAssento : reservationId

    Pedido "1" --> "*" Ingresso : orderId
    Evento "1" --> "*" Ingresso : eventId
```

### Legenda dos Microsserviços e Coleções (Tabelas)

| Microsserviço | Coleção MongoDB | Classe de Domínio | Tradução (Entidade) | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **identity-service** | `users` | `User` | Usuário | Cadastro de usuários com perfil de acesso (RBAC). |
| **catalog-service** | `events` | `Event` ← `Venue`, `Sector`, `Seat` | Evento ← Local, Setor, Assento | Catálogo de eventos com local, setores e mapa de assentos embutidos. |
| **inventory-service** | `sector_stock` | `SectorStock` | Estoque do Setor | Estoque atômico por setor — fonte da verdade contra overbooking. |
| **inventory-service** | `seat_holds` | `SeatHold` | Bloqueio de Assento | Bloqueio individual de assento marcado (índice único impede duplicação). |
| **inventory-service** | `reservations` | `Reservation` ← `ReservationItem` | Reserva ← Item da Reserva | Reserva temporária com prazo de expiração (RF-109 / RF-110). |
| **orders-service** | `orders` | `Order` ← `OrderItem` | Pedido ← Item do Pedido | Pedido de compra com status de pagamento e preço congelado. |
| **tickets-service** | `tickets` | `Ticket` | Ingresso | Ingresso digital com QR code, transferência e check-in na portaria. |

*(Nota: Os enums também seguem traduções diretas como: `UserRole` = Papel do Usuário, `EventKind` = Formato do Evento, `Order` = Pedido, `Ticket` = Ingresso).*

### Comunicação Assíncrona (RabbitMQ)

Os serviços se mantêm consistentes via eventos publicados em filas:

| Evento | Produtor | Consumidor(es) | Finalidade |
| :--- | :--- | :--- | :--- |
| `event.published` | catalog-service | inventory-service | Cria o estoque (`SectorStock` + `SeatHold`) ao publicar o evento. |
| `order.paid` | orders-service | inventory-service, tickets-service, notifications | Confirma reserva, emite ingressos e dispara notificação ao cliente. |
| `order.cancelled` | orders-service | inventory-service | Libera reserva e devolve vagas ao estoque. |
| `reservation.expired` | inventory-service | orders-service | Cancela pedido pendente cuja reserva expirou. |


## 2.2. Integração e Infraestrutura Distribuída

A infraestrutura do PassFlow foi projetada com uma arquitetura distribuída baseada em microsserviços, permitindo a separação das responsabilidades e a escalabilidade independente dos componentes da aplicação.

As requisições externas são centralizadas pelo API Gateway, que realiza o roteamento para o microsserviço responsável pela operação. Dessa forma, os serviços permanecem desacoplados e podem ser executados e escalados de forma independente conforme a demanda.

A comunicação entre os componentes ocorre de duas formas:

* **Síncrona:** realizada por meio de requisições HTTP/REST, principalmente entre o API Gateway e os microsserviços, para operações que necessitam de resposta imediata.

* **Assíncrona:** realizada por meio do RabbitMQ, utilizando eventos e filas para desacoplar operações entre os serviços. Os principais eventos utilizados pelo sistema estão descritos na seção de Comunicação Assíncrona apresentada anteriormente.

### **Concorrência e controle de disponibilidade**
O controle de concorrência é especialmente importante no inventory-service, pois múltiplos usuários podem tentar adquirir ingressos do mesmo evento simultaneamente.

Para evitar overbooking, o estoque por setor é mantido na coleção `sector_stock`, que funciona como fonte de verdade para a quantidade disponível. Para ingressos com assentos marcados, a coleção `seat_holds` utiliza um índice único, impedindo que o mesmo assento seja reservado simultaneamente por mais de uma operação.

### **Persistência distribuída**
A aplicação utiliza MongoDB como mecanismo de persistência. As coleções são organizadas de acordo com a responsabilidade de cada microsserviço, evitando que os serviços dependam diretamente das estruturas internas uns dos outros. Essa separação permite que cada serviço evolua e seja escalado de maneira independente, mantendo os dados relacionados ao seu próprio domínio.

### **Escalabilidade**
A divisão em microsserviços permite a escalabilidade horizontal, possibilitando a execução de múltiplas instâncias de um determinado serviço conforme a necessidade, sem exigir a replicação de toda a aplicação. Esse modelo é especialmente relevante em cenários de alta demanda, como a abertura de vendas de um evento.

---

# 3. Especificação Avançada de Endpoints

*(Esta seção atende diretamente à rubrica **H36b**)*

Abaixo devem estar listados os contratos reais que foram ou serão implementados no diretório [src/backend/](src/backend/). Cada endpoint deve ser detalhado descrevendo métodos HTTP, URLs, payloads aceitos e possíveis status codes.

### 3.1. Relação Geral de Endpoints

| Método / Verbo | Caminho da Rota (URI) | Descrição do Recurso / Ação | Reclama Autenticação? | Responsável Técnico |
| :---: | :--- | :--- | :---: | :---: |
| `POST` | `/api/v1/auth/register` | Cadastro de cliente ou organizador (RF-101) | Não | @arthurgchagaspuc2 |
| `POST` | `/api/v1/auth/login` | Login por e-mail e senha, devolve o JWT (RF-102) | Não | @arthurgchagaspuc2 |
| `POST` | `/api/v1/auth/logout` | Apaga o cookie de sessão do navegador (RF-102) | Não | @arthurgchagaspuc2 |
| `POST` | `/api/v1/auth/forgot-password` | Solicita o link de redefinição de senha por e-mail (RF-102) | Não | @arthurgchagaspuc2 |
| `POST` | `/api/v1/auth/reset-password` | Grava a nova senha usando o token do link (RF-102) | Não | @arthurgchagaspuc2 |
| `GET` | `/api/v1/users/me` | Perfil do usuário logado — tela Minha Conta (RF-101) | Sim | @arthurgchagaspuc2 |
| `GET` | `/api/v1/users/me/session` | Confere se o token ainda vale (usada pelo API Gateway) (RF-102, RF-103) | Sim | @arthurgchagaspuc2 |
| `PATCH` | `/api/v1/users/me` | Atualiza nome, senha e/ou CPF (definido uma vez) do usuário logado (RF-101) | Sim | @arthurgchagaspuc2 |
| `DELETE` | `/api/v1/users/me` | Exclui a conta e anonimiza os dados pessoais — LGPD (RF-103) | Sim | @arthurgchagaspuc2 |
| `POST` | `/api/v1/users` | Admin cria conta de equipe: portaria ou bilheteria (RF-101) | Sim (`admin`) | @arthurgchagaspuc2 |
| `PATCH` | `/api/v1/users/me/organization` | Atualiza o Perfil da Empresa do organizador — Configurações da Conta (RF-101) | Sim (`organizer`) | @arthurgchagaspuc2 |
| `GET` | `/api/v1/users/me/team` | Lista os membros da equipe da organização (RF-101) | Sim (`organizer`/`org_admin`) | @arthurgchagaspuc2 |
| `POST` | `/api/v1/users/me/team` | Adiciona um membro à equipe: Administrador da Organização, portaria ou bilheteria (RF-101) | Sim (`organizer`/`org_admin`) | @arthurgchagaspuc2 |
| `DELETE` | `/api/v1/users/me/team/{id}` | Remove um membro da própria organização (RF-101) | Sim (`organizer`/`org_admin`) | @arthurgchagaspuc2 |
| `POST` | `/api/v1/users/me/email-change` | Pede a troca do e-mail de login; envia link ao novo e-mail (RF-101) | Sim | @arthurgchagaspuc2 |
| `POST` | `/api/v1/users/email-change/confirm` | Confirma a troca do e-mail pelo token do link (RF-101) | Não | @arthurgchagaspuc2 |
| `GET` | `/api/v1/events` | Listagem e Busca de Eventos (RF-107) | Não | @lhrg13 |
| `GET` | `/api/v1/events/{id}` | Detalhes do Evento (RF-108) | Não | @lhrg13 |
| `POST` | `/api/v1/events` | Cadastro de evento em rascunho, com setores e mapa de assentos (RF-104, RF-105, RF-106) | Sim (`organizer`) | Gustavo Herreira |
| `PATCH` | `/api/v1/events/{id}` | Edição dos dados básicos do evento (RF-104) | Sim (`organizer`) | Gustavo Herreira |
| `PUT` | `/api/v1/events/{id}/image` | Upload ou substituição da imagem JPEG, PNG ou WebP (máximo 2 MB) | Sim (`organizer`) | Gustavo Herreira |
| `GET` | `/api/v1/events/{id}/image` | Leitura pública da imagem do evento | Não | Gustavo Herreira |
| `PUT` | `/api/v1/events/{id}/sectors` | Substituição da capacidade por setor e do mapa de assentos (RF-105, RF-106) | Sim (`organizer`) | Gustavo Herreira |
| `GET` | `/api/v1/tickets/{id}` | Leitura de Ingresso com QR Code (RF-114) | Sim | @SymonSL7 |
| `POST` | `/api/v1/tickets/{id}/transfer` | Transferência de Titularidade (RF-115) | Sim | @SymonSL7 |
| `POST` | `/api/v1/orders/{id}/refund` | Solicitação de Cancelamento e Reembolso (RF-116) | Sim | @SymonSL7 |
| `GET` | `/api/v1/orders/reports/events/{eventId}` | Relatório de Vendas do Dashboard (RF-119) | Sim | @SymonSL7 |
| `GET` | `/api/v1/tickets/reports/events/{eventId}` | Relatório de Ocupação do Dashboard (RF-119) | Sim | @SymonSL7 |
| `PATCH` | `/api/v1/users/{id}/push-token` | Registro de Token para Notificações Automáticas (RF-120) | Sim | @SymonSL7 |
| `GET` | `/api/v1/tickets/{id}` | Leitura de Ingresso com QR Code (RF-114) | Sim | SymonSL7 |
| `POST` | `/api/v1/tickets/{id}/transfer` | Transferência de Titularidade (RF-115) | Sim | SymonSL7 |
| `POST` | `/api/v1/orders/{id}/refund` | Solicitação de Cancelamento e Reembolso (RF-116) | Sim | SymonSL7 |
| `GET` | `/api/v1/orders/reports/events/{eventId}` | Relatório de Vendas do Dashboard (RF-119) | Sim | SymonSL7 |
| `GET` | `/api/v1/tickets/reports/events/{eventId}` | Relatório de Ocupação do Dashboard (RF-119) | Sim | SymonSL7 |
| `PATCH` | `/api/v1/users/{id}/push-token` | Registro de Token para Notificações Automáticas (RF-120) | Sim | SymonSL7 |

---

### 3.2. Detalhamento dos Payloads de Requisição e Resposta (Exemplos)

Todos os erros seguem o formato padrão `{ statusCode, error, message, path, timestamp }`. Em erros de validação, `message` é uma lista com um texto por campo inválido.

As rotas `/api/v1/auth/*` têm **limite de tentativas** e respondem `429 Too Many Requests` quando ele é ultrapassado, com os cabeçalhos `Retry-After-*` indicando em quantos segundos tentar de novo:

| Rota | Por IP | Por e-mail |
| :--- | :---: | :---: |
| `register`, `reset-password` | 20 por minuto | — |
| `login` | 20 por minuto | 10 a cada 15 minutos |
| `forgot-password` | 20 por minuto | 3 a cada 15 minutos |

```json
{ "statusCode": 429, "error": "TOO_MANY_REQUESTS", "message": "Muitas tentativas. Aguarde alguns minutos e tente novamente" }
```

#### Endpoint: `/api/v1/auth/register` (Cadastro de Usuário - RF-101)
- **Verbo**: `POST`
- **Headers Requeridos**: nenhum (rota pública)
- **Payload de Entrada (JSON)**:
  ```json
  {
    "name": "Mariana Lopes",
    "email": "mariana@email.com",
    "password": "senhaForte123",
    "role": "organizer",
    "document": "11144477735"
  }
  ```
  `name`: 2 a 120 caracteres (espaços nas pontas são removidos) · `email`: e-mail válido, salvo em minúsculas · `password`: 8 a 72 caracteres · `role` (opcional): `customer` (padrão) ou `organizer`. Perfis de equipe e `admin` não podem se autocadastrar.

  `document`: CPF ou CNPJ. Aceita com ou sem máscara (`111.444.777-35`) e é gravado só com dígitos; os dígitos verificadores são conferidos com a biblioteca `cpf-cnpj-validator`, a mesma usada no cliente web. **Obrigatório para `role: "organizer"`** — é quem recebe o repasse das vendas e precisa ser identificado. Opcional para o cliente, que informa o documento na compra.
- **Payload de Resposta de Sucesso (`201 Created`)**:
  ```json
  {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "user": {
      "id": "6650f0c2a1b2c3d4e5f60718",
      "name": "Mariana Lopes",
      "email": "mariana@email.com",
      "role": "customer"
    }
  }
  ```
- **Comportamento em caso de Erro**:
  - `400 Bad Request`: campo inválido (ex.: `["password must be longer than or equal to 8 characters"]`), `role` não permitido ou `document` ausente/inválido no cadastro de organizador (`["document deve ser um CPF ou CNPJ válido"]`).
  - `409 Conflict`:
    ```json
    { "statusCode": 409, "error": "CONFLICT", "message": "E-mail já cadastrado" }
    ```
  - `429 Too Many Requests`: limite de tentativas por IP.

#### Endpoint: `/api/v1/auth/login` (Login - RF-102)
- **Verbo**: `POST`
- **Headers Requeridos**: nenhum (rota pública)
- **Payload de Entrada (JSON)**:
  ```json
  { "email": "mariana@email.com", "password": "senhaForte123" }
  ```
- **Payload de Resposta de Sucesso (`200 OK`)**: mesmo formato do cadastro (`accessToken`, `tokenType`, `expiresIn`, `user`), acompanhado de `Set-Cookie: passflow_session=<jwt>; HttpOnly; SameSite=Lax; Path=/`.

  O mesmo token vai por dois caminhos, de propósito: o **aplicativo móvel** lê o `accessToken` do corpo e o guarda em armazenamento seguro do aparelho (`expo-secure-store`), enviando-o depois em `Authorization`; o **cliente web** ignora o corpo e deixa o cookie com o navegador, porque no navegador não existe armazenamento seguro equivalente e um token legível por JavaScript seria roubado por qualquer XSS. Os atributos do cookie são configuráveis por ambiente — veja a seção 3.3.
- **Comportamento em caso de Erro (`401 Unauthorized`)**: a mesma mensagem para e-mail inexistente e senha errada, e com o mesmo tempo de resposta, para não revelar quais e-mails estão cadastrados.
  ```json
  { "statusCode": 401, "error": "UNAUTHORIZED", "message": "E-mail ou senha inválidos" }
  ```
- **`429 Too Many Requests`**: mais de 10 tentativas contra o mesmo e-mail em 15 minutos (mesmo vindo de IPs diferentes) ou mais de 20 requisições por minuto do mesmo IP. Freia a descoberta de senha por tentativa e erro.

#### Endpoint: `/api/v1/auth/logout` (Encerrar Sessão do Navegador - RF-102)
- **Verbo**: `POST`
- **Headers Requeridos**: nenhum (rota pública)
- **Payload de Entrada**: *(vazio)*
- **Resposta de Sucesso (`204 No Content`)**: responde com `Set-Cookie: passflow_session=; Expires=<data no passado>`, que apaga o cookie no navegador. O cliente web não consegue apagá-lo sozinho, já que o cookie é `HttpOnly`.
- **Observações**: não entra no limite de tentativas — sair nunca deve ser bloqueado. O JWT é sem estado e continua válido até expirar; quem guarda o token (aplicativo móvel) encerra a sessão simplesmente descartando-o. Para invalidar tokens já emitidos, use a troca de senha ou a exclusão da conta, que movem o `sessionsValidFrom` (seção 3.3).

#### Endpoint: `/api/v1/auth/forgot-password` (Recuperação de Senha - RF-102)
- **Verbo**: `POST`
- **Headers Requeridos**: nenhum (rota pública)
- **Payload de Entrada (JSON)**:
  ```json
  { "email": "mariana@email.com" }
  ```
- **Resposta de Sucesso (`204 No Content`)**: sempre `204`, exista ou não o e-mail. Se a conta existir, é enviado por e-mail (EmailJS) um link `PASSWORD_RESET_URL?token=<token>` válido por 30 minutos. O banco guarda apenas o SHA-256 do token.
- **Comportamento em caso de Erro**: `400` e-mail em formato inválido · `429` mais de 3 pedidos para o mesmo e-mail em 15 minutos (protege a caixa do usuário e a cota do EmailJS).

#### Endpoint: `/api/v1/auth/reset-password` (Redefinição de Senha - RF-102)
- **Verbo**: `POST`
- **Headers Requeridos**: nenhum (rota pública)
- **Payload de Entrada (JSON)**:
  ```json
  {
    "token": "<64 caracteres hexadecimais recebidos no link>",
    "newPassword": "novaSenha123"
  }
  ```
- **Resposta de Sucesso (`204 No Content`)**: senha trocada; o token é apagado na mesma operação (uso único) e as sessões abertas são encerradas.
- **Comportamento em caso de Erro (`400 Bad Request`)**: token inválido, vencido ou já usado.
  ```json
  { "statusCode": 400, "error": "BAD_REQUEST", "message": "Link de redefinição inválido ou expirado" }
  ```

#### Endpoint: `/api/v1/users/me` (Perfil / Minha Conta - RF-101)
- **Verbo**: `GET`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Resposta de Sucesso (`200 OK`)**:
  ```json
  {
    "id": "6650f0c2a1b2c3d4e5f60718",
    "name": "Mariana Lopes",
    "email": "mariana@email.com",
    "role": "customer",
    "document": null,
    "contactEmail": null,
    "phone": null,
    "deletedAt": null,
    "createdAt": "2026-10-06T14:32:00.000Z",
    "updatedAt": "2026-10-06T14:32:00.000Z"
  }
  ```
  Para o organizador, `contactEmail` e `phone` carregam o Perfil da Empresa editado em `PATCH /users/me/organization` (Configurações da Conta).
  `document` vem só com dígitos (ou `null` quando não foi informado); a máscara é aplicada na tela. O hash da senha e os dados de redefinição nunca saem nas respostas.
- **Comportamento em caso de Erro**: `401` sem token, token expirado ou sessão encerrada · `404` se a conta foi excluída.

#### Endpoint: `/api/v1/users/me/session` (Conferência de Sessão - RF-102, RF-103)
- **Verbo**: `GET`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Uso**: chamada pelo API Gateway, não pelo front. Diz se o token ainda vale mesmo tendo assinatura válida (veja a seção 3.3).
- **Resposta de Sucesso (`204 No Content`)**: conta ativa e token emitido depois da última troca ou redefinição de senha.
- **Comportamento em caso de Erro (`401 Unauthorized`)**:
  ```json
  { "statusCode": 401, "error": "UNAUTHORIZED", "message": "Sessão encerrada. Faça login novamente" }
  ```

#### Endpoint: `/api/v1/users/me` (Atualizar Perfil - RF-101)
- **Verbo**: `PATCH`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**: ao menos um dos campos. Para trocar a senha, `currentPassword` é obrigatória. O `document` (CPF, só dígitos — aceito com ou sem máscara) só pode ser **definido uma vez**: o cliente informa o CPF que faltou no cadastro e, depois de salvo, não pode mais alterá-lo.
  ```json
  {
    "name": "Mariana Lopes Silva",
    "document": "11144477735",
    "currentPassword": "senhaForte123",
    "newPassword": "outraSenha123"
  }
  ```
- **Payload de Resposta de Sucesso (`200 OK`)**: o perfil atualizado (mesmo formato do `GET`). Trocar a senha invalida qualquer link de redefinição pendente e **encerra todas as sessões abertas, inclusive a atual**: o front deve fazer login de novo com a senha nova (que ele já tem) logo após o `200`.
- **Comportamento em caso de Erro**:
  - `400 Bad Request`: nenhum campo informado, campo fora do contrato (ex.: `role`), CPF inválido, **tentativa de alterar um CPF já definido** (`"O CPF já foi definido e não pode ser alterado"`), nova senha sem a atual ou `"Senha atual incorreta"`. É `400`, e não `401`, porque o front trata `401` como sessão expirada.
  - `404 Not Found`: conta excluída.
  - `409 Conflict`: a senha foi trocada em outra sessão entre a conferência e a gravação.

#### Endpoint: `/api/v1/users/me` (Excluir Conta - RF-103)
- **Verbo**: `DELETE`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Resposta de Sucesso (`204 No Content`)**: os dados pessoais são anonimizados (nome `Usuário removido`, e-mail `removido+<id>@passflow.invalid`, senha substituída por hash aleatório, CPF/CNPJ, token de push e de redefinição apagados) e `deletedAt` é preenchido. O documento é mantido para que pedidos e ingressos de outros serviços continuem apontando para o `userId`. O e-mail original fica livre para um novo cadastro.
- **Comportamento em caso de Erro (`404 Not Found`)**: conta já excluída.

#### Endpoint: `/api/v1/users` (Criar Conta de Equipe - RF-101)
- **Verbo**: `POST`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>` (apenas `admin`)
- **Payload de Entrada (JSON)**:
  ```json
  { "name": "Diego Martins", "email": "diego@passflow.com", "password": "senhaForte123", "role": "gate_operator" }
  ```
  `role`: `gate_operator` (portaria) ou `box_office` (bilheteria).
- **Payload de Resposta de Sucesso (`201 Created`)**: o usuário criado, sem a senha.
- **Comportamento em caso de Erro**: `403` se quem chama não é `admin` · `409` e-mail já cadastrado.

#### Endpoint: `/api/v1/users/me/organization` (Perfil da Empresa — Configurações da Conta - RF-101)
- **Verbo**: `PATCH`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>` (apenas `organizer`)
- **Payload de Entrada (JSON)**: ao menos um campo; só os informados são gravados.
  ```json
  { "name": "Eventos Extraordinários", "contactEmail": "contato@eventosextra.com", "phone": "(31) 99999-9999" }
  ```
  O CPF/CNPJ e o e-mail de login **não** são editáveis por aqui (definidos no cadastro). O financeiro fica a cargo do Stripe e não é tratado neste endpoint.
- **Payload de Resposta de Sucesso (`200 OK`)**: o perfil atualizado (mesmo formato do `GET /users/me`).
- **Comportamento em caso de Erro**: `400` nenhum campo informado ou `contactEmail` inválido · `403` se quem chama não é `organizer` · `404` conta excluída.

#### Endpoint: `/api/v1/users/me/team` (Gestão de Equipe - RF-101)
- **Verbos**: `GET` (listar) e `POST` (adicionar) — `organizer` e `org_admin`. O **Administrador da Organização** (`org_admin`) é um perfil que o organizador cria para ajudar a gerenciar a própria organização; ele enxerga e gerencia a mesma equipe. O "dono" da equipe é resolvido no backend: para o `organizer` é o próprio id; para o `org_admin`, o `organizerId` gravado na conta.
- **`GET` — Resposta de Sucesso (`200 OK`)**: os membros cujo `organizerId` é o organizador dono, do mais antigo ao mais novo.
  ```json
  [{ "id": "6650...", "name": "Ana Souza", "email": "ana.souza@email.com", "role": "gate_operator", "createdAt": "2026-11-05T10:00:00.000Z" }]
  ```
- **`POST` — Payload de Entrada (JSON)**:
  ```json
  { "name": "Ana Souza", "email": "ana.souza@email.com", "role": "gate_operator" }
  ```
  `role` é restrito a `org_admin` (Administrador da Organização), `gate_operator` (portaria) ou `box_office` (bilheteria): nunca `admin`/`organizer`, para a Gestão de Equipe não virar um caminho de escalonamento de privilégio. Além disso, **só o `organizer` dono cria um `org_admin`** — um `org_admin` só pode criar operadores, evitando que um administrador delegado multiplique administradores.
- **`POST` — Resposta de Sucesso (`201 Created`)**: o membro criado **mais `temporaryPassword`**, exibida uma única vez para repassar ao colaborador (no banco fica só o hash). O membro recebe `organizerId` = organizador dono.
- **Comportamento em caso de Erro**: `400` campo fora do contrato (ex.: `role` não permitido) · `403` se quem chama não é `organizer`/`org_admin`, ou se um `org_admin` tenta criar outro `org_admin` · `409` e-mail já cadastrado.

#### Endpoint: `/api/v1/users/me/team/{id}` (Remover Membro da Equipe - RF-101)
- **Verbo**: `DELETE` (apenas `organizer`)
- **Resposta de Sucesso (`204 No Content`)**: o membro é anonimizado e desativado (mesma estratégia do RF-103, porque o id do operador fica registrado nos ingressos que ele validou) e as sessões dele são encerradas. O filtro por `organizerId` garante que um organizador só remove membros da **própria** equipe.
- **Comportamento em caso de Erro**: `403` se quem chama não é `organizer` · `404` membro inexistente ou de outro organizador.

#### Endpoint: `/api/v1/users/me/email-change` (Troca de E-mail de Login - RF-101)
- **Verbo**: `POST`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**:
  ```json
  { "newEmail": "novo@email.com", "currentPassword": "senhaForte123" }
  ```
- **Resposta de Sucesso (`204 No Content`)**: a senha atual é conferida, o novo e-mail fica **pendente** (não substitui o atual ainda) com um token de uso único, e um **link de confirmação é enviado ao novo e-mail** (prova de posse). O e-mail de acesso **só muda ao confirmar**, espelhando a redefinição de senha (no banco guarda-se só o SHA-256 do token).
- **Comportamento em caso de Erro**: `400` senha atual incorreta ou novo e-mail igual ao atual · `409` novo e-mail já cadastrado.

#### Endpoint: `/api/v1/users/email-change/confirm` (Confirmação da Troca - RF-101)
- **Verbo**: `POST` (**público** — aberto a partir do e-mail, com ou sem sessão)
- **Payload de Entrada (JSON)**:
  ```json
  { "token": "<64 hex do link>" }
  ```
- **Resposta de Sucesso (`204 No Content`)**: o e-mail pendente passa a ser o e-mail de login e o token é apagado (uso único). O índice único de e-mail garante que ninguém tomou o endereço nesse meio-tempo.
- **Comportamento em caso de Erro**: `400` token inválido ou vencido (30 min) · `409` e-mail tomado entre o pedido e a confirmação.

#### Endpoint: `/api/v1/orders` (Criação de Pedidos)
- **Verbo**: `POST`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**:
  ```json
  {
    "userId": 45,
    "itens": [
      { "produtoId": 302, "quantidade": 2 }
    ],
    "enderecoEntrega": {
      "rua": "Av. Dom José Gaspar",
      "numero": "500",
      "cidade": "Belo Horizonte"
    }
  }
  ```
- **Payload de Resposta de Sucesso (`201 Created`)**:
  ```json
  {
    "orderId": 8092,
    "status": "pending",
    "createdAt": "2026-07-28T14:32:00Z",
    "previsaoEntrega": "2026-07-28T16:00:00Z"
  }
  ```
- **Comportamento em caso de Erro (`400 Bad Request` - Parâmetro Ausente)**:
  ```json
  {
    "errorCode": "INVALID_PARAMETERS",
    "message": "O campo 'enderecoEntrega.cidade' é obrigatório."
  }
  ```

#### Endpoint: `/api/v1/events` (Cadastro de Evento - RF-104, RF-105 e RF-106)
- **Verbo**: `POST`
- **Autenticação**: `Authorization: ******` (apenas `organizer`)
- **Comportamento**: cria o evento com status `draft`, associando-o ao organizador autenticado. O campo `kind` define o modelo de disponibilidade: `sectored` usa a capacidade independente de cada setor; `seated` exige um mapa de assentos.
- **Imagem (contribuição de Gustavo Herreira)**: a tela cria o rascunho e, quando há arquivo selecionado, envia-o em seguida para `PUT /api/v1/events/{id}/image` como `multipart/form-data`. Os bytes e o tipo MIME são armazenados nos campos `imageData` e `imageContentType` do documento MongoDB; `imageUrl` referencia a rota pública de leitura. O limite é 2 MB e os formatos aceitos são JPEG, PNG e WebP.
- **Payload de Entrada (JSON)**:
  ```json
  {
    "title": "Show de Teste",
    "description": "Evento criado pelo organizador",
    "category": "show",
    "kind": "seated",
    "venue": {
      "name": "Arena Teste",
      "city": "Belo Horizonte"
    },
    "startsAt": "2026-12-10T20:00:00-03:00",
    "imageUrl": "https://example.com/show.jpg",
    "sectors": [
      {
        "name": "Pista",
        "capacity": 2,
        "priceCents": 5000,
        "seats": [
          { "code": "A1", "row": "A", "number": 1 },
          { "code": "A2", "row": "A", "number": 2 }
        ]
      }
    ]
  }
  ```
- **Payload de Resposta de Sucesso (`201 Created`)**: retorna o documento do evento criado, incluindo `id`, `organizerId`, `status: "draft"`, setores e assentos.
- **Comportamento em caso de Erro**:
  - `400 Bad Request`: payload inválido ou, em evento `seated`, quantidade de assentos diferente da capacidade do setor.
  - `401 Unauthorized`: token ausente ou inválido.
  - `403 Forbidden`: usuário autenticado sem o perfil `organizer`.

#### Endpoint: `/api/v1/events/{id}` (Edição de Dados Básicos - RF-104)
- **Verbo**: `PATCH`
- **Autenticação**: `Authorization: ******` (organizador proprietário do evento)
- **Payload de Entrada (JSON)**: aceita parcialmente `title`, `description`, `category`, `venue`, `startsAt`, `endsAt` e `imageUrl`. Setores e assentos são alterados pela rota específica abaixo.
  ```json
  {
    "title": "Show de Teste Atualizado",
    "description": "Descrição atualizada",
    "venue": {
      "name": "Arena Nova",
      "city": "Belo Horizonte"
    },
    "imageUrl": "https://example.com/show-atualizado.jpg"
  }
  ```
- **Payload de Resposta de Sucesso (`200 OK`)**: retorna o evento atualizado. Quando `venue` é enviado parcialmente, os campos existentes do local são preservados.
- **Comportamento em caso de Erro**:
  - `400 Bad Request`: campos fora do contrato ou com formato inválido.
  - `401 Unauthorized`: token ausente ou inválido.
  - `403 Forbidden`: o evento pertence a outro organizador e o usuário não é `admin`.
  - `404 Not Found`: evento inexistente.
  - `409 Conflict`: tentativa de editar evento cancelado.

**Complemento do contrato implementado por Gustavo Herreira:** o `PATCH` também aceita `kind` e `sectors` para atualizar conjuntamente a estrutura e a bilheteria de um rascunho. A alteração de tipo e setores é recusada quando o evento já foi publicado ou encerrado. A imagem enviada pelo wizard é tratada separadamente pela rota `PUT /api/v1/events/{id}/image` descrita a seguir.

#### Endpoint: `/api/v1/events/{id}/image` (Upload e Leitura da Imagem)
- **Verbos**: `PUT` para upload/substituição; `GET` para leitura.
- **Autenticação**: `PUT` exige sessão de `organizer` dono do evento e aceita somente rascunhos. `GET` é público para permitir exibição no catálogo e no painel.
- **Payload do `PUT`**: `multipart/form-data` com o campo `image` contendo arquivo JPEG, PNG ou WebP de até 2 MB.
- **Resposta do `PUT` (`200 OK`)**: `{ "imageUrl": "/events/{id}/image" }`.
- **Resposta do `GET` (`200 OK`)**: bytes do arquivo com o `Content-Type` original. Os dados binários não são incluídos nas listagens de eventos.
- **Comportamento em caso de Erro**: `400 Bad Request` para tipo ou tamanho inválido; `403 Forbidden` para evento de outro organizador; `404 Not Found` se o evento ou a imagem não existir; `409 Conflict` para tentativa de alteração após sair do estado de rascunho.

#### Endpoint: `/api/v1/events/{id}/sectors` (Capacidade e Mapa de Assentos - RF-105 e RF-106)
- **Verbo**: `PUT`
- **Autenticação**: `Authorization: ******` (organizador proprietário do evento)
- **Comportamento**: substitui integralmente a lista de setores do evento. Para `sectored`, cada setor informa sua capacidade máxima; para `seated`, cada setor também informa os assentos marcados e a quantidade de assentos deve ser exatamente igual à capacidade.
- **Payload de Entrada (JSON)**:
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
- **Payload de Resposta de Sucesso (`200 OK`)**: retorna o evento com a nova configuração de setores e assentos.
- **Comportamento em caso de Erro**:
  - `400 Bad Request`: lista vazia, setor inválido ou mapa `seated` cuja quantidade de assentos não corresponde à capacidade.
  - `401 Unauthorized`: token ausente ou inválido.
  - `403 Forbidden`: o evento pertence a outro organizador e o usuário não é `admin`.
  - `404 Not Found`: evento inexistente.
  - `409 Conflict`: evento já publicado ou cancelado; após a publicação o estoque do `inventory-service` já foi criado e a configuração não pode ser substituída.

#### Endpoint: `/api/v1/events` (Catálogo e Busca de Eventos - RF-107)
- **Verbo**: `GET`
- **Autenticação**: Pública (@Public())
- **Parâmetros de Consulta (Query Params)**:
    - q: Termo de busca textual livre.
    - category: Categoria do evento.
    - city: Cidade de realização.
    - from / to: Intervalo de datas.
- **Payload de Resposta de Sucesso (`200 OK`)**:
  ```json
  {
    "id": "67a1b2c3d4e5f67890123456",
    "title": "Festival de Inverno 2026",
    "description": "O maior festival de música da estação.",
    "category": "Shows",
    "kind": "POR_SETOR",
    "startsAt": "2026-07-15T20:00:00.000Z",
    "status": "PUBLICADO",
    "venue": {
      "name": "Arena BH",
      "city": "Belo Horizonte
  }
  ```

#### Endpoint: `/api/v1/events/{id}` (Detalhes do Evento - RF-108)
- **Verbo**: `GET`
- **Autenticação**: Pública (@Public())
- **Payload de Resposta de Sucesso (`200 OK`)**: Retorna o documento completo do evento armazenado na coleção events do MongoDB, contendo a estrutura detalhada de setores, assentos e metadados de disponibilidade.
  

#### Endpoint: `/api/v1/tickets/{id}` (QR Code Dinâmico - RF-114)
- **Verbo**: `GET`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**: *(vazio)*
- **Payload de Resposta de Sucesso (`200 OK`)**:
  ```json
  {
    "id": "60d5ecb74d6bb8928734f66a",
    "code": "a1b2c3d4e5f6g7h8",
    "eventId": "60d5eca04d6bb8928734f669",
    "status": "VALID",
    "userId": "123"
  }
  ```
- **Comportamento em caso de Erro (`404 Not Found`)**:
  ```json
  {
    "statusCode": 404,
    "message": "Ingresso não encontrado ou não pertence ao usuário."
  }
  ```

#### Endpoint: `/api/v1/tickets/{id}/transfer` (Transferência de Titularidade - RF-115)
- **Verbo**: `POST`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**:
  ```json
  {
    "recipientEmail": "amigo@email.com"
  }
  ```
- **Payload de Resposta de Sucesso (`201 Created` / `200 OK`)**:
  *(Objeto do ingresso atualizado com o ID do novo dono e um novo código gerado)*
- **Comportamento em caso de Erro (`400 Bad Request`)**:
  ```json
  {
    "statusCode": 400,
    "message": "Ingresso não está em estado válido para transferência."
  }
  ```

#### Endpoint: `/api/v1/orders/{id}/refund` (Cancelamento e Reembolso - RF-116)
- **Verbo**: `POST`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**: *(vazio)*
- **Payload de Resposta de Sucesso (`201 Created` / `200 OK`)**:
  *(Confirmação do estorno do pedido e alteração do status)*
- **Comportamento em caso de Erro (`400 Bad Request`)**:
  ```json
  {
    "statusCode": 400,
    "message": "O prazo de 7 dias para cancelamento expirou."
  }
  ```

#### Endpoint: `/api/v1/orders/reports/events/{eventId}` (Relatório de Vendas - RF-119)
- **Verbo**: `GET`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>` (apenas Organizador)
- **Payload de Entrada (JSON)**: *(vazio)*
- **Payload de Resposta de Sucesso (`200 OK`)**:
  *(Lista de agrupamentos de vendas e receita por setor para o evento)*

#### Endpoint: `/api/v1/tickets/reports/events/{eventId}` (Relatório de Ocupação - RF-119)
- **Verbo**: `GET`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>` (apenas Organizador)
- **Payload de Entrada (JSON)**: *(vazio)*
- **Payload de Resposta de Sucesso (`200 OK`)**:
  *(Objeto contendo totalTickets, usedTickets, occupancyRate e timeseries)*

#### Endpoint: `/api/v1/users/{id}/push-token` (Notificações Automáticas - RF-120)
- **Verbo**: `PATCH`
- **Headers Requeridos**: `Authorization: Bearer <token_jwt>`
- **Payload de Entrada (JSON)**:
  ```json
  {
    "token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
  }
  ```
- **Payload de Resposta de Sucesso (`200 OK`)**:
  *(O objeto do usuário é atualizado com o token para recebimento de push notifications e retornado)*

---

### Controles operacionais de eventos — RF-122

**Responsável por esta implementação:** Gustavo Gomes Pereira Herreira (`GustavoHerreira`). Os serviços e fluxos preexistentes permanecem atribuídos aos respectivos integrantes.

O organizador proprietário pode encerrar um evento publicado que já iniciou por `POST /api/v1/events/{id}/finish`. A operação marca o evento como `finished` e desativa vendas e check-in; eventos que ainda não iniciaram, rascunhos, eventos cancelados ou já encerrados são recusados. O catálogo deixa de listar o evento, novas reservas e novos pedidos são bloqueados e a portaria não valida ingressos. Encerramento não é cancelamento e não realiza reembolsos. Sessões de pagamento já emitidas pelo provedor podem continuar válidas: seu encerramento e tratamento de pagamentos concorrentes ainda precisam de integração com o serviço de pedidos e o provedor.

`PATCH /api/v1/events/{id}/operations` recebe `salesEnabled` e/ou `checkinEnabled` como booleanos. Apenas o organizador dono ou o administrador da sua organização pode alterar os controles. Campos ausentes em eventos antigos equivalem a `true`, sem migração. `GET /events/mine` também aceita operadores com `organizerId` no token e retorna eventos da organização.

Com vendas desativadas, novas reservas são recusadas, mas reservas já criadas continuam elegíveis ao checkout até expirarem. Com check-in desativado, novas validações de entrada são recusadas. Os serviços de reserva e portaria consultam o catálogo antes de processar a operação e recusam a requisição se ele estiver indisponível. Os controles são verificados no início da operação; uma alteração concorrente não cancela automaticamente operações já iniciadas.

### Validação de entrada na portaria — RF-117 e RF-118

**Responsável pela entrega mobile:** Érico Augusto Silva e Souza (`Erico-AS`). Referência: [branch da entrega](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/tree/feat/rf-117-118-validacao-entrada) e [commit do aplicativo](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/commit/97c8251cf238d216db5565ac8bb50bbb5e3a73f4).

O operador escolhe o evento, lê o QR Code pela câmera ou digita o código e consulta o API Gateway.

- **Método e rota:** `POST /api/v1/tickets/validate`.
- **Autenticação:** `Authorization: Bearer <accessToken>`; rota restrita pelo perfil de portaria, com tratamento de administrador conforme as regras de autorização do backend.
- **Entrada:** `code` é uma string de 16 a 64 caracteres; `eventId` é opcional no contrato da API e deve ser um ObjectId válido. O aplicativo envia o evento selecionado.

```json
{
  "code": "a1b2c3d4e5f60718293a4b5c6d7e8f90",
  "eventId": "60d5eca04d6bb8928734f669"
}
```

**Respostas de negócio:** HTTP `200 OK`, tanto para liberação quanto para recusa. Na liberação, retorna `{ "allowed": true, "ticket": ... }` com o ingresso atualizado. Na recusa:

```json
{
  "allowed": false,
  "reason": "already_used",
  "usedAt": "2026-10-03T23:10:00.000Z"
}
```

| Motivo | Significado | Apresentação no aplicativo |
| :--- | :--- | :--- |
| `not_found` | Código inexistente | Vermelho: ingresso inválido |
| `already_used` | Entrada já registrada; pode retornar `usedAt` | Vermelho: ingresso já utilizado e horário |
| `cancelled` | Ingresso cancelado | Vermelho: ingresso cancelado |
| `wrong_event` | Ingresso pertence a outro evento | Vermelho: ingresso de outro evento |

Entrada liberada aparece em verde com setor/assento, quando disponíveis. Falha de rede ou de servidor aparece em amarelo e não autoriza a entrada. Payload inválido retorna `400`; autenticação ausente ou inválida retorna `401`; perfil sem permissão retorna `403`.

A validação usa `findOneAndUpdate` filtrando código, status válido e, quando informado, evento. A operação registra status usado, horário e operador atomicamente. O aplicativo bloqueia chamadas simultâneas e repetições da câmera, mas a proteção contra uso duplicado entre aparelhos depende do servidor. Não há liberação offline.

**Código de referência:** [controller](../src/backend/apps/tickets-service/src/checkin/checkin.controller.ts), [serviço](../src/backend/apps/tickets-service/src/checkin/checkin.service.ts), [DTO](../src/backend/apps/tickets-service/src/checkin/dto/validate-ticket.dto.ts) e [funcionalidade mobile](../src/mobile/src/features/checkin/).


---

### 3.3. Segurança e Autorização

A autenticação é feita pelo `identity-service` e validada de forma independente em cada serviço:

- **Geração do token:** serviço identity assina tokens **JWT (HS256)**  contendo as claims `sub` (ID do usuário), `email` e `role`. A chave secreta (`JWT_SECRET`) vem do `.env` e é compartilhada entre todos os microsserviços.
- **Expiração:** Configurada via `JWT_EXPIRES_IN_SECONDS` (padrão de 3.600 s / 1 hora). Tokens expirados retornam `401 Unauthorized`, exigindo reautenticação do cliente.
- **Transporte do token — dois clientes, dois caminhos:**
    - **Aplicativo móvel:** lê o `accessToken` do corpo da resposta, guarda no armazenamento seguro do aparelho (`expo-secure-store`, que usa Keychain no iOS e Keystore no Android) e o envia em `Authorization: Bearer`.
    - **Cliente web:** recebe o mesmo token num cookie `HttpOnly` (`Set-Cookie` no login e no cadastro) e **nunca o enxerga em JavaScript**. Guardar o JWT em `localStorage` foi descartado: qualquer script que rode na página — um XSS, uma dependência npm comprometida — leria o conteúdo e roubaria a sessão. O navegador não tem armazenamento protegido equivalente ao do celular, então a proteção vem do `HttpOnly`.
    - **Conversão no Gateway:** quando o token chega pelo cookie, o `edge-auth` o reescreve em `Authorization: Bearer` antes de repassar. Os microsserviços continuam lendo apenas o header e não sabem que existe um cookie — foi o que permitiu adotar o cookie sem alterar nenhum serviço nem o aplicativo móvel. O header tem precedência sobre o cookie.
    - **CSRF:** o cookie usa `SameSite=Lax`, que impede o navegador de anexá-lo a `POST`, `PATCH` e `DELETE` disparados por outro site — o risco que um cookie enviado automaticamente introduziria.
    - **Configuração por ambiente:** `SESSION_COOKIE_NAME`, `SESSION_COOKIE_SAMESITE`, `SESSION_COOKIE_SECURE` e `SESSION_COOKIE_DOMAIN` (ver `.env.example`), lidas por `readSessionCookieSettings` e compartilhadas por gateway e identity. Os padrões são os seguros: `SameSite=Lax` e `Secure` ligado em produção. Combinações impossíveis — como `SameSite=None` sem `Secure`, que os navegadores descartam em silêncio — derrubam a subida do serviço com mensagem explícita, em vez de virar um login que nunca abre sessão.
- **Validação em duas camadas:**
    - **API Gateway:** Filtra e barra tokens malformatados ou inválidos antes de rotear a requisição, venham do header ou do cookie.
    - **Microsserviços:** Validam o token via `JwtAuthGuard` aplicado globalmente. Todas as rotas exigem token, exceto as decoradas com `@Public()` (cadastro, login, logout, recuperação de senha e catálogo).
- **RBAC (Controle de Acesso por Papéis):**
    - **Perfis:** `customer` (cliente), `organizer` (organizador), `org_admin` (Administrador da Organização — criado pelo organizador para ajudar a gerenciar a própria organização), `gate_operator` (portaria), `box_office` (bilheteria) e `admin`.
    - **Autorização:** O `RolesGuard` valida o decorator` @Roles(...)` de cada rota (ex.: criação de contas de equipe restrita a `admin`), retornando `403 Forbidden` quando o perfil não tem permissão.
    - **Autocadastro:** Aceita exclusivamente os perfis `customer` e `organizer`.
- **Senhas (RNF-206):** Armazenadas apenas como hash **bcrypt** (10 rounds), com `select: false` no schema para impedir vazamento acidental em consultas ou respostas da API. A alteração de senha exige a confirmação da senha atual.
- **Recuperação de senha**: Token aleatório de 256 bits, de uso único e com validade de 30 minutos. O token puro trafega apenas no link enviado por e-mail (`PASSWORD_RESET_URL`), enquanto o banco de dados armazena somente o hash **SHA-256**.
- **Proteção contra descoberta de e-mails (Enumeração e Timing Attacks):**
    - **Login:** Retorna a mesma mensagem e possui o mesmo tempo de resposta para e-mail inexistente e senha incorreta (executa uma verificação dummy do bcrypt no primeiro caso).
    - **Forgot-password:** Responde imediatamente com `204 No Content` sem aguardar o envio assíncrono do e-mail.
- **Limite de tentativas (Rate Limiting) e Identificação de IP:**
    - **Throttling (`@nestjs/throttler`):** Aplicado às rotas `/auth/*` com dois contadores: por IP (20 req/min) e por e-mail (10 logins ou 3 recuperações a cada 15 min), bloqueando ataques de força bruta distribuídos em múltiplos IPs.
    - **Tratamento de IP e Proxy:** O Gateway envia o IP real em `X-Forwarded-For` (`xfwd`). Os microsserviços só aceitam esse cabeçalho quando a conexão vem da própria máquina ou rede privada (`TRUST_PROXY`, padrão `loopback`, `uniquelocal`), prevenindo IP spoofing.
    - **Persistência de Estado:** Mantido em memória local por padrão; para múltiplas instâncias do `identity-service`, o armazenamento deve ser migrado para uma base compartilhada (ex.: Redis).
- **Encerramento de sessões e revogação:**
    - **Mecanismo:** Como o JWT é stateless, o `identity-service` atualiza o campo `sessionsValidFrom` no usuário ao alterar/redefinir senha ou excluir a conta.
    - **Validação no Gateway:** O API Gateway intercepta as requisições e consulta `GET /users/me/session` para verificar se a data de emissão do token (`iat`) é posterior ao `sessionsValidFrom`.
    - **Cache e Resiliência:** O Gateway armazena a resposta em memória (sessões ativas por 30s; sessões encerradas até a expiração natural do token), garantindo propagação da revogação em no máximo 30 segundos. Se o `identity-service` estiver fora do ar, o Gateway adota fail-open (deixa a requisição passar se a assinatura JWT for válida) para não interromper catálogo, compras e portaria. As rotas `/auth/*`
 ignoram essa consulta.
- **LGPD (RF-103):** A exclusão de conta realiza a anonimização irreversível dos dados pessoais (`nome`, `email`, `senha`, `CPF/CNPJ` e `token de push`) e encerra imediatamente todas as sessões ativas do usuário.  

---

# 4. Estratégia e Relatório de Testes Automatizados

*(Esta seção atende diretamente à rubrica **H36c**)*

A estratégia adotada para os requisitos funcionais utiliza testes unitários focados nas regras de negócio principais e testes de integração com os microsserviços. Os testes dos requisitos RF-104, RF-105 e RF-106 foram implementados por Gustavo Herreira na suíte do `catalog-service`; os demais responsáveis estão indicados nas linhas correspondentes.

1. **Ferramenta de Asserção Utilizada**: `Jest` e as ferramentas nativas de teste do NestJS (`@nestjs/testing`).
2. **Método de Execução do Comando de Teste**:
   Na raiz do backend (ou em cada microsserviço), execute: `npm run test` (para testes unitários) ou `npm run test:cov` (para relatório de cobertura).
3. **Cobertura Esperada/Alcançada**: Cobertura superior a 80% nos serviços responsáveis por pedidos (`orders-service`) e ingressos (`tickets-service`).

Os requisitos de identidade (RF-101, RF-102 e RF-103) são cobertos pelo @arthurgchagaspuc2 com testes unitários do `AuthService` e do `UsersService` (banco simulado com `jest.fn()`) e testes de validação dos DTOs, que reproduzem o `ValidationPipe` global (`plainToInstance` + `validate`). Arquivos: [`auth.service.spec.ts`](../src/backend/apps/identity-service/src/auth/auth.service.spec.ts), [`users.service.spec.ts`](../src/backend/apps/identity-service/src/users/users.service.spec.ts) e [`register.dto.spec.ts`](../src/backend/apps/identity-service/src/auth/dto/register.dto.spec.ts). O limite de tentativas é testado por HTTP de verdade ([`auth.controller.spec.ts`](../src/backend/apps/identity-service/src/auth/auth.controller.spec.ts) sobe o controller numa porta aleatória) e o encerramento de sessões tem testes também no gateway ([`session-check.spec.ts`](../src/backend/apps/api-gateway/src/session-check.spec.ts) e [`edge-auth.middleware.spec.ts`](../src/backend/apps/api-gateway/src/edge-auth.middleware.spec.ts)). Para rodar só esses testes: `npx jest apps/identity-service apps/api-gateway libs`. As rotas também foram validadas de ponta a ponta pelo gateway, com MongoDB e RabbitMQ reais, seguindo o Passo 1 do [roteiro de testes](../src/backend/ROTEIRO-DE-TESTES.md).

### Quadro de Cobertura de Testes:

| Módulo do Sistema | Tipo de Teste (Unitário/Integração) | Cenários Avaliados | Status da Suíte |
| :--- | :--- | :--- | :---: |
| **Identity Service (RF-101)** | Unitário | Cadastro com senha em hash bcrypt e perfil `customer` padrão; e-mail duplicado (409); atualização de nome sem tocar na senha; troca de senha exige a senha atual, rejeita senha atual errada, é condicionada ao hash lido (409 se mudou em outra sessão) e invalida links de redefinição; criação de conta de equipe por admin. | ✔️ Passou |
| **Identity Service (RF-101)** | Unitário (DTOs) | Nome com espaços nas pontas é limpo e nome só com espaços é rejeitado (antes gerava erro 500); e-mail inválido, senha curta ou acima de 72 caracteres; autocadastro como `admin` ou equipe bloqueado; campos fora do contrato (ex.: `role` no `PATCH /users/me`) rejeitados; CPF/CNPJ aceito com máscara e gravado só com dígitos, dígito verificador errado rejeitado e documento exigido no cadastro de organizador. | ✔️ Passou |
| **Identity Service (RF-102)** | Unitário | Login com senha correta devolve JWT com `sub`, `email` e `role` e sem hash; senha errada e e-mail inexistente com a mesma mensagem e com o bcrypt executado nos dois casos; recuperação grava só o hash do token com validade de 30 min; link montado a partir de `PASSWORD_RESET_URL` (sem `localhost` fixo) e preservando parâmetros existentes; resposta não espera o envio do e-mail; e-mail inexistente não dispara envio; serviço não sobe sem `PASSWORD_RESET_URL` ou com URL inválida; redefinição com token válido, inválido, vencido ou reutilizado. | ✔️ Passou |
| **Identity Service (RF-102)** | Integração (HTTP) | Login e cadastro gravam o cookie de sessão com `HttpOnly`, `SameSite=Lax` e `Path=/`; `Secure` desligado fora de produção; o `accessToken` continua no corpo (o aplicativo móvel depende dele); logout apaga o cookie e não entra no limite de tentativas. | ✔️ Passou |
| **Common (RF-102)** | Unitário | Leitura do cookie por ambiente: padrões seguros, `Secure` automático em produção, nome/domínio/SameSite configuráveis, variáveis vazias caem no padrão e configuração inválida (`SameSite=none` sem `Secure`, valores desconhecidos) falha na subida. | ✔️ Passou |
| **API Gateway (RF-102)** | Unitário | Token aceito pelo cookie quando não há header; reescrito em `Authorization` antes do repasse; cookie inválido barrado com 401; header tem precedência sobre o cookie; cookie de outro nome não autentica. | ✔️ Passou |
| **Identity Service (RF-103)** | Unitário | Exclusão anonimiza nome, e-mail, senha, CPF/CNPJ e token de push e preenche `deletedAt`; conta já excluída responde 404; conta excluída não atualiza perfil nem redefine senha. | ✔️ Passou |
| **Identity Service (RF-102)** | Integração (HTTP) | Limite de tentativas: login bloqueado (429) na 11ª tentativa contra o mesmo e-mail, sem diferenciar maiúsculas e espaços; um e-mail bloqueado não bloqueia outro; limite de 20 por minuto por IP mesmo trocando o e-mail; `forgot-password` limitado a 3 por e-mail sem chamar o envio na 4ª; cadastro só com o limite por IP; resposta 429 no formato padrão com `Retry-After`. | ✔️ Passou |
| **Identity Service (RF-102, RF-103)** | Unitário | Encerramento de sessões: troca e redefinição de senha e exclusão de conta gravam `sessionsValidFrom` (truncado no segundo); trocar só o nome não encerra sessões; conferência da sessão em uma única consulta; token sem `iat` é recusado; `GET /users/me/session` responde 204 ou 401. | ✔️ Passou |
| **API Gateway e libs/common (RF-102, RF-103)** | Unitário | Gateway barra token de sessão encerrada com 401 e não confere a sessão nas rotas de login; cache de 30 s para sessão ativa e até a expiração para sessão encerrada; identity fora do ar ou com erro 5xx libera a requisição e tenta de novo em 5 s; cache com tamanho máximo; o guard JWT repassa o `iat` do token. | ✔️ Passou |
| **Catalog Service (RF-104, RF-105, RF-106)** | Unitário | Cadastro de evento `seated` em rascunho com capacidade e mapa de assentos; cadastro `sectored` com capacidades independentes por setor; rejeição de mapa com quantidade de assentos diferente da capacidade; edição dos dados básicos preservando campos existentes do local; bloqueio de edição por organizador que não é o proprietário; substituição de setores e assentos em rascunho; bloqueio da alteração após publicação; publicação do evento e emissão de `event.published` para criação do estoque no `inventory-service`. | ✔️ Passou |
| **Catalog Service (eventos — complemento de Gustavo Herreira)** | Unitário | Edição dos campos completos do rascunho, inclusive setores e bilheteria; validação de `kind` e `sectors` no DTO; armazenamento da imagem no MongoDB e recuperação de seus bytes e tipo MIME. | ✔️ Passou |
| **Catalog Service (RF-107, RF-108)** | Unitário | Busca e listagem de eventos com e sem filtros textuais, validação de tipos de dados nos parâmetros de consulta (datas e strings), e recuperação de detalhes de evento único emulando a estrutura flexível (Single-Query Retrieval) da coleção events do MongoDB através de mocks do Mongoose. | ✔️ Passou |
| **Tickets Service (RF-115)** | Unitário | Transferência de ingresso bem sucedida gerando novo QR Code; bloqueio de transferência caso ingresso não seja válido; erro ao tentar transferir para e-mail inexistente; erro ao tentar transferir para si mesmo. | ✔️ Passou |
| **Orders Service (RF-116)** | Unitário | Cancelamento bloqueado se pedido não for do usuário ou não estiver PAGO; bloqueio caso prazo de 7 dias estoure; alteração de status para reembolsado e publicação de evento no RabbitMQ em caso de sucesso. | ✔️ Passou |
| **Tickets Service (RF-116)** | Unitário | Recepção do evento via mensageria e atualização em lote (updateMany) invalidando todos os ingressos relacionados ao pedido reembolsado. | ✔️ Passou |
| **Tickets & Orders (RF-119)** | Integração | Agrupamentos do Dashboard via Aggregation Pipeline do MongoDB: cálculo correto da taxa de ocupação e agrupamento de receita por setor de evento. | ✔️ Passou |
| **Identity Service (RF-120)** | Unitário | Atualização do push-token do usuário e verificação do disparo correto de eventos para notificações via mensageria sem falhar transações locais. | ✔️ Passou |

---

## 4.1. Testes e comprovações da validação de entrada — RF-117/RF-118

| Camada | Arquivo | Cenários verificados | Limite da verificação |
| :--- | :--- | :--- | :--- |
| Backend (Jest/NestJS) | [checkin.service.spec.ts](../src/backend/apps/tickets-service/src/checkin/checkin.service.spec.ts) | Primeiro uso, ingresso já utilizado, código inexistente e outro evento | Modelo MongoDB simulado; não comprova concorrência em banco real |
| Mobile (Jest) | [feedback.test.ts](../src/mobile/src/features/checkin/feedback.test.ts) | Mensagens e cores das respostas e erros | Regras de apresentação |
| Mobile (Jest) | [scan-guard.test.ts](../src/mobile/src/features/checkin/scan-guard.test.ts) | Uma validação por vez, intervalo de repetição e digitação manual | Controle local de leitura |
| Mobile (Testing Library) | [CheckinScanner.test.tsx](../src/mobile/src/features/checkin/CheckinScanner.test.tsx) | Resultados verde/vermelho/amarelo, contadores, digitação e permissão de câmera | Câmera e chamadas externas simuladas |

**Execução reproduzível:** em `src/backend`, executar `npm ci` e `npm test -- --runInBand apps/tickets-service/src/checkin/checkin.service.spec.ts`. Em `src/mobile`, executar `npm ci`, `npm test -- --ci` e `npm run typecheck`. A execução requer os arquivos da branch de referência.

**Comprovações no GitHub Actions:**
- [Mobile CI da entrega, commit 97c8251](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/actions/runs/37172299816): **31 testes passaram em 3 suítes**, além da verificação de tipos e do Expo.
- [Backend CI após integração do PR #10](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/actions/runs/37356265205): execução aprovada.
- Os logs vinculados são as evidências de execução. Não foi anexado relatório de cobertura; não se declara percentual atingido.

**Validação manual pendente:** executar o [roteiro backend](../src/backend/ROTEIRO-DE-TESTES.md) e os cenários em aparelho descritos no [manual mobile](../src/mobile/README.md), registrando data, ambiente, resultado esperado/obtido e captura ou log sem tokens e dados sensíveis. Testes unitários não substituem a comprovação do fluxo completo com MongoDB, dispositivo e rede reais.


# 5. Instruções de Implantação e DevOps

*(Esta seção atende diretamente à rubrica **H35c**)*

Abaixo detalhe como a aplicação backend é empacotada de forma portável e como seria o processo ideal de implantação/hospedagem em nuvem (proposta teórica). **Nota:** Não há cobrança de deploy prático em nuvem nesta disciplina; a avaliação consiste na demonstração teórica da arquitetura física proposta e nas automações de build/testes locais.

## 5.1. Conteinerização de Serviços

A virtualização e os contêineres garantem um ambiente isolado, permitindo máximo aproveitamento de hardware para testes, simulando perfeitamente a infraestrutura de Cloud Computing. No repositório, o ecossistema de serviços e banco de dados pode ser inicializado através de um único arquivo Compose que sobe todos os recursos, como MongoDB e RabbitMQ simultaneamente, garantindo consistência em redes locais para todos os desenvolvedores.

- **Caminho do Dockerfile do Backend**: `src/backend/Dockerfile` *[Dockerfile](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/blob/main/src/backend/Dockerfile)*
- **Caminho do Docker Compose**: `docker-compose.yml` *[Docker Compose](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/blob/main/src/backend/docker-compose.yml)*

---

## 5.2. Proposta de Infraestrutura de Deploy e Ambiente em Produção

O modelo de Integração Contínua (CI) utilizará GitHub Actions. A cada pull request ou push na branch principal (main), o pipeline acionará:

1. Instalação de dependências do backend (npm ci).
2. Execução da suíte de testes automatizados (npm test), abrangendo os microsserviços.
3. Caso a cobertura de testes seja satisfatória, o pipeline avançará para a geração da imagem Docker.

Arquitetura Física Proposta:
* Os microsserviços do backend e o API Gateway seriam implantados horizontalmente em uma Plataforma como Serviço (PaaS) ou provedor de nuvem como AWS, utilizando orquestração baseada em Elastic Compute Cloud (EC2) ou instâncias escaláveis para tolerância a falhas.
* O banco de dados (MongoDB) não deve ficar dentro do cluster dos serviços de computação; seria hospedado em uma solução gerenciada nativa de nuvem (como o MongoDB Atlas), garantindo backup e alta disponibilidade do cluster de NoSQL.
* Variáveis secretas (como JWT_SECRET e senhas de banco) seriam injetadas no ambiente pela nuvem no momento de deploy, não constando no repositório.

---

# 6. Referências Acadêmicas e de Engenharia

[Registre as referências que deram suporte técnico para a modelagem lógica, banco de dados ou metodologias de automação do backend das APIs.]

1. **DATE, C. J**. *Introdução a Sistemas de Bancos de Dados*. Rio de Janeiro: Elsevier, 2004.
2. **RICHARDSON, Leonard; RUBY, Sam**. *RESTful Web Services*. O'Reilly Media, 2007.
3. **PUC Minas**. Microfundamento: Cloud Computing. Curso EaD – Análise e Desenvolvimento de Sistemas.
4. **PUC Minas**. Microfundamento: Bancos de Dados NoSQL. Curso EaD – Análise e Desenvolvimento de Sistemas.
