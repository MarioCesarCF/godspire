# descanso-nivel-viagens — Sono no descanso, aviso de nível e cenas de viagem

**Estado:** `implementado` · 16/12/2026

## Pedido

Três animações curtas, só visuais. No descanso, o grupo "dorme": a tela fecha como pálpebras, toca uma cantiga e
a tela reabre. Ao subir de nível depois de uma luta, uma coroa sobe sobre a carta. Nas viagens (subir de andar,
ir à cidade, voltar à torre), uma transição rápida e fluida. Pronto quando as três aparecem no celular, podem ser
puladas onde forem longas e somem com "reduzir movimento".

## Classificação

Natureza: ajuste visual + conteúdo (música e arte) · Toca: torre, luta, cidade, troca de telas, CSS, sons,
scripts de arte e som · Dado externo: nenhum · Nível: leve

## Contexto lido

- `src/engine/incursao.ts §descansar, §receberXp`: o descanso recupera tudo e solta `recuperou`; o XP só vem de
  luta vencida, e `subiu_nivel` sai logo depois de `luta` e `ganhou_xp`
- `src/ui/Torre.tsx`: botões "Descansar" e "Subir ao andar N"; a folha de fim (cristal, derrota, vitória) tem
  "Ir à cidade"; o `Sinal` da tarefa anterior
- `src/ui/Cidade.tsx:133`: "Entrar no andar N" chama `entrarNaTorre`
- `src/ui/App.tsx`: troca Torre e Cidade sem transição
- `src/ui/sons.ts`, `scripts/montar-som.py`: `descanso` e `nivel` são melodias sintetizadas; músicas por nome
- `scripts/montar-arte.py §coroar`: a coroa `player/head/crown_gold2` do DCSS já é usada
- **Referência:** `Sinal` em `src/ui/Mapa.tsx` e `.numero` em `src/ui/estilo.css` (animação que recomeça com a
  `key`); `src/ui/Combate.tsx` para o fim da luta

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Visual do descanso | Pálpebras (faixas pretas de cima e de baixo) e, no escuro, "z z z" subindo sobre o herói |
| Q2 | Duração e pular | ~3 s: 0,8 s fechando, 1,5 s no escuro, 0,7 s abrindo; um toque pula; botões travados durante |
| Q3 | Cantiga | Sintetizada em `scripts/montar-som.py`, 6 a 8 notas lentas em ~2,5 s, substituindo o efeito `descanso`; a música da torre baixa durante o sono e volta |
| Q4 | Barras ao acordar | As barras de vida e mana do HUD enchem devagar só quando a tela clareia |
| Q5 | Coroa | Na tela de fim da luta, junto do "Vitória": coroa do DCSS sobe e brilha sobre a carta de quem subiu, com "Nível N"; vários, um de cada vez a 0,3 s; o som `nivel` sai do mapa e toca aqui, uma vez por coroa; com "Pular", aparecem ao terminar |
| Q6 | Teleportes | View Transitions API: subir de andar = íris fechando no herói e abrindo no andar novo; cidade → torre = íris abrindo no herói; cristal ou vitória → cidade = clarão azul-claro; derrota → cidade = escurecer mais lento (~1 s); os outros ~0,5 s; sem suporte, troca instantânea |
| Q5' | Nível, depois de ver (16/12) | A coroa saiu: cobria o herói. Fica o aviso "Novo nível!" no vão acima da carta, com o mesmo escalonamento e som |
| Q6' | Viagens, depois de ver (16/12) | A íris e o clarão saíram, por estranhos. Uma cena em pixel art cobre a tela e a troca acontece por trás: estrada com a cidade ao fundo, estrada com a torre ao fundo, escada de pedra dentro da torre (escolhida para subir de andar); na derrota, tela preta com "Você foi derrotado!". Rápido, mas visível (~1,3 s; derrota ~1,7 s) |
| Q7 | Ajustes, depois de ver (16/12) | "Novo nível!" vira letreiro em pixel art, letra preta com contorno dourado, sem fundo (o fundo translúcido também não agradou); sem a tela de derrota (a volta é direta); a cidade redesenhada como vila, sem a torre central que a fazia parecer castelo |

**Premissas:** o aviso de nível só aparece no fim da luta, porque o nível só sobe depois de luta; "reduzir movimento" troca
tudo por um corte seco e o som continua; nada muda em `src/engine` nem no jogo salvo; a coroa entra como desenho
próprio em `src/ui/arte` (o `arte.test.ts` cobra desenho que a tela pede).

**Pendências:** nenhuma.

## Execução

1. [x] `scripts/montar-som.py` — cantiga de ninar no lugar da melodia do `descanso`; gerar o arquivo em
   `src/ui/som/efeitos/descanso.mp3`
2. [~] divergiu (Q6'): `scripts/montar-arte.py` — sem coroa; desenha as três cenas de viagem (`viagens/`), 90 × 160,
   em pixel art próprio
3. [~] divergiu: `src/ui/audio.ts` não mudou — `useMusica(null)` em `src/ui/Torre.tsx` já baixa a música da torre,
   e ela volta de onde parou
4. [x] `src/ui/Torre.tsx` — sequência do sono ao descansar: pálpebras, "z z z", cantiga, botões travados, um toque
   pula; as barras enchem só ao clarear
5. [x] `src/ui/Torre.tsx` — passar à luta quem subiu de nível nela (os `subiu_nivel` logo depois de cada `luta`)
   e tirar o som `nivel` do mapa (`src/ui/sons.ts`)
6. [~] divergiu (Q5'): `src/ui/Combate.tsx` — "Novo nível!" acima da carta de quem subiu, um de cada vez, com o
   som; com "Pular", ao terminar
7. [~] divergiu (Q6'): `src/ui/transicao.ts` (novo) — guarda a viagem em curso e troca a tela quando a cena já
   cobre tudo; um segundo toque durante a viagem não faz nada. `src/ui/TelaDeViagem.tsx` (novo, em `App.tsx`)
   mostra a cena e a legenda
8. [x] `src/ui/Torre.tsx` — subir de andar e "Ir à cidade" (cristal, vitória ou derrota) passam pela transição
9. [x] `src/ui/Cidade.tsx` — "Entrar no andar N" passa pela viagem para a torre
10. [x] `src/ui/estilo.css` — pálpebras, "z z z", barras enchendo, "Novo nível!" e a tela de viagem
11. [x] `docs/GDD.md §13 Visual e §Som` — registrar o sono, a coroa, as transições e a cantiga

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual:
  1. Celular (375 px): descansar fecha a tela, mostra "z z z", toca a cantiga e reabre com as barras enchendo;
     tocar no meio pula; a música da torre volta.
  2. Celular: vencer uma luta em que alguém sobe de nível mostra "Novo nível!" acima da carta, com o som; com dois,
     um depois do outro; com "Pular", aparecem ao terminar; no mapa, o som não toca de novo.
  3. Celular: subir de andar (escada), sair pelo cristal (estrada com a cidade), cair (volta direta, sem cena) e
     entrar no andar pela cidade (estrada com a torre).
  4. Desktop com "reduzir movimento": as cenas aparecem paradas e os sons tocam.

## Revisão

- Conferir que nenhuma ação do jogo fica possível durante o sono (botões, setas, toque no mapa).
- Conferir que a transição não roda duas vezes quando o React renderiza de novo, e que o jogo já está salvo antes
  dela começar.
- Conferir o `arte.test.ts` com as cenas de viagem.
