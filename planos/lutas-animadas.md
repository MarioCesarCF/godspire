# lutas-animadas — Lutas mais curtas, com golpes agrupados e animados

**Estado:** `implementado` · 27/12/2026 · falta assistir a uma luta inteira em 1× e ouvir os sons

## Pedido

A luta mostra o log linha por linha e demora: quem joga pula todas. Cada ação passa a ser um momento só, com
todos os efeitos juntos, e o golpe é visto saindo de um lado e chegando no outro. Regras e balanceamento não
mudam. Pronto quando a luta típica do andar 100 cai de ~2min25 para ~50 s em 1×, e o grande chefe de ~5min15
para ~1min48.

## Classificação

Natureza: ajuste visual · Toca: tela de luta, sons, arte, log do combate (só um campo a mais) · Dado externo:
pacote de tiles do DCSS · Nível: leve

## Contexto lido

- `src/ui/Combate.tsx` — um `setTimeout` por evento do log: 900 ms na ação, 500 ms em cada consequência
- `src/ui/reproducao.ts` — um `Momento` por evento, com o estado depois dele; o teste exige um por linha do log
- `src/engine/combate.ts` — um turno sempre registra `acao`, `perdeu_vez` ou a queda por veneno; os venenos da
  vítima saem um a um antes da ação dela; modificador e veneno se renovam por `origem`, que não vai no log
- `src/ui/sons.ts §somDoCombate` — um som por evento · `src/ui/audio.ts §tocar` — sons em fila a cada 0,35 s
- `src/ui/estilo.css` — `apanhar`, `numero`, `.agindo`, `--velocidade`; `reduced-motion` desliga tudo
- `scripts/montar-arte.py` — monta a arte a partir do pacote do DCSS (CC0) e recusa desenho sem licença
- Medição de 27/12 (200 sementes por encontro do andar 100): ~70 ações e ~240 linhas por luta; em 1×, ~63 s de
  ações, ~37 s de modificadores e ~30 s de dano
- **Referência:** `src/ui/reproducao.ts` (função pura e testada, que a tela só desenha) e a troca de `key` em
  `src/ui/Combate.tsx` (a animação recomeça a cada golpe)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Golpe físico corpo a corpo | A carta dá um impulso curto na direção do alvo e um corte aparece sobre ele; não atravessa a tela |
| Q2 | Desenho de flechas, magias e cortes | Pixel art do pacote do DCSS, um por elemento |
| Q3 | Buffs e debuffs | Ícone na carta enquanto durar: seta com o atributo, veneno, ferida e preso |
| Q4 | Velocidades | Só 1× e 2×; 3× só depois de ver na tela |

**Premissas:**

- Tempos em 1×: ação 700 ms (250 de preparo e 450 de impacto); golpe a mais no mesmo alvo +150 ms; ação com queda
  +300 ms por queda; venenos da mesma vítima juntos, 250 ms; vez perdida 250 ms; fim sem pausa. Críticos não
  ganham pausa.
- As barras mudam no impacto, não no preparo.
- Golpe em área atinge todos ao mesmo tempo, com um projétil por alvo. Golpes repetidos no mesmo alvo mostram os
  números em sequência. A absorção do atacante vira um número só, somado.
- Projétil: dano mágico, com o desenho do elemento (sem elemento, o arcano). Flecha: Arqueiro, suas classes
  avançadas, o reflexo dele e o Arqueiro Elfo. O resto é corpo a corpo. Cura e buff não têm projétil: brilham em
  quem recebe.
- (na execução) Os ícones dos inimigos ficam embaixo das barras: em cima, cobriam os números e sumiam atrás das
  cartas. Em tela baixa, só as setas, sem a sigla, para não cobrir as criaturas.
- Ícones: um por atributo, na direção da soma dos efeitos; até 4 por carta, e o resto vira "+N". Criatura invocada
  não mostra ícones, por falta de espaço.
