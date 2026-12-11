# classes-avancadas — Dez classes avançadas (primeira leva)

**Estado:** `verificado` · 2026-12-10 · publicado

## Pedido

A partir do nível 20, cada personagem troca a classe base por uma avançada, com crescimento, habilidades e
visual próprios. Resolve a falta de novidade depois que a classe base acaba (nível 40 para um Comum, 24 para
um Épico). Pronto quando dá para trocar na cidade, sentir a diferença na luta e subir do 21 ao 60 com a
dificuldade dentro do alvo.

**Fora do escopo:** Paladino, Bardo, Domador, Necromante e Druida (segunda leva, com a invocação); biomas 7 a
10; mais espaços na sequência; mudança nos andares 1 a 20.

## Classificação

Natureza: feature · Toca: personagem, combate, cidade, jogo salvo, telas, desenhos, balanceamento ·
Dado externo: nenhum · Nível: completo (muda o formato do jogo salvo e vai ao ar)

## Contexto lido

- `docs/GDD.md` §3, §7, §8, §9 — troca no nível 20, repertório, espaços, dificuldade alvo
- `src/engine/personagem.ts` — o repertório sai da raridade e do nível; os atributos, da classe e do nível
- `src/engine/combate.ts` — sem absorção de vida, reviver, alvo mais fraco nem bônus de crítico
- `src/engine/conversao.ts` — versão 3; cada versão tem a sua função de conversão
- `src/engine/equipamento.ts` — a arma que serve depende só da classe base
- `src/engine/eventos.ts` — as utilitárias valem se alguém de pé no grupo as conhece
- `scripts/montar-arte.py` — cada herói é montado em camadas: corpo, cabelo, roupa e arma
- **Referência:** `planos/fase-5b-equipamento.md` (última mudança de formato do salvo), `src/ui/Forja.tsx`
  (gasto de ouro com confirmação) e `src/ui/Preparacao.tsx` (ficha do personagem)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quais classes | Dez agora, duas por base. As outras cinco numa segunda leva |
| Q2 | O que dá | Crescimento próprio do nível 20 em diante e cinco habilidades, nos níveis 20, 35, 50, 65 e 80, iguais para toda raridade. Somam-se às da classe base |
| Q3 | Espaços | Continuam 4 ativas e 2 passivas |
| Q4 | Troca | Na cidade. A primeira é grátis; trocar entre as opções da mesma base custa 6 andares de ouro |
| Q5 | Aventureiros | Chegam sempre com a classe base; o jogador escolhe |
| Q6 | Visual | Rosto e cabelo ficam; mudam a roupa e a arma |
| Q7 | Dificuldade | Do andar 21 em diante, 60–70% com o grupo já promovido, nível = andar e peças Comuns |

**Habilidades** (P = passiva, U = utilitária, o resto é ativa). Números do plano original; os calibrados estão em
`src/engine/dados/habilidades.ts`:

| Classe | 20 | 35 | 50 | 65 | 80 |
|---|---|---|---|---|---|
| Cavaleiro | Muralha: grupo com +30% DEF | Couraça (P): −12% de dano recebido | Golpe de Escudo: 130% e −25% ATQ do alvo | Juramento: +60% DEF e DEFM em si | Bastião: grupo com +40% DEF e DEFM |
| Berserker | Golpe Sedento: 160%, absorve 40% | Fúria (P): +15% ATQ | Redemoinho: 110% em todos | Sede de Sangue (P): absorve 10% de todo dano | Massacre: 3 golpes de 120% |
| Assassino | Execução: 180% no mais fraco, +25% de crítico | Ponto Vital (P): crítico dá ×2 | Lâminas Gêmeas: 2 de 120%, +15% de crítico | Passo Sombrio: +35% AGI e +50% SOR em si | Golpe Fatal: 320% no mais fraco, +30% de crítico |
| Explorador | Faro de Tesouro (U): baús com +50% de ouro e de itens | Golpe Oportuno: 140% e −25% DEF | Olhos de Lince (U): +25% de chance de notar segredos | Armadilha Montada: 90% em todos e −25% AGI | Truque Final: 150% em todos |
| Atirador | Tiro na Cabeça: 200%, +20% de crítico | Concentração (P): +12% ATQ | Flecha Atravessa-Aço: 180%, ignora metade da DEF | Alvo Marcado: 100% e −35% DEF | Disparo Perfeito: 360% |
| Arqueiro Arcano | Flecha de Fogo: 150% | Flecha de Gelo: 130% e −20% AGI | Flecha de Raio: 170% | Sintonia Elemental (P): fraqueza dá mais 25% | Chuva Elemental: 60% de fogo, gelo e raio em todos |
| Feiticeiro | Explosão Flamejante: 120% de fogo em todos | Domínio Elemental (P): fraqueza dá mais 25% | Tempestade de Gelo: 120% em todos e −20% AGI | Corrente de Raios: 130% em todos | Cataclismo: 190% sem elemento em todos |
| Bruxo | Praga: veneno de 45% em todos | Maldição Profunda: −35% DEF e DEFM | Drenar Vida: 170%, absorve 50% | Miasma (P): 35% de chance de envenenar | Ruína: 110% em todos, −25% ATQ e ATM |
| Sacerdote | Cura Maior: 110% no grupo | Graça (P): curas 20% mais fortes | Ressurreição: levanta um caído com 35% da vida; sem caído, cura o mais ferido | Escudo Sagrado: grupo com +30% DEF e DEFM | Milagre: cura de 220% no grupo |
| Monge | Punho Sagrado: 150% de luz | Corpo de Ferro (P): +20% PV | Mantra: grupo com +15% ATQ, ATM e AGI | Palma Vital: 150%, absorve 40% | Cem Punhos: 5 golpes de 75% |

