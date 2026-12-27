# visao-e-acampamento — Escolha da visão, enfeites com volume e acampamento

**Estado:** `implementado`, falta conferir no celular · 27/12/2026 · branch `visao-e-acampamento`

## Pedido

1. Ao criar o personagem, o jogador escolhe jogar em primeira pessoa ou com a visão antiga, de cima.
2. Caixotes, barris, cogumelos e afins mais 3D e mais bem posicionados (estandartes, rachaduras e espinhos agradaram).
3. A fogueira vira um acampamento: sempre visível, com quatro pedras em volta. Nas pedras se descansa (1 vez) e depois
   se prepara o grupo (à vontade).

## Classificação

Natureza: feature + ajuste visual · Toca: motor (mapa, exploração, jogo salvo), torre · Dado externo: nenhum ·
Nível: completo (muda o formato do jogo salvo)

## Contexto lido

- `docs/GDD.md` §4, §5, §13 — descanso, exploração e arte
- `planos/primeira-pessoa.md` — a visão atual
- **Referência:** `git show f86c12e` (controles da visão de cima) e `src/ui/visao.ts` (desenho por raio)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Dá para trocar a visão depois? | Não: só ao criar o jogo. Jogos salvos seguem em primeira pessoa |
| Q2 | Luta na visão de cima | A mesma nas duas |

**Premissas:**

- A visão é do jogo salvo (`EstadoJogo.visao`, versão 16).
- Os enfeites em pé viram modelos 3D (malha com textura e luz por face) na primeira pessoa; a visão de cima segue com
  os desenhos dela. Só visuais: não bloqueiam o caminho.
- A fogueira ocupa a casa: ninguém pisa nela. A sala do descanso passa a ser sempre 3 × 3, para dar a volta.
- Jogo salvo no meio de um andar com sala menor: a fogueira não bloqueia, e há pedra só onde há chão.
- A fogueira segue acesa depois de usada, nas duas visões e no minimapa.
- Preparar o grupo continua só depois de descansar.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/salvos-teste/versao-15.json` — salvos da versão publicada, inclusive com o grupo em cima da fogueira
2. [x] `src/engine/types.ts`, `src/engine/jogo.ts`, `src/engine/conversao.ts` — `visao`, versão 16
3. [x] `src/engine/mapa.ts` — sala do descanso 3 × 3, com as casas das pedras livres de eventos
4. [x] `src/engine/exploracao.ts` — fogueira bloqueia o passo e não a luz; assentos em volta
5. [x] `src/engine/incursao.ts` — descansar e preparar a partir das pedras
6. [x] `scripts/jogador-automatico.ts` — descansar nas pedras
7. [x] `src/ui/CriarHeroi.tsx`, `src/ui/App.tsx` — a escolha
8. [x] `src/ui/Torre.tsx`, `src/ui/Setas.tsx` — controles e tela da visão de cima
9. [x] `src/ui/modelos.ts` — os modelos 3D dos enfeites e do acampamento
10. [x] `src/ui/visao.ts` — desenhar malhas com profundidade por ponto
11. [x] `src/ui/enfeites.ts` — lugar e giro de cada objeto na primeira pessoa
12. [x] `src/ui/PrimeiraPessoa.tsx`, `src/ui/Mapa.tsx`, `src/ui/Minimapa.tsx` — acampamento sempre à vista
13. [x] `docs/GDD.md` — §4, §5 e §13

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual, celular (375 px): 1. criar jogo em cada visão; 2. andar e lutar; 3. sentar numa pedra, descansar,
  preparar duas vezes, sair e voltar; 4. olhar os enfeites em biomas diferentes.

## Revisão

- Salvo da versão 15 com o grupo em cima da fogueira continua jogável.
- Nada denuncia porta secreta.
