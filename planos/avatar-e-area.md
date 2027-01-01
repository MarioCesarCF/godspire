# avatar-e-area — Avatar com três sentenças sorteadas e mais dano em área do 81 ao 100

**Estado:** `implementado, falta jogar` · 01/01/2027 · branch `reliquias`

## Pedido

O Avatar e os andares 81 a 100 ainda estão fáceis. No Avatar, testar três saídas e ficar com a melhor: Sentença Divina 3 vezes, em momentos
aleatórios e não seguidos; mais ataque; ou mais 3 monstros. Nos andares, mais dano em área, mágico e físico. Ele joga com peças +5 a partir do
71, com 2 a 3 Lendários e o resto Épico. O Reflexo ainda não foi testado por ele: não mexer.

## Classificação

Natureza: balanceamento · Toca: motor de combate, dados · Dado externo: nenhum · Nível: leve (o jogo salvo não muda)

## Contexto lido

- `docs/GDD.md` §9 — Sentença Divina e 81 a 100 mais duros
- `src/engine/combate.ts` — a sequência fixa não permitia golpe em turno sorteado
- **Referência:** `planos/fim-mais-duro.md`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Qual das três saídas do Avatar | 3 sentenças sorteadas em 12 turnos, mais 25% de ataque e sem a cura dele. Tabela no GDD §9 |
| Q2 | Como pôr mais área | Mais golpes em área na sequência, com a força de hoje. Golpes mais fortes no Abismo derrubavam demais quem joga abaixo do nível |
| Q3 | Caçada do 71 ao 90 | Não endurece junto: `reforco` 0,65 e 0,70 |

**Premissas:** "mais 3 monstros" foi medido como o Avatar com 3 ajudantes e também com 5.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts`, `src/engine/combate.ts` — golpe sorteado fora da sequência
2. [x] `src/engine/dados/inimigos.ts` — Avatar e sequências do Abismo e do Salão
3. [x] `src/engine/dados/habilidades.ts` — custo da Sentença, Luz Cortante mais forte, fim da Graça Divina
4. [x] `src/engine/dados/balanceamento.ts` — `reforco` da caçada
5. [x] `src/engine/combate.test.ts` — três vezes, nunca seguidas, em turnos que mudam
6. [x] `docs/GDD.md` — decisões e medições

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: celular, um andar do 81 ao 90, um do 91 ao 99 e o Avatar, com o grupo de sempre

## Revisão

- Paladino, dois magos e Druida ainda vencem quase sempre: matam antes de apanhar. Mais Defesa Mágica nos inimigos não mudou isso.
