# Comprovações de teste — Portaria (RF-117/RF-118)

**Responsável:** Érico Augusto Silva e Souza (`Erico-AS`).
**Execução desta revisão:** 23/11/2026. Base: main `4eaa585`.

## Escopo e resultado

A rota atual é `/painel/portaria`. O endereço `/portaria` redireciona para ela. A Portaria possui cabeçalho e navegação próprios, com o arquivo oficial da marca e os tokens da identidade visual já incorporados pela equipe. O layout original do painel permanece nas demais rotas. Operadores validam ingressos; organizadores e administradores da organização recebem orientação e atalhos para as telas existentes. “Gerenciar equipe” aponta para `/painel/configuracoes`.

Referência visual: [Wireframes na paleta — Gestão de Portaria e Acessos](https://www.figma.com/design/69EzKAR3jHMaL3CCN3euis/PassFlow?node-id=1077-8109).

## 1. Testes automatizados

| Verificação | Resultado | Evidência |
| :--- | :--- | :--- |
| Site completo | 185 testes aprovados em 36 suítes | [Resumo](img/portaria/testes-automatizados.json) |
| Portaria | 41 testes aprovados em 6 suítes | [Arquivos de teste](../src/frontend/src/app/painel/portaria/__tests__) |
| Layout integrado | Cabeçalho único, marca oficial, navegação por perfil, saída, isolamento das outras rotas e redirecionamento legado | [PortariaShell.test.tsx](../src/frontend/src/app/painel/portaria/__tests__/PortariaShell.test.tsx) |
| Perfil gerencial | Atalho para Configurações; nenhuma validação de ingresso | [GatePage.test.tsx](../src/frontend/src/app/painel/portaria/__tests__/GatePage.test.tsx) |
| Catálogo | Contrato paginado, segunda página, falhas e respostas incompletas | [Adaptador](../src/frontend/src/app/painel/portaria/gate-events.api.ts) e testes |
| Câmera | Permissão recusada, leitura pausada e encerramento do stream | [QrCamera.test.tsx](../src/frontend/src/app/painel/portaria/__tests__/QrCamera.test.tsx) |
| Build e TypeScript | Compilação de produção e verificação de tipos aprovadas | Execução local; as rotas atual e legada constam no build |

Os testes usam dependências simuladas. A contagem anterior de 155 testes/28 suítes correspondia à revisão de 07/11 e não é o resultado da main atual. O build precisou de repetição após um aviso de segurança emitido pela versão de Next.js já presente na base; a segunda execução terminou com código zero. A atualização dessa dependência não faz parte deste ajuste da Portaria.

## 2. Comprovações no navegador

Servidor Next.js local em 3103 e [fixture HTTP isolada](../src/frontend/src/app/painel/portaria/__fixtures__/server.cjs) em 3203. **API e câmera simuladas; esta rodada não usa MongoDB.** Capturas de celular representam largura emulada no navegador, não um aparelho físico.

| Caso | Resultado observado | Evidência |
| :--- | :--- | :--- |
| Entrada válida | Entrada liberada e histórico atualizado | [Desktop](img/portaria/identidade-entrada-desktop.png) |
| Reutilização | Ingresso já utilizado; bloqueio e duplicidade incrementados | [Mobile](img/portaria/identidade-duplicidade-mobile.png) |
| Responsividade | 390 px: documento de 375 px; 320 px: documento de 305 px, descontada a barra de rolagem; sem transbordamento horizontal | Captura mobile e verificação de dimensões |
| Navegação | Um cabeçalho próprio; menu do operador sem atalhos de gestão; endereço antigo chega à rota atual | Conferência no navegador e teste de integração do layout |
| Gestão | Configurações e eventos disponíveis, sem controles de check-in | [Desktop](img/portaria/identidade-gestao-desktop.png) e [mobile](img/portaria/identidade-gestao-mobile.png) |
| Vídeo | QR válido, repetição, cancelado, outro evento e inexistente | [Gravação atualizada, até 1 minuto](img/portaria/video-identidade.mp4) e [respostas da fixture](img/portaria/video-identidade-resultados.json) |

![Portaria com marca oficial — entrada liberada no desktop](img/portaria/identidade-entrada-desktop.png)

![Portaria responsiva — reutilização bloqueada](img/portaria/identidade-duplicidade-mobile.png)

![Orientação gerencial no desktop](img/portaria/identidade-gestao-desktop.png)

![Orientação gerencial no celular](img/portaria/identidade-gestao-mobile.png)

## 3. Reprodução

No diretório `src/frontend`, iniciar em terminais separados:

```powershell
node src/app/painel/portaria/__fixtures__/server.cjs
```

```powershell
$env:NEXT_PUBLIC_API_URL='http://127.0.0.1:3203/api/v1'
npx next dev -p 3103
```

Abrir `http://127.0.0.1:3103/painel/portaria`. Código válido na primeira tentativa: `a7c3e910b4d85f2069ab13ce4072d861`. Cancelado: `c9e5a132d6f07b4281cd35ea6294f083`. Outro evento: `daf6b243e7018c5392de46fb7305a194`. Reiniciar a fixture restaura o ingresso. Para a gestão, iniciar a fixture com `PORTARIA_FIXTURE_ROLE=organizer` ou `org_admin` e recarregar a tela. A fixture não atende as telas de Configurações e Eventos; os destinos são cobertos pelos testes e pelos links inspecionados.

Para refazer o vídeo automatizado, usar a fixture recém-iniciada e um Y4M contendo o [QR de teste](img/portaria/fixture-qr.png). O comando FFmpeg abaixo prepara a câmera, a partir da raiz do repositório:

```powershell
ffmpeg -loop 1 -i docs/img/portaria/fixture-qr.png -t 3 -r 10 -pix_fmt yuv420p camera-qr.y4m
```

Depois, em `src/frontend`, informar o caminho absoluto de `camera-qr.y4m` em `PORTARIA_CAMERA_VIDEO` e executar `node scripts/portaria-evidencias.mjs`. Instalar previamente o Chromium e FFmpeg do Playwright (`npx playwright install chromium ffmpeg`) ou informar o executável local em `PORTARIA_BROWSER_PATH`. O script gera WebM; o MP4 publicado contém a mesma gravação com uma faixa identificando o ambiente simulado.

## 4. Limites e pendências

A câmera física Android/iOS, a concorrência entre operadores e a integração completa com MongoDB/RabbitMQ não foram reexecutadas nesta revisão visual. A gravação antiga de 08/11, feita com API e MongoDB reais, pertence à versão anterior e não substitui a comprovação desta revisão.

O quadro gerencial do Figma inclui busca por nome/CPF, ocupação consolidada, monitoramento online e modais de operadores. Esses recursos não são implementados por este PR: ele mantém o recorte RF-117/RF-118, os atalhos para a gestão existente e os indicadores das últimas 50 validações locais, sem apresentar esses contadores como estatísticas consolidadas.
