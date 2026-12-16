# animacoes — Animações simples na luta, na armadilha e no baú

**Estado:** `implementado` · 16/12/2026

## Pedido

Dar mais leitura e vida à luta e aos acontecimentos do mapa com animações curtas, só visuais (CSS/DOM),
sem tocar as regras de `src/engine`. Pronto quando a luta mostra o número do golpe, o crítico, a cor do
elemento, a queda e a esquiva, e o mapa mostra a armadilha e o baú, tudo cabendo no 2× e desligado com
`prefers-reduced-motion`.

## Classificação

Natureza: ajuste visual · Toca: tela de luta, mapa e HUD da torre, CSS · Dado externo: nenhum · Nível: leve

## Contexto lido

- `src/ui/Combate.tsx` — momentos a cada 900 ms (ação) e 500 ms (consequência), divididos pela velocidade:
  250 ms no 2×
- `src/ui/reproducao.ts` — monta o `Momento` (ator, alvo, efeito, reação, som); guarda a habilidade em curso
- `src/engine/types.ts §EventoCombate` — `dano` traz `valor` e `critico`; existe `esquiva`; o elemento está
  em `HABILIDADES[h].efeitos`
- `src/ui/estilo.css` (~1000–1066, 1131) — `apanhar`, `curar`, `.reacao`, investida em `.lutador.agindo`,
  `reduced-motion` global
- `src/ui/Torre.tsx` — o acontecimento do passo é aplicado no fim da rota (`emCurso`); cartas do grupo no HUD
- `src/ui/Mapa.tsx` / `src/engine/exploracao.ts §eventosVisiveis` — baú e armadilha somem ao serem resolvidos
- `docs/GDD.md §13 Visual`
- **Referência:** `src/ui/Combate.tsx:77` (troca de `key` a cada golpe para a animação recomeçar) e `.reacao`
  em `src/ui/estilo.css` (rótulo sobre o retrato)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Números de dano e cura | Sim: sobem e somem sobre o retrato; dano vermelho-claro (`−34`), cura verde (`+20`); não cobrem o rótulo de reação |
| Q2 | Crítico | Número maior com "!" e tremida mais forte |
| Q3 | Cor do elemento | O clarão do `apanhar` ganha a cor do elemento (fogo laranja, gelo azul, raio amarelo, luz branca, veneno verde, inclusive o dano de veneno por turno); sem elemento, clarão atual |
| Q4 | Queda | A carta tomba um pouco e esmaece até o estilo `caido`, uma vez; ao reviver, o brilho de cura que já existe |
| Q5 | Esquiva | Pulinho para o lado e rótulo "Esquivou", no estilo do "Resistiu" |
| Q6 | Armadilha no mapa | Clarão vermelho e tremida no herói do mapa, e as cartas do HUD tremem com o número do dano |
| Q7 | Baú | Brilho dourado sobre o herói ao abrir, sem arte nova |
| Q8 | Armadilha desarmada | Sem animação |

**Premissas:** as durações acompanham a velocidade da luta (variável CSS vinda de `velocidade`) para caber nos
250 ms do 2×; só `transform`, `opacity` e `filter`, como as animações atuais; nada muda no jogo salvo (ver item 0); a investida fica como está; `prefers-reduced-motion` continua desligando tudo (a regra global já
cobre); os números são `aria-hidden`, porque o log já diz o mesmo.

**Pendências:** nenhuma.

## Execução

0. [~] divergiu: `src/engine/combate.ts` / `src/engine/types.ts` — o evento `dano` do log passa a levar o
   `elemento` do efeito. Deduzir pela habilidade erraria na Chuva Elemental (três elementos) e nas passivas que
   golpeiam junto. O log não é salvo e nenhuma regra muda.
1. [x] `src/ui/reproducao.ts` — o `Momento` passa a levar o valor do golpe ou da cura, o crítico, o elemento do
   golpe (o veneno por turno leva veneno) e a esquiva como efeito próprio
2. [x] `src/ui/reproducao.test.ts` — cobrir valor, crítico, elemento (incluindo veneno por turno e golpe sem
   elemento) e esquiva
3. [x] `src/ui/Combate.tsx` — número flutuante, classe de crítico, cor do elemento, queda e esquiva no
   lutador atingido; a velocidade vira variável CSS da tela
4. [x] `src/ui/estilo.css` — animações de número, crítico, cor por elemento, tombar, esquiva, armadilha e
   baú no mapa e tremida das cartas do HUD, com duração escalada pela velocidade
5. [x] `src/ui/Torre.tsx` — ao aplicar o fim do passo, marcar armadilha (com os danos por membro) ou baú
   aberto, para o mapa e o HUD animarem; `armadilha_desarmada` não anima
6. [x] `src/ui/Mapa.tsx` — clarão vermelho com tremida ou brilho dourado sobre o token, recomeçando a cada
   acontecimento
7. [x] `docs/GDD.md §13 Visual` — registrar as animações decididas

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual:
  1. Celular (375 px), luta no 1× e no 2×: o número aparece sobre o alvo e some antes do próximo; o crítico
     fica maior; uma habilidade de fogo deixa o clarão laranja; uma queda tomba a carta; uma esquiva mostra
     "Esquivou"; o "Pular" não deixa animação presa.
  2. Celular, mapa: pisar numa armadilha mostra o clarão no herói e o dano nas cartas do HUD; abrir um baú
     mostra o brilho dourado; uma armadilha desarmada não anima.
  3. Desktop com "reduzir movimento" ligado no sistema: nada anima e a luta segue legível pelo log.

## Revisão

- Conferir que o número e o rótulo de reação não se sobrepõem na carta pequena do celular.
- Conferir que nenhuma animação passa de 250 ms no 2× (consequência) nem deixa a carta deslocada ao terminar.
- Conferir a ordem no fim do passo em `Torre.tsx`: a animação do mapa sai junto com a narração e o som, não
  antes.
