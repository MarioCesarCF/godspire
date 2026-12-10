# fase-3b-biomas — Elementos e os biomas 2 a 4

**Estado:** `verificado, publicado` · 2026-12-09

## Pedido

Dar conteúdo próprio aos andares 11 a 40 (três biomas com inimigos, chefes e cores próprias) e fazer os
elementos valerem na luta. Pronto quando dá para ver na cidade a que o bioma é fraco, preparar o grupo
para isso, sentir a diferença na luta e subir do 11 ao 40 com dificuldade e ritmo dentro do alvo.

**Fora do escopo:** biomas 5 a 10 (próxima parte), arma com elemento, efeitos como queimar e congelar,
fraqueza ou resistência nos personagens, novo formato de mapa, classes avançadas.

## Classificação

Natureza: feature · Toca: combate, dados de inimigos e encontros, telas · Dado externo: nenhum ·
Nível: completo (acaba publicada e há jogos salvos)

## Contexto lido

- `docs/GDD.md` §5, §9, §15 — 10 biomas propostos; elementos adiados para esta fase
- `src/engine/dados/encontros.ts` — grupos por faixa de andar; acima do 10 repetem o 1º bioma
- `src/engine/eventos.ts` — `inimigosDoEvento` calcula o encontro na hora, pela semente: nada do bioma
  fica gravado no jogo salvo
- `src/engine/combate.ts` — o dano direto e o veneno calculam o valor em dois pontos separados
- `src/engine/dados/catalogo.test.ts` — exige 50 habilidades, todas de classe; as de inimigo mudam isso
- Simulador, 60 andares por caso (margem de uns 10 pontos), andares 10/15/20/40/60/100: sem peças
  62/50/78/82/82/90; com peças Comuns 90/68/88/98/97/93; andares jogados para subir um nível
  2,4/3,7/3,1/4,2/4,8/5,9
- **Referência:** `src/engine/dados/inimigos.ts` (modelo de inimigo) e `src/ui/Retrato.tsx` (estilo dos SVG)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Tamanho | Em partes. Agora, elementos e os biomas 2 a 4 (andares 11 a 40). Acima do 40, os 4 biomas prontos se repetem em ordem |
| Q2 | Elementos | Fogo, gelo, raio, luz e veneno. Golpe físico comum não tem elemento |
| Q3 | Efeito | Fraqueza: +50% de dano. Resistência: −50%. Sem imunidade. Só os inimigos têm |
| Q4 | Grupo sem Mago | Nenhum inimigo resiste a golpe físico. A calibragem confere um grupo sem Mago em cada bioma |
| Q5 | Biomas | 11–20 Catacumbas (fraco a luz, resiste a veneno); 21–30 Cavernas de Gelo (fogo; gelo); 31–40 Ruínas Alagadas (raio; fogo). Nem todo inimigo segue a regra |
| Q6 | Informação | Ao escolher o andar, a cidade mostra o bioma, a fraqueza e a resistência mais comuns. Na luta, o golpe sai como "fraco" ou "resistiu" |
| Q7 | Visual | Cores próprias de chão, parede e luz; retrato em SVG para cada inimigo. Mapa com o mesmo formato |
| Q8 | Dificuldade | Do 11 ao 40, 60–70% com nível = andar e peças Comuns do andar. Andares 1 a 10 não mudam |
| Q9 | Ritmo | Cerca de 3 andares jogados por nível, do 11 ao 40, com mais XP por inimigo |

**Inimigos** (comuns; guardião; grande chefe):

| Bioma | Comuns | Guardião | Grande chefe |
|---|---|---|---|
| Catacumbas | Zumbi, Fantasma, Rato Gigante (sem fraqueza a luz), Cultista (cura; fraco a veneno) | Cavaleiro Morto | Lich |
| Cavernas de Gelo | Lobo Branco, Elemental de Gelo, Troll da Neve, Morcego (fraco a raio) | Yeti | Rainha do Gelo |
| Ruínas Alagadas | Homem-Peixe, Água-Viva, Caranguejo (muita defesa; fraco a gelo), Sereia (cura; fraca a veneno) | Tritão | Hidra |

