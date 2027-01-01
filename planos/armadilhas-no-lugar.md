# armadilhas-no-lugar — armadilhas que fecham a passagem, alçapão de verdade e setas que não prendem

**Estado:** `implementado, falta jogar` · 01/01/2027 · branch `reliquias`

## Pedido

Em alguns biomas a armadilha não ocupa toda a largura. A pedra cai de teto alto ou de céu aberto, e os espinhos saem de onde não há
parede. O alçapão é um baque quando não se percebe e um desenho estranho quando se percebe: nos dois casos devia ser um buraco, com a
vista descendo nele. A meia caveira fica estranha na pilha. Às vezes, depois de virar de lado, a seta para a frente não responde.

## Decisões

**Premissas** (contestar aqui):

- A regra de largura que era de três biomas vale para todos.
- Pedra não aparece no Abismo: 37 das 38 medidas ficavam sob teto alto.
- Alçapão gasto ganha tábuas: o grupo passa por cima dele.
- O desenho dos controles não muda.

## Execução

1. [x] `src/engine/mapa.ts` — faixa de beirada a beirada em todo bioma, e o lugar que cada tipo pede
2. [x] `src/ui/alturas.ts` — usa a conta de teto alto do motor
3. [x] `src/ui/visao.ts` — câmera que se abaixa e se inclina, e casas que são buraco
4. [x] `src/ui/alcapao.ts`, `Poco.tsx` — buraco, piso que se parte, poço e o grupo se levantando
5. [x] `src/ui/Torre.tsx`, `Setas.tsx` — trocar de seta destrava, e vale o último dedo que encostou
6. [x] `src/ui/nichos/pecas.ts` — pilha sem a meia caveira
7. [x] `docs/GDD.md` — decisões e medições

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: no celular, cair por um alçapão sem perceber e depois de falhar ao desarmar; segurar a seta até uma armadilha, deslizar
  para o lado e de volta para a frente