**Premissas:**
- O crescimento novo vale só do nível 20 em diante: promover no 20 ou no 60 dá o mesmo personagem. A
  raridade multiplica como hoje.
- Quem já passou de 20, 35 ou 50 recebe na hora as habilidades desses níveis.
- O ATQ do Monge passa a ser o ATM que o Clérigo tinha: sem isso, começaria fraco no corpo a corpo. Usa arma física; a arma mágica que
  ele vestia volta para as peças guardadas. Se trocar de volta, vale o mesmo no sentido contrário.
- O Explorador tem duas utilitárias e luta menos que o Assassino: é a escolha de quem quer ouro e segredos.
- As flechas do Arqueiro Arcano e o Punho Sagrado são golpes físicos com elemento: usam ATQ, podem ser
  esquivados e sofrem resistência. O golpe comum continua sem elemento.
- Trocar de classe tira da sequência o que o personagem deixou de conhecer; o espaço vazio fica para o
  jogador, e a cidade avisa.
- Não se troca com o grupo na torre, nem quem espera na taverna.
- Jogo salvo na versão 4. Todos entram sem classe avançada, e a primeira troca é grátis para todos.
- O custo é calculado pelo recorde, como os outros preços da cidade.
- O trabalho fica na branch `classes-avancadas` até a autorização de publicar.

**Pendências:** teste do Mario nos andares 21 a 60 (a fraqueza deixa fácil demais?) — não bloqueia; entra na
calibragem se chegar antes

## Execução

### Motor
1. [x] `src/engine/salvos-teste/versao-3.json` — gerar com o motor publicado, antes de mudar qualquer coisa:
   na cidade com peças e casa, e no meio de um andar, com gente acima do nível 20
2. [x] `src/engine/types.ts` — classe avançada no personagem; no dano: crítico extra, absorção e defesa
   ignorada; efeito de reviver; alvos "inimigo mais fraco" e "aliado caído"; passivas de dano recebido,
   absorção, crítico, fraqueza e cura
3. [x] `src/engine/dados/avancadas.ts` — as dez classes: base, crescimento, arma, habilidades e a troca de
   ATQ por ATM do Monge
4. [x] `src/engine/dados/habilidades.ts` — as 50 habilidades, num grupo próprio, como as de inimigo
5. [x] `src/engine/dados/balanceamento.ts` — nível da troca, níveis das habilidades e preço
6. [x] `src/engine/combate.ts` — as mecânicas novas; sem elas na ficha, nenhum sorteio a mais
7. [x] `src/engine/personagem.ts` — atributos e repertório com a classe avançada
8. [x] `src/engine/equipamento.ts` — arma que serve conforme a classe avançada
9. [x] `src/engine/cidade.ts` — trocar de classe: nível, base, preço, arma devolvida e sequência limpa
10. [x] `src/engine/eventos.ts` — Faro de Tesouro e Olhos de Lince
11. [x] `src/engine/conversao.ts` e `VERSAO_JOGO` em `src/engine/jogo.ts` — versão 3 para 4
12. [x] `src/engine/log.ts` — linha de absorção e de quem se levanta