**Premissas:**
- O 1º bioma ("Covil dos Goblins") não ganha fraquezas, para não mexer no começo já calibrado.
- Elemento por habilidade: Bola de Fogo, fogo; Nevasca, gelo; Raio, raio; Luz Sagrada e Martelo Sagrado,
  luz; todo veneno, veneno. Seta Mágica e Ruptura Mágica ficam sem elemento.
- Numa habilidade que bate e envenena, só o veneno tem elemento. A Lâmina Encantada torna o golpe mágico,
  mas sem elemento.
- Ataques dos inimigos podem ter elemento no nome e no tema, sem efeito próprio sobre o grupo.
- Dificuldade e XP do bioma são fatores nos dados, aplicados sobre a curva atual; os andares 1 a 10 usam 1.
  Acima do 40 vale o fator do último bioma pronto.
- O jogo salvo não muda de formato. Quem está acima do andar 10, mesmo no meio de um andar, encontra o
  bioma novo na próxima luta.
- O mínimo de Rara do grande chefe vale também nos andares 20, 30 e 40.
- Só vai para a `main`, e ao ar, com autorização.

**Pendências:** retorno do Mario sobre o teste no celular (Fases 4b a 5b) — não bloqueia

## Execução

### Dados
1. [x] `src/engine/dados/balanceamento.ts` — multiplicadores de fraqueza e resistência (Q3)
2. [x] `src/engine/dados/habilidades.ts` — elemento nas habilidades de classe; habilidades próprias dos
   inimigos, separadas das de classe
3. [x] `src/engine/dados/biomas.ts` — nome, fraqueza e resistência mais comuns, grande chefe, fatores de
   força e de XP, e qual bioma vale em cada andar, com a repetição acima do 40
4. [x] `src/engine/dados/inimigos.ts` — 18 inimigos novos, com fraqueza e resistência; a escala passa a
   usar os fatores do bioma
5. [x] `src/engine/dados/encontros.ts` — encontros por bioma: lutas, emboscadas e guardião para 5 membros

### Motor
6. [x] `src/engine/types.ts` — elemento no dano e no veneno; fraqueza e resistência na ficha; resultado do
   elemento nos eventos de combate, opcional
7. [x] `src/engine/combate.ts` — multiplicador num ponto só, usado pelo dano direto e pelo veneno
8. [x] `src/engine/eventos.ts` — encontro e grande chefe pelo bioma do andar
9. [x] `src/engine/log.ts` — "fraco" e "resistiu" na linha do golpe

### Testes
10. [x] `src/engine/combate.test.ts` — fraqueza, resistência e neutro, no golpe e no veneno; golpe físico
    nunca muda
11. [x] `src/engine/dados/catalogo.test.ts` — habilidades de inimigo à parte das 50; todo bioma tem luta,
    emboscada, guardião e grande chefe; a fraqueza anunciada é a da maioria; andares 1 a 10 com os mesmos
    atributos de hoje
12. [x] `src/engine/eventos.test.ts` — bioma certo nas viradas 10/11, 20/21, 30/31 e 40/41; grande chefe
    de cada bioma
13. [x] `src/engine/conversao.test.ts` — salvo no meio de um andar acima do 10 abre e luta

### Calibragem
14. [x] `scripts/simular.ts` — andares até o 40, com peças Comuns, grupo sem Mago, grupo com o elemento
    certo, e andares jogados por nível
15. [x] `src/engine/dados/biomas.ts` — fatores ajustados até o alvo de Q8 e Q9

### Telas
16. [x] `src/ui/RetratosInimigos.tsx` — retratos dos inimigos, separados dos de personagem: os 7 atuais,
    vindos de `Retrato.tsx`, e os 18 novos
17. [x] `src/ui/descricoes.ts` — nome dos elementos e elemento na descrição da habilidade
18. [~] divergiu: em `src/ui/Cidade.tsx`, no rodapé fixo da aba Grupo. Com muitos andares na lista, o
    aviso no topo sairia da tela — bioma, fraqueza e resistência do andar escolhido
