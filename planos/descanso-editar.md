# descanso-editar — Preparar o grupo na sala de descanso

**Estado:** `verificado` · 18/12/2026

## Pedido

Na sala de descanso, depois de descansar, mudar habilidades, ordem da linha e equipamento do grupo (proposta do
GDD §4, 18/12).

## Classificação

Natureza: feature · Toca: `src/engine` (incursão, jogo, tipos), `Torre.tsx`, `Preparacao.tsx`, `Pecas.tsx`,
`docs/GDD.md` · Dado externo: nenhum · Nível: leve (só ações novas; o salvo não muda)

## Contexto lido

- `src/engine/incursao.ts` — `descansar`, derrota (a mochila de peças fica na torre)
- `src/engine/jogo.ts` — `equipar`, `avancarNaLinha`, `voltarACidade` (refaz a ordem de antes da torre)
- `src/engine/cidade.ts` — `vestirPeca`, `tirarPeca`
- **Referência:** `src/ui/Preparacao.tsx` e os botões "Avançar" de `src/ui/Grupo.tsx`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quando | Só depois de descansar, parado na casa do descanso; o botão vira "Preparar o grupo" |
| Q2 | O quê | Sequência e passivas, ordem da linha, vestir peça achada nesta incursão. Classe avançada só na cidade |
| Q3 | Peça que sai | Vai para a mochila e segue a regra dela (fica na torre numa derrota), com aviso na tela |
| Q4 | Ordem na volta | A da torre vale na cidade; quem caiu e ficou para trás volta ao lugar de antes |
| Q5 | Tela | A preparação da cidade sem a classe avançada, por cima da torre, depois de uma lista com "Avançar" |

**Premissas:** trocar a armadura ajusta o PV e o PM pela diferença do máximo (como ao subir de nível), sem
derrubar ninguém. Sem "tirar" a peça na torre: só trocar.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts` — ações `preparar`, `vestir` e `avancar_na_linha`
2. [x] `src/engine/incursao.ts` — `podePreparar` e as três ações, recusadas fora do descanso usado
3. [x] `src/engine/jogo.ts` — na volta, a ordem da torre vale
4. [x] `src/engine/incursao.test.ts` e `jogo.test.ts` — recusa fora do descanso; troca de peça; ordem na volta
5. [x] `src/ui/Preparacao.tsx` e `src/ui/Pecas.tsx` — modo torre: sem classe, sem tirar, aviso da mochila
6. [x] `src/ui/Torre.tsx` — botão "Preparar o grupo" e a folha com a ordem e a preparação
7. [x] `docs/GDD.md` — proposta vira decisão

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual (375 px e desktop): descansar mostra "Preparar o grupo"; trocar a ordem e uma habilidade; sair
  da casa some o botão; voltar à cidade mantém a ordem.
