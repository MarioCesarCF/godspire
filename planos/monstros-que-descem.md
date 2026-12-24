# monstros-que-descem — Elites de biomas acima descendo a torre

**Estado:** `verificado` · 2026-12-24
<estados: em grill → planejado → implementado → verificado>

## Pedido

Do andar 51 em diante, um grupo de monstros de 1 ou 2 biomas acima, com o nível do bioma de origem, aparece de vez em
quando. A chance cresce até ele aparecer; depois, não volta no mesmo bioma. Vem para matar o grupo e vai embora. No 10º
bioma, onde não há nada acima, é outra coisa.

## Classificação

Natureza: feature · Toca: engine (mapa, inimigos, incursão, conversão), dados, tela da torre, GDD · Dado externo: nenhum ·
Nível: **completo** (guarda no salvo em que biomas já apareceu: `VERSAO_JOGO` 14)

## Contexto lido

- `src/engine/inimigos.ts` — já há inimigo que persegue, mais lento que o grupo, e desiste de longe.
- `src/engine/dados/inimigos.ts` — a ficha recebe o andar: basta passar o de origem.
- `src/engine/incursao.ts` — a derrota já tira os achados da incursão e 10% do ouro.

## Medições (100 lutas, grupo de vida cheia; % de vitória)

Emboscada (4 monstros) de 10 andares acima, sem surpresa, grupo forte 8 níveis abaixo | grupo esperado:
52: 50 | 68 · 55: 55 | 72 · 58: 83 | 72 · 63: 97 | 81 · 69: 100 | 66 · 73: 80 | 57 · 77: 90 | 56 · 81: 59 | 77 · 85: 62 | 77 ·
88: 72 | 77. Vinte acima (luta comum): 58 a 99% no 52–58, 0 a 10% no 63–69, 27 e 43% no 73 e 77 (grupo forte).
Cópia do próprio grupo (andares 92 a 98), com vida e ataques em: 80% → 100%; 90% → 94–99%; 100% → 44–55%.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Como a chance cresce? | Soma por andar pisado no bioma sem eles: 2, 3, 4, 5 e 6% do 6º ao 10º bioma. |
| Q2 | "Não aparece mais no bioma" vale até quando? | Para sempre, com qualquer fim. Fica no jogo salvo. |
| Q3 | Dá para fugir? | Sim: aviso na entrada, mais lentos que o grupo, nunca desistem; cristal ou escada salvam. |
| Q4 | O que ganha quem vence? | Peça Épica ou melhor, do nível de onde vieram. |
| Q5 | O que aparece no 10º bioma? | O Reflexo, a cópia do grupo. |

**Premissas:** sempre um bioma acima (o usuário pode pedir dois depois: `biomasAcima` por bioma); o bando sai das emboscadas
do bioma de origem; os Elfos descem com +10% de vida e ataque; repetir o andar também soma chance; no salvo antigo, eles não
vêm no andar em curso.

**Divergência:** o Reflexo ia chegar de vida cheia. Num andar inteiro, isso dava 69 a 88% de derrota, contra os ~50%
combinados: ele copia a vida e a mana do momento.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/salvos-teste/versao-13.json` — salvo gravado pelo motor publicado (950f9d7).
2. [x] `src/engine/types.ts` — evento `invasores`, acontecimento `invasao` e a contagem `invasoes`.
3. [x] `src/engine/dados/balanceamento.ts` — `INVASORES`.
4. [x] `src/engine/invasores.ts` — sorteio, origem, reforço e Reflexo.
5. [x] `src/engine/inimigos.ts` — a caçada: folga inicial, não desiste, armadilha no corredor não segura.
6. [x] `src/engine/eventos.ts` — quem são, XP e a peça.
7. [x] `src/engine/incursao.ts` — chama a cada andar novo, avisa e luta.
8. [x] `src/engine/combate.ts` — do lado inimigo, só a criatura de pé também é derrota.
9. [x] `src/engine/jogo.ts` + `src/engine/conversao.ts` — versão 14.
10. [x] `src/ui/mensagens.ts` + `src/ui/Torre.tsx` + `src/ui/sons.ts` — aviso, selo "Caçados", música de chefe e alerta.
11. [x] `src/ui/Mapa.tsx` + `src/ui/Combate.tsx` + `src/ui/estilo.css` — marca roxa e o Reflexo com a arte do grupo.
12. [x] `docs/GDD.md` — §5 e §11.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual (celular, 375px): 1. entrar num andar com invasores: aviso, selo e chegada em ~20 s. 2. lutar contra o
  bando e contra o Reflexo. 3. vencer: a peça aparece e o selo some (só conferido nos testes).
