# passagens-e-gatilhos — Alvos da poção, passagens secretas e armadilhas de cada bioma

**Estado:** `verificado` · 30/12/2026

## Pedido

Na mochila, os botões de quem recebe a poção em linhas certas: 1 sozinho; 2 lado a lado; 3 em 2 + 1; 4 em 2 + 2.
Passagem secreta própria de cada bioma, que não fique torta quando o corredor secreto segue para o lado.
No lugar do botão das armadilhas, algo só de cada bioma que diga também qual é a armadilha.

## Classificação

Natureza: ajuste visual · Toca: mochila, primeira pessoa · Dado externo: nenhum · Nível: leve

## Contexto lido

- `src/ui/FolhasDaTorre.tsx` — `Alvos` usa `.controles`, que quebra linha pela largura do nome.
- `src/ui/PrimeiraPessoa.tsx` — a passagem é uma figura plana no meio da casa, sempre virada para a câmera: no canto, tapa a curva.
- `docs/GDD.md §13` — armadilhas na tela, arte da primeira pessoa.
- **Referência:** `portaDaEscada` (`src/ui/modelos.ts`) para a porta na parede; `src/ui/nichos.ts` para malhas com cache próprio.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Como mostrar qual é a armadilha | Cor de hoje no objeto do bioma e um sinal do tipo no piso em volta |
| Q2 | O que mostrar na passagem descoberta | Moldura do bioma na parede e a folha aberta para dentro, no lado em que o corredor não passa |

**Premissas:** o jato segue sem gatilho (chão queimado e boca na parede) e o alçapão pisado segue aberto. A visão de cima,
desligada para jogos novos, mantém os desenhos dela. Nada muda no motor nem no jogo salvo: as faces da passagem saem do mapa.
Com chão conhecido em dois lados da porta, há moldura nos dois; sem lado livre, não há folha.

**Pendências:** nenhuma

## Execução

1. [x] `src/ui/FolhasDaTorre.tsx` — grade própria para os alvos
2. [x] `src/ui/estilo.css` — duas colunas; o último ímpar ocupa a linha
3. [x] `src/ui/passagens.ts` — faces da passagem, moldura e folha de cada bioma, parede furada com a textura do andar
4. [x] `src/ui/gatilhos.ts` — objeto de cada bioma nos três estados e sinal de cada tipo
5. [x] `src/ui/PrimeiraPessoa.tsx` — usa os dois; sai a figura plana da passagem
6. [x] `src/ui/visao.ts` — a parede furada tem a mesma luz da parede ao lado
7. [x] `src/ui/modelos.ts` — saem os botões
8. [x] `src/ui/passagens.test.ts` e `src/ui/gatilhos.test.ts` — todo bioma e tipo, medidas, e faces em andares gerados
9. [x] `docs/GDD.md` — decisões novas

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. 375 px: poção de mana com 1, 2, 3 e 4 sem mana. 2. Passagem reta e de canto, por fora e por dentro, em cada
  bioma. 3. Gatilho de cada bioma e sinal de cada tipo, ativo, pisado e desarmado.

## Revisão

Conferir que a passagem não descoberta segue sem nada que a denuncie.
