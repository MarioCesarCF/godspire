# melhorias-andar-70 — som, caçada, armadilhas, dificuldade e buffs

**Estado:** `implementado, falta jogar no celular` · 2026-12-30

## Pedido

Anotações de quem jogou até o andar 70–76 com 4 personagens: volume regulável; caçada mais impactante, repetível e
menos feita para matar magos; alarme mais forte, gelo coerente com o bioma e com passo lento; andares 51–70 um pouco
mais difíceis; buffs e debuffs medidos e mais efetivos; sons de cura diferentes dos de ataque. Mana das classes
físicas: só alternativas, sem mexer.

## Classificação

Natureza: feature + balanceamento · Toca: `src/engine`, dados, jogo salvo, tela da torre, som · Dado externo: nenhum ·
Nível: completo (muda o formato do jogo salvo)

## Contexto lido

- `docs/GDD.md` §5, §9, §13 Som — regras de caçada, armadilhas, alvo de dificuldade e som
- `src/engine/invasores.ts`, `inimigos.ts`, `incursao.ts`, `mapa.ts`, `combate.ts` — sorteio, alarme, gelo, defesa
- `src/ui/audio.ts`, `sons.ts`, `BotaoSom.tsx`, `gravacao.ts`, `Torre.tsx` — som, preferências e aviso de hoje
- **Referência:** `src/ui/Folha.tsx` (aviso que trava a tela), `src/ui/BotaoSom.tsx` (opções de som),
  `scripts/montar-som.py --derivados` (som novo sem baixar nada)

## Medições (30/12)

Grupos 3 níveis abaixo do andar, peças Raras, 1 Lendário + 3 Épicos, poções no limite. "Magos" = Paladino, Necromante,
Feiticeiro e Druida; "atual" = Paladino, Berserker, Necromante e Druida. 40 incursões por andar, margem de até ±15 pontos.

**Dificuldade (andar completo, magos / atual):**

| Andares | Hoje | Força +10% | Força +20% |
|---|---|---|---|
| 38–48 | 100 / 100% | – | – |
| 52–58 | 98–100 / 100% | 83–95 / 90–98% | 63–70 / 60–75% |
| 62–68 | 100 / 100% | 100 / 98–100% | 88–95 / 88–100% |
| 70 | 100 / 38% | – | – |
| 72 | 13 / 35% | – | – |

O 40 também sai fácil para este grupo: quem passou por lá era mais fraco, então o simulador não mostra o "mediano" sentido.

**Caçada no 65 (vitória, grupo cheio, 2 níveis abaixo; magos / atual):** 4 arqueiros 0 / 0%; guerreiro + 2 arqueiros +
sacerdotisa 0 / 10%; guerreiro + 2 arqueiros + maga 0 / 7%. Com um arqueiro só: guerreiro, arqueiro, maga e
sacerdotisa 82 / 88%; 2 guerreiros, arqueiro e sacerdotisa 16 / 57%; 2 guerreiros, arqueiro e maga 2 / 40%. No 55 e no 75
os bandos de hoje dão de 74 a 100%.

**Alarme (alcance → ninguém atende com 4 lutas / com 2 lutas sobrando):** 10 (hoje) → 14 / 38%; 14 → 4 / 18%; 18 → 0 / 5%.

**Mana (vida cheia, só +5% por vitória, sem poção):** o Berserker fica sem mana na 4ª luta seguida e o Paladino, na 5ª ou
6ª; Necromante e Druida aguentam 7 ou mais. O andar do 51 em diante tem 7 lutas.

**Buffs (andar 66, habilidade no 1º espaço, contra um golpe da classe no mesmo espaço):**

| Situação | Habilidades |
|---|---|
| Valem a vez | Canção de Coragem, Aura de Coragem, Bênção, Mantra, Ruína, Maldição Profunda (matam mais rápido e protegem); Juramento, Bastião, Égide Divina, Dissonância, Cortina de Fumaça, Julgamento (protegem, sobretudo no chefe) |
| Protegem pouco | Postura Defensiva (1,9 ponto de vida na luta, 6 no chefe), Muralha, Proteção Divina, Escudo Sagrado, Escudo Arcano |
| Pior ou igual a bater | Grito de Guerra, Fúria Ancestral, Mira Apurada, Quebra-Armadura, Maldição da Fraqueza, Maldição da Carne |

