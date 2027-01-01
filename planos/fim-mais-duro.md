# fim-mais-duro — andares 81 a 100 mais difíceis e caveiras quebradas

**Estado:** `implementado, falta jogar` · 01/01/2027 · branch `reliquias`

## Pedido

Depois de jogar até o 92: as caveiras de enfeite são todas iguais e certinhas; numa pilha, umas têm de aparecer quebradas, e a que está
sozinha, às vezes. Do 81 em diante ficou fácil: só se gasta poção de mana. Mais dano em área, mais corte de cura e alguma outra
dificuldade no 81–90, e o 91–100 mais difícil também.

## Classificação

Natureza: balanceamento + ajuste visual · Toca: dados do motor, modelos 3D · Dado externo: nenhum · Nível: leve (o jogo salvo não muda)

## Contexto lido

- `docs/GDD.md` §9 — ferida e alvo no mais fraco, feitos para quebrar a dupla tanque + curandeiro
- `src/engine/dados/inimigos.ts`, `encontros.ts` — no Abismo, nenhum inimigo comum acertava todos
- `src/engine/invasores.ts` — o bando da caçada usa a força do bioma de onde desce
- **Referência:** `lamina_infernal` para a ferida, `labareda` para a área

## Decisões

**Premissas** (o pedido dava a direção; contestar aqui):

- "Carreiras" no ditado são as caveiras: a mandíbula que falta e o buraco só cabem nelas.
- A régua é o 71–76, "difícil, com derrotas", de que o jogador gostou.
- A outra dificuldade é o corte de cura no grupo todo, que o GDD já previa. Nada que tire mana.
- A caçada do 71–90 fica como estava.

**Pendências:** o 51 a 70 espera o próximo jogo do usuário.

## Execução

1. [x] `src/ui/nichos/pecas.ts` — os estragos e o sorteio da pilha
2. [x] `src/ui/nichos/*.ts`, `modelos.ts`, `passagens.ts`, `altos.ts`, `objetosDosTemas.ts`, `objetosDasMarcas.ts` — onde há caveira
3. [x] `src/engine/dados/habilidades.ts` — Chama Profana, Luz Cortante e Varredura
4. [x] `src/engine/dados/inimigos.ts` — sequências do Abismo e do Salão
5. [x] `src/engine/dados/biomas.ts` — força 1,70 e 1,55
6. [x] `src/engine/dados/balanceamento.ts` — reforço da caçada
7. [x] `src/ui/batidas.ts` — desenho de fogo e de luz nos golpes novos
8. [x] `docs/GDD.md` — decisões e medições

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: celular, um andar do 81 ao 90 e um do 91 ao 99, com o grupo de sempre; ver uma pilha de caveiras nas Catacumbas

## Revisão

- O simulador quase não gasta poção de vida nem agora: o aperto aparece em quedas dentro da luta. Conferir jogando.
- Subir a força do Abismo ou do Salão muda a caçada do bioma de baixo: acertar o `reforco` junto.
