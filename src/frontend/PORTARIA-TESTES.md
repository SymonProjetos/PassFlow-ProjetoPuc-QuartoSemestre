# Verificação das telas de portaria — RF-117/RF-118

As telas foram implementadas em `/painel/portaria`, com base no wireframe
`Painel-Organizador / Portaria` do Figma. A versão de celular é responsiva ao
mesmo layout de computador. O sistema usa a autenticação existente do site,
exige `gate_operator` para registrar entradas e chama `POST /api/v1/tickets/validate`
pelo cliente HTTP compartilhado com os demais módulos. Os perfis de gestão recebem
orientação e atalhos, sem permissão adicional de check-in.

O [relatório de comprovações de 23/11/2026](../../docs/evidencias-portaria-web.md)
inclui a correção do catálogo paginado, os resultados e as capturas. A consulta de
eventos usa um adaptador exclusivo de `src/app/painel/portaria`, sem mudar outras telas.

## Verificações realizadas

- Compilação de produção: `npm run build` concluído, incluindo `/painel/portaria`.
- Suíte web: 185 testes passaram em 36 suítes na revisão de 23/11/2026.
- Portaria: 41 testes em 6 suítes (10 de interface, 8 do catálogo, 1 de integração
  com o contrato paginado, 5 de ciclo de vida da câmera, 8 do cabeçalho próprio e 9 de integração do layout).
- Navegador: seleção de evento, digitação do código, liberação e segunda
  tentativa recusada como ingresso já utilizado.
- Layout verificado em 1440, 390 e 320 pixels de largura; sem transbordamento
  horizontal observado na largura de 320 pixels.

Os testes automatizados simulam APIs e dispositivos de captura. A inspeção
visual utilizou um servidor local de fixtures, com operador e evento identificados
como demonstração. A fixture de reprodução está em `src/app/painel/portaria/__fixtures__`
e não é utilizada pela aplicação em produção. Esses resultados não comprovam uma nova
execução com MongoDB real, nem a captura por câmera física. O código entregue
não contém bypass de login.

## Reprodução com o sistema real

1. Configure `NEXT_PUBLIC_API_URL` com o endereço do gateway, conforme `.env.example`.
2. Inicie o backend com seus serviços e banco, e execute `npm run dev` neste diretório.
3. Entre com uma conta de operador de portaria e abra `/painel/portaria`.
4. Selecione um evento publicado e valide um ingresso válido desse evento.
5. Clique em **Próxima leitura** e repita o código: a entrada deve ser bloqueada.
6. Confira ingressos cancelados, inexistentes e de outro evento.
7. Teste negar permissão à câmera e continuar pela digitação manual.
8. No celular, use HTTPS para site e API, com as origens configuradas no backend;
   valide a leitura pela câmera traseira e confirme seu encerramento ao sair.

Os indicadores da tela exibem somente as últimas 50 validações da sessão local
e do evento selecionado. Eles não substituem o relatório consolidado de público.
