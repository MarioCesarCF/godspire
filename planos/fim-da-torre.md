# fim-da-torre — Inimigos que escolhem o alvo e ferida

**Estado:** `verificado` · 18/12/2026

## Pedido

Deixar o fim da torre (71+) mais difícil atacando a dupla tanque + curandeiro, itens 1 e 2 da proposta do GDD §9
(18/12): alguns inimigos miram quem tem menos PV, e alguns golpes cortam a cura recebida por alguns turnos.
Registrar no GDD a proposta de editar o grupo na sala de descanso.

## Classificação

Natureza: feature (balanceamento) · Toca: `src/engine` (combate, tipos, habilidades, inimigos), `log.ts`,
`src/ui/descricoes.ts`, `src/ui/sons.ts`, `docs/GDD.md` · Dado externo: nenhum · Nível: leve (o combate não é
salvo; `VERSAO_JOGO` não muda)

## Contexto lido

- `src/engine/combate.ts` — `escolherAlvos`, `recuperarPv`, `aplicarEfeito`, venenos e modificadores por turno
- `src/engine/types.ts` — `RegraAlvo`, `Efeito`, `Combatente`, `EventoCombate`
- `src/engine/dados/habilidades.ts` e `dados/inimigos.ts` — habilidades e sequências dos biomas 61 a 100
- **Referência:** o veneno e o modificador (efeito com duração no combatente, linha no log, descrição gerada)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Critério do alvo | `inimigo_menor_pv` (menos PV agora), já existente |
| Q2 | Quem mira assim | Arqueiro Elfo (71–80), Carrasco (81–90), Anjo (91–100), cada um numa habilidade própria |
| Q3 | Ferida | −50% de toda cura recebida (inclui absorção e cura por fração), 2 turnos da vítima; reviver não muda. Aplicam: Cavaleiro Infernal (Lâmina Infernal) e Sentinela (golpe novo no lugar do Golpe Pesado). Elfos só com o alvo |
| Q4 | Como aparece | Linha no log; sem marca na carta por ora |
| Q5 | Quanto | Grupo esperado perde ~10 pontos do 71 ao 100; teto de nível (+3) não cai abaixo de 40% até o 90. Passou disso, ajusta só a força das habilidades novas |

**Premissas:** habilidades novas em vez de mudar as compartilhadas (Tiro Certeiro é do jogador; Espada de Luz e
Golpe Pesado são também de chefes). A ferida segue a contagem dos modificadores (vence no início do turno da
vítima, com o +1 de compensação) e some ao cair. Ferida reaplicada renova, não acumula.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts` — efeito `ferida`, estado no `Combatente`, evento no log
2. [x] `src/engine/combate.ts` — aplicar, contar por turno, cortar a cura em `recuperarPv`, limpar ao cair
3. [x] `src/engine/dados/habilidades.ts` — três habilidades de alvo no mais fraco; Lâmina Infernal com ferida; golpe novo da Sentinela
4. [x] `src/engine/dados/inimigos.ts` — sequências do Arqueiro Elfo, Anjo e Sentinela
5. [x] `src/engine/log.ts`, `src/ui/descricoes.ts`, `src/ui/sons.ts` — texto e som da ferida
6. [x] `src/engine/combate.test.ts` — ferida corta a cura pela metade; inimigo com a habilidade mira o de menos PV
7. [x] `docs/GDD.md` — §9 decisões; proposta de editar o grupo no descanso

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Medição: `npm run simular -- 40 --calibrar --de=71` antes e depois; `npx tsx scripts/quatro-inimigos.ts 85 60 5`

## Resultado

Força final: Flecha Caçadora 1,3 (começou 1,6), Decapitar 1,2 (1,8), Lança Celeste 1,6 (1,3). Grupo esperado
71–100: 30, 35, 60, 17,5, 32,5, 27,5, 15, 12,5, 12,5 → 22,5, 22,5, 52,5, 17,5, 20, 22,5, 17,5, 12,5, 7,5. Teto de
nível 71–90: 62,5, 60, 87,5, 52,5, 60, 50 → 55, 57,5, 75, 37,5, 42,5, 42,5. A meta de −10 pontos ficou em −5: o
teto do 81 já encosta nos 40%, que pesou mais. Ruído de 40 sementes: ±8 pontos.