- A Postura corta 17% do golpe físico no nível 30 e 22% no 70, e nada do mágico (3 em cada 10 golpes na luta do 72).
  Usá-la alonga a luta comum em ~4 ações, o que devolve parte do dano evitado.
- **Durar mais não resolve:** +2 turnos não mudou quase nada, porque 3 turnos já cobrem o ciclo de 4 ações.
- Ajuste testado → efeito: Postura 80% + 40% de Defesa mágica: proteção de 1,9 para 3,9 (chefe, 6,0 para 8,9). Grito 30% em
  Ataque e Magia: de +0,9 para −4,4 ações (chefe, −7,5). Escudo Arcano 35% nas duas defesas: de 1,8 para 3,7. Fúria 80%,
  Mira 60%, Maldição da Fraqueza e da Carne com dano junto: melhoram, mas seguem perto de empatar com o golpe.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Bando dos Elfos na caçada | Dois bandos, um arqueiro cada, só na caçada; se ficar fácil, dois arqueiros |
| Q2 | Como a caçada volta depois de 30 andares | 30 guardiões vencidos no bioma; a chance recomeça do zero |
| Q3 | Alarme: alcance e patrulha | 18 casas, e patrulha se ninguém puder atender |
| Q4 | Passo com gelo | 0,34 s por casa, até a próxima luta ou o descanso |
| Q5 | Quanto endurecer 51–70 | Vulcão 1,265 e Cidadela 1,57; Colosso compensado |
| Q6 | Buffs fracos | Subir as fracas; as de ataque ferem e aplicam o efeito juntas |
| Q7 | Gelo também fora do Abismo | Sim |

| Q8 | Mana das classes físicas | O Ataque de todos devolve 5% da mana; o de quem usa arma mágica sai da Magia; poção de mana no baú, 30% |
| Q9 | Caçadas do 71 ao 100 | Mais dano em área e no mais ferido; Reflexo com 70% da vida e 90% do ataque e da defesa |
| Q10 | Golpes dos inimigos por porcentagem | Fica como está, no primeiro de pé; rever depois de jogar as mudanças de 30/12 |

**Premissas:**
- Volume: um controle para música e outro para sons, de 0 a 100%, ao lado das chaves que já existem.
- Aviso da caçada: trava a tela e o relógio dos inimigos até fechar; os 8 s de folga só contam depois. Diz de onde vieram, que
  não desistem, que dá para fugir pelo cristal ou pela escada e que vencer dá uma peça Épica ou melhor. O Reflexo tem texto próprio.
- Caçada: música própria enquanto o bando estiver vivo no andar, feita a partir da faixa da torre, sem baixar arquivo.
- Só conta para os 30 o andar com o guardião vencido, e nunca há dois bandos no mesmo andar.
- Gelo: não aparece no Coração do Vulcão. Veneno na Cidadela de Ferro fica. O passo lento acaba com a luta seguinte ou o descanso.
- Do 71 em diante a dificuldade fica como está.

**Pendências:** jogar no celular e ouvir os sons; depois, rever a Q10.

## Execução

Uma entrega por bloco, em branch; o push na `main` publica.

**A. Som**
1. [x] `src/ui/gravacao.ts` — volumes nas preferências; quem já tem preferência gravada começa em 100%
2. [x] `src/ui/audio.ts` — um ganho geral para a música e outro para os efeitos, ajustados na hora
3. [x] `src/ui/BotaoSom.tsx` — os dois controles; soltar o de sons toca uma amostra
4. [x] `src/ui/sons.ts` — cura e buff deixam de abrir com `magia`, o mesmo som do feitiço de ataque
5. [x] `scripts/montar-som.py` — cura calma e harmoniosa, sintetizada como a do descanso

