# encontro-por-contato — Encontro por contato e inimigos que andam

**Estado:** `verificado` · 20/12/2026

## Pedido

A luta começa ao encostar no inimigo, sem a área em volta dele e sem o "Ficar | Lutar". Os inimigos andam mais
rápido e de verdade (não só no desenho). Do andar 51 em diante, alguns perseguem o grupo que chega a 2 casas.
Pronto quando: encostar inicia a luta, inimigos mais rápidos, perseguição a partir do 51, testado.

## Classificação

Natureza: feature · Toca: engine (exploração, incursão, estado salvo), balanceamento, mapa e faixa da torre ·
Dado externo: nenhum · Nível: leve (muda `EstadoIncursao`: `VERSAO_JOGO` 11)

## Contexto lido

- `src/engine/exploracao.ts` — `alcanca`: luta dispara a distância ≤ 1 contando diagonal, presa à casa do evento
- `src/engine/incursao.ts` — `mover`, `dispararEventos`, `lutar` (empate devolve o grupo à casa anterior)
- `src/ui/Torre.tsx` — `PerigoNaFaixa` pede "Ficar | Lutar" antes de pisar perto de inimigo visível
- `src/ui/Mapa.tsx` — `ronda`: animação CSS de 18–30 s, só visual
- `docs/GDD.md §5 Exploração, §13 Visual (no mapa)`
- **Referência:** `ronda` (semente por evento com `derivarSemente`) e `daVersao9` + `salvos-teste/versao-9.json`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quando o inimigo anda | Em tempo real, também com o grupo parado; para em luta, mochila, folhas e sono. O engine recebe o tempo passado |
| Q2 | O que é encostar | ~~Mesma casa ou vizinha em cruz~~ → só a mesma casa (21/12: a vizinha parecia distância); o inimigo entra na casa do grupo. Sai o "Ficar \| Lutar" dos inimigos |
| Q3 | Velocidade | Rondando: 1 casa a cada ~0,7 s (sorteado em volta disso, com pausas), até 2 casas da origem. Perseguindo: 1 casa a cada 0,35 s |
| Q4 | Perseguição | Do andar 51, ~1/3 das lutas comuns (sorteado pela semente). Começa com o grupo a ≤ 2 casas contando diagonal e à vista; larga quando passa de 4 e volta à origem |

**Premissas:**
- A armadilha continua pedindo "Ficar | Passar".
- O guardião da escada não anda; encostar nele também começa a luta.
- Emboscada escondida fica parada até ser achada; achada, ronda como as outras (não persegue).
- Encostar vale dos dois lados: o inimigo que anda até o grupo parado também começa a luta.
- O inimigo não entra em casa de outro evento nem na do grupo; anda por chão, mesmo não revelado.
- Empate: o grupo volta à casa anterior e o inimigo à origem.
- Inimigo sem registro está na origem: salvos antigos e mapas de teste não precisam de nada.
- O relógio parado não grava a cada passo do inimigo: só as ações do jogador gravam (e levam as posições).
- O passo do grupo (250 ms) passa para o balanceamento; `PASSO_MS` da UI lê de lá.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/dados/balanceamento.ts` — `EXPLORACAO`: passo do grupo, ritmo de ronda e de perseguição, raio da ronda, distância de perceber e de largar, andar mínimo e fração de perseguidores; alcance vira "em cruz"
2. [x] `src/engine/types.ts` — `EstadoIncursao.inimigos` (posição, espera, perseguindo, contagem de passos por id); `AcaoIncursao` `esperar` com `ms`; `andou` leva as posições dos inimigos a cada casa
3. [x] `src/engine/inimigos.ts` (novo) — posição atual, quem anda, quem persegue, avançar o tempo (ronda, perseguição por caminho mais curto, volta à origem), sorteio por `derivarSemente`
4. [x] `src/engine/exploracao.ts` — `alcanca`, `perigosoPara` e a tocha usam a posição atual; contato em cruz
5. [x] `src/engine/incursao.ts` — `mover` avança o tempo a cada casa; ação `esperar`; contato depois do passo dos inimigos; empate devolve o inimigo à origem; andar novo zera os inimigos
6. [x] `src/engine/jogo.ts` — `VERSAO_JOGO` 11
7. [x] `src/engine/salvos-teste/versao-10.json` — gravado pelo motor publicado (5f69596): cidade, no meio do andar, terminada
8. [x] `src/engine/conversao.ts` — `daVersao10`: `inimigos` vazio
9. [x] `src/engine/conversao.test.ts` — versão 10: passa com `inimigos` vazio e segue jogando
10. [x] `src/engine/inimigos.test.ts` — contato em cruz e não em diagonal, inimigo que chega ao grupo parado, ronda presa a 2 casas, perseguidor só do 51, persegue a ≤ 2 e larga a > 4, reproduzível pela semente
11. [x] `src/ui/gesto.ts` — `PASSO_MS` do balanceamento
12. [x] `src/ui/Mapa.tsx` — inimigo na posição atual, com transição; sai a `ronda`
13. [x] `src/ui/estilo.css` — sai `.ronda`/`rondar`; transição do inimigo (sem ela com reduzir movimento)
14. [x] `src/ui/Torre.tsx` — relógio dos inimigos com o grupo parado (sem gravar); luta pelo contato no fluxo de sempre; perigo na faixa só para armadilha; a rota anima os inimigos casa a casa
15. [x] `docs/GDD.md` — §5 e §13: encontro por contato, inimigos que andam, perseguição do 51

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. celular (375 px): entrar no andar 1, ver inimigos andando ~1 casa por 0,7 s; encostar em cruz
   começa a luta sem perguntar; parar ao lado em diagonal não começa. 2. andar 51+: chegar a 2 casas de um
   inimigo, ver alguns virem atrás; correr para longe e vê-los voltar. 3. desktop: setas, o mesmo; abrir a
   mochila e ver os inimigos pararem.

## Revisão

- Conferir que nada em `src/engine` lê relógio: o tempo vem só da ação.
- Conferir que a rota longa (tocar num destino) anima os inimigos casa a casa, sem pulo no fim.

## Resultado

- Navegador (375 px, andar 1, origem limpa): inimigo anda sozinho com o grupo parado; na diagonal não encosta; em
  cruz a arena abre sem perguntar; armadilha segue com "Ficar | Passar". A perseguição (andar 51+) ficou nos
  testes de `inimigos.test.ts`: chegar lá no navegador pede um salvo avançado.
- Em `localhost`, o IndexedDB é o mesmo para todos os worktrees: um salvo de outro branch quebra a luta. Testar em
  `127.0.0.1` ou com jogo novo.