19. [x] `src/ui/Mapa.tsx` — cores e luz do bioma
20. [x] `src/ui/Torre.tsx` — nome do bioma ao entrar no andar
21. [x] `src/ui/Combate.tsx` — golpe fraco ou resistido distinguível sem depender só da cor
22. [x] `src/ui/estilo.css` — cores por bioma e a indicação na luta

### Documentos
23. [x] `docs/GDD.md` — §5 (biomas), §9 (elementos e dificuldade), §14 (medições) e §15 (3b em duas partes)

## Divergências

- **Acima do andar 40, só o XP fica com o fator do último bioma.** A força é a do próprio bioma: com a das
  Ruínas, os goblins do andar 41 ficariam impossíveis. Em troca, do 41 ao 50 a torre fica mais fácil que no
  40 (91 a 93% com peças Comuns), até a Fase 3c.
- **Inimigos do gelo com mais defesa mágica** do que no primeiro desenho: sem isso, o grupo sem Mago ficava
  até 22 pontos atrás.
- **Habilidades dos inimigos sem elemento nos dados:** o grupo não tem fraquezas, então não mudaria nada.
- **Nome dos inimigos em duas linhas na luta:** os novos são compridos e o número era cortado.

## Resultado do simulador

100 andares por caso, em %, peças Comuns do andar, salvo a última linha:

| Andar | 11 | 15 | 20 | 21 | 25 | 30 | 31 | 35 | 40 |
|---|---|---|---|---|---|---|---|---|---|
| Grupo esperado | 71 | 66 | 79 | 62 | 64 | 74 | 67 | 69 | 65 |
| Preparado para o elemento | 79 | 73 | 90 | 92 | 91 | 96 | 96 | 96 | 100 |
| Sem Mago, 2 Ladinos | 63 | 52 | 73 | 54 | 57 | 68 | 76 | 76 | 74 |
| Sem Mago, 2 Arqueiros | 72 | 66 | 84 | 60 | 58 | 70 | 77 | 75 | 72 |
| Andares por nível | 2,5 | 3,0 | 2,7 | 2,9 | 3,2 | 2,7 | 2,9 | 3,0 | 2,7 |
| Grupo esperado sem peças | 45 | 36 | 47 | 33 | 46 | 50 | 38 | 35 | 30 |

Fora da faixa de 55 a 75: andar 20 (79) e andar 13 (81 a 84 em medições de 150 e 200 andares).

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Simulador, com 100 andares por caso:
  - andares 1 a 10 idênticos aos de hoje (60/73/69/66/70/62 sem peças)
  - andares 11, 15, 20, 25, 30, 35 e 40, com peças Comuns: 60–70%, com tolerância de 5 pontos para cada
    lado; sem queda brusca na virada de bioma
  - grupo sem Mago: no máximo 15 pontos abaixo do grupo esperado
  - andares por nível: entre 2,5 e 3,5
- Roteiro manual, celular (375 px):
  1. Na cidade, trocar o andar entre 10, 11, 21 e 31: bioma, fraqueza e resistência acompanham.
  2. Entrar em cada bioma: cores legíveis, token e inimigos visíveis no chão novo.
  3. Lutar com Mago de Bola de Fogo nas Cavernas de Gelo e nas Ruínas: "fraco" e "resistiu" aparecem.
  4. Vencer um grande chefe novo e passar ao bioma seguinte.
  5. Abrir um salvo parado acima do andar 10 e continuar.
- Roteiro manual, desktop: mapa e luta dentro da coluna, console sem erros

## Revisão

- A fraqueza mostrada na cidade sai dos dados do bioma, e o teste garante que ela vale para a maioria.
- O multiplicador não é aplicado duas vezes no veneno (ao aplicar e a cada turno).
- Nenhum inimigo resiste a golpe físico, nem por defesa fora da curva que anule Guerreiro e Arqueiro.
- Com a mesma semente, as lutas dos andares 1 a 10 dão o mesmo resultado de antes.
