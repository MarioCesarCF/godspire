# Armadilhas dos biomas altos e Reino dos Deuses maior

Estado: feito (30/12)

Pedido: as armadilhas combinadas em "Ajustes da torre e combate" (jato de fogo no Vulcão, runa que drena mana nos Elfos,
alçapão no Abismo). No Reino dos Deuses, as mesmas se repetem, com talvez mais armadilhas e andares maiores.

## Decisões

- D1 — O jato fica à vista e não pede desarme: passa-se na hora certa. O tempo que corre na tela entra no motor antes de
  cada ação, para o que se vê ser o que vale.
- D2 — A runa tira 35% da mana máxima de todos. Ninguém perde vida no lugar da mana.
- D3 — O alçapão leva a um andar já vencido, com a escada aberta, e guarda o de cima como estava.
- D4 — A armadilha própria do bioma é a primeira do andar em 60% das vezes; sem isso, quase não apareceria.
- D5 — O jato não aparece nos Elfos (71 a 80), para combinar com o bioma.
- D6 — Do andar 91 em diante: 40×40 casas, 12 a 17 salas, 5 lutas e 4 armadilhas.

D2 a D6 foram escolhas minhas, não discutidas antes. Os números ficam em `ARMADILHAS` e `MAPA.topo` (`balanceamento.ts`).

## Itens

- [x] `src/engine/types.ts`: os três tipos, `relogio` e `acima` na incursão
- [x] `src/engine/mapa.ts`: medidas por andar, armadilha do bioma e casa da queda
- [x] `src/engine/incursao.ts`: queimar, drenar, cair e voltar
- [x] `src/engine/conversao.ts`: versão 19, com jogo salvo da 18
- [x] `src/ui/Torre.tsx`: relógio do andar, queda e mana perdida
- [x] `src/ui/PrimeiraPessoa.tsx` e `src/ui/Mapa.tsx`: chama, boca do jato e buraco
- [x] `docs/GDD.md`: §5, §9 e medição

## Verificação

`npm run lint`, `npm run build`, `npm test`. No celular: esperar um jato apagar e passar; ficar na casa dele até acender;
cair num alçapão e subir de volta.
