# joystick-no-mapa — Joystick visível ao deslizar no mapa

**Estado:** `verificado` · 17/12/2026

## Pedido

Mostrar na tela da masmorra o controle que o deslizar já é por dentro: um anel onde o gesto se apoia e uma
bolinha sob o dedo, como os joysticks de jogo de celular. Só visual, sem tocar `src/engine` nem o salvo.
Pronto quando o anel aparece ao começar a deslizar, segue o dedo e some ao soltar, e o toque simples continua
sem mostrar nada.

## Classificação

Natureza: feature (visual) · Toca: `Mapa.tsx`, `gesto.ts`, `estilo.css`, `docs/GDD.md` · Dado externo:
nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md §5` — controle por deslizar e toque, interrupções do gesto
- `src/ui/gesto.ts` — apoio, `FOLGA` (12 px), `ALCANCE` (40 px), `seguirDedo`
- `src/ui/Mapa.tsx` — eventos de ponteiro, câmera por `transform` sem redesenhar
- **Referência:** a câmera de `src/ui/Mapa.tsx`, que se move sem render do React; o controle faz o mesmo

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quando o controle aparece | Só quando o toque vira deslizar (passa da `FOLGA`); o toque num destino não mostra nada |
| Q2 | Aparência | Anel de raio `ALCANCE` no apoio e bolinha no dedo, semitransparentes, no ouro da interface; vale também com mouse |
| Q3 | Caídos na fila | Sem efeito: a fila saiu |
| Q4 | Tamanho dos seguidores | Sem efeito: a fila saiu |
| Q5 | Espelhar o herói | Não será feito: os desenhos são de frente, espelhar só troca a arma de mão |
| — | Grupo em fila atrás do principal | Prototipado e descartado pelo usuário depois de ver com 5 no mapa |

**Premissas:** o controle é posto pelo DOM direto (ref + `style`), sem estado do React: o mouse/dedo manda
dezenas de eventos por segundo e o `Mapa` inteiro redesenharia a cada um. O raio do anel vem do `ALCANCE` de
`gesto.ts`, sem número repetido no CSS. Com o gesto interrompido (luta, baú), o controle fica até o dedo
sair, como o gesto. Não recebe toque (`pointer-events: none`).

**Pendências:** nenhuma

## Execução

1. [x] `src/ui/gesto.ts` — exportar `ALCANCE`
2. [x] `src/ui/Mapa.tsx` — controle (anel + bolinha) posto em relação ao mapa a cada movimento depois de
   deslizar, escondido ao tocar e ao soltar
3. [x] `src/ui/estilo.css` — aparência do anel e da bolinha
4. [x] `docs/GDD.md` — §5 controle: o joystick visível; a fila testada e descartada

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. celular (375 px): deslizar mostra o anel no ponto do toque e a bolinha sob o dedo;
  puxar longe arrasta o anel; soltar some; tocar numa casa distante não mostra nada. 2. desktop: o mesmo
  arrastando com o mouse; as setas do teclado não mostram nada.

## Revisão

- Conferir que o toque simples (sem passar da `FOLGA`) não deixa o controle visível.

## Segunda parte — faixa de controle

Pedido do usuário depois de ver o joystick: um lugar certo para andar. O pé da tela vira uma faixa fixa com o
**botão de ação à esquerda** e o **joystick à direita** (escolha do usuário, invertendo a proposta). Para caber,
a mochila vira ícone no cabeçalho, o log vira uma linha sobre o mapa e as cartas do grupo perdem o nome.

| # | Pergunta | Decisão |
|---|---|---|
| Q6 | Lado do joystick | Direita; ação à esquerda |
| Q7 | Joystick da faixa | Sempre visível e apagado no centro da metade direita; encostar em qualquer ponto dela vira o centro, sem folga (ali não há toque a separar); soltar volta ao centro |
| Q8 | Botão de ação | Descansar ou Subir, só quando dá para usar; sem nenhum, o lado fica vazio |
| Q9 | Log | Uma linha translúcida no alto do mapa com a última mensagem; tocar abre uma folha com as linhas guardadas |
| Q10 | Cartas | Sem nome, retrato menor, barras de PV e PM mantidas; o nome vai no rótulo da carta |
| Q11 | Deslizar no mapa e tocar num destino | Continuam valendo |

**Premissas:** o anel e a bolinha da faixa e os do mapa são postos pela mesma função; os dois mandam passos
pelo mesmo `deslizar` do `Torre.tsx`, com a mesma regra de soltar depois de uma interrupção. `.controles`,
`.fileira` e `.lutador .nome` seguem iguais nas outras telas: as mudanças ficam presas a `.torre`.

### Execução — segunda parte

5. [x] `src/ui/Joystick.tsx` (novo) — faixa do joystick e a função que põe anel e bolinha
6. [x] `src/ui/Mapa.tsx` — usar a função comum para o joystick flutuante
7. [x] `src/ui/Torre.tsx` — cabeçalho com ícone da mochila; linha do log sobre o mapa e folha do log; faixa com
   ação à esquerda e joystick à direita no lugar do rodapé; carta sem nome
8. [x] `src/ui/estilo.css` — faixa, botão de ação, linha do log, cartas menores na torre
9. [x] `docs/GDD.md` — §5 controle e §13 visual: a faixa, a mochila no topo, o log em uma linha

**Roteiro manual:** celular (375 px): a faixa cabe sem rolar a tela; o mapa não fica menor que antes; arrastar
em qualquer ponto da metade direita anda; ao parar num descanso aparece "Descansar" à esquerda; a linha do log
abre a folha; a mochila abre pelo ícone.

## Terceira parte — interações na faixa e loja em ícones

Pedido: toda interação ao lado do joystick em vez de na tela; e a loja da cidade com ícones e quantidades.

| # | Pergunta | Decisão |
|---|---|---|
| Q12 | Perigo e armadilha | Na faixa: aviso curto e "Ficar \| Lutar/Passar"; andar para outro lado também é ficar |
| Q13 | Convite | Na faixa com a carta e "Recusar \| Aceitar"; grupo cheio segue em folha (escolher quem sai não cabe) |
| Q14 | Luta | No lugar do mapa e das cartas; última linha do log por cima, folha com a luta inteira; controles na faixa; joystick apagado |
| Q15 | Loja | Grade de ícones da mochila, com quantidade e preço; o escolhido mostra efeito, limite e "Comprar por X"; achados também em ícones |

### Execução — terceira parte

10. [x] `src/ui/Torre.tsx` — perigo e convite na faixa; luta dentro da tela da torre com o mesmo cabeçalho
11. [x] `src/ui/Combate.tsx` — arena na vista, linha do log e folha do log, controles na faixa
12. [x] `src/ui/Joystick.tsx` — apagado sem `aoDeslizar`
13. [x] `src/ui/FolhasDaTorre.tsx` — convite em folha só com o grupo cheio
14. [x] `src/ui/Loja.tsx` — grade de ícones
15. [x] `src/ui/estilo.css` — faixa (lado a lado, aviso, carta pequena, desfecho), arena na vista, preço na grade;
    regras de carta da torre presas à fileira de baixo, para não pegar a arena
16. [x] `docs/GDD.md` — §5 interações na faixa; §10 loja em ícones
