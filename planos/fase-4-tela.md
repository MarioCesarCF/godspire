# fase-4-tela — Interface e gravação local

**Estado:** `verificado` no navegador (falta o teste no celular do Mario) · 2026-12-09

## Pedido

Jogar no celular o que o motor já faz: criar o herói, preparar o grupo, explorar andares, assistir
às lutas e retomar de onde parou. Pronto quando dá para jogar do andar 1 ao 2 no celular, pela rede
de casa, fechando e reabrindo o jogo no meio do andar.

**Fora do escopo:** publicar na internet e instalar como aplicativo (passo próprio, Fase 4b), taverna,
casa, loja e equipamento (Fase 5), arraste no mapa, novo balanceamento, arte definitiva.

## Classificação

Natureza: feature · Toca: interface, gravação local, PWA, pequenos ajustes no motor ·
Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md` §3 a §5, §9, §10, §13, §15 — grupo, morte, exploração, combate, cidade e visual
- `CLAUDE.md` — Vite + React + PWA estático, UI em DOM, `idb-keyval`, motor sem DOM nem relógio
- `src/engine/incursao.ts` — `agir` devolve estado novo e a lista de acontecimentos, que a tela narra
- `src/engine/log.ts` — só formata a luta inteira; a tela precisa de uma linha por vez
- `package.json` — ainda sem Vite nem React. Vite 8, React 19 e `vite-plugin-pwa` 2 são compatíveis
- **Referência:** `src/engine/incursao.ts` (estado + ação → estado novo). Não há tela a copiar

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Escopo | Criação do herói, acampamento, torre e combate. O acampamento vira cidade na Fase 5 |
| Q2 | Grupo inicial | Principal Épico com nome, retrato e classe à escolha + 2 Comuns: os primeiros de Guerreiro, Mago e Clérigo que não repetem a classe dele |
| Q3 | 4º e 5º | Aventureiro garantido nos andares 4 e 9 se o grupo estiver abaixo do esperado para o andar seguinte |
| Q4 | Saída da torre | Cada incursão começa com pelo menos 1 pergaminho, até existir a loja |
| Q5 | Controle | Toque na casa revelada; câmera segue. Arraste só se o toque incomodar |
| Q6 | Combate | Cartas com barras de PV e PM, log linha a linha, 1×, 2× e pular |
| Q7 | Visual | Medieval escuro à luz de tocha; só retrato; retratos SVG por classe com variação de cor |
| Q8 | Espera após a morte | 15 min pelo relógio do aparelho, com contador. Pular só na versão de desenvolvimento |
| Q9 | Balanceamento | Só depois de o Mario jogar |
| Q10 | Teste no celular | Rede de casa. Publicar fica para a Fase 4b |

**Premissas:**
- Um único jogo salvo, gravado a cada ação. O estado do jogo tem número de versão; versão diferente
  avisa e recomeça.
- A luta é resolvida e gravada antes de ser assistida. Fechar o app no meio mostra o resultado, sem
  repetir a luta.
- O pergaminho grátis completa até 1; não acumula a cada entrada.
- Itens e ouro ficam com o jogador entre incursões. Todos entram na torre com PV e PM cheios.
- Caído que foi para a cidade volta ao grupo; se não há vaga, vai para a reserva, como os trocados.
  No acampamento dá para trocar auxiliares com a reserva.
- A espera vale só para a derrota; sair com pergaminho não tem espera.
- Sem biblioteca de estado nem de rotas. CSS comum, com cores e medidas em variáveis.

**Pendências:** nenhuma

## Execução

### Motor
1. [x] `src/engine/dados/balanceamento.ts` — tamanho esperado do grupo por faixa (hoje só no
   simulador), andares com aventureiro garantido e espera após a derrota
2. [x] `src/engine/types.ts` — retrato no personagem, motivo em `naCidade` e estado do jogo
   (versão, grupo, reserva, recorde, inventário, fim da espera, incursão atual)
3. [x] `src/engine/mapa.ts` — opção de garantir o aventureiro (Q3)
4. [x] `src/engine/incursao.ts` — usar a opção conforme o grupo; guardar o motivo de quem saiu
5. [x] `src/engine/jogo.ts` — novo jogo, equipar, trocar com a reserva, entrar na torre, agir e
   voltar ao acampamento. Hora e semente entram como parâmetro
6. [x] `src/engine/log.ts` — expor a formatação de um evento por vez
7. [x] `src/engine/jogo.test.ts` — trio inicial para as 5 classes, espera, pergaminho mínimo, volta de
   caídos e trocados, estado que passa por JSON
8. [x] `src/engine/incursao.test.ts` — aventureiro nos andares 4 e 9 só com grupo abaixo do esperado
9. [x] `scripts/simular.ts` — ler o tamanho esperado dos dados

### Base da interface
10. [x] `package.json` — Vite, React, PWA e `idb-keyval`; scripts `dev` (aberto na rede) e `build`
11. [x] `vite.config.ts` — React e PWA: nome, ícones, cores e orientação em pé
12. [x] `tsconfig.json` — configurações separadas: motor sem DOM, interface com DOM e JSX
13. [x] `index.html` — página única em português, com área segura do celular
14. [x] `.claude/launch.json` — servidor de desenvolvimento, para conferir no navegador
15. [x] `src/ui/estilo.css` — cores, tipografia e medidas do tema (Q7)
16. [x] `src/ui/gravacao.ts` — ler e gravar no IndexedDB, em fila, conferindo a versão
17. [x] `src/ui/App.tsx` — carregar, guardar o estado do jogo e escolher a tela

### Telas
18. [x] `src/ui/Retrato.tsx` — SVG por classe e variação
19. [x] `src/ui/Carta.tsx` — retrato, classe, raridade, nível e barras
20. [x] `src/ui/CriarHeroi.tsx` — nome, classe e retrato
21. [x] `src/ui/Acampamento.tsx` — grupo, reserva, escolha do andar e espera com contador
22. [x] `src/ui/Preparacao.tsx` — 4 ativas em ordem e 2 passivas, com a descrição de cada habilidade
23. [x] `src/ui/descricoes.ts` — efeito de cada habilidade em texto, gerado a partir dos dados
24. [x] `src/ui/Mapa.tsx` — casas reveladas, luz da tocha, eventos, token e toque
25. [x] `src/ui/Torre.tsx` — mapa, grupo, mochila, descansar, subir, retornar e convite
26. [x] `src/ui/mensagens.ts` — acontecimentos em texto
27. [x] `src/ui/reproducao.ts` — PV, PM e linha do log em cada momento da luta
28. [x] `src/ui/Combate.tsx` — assistir à luta (Q6)
29. [x] `src/ui/reproducao.test.ts` — o último momento bate com o resultado do motor

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run dev`
- Roteiro manual, celular (375 px):
  1. Criar o herói, equipar uma habilidade e entrar no andar 1.
  2. Andar por toque, abrir um baú, vencer uma luta em 1× e outra pulando.
  3. Recarregar a página no meio do andar e conferir a posição, o PV e o mapa.
  4. Vencer o boss, subir e voltar com o pergaminho.
  5. Perder de propósito e conferir a espera e a perda de XP.
