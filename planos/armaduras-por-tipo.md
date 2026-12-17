# armaduras-por-tipo — Armaduras físicas e mágicas, com nome pela faixa de andar

**Estado:** `implementado` · 17/12/2026

## Pedido

A armadura deixa de servir em todos: passa a ser física (Guerreiro, Ladino, Arqueiro e quem usa arma física) ou
mágica (Mago, Clérigo), como as armas. Cada tipo tem três nomes, escolhidos pela faixa de andar da peça: físicas
Couraça de couro, Cota de malha e Armadura completa; mágicas Túnica, Manto reforçado e Manto arcano. O nome não
muda atributos. Pronto quando baús e chefes dão os dois tipos, só serve a do tipo certo, os salvos da versão 9
convertem sem ninguém perder a armadura vestida e cada nome tem ícone e roupa no boneco.

## Classificação

Natureza: feature · Toca: motor (tipos, dados, sorteio, conversão), UI (Equipamento, Forja, retrato), arte,
GDD, simulador · Dado externo: nenhum · Nível: completo (formato do salvo)

## Contexto lido

- `src/engine/dados/equipamento.ts` — `NOMES_PECA`, `PESO_TIPO_PECA` (3/2/5), `ATRIBUTOS_PECA` (armadura 3/1/1)
- `src/engine/equipamento.ts` — `sortearPeca`, `espacoDe`, `armaDe`, `serveEm` (armadura serve em todos)
- `src/engine/types.ts` — `TipoPeca`, `TipoArma`, `Espaco`
- `src/engine/dados/avancadas.ts` — só o Monge troca a arma (física)
- `scripts/simular.ts` — veste `peca('armadura')`
- `docs/GDD.md §10 Equipamento`
- **Referência:** `armaDe`/`serveEm` para armas; `daVersao8` e `salvos-teste/versao-8.json` para a conversão;
  `ARMADURAS_NO_CORPO` e `PECAS` em `scripts/montar-arte.py` para a arte

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Atributos por tipo | Iguais nos dois tipos (3 PV, 1 DEF, 1 DEFM): sem recalibrar |
| Q2 | Faixas de andar dos nomes | Pelos biomas: 1–30, 31–60, 61–100 |
| Q3 | Conversão das armaduras salvas | Vestida vira do tipo de quem veste; guardada pelo nome (Manto reforçado → mágica, as outras → física); depois todas renomeadas pela faixa do nível |
| Q4 | Mudanças não commitadas | Publicadas antes (3a6c7f2) |

**Premissas:** peso nos baús 3 física / 2 mágica (proporção do grupo de 5, como as armas). O tipo de armadura de
um personagem segue o tipo da arma dele (Monge veste física). Tiles de ícone e de roupa escolhidos e mostrados num
quadro antes de fechar. O simulador veste a armadura do tipo de cada classe.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts` — `TipoArmadura` = `armadura_fisica` | `armadura_magica`; `TipoPeca` = arma ou armadura
2. [x] `src/engine/dados/equipamento.ts` — nomes por tipo e por faixa (1–30, 31–60, 61–100); pesos 3/2/3/2; atributos iguais nas duas armaduras
3. [x] `src/engine/equipamento.ts` — nome pela faixa do nível; `espacoDe` pelos dois tipos; `armaduraDe(p)` pelo tipo da arma; `serveEm` com ela
3b. [x] `src/engine/cidade.ts` — `trocarClasse` também devolve a armadura que deixa de servir (Clérigo → Monge)
4. [x] `src/engine/jogo.ts` — `VERSAO_JOGO` 10
5. [x] `src/engine/salvos-teste/versao-9.json` — gravado pelo motor publicado (3a6c7f2), com Mago vestindo cota de malha e armaduras guardadas dos quatro nomes antigos
6. [x] `src/engine/conversao.ts` — `daVersao9`: tipo pela regra de Q3 (grupo, casa, taverna, torre, guardadas, achadas na incursão, convite), nome pela faixa
7. [x] `src/engine/conversao.test.ts` — versão 9: ninguém perde a vestida, tipos e nomes certos, segue jogando; ajustar comparações antigas
8. [x] `src/engine/equipamento.test.ts` — sorteio dá os dois tipos, nome segue a faixa, armadura só serve no tipo certo
9. [x] `scripts/simular.ts` — armadura do tipo da classe
10. [x] `scripts/montar-arte.py` — `PECAS` e `ARMADURAS_NO_CORPO` com os seis nomes (sem Gibão e Brigantina)
11. [x] `src/ui/arte/pecas/`, `src/ui/arte/armaduras/` — gerados; quadro dos seis no boneco conferido
12. [x] `src/ui/Pecas.tsx` — nada além do que `espacoDe`/`serveEm` já cobrem; textos conferidos, sem mudança
13. [x] `docs/GDD.md` — §10 espaços e nomes por faixa; trecho da armadura no boneco

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. Celular (375px): salvo de teste com Mago de cota de malha convertido → Grupo mostra o Mago
  ainda vestido (agora "Manto…" se a faixa mandar) e o Guerreiro só vê armaduras físicas ao escolher. 2. Desktop:
  Forja mostra os ícones novos e o boneco com cada uma das seis.

## Revisão

- Conferir que a conversão cobre todos os lugares com personagem (grupo, reserva, taverna lista/reservada/esperando,
  incursão grupo/naCidade/convite) e peças (guardadas e achadas na incursão), como `mudarTodos`
- Conferir que `NOMES_PECA` não é mais usado como "qualquer nome sorteado" em lugar nenhum
