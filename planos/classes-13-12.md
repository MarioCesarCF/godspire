# classes-13-12 — Clérigo menos dominante

**Estado:** `verificado` · 2026-12-13

## Pedido

Depois da torre conquistada: o Clérigo (Sacerdote Lendário, Milagre) curava demais, e sem ele os andares altos
não passavam. A cura dele cai e a força dos biomas é recalibrada para o grupo esperado seguir em 60–70%.
A segunda leva de classes avançadas (Paladino, Bardo, Domador, Necromante, Druida) é a próxima tarefa, medida
contra este equilíbrio.

## Classificação

Natureza: balanceamento · Toca: dados (`habilidades`, `biomas`), teste do catálogo, GDD · Dado externo:
nenhum · Nível: leve (nenhum formato salvo muda)

## Contexto lido

- Simulador: sem Clérigo, do andar 41 em diante, 0–37%; a cura 20% menor tira 10–45 pontos do grupo esperado
- Habilidade avançada chegando antes (nível 41) leva o andar 41 de 49% para 97%: cada uma é um degrau
- `src/engine/combate.ts` — cura = Magia × poder × (1 + bônus de cura)
- `docs/GDD.md` §8, §9, §14
- **Referência:** a recalibragem de `planos/ajustes-anotacoes.md` (força dos biomas pelo simulador)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Terceira classe | Segunda leva de avançadas, numa tarefa própria depois desta |
| Q2 | Papel do Clérigo | Opcional: cura −20% no Clérigo, Sacerdote e Monge; força dos biomas recalibrada |
| Q3 | Degraus das avançadas (50, 65, 80) | Manter os níveis; medir de novo depois da Q2 |
| Q4 | Sem Clérigo nos biomas 6–10 | Aceito: precisa de curandeiro; a segunda leva traz Paladino e Druida |
| Q5 | 50, 65 e 80 acima de 85% | Grandes chefes do 50 e do 80 mais fortes; o 65 fica como folga |

**Premissas:**
- A cura dos inimigos não muda.
- O corte é o mesmo em todas as curas (×0,8), arredondado em dados.

**Pendências:** nenhuma.

## Execução

1. [x] `src/engine/dados/habilidades.ts` — Curar 1,2; Cura em Grupo 0,72; Oração Restauradora 2,08; Santuário
   0,48; Cura Maior 0,84; Ressurreição 1,2; Milagre 1,68; Mantra 0,6
2. [x] `src/engine/dados/biomas.ts` — força 1,01; 1,17; 1,255; 1,365; 1,4; 1,41; 1,545; 1,49; 1,6; 1,79
3. [x] `src/engine/dados/catalogo.test.ts` — guarda dos 10 biomas com os valores novos
4. [x] `docs/GDD.md` — §8 (Clérigo) e §14
5. [x] `src/engine/dados/inimigos.ts` — Ent Ancião 470 → 650 de vida (andar 50: 94% → 67%); Alta Sacerdotisa
   650 → 680 (andar 80: 87% → 72%), 200 sementes

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 100 --calibrar`
- Simulador: grupo esperado 60–70% por bioma (Salão 50–60%); ritmo dentro do GDD §9

## Resultado

`npm run simular -- 100 --calibrar`, grupo promovido com peças Comuns do 11 em diante:

| Bioma | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Grupo esperado | 67 | 66 | 65 | 65 | 64 | 63 | 64 | 64 | 66 | 60 |
| Sem Clérigo (2 Ladinos) | 75 | 63 | 59 | 55 | 55 | 24 | 21 | 18 | 4 | 1 |
| Sem Clérigo, antes | 63 | 51 | 46 | 34 | 38 | 10 | 12 | 14 | 1 | 0 |

- Andares por nível: 1,6 a 3,2, como antes. `npm test` 287/287.
- Sem Clérigo, o grupo chega ao chefe (68–87% no 55 e no 75) e perde a luta contra ele.
- Andares acima de 85%: 50 (94%), 65 (94%), 80 (87%).

## Divergências

- A meta "sem Clérigo a até 15 pontos" só vale nos biomas 1 a 5. Do 6 em diante, nenhuma força testada a alcança
  sem derrubar o grupo com Clérigo (Q4).
- O corte de 20% desfaz quase todo o aumento de 25% das anotações de 12/12; as habilidades novas de buff ficam.

## Revisão

- Conferir que nenhuma cura de inimigo mudou (`curar_inimigo`, `cura_sombria`, `graca_divina`).