- Roteiro manual, desktop: a coluna fica centralizada e legível
- No celular do Mario, pela rede de casa: repetir os passos 1 a 3

## Revisão

- `src/engine` não importa nada de `src/ui`, e a checagem de tipos falha se o motor usar DOM.
- A tela não mostra nada que o jogador ainda não revelou, nem no HTML.
- O botão de pular a espera não existe na versão final.
- Alvos de toque com pelo menos 44 px, exceto as casas do mapa; textos legíveis em 375 px.

## Divergências do plano

- `src/engine/incursao.ts`: a caminhada parava em qualquer achado, mesmo depois de o jogador confirmar
  a luta. Agora, com um perigo já escolhido na rota, só outro perigo novo interrompe.
- Acampamento: botão "Avançar", que muda a ordem da linha (o primeiro é o primeiro alvo), e
  "Recomeçar do zero", com confirmação. Não estavam no plano.
- Arquivos a mais: `src/ui/Folha.tsx` (painel que sobe do pé da tela) e `src/ui/FolhasDaTorre.tsx`
  (mochila e convite), para `Torre.tsx` não crescer demais.

## Resultado da verificação

- `npm run lint`, `npm run build` e `npm test` (116 testes) passam.
- Roteiro em 375 px: passos 1 a 5 feitos no navegador embutido. O boss, a escada e o pergaminho foram
  conferidos nos andares 9 e 10 com um jogo salvo de teste, de nível 30; com o grupo inicial houve
  vitórias em lutas comuns e derrota no boss do andar 1.
- No andar 1 a perda de XP é de 1% e arredonda para 0 com pouco XP. É a regra, não defeito.
- `npm audit`: 4 avisos moderados em dependências usadas só para gerar o PWA.