- Som: o da ação no preparo; no impacto, um só (crítico antes dos outros), mais o da queda.
- A linha sobre a arena mostra a ação; a folha do log continua com todas as linhas.
- Com "reduzir movimento", projétil, corte e impulso não aparecem; números, ícones e tempos ficam.
- Jogos salvos não mudam: o log da luta não é salvo.

**Pendências:** nenhuma. Na implementação, baixar o pacote do DCSS
(`https://github.com/crawl/tiles.git`) para fora do repositório exige o ok do usuário na hora.

## Execução

Em branch própria: push na `main` publica.

1. [x] `src/engine/types.ts` — os eventos `modificador` e `veneno` do log ganham `origem`; sem ela, a tela não sabe
   se um efeito renovou ou somou
2. [x] `src/engine/combate.ts` — preencher `origem` nos dois eventos; nenhuma conta muda
3. [~] divergiu: a natureza do golpe não entrou aqui; `batidas.ts` a tira da habilidade. `src/ui/reproducao.ts` — o `Momento` leva também os efeitos ativos de cada um, descontados uma vez por turno
   do dono (na `acao` ou no `perdeu_vez`) e limpos na queda, e a natureza do golpe
4. [x] `src/ui/reproducao.test.ts` — os efeitos ativos no fim batem com os modificadores e venenos que o motor
   deixou em `combatentes`
5. [x] `src/ui/batidas.ts` (novo) — agrupa os momentos em batidas (ação, venenos da vítima, vez perdida, fim), com
   os golpes por alvo, a forma do golpe, os sons e a duração; os tempos ficam numa constante só
6. [x] `src/ui/batidas.test.ts` (novo) — nenhum evento se perde nem se repete; área num golpe só; golpes repetidos em
   sequência; absorção somada; queda soma tempo; a última batida termina no estado do motor
7. [x] `scripts/montar-arte.py` — receitas de `golpes/` (corte, flecha, arcano, fogo, gelo, raio, luz, veneno) e de
   `efeitos/` (setas, ferida, preso, veneno), só com desenhos de licença conhecida; gera em `src/ui/arte`
8. [x] `src/ui/Golpes.tsx` (novo) — camada sobre a arena que desenha cortes e projéteis, medindo a posição das
   cartas na tela: os cantos e o centro são listas separadas
9. [x] `src/ui/Combate.tsx` — avançar por batida em duas fases (preparo e impacto), com vários alvos atingidos ao
   mesmo tempo, os ícones de efeito e a camada de golpes; "Pular" vai para o fim sem animação presa
10. [x] `src/ui/estilo.css` — impulso na direção do alvo, voo, corte, números em sequência e ícones; durações
    divididas por `--velocidade`; esconder a camada em `reduced-motion`
11. [x] `scripts/duracao-lutas.ts` (novo) — mede a duração das lutas de um andar usando os tempos de `batidas.ts`
12. [x] `docs/GDD.md` — §9 Combate (ritmo por ação e ícones) e §13 Visual (animações novas)

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npx tsx scripts/duracao-lutas.ts 100` (luta típica até
  60 s e grande chefe até 2 min, na mediana em 1×)
- Roteiro manual:
  1. Celular (375 px), 1× e 2×, luta contra 4 inimigos: dá para dizer quem bateu em quem sem abrir o log; golpe em
     área atinge todos juntos; cada elemento tem o seu desenho; a flecha sai do Arqueiro.
  2. Celular baixo (até 740 px de altura): ícones e números não cobrem o nome nem a barra de vida.
  3. Emboscada, criatura invocada, alguém revivido e "Pular" no meio de um golpe: nada fica preso na tela.
  4. Desktop com "reduzir movimento": sem voo nem impulso, e a luta segue legível.
  5. Assistir a uma luta inteira em 1×: se ficar corrido, ajustar só a constante de tempos.

## Revisão

- Conferir que `combate.ts` só ganhou `origem`: mesma semente, mesmo vencedor e mesmos valores de antes.
- Conferir que a duração da batida cobre a animação mais longa dela, também em 2×.
- Conferir que girar o aparelho ou abrir o log no meio do golpe não deixa projétil no lugar errado.
