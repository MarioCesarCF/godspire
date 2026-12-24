# evolucao-de-categoria — Evoluir a raridade do personagem

**Estado:** `verificado` · 2026-12-24
<estados: em grill → planejado → implementado → verificado>

## Pedido

Do nível 75 em diante, o jogador paga na cidade para o personagem subir uma categoria (Comum → Raro → Épico →
Lendário). Cada evolução dá uma habilidade nova, ativa ou passiva: um Comum que vira Lendário ganha 3.
Pronto = regra testada, tela conferida no navegador, efeito medido no simulador e GDD atualizado.

## Classificação

Natureza: feature · Toca: engine (personagem, cidade, dados), UI da ficha, GDD · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md §7` — dizia "Raridade nunca muda"; esta tarefa muda a regra.
- `src/engine/personagem.ts` — cada um aprende 8 das 12 sorteáveis; no 75, qualquer raridade já aprendeu as 8.
- `src/engine/dados/classes.ts` — uma utilitária por classe: das 4 que sobram, ao menos 3 são ativas ou passivas.
- **Referência:** `trocarClasse` em `src/engine/cidade.ts` e `src/ui/ClasseAvancada.tsx`.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | De onde sai a habilidade? | O jogador escolhe entre as ativas e passivas da classe base que o personagem não aprendeu. |
| Q2 | Preço | 25% acima do preço da taverna para a categoria de destino, no recorde do jogador. |
| Q3 | O principal evolui? | Sim: nasce Épico, então uma vez. |

**Premissas:** uma categoria por vez, todas possíveis já no 75; os atributos passam a ser os de quem sempre teve a
categoria nova; os espaços seguem 4 e 2, e a habilidade nova não entra sozinha na preparação; um Comum evoluído até
Lendário fica com 3 habilidades a mais que um Lendário contratado. A habilidade vai para o fim de
`ordemHabilidades`: o formato do salvo não muda, `VERSAO_JOGO` continua 13.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/dados/balanceamento.ts` — `EVOLUCAO`: nível 75 e fator 1,25 sobre a taverna.
2. [x] `src/engine/raridade.ts` — a categoria seguinte (`null` no Lendário).
3. [x] `src/engine/personagem.ts` — as habilidades que a evolução pode ensinar.
4. [x] `src/engine/cidade.ts` — preço e evolução, para quem está no grupo ou na casa.
5. [x] `src/engine/cidade.test.ts` — preço, recusas, casa, três evoluções seguidas em toda classe.
6. [x] `src/ui/Evolucao.tsx` — seção da ficha: escolher a habilidade, confirmar e pagar.
7. [x] `src/ui/Preparacao.tsx` — mostra a seção, só na cidade.
8. [x] `src/ui/Cidade.tsx` — liga a tela à regra.
9. [x] `scripts/simular.ts` — `--evolucao`: andares finais por categoria do grupo.
10. [x] `docs/GDD.md` — §7, §10 e a medição em §14.
11. [x] `scripts/jogador-automatico.ts` — fora do plano: o robô do simulador travava com os inimigos em movimento (ia até
   a casa em que nasceram); passou a ir aonde eles estão. Sem isso não havia medição.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 40 --evolucao` (`--andares=75,80` mede em partes)
- Roteiro manual: 1. celular (375px): ficha de um Comum nível 75, escolher habilidade, pagar, ver a categoria e a
  habilidade novas, recarregar. 2. desktop: o mesmo com o principal, e a ficha de um Lendário.

## Revisão

- O nível mínimo tem de ficar depois de o Comum aprender as 8 (nível 40), senão a habilidade nova não apareceria.
