# 🏗️ Etapa 1: Contexto e Planejamento da Solução Distribuída

Este documento serve como diretriz mestre e repositório de evidências para a **Etapa 1: Contexto e Planejamento da Solução**. Ele foi estruturado de forma a facilitar o acompanhamento e auto-gestão das atividades pelos alunos.

---

## 🎯 Rubricas de Avaliação desta Etapa

Ao final desta Etapa, cada aluno será avaliado individualmente nestas 5 competências:

1. **H26a-ADS-CST: Definir o problema de forma clara e objetiva, apresentando os objetivos, a justificativa e a motivação da escolha**: Definir o problema de forma clara e objetiva, apresentando os objetivos, a justificativa e a motivação da escolha (Medido na seção [Catálogo de Serviços Web](#-catalogo-de-servicos-web)).
2. **H26b-ADS-CST - Identificar os perfis de usuários, investigar suas necessidades e elaborar Personas.**: Identificar os perfis de usuários, investigar suas necessidades e elaborar Personas. (Medido na seção [Arquitetura da Solução](#-arquitetura-da-solucao)).
3. **H26c-ADS-CST - Definir os requisitos funcionais e não funcionais do projeto de acordo com o contexto levantado**: Definir os requisitos funcionais e não funcionais do projeto de acordo com o contexto levantado (Medido na seção [Especificação de Contratos de APIs](#-especificacao-de-contratos-de-apis)).
4. **H24a-ADS-CST - Definir e documentar a arquitetura da aplicação distribuída**: Definir e documentar a arquitetura da aplicação distribuída (Medido na seção [Projeto do Frontend Web](#-projeto-do-frontend-web)).
---

## 📅 Cronograma do Semestre (Semana → Período)

Esta tabela é a referência única de planejamento semanal do projeto, usada por todas as Etapas. Ela usa **número relativo de semana** (Semana 1, Semana 2...), não datas fixas, para que o template continue válido em qualquer semestre — cada turma ancora a "Semana 1" na semana real de início da disciplina.

| Semana | Etapa | Atividade Prevista |
| :---: | :---: | :--- |
| 1 | 1 | Apresentação do Projeto |
| 2 | 1 | Definição dos Temas e Organização dos Grupos |
| 3 | 1 | Especificações do Projeto |
| 4 | 1 | Arquitetura da Solução |
| 5 | 2 | Desenvolvimento de Funcionalidades - API (inclui apresentação da Etapa 1) |
| 6 | 2 | Desenvolvimento de Funcionalidades - API |
| 7 | 2 | Desenvolvimento de Funcionalidades - API |
| 8 | 2 | Desenvolvimento de Funcionalidades - API |
| 9 | 2 | Testes - API |
| 10 | 3 | Desenvolvimento de Funcionalidades - Web (inclui apresentação da Etapa 2) |
| 11 | 3 | Desenvolvimento de Funcionalidades - Web |
| 12 | 3 | Desenvolvimento de Funcionalidades - Web |
| 13 | 3 | Testes - Front-End Web |
| 14 | 4 | Desenvolvimento de Funcionalidades - Mobile (inclui apresentação da Etapa 3) |
| 15 | 4 | Desenvolvimento de Funcionalidades - Mobile |
| 16 | 4 | Desenvolvimento de Funcionalidades - Mobile |
| 17 | 4 | Testes - Front-End Mobile |
| 18 | 5 | Apresentação Final do Projeto |

*As Semanas 1 e 2 não possuem tarefa de documentação associada (organização inicial do grupo e apresentação do projeto).*

---

## 📅 QUADRO DE CONTRIBUIÇÃO REAL (ETAPA 1)

**Atenção alunos:** Preencham esta tabela para atualizar o andamento das tarefas e quem foi o responsável por cada entrega. Garanta que o nome, usuário do GitHub e o link para a seção onde está o seu trabalho estejam devidamente preenchidos.

- **Status admitidos**: `⌛ Não Iniciado` | `📝 Em Progresso` | `✔️ Entregue`
- **Autoria Git**: Indica se há commits desse estudante modificando a seção correspondente.

**Atividades Semanais desta Etapa** (ver [Cronograma do Semestre](#-cronograma-do-semestre-semana--periodo)):
- `ATV1.1` — Especificações do Projeto (Semana 3)
- `ATV1.2` — Arquitetura da Solução (Semana 4)

| Rubrica Curricular | ID Tarefa | Atividade Semanal | Descrição Detalhada da Tarefa | Estudante Responsável | GitHub Username | Status de Entrega | Evidência/Seção Temática | Autoria Git |
| :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **H26a** | `T1.1` | `ATV1.1` | Definição do Problema, Objetivos e Justificativa | Ana Beatriz Rodrigues de Araújo e Arthur Gomes Chagas  | `anabeatrizrod / arthurgchagaspuc2` | `✔️ Entregue` | [Seção 1](#11-problema-objetivos-e-justificativa) | [x ] |
| **H34a** | `T1.2` | `ATV1.1` | Descrição das Personas, Histórias de Usuários e Mapa de Stakeholders | Gustavo Gomes Pereira Herreira e Ana Beatriz Rodrigues de Araújo | `GustavoHerreira / anabeatrizrod` | ` ✔️ Entregue.` | [Seção 1.2](#12-personas-e-stakeholders) | [x] |
| **H34a** | `T1.3` | `ATV1.1` | Definição de Requisitos Funcionais e Priorização | Symon Silva Lima e Luísa Helena Reis Guimarães | `SymonSL7 / lhrg13` | ✔️ Entregue. | [Seção 2.1](#21-requisitos-funcionais-e-não-funcionais) | [ ] |
| **H34a** | `T1.4` | `ATV1.1` | Catálogo de Serviços Web e Acordos de SLA | Symon Silva Lima | `SymonSL7` | `✔️ Entregue.` | [Seção 3.0](#-catalogo-de-servicos-web) | [ ] |
| **H35a** | `T1.5` | `ATV1.2` | Diagrama de Componentes Físico e Lógico da Solução | Érico Augusto | `Erico-AS` | `✔️ Entregue.` | [Seção 4.1](#41-diagrama-de-arquitetura) | [ ] |
| **H35a** | `T1.6` | `ATV1.2` | Definição das Tecnologias Distribuídas e Hospedagem | Symon Silva Lima | `SymonSL7` | `✔️ Entregue` | [Seção 4.2](#42-tecnologias-e-hospedagem) | [ ] |
| **H36a** | `T1.7` | `ATV1.2` | Especificação de Contratos de API (Endpoints/Verbos) | Ana Beatriz Rodrigues de Araújo, Arthur Gomes Chagas, Érico Augusto Silva e Souza, Gustavo Gomes Pereira Herreira, Luísa Helena Reis Guimarães e Symon Silva Lima| anabeatrizrod, arthurgchagaspuc2, Erico-AS, GustavoHerreira, lhrg13 e SymonSL7    | `📝 ✔️ Entregue` | [Seção 5.0](#-especificacao-de-contratos-de-apis) | [ ] |
| **H37a** | `T1.8` | `ATV1.2` | Wireframes do Frontend Web e Fluxograma de Navegação | Luísa Helena Reis Guimarães | `lhrg13` | `✔️ Entregue` | [Seção 6.0](#-projeto-do-frontend-web) | [ ] |
| **H38a** | `T1.9` | `ATV1.2` | Wireframes do Frontend Móvel e Fluxo de Gestos |Luísa Helena Reis Guimarães | `lhrg13` | `✔️ Entregue` | [Seção 7.0](#-projeto-do-frontend-movel) | [ ] |

---

# 1. Introdução e Contexto

O mercado de eventos e entretenimento, que abrange desde cinemas até shows e festivais, costuma usar sistemas de vendas separados para cada tipo de atração. A criação de um sistema próprio para cada formato gera custos altos de manutenção, duplicação de trabalho para a equipe de tecnologia e uma experiência confusa para o cliente final.

Mesmo com a popularização das vendas online, a venda de ingressos ainda enfrenta problemas de organização e capacidade. A principal dificuldade está em lidar com diferentes formas de espaço no mesmo lugar: de um lado, cinemas e teatros precisam de lugares marcados e de outro, shows e festivais trabalham com limite de pessoas por setor, como pista ou camarote. Essa diferença faz com que as empresas usem plataformas diferentes para cada situação.

Neste contexto, o projeto propõe o desenvolvimento de uma Plataforma de Ingressos Unificada, criada com uma arquitetura de microsserviços. A ideia principal é simplificar o conceito de evento em um formato único de "Entradas", reunindo no mesmo sistema as funções de catálogo, controle de estoque, vendas e validação dos ingressos na entrada.

O sistema não fará a organização física dos eventos nem o processamento direto dos pagamentos, que será feito por empresas parceiras. Sua função será conectar a venda dos ingressos ao público de forma simples, garantindo que o sistema continue funcionando rápido e sem quedas, mesmo em momentos de grande procura.

## 1.1. Problema, Objetivos e Justificativa

### **Problema**

O mercado de eventos enfrenta grandes dificuldades para gerenciar e vender ingressos porque cada tipo de atração funciona de um jeito. Cinemas e teatros precisam controlar a venda de cada cadeira de forma individual. Já os shows e festivais precisam controlar apenas a quantidade máxima de pessoas por setor, como pista ou camarote.

Por causa dessa diferença, os organizadores costumam usar sistemas separados para cada tipo de evento. Isso deixa a gestão confusa, espalha as informações em vários lugares e dificulta o acompanhamento do total de vendas.

O cenário piora nos momentos de grande procura, quando milhares de pessoas tentam comprar ao mesmo tempo. Sem um controle eficiente, o sistema pode vender o mesmo ingresso para duas pessoas, mostrar informações erradas de estoque ou travar no meio da compra.

Para o cliente, o resultado é uma compra demorada e o risco de ficar sem o ingresso na entrada. Para o organizador, isso gera retrabalho, perda de dinheiro, filas na porta e falhas no controle de lotação do espaço.

O problema principal está, portanto, na falta de uma ferramenta única e confiável para gerenciar a venda de ingressos em diferentes formatos de espaço, principalmente nas horas de maior pico de acessos.

### **Objetivos**
* **Objetivo Geral**:
  Desenvolver uma plataforma única de venda e validação de ingressos que atenda, em um mesmo sistema, tanto os eventos com lugar marcado quanto os eventos com lotação por setor, acompanhando o ingresso desde a divulgação do evento até a entrada do público no local, com garantia de que nenhuma entrada seja vendida duas vezes e com bom desempenho nos momentos de maior procura.
  
* **Objetivos Críticos Específicos**:
  1. **Centralizar a operação de vendas em uma base única**: reunir o cadastro de eventos, o controle de entradas disponíveis, os pedidos e a validação na portaria em um só sistema, de modo que o organizador cadastre o evento uma única vez e acompanhe todas as vendas em um só painel, sem precisar juntar relatórios de plataformas diferentes.
  2. **Atender público e organizador nos canais web e móvel**: oferecer um site responsivo para a divulgação dos eventos e a gestão das vendas pelo organizador, e um aplicativo em que o cliente encontre todos os seus ingressos reunidos, com o código de acesso pronto para ser apresentado e conferido na entrada do evento.
  3. **Assegurar a confiabilidade da venda**: impedir que a mesma entrada seja vendida a dois clientes, mantendo a reserva do lugar durante o tempo do pagamento e liberando-a automaticamente caso a compra não se conclua, para que o cliente nunca seja surpreendido na porta do evento.
  4. **Sustentar os momentos de pico sem interromper a venda**: manter a plataforma no ar e com resposta rápida na abertura das vendas de eventos concorridos, quando a procura se concentra em poucos minutos, evitando as quedas e a lentidão que hoje custam receita ao organizador e frustram o público.

### **Justificativa**

O setor de eventos ao vivo tem peso econômico relevante e voltou a crescer após a pandemia, e a compra pela internet já é hoje o principal caminho de venda de ingressos no Brasil. Nesse cenário, cada falha da plataforma no momento da venda representa receita que o organizador deixa de realizar e público que desiste da compra.

Para o **negócio**, reunir os dois modelos de venda em um único produto acaba com a duplicidade de cadastros e de contratos com fornecedores, reduz o custo operacional do organizador e dá a ele uma visão consolidada do desempenho de cada evento. Para o **cliente**, significa um único lugar para comprar, guardar e apresentar seus ingressos, independentemente de o evento ser um cinema, um teatro ou um festival. Para a **operação no dia do evento**, a conferência digital do ingresso agiliza a entrada, reduz filas e dificulta a fraude por ingressos duplicados, além de dispensar a impressão de vouchers em papel.

Do ponto de vista de **tecnologia da informação**, dividir o sistema em serviços independentes permite reforçar apenas a parte que está sob pressão, como normalmente ocorre na venda durante a abertura de um evento concorrido, em vez de ampliar toda a estrutura. Isso representa o melhor uso do investimento em infraestrutura. Por fim, do ponto de vista **acadêmico**, o tema é adequado à disciplina por exigir naturalmente os principais conceitos de aplicações distribuídas trabalhados ao longo do semestre.

---

## 1.2. Personas e Stakeholders

As quatro personas a seguir cobrem os perfis de usuário com necessidades distintas: quem compra o ingresso, quem vende eventos com lotação por setor, quem opera casas com lugar marcado e quem confere a entrada no dia do evento. O atendimento de bilheteria, também mapeado entre os stakeholders diretos, trabalha sobre a mesma interface web da gestão de sessões e por isso não recebe persona própria. Cada persona está associada ao canal (Web ou Móvel) em que atua, de modo a orientar o desenho das interfaces das Etapas 3 e 4.

Clique no nome da persona para expandir os detalhes.
<details>
  <summary><b>Persona 1: Mariana Lopes, 26 anos (Analista de Marketing)</b></summary>
  <br>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/8207f6d3-becf-4b12-abaa-90902c2ef360" width="150"> | **Nome:** Mariana Lopes <br> **Idade:** 26 anos <br> **Profissão:** Analista de Marketing  <br> **Localização:** Urbana <br> **Formação:** Ensino Superior |Guardar e acessar todos os ingressos pelo celular com segurança na porta do evento, sem o risco de perder o lugar durante o processo de compra. |
| Descrição | Dores | Expectativas |
| Consumidora que vai ao cinema quase toda semana e a shows algumas vezes ao ano. Compra por impulso via celular ao ver anúncios nas redes sociais e valoriza processos rápidos sem cadastros longos. Tem facilidade com aplicativos e não tolera erros no sistema. | • Precisar de um aplicativo diferente para cada tipo de evento. <br> • Lentidão e travamentos no site na hora de comprar ingressos concorridos. <br> • DIngressos em PDF perdidos no meio dos e-mails e problemas na portaria. | • Reserva garantida do assento durante o processo de pagamento. <br> • Carteira digital única com todos os ingressos centralizados. <br> • Código de acesso pronto para ser exibido mesmo com internet ruim no local. |
</details>

<details>
<summary><b> Persona 2: Rafael Nunes, 41 anos (Produtor de Eventos por Setor)</b></summary>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/54a9f284-b1eb-472e-b4de-8b22ea4901f4" width="150"> | **Nome:** Rafael Nunes <br> **Idade:** 41 anos <br> **Profissão:** Produtor de Eventos por Setor <br> **Localização:** Urbana <br> **Formação:** Ensino Superior | Centralizar o cadastro e a gestão de vendas dos seus eventos em um único painel, com dados claros e em tempo real sobre a capacidade dos setores. |
| Descrição | Dores | Expectativas |
| Produtor de shows e festivais de médio porte com eventos divididos em pista e camarote. Trabalha com uma equipe pequena e terceiriza a portaria. Tem facilidade com sistemas, mas quer gráficos rápidos na tela em vez de cruzar dados em planilhas. | • Contratar plataformas diferentes para eventos com pista e com cadeiras. <br> • Dificuldade para juntar relatórios de vendas que chegam com atraso. <br> • Falta de clareza imediata para decidir a hora certa de abrir novos lotes. | • Cadastrar qualquer formato de evento uma única vez no sistema. <br> • Acompanhar o volume de vendas por setor e por lote em tempo real. <br> • Controle automático de lotação máxima para evitar vendas acima do limite. |
</details>

<details>
<summary><b> Persona 3: Cláudia Ferreira, 38 anos (Gerente de Operações)</b></summary>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/530880c4-ce45-4b7c-b484-11ed1f56e781" width="150"> | **Nome:** Cláudia Ferreira <br> **Idade:** 38 anos <br> **Profissão:** Gerente de Operações <br> **Localização:** Urbana <br> **Formação:** Ensino Superior | Garantir que a venda online e a bilheteria física trabalhem exatamente com o mesmo estoque de poltronas de forma automatizada. |
| Descrição | Dores | Expectativas |
| Gerente de operações de uma rede de cinemas com foco na previsibilidade. Sua prioridade é garantir que as sessões comecem no horário correto e que os mapas de assentos não apresentem falhas para o cliente. | • Trabalho manual e repetitivo para copiar a programação diária. <br> • Demora do sistema em liberar poltronas após o cancelamento de uma compra. <br> • Vendas duplicadas do mesmo assento gerando desgaste na porta da sala. | • Cadastro simplificado de sessões com mapas de assentos reutilizáveis. <br> • Estoque único e sincronizado na hora entre o site e a bilheteria. <br> • Reserva e liberação de lugares feitas de maneira totalmente automática. |
</details>

<details>
<summary><b> Persona 4: Diego Martins, 23 anos (Operador de Portaria)</b></summary>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/84f00315-8eb6-40c9-914d-a5294dc18e5a"  width="150"> | **Nome:** Diego Martins <br> **Idade:** 23 anos <br> **Profissão:** Operador de Portaria <br> **Localização:** Urbana <br> **Formação:** Ensino Médio | Validar a entrada do público de forma rápida e segura, recebendo respostas visuais imediatas na tela do celular para evitar filas longas. |
| Descrição | Dores | Expectativas |
| Trabalha como freelancer em portarias. Usa o próprio celular, fica a maior parte do tempo em pé e lida com a pressão da fila. Enfrenta locais com pouca iluminação e internet de baixa qualidade. | • Conferir nomes manualmente em listas de papel ou em planilhas. <br> • Filas demoradas e clientes irritados nos horários de pico. <br> • Impossibilidade de descobrir na hora se um ingresso já foi utilizado. | • Leitura rápida pela câmera com resposta de cor clara na tela. <br> • Funcionamento leve que não dependa de uma internet perfeita. <br> •  Bloqueio instantâneo para impedir que um ingresso seja usado duas vezes. |
</details>


<details>
<summary><b> Persona 5: Beatriz Martins, 27 anos (Social Media)</b></summary>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/17695a50-7a2d-423b-b1a6-c51cd5e590e9"  width="150"> | **Nome:** Beatriz Martins <br> **Idade:** 27 anos <br> **Profissão:** Social Media <br> **Localização:** Urbana <br> **Formação:** Ensino Superior| Acompanhar facilmente se as ações nas redes sociais estão se transformando em vendas reais para poder ajustar os anúncios. |
| Descrição | Dores | Expectativas |
| Responsável por divulgar eventos e shows na internet. Trabalha com prazos curtos e foca muito em números. Precisa de informações rápidas para tomar decisões de investimento em campanhas de marketing. | • Dados de vendas espalhados em vários lugares diferentes. <br> • Precisar pedir relatórios aos produtores para saber se o show está vendendo bem. <br> • Dificuldade para medir o resultado exato de uma campanha patrocinada. | • Painel web com dados atualizados do ritmo de vendas por evento. <br> • Acesso autônomo e imediato à disponibilidade de ingressos em cada lote. <br> •  Informações claras para decidir quando e onde investir mais dinheiro. |
</details>

<details>
<summary><b> Persona 6: Camila Souza, 29 anos (Assistente Administrativa)</b></summary>

| Foto | Identificação | Objetivo |
| :---: | :--- | :--- |
| <img src="https://github.com/user-attachments/assets/69149200-8d5a-4950-80a7-d4089b3330fe" width="150"> | **Nome:** Camila Souza <br> **Idade:** 29 anos <br> **Profissão:** Assistente Administrativa <br> **Localização:** Urbana <br> **Formação:** Ensino Superior| Comprar vários ingressos de uma vez e distribuir facilmente para os amigos pelo celular sem qualquer confusão com arquivos. |
| Descrição | Dores | Expectativas |
|É a organizadora oficial dos passeios de sua turma. Resolve tudo pelo smartphone e prioriza ferramentas práticas para não se estressar na hora de encontrar, comprar e distribuir as entradas para todos. | • Precisar usar vários sites para conseguir comprar para muitas pessoas. <br> • Receber dezenas de e-mails com arquivos separados que se perdem. <br> • Confusão na portaria para descobrir qual código pertence a qual amigo. | • Carteira digital unificada com todos os ingressos do grupo na mesma compra. <br> • Botão simples para transferir o ingresso individual para o celular do amigo. <br> •  Agilidade para que cada pessoa passe pela catraca de forma independente. |
</details>

## 1.3. Público-alvo

A plataforma PassFlow destina-se a três grupos principais: (1) Consumidores finais - usuários que compram ingressos via web e móvel; (2) Organizadores/Produtores de eventos - de pequeno a grande porte, que precisam gerenciar lotação, setores e vendas; (3) Operação do evento - gerentes de operações, atendentes de bilheteria e operadores de portaria responsáveis pela validação e controle de estoques. Também são públicos relevantes equipes de marketing e parceiros de pagamento.

Necessidades resumidas por público:

- Consumidores: compra rápida, carteira única com todos os ingressos, funcionamento confiável mesmo com rede instável.
- Organizadores/Produtores: painel único de gestão, controle de lotes e capacidade por setor, relatórios em tempo real.
- Operação do evento: sincronização imediata de estoque, validação rápida na entrada, baixa latência e uso em dispositivos móveis simples.
- Administração da Plataforma: Analistas de fraude e gestores do sistema que garantem a segurança das transações e o cumprimento das regras.

## Histórias de Usuários
Com base nos perfis acima, foram definidas as seguintes necessidades para o sistema:

| ID | Eu como... (Persona) | Quero / Preciso... (Funcionalidade) | Para... (Valor / Motivo) |
| :--- | :--- | :--- | :--- |
| **HU-01** | Mariana Lopes (Consumidora Frequente) | Que o meu lugar escolhido fique reservado durante o processo de pagamento. | Não correr o risco de perder a entrada para outra pessoa enquanto digito os dados do cartão. |
| **HU-02** | Mariana Lopes (Consumidora Frequente) | Ver todos os meus ingressos de cinema, teatro e shows reunidos em uma única tela no aplicativo. | Não precisar procurar arquivos PDF antigos perdidos no meu e-mail. |
| **HU-03** | Rafael Nunes (Produtor por Setor) | Cadastrar meu show e configurar os diferentes setores, como pista e camarote, em um único painel web. | Não precisar cadastrar o mesmo evento em duas plataformas diferentes. |
| **HU-04** | Rafael Nunes (Produtor por Setor) | Acompanhar o volume de vendas por setor e por lote através de gráficos atualizados na hora. | Avaliar as vendas do evento sem precisar cruzar dados em planilhas manuais. |
| **HU-05** | Cláudia Ferreira (Gerente de Operações) | Configurar mapas de assentos e replicar as sessões de cinema com facilidade no painel web. | Garantir que a bilheteria física e o site mostrem exatamente as mesmas cadeiras disponíveis. |
| **HU-06** | Diego Martins (Operador de Acesso) | Usar a câmera do celular para ler o ingresso e receber um aviso visual bem claro na tela. | Garantir que a fila ande rápido e impedir a entrada de ingressos falsos ou repetidos. |
| **HU-07** | Beatriz Martins (Divulgação) | Ver no painel web o ritmo das vendas e a disponibilidade de cada lote em tempo real. | Medir o sucesso das propagandas nas redes sociais e decidir onde investir mais dinheiro. |
| **HU-08** | Camila Souza (Compra para Grupos) | Gerenciar os ingressos de uma compra no aplicativo e conseguir enviá-los para os meus amigos. | Permitir que cada pessoa do grupo tenha o seu próprio ingresso no celular no dia do evento. |

  
### Mapa de Interesses dos Stakeholders
Este mapa define quem são os envolvidos no sistema PassFlow, dividindo a lista entre os atores que usam a plataforma diretamente e os grupos que são impactados pelo seu funcionamento.

### Stakeholders Diretos (Atores Principais)

| Ator | Canal | Principal Interesse no Sistema |
| :--- | :--- | :--- |
| **Consumidor Final** (Mariana) | Aplicativo Móvel | Comprar rápido, guardar ingressos com segurança e apresentar na porta sem falhas. |
| **Produtor de Eventos** (Rafael) | Painel Web | Vender o máximo possível sem ultrapassar o limite do local e ver os resultados em um único painel. |
| **Gerente de Operações** (Cláudia) | Painel Web | Garantir a programação correta e o mapa de assentos sem nenhuma venda duplicada. |
| **Operador de Portaria** (Diego) | Aplicativo Móvel | Validar o ingresso em segundos e bloquear a entrada repetida do mesmo código. |
| **Atendente de Bilheteria** | Painel Web | Vender no balcão físico usando exatamente a mesma disponibilidade de lugares do site. |
| **Administração da Plataforma** | Painel Web | Monitorizar transações suspeitas, analisar alertas de risco, tratar chargebacks e cancelar ingressos/perfis fraudulentos. |

### Stakeholders Indiretos (Impactados pelo Sistema)

* **Gateway de Pagamento Parceiro:** Recebe os dados de cobrança da plataforma e envia a confirmação para que a venda seja concluída, visto que o processamento financeiro não é feito pelo PassFlow.
* **Equipe de Infraestrutura e Operação:** Cuida para que os servidores suportem os momentos de maior acesso e mantêm a plataforma no ar durante a abertura de vendas muito procuradas.
* **Suporte ao Cliente:** Grupo responsável por resolver problemas práticos dos usuários, como ingressos não recebidos, dúvidas sobre cobranças e pedidos de devolução de dinheiro.
* **Segurança e Fiscalização Local:** Profissionais como bombeiros e fiscais de alvará, que dependem do sistema para garantir que a quantidade de ingressos vendidos respeite o limite máximo de pessoas permitido no espaço físico.

### Fatores Regulatórios e de Conformidade

* **Leis de Defesa do Consumidor:** Regras como o direito de arrependimento em compras online, que exige do sistema um processo claro e rápido de cancelamento e reembolso.
* **Meia-Entrada e Acessibilidade:** Obrigação legal de oferecer tipos específicos de ingressos com descontos e a necessidade de bloquear assentos especiais nos mapas para garantir o acesso de pessoas com deficiência.

---

# 2. Especificações do Projeto

## 2.1. Requisitos Funcionais e Não Funcionais

### Requisitos Funcionais (RF)

| ID | Descrição do Requisito | Canal Prático (Onde ocorre?) | Prioridade | Rubrica Associada |
| :---: | :--- | :---: | :---: | :---: |
| `RF-101` | O sistema deve permitir o cadastro e a atualização de dados de usuários, diferenciando os perfis de acesso (Cliente, Organizador e Operador). | Web / Móvel | Alta | `H37a`, `H38a` |
| `RF-102` | O sistema deve permitir o login e o controle de acesso seguro por e-mail e senha, aplicando permissões de acordo com o perfil do usuário. | Web / Móvel | Alta | `H37a`, `H38a` |
| `RF-103` | O sistema deve permitir a exclusão definitiva da conta do usuário e a remoção ou anonimização de seus dados sensíveis, em conformidade com a LGPD. | Web / Móvel | Média | `H37a`, `H38a` |
| `RF-104` | O sistema deve permitir que o organizador registre e edite eventos com os detalhes básicos (nome, data, local, descrição e imagem). | Web | Alta | `H37a` |
| `RF-105` | O sistema deve permitir a configuração da capacidade de lotação máxima para eventos organizados por setores (ex: pista, camarote). | Web | Alta | `H37a` |
| `RF-106` | O sistema deve permitir a configuração do mapa interativo de assentos marcados para eventos com lugares reservados. | Web | Alta | `H37a` |
| `RF-107` | O sistema deve exibir o catálogo de eventos ativos com busca por texto livre e filtros por categoria ou data. | Web / Móvel | Alta | `H37a`, `H38a` |
| `RF-108` | O sistema deve exibir a página de detalhes do evento com preços, disponibilidade em tempo real e visualização de setores/assentos. | Web / Móvel | Alta | `H37a`, `H38a` |
| `RF-109` | O sistema deve criar uma reserva temporária do assento/vaga ao iniciar o pagamento, bloqueando a compra por terceiros. | Backend | Alta | `H36a` |
| `RF-110` | O sistema deve cancelar a reserva temporária e devolver o ingresso ao estoque automaticamente caso o pagamento expire. | Backend | Alta | `H36a` |
| `RF-111` | O sistema deve processar a cobrança integrando de forma segura com o gateway de pagamento parceiro. | Backend | Alta | `H36a` |
| `RF-112` | O sistema deve receber e processar a confirmação de pagamento (aprovado/recusado) enviada pelo gateway parceiro. | Backend | Alta | `H36a` |
| `RF-113` | O sistema deve disponibilizar uma carteira digital com o histórico e detalhes dos ingressos comprados. | Web / Móvel | Alta | `H37a`, `H38a` |
| `RF-114` | O sistema deve gerar e exibir o código QR dinâmico na tela do smartphone para validação do ingresso. | Móvel | Alta | `H38a` |
| `RF-115` | O sistema deve permitir a transferência da titularidade de um ingresso para outro usuário cadastrado na plataforma. | Web / Móvel | Média | `H37a`, `H38a` |
| `RF-116` | O sistema deve permitir a solicitação de cancelamento da compra e processar o reembolso de acordo com as regras de prazo legais. | Web / Móvel | Alta | `H37a`, `H38a`` |
| `RF-117` | O sistema deve permitir que a equipe da portaria utilize a câmera do smartphone no aplicativo para ler o código QR. | Móvel |Alta  | `H38a` |
| `RF-118` | O sistema deve validar a autenticidade do código e registrar a entrada imediatamente no sistema, bloqueando leituras duplicadas do mesmo ingresso. | Móvel / Backend | Alta | `H37a`, `H38a` |
| `RF-119` | O sistema deve disponibilizar um painel com indicadores de faturamento, ingressos vendidos e fluxo de público na portaria em tempo real. | Web | Média | `H37a` |
| `RF-120` | O sistema deve disparar notificações automáticas (confirmação de compra, lembretes do evento e avisos de alteração). | API / Backend | Média | `H36a` |
| `RF-121` | O sistema deve permitir que o administrador monitore transações de alto risco, consulte logs de compras e invalide ou cancele manualmente ingressos associados a fraudes e cartões clonados. | Web | Média | `H37a` |
| `RF-122` | O sistema deve permitir que organizadores e operadores visualizem no aplicativo móvel a lista de eventos vinculados e a página de detalhes do evento (informações gerais de data e local, regras de setores e preços, controles operacionais rápidos de vendas/check-in e link de divulgação), mantendo indicadores financeiros e de ocupação consolidados nas abas operacionais e o cadastro e a edição de dados restritos à plataforma Web. | Móvel | Alta | `H38a` |

### Requisitos Não Funcionais (RNF)

| ID | Descrição do Requisito Técnico | Categoria | Prioridade | Rubrica Associada |
| :---: | :--- | :---: | :---: | :---: |
| `RNF-201` | O sistema backend deve utilizar arquitetura modular que permita escalabilidade horizontal e suporte requisições concorrentes em horários de pico. | Escalabilidade | Alta | `H35a` |
| `RNF-202` | O banco de dados deve utilizar transações atômicas e mecanismos de bloqueio (locking) para garantir que um mesmo assento/vaga nunca seja reservado ou vendido para mais de um usuário (overbooking). | Confiabilidade | Alta | `H35a`, `H36a` |
| `RNF-203` | As APIs de consulta do catálogo de eventos e mapa de assentos devem responder com tempo de carregamento inferior a 2 segundos em conexões estáveis. | Desempenho | Alta | `H36a`, `H35a` |
| `RNF-204` | O aplicativo móvel deve armazenar localmente e de forma criptografada os dados e o código QR dos ingressos ativos, permitindo sua exibição mesmo sem conectividade com a internet. | Disponibilidade | Alta | `H38a`, `H35a` |
| `RNF-205` | O sistema deve possuir tolerância a falhas na integração com o gateway financeiro, utilizando mecanismos de timeout, retentativas e processamento assíncrono para tratar instabilidades. | Resiliência | Alta | `H35a`, `H36a` |
| `RNF-206` | O sistema deve garantir a proteção dos dados pessoais utilizando comunicação segura via HTTPS/TLS, criptografia de dados em repouso e hashing forte para o armazenamento de senhas (ex: BCrypt). | Segurança | Alta | `H35a`, `H36a` |

## 2.2. diagrama de casos de uso.
<img width="1051" height="1468" alt="Diagrama PassFlow" src="https://github.com/user-attachments/assets/2cf33b9b-2bd1-4583-8b68-7024c3961bbd" />

---

# 3. Catálogo de Serviços Web

O Pass Flow funciona com uma arquitetura de microsserviços, dividindo o sistema em partes independentes. Cada serviço cuida de uma área específica e possui o seu próprio banco de dados, o que evita lentidão e falhas na hora da venda. Eles se comunicam pela internet usando conexões diretas para respostas imediatas e filas de mensagens para tarefas em segundo plano.

A tabela abaixo detalha as funções de cada parte do sistema e a meta de tempo de funcionamento contínuo (SLA) esperada para o período de um ano.

| Microsserviço | Canal de Comunicação | Nível de Serviço (SLA) Esperado | Mecanismo de Monitoramento | Responsável |
| :--- | :---: | :---: | :--- | :---: |
| **API Gateway (Entrada Principal)** | HTTPS / JSON | 99.99% de tempo no ar | Análise de desempenho das rotas | Arthur Gomes Chagas, Gustavo Gomes Pereira Herreira e 	Luísa Helena Reis Guimarães |
| **Serviço de Identidade (Autenticação)** | HTTPS / JSON | 99.9% de tempo no ar e recuperação rápida | Registros de segurança e falhas de login | 	Ana Beatriz Rodrigues de Araújo, Érico Augusto Silva e Souza e Symon Silva Lima |
| **Catálogo de Eventos e Busca** | HTTPS / JSON | 99.9% de tempo no ar e resposta em menos de 1 segundo | Medição do tempo de resposta nas pesquisas | Ana Beatriz Rodrigues de Araújo e Luísa Helena Reis Guimarães |
| **Serviço de Reservas e Estoque** | HTTPS / JSON | 99.99% de tempo no ar com exatidão matemática | Alertas de travamento no banco de dados | Gustavo Gomes Pereira Herreira e Symon Silva Lima |
| **Serviço de Vendas e Pagamentos** | Mensageria e Webhooks | 99.9% de tempo no ar e confirmação rápida | Alertas de atraso e mensagens com erro | Arthur Gomes Chagas e Érico Augusto Silva e Souza |
---

# 4. Arquitetura da Solução

O PassFlow implementa uma arquitetura distribuída cliente-servidor com API Gateway e cinco microsserviços NestJS/TypeScript, organizados em um monorepo. Cada serviço executa em um processo próprio e possui sua base lógica MongoDB, acessada por Mongoose. Os serviços trocam requisições HTTP/JSON e eventos assíncronos pelo RabbitMQ.

Esta é a arquitetura implementada em [src/backend](../src/backend/), que substitui o planejamento inicial de uma aplicação modular única com banco relacional. A estrutura inicial foi entregue por **Érico Augusto Silva e Souza (`Erico-AS`)** no [commit 7308a6a](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/commit/7308a6a78700e25f03fc2b43e5a33eedc1a1b597), com complementações posteriores da equipe.

## 4.1. Diagrama de Arquitetura

```mermaid
flowchart TD
    Web["Web — Next.js, React e TypeScript (planejado)"]
    Mobile["Mobile — React Native, Expo e TypeScript"]
    Gateway["API Gateway — porta 3000"]
    Identity["identity-service — porta 3001"]
    Catalog["catalog-service — porta 3002"]
    Inventory["inventory-service — porta 3003"]
    Orders["orders-service — porta 3004"]
    Tickets["tickets-service — porta 3005"]
    IdentityDB[("MongoDB: identity_db")]
    CatalogDB[("MongoDB: catalog_db")]
    InventoryDB[("MongoDB: inventory_db")]
    OrdersDB[("MongoDB: orders_db")]
    TicketsDB[("MongoDB: tickets_db")]
    Queue["RabbitMQ — eventos assíncronos"]
    Payment["Stripe — pagamento e webhook"]
    Email["EmailJS — envio de e-mails"]

    Web -->|"HTTP/JSON local; HTTPS em produção"| Gateway
    Mobile -->|"HTTP/JSON local; HTTPS em produção"| Gateway
    Gateway --> Identity
    Gateway --> Catalog
    Gateway --> Inventory
    Gateway --> Orders
    Gateway --> Tickets
    Identity --> IdentityDB
    Catalog --> CatalogDB
    Inventory --> InventoryDB
    Orders --> OrdersDB
    Tickets --> TicketsDB
    Catalog -->|"event.published"| Queue
    Orders -->|"order.paid / order.cancelled"| Queue
    Inventory -->|"reservation.expired"| Queue
    Queue --> Identity
    Queue --> Inventory
    Queue --> Orders
    Queue --> Tickets
    Orders -->|"Criação de checkout"| Payment
    Payment -->|"Webhook assinado"| Orders
    Identity -->|"Recuperação de senha e notificações"| Email
```

O diagrama resume os eventos centrais da compra; outros eventos de notificação estão definidos nos [contratos compartilhados](../src/backend/libs/common/src/messaging/events.ts). Os bancos representados são bases lógicas separadas e podem compartilhar uma instância MongoDB. No desenvolvimento compartilhado, o prefixo `DEV_PREFIX` isola bancos e filas por integrante.

### Componentes da solução

| Componente | Tecnologia | Responsabilidade |
| :--- | :--- | :--- |
| Aplicação Web | Next.js 16 (App Router), React, TypeScript, axios, react-hook-form e zod | Catálogo, compra e gestão do organizador; entrega de RF-101/RF-102/RF-103 implementada |
| Aplicativo móvel | React Native, Expo e TypeScript | Ingressos e operação da portaria; entrega de RF-117/RF-118 implementada |
| API Gateway | NestJS e TypeScript | Entrada dos clientes, roteamento, autenticação na borda, CORS, saúde e agregação de dashboard |
| Microsserviços | NestJS e TypeScript | Regras de identidade, catálogo, estoque, pedidos e ingressos |
| Persistência | MongoDB e Mongoose | Uma base lógica por serviço, com schemas e índices |
| Mensageria | RabbitMQ | Comunicação assíncrona entre serviços |
| Pagamento | Stripe | Checkout e confirmação por webhook |
| E-mail | EmailJS | Link de redefinição de senha e notificações por e-mail |

## 4.2. Organização do backend

O monorepo mantém seis aplicações em `src/backend/apps/`: gateway e cinco serviços. A biblioteca `src/backend/libs/common/` reúne guards, decorators, inicialização, validação, tratamento de erros e contratos de mensagens.

| Aplicação | Porta local | Responsabilidade |
| :--- | :---: | :--- |
| `api-gateway` | 3000 | Roteamento público sob `/api/v1` e agregação de respostas. |
| `identity-service` | 3001 | Cadastro, login, perfil, recuperação de senha, exclusão de conta e gestão de permissões de Administrador/Bloqueio de perfis suspeitos. |
| `catalog-service` | 3002 | Eventos, setores, assentos, publicação e busca. |
| `inventory-service` | 3003 | Disponibilidade, bloqueios, reservas e expiração. |
| `orders-service` | 3004 | Pedidos, pagamentos, reembolso e análise/cancelamento de transações fraudulentas pelo Administrador. |
| `tickets-service` | 3005 | Emissão, carteira, transferência e validação de ingressos. |

As portas e prefixos constam na [tabela de roteamento](../src/backend/apps/api-gateway/src/routes.ts). Os serviços usam referências por IDs entre bases; não há chaves estrangeiras nem uma transação global entre serviços. Os contratos e detalhes de persistência estão em [backend-apis.md](backend-apis.md).

## 4.3. Fluxos principais

### Compra de ingresso

1. O cliente consulta os eventos pelo gateway, que encaminha ao catálogo.
2. A publicação de um evento produz `event.published`; o estoque consome a mensagem e cria a disponibilidade.
3. O cliente solicita uma reserva; o inventory verifica capacidade e bloqueia vagas ou assentos.
4. O orders cria o pedido e o checkout no Stripe.
5. O webhook assinado confirma o pagamento e o orders publica `order.paid`.
6. Os consumidores confirmam a reserva, emitem ingressos e processam a notificação.
7. Reservas vencidas são expiradas; `reservation.expired` permite cancelar o pedido pendente e liberar disponibilidade.

A comunicação por eventos tem consistência eventual: a atualização dos consumidores pode ocorrer depois da resposta HTTP do produtor.

### Consulta e validação

1. O cliente consulta a carteira pelo gateway e apresenta o código do ingresso.
2. O operador seleciona o evento no aplicativo e lê o QR ou digita o código.
3. O aplicativo envia `POST /api/v1/tickets/validate` pelo gateway ao tickets.
4. O serviço registra o primeiro uso por atualização atômica e devolve liberação ou recusa.
5. Sem conexão, o aplicativo apresenta erro e não autoriza entrada offline.

## 4.4. Concorrência e segurança

O estoque por setor usa atualização atômica condicional no MongoDB, respeitando capacidade, reservas e vendas. Assentos marcados usam índice único para impedir bloqueios duplicados; em caso de falha no bloqueio, o código compensa a contagem reservada. A portaria usa atualização atômica condicionada ao status válido. Esses mecanismos não constituem uma transação global entre bancos ou serviços.

Consumidores e emissão de ingressos usam mecanismos de idempotência para tratar repetições. A comprovação de concorrência e dos fluxos completos em banco e fila reais depende dos testes de integração descritos no [roteiro de testes](../src/backend/ROTEIRO-DE-TESTES.md).

* Autenticação JWT e restrição por perfil no gateway e nos serviços.
* Limite de tentativas no login e na recuperação de senha, por IP e por e-mail (429 ao exceder).
* Encerramento de sessões: trocar ou redefinir a senha e excluir a conta invalidam os tokens já emitidos; o gateway barra esses tokens em todos os serviços em até 30 segundos.
* Senhas armazenadas como hash; configurações sensíveis em variáveis de ambiente.
* Validação de DTOs e tratamento padronizado de erros.
* Pagamentos externos, sem persistir dados completos de cartão.
* HTTP no ambiente local; HTTPS deve ser configurado na implantação de produção.
* Inicialização HTTP antes da conexão dos consumidores RabbitMQ: uma falha na fila permite tentativas de reconexão, mas impede concluir os fluxos que dependem de eventos.

## 4.5. Tecnologias e hospedagem

| Camada | Tecnologia | Situação |
| :--- | :--- | :--- |
| Frontend Web | Next.js, React e TypeScript | Planejado |
| Frontend móvel | React Native, Expo e TypeScript | Base e portaria implementadas |
| Backend | Monorepo NestJS/TypeScript com gateway e microsserviços | Implementado |
| Persistência | MongoDB com Mongoose, uma base por serviço | Implementado |
| Comunicação | HTTP/JSON e RabbitMQ | Implementado; HTTPS depende da implantação |
| Pagamento | Stripe Checkout e webhook | Integração implementada; execução depende das configurações |
| Ambiente compartilhado de desenvolvimento | MongoDB Atlas e CloudAMQP | Caminho descrito no manual |
| Ambiente local | Docker ou Podman | Compose disponível para banco/fila ou toda a stack |
| Hospedagem de produção | A definir | Sem comprovação de deploy em produção nesta seção |

O [manual backend](../src/backend/README.md) descreve a execução dos serviços com Node.js e banco/fila externos ou locais. O [Compose](../src/backend/docker-compose.yml) e o [Dockerfile](../src/backend/Dockerfile) permitem a execução em contêineres. A existência dessa configuração não comprova execução de ponta a ponta; resultados devem ser registrados no roteiro de testes.

---

# 5. Gerenciamento do Projeto

## 5.1. Estratégia de gerenciamento

O projeto será desenvolvido de forma incremental nas cinco etapas da disciplina. O GitHub será a base oficial para guardar a documentação, o código, as tarefas, os pedidos de alteração e o histórico de autoria. Cada entrega deve ter um responsável claro, um prazo definido, um critério de aceite e as devidas provas no repositório.

O fluxo de trabalho padrão será:

1. criar ou selecionar uma tarefa vinculada à etapa atual;
2. registrar o escopo, o responsável e o critério de aceite;
3. desenvolver a alteração em uma ramificação (branch) própria;
4. abrir um pedido de alteração (pull request) com a descrição e as evidências;
5. realizar a revisão por pelo menos outro integrante da equipe;
6. integrar a alteração e atualizar o status da tarefa.

Decisões que mudam a arquitetura, a segurança ou os custos do projeto devem ser registradas neste documento antes de irem para o código. Mudanças no escopo serão avaliadas pelo impacto que causam no prazo e na qualidade.

## 5.2. Planejamento de pessoal e responsabilidades

| Integrante | Responsabilidades na Etapa 1 | Participação Transversal |
| :--- | :--- | :--- |
| **Ana Beatriz Rodrigues de Araújo** | Problema e histórias de usuários | Validar os fluxos sob a visão de quem usa o sistema. |
| **Arthur Gomes Chagas** | Objetivos e justificativa | Validar o valor de negócio e o escopo do projeto. |
| **Érico Augusto** | Arquitetura distribuída e gestão | Cuidar da integração entre as frentes, riscos e cronograma. |
| **Gustavo Gomes Pereira Herreira** | Público-alvo e personas | Validar a usabilidade e as necessidades dos perfis. |
| **Luísa Helena Reis Guimarães** | Introdução e casos de uso | Garantir a consistência e a organização da documentação. |
| **Symon Silva Lima** | Requisitos e arquitetura distribuída | Consolidar os requisitos técnicos junto com todo o grupo. |

A responsabilidade pelos requisitos é compartilhada: Symon organiza o conteúdo, mas cada integrante deve verificar se os requisitos atendem corretamente aos seus fluxos e entregáveis.

## 5.3. Cronograma de execução

| Período | Etapa | Resultado Esperado | Marco de Controle |
| :---: | :--- | :--- | :--- |
| Semanas 1 e 2 | Organização | Tema, equipe, canais e divisão inicial de tarefas | Escopo preliminar aprovado. |
| Semanas 3 e 4 | Etapa 1 | Contexto, requisitos e arquitetura inicial | Documentação revisada pelo grupo. |
| Semanas 5 a 9 | Etapa 2 | APIs, banco de dados e testes | Contratos e serviços funcionando. |
| Semanas 10 a 13 | Etapa 3 | Tela Web e testes | Fluxos web integrados às APIs. |
| Semanas 14 a 17 | Etapa 4 | Aplicativo móvel e testes | Fluxos mobile integrados às APIs. |
| Semana 18 | Etapa 5 | Consolidação final | Demonstração final e documentação pronta. |

Dentro de cada etapa, o acompanhamento será feito semanalmente. Itens travados devem indicar o motivo e o responsável por resolver o impedimento. Uma etapa só é dada como encerrada quando a documentação, o código, os testes e as evidências estiverem corretos.

## 5.4. Controle de riscos

| Risco | Probabilidade | Impacto | Ação de Prevenção / Resposta |
| :--- | :---: | :---: | :--- |
| **Requisitos tardios ou conflitantes** | Alta | Alto | Fazer uma revisão coletiva antes de fechar contratos e arquitetura. |
| **Venda duplicada por concorrência** | Média | Crítico | Usar reserva atômica no banco, tempo limite de expiração e testes de carga. |
| **Falha ou repetição no pagamento** | Média | Alto | Usar webhook seguro, garantir operações repetidas sem erro e retentativas. |
| **Atraso entre frentes dependentes** | Média | Alto | Definir contratos de API com antecedência, usar simuladores e reuniões semanais. |
| **Queda ou limite na camada gratuita** | Média | Médio | Manter o projeto rodando em contêineres locais como alternativa documentada. |
| **Baixo controle das contribuições** | Média | Médio | Exigir tarefas, ramificações, pedidos de alteração e histórico identificado. |
| **Vazamento de dados ou senhas** | Baixa | Crítico | Usar variáveis de ambiente, revisar o código e nunca enviar chaves para o Git. |

## 5.5. Critérios de acompanhamento

O grupo acompanhará semanalmente os seguintes pontos:

* porcentagem de tarefas concluídas em cada etapa;
* quantidade de itens travados e o tempo de espera;
* pedidos de alteração aguardando aprovação;
* requisitos cobertos pelos casos de uso, pelo código e pelos testes;
* resultados dos testes automatizados;
* riscos que continuam abertos e as ações para resolvê-los;
* custos aprovados em comparação com o orçamento planejado.

---

# 5. Especificação de Contratos de APIs

*(Esta seção atende diretamente à rubrica **H36a**)*

Definição formal dos endpoints chaves de comunicação usados pela Web e pelo aplicativo móvel. Todas as rotas passam pelo API Gateway (`http://localhost:3000/api/v1` em desenvolvimento). O detalhamento completo, com todos os códigos de erro, está na [seção 3 do backend-apis.md](backend-apis.md#3-especificacao-avancada-de-endpoints).

### RF-101: Cadastro de Usuário (`/api/v1/auth/register`)
- **Método**: `POST` (público)
- **Payload de Requisição**:
  ```json
  {
    "name": "Mariana Lopes",
    "email": "mariana@email.com",
    "password": "senhaForte123",
    "role": "organizer",
    "document": "11144477735"
  }
  ```
  `role` é opcional: `customer` (padrão) ou `organizer`. Contas de portaria e bilheteria são criadas por um administrador em `POST /api/v1/users`. `document` é o CPF/CNPJ (aceito com ou sem máscara, gravado só com dígitos): obrigatório para o organizador, que recebe o repasse das vendas, e opcional para o cliente.
- **Resposta Sucesso (`201 Created`)**:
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
- **Erros**: `400` (dados inválidos) · `409` (e-mail já cadastrado).

### RF-102: Login (`/api/v1/auth/login`)
- **Método**: `POST` (público)
- **Payload de Requisição**:
  ```json
  {
    "email": "mariana@email.com",
    "password": "senhaForte123"
  }
  ```
- **Resposta Sucesso (`200 OK`)**: mesmo formato do cadastro, com um `Set-Cookie: passflow_session` (`HttpOnly`, `SameSite=Lax`) junto. O aplicativo móvel usa o `accessToken` do corpo em `Authorization: Bearer <token>`; o cliente web usa o cookie, que o navegador reenvia sozinho e o JavaScript não consegue ler. O `role` define quais telas o usuário vê.
- **Erros**: `401` `"E-mail ou senha inválidos"` (mesma resposta para e-mail inexistente e senha errada) · `429` excesso de tentativas (10 por e-mail a cada 15 minutos ou 20 por minuto do mesmo IP).

### RF-102: Recuperação de Senha (`/api/v1/auth/forgot-password` e `/api/v1/auth/reset-password`)
- **Método**: `POST` (públicos)
- **Payload de Requisição**: `{ "email": "mariana@email.com" }` no primeiro; `{ "token": "<token do link>", "newPassword": "novaSenha123" }` no segundo.
- **Resposta Sucesso (`204 No Content`)**: o primeiro responde `204` mesmo se o e-mail não existir e, se existir, envia por e-mail um link para a tela de redefinição do front, válido por 30 minutos. O segundo troca a senha e invalida o token.
- **Erros**: `400` `"Link de redefinição inválido ou expirado"` · `429` mais de 3 pedidos de recuperação para o mesmo e-mail em 15 minutos.

### RF-102: Encerramento de Sessão (`/api/v1/auth/logout`)
- **Método**: `POST` (público)
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`204 No Content`)**: apaga o cookie de sessão do navegador. Quem guarda o token (aplicativo móvel) encerra a sessão descartando-o.

### RF-101: Perfil / Minha Conta (`/api/v1/users/me`)
- **Método**: `GET` para consultar e `PATCH` para atualizar (requer token)
- **Payload de Requisição (`PATCH`)**:
  ```json
  {
    "name": "Mariana Lopes Silva",
    "currentPassword": "senhaForte123",
    "newPassword": "outraSenha123"
  }
  ```
  Todos os campos são opcionais, mas é preciso informar ao menos um; `currentPassword` é obrigatória para trocar a senha. A troca de senha encerra todas as sessões abertas, inclusive a atual: o front deve fazer login de novo com a senha nova.
- **Resposta Sucesso (`200 OK`)**:
  ```json
  {
    "id": "6650f0c2a1b2c3d4e5f60718",
    "name": "Mariana Lopes Silva",
    "email": "mariana@email.com",
    "role": "customer",
    "document": null,
    "createdAt": "2026-10-06T14:32:00.000Z",
    "updatedAt": "2026-10-06T15:10:00.000Z"
  }
  ```
- **Erros**: `400` (`"Senha atual incorreta"` ou dados inválidos) · `401` (token ausente, expirado ou de sessão encerrada) · `404` (conta excluída).

### RF-103: Exclusão de Conta (`/api/v1/users/me`)
- **Método**: `DELETE` (requer token)
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`204 No Content`)**: os dados pessoais são anonimizados conforme a LGPD, a conta deixa de fazer login e os tokens já emitidos param de funcionar. Pedidos e ingressos antigos continuam vinculados ao `id` do usuário, sem dados pessoais.

### RF-114: Leitura de Ingresso com QR Code (`/api/v1/tickets/{id}`)
- **Método**: `GET`
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`200 OK`)**:
  ```json
  {
    "id": "60d5ecb74d6bb8928734f66a",
    "code": "a1b2c3d4e5f6g7h8",
    "eventId": "60d5eca04d6bb8928734f669",
    "status": "VALID",
    "userId": "123"
  }
  ```

### RF-115: Transferência de Titularidade (`/api/v1/tickets/{id}/transfer`)
- **Método**: `POST`
- **Payload de Requisição**:
  ```json
  {
    "recipientEmail": "amigo@email.com"
  }
  ```
- **Resposta Sucesso (`201 Created` / `200 OK`)**:
  *(O ingresso é atualizado com novo usuário e novo código, e retornado na resposta)*

### RF-116: Cancelamento e Reembolso (`/api/v1/orders/{id}/refund`)
- **Método**: `POST`
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`201 Created` / `200 OK`)**:
  *(Status do pedido alterado e reembolso processado)*

### RF-119: Dashboard e Indicadores
**Vendas por Evento:** (`/api/v1/orders/reports/events/{eventId}`)
- **Método**: `GET`
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`200 OK`)**:
  *(Agregação de vendas e faturamento do evento)*

**Ocupação do Evento:** (`/api/v1/tickets/reports/events/{eventId}`)
- **Método**: `GET`
- **Payload de Requisição**: *(vazio)*
- **Resposta Sucesso (`200 OK`)**:
  *(Indicadores de check-in, taxa de ocupação e ingressos emitidos)*

### RF-120: Registro de Token para Notificações Automáticas (`/api/v1/users/{id}/push-token`)
- **Método**: `PATCH`
- **Payload de Requisição**:
  ```json
  {
    "token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
  }
  ```
- **Resposta Sucesso (`200 OK`)**:
  *(O usuário é atualizado com o token de notificação push e retornado na resposta)*

---

### Validação de entrada na portaria — RF-117 e RF-118

**Responsável pela entrega mobile:** Érico Augusto Silva e Souza (`Erico-AS`). Referência: [branch da entrega](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/tree/feat/rf-117-118-validacao-entrada) e [commit do aplicativo](https://github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e4-proj-infra-t5-pmv-ads-2026-2-e4-proj-infra-t5-PassFlow/commit/97c8251cf238d216db5565ac8bb50bbb5e3a73f4).

O operador escolhe o evento, lê o QR Code pela câmera ou digita o código e consulta o API Gateway. O RF-117 corresponde à captura no aplicativo; o RF-118 corresponde à validação no backend e à apresentação do resultado.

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

# 6. Projeto do Frontend Web

*(Esta seção atende diretamente à rubrica **H37a**)*

A interface do sistema **PassFlow** foi projetada sob o paradigma da arquitetura responsiva e linguagem visual *Flat UI* (com a utilização de bordas finas de 1px, cantos arredondados com raio de 10px, paleta de cores neutra combinada com a identidade visual azul-marinho `#002E62` e verde-lima `#99C83A` e ausência de sombras direcionais). A aplicação divide-se em três pilares principais de navegação: **Entrada e Autenticação**, **Painel dos Clientes (B2C)** e **Painel dos Organizadores (B2B)** — atendendo aos perfis de **Cliente**, **Organizador** e **Administrador**, uma vez que o **Operador de Portaria** atua exclusivamente no ambiente móvel — tirando partido de chamadas assíncronas (AJAX/Fetch) para garantir uma navegação contínua e sem recarregamentos de página.

### 🔗 Wireframe Interativo (Figma)
O protótipo navegável de alta fidelidade com todas as interações e fluxos do sistema pode ser testado diretamente no link abaixo:
**[Acessar o Protótipo Interativo Web]([https://www.figma.com/design/69EzKAR3jHMaL3CCN3euis/PassFlow?node-id=656-8748&t=Tjan7K3ZZuKAsE6I-1](https://www.figma.com/design/69EzKAR3jHMaL3CCN3euis/PassFlow?node-id=931-3137&t=oWr5JTalqLDisZNH-1))**

---

### 6.1. Relação de Telas Principais do Sistema Web:

#### Entrada e Autenticação
- **Tela 1 - Login:** Formulário de autenticação unificado com e-mail e senha, recuperação de acesso e redirecionamento automático conforme o perfil do usuário habilitado na web (Cliente, Organizador ou Administrador).
<img width="1439" height="1024" alt="Login" src="https://github.com/user-attachments/assets/a7ed0f36-6f56-4b24-9405-5d01ee8fbd89" />
<br><br>

- **Tela 2 - Cadastro:** Fluxo de registro de novos usuários permitindo a criação de conta como Comprador (CPF) ou Organizador (CPF/CNPJ) com validação de dados cadastrais.
<img width="1439" height="1024" alt="Registo - Comprador" src="https://github.com/user-attachments/assets/b2faf9aa-60bc-4959-8e7f-ebd1e1efa9f0" />
<img width="1439" height="1024" alt="Registo - Organizador" src="https://github.com/user-attachments/assets/ec04c037-7ad2-40e0-8a82-6a33be87727e" />
<br><br>

- **Tela 3 - Descoberta (Catálogo Público):** Catálogo inicial de eventos disponível para visitantes não autenticados, com pesquisa e filtros por setor, estado e data, exibindo o banner institucional de chamada para organizadores.
<img width="1439" height="1024" alt="Catálogo de Eventos" src="https://github.com/user-attachments/assets/3172bdf1-001c-4571-add2-0d0ca32b8c04" />
<br><br>

- **Tela 4 - Landing Page B2B (Para Organizadores):** Página institucional voltada à captação de produtores de eventos, apresentando diferenciais da plataforma, ferramentas de gestão financeira, controle de portaria e chamada direta para cadastro B2B.
<img width="1440" height="1024" alt="Landing Page B2B" src="https://github.com/user-attachments/assets/c4942a52-2b5a-43ac-a1db-d0f441297be0" />
<br><br>

- **Tela 5 - Detalhes do Evento (Público):** Exibição completa das informações do evento (data, local, descrição, setores e valores) para visitantes não autenticados, solicitando login/cadastro para concluir a reserva ou compra.
<img width="1439" height="1024" alt="Visão Pública (Deslogado)" src="https://github.com/user-attachments/assets/ff35e6ea-009e-4982-9648-0491d8e229ae" />
<img width="1439" height="1024" alt="Modal - Exigir Autenticação" src="https://github.com/user-attachments/assets/817d1446-f104-461a-987d-8e60907cb9e5" />
<br><br>

#### Painel do Cliente (B2C)
- **Tela 6 - Descoberta (Comprador):** Catálogo personalizado para clientes autenticados (`role: customer`), exibindo apenas eventos a partir da data atual, com filtros dinâmicos e ocultação do banner promocional de organizadores.
<img width="1439" height="1024" alt="Home - Comprador" src="https://github.com/user-attachments/assets/825de78f-9057-4b54-96ac-598203c05823" />
<br><br>

- **Tela 7 - Detalhes do Evento (Comprador):** Informações detalhadas do evento, visualização de setores/mapa e seleção de ingressos com fluxo direto para reserva e checkout do comprador autenticado.
<img width="1439" height="1024" alt="Setor Único" src="https://github.com/user-attachments/assets/2154bde1-15c9-41f8-92d9-52c014a68fa6" />
<img width="1439" height="1024" alt="Revisão - Setor Único" src="https://github.com/user-attachments/assets/ea328acd-a6d3-45c6-b952-3c5e857fc053" />
<img width="1439" height="1024" alt="Modal - Processando Stripe (Setor Unico)" src="https://github.com/user-attachments/assets/6b74fd8e-5fe6-46aa-8719-64d39d1288b0" />
<br><br>

- **Tela 8 - Meus Ingressos (Carteira Digital):** Carteira digital com os códigos QR para entrada nos eventos e opção de transferir ingressos para terceiros via e-mail.
<img width="2878" height="2048" alt="Próximos Eventos" src="https://github.com/user-attachments/assets/1b6ab059-88ce-410e-9a88-792173d5b91d" />
<br><br>

- **Tela 9 - Perfil do Cliente:** Gestão de dados cadastrais, segurança da conta e opção de exclusão definitiva de dados (LGPD).
<img width="1439" height="1024" alt="Meu Perfil (Comprador)" src="https://github.com/user-attachments/assets/2d7ab2c0-b7b4-4666-83bd-ca7b50b6fbca" />
<br><br>

#### Painel do Organizador (B2B) e Segurança
- **Tela 10 - Visão Geral (Dashboard):** Resumo em tempo real com gráficos de vendas, indicadores de desempenho e atalhos para eventos ativos.
<img width="1439" height="1024" alt="Visão Geral" src="https://github.com/user-attachments/assets/0068ea9f-8b25-49e9-aa1e-bc8e373e7540" />
<br><br>

- **Tela 11 - Gestão de Eventos:** Administrar eventos (Informações, Localização, Mapa de Assentos, Bilheteria e Publicação) e passo a passo em 5 etapas para criar.
<img width="1439" height="1024" alt="Gestão de Eventos" src="https://github.com/user-attachments/assets/1b5632f0-617e-49b6-bf4d-7ecfcfc85cd8" />
<br><br>

- **Tela 12 - Gestão de Vendas:** Acompanhamento de transações, filtros de pagamentos, status de pedidos e exportação de dados (CSV/PDF).
<img width="1450" height="1044" alt="Vendas" src="https://github.com/user-attachments/assets/0c10c33b-76a5-4136-944e-8008f1ae48d3" />
<br><br>

- **Tela 13 - Relatórios Financeiros e Operacionais:** Métricas consolidadas de receitas, taxas, lucros líquidos e gráficos por métodos de pagamento.
<img width="1439" height="1024" alt="Relatórios Financeiros e Operacionais" src="https://github.com/user-attachments/assets/de1118ca-3128-4db5-b788-79bbd19091c7" />
<br><br>

- **Tela 14 - Gestão de Portaria e Acessos:** Acompanhamento administrativo de acessos e monitoramento da lotação em tempo real pelo Organizador/Administrador (complementando a validação operacional realizada em campo pelo Operador de Portaria no aplicativo móvel).
<img width="1439" height="1024" alt="Gestão de Portaria e Acessos" src="https://github.com/user-attachments/assets/0e71c6f3-fe36-42af-80e4-8e6b4b448cef" />
<br><br>

- **Tela 15 - Configurações da Conta:** Integração da conta com o Stripe Connect para habilitação de repasses automáticos e gestão de permissões da equipe operacional (incluindo o cadastro e vinculação de Administradores, Organizadores e Operadores de Portaria para acesso ao aplicativo móvel).
<img width="1439" height="1024" alt="Configurações da Conta" src="https://github.com/user-attachments/assets/0f41c45e-8fe2-4363-bf9a-11a906be54aa" />
<br><br>

- **Tela 16 - Perfil do Organizador:** Edição de dados pessoais, senha e opção de exclusão definitiva de dados (LGPD).
<img width="1439" height="1024" alt="Meu Perfil (Organizador)" src="https://github.com/user-attachments/assets/0f45c688-2e10-4080-8cd0-11e37e07e7d5" />
<br><br>

- **Tela 17 - Segurança e Antifraude (Administrador - RF-121):** Monitoramento de riscos e cancelamento automático de ingressos via integração (Webhook) com o gateway de pagamento (Stripe) em casos de fraude ou *chargeback*.

---

### 6.2. Wireframes Web e Integração com a API:

*(Esta seção atende diretamente à rubrica **H37a**)*

As interações de leitura e escrita ocorrem em segundo plano (RESTful/JSON) para otimizar a experiência do usuário:

| TELA / COMPONENTE | MÉTODO | ENDPOINT API | COMPORTAMENTO |
| :--- | :--- | :--- | :--- |
| **Visão Geral** | `GET` | `/api/v1/dashboard` | Atualiza métricas instantaneamente |
| **Gestão de Vendas** | `GET` | `/api/v1/sales` | Filtra vendas e transações |
| **Wizard - Local** | `GET` | `/api/v1/cep/{cep}` | Preenche o endereço automaticamente |
| **Wizard - Mapeamento** | `POST` | `/api/v1/events/map` | Renderiza assentos do local |
| **Portaria e Acessos** | `POST` | `/api/v1/checkin` | Valida ingressos na entrada |
| **Perfil Organizador** | `PUT` | `/api/v1/organizer/me` | Atualiza dados do usuário |
| **Detalhes do Evento** | `POST` | `/api/v1/cart/reserve` | Reserva temporária do ingresso |
| **Meus Ingressos** | `POST` | `/api/v1/tickets/transf` | Transfere ingresso via e-mail |
| **Admin Antifraude** | `POST` | `/api/v1/admin/block` | Bloqueia contas e fraudes |

#### Detalhamento Operacional das Telas

- **Dashboard e Relatórios:** Os gráficos e métricas atualizam-se ao mudar os filtros, sem recarregar a estrutura da página.
- **Criação de Eventos (Wizard):** O CEP preenche o endereço de forma automática e os dados são salvos como rascunho a cada avanço de etapa.
- **Portaria e Controle de Acesso:** Monitoramento administrativo da ocupação e conferência de acessos pelo Organizador/Administrador, integrado às leituras realizadas pelo Operador de Portaria no app móvel.
- **Carteira e Transferência de Ingressos:** Abertura do QR Code dinâmico e envio de ingressos da carteira para terceiros.

---

# 7. Projeto do Frontend Móvel

*(Esta seção atende diretamente à rubrica **H38a**)*

O frontend móvel do **PassFlow** foi projetado com foco na ergonomia de uso em dispositivos móveis, priorizando alcance confortável com uma mão, alvos de toque amplos, fluxos objetivos e retorno visual e tátil imediato nas operações de campo. A arquitetura de navegação divide-se entre **Entrada e Autenticação**, **Painel do Cliente** e **Painel do Organizador** (contemplando os perfis de **Operador de Portaria** — cujo acesso ao sistema é exclusivo via aplicativo móvel —, **Organizador** e **Administrador**). Embora **Organizador** e **Administrador** também possuam acesso ao scanner de validação, os fluxos de ativação e leitura do scanner foram concentrados no perfil de **Operador de Portaria** por ser o usuário de maior recorrência nessa atividade.

### 🔗 Wireframe Interativo Móvel (Figma)
O protótipo móvel está hospedado no mesmo projeto do Figma da versão web, organizado em seções e fluxos de apresentação separados por perfil e módulo:
**[Acessar o Protótipo Interativo Móvel](https://www.figma.com/design/69EzKAR3jHMaL3CCN3euis/PassFlow?node-id=1357-23246&t=oWr5JTalqLDisZNH-1)**

---

### 7.1. Relação de Telas e Fluxograma de Navegação (Navegabilidade):

#### Entrada e Autenticação
- **Tela 1 - Login:** Formulário nativo de autenticação com e-mail e senha, opção de recuperação de acesso e redirecionamento automático conforme o perfil do usuário (Cliente, Operador de Portaria, Organizador ou Administrador).
<img width="412" height="917" alt="Login" src="https://github.com/user-attachments/assets/6f16bc01-1b71-4af5-863c-389325df92fe" />
<br><br>

- **Tela 2 - Cadastro:** Fluxo de registro de novos usuários adaptado para telas móveis, permitindo a criação de conta como Comprador (CPF) ou Organizador (CPF/CNPJ) com validação de campos nativos.
<img width="412" height="917" alt="Registo - Comprador" src="https://github.com/user-attachments/assets/1665c3e4-9f82-45f5-bafd-bbe5c7c03dc2" />
<img width="412" height="917" alt="Registo - Organizador" src="https://github.com/user-attachments/assets/712087de-7871-42a8-91f5-c9ea7c0656fe" />
<br><br>

- **Tela 3 - Descoberta (Catálogo Público):** Listagem interativa inicial de eventos disponíveis para usuários não autenticados, com barra de pesquisa e filtros rápidos por categoria, data e localização.
<img width="412" height="917" alt="Visão Pública" src="https://github.com/user-attachments/assets/224975fc-aa32-409d-9b97-29c60de7983c" />
<br><br>

- **Tela 4 - Detalhes do Evento (Público):** Exibição completa das informações do evento (data, local, descrição, setores e valores) para visitantes, direcionando para o fluxo de login/cadastro ao tentar iniciar a compra.
<img width="412" height="917" alt="Visão Pública" src="https://github.com/user-attachments/assets/a9c8d8d9-cd9c-4d71-8eb1-56b111adc43e" />
<img width="412" height="917" alt="Modal - Exigir Autenticação" src="https://github.com/user-attachments/assets/989f9115-19f3-4ab2-86c9-17ade1b11166" />
<br><br>

#### Painel do Cliente (B2C)
- **Tela 5 - Descoberta (Comprador):** Catálogo personalizado para o cliente autenticado, exibindo eventos ativos a partir da data atual com filtros dinâmicos e acesso rápido aos destaques.
<img width="412" height="917" alt="Home - Comprador" src="https://github.com/user-attachments/assets/30085445-d42a-413f-a0c7-46a547583a8a" />
<br><br>

- **Tela 6 - Detalhes do Evento (Comprador):** Seleção de setores, lotes e quantidade de ingressos diretamente pelo dispositivo móvel, conduzindo o comprador autenticado para o checkout.
<img width="412" height="917" alt="Setor Único" src="https://github.com/user-attachments/assets/083c8dab-47f2-48a5-822b-4b8bf51f1c22" />
<img width="412" height="917" alt="Revisão - Setor único" src="https://github.com/user-attachments/assets/9cb116e4-bb7e-4f8d-b138-a290b7dade7c" />
<img width="412" height="917" alt="Modal - Processando Stripe (Setor Unico)" src="https://github.com/user-attachments/assets/58f03dbe-7e3d-47e7-b14a-d8827c7edcfc" />
<br><br>

- **Tela 7 - Meus Ingressos (Carteira Digital):** Carteira mobile com acesso rápido aos ingressos adquiridos, exibição do QR Code em alta nitidez para validação na entrada e opção de transferência.
<img width="412" height="917" alt="Próximos Eventos" src="https://github.com/user-attachments/assets/dea9f963-9913-4d06-ac52-cabfd53d5423" />
<br><br>

- **Tela 8 - Perfil e Definições de Conta (Comprador):** Gerenciamento de dados pessoais, segurança da conta e opção de exclusão definitiva de dados (LGPD).
<img width="412" height="917" alt="Meu Perfil (Comprador)" src="https://github.com/user-attachments/assets/c9258cdd-e7ed-4fed-adf3-b254eb05d200" />
<img width="412" height="917" alt="Dados da Conta e Segurança" src="https://github.com/user-attachments/assets/0e59c670-0be4-4566-a7b8-9d3f21a2f9a8" />
<br><br>

#### Painel do Organizador (Operador de Portaria, Organizador e Administrador)
- **Tela 9 - Visão Geral e Eventos:** Painel resumido com indicadores operacionais, listagem de eventos ativos e atalhos rápidos para gestão (com visão focada nos eventos escalados para o Operador de Portaria).
<img width="412" height="917" alt="Visão Geral-Admin e Organizador" src="https://github.com/user-attachments/assets/06396786-2ef3-4acf-98cd-3e793322a01d" />
<img width="412" height="917" alt="Visão Geral-Operador de Portaria" src="https://github.com/user-attachments/assets/d6f0b475-2245-4964-b7f8-9021d74a2dda" />
<br><br>

- **Tela 10 - Gestão de Vendas Simplificada:** Acompanhamento móvel das vendas e transações em tempo real (disponível exclusivamente para Organizador e Administrador).
<img width="412" height="917" alt="Eventos" src="https://github.com/user-attachments/assets/d3360e3c-5071-4bea-90df-13d9029d2ba6" />
<img width="412" height="917" alt="Detalhes" src="https://github.com/user-attachments/assets/401a00f3-f55d-4b22-b60f-7c96513de81c" />
<br><br>

- **Tela 11 - Gestão de Portaria e Acessos (Scanner):** Tela operacional com ativação da câmera para leitura de QR Code, alternativa de digitação manual de código, contadores de acesso e feedback visual/tátil de validação.
<img width="412" height="917" alt="Scanner" src="https://github.com/user-attachments/assets/9db57e06-7dbe-47b4-9fd3-4e8a25f934ee" />
<img width="412" height="917" alt="Participantes" src="https://github.com/user-attachments/assets/ed7891a8-72ec-4b06-8808-895fa47f3e3d" />
<br><br>

- **Tela 12 - Perfil e Definições de Conta (Equipe e Gestão):** Gerenciamento de perfil e parâmetros específicos de Operador de Portaria, Organizador e Administrador.
<img width="412" height="917" alt="Meu Perfil - Admin" src="https://github.com/user-attachments/assets/1fc5e15e-37d5-475a-8993-0a33b1e6af67" />
<img width="412" height="917" alt="Meu Perfil - Operador" src="https://github.com/user-attachments/assets/333f7337-2907-4f93-8260-0c5052b33852" />
<img width="412" height="917" alt="Meu Perfil - Organizador" src="https://github.com/user-attachments/assets/5b03c72c-083f-4971-ac84-37a0ac977bfc" />
<br><br>

---

### 7.2. Ergonomia, Usabilidade e Comportamentos Móveis:

- **Usabilidade focada em uma mão:** Botões de ação principal, controles de leitura do scanner e confirmações posicionados na zona de alcance do polegar, reduzindo deslocamentos na tela durante o uso contínuo.
- **Navegação e transições:** Alternância direta entre seções principais por meio de navegação em pilha e guias/menus contextuais, utilizando modais e cartões de feedback visual (confirmação em verde e alerta/erro em vermelho) para resposta rápida sem perda de contexto.
- **Operação em campo (Portaria):** Leitura ágil via câmera com suporte a lanterna, fallback para digitação manual e resposta imediata (visual e tátil) para evitar filas na entrada dos eventos, garantindo autonomia total ao Operador de Portaria no dispositivo móvel.

---

# 8. Referências Acadêmicas e de Engenharia

1. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Projeto de Software*. Belo Horizonte: PUC Minas, [s.d.].
2. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Arquitetura de Software Distribuída*. Belo Horizonte: PUC Minas, [s.d.].
3. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: APIs e Web Services*. Belo Horizonte: PUC Minas, [s.d.].
4. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Cloud Computing*. Belo Horizonte: PUC Minas, [s.d.].
5. **PONTIFÍCIA UNIVERSIDADE CATÓLICA DE MINAS GERAIS (PUC Minas)**. *Microfundamento: Teste de Software*. Belo Horizonte: PUC Minas, [s.d.].
6. **SOMMERVILLE, Ian**. *Engenharia de Software*. 10. ed. São Paulo: Pearson, 2011.
7. **COULOURIS, George et al**. *Sistemas Distribuídos: conceitos e projeto*. 5. ed. Porto Alegre: Bookman, 2013.
8. **FIELDING, Roy Thomas**. *Architectural Styles and the Design of Network-based Software Architectures*. Dissertação (Doutorado) - University of California, Irvine, 2000.