**B. Caçada**
6. [x] `src/ui/Torre.tsx` — aviso que trava a tela, com o relógio parado
7. [x] `src/ui/mensagens.ts` — textos do aviso, com o bioma de origem e a recompensa
8. [x] `scripts/montar-som.py` — faixa `cacada`, derivada da `torre`
9. [x] `src/ui/sons.ts` — a música nova e quando ela toca
10. [x] `src/engine/dados/encontros.ts` — bandos próprios da caçada (Q1)
11. [x] `src/engine/types.ts` — `Invasoes` passa a contar os andares vencidos depois da caçada
12. [x] `src/engine/invasores.ts` — sorteio que recomeça (Q2)
13. [x] `src/engine/conversao.ts` — versão 18: `vieram` começa a contar do zero
14. [x] `src/engine/salvos-teste/versao-17.json` — salvo gerado pela versão publicada

**C. Armadilhas**
15. [x] `src/engine/dados/balanceamento.ts` — biomas proibidos por armadilha, alcance do alarme, passo com gelo
16. [x] `src/engine/mapa.ts` — sorteio respeita o bioma; patrulha escondida, se aprovada (Q3)
17. [x] `src/engine/inimigos.ts` — quem atende ao alarme
18. [x] `src/engine/incursao.ts` — o passo do grupo gelado gasta mais tempo do relógio (Q4)
19. [x] `src/ui/Torre.tsx` — animação do passo no mesmo tempo do motor

**D. Dificuldade**
20. [x] `src/engine/dados/biomas.ts` — força do Vulcão e da Cidadela (Q5)
21. [x] `src/engine/dados/inimigos.ts` — Colosso compensado: o 70 já é difícil para o grupo atual

**E. Buffs**
22. [x] `src/engine/dados/habilidades.ts` — ajuste das fracas (Q6)
23. [x] `src/ui/descricoes.ts` — conferir se o texto acompanha os efeitos novos

**Todos**
24. [x] `docs/GDD.md` — decisões e medições de cada bloco

## Resultado

Dificuldade e caçadas medidas de novo: números no GDD, §5 e §9. Do 71 em diante nada foi endurecido, e os buffs e a mana
deixaram o 72 mais fácil para o grupo com Berserker (35 → 60%).

## Análise: golpes por porcentagem (30/12, nada mudou no jogo)

Só o golpe comum dos inimigos, que hoje vai no primeiro de pé. Medido numa cópia do motor, 24 incursões por célula (margem
de até ±20 pontos), 3 níveis abaixo, com poções.

| Regra | Dano no Paladino / nas criaturas / nos outros três | Quedas por luta no 82 |
|---|---|---|
| Hoje | 58–65 / 21–26 / 12–20% | 0,45–0,54 |
| 50/25/15/10 pela posição | 25–26 / 23–27 / 46–51% | 0,42–0,67 |
| 70/15/10/5 pela posição | 37–41 / 22–25 / 34–41% | 0,40–0,49 |
| Peso da classe: guerreiros e criaturas 4, meio 2, magos 1 | 18–24 / 38–44 / 34–44% | 0,31–0,45 |

| Andar completo | Hoje | 50/25/15/10 | 70/15/10/5 | Peso da classe |
|---|---|---|---|---|
| Berserker no grupo: 72 / 85 | 71 / 71% | 21 / 79% | 21 / 79% | 29 / 75% |
| Feiticeiro no grupo: 72 / 85 | 25 / 71% | 0 / 42% | – | – |
| Cavaleiro, Atirador, Feiticeiro e Sacerdote: 45 / 56 | 100 / 42% | 96 / 75% | 100 / 92% | 96 / 92% |

Com 50/25/15/10 e a força de todos os biomas 8% menor, o grupo com Berserker faz 50% no 72 e 83% no 85.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Balanceamento: repetir as medições acima depois dos blocos D e E, juntos, porque um compensa o outro
- Roteiro manual: 1. celular (375 px): mexer nos volumes com a música tocando; entrar num andar com caçada, ver o aviso, ouvir a
  música e fugir pelo cristal; pisar no gelo e andar 2. desktop: o mesmo pelas setas, na primeira pessoa e no mapa

## Revisão

- Conferir que o relógio dos inimigos não anda com o aviso aberto, inclusive ao reabrir o jogo no meio da caçada.
- Conferir que inimigos que usam as habilidades ajustadas em E não mudaram (Rei Goblin usa o Grito de Guerra).
- A força dos biomas também vale para o bando que desce deles: subir a Cidadela endurece a caçada do 51 ao 60.