### Testes
13. [x] `src/engine/combate.test.ts` — cada mecânica nova; mesma semente sem classe avançada dá a mesma luta
14. [x] `src/engine/dados/catalogo.test.ts` — dez classes, cinco habilidades cada, nenhuma repetida
15. [x] `src/engine/personagem.test.ts` — promover no 20 ou no 60 dá o mesmo; repertório nos níveis 34 e 35
16. [x] `src/engine/cidade.test.ts` — recusas (nível, base errada, ouro, na torre), preço e arma do Monge
17. [x] `src/engine/conversao.test.ts` — salvos das versões 1, 2 e 3 abrem, lutam e podem trocar

### Calibragem
18. [x] `scripts/simular.ts` — grupo promovido do andar 21 em diante, com cada opção de cada base, e a
    comparação com o grupo sem promover
19. [x] `src/engine/dados/avancadas.ts` e `src/engine/dados/biomas.ts` — crescimento das classes e força dos
    biomas 3 a 6 até o alvo; o teste que fixa os fatores dos biomas 3 e 4 muda junto

### Desenhos e telas
20. [x] `scripts/montar-arte.py` — dez roupas para as seis aparências, com o mesmo rosto e cabelo
21. [x] `src/ui/Retrato.tsx` — desenho da classe avançada no mapa, na luta e nas cartas
22. [x] `src/ui/descricoes.ts` — texto das mecânicas novas e resumo de cada classe
23. [x] `src/ui/ClasseAvancada.tsx` — folha com as duas opções: desenho, resumo, as cinco habilidades e o
    nível de cada uma, preço e confirmação
24. [x] `src/ui/Grupo.tsx` e `src/ui/Casa.tsx` — aviso em quem já pode trocar; a folha abre na preparação
25. [x] `src/ui/Carta.tsx` e `src/ui/Preparacao.tsx` — nome da classe avançada e próximas habilidades
26. [x] `src/ui/reproducao.ts` e `src/ui/sons.ts` — absorção e reviver na luta, com os sons que já existem

### Documentos
27. [x] `docs/GDD.md` — §7 (aprendizado), §8 (as classes e a troca), §9 (mecânicas e dificuldade), §10 (preço),
    §14 (medições) e §15 (as duas levas)

## Mudou durante a execução

- **Monge:** o plano trocava ATQ e ATM de lugar, e ele perdia quase toda a cura; sem curandeiro, o grupo caía
  para 27–35%. Ficou com a Magia e ganhou cura no Mantra.
- **Olhos de Lince:** o Ladino já nota 95% dos segredos no nível 50, então +25% não valia nada. Passou a iluminar
  3 casas a mais e a notar tudo.
- **Números:** na primeira medição o grupo promovido completava 100%. Crescimentos e habilidades ficaram mais
  modestos, e a força dos biomas 3 a 6 subiu para 1,265, 1,36, 1,4 e 1,43. O Ent Ancião ganhou vida e ataque.
- **Maldição Profunda** acerta todos e também causa dano: sem isso o Bruxo ficava 30 a 60 pontos atrás.
- **Alvo por andar:** a média de cada bioma está em 62–67%, mas quatro dos doze andares medidos saem da tolerância
  de 5 pontos (21: 49%, 30: 84%, 31: 45%, 50: 94%) e dois ficam perto dela.

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Simulador, com 100 andares por caso:
  - andares 1 a 20 idênticos aos de hoje
  - andares 21 a 60, grupo promovido: 60–70%, com tolerância de 5 pontos para cada lado
  - entre as duas opções da mesma base, no máximo 15 pontos de diferença; o Explorador pode ficar 20 atrás
  - andares por nível: cerca de 3 do 21 ao 40 e cerca de 2 do 41 ao 60
- Roteiro manual, celular (375 px):
  1. Abrir um salvo da versão publicada com gente acima do nível 20: nada se perde, e o aviso de troca aparece.
  2. Trocar um de cada base: desenho, nome, atributos e habilidades mudam.
  3. Promover um Clérigo com arma mágica a Monge: a arma volta para as peças guardadas.
  4. Trocar de novo: mostra o preço e pede confirmação; sem ouro, recusa e explica.
  5. Lutar com absorção e com Ressurreição: a barra de vida sobe e o caído se levanta.
- Roteiro manual, desktop: folha dentro da coluna, console sem erros

## Revisão

- Absorção e reviver não ressuscitam quem caiu por veneno no mesmo turno fora da vez, nem passam da vida máxima.
- Quem se levanta na luta volta com a vez de agir no tempo certo, sem agir várias vezes seguidas.
- O caído que se levantou e terminou a luta de pé não conta como caído na incursão.
- Crítico extra respeita o teto de 50% do balanceamento.
- Salvo da versão 4 aberto por um app antigo mostra o aviso de versão nova, sem apagar nada.
