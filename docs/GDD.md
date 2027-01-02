# GDD — Godspire

Documento vivo. Cada decisão tem status: **Decidido**, **Proposto** (sugestão ainda não confirmada)
ou **Aberto**. Números são ponto de partida e serão ajustados pelo simulador.

## 1. Visão

**Nome:** Godspire (subtítulo em português: Desafio dos Deuses).

RPG de torre para celular (PWA). O jogador comanda um grupo de aventureiros por uma torre de
100 andares. Combate automático, decidido na preparação. Chegar ao 100º andar zera o jogo.

**Pilares**
1. Estratégia na preparação, não na execução.
2. Nunca a mesma estratégia: andares temáticos obrigam a adaptar o grupo.
3. Personagens únicos: raridade + classe base + classe avançada.
4. Sessões curtas: incursão de 5 a 15 minutos.

**Lore (Decidido):** no passado, os deuses ergueram torres pelo mundo para desafiar a humanidade.
Ninguém sabe como surgiram, só que vieram dos deuses. Quem conquistar o topo (100º andar) ganha o
tesouro dos deuses: o direito de viver entre eles. A cidade nasceu ao pé da torre, em torno dos
aventureiros que tentam escalá-la. A torre **sobe**: andar 1 é a base, andar 100 o topo.

**Cutscene de abertura (Futuro):** os deuses enviando a torre ao mundo; depois, o grupo inicial
(guerreiro, mago, clérigo) chegando à base para explorar.

**Tom:** fantasia medieval clássica. Steampunk/dark ficam para expansões (classes e temas novos).

## 2. Loop

Cidade (contratar, equipar, configurar ações) → torre (explorar, combater, boss, chave) →
saída voluntária ou morte → cidade. Morte custa o que se achou na incursão e parte do ouro, sem espera.

## 3. Grupo

- **Decidido:** personagem principal (do jogador) + até 3 auxiliares. O principal nunca sai. Eram até 4 auxiliares
  até 26/12: com 4 no total, cada um tem o seu canto da tela (§5).
- **Decidido — jogos salvos com 5** (26/12): o último da linha (nunca o principal) vai morar na casa com as suas peças,
  mesmo que ela esteja cheia ou não exista. Quem caiu e ficou para trás na torre também conta no limite.
- **Decidido:** o principal é **Épico** e customizável (retrato/rosto); o rosto é o token que anda
  no mapa e aparece no ranking.
- **Decidido — grupo inicial:** o jogador escolhe nome, retrato e classe do principal. Dois Comuns
  completam o grupo: os primeiros de Guerreiro, Mago e Clérigo que não repetem a classe dele.
- **Decidido — reforços:** há um aventureiro perdido garantido nos andares 4 e 9, enquanto o grupo
  estiver abaixo do tamanho esperado para o andar seguinte (§9).
- **Decidido:** auxiliar não morre de vez. Caído em combate: pode ser revivido na torre (poção ou
  habilidade, após o combate); sem isso, sai da incursão e espera na cidade, vivo.
- **Decidido:** aventureiros encontrados na torre podem entrar no grupo. Com grupo cheio, é
  preciso tirar alguém; o retirado volta para a cidade (casa). O encontrado não conhece a casa, então
  não pode ser mandado para lá.
- **Decidido:** quem sai do grupo vai para a casa. Sem lugar nela, espera 24 h na taverna e volta de
  graça; depois disso some e o jogador o perde. Vale também para o caído que não coube no grupo na
  volta. O prazo é em tempo real, começa na volta à cidade e só é cobrado lá.
- **Decidido — trocas e dispensa** (anotações de 12/12): grupo e casa trocam um pelo outro numa ação só, mesmo
  com os dois cheios; quem entra fica no lugar de quem saiu na linha. Dá para dispensar de vez quem está no
  grupo (menos o principal), na casa ou esperando na taverna, sem esperar as 24 h. Dispensar pede
  confirmação, e as peças do dispensado ficam guardadas na cidade.
- **Futuro:** sistema de lealdade (auxiliar pode abandonar o grupo).

## 4. Morte, saída e progresso

- **Decidido — morte do grupo** (14/12): teletransporte para a cidade, perda de XP e perda do espólio, sem espera.
  Fica na torre o que se achou na incursão: as peças, as poções e os elixires além dos que o grupo trouxe (o que
  ele trouxe e não gastou volta) e o ouro ganho, mais 10% do ouro com que entrou (`DERROTA`). Antes eram 15 min
  de espera em tempo real, com tudo mantido: a espera parava o jogo sem ensinar nada, e a perda faz o jogador
  pesar quando voltar à cidade.
- **Decidido — perda de XP:** `perda = XP acumulado no nível atual × (andar / 100)`. Morrer no 10º
  com 100 XP no nível → perde 10. Nunca reduz nível (piso em 0 XP do nível). Fica mais punitivo
  conforme se desce.
- **Decidido:** perde XP só quem caiu. Um morto, só ele perde; grupo inteiro derrotado, todos perdem.
  Quem sobreviveu mantém o XP. Reviver evita a perda: ela é aplicada a quem segue caído quando o
  grupo sobe de andar ou sai da torre. Com o grupo inteiro caído, na hora.
- **Decidido — saída voluntária:** cristal de retorno, sempre à mão, grátis e sem limite, fora de luta e sem
  penalidade (anotações de 13/12). Antes era um pergaminho comprado; os que havia viraram poções de mana.
- **Decidido — reentrada:** escolhe qualquer andar até o mais fundo já **pisado**. Pisar num andar
  o registra como recorde (e é o ponto de salvamento do ranking). Ter a chave sem ter aberto o
  próximo andar não conta: volta no andar do boss e enfrenta de novo.
  O mapa é novo a cada incursão e o boss volta; para subir é preciso vencê-lo de novo.
- **Decidido — recuperação** (14/12): 10% do PV e 5% do PM após cada vitória, e uma sala de descanso por andar,
  de uso único, que recupera tudo. Nenhuma das duas revive quem caiu. Eram 25% dos dois: com menos, o grupo
  depende das poções (as de mana mais ainda) e volta mais vezes à cidade.
- **Decidido — acampamento** (27/12, `planos/visao-e-acampamento.md`): o descanso é uma fogueira com quatro pedras em
  volta, numa sala própria de 3 × 3. Sentado em qualquer pedra (parado na casa dela), o grupo descansa, uma vez por
  andar, e depois prepara o grupo quantas vezes quiser, também saindo e voltando. Ninguém pisa na fogueira, mas a luz
  passa por ela. Ela segue acesa e no minimapa depois de usada. Em andar salvo antes disso, com sala menor, a fogueira
  não bloqueia o caminho e as pedras ficam só onde há chão.
- **Decidido — preparar o grupo no descanso** (18/12, `planos/descanso-editar.md`): depois de descansar, numa das
  pedras do acampamento, o botão "Preparar o grupo" abre a ordem da linha e a preparação de cada um: sequência, passivas
  e vestir uma peça achada nesta incursão. Serve para se ajustar ao bioma e reagir à ferida e aos golpes no mais
  fraco. A peça que sai vai para a mochila e, numa derrota, fica na torre (a tela avisa). Sem tirar peça, sem
  trocar classe avançada (custa ouro, é da cidade) e sem trocar quem está no grupo (a taverna é da cidade). Sair
  da pedra não encerra a chance: é só voltar a uma delas. A ordem deixada na torre vale na volta à cidade.
- **Decidido — cura ao subir de nível** (18/12): além do PV e do PM que o máximo cresceu, quem sobe de nível de pé
  recupera 20% do PV e 10% do PM, o dobro do após a vitória. Quem caiu não volta: reviver segue pedindo a poção.
- **Decidido — limite de XP por andar:** um personagem para de ganhar XP num andar ao atingir
  o nível `andar + 3`. Ex.: andar 1 até o nível 4; andar 10 até o nível 13. Impede farmar o começo.
  Teto de nível: 100 (21/12; antes o máximo era 103, o que não ficou bom). Era `andar + 5` até 13/12: com 5 níveis acima, quase todo andar alto
  passava de 93%; com 3, de 78% a 100%. Ninguém perde nível com a mudança.
- **Decidido — divisão do XP:** cada sobrevivente da luta recebe o valor cheio, sem dividir pelo
  grupo. Quem terminou caído não ganha.
- **Decidido:** o limite vale por personagem. Um contratado nível 1 ganha XP no andar 1 mesmo que o
  resto do grupo já não ganhe.
- **Proposto — salvamento:** automático a cada ação (passo, sala, fim de combate). Fechar o app e
  voltar retoma no mesmo ponto. Como a aleatoriedade usa semente, recarregar não muda o resultado.

## 5. Exploração

- **Decidido:** o andar é um mapa a ser revelado. O token (rosto do principal) é o grupo; a área ao
  redor é iluminada pela tocha (raio automático, sem gestão de recurso).
- **Decidido — alcance da tocha** (anotações de 13/12): 2 casas em cada direção, um quadrado de 5 × 5 em volta do
  grupo, cortado pelas paredes. Batedor (Arqueiro) soma 1 casa (7 × 7); Olhos de Lince (Explorador) dobra o raio,
  já com o Batedor (9 × 9 sozinho, 13 × 13 com ele). Era raio 5, +2 e +3: dava para ver a sala inteira da porta, e
  agora é preciso andar por ela para achar o que tem.
- **Decidido — a luz não passa pela quina** (02/01/2027): entre duas paredes que só se tocam na ponta não se vê nem se é
  visto. Antes, o mapa mostrava chão da sala secreta sem a porta ter sido achada (40 de 270 andares do primeiro bioma com
  sala secreta). Vale para a tocha, as luzes do andar e os inimigos que perseguem.
- **Decidido:** o jogador escolhe a direção; o conteúdo aparece conforme se aproxima: monstros,
  baús, armadilhas, portas secretas, emboscadas, aventureiros perdidos, descanso, boss.
- **Decidido — mapa:** grade de 32×32 com 8 a 12 salas pequenas e corredores; do andar 91 em diante, 40×40 com 12 a 17
  salas, 5 lutas (eram 4) e 4 armadilhas (`MAPA.topo`, 30/12). O grupo anda até uma casa já
  revelada, parando ao revelar algo. Se o jogador já escolheu passar por um perigo, só outro perigo
  novo interrompe.
- **Decidido — encontro por contato** (20/12): a luta começa quando grupo e inimigo se encontram, **na mesma casa**
  (corrigido em 21/12: a vizinha em cruz parecia luta à distância), sem perguntar. Vale dos dois lados: o inimigo que anda até o
  grupo parado também começa a luta. Era uma área de 8 casas em volta do inimigo, com "Ficar | Lutar" ao pisar
  nela. A armadilha continua perguntando. Tocar num destino ainda desvia dos inimigos à vista quando há outro
  caminho.
- **Decidido — inimigos que andam** (20/12): andam de verdade, em tempo real, também com o grupo parado; o relógio
  para em luta, mochila, folhas e sono. Rondando, uma casa a cada ~0,7 s (sorteado entre 70% e 130%, às vezes
  parando no lugar), sem passar de 2 casas da origem. Não entram em casa de outro evento. O guardião da escada fica
  parado; a emboscada espera escondida e, achada, ronda como as outras. No empate, o grupo volta uma casa e o
  inimigo, à origem. Ritmos e distâncias em `EXPLORACAO.inimigos`.
- **Decidido — perseguição** (20/12): do andar 51 em diante, ~1 em cada 3 lutas comuns (sorteado pela semente,
  sempre o mesmo no mesmo andar) vai atrás do grupo que vê a até 2 casas, contando diagonal. Perseguindo, anda uma
  casa a cada 0,35 s, mais devagar que o grupo (0,25 s): dá para fugir. Com o grupo a mais de 4 casas, larga e
  volta para a origem.
- **Decidido — visão à escolha** (27/12): ao criar o herói, o jogador escolhe ver a torre em primeira pessoa (o que já
  vem marcado) ou de cima. A escolha fica no jogo salvo e só muda começando outro; quem já jogava segue em primeira
  pessoa. Na visão de cima, as quatro setas andam nas quatro direções e não há minimapa. Regras, andares, cartas nos
  cantos e luta são os mesmos nas duas.
- **Decidido — só primeira pessoa** (30/12): a visão de cima está desligada. Criar o herói não pergunta mais, e o jogo
  salvo que estava nela passa para a primeira pessoa (versão 20). O código dela fica guardado para o caso de voltar
  (`ligada` em `src/ui/CriarHeroi.tsx`), mas não recebe mais nada novo: o que só tem modelo 3D não aparece de cima.
- **Decidido — controle: quatro setas** (20/12): anda-se só pelas setas em cruz na metade esquerda da faixa de
  controle. Tocar numa seta anda uma casa; segurar anda seguido, uma casa por passo, e soltar para; deslizar o dedo
  para outra seta troca o rumo sem soltar; o meio da cruz não muda nada. Vale a seta mais perto do dedo, também
  nos cantos entre duas e até 12 px fora da cruz (01/01/2027; antes, só em cima do desenho). O mapa não anda por toque nem por
  deslizar (fica livre para olhar); no desktop, as setas do teclado também andam. A câmera segue o grupo. Luta,
  armadilha, baú ou convite param o grupo: para seguir, é preciso tocar de novo ou passar por outra seta (até 31/12 só tocando de novo:
  virar deslizando o dedo e voltar para a frente não andava). Vale o último dedo que encostou. Um perigo que aparece não
  para (no teste no celular parecia travamento); a armadilha à vista pergunta se é para desarmar, e encostar num inimigo já
  é a luta. O grupo segue um token só (a fila
  atrás do principal foi testada e descartada).
- **Testado e descartado — joysticks** (17/12 a 20/12): o deslizar no mapa e o joystick flutuante da faixa (o anel
  ia para onde o dedo encostava) não deram controle. O joystick de centro fixo no meio da faixa foi testado contra
  as setas no celular: com o polegar 22° ou mais fora do eixo ele já pedia dois rumos e, rente a uma parede,
  entrava sozinho na primeira abertura (subindo reto ao lado de uma passagem, o grupo foi puxado para ela), e no
  vidro não dá para sentir onde fica o meio. As setas andaram reto com o dedo torto, pararam na parede e acertaram
  a passagem com toques ou trocando de seta. Ficaram as setas.
- **Decidido — ritmo do passo** (18/12): 250 ms por casa, 4 por segundo (eram 170; no teste, 200 ainda corria).
  A faixa de controle cresceu de 124 para 160 px, para cima. (As regras de diagonal do deslizar saíram com as
  setas.)
- **Decidido — faixa de controle** (17/12): o pé da tela da torre tem um lugar certo para andar, com o botão
  de ação à direita (Descansar ou Subir, só quando dá para usar) e o controle de andar à esquerda (hoje as quatro
  setas; os lados foram trocados em 26/12). Para caber, a mochila virou ícone no cabeçalho (desenho próprio
  em `montar-arte.py`: o pacote só tem saco sem licença conhecida), o log virou uma linha sobre o mapa
  (tocar abre as linhas guardadas) e as cartas do grupo perderam o nome.
- **Decidido — interações na faixa** (17/12): as decisões do caminho aparecem no lugar do botão de ação, ao lado
  das setas, sem folha por cima do mapa. Armadilha: o efeito do tipo com "Ficar | Desarmar armadilha" (era "Passar" até 28/12; o "Ficar | Lutar" dos inimigos
  saiu com o encontro por contato); andar para outro lado também é ficar, e voltar na direção do perigo o mostra
  de novo. Convite com
  lugar no grupo: a carta do aventureiro com "Recusar | Aceitar"; com o grupo cheio, escolher quem sai segue em
  folha. Nos dois, os botões só valem 0,8 s depois de aparecer: um segundo toque no "Continuar" da luta aceitava
  sem querer (27/12). A luta toma o lugar do mapa e das cartas (a arena já mostra o grupo), com a última linha do log por cima
  (tocar abre a luta inteira); "1× | 2×", e no fim o desfecho e "Continuar", ficam na faixa, com as
  setas apagadas. O botão "Pular" saiu em 27/12, por enquanto: as lutas estão com bom ritmo; se isso mudar, ele volta. Mochila, cristal e fim da incursão seguem em folha.
- **Decidido — exploração em primeira pessoa** (26/12, `planos/primeira-pessoa.md`): o grupo vê o caminho à frente; as
  setas de cima e de baixo andam e as dos lados viram 90°. O minimapa fica sempre na tela, tocar nele abre o mapa
  inteiro, e a borda fica vermelha do lado de um inimigo por perto que não está à vista. Ainda na branch
  `primeira-pessoa`: a versão publicada segue com o mapa visto de cima.
- **Decidido — mapa inteiro** (28/12): tocar no minimapa mostra tudo o que já foi visto do andar encaixado na tela, nas
  mesmas cores do minimapa, com o grupo numa seta branca; "Fechar o mapa" volta. Os inimigos vistos seguem andando, como
  com o grupo parado: se um encosta, o mapa fecha e a luta começa. Não revela nada que o grupo não tenha visto.
- **Decidido — cartas nos cantos** (26/12): o rosto, o nome, as barras e a vida de cada um ficam nos cantos da vista, na
  ordem da linha (1º e 2º em cima, 3º e 4º embaixo), iguais na
  exploração e na luta. A luta acontece sobre a visão de onde o grupo está, com os inimigos numa linha no centro, com
  os pés no piso da cena. As criaturas invocadas ficam ao lado do grupo, entre as cartas de baixo, só com o desenho e a
  vida: até três numa fila e as outras numa fila atrás, com o espírito por último (28/12; antes, coladas nos inimigos). Quem entrou na luta já caído continua no seu
  canto, apagado. O minimapa fica em cima, entre as cartas. Em tela baixa (até 740 px), a carta fica só com o rosto e as
  barras. Substitui a fileira embaixo do mapa e a arena com o chão do bioma.
- **Decidido — andares para a primeira pessoa** (26/12): salas de 2 a 3 casas de lado (eram 4 a 6, e no meio delas não se
  via parede), corredores de uma casa de largura que serpenteiam e 4 corredores extras (eram 2), que ligam as salas
  perto em linha reta mas longe a pé, para dar a volta nos inimigos. As lutas, baús, armadilhas e emboscadas são as mesmas. Custos em `MAPA.corredor`. Medido (100 sementes, grupo
  esperado, peças Comuns e poções): a chance de completar o andar ficou igual à de antes, a até 8 pontos em cada andar,
  dentro da margem do sorteio. Dá para chegar ao chefe sem passar pela casa de uma luta em 98% dos andares (eram 100%)
  e sem pisar em armadilha em 98% (eram 56%). Uma incursão já começada segue no andar antigo até subir.
- **Decidido — planta de cada bioma** (30/12): o desenho do andar vem do bioma (`PLANTAS` em `balanceamento.ts`, cavado em
  `src/engine/plantas.ts`): túneis tortos (Goblins), salas em fila com nichos (Catacumbas), poucas cavernas grandes com lago
  (Gelo), salas de colunas e paredes caídas (Ruínas), clareiras redondas e trilhas de 2 casas (Bosque), pontes sobre um lago
  de lava (Vulcão), malha reta em volta de um poço de energia (Cidadela), galerias simétricas de 2 casas (Elfos), passagens com vazio dos
  lados (Abismo) e avenida de 3 casas da entrada ao trono (Deuses). Substitui, onde diferem, os tamanhos de sala e de corredor de 26/12.
  Lava, água e vazio são casas (`~`) que se veem e não se pisam; só enfeitam, não ferem. A média de passos até a escada
  segue a de antes, com folga de 10% (38 passos; 53 nos Deuses), e as lutas, baús e armadilhas são as mesmas. Uma
  incursão já começada segue na planta antiga até subir (versão 21). Medido (andares 3 e 8 de cada bioma, 200 sementes por
  andar, peças Comuns): andar completo de 35,2% para 35,6% (±2) no nível do andar sem poções, e de 82,8% para 82,3% (±2)
  dois níveis acima com poções; nenhum bioma mudou além da margem dele (até ±7). Chegar à escada sem passar perto de uma luta (a mais
  de 2 casas) ficou mais fácil no Vulcão (50 → 82% dos andares) e nos Deuses (69 → 85%), e mais difícil nas Catacumbas (54 → 43%), nas
  Ruínas (58 → 45%) e na Cidadela (56 → 43%). O jogador automático enfrenta toda luta que vê: fugir e desviar não entram na conta.
- **Decidido — inimigos:** parados e visíveis ao iluminar a sala. Emboscadas ficam escondidas; se a
  PER não as detecta, os inimigos agem primeiro.
- **Decidido — emboscadas de 4 no meio da torre** (18/12): do andar 31 em diante toda emboscada tem 4 inimigos,
  misturados (3 opções por bioma, uma só de repetidos). No teste e na simulação, a luta de 4 é a que mais aperta o
  tanque: fora do chefe, quase todo o dano cai nele, e na emboscada todos batem antes de o grupo agir. Na simulação
  calibrada (40 sementes, grupo esperado, peças Comuns) o andar fechado sem voltar caiu de ~45% para ~30% na média
  dos andares 31 a 100; no teto de nível segue em 55–100% até o 90. Uma segunda emboscada por andar foi medida e
  descartada: levava a média a ~17% e quase zerava do 81 em diante. Ferramenta: `scripts/quatro-inimigos.ts`
  compara como o tanque termina cada encontro de um andar.
- **Decidido — duas emboscadas do 51 em diante** (24/12): são 2 por andar (`MAPA.emboscadaExtraDesde`), e a chance de
  notá-las vai no máximo a 75% (`EXPLORACAO.percepcaoDeEmboscada`; armadilha e porta secreta seguem em 95%). Com um
  Arqueiro ou Ladino, só 1 em 20 pegava o grupo de surpresa. Olhos de Lince segue notando todas. Revê o descarte de
  18/12: jogando, um grupo com 3 Lendários quase não perde depois do 20. Medido (40 sementes, andares
  55/61/63/65/75/85/95): grupo forte 8 níveis abaixo, com poções, 50/68/68/75/95/25/58%; com os 5 elixires,
  88/98/98/100/100/65/92%; grupo esperado com poções, 72/32/55/95/18/12/0%.
- **Decidido — monstros que descem a torre** (24/12, `planos/monstros-que-descem.md`): do 51 ao 90, um bando de 4 do bioma
  de cima, no nível de lá (10 andares acima), desce pela escada e caça o grupo. A chance se soma a cada andar pisado no
  bioma sem eles: 2% no 6º bioma, 3% no 7º, 4% no 8º e 5% no 9º (69, 84, 93 e 97% em 10 andares). Depois de virem, só
  voltam quando o grupo vencer 30 guardiões da escada naquele bioma (`andaresParaVoltar`; era nunca, até 30/12), com a chance
  crescendo de novo do zero. Um aviso na entrada, 8 s de folga e uma casa a cada 0,35 s, contra 0,25 s do
  grupo: não desistem, mas dá para fugir pelo cristal ou subir. Quem vence ganha uma peça Épica ou melhor do nível deles.
  Os Elfos, que descem ao 7º bioma, vêm com +10% de vida e ataque, porque só o nível não bastava; os da Cidadela, que descem
  ao 6º, com −7%, porque a força dela subiu em 30/12. Tudo em `INVASORES`; passar para dois
  biomas acima é mudar `biomasAcima` (medido: do 63 ao 69, 0–13% de vitória).
- **Decidido — o Reflexo** (24/12): no 10º bioma, onde não há nada acima, os deuses mandam uma cópia do grupo: quem está de
  pé, com as mesmas peças, habilidades, elixires, vida e mana do momento. Soma 6% por andar. Desde 01/01 ele tem 80% da vida,
  120% do ataque e 85% da defesa. Igual ao grupo, a luta de quem se cura empatava; com 70, 90 e 90% (30/12), o grupo
  vencia 98% ou mais. Mais ataque em vez de mais vida dá derrota sem empate.
- **Medido** (40 sementes, invasores forçados no andar): derrotas do grupo forte 8 níveis abaixo, com poções, nas lutas contra
  eles: 55% no 55, 70% no 63, 54% no 67, 33% no 75, 51% no 85; com os 5 elixires, 25, 25, 0, 0 e 25%. Grupo esperado: 48, 98,
  90, 75 e 63%. Reflexo: ver a medição de 01/01.
- **Medido — o Reflexo** (01/01, só a luta, andar 95, grupos Lendários com peças Épicas +3, vida e mana cheias, 400 sementes):
  derrotas de 43 a 45% com Paladino, Berserker, Druida e um mago; 28% com Paladino, dois magos e Druida; 21% sem Paladino nem
  Druida. Empates: até 3%; até 10% com os magos sem mana. Com o Punhal do Regicida, derrotas de 0 a 1%.
- **Decidido — a caçada** (30/12, `planos/melhorias-andar-70.md`): o aviso trava a tela, com o relógio dos inimigos parado,
  até o jogador fechar. Diz de onde desceram, que não desistem, como fugir e o prêmio. Enquanto o bando vive no andar, toca
  uma música só dela.
- **Decidido — bandos próprios da caçada** (30/12, `BANDOS_DE_CACA`): quatro arqueiros elfos matavam os magos antes de
  jogarem (0% de vitória no 65). Os Elfos têm dois bandos, com um arqueiro cada; se ficar fácil, voltam a dois arqueiros.
  Os do Abismo e dos Deuses, fáceis demais, ganharam quem acerta todos (Demônio das Chamas, Serafim) ou vai no mais ferido
  (Carrasco, Anjo). As emboscadas comuns não mudaram. Vitória com o grupo cheio, 2 níveis abaixo, com Feiticeiro / com
  Berserker (100 lutas): 55, 84–100 / 66–100%; 65, 53–99 / 66–94%; 75 e 78, 72–89 / 65–87%; 85, 87–99 / 37–78%.
- **Decidido — a caçada não acompanhou o 81 a 100** (01/01/2027): os bandos do Abismo e do Salão usam os golpes novos, mas descem com 70% e
  90% da vida e do ataque de lá (`reforco`), para o 71 a 90 não endurecer junto. Vitória no 72 e no 78 com o grupo forte: 95–100% antes,
  90–100% agora; no 85, 100% nos dois. Sem o ajuste, o bando de 4 do Abismo caía para 3%.
  Com mais golpes em área no 81 a 100 (mesmo dia), o `reforco` baixou para 65% no 71 a 80 e 70% no 81 a 90. Vitória com peças Épicas +5, 3
  níveis abaixo: 97–100% no 78; no 82, 92/69% com Necromante e 100% com os outros grupos.
- **Decidido — segredos:** um teste de PER por segredo, quando a tocha o alcança.
- **Decidido — armadilhas** (27/12, `planos/armadilhas.md`): oito tipos (eram cinco até 30/12), que se acumulam conforme se sobe. São 2 por
  andar (4 do 91 em diante), em corredor, com o tipo sorteado pela semente do andar e no máximo uma pedra e um alçapão. Nenhuma fica em baú. Números em
  `ARMADILHAS` (`balanceamento.ts`). Antes havia um efeito só, que tirava vida e nunca derrubava.

  | Tipo | Desde o andar | Efeito |
  |---|---|---|
  | Espinhos | 1 | Saem de uma parede ao lado, ou do chão, e tiram 30% da vida máxima de um, sorteado entre os de pé. Não derrubam |
  | Veneno | 11 | Todos os de pé perdem 1% da vida máxima por passo do grupo ou por turno próprio na luta, 25 vezes ao todo |
  | Runa de gelo | 21, menos 51–60 e 81–90 | Todos com −25% de AGI nos 3 primeiros turnos da próxima luta, e passo de 0,34 s até lá (o normal é 0,25 s) |
  | Pedra | 51, menos 81–90 | Um dos de pé, sorteado, cai na hora, inclusive o principal. Com um só de pé, tira 30% e não derruba |
  | Alarme | 61 | As lutas comuns a até 18 casas, sem contar as paredes, correm até o ponto do alarme, por até 40 passos |
  | Jato de fogo | 51, menos 71–80 | Sai da parede em ritmo fixo. Aceso, tira 15% da vida máxima de todos. Não derruba |
  | Runa sombria | 71 | Todos os de pé perdem 35% da mana máxima |
  | Alçapão | 81 | O grupo cai um andar, e cada um perde 10% da vida máxima. Não derruba |

  - **Uma só fecha a passagem** (31/12; em todo bioma desde 01/01/2027, `planos/armadilhas-no-lugar.md`): a armadilha vai de uma
    beirada à outra de um trecho reto de corredor, em até 4 casas, e vale como uma: vista, desarmada ou pisada em qualquer
    casa, resolve-se inteira. Só fica onde a volta por outro caminho tem 10 passos ou mais, e duas ficam a pelo menos 8 casas
    uma da outra (`MAPA.armadilhaLarga`). Até 31/12 isso só valia no Bosque, nos Elfos e nos Deuses. Nos outros, dava para
    passar ao lado em parte delas: Catacumbas 14%, Ruínas 8%, Abismo 6%, Vulcão 5%, Gelo 4%, Goblins 1%. Agora, 0% em todos
    (180 andares de cada). O andar já começado segue com as que tinha.
  - **Cada uma no seu lugar** (01/01/2027): a pedra só fica onde o teto do corredor é baixo, e não aparece no Abismo, onde
    quase todo corredor tem o vazio ao lado e o teto alto. O jato precisa de uma parede ao lado. Os espinhos saem da parede
    ou, sem ela (entre a lava ou o vazio dos dois lados), do chão. Sem lugar para a sorteada, entram espinhos.
  - **As dos biomas altos** (30/12, `planos/armadilhas-novas.md`): o jato é do Vulcão, a runa sombria, dos Elfos, e o
    alçapão, do Abismo. No seu bioma, a primeira armadilha do andar é a dele em 60% das vezes (`chanceArmadilhaDoBioma`).
    O Reino dos Deuses não tem tipo próprio: repete todos.
  - **Jato de fogo:** nunca se esconde, não fecha o caminho e não se desarma; só a habilidade Desarmar Armadilhas o desliga.
    Fica 1,2 s aceso e 1,7 s apagado, no relógio do andar, e avisa com uma chama pequena 0,5 s antes. Vale a hora em que o
    grupo chega à casa; quem fica nela se queima a cada vez que acende. Não se gasta. Os inimigos passam sem se queimar.
  - **Runa sombria:** pesa em quem tem mais mana. Quem já está sem ela não perde vida no lugar.
  - **Alçapão:** o grupo cai no andar de baixo, na casa mais perto do ponto da queda e a pelo menos 4 casas de qualquer
    inimigo. Esse andar já foi vencido: sem guardião, baú, descanso nem armadilha, com a porta da escada aberta; as lutas
    comuns e as emboscadas voltaram. Subir leva à entrada do andar de cima, que ficou como estava, com os inimigos de
    volta às suas casas. O recorde, a chave e a conta da caçada não mudam. Uma caçada em curso espera lá em cima.
  - **Veneno:** andando, para em 1 de vida; na luta, pode derrubar. Parado, não conta. Um veneno novo renova as 25
    vezes, sem somar. Descansar na fogueira cura todos; a poção de vida e a mista curam quem bebe, mesmo com a vida
    cheia. Quem cai perde o veneno.
  - **Runa de gelo:** descansar também tira. Com o passo lento, quem persegue (0,35 s) quase alcança. Não aparece nos biomas
    de lava, o Vulcão e o Abismo (30/12). Ela e o veneno seguem com o grupo ao subir de andar.
  - **Pedra:** quem cai segue a regra de XP do §4. Se ninguém a percebeu, cai poeira do teto quando o grupo está a um passo.
  - **Alarme:** quem corre vai até o ponto, não atrás do grupo, mas encostar é luta. Sem achar ninguém, volta. O
    guardião, os invasores e a emboscada ainda escondida não atendem. Se ninguém puder atender, entra uma patrulha, que
    persegue o grupo (30/12): com 10 casas de alcance, 38% dos alarmes tocavam à toa com duas lutas sobrando.
  - **Desarmar** (28/12): não se passa por cima de uma armadilha percebida; ou se desarma, ou se fica. Tenta quem está
    de pé e tem a maior chance, e o aviso mostra o efeito do tipo, quem tenta e a chance. Conta a AGI, com 25% da SOR,
    contra o esperado do andar, e o Ladino e as avançadas dele têm +20 pontos: perto de 30% para quem é ruim nisso, 50%
    para o médio e 75% para o Ladino, sempre entre 10 e 95% (`DESARME`). Deu certo, ninguém se fere; falhou, ela dispara
    como sempre. Nos dois casos fica gasta e o caminho, livre. A não percebida dispara na pisada, sem teste.
  - A habilidade Desarmar Armadilhas vale para todos os tipos e desarma sozinha as percebidas.
    A já pisada ou desarmada deixa só a marca: não para o grupo nem entra no desvio do caminho.
  - Num andar começado antes desta versão, as armadilhas são de espinhos.
- **Medido — armadilhas** (27/12, `npm run simular -- 400 --armadilhas`; andar completo, peças Comuns, 400 sementes,
  margem de até ±5 pontos), com o efeito único → com os cinco tipos. "Sem percepção" é Guerreiro, Mago, Clérigo e Guerreiro:

  | Andar | Grupo esperado | Com poções | Sem percepção | Sem percepção, com poções |
  |---|---|---|---|---|
  | 5 | 50,7 → 50,7% | 99,8 → 99,3% | – | – |
  | 15 | 35,0 → 33,5% | 93,3 → 91,8% | – | – |
  | 25 | 65,5 → 64,0% | 98,3 → 97,5% | 2,3 → 2,8% | 33,8 → 32,0% |
  | 55 | 39,8 → 37,3% | 82,5 → 80,8% | 0,5 → 0,0% | 10,3 → 8,8% |
  | 65 | 53,0 → 52,0% | 95,3 → 94,8% | 2,0 → 2,0% | 27,0 → 23,0% |
  | 85 | 0,0 → 0,0% | 14,5 → 14,0% | 0,3 → 0,0% | 0,3 → 0,3% |

  As diferenças cabem na margem: a dificuldade quase não mudou. Com o desarmar (28/12), também não: nenhuma célula andou
  mais de 1 ponto. O jogador automático desvia do que percebe e, com Ladino
  no grupo, aciona cada tipo em 2 a 5% dos andares do 55 em diante. A pedra derruba alguém em 1 a 3% dos andares no
  grupo esperado e em 3 a 10% no sem percepção.
- **Medido — armadilhas dos biomas altos e andar maior** (30/12; o grupo de 4 três níveis abaixo do andar, com poções;
  "magos" é Paladino, Necromante, Feiticeiro e Druida, e "atual", Paladino, Berserker, Necromante e Druida). Andar completo,
  antes → depois:

  | Andar | Sementes (margem) | Magos | Atual |
  |---|---|---|---|
  | 55 | 40 (±8) | 98 → 95% | 98 → 95% |
  | 75 | 40 (±8) | 28 → 28% | 48 → 43% |
  | 85 | 40 (±8) | 63 → 63% | 65 → 63% |
  | 92 | 130 (±4) | 61 → 68% | 35 → 34% |
  | 95 | 130 (±4) | 77 → 75% | 46 → 45% |
  | 98 | 130 (±4) | 74 → 73% | 53 → 38% |

  As armadilhas novas quase não mudam a dificuldade: o grupo percebe a maioria, e cada tipo dispara em até 10% dos andares. O
  jogador automático espera o jato apagar, então o erro de quem joga não está medido. O andar maior é
  mais longo (cerca de 370 → 580 passos, 6,7 → 7,6 lutas) e pouco mais difícil: a luta a mais também dá poção e experiência.
- **Decidido — baús:** ouro, poção de vida (30%), poção de reviver (9%), poção de mana (30%), poção mista (5%),
  elixir (35%) e equipamento (§10). As poções eram 40%, 12% e 15%: cederam lugar aos elixires, para o tanque curado e revivido à
  base de poção não ser a única estratégia. A de mana foi de 12% para 30% em 30/12, igual à de vida. O elixir subiu de 20% para 35% em 13/12, para aparecer mais.
- **Decidido — poção de mana:** devolve 50% do PM de quem está de pé. Para o Guerreiro, o Arqueiro e o Ladino,
  que têm pouca mana e ficam sem habilidade depois de uma ou duas lutas.
- **Decidido — poção mista** (17/12): devolve 50% da vida e 50% do PM de quem está de pé, o mesmo que a de vida e
  a de mana juntas. Não se vende: só se acha nos baús, com chance menor.
  Beber poção ou elixir não fecha a mochila, para dar outra em seguida. Os botões de quem pode receber vêm dois por
  linha; se sobra um, ele ocupa a linha toda (30/12).
- **Decidido — elixires:** de força (Ataque), de pedra (Defesa), arcano (Magia), do espírito (Defesa mágica) e
  de vigor (Vida máxima). Cada um dá +10% ao grupo todo até ele sair da torre, pelo cristal ou derrota; o
  mesmo elixir não acumula. Só se acham nos baús: a loja não vende e não compra. O que sobra volta para a
  cidade, e cada incursão leva 1 de cada. Servem para o chefe que já derrotou o grupo ou para passar rápido
  por um andar.
  Eram +25% até 14/12: com os 5 bebidos na entrada, o grupo completava de 95% a 100% dos andares (§14, "Estilo
  de jogo").
- **Decidido — relíquias** (31/12, `planos/reliquias.md`): um item raro que vale para o grupo todo e melhora mais do que a
  luta. Fica num baú próprio, roxo de barras douradas, fora da sala do guardião e do acampamento, num lugar a que se chega
  sem porta secreta. Nada avisa que o andar tem um: entrar e sair da torre é grátis, e bastaria repetir a entrada.
  - Cada bioma dá no máximo uma, então o jogador junta até 10, sorteadas entre 20 sem repetir. Quem acha lê que aquele
    bioma já deu a sua.
  - A chance por andar é 0,5% + 0,02% por ponto da Sorte **somada** de quem está de pé ao entrar, no máximo 6%
    (`CHANCE_DE_RELIQUIA`). É a exceção pedida para a Sorte: no resto do mapa vale a maior do grupo (§6), e a chance de peça
    no baú não depende dela (§10).
  - É do jogador assim que o baú abre, e a derrota não a tira. Só se equipa na cidade (§10).
  - "Uma vez por andar" renova só em andar novo: cair por um alçapão e voltar não renova.
  - Andar já começado num jogo salvo antigo e o andar de baixo de um alçapão não têm relíquia.

  | Relíquia | Efeito |
  |---|---|
  | Ampulheta do Aprendiz | +25% de experiência nas lutas; o limite por andar (§4) continua |
  | Moeda do Dragão | +50% de ouro nos baús, e cada vitória dá 5% do ouro de um andar |
  | Trevo de Prata | +25% de Sorte para todos, também na chance de outras relíquias |
  | Chave Mestra | Um baú comum a mais por andar |
  | Ímã do Ferreiro | Toda peça de baú é Rara ou melhor |
  | Pedra do Eco | Uma vez por andar, teletransporta o grupo para uma casa já vista |
  | Bússola do Viajante | O grupo anda sozinho até uma casa já vista, sem limite; para se algo aparecer |
  | Botas do Vento | 30% menos tempo por passo |
  | Olho da Coruja | Tocha com 1 casa a mais, e toda porta secreta iluminada é notada |
  | Mapa do Arquiteto | O andar começa com salas e corredores no mapa, sem o que há neles nem a sala secreta |
  | Amuleto do Caminhante | Uma vez por andar, a armadilha em que o grupo cai não faz efeito; não vale para o jato |
  | Cálice da Vida | Cada vitória recupera mais 5% da vida e 2,5% da mana |
  | Pena da Fênix | Uma vez por andar, o primeiro personagem que cair numa luta levanta na hora com 30% da vida; quem já estava caído levanta depois da vitória (só depois da vitória, até 01/01/2027) |
  | Brasa Eterna | Uma vez por andar, fora de luta, quem está de pé recupera 40% da vida e da mana |
  | Frasco sem Fundo | A primeira poção de cada andar não é gasta |
  | Mochila Sem Fim | Leva mais poções da cidade (§10) |
  | Âncora da Alma | Na derrota, não perde ouro, itens nem peças; a experiência ainda se perde |
  | Presa do Caçador | Golpe na fraqueza causa +75% em vez de +50% |
  | Sino do Despertar | Emboscada não age primeiro |
  | Punhal do Regicida | +15% de Ataque e Magia contra guardiões da escada, grandes chefes e caçadores |

  O Reflexo (os caçadores) copia o Trevo e a Presa, como copia os elixires; não copia o Punhal.
- **Decidido — destino no mapa** (31/12): com a Pedra do Eco ou a Bússola equipada, o mapa inteiro clareia as casas aonde
  dá para ir. O toque marca a mais perto do dedo, e só o botão "Teletransportar" ou "Ir até lá" confirma. Os inimigos
  seguem andando: se um ocupa a casa marcada, a marca sai. A Pedra recusa casa com perigo à vista, dispara o que estiver
  escondido na chegada e não passa tempo.
- **Decidido — chave:** cada andar termina num boss; derrotá-lo dá a chave do próximo.
- **Decidido — biomas:** 10 biomas de 10 andares, com inimigos, cores, fraquezas e resistências
  próprios; o 10º andar de cada um tem um grande chefe. O formato do mapa é o mesmo em todos.
  - 1–10 Covil dos Goblins (sem fraquezas); 11–20 Catacumbas (fraco a luz, resiste a veneno); 21–30
    Cavernas de Gelo (fogo; gelo); 31–40 Ruínas Alagadas (raio; fogo); 41–50 Bosque Sombrio (fogo; raio);
    51–60 Coração do Vulcão (gelo; fogo); 61–70 Cidadela de Ferro (raio; gelo); 71–80 Corte dos Elfos
    Sombrios (veneno; raio); 81–90 Abismo (luz; fogo); 91–100 Salão dos Deuses (cada inimigo tem o seu
    ponto fraco; todos resistem a luz). Nem todo inimigo segue a regra (o Diabrete de Ferro é fraco a luz, o
    Diabrete Rubro a gelo). Inimigos e chefes em `planos/fase-3c-biomas.md`.
- **Decidido — fim da torre** (`planos/fase-3c-biomas-3.md`): vencer o boss do 100 e subir encerra a
  incursão como vitória; não há andar 101 e o recorde para em 100. Na primeira vez, a tela de vitória traz a
  história final e o grupo que chegou ao topo (nome, classe, nível, raridade), com o ouro, as peças guardadas
  e os moradores. Depois, a cidade mostra o selo "Torre conquistada" e vencer o 100 de novo só dá uma linha
  curta. O jogo segue livre do 1 ao 100.
- **Decidido — história final:** o Avatar dos Deuses cai, e o grupo chega aos deuses, que ergueram as torres
  para saber se alguém chegaria até eles. Oferecem o tesouro: viver entre eles. O principal recusa, e o grupo
  desce de volta à cidade ao pé da torre. Texto em `src/ui/Vitoria.tsx`.
- **Futuro — números da jornada:** contar incursões, quedas e inimigos vencidos desde o começo do jogo; os
  salvos de antes não têm esses números. Junto com o ranking (Fase 6).

## 6. Atributos

| Atributo | Função |
|---|---|
| PV | Vida |
| PM | Mana para habilidades |
| ATQ / DEF | Dano e defesa físicos |
| ATM / DEFM | Dano e defesa mágicos |
| AGI | Frequência de turno e esquiva |
| PER (percepção) | Detectar armadilhas, portas secretas, emboscadas |
| SOR (sorte) | Qualidade do conteúdo dos baús e chance de crítico |

- **Proposto — dano:** `ATQ × poder_da_habilidade × 100 / (100 + DEF)` (mágico: ATM/DEFM).
- **Decidido — PER/SOR:** classes de ladino/explorador/bardo crescem mais nesses atributos.
- **Risco:** SOR serve para combate e economia, pode virar atributo obrigatório para todos. Plano B:
  tirar SOR; baú e crítico com chance baixa fixa, maior em certas classes. **Medido na Fase 2:** em
  combate ela pesa pouco (+30% de SOR sobe a vitória no boss em 1 a 2 pontos; +30% de ATQ/ATM, em
  27 a 37). Falta medir o efeito nos baús.
- **Decidido:** no mapa (armadilhas, portas secretas, baús) vale o maior PER/SOR do grupo; o crítico
  usa a SOR de quem ataca. Exceção: a chance de achar relíquia usa a SOR somada (§5).

## 7. Raridade e crescimento

- **Decidido:** Comum, Raro, Épico, Lendário. A raridade só muda pela evolução, paga na cidade.
- **Decidido:** nenhum personagem é obrigatório; personagens de raridade baixa podem ter habilidades
  que resolvem andares específicos.

| Raridade | Multiplicador de crescimento | Nova habilidade a cada |
|---|---|---|
| Comum | ×1,00 | 5 níveis |
| Raro | ×1,05 | 4 níveis |
| Épico | ×1,10 | 3 níveis |
| Lendário | ×1,20 | 2 níveis |

- **Decidido — peso da raridade:** um grupo de Comuns 2 níveis acima equivale a um de Épicos. Os
  multiplicadores partem daí e são ajustados pelo simulador.
- **Decidido:** crescimento por nível = base da classe × multiplicador da raridade, sem sorteio. A
  raridade não muda os atributos do nível 1.
- **Decidido — aprendizado:** cada classe base tem 14 habilidades: 2 iniciais fixas, 10 sorteáveis (com
  1 utilitária) e 2 raras. Cada personagem aprende 8 delas, sorteadas pela semente dele sem repetir; as raras
  saem com um terço do peso. Dois da mesma classe diferem em cerca de um terço do repertório, e um Comum pode
  valer a vaga por uma rara: as do Arqueiro (Flecha Incendiária, Flecha Sagrada) e do Mago (Chuva Ácida, Luz
  Cegante) trazem elementos que a classe não tinha. Quem já existia mantém a ordem que tinha.
- **Decidido — sem habilidade repetida na mesma ficha** (13/12): nenhuma classe base, somada a uma das suas
  avançadas, tem duas habilidades de efeito igual (`catalogo.test.ts` confere). A rara Lâmina Sedenta do
  Guerreiro repetia a Sede de Sangue do Berserker e virou Lâmina Quebra-Encanto: 30% de chance, ao acertar, de
  tirar 20% da Defesa mágica do alvo por 2 turnos. O roubo de vida fica com o Berserker. Entre classes
  diferentes ainda há pares iguais (Golpe Pesado e Tiro Certeiro, Reflexos e Passos Leves, Escudo Arcano e
  Muralha, Sabedoria e Fé Inabalável); ficam, porque nunca caem no mesmo personagem.
- **Decidido — raridade por andar:** até o andar 30, 60/28/10/2 (Comum/Raro/Épico/Lendário); depois cresce
  em linha reta até 45/40/12/3 no 50, 35/45/16/4 no 70 e 25/45/24/6 no 100. Vale para a taverna (pelo
  recorde) e para o aventureiro da torre (pelo andar). Os Épicos ficam para perto do topo. As peças seguem
  60/28/10/2.

- **Decidido — evolução de categoria** (24/12, `planos/evolucao-de-categoria.md`): do nível 75 em diante, o
  personagem sobe uma categoria por vez, até Lendário, pagando na cidade (§10). Vale para o principal, que nasce
  Épico. Os atributos passam a ser os de quem sempre teve a categoria nova. Cada evolução ensina uma habilidade,
  que o jogador escolhe entre as ativas e passivas da classe base que o personagem não aprendeu; ela não ocupa
  espaço extra nem entra sozinha na preparação. Um Comum que chega a Lendário fica com 3 a mais que um contratado.

- **Decidido:** todas as habilidades aprendidas ficam num repertório; a sequência de combate tem
  4 espaços (pode repetir habilidade). O número não cresce com o nível.
- **Decidido — espaços fixos:** cada espaço guarda a sua posição. Tirar uma habilidade deixa o espaço
  vazio no lugar, sem puxar as de trás; adicionar ocupa o primeiro vazio. Espaço vazio luta com Ataque, e
  a tela mostra "Ataque · vazio" nele. Personagem novo começa com as 2 iniciais e 2 vazios; trocar de
  classe esvazia no lugar o que ele deixou de conhecer. Antes da versão 12 do salvo a lista se fechava e
  quem tinha menos de 4 repetia as que tinha; na conversão as que faltavam viram vazio.
- **Decidido — três tipos de habilidade:**
  - **Ativa:** entra na sequência de combate.
  - **Passiva:** sempre ligada; aumenta atributo, muda o tipo do dano ou dá chance de um efeito.
    Tem 2 espaços próprios, separados dos de ativa.
  - **Utilitária:** fora do combate, ajuda o grupo na exploração. Exemplos: cozinhar (comida que
    cura ou dá buff), montar abrigo (descanso), ferreiro (reforçar a defesa). Qualquer
    classe pode ter, inclusive as de combate. Não ocupa espaço. Efeitos das classes base: Batedor
    (+1 no raio da tocha), Luz Arcana (achar portas secretas), Desarmar Armadilhas (anula as detectadas),
    Cozinhar (recuperação após a luta dobra: 20% do PV e 10% do PM), Ferreiro (+10% de DEF na luta após o descanso).

## 8. Classes

- **Decidido:** 5 classes base e, do nível 20 em diante, uma classe avançada por personagem, o principal
  incluído. A troca é feita na cidade, com quem está no grupo ou na casa.
- **Decidido — em duas levas:** dez classes prontas, duas por base (`planos/classes-avancadas.md`); as outras
  cinco depois, porque três delas pedem invocação, que o combate ainda não tem. A segunda leva sai em duas
  partes (13/12): primeiro Paladino e Bardo (`planos/segunda-leva-1.md`), depois a invocação com Domador,
  Necromante e Druida (`planos/segunda-leva-2.md`).

| Base | Prontas | Segunda leva |
|---|---|---|
| Guerreiro | Cavaleiro (protege o grupo), Berserker (dano que recupera vida) | Paladino (tanque + cura) — pronto |
| Ladino | Assassino (crítico, mira no mais fraco), Explorador (baús, tocha e segredos) | Bardo (buffs e mana) — pronto |
| Arqueiro | Atirador (alvo único), Arqueiro Arcano (fogo, gelo e raio) | Domador (invoca fera) — pronto |
| Mago | Feiticeiro (elementos em área), Bruxo (maldições, veneno e absorção) | Necromante (invoca mortos) — pronto |
| Clérigo | Sacerdote (cura, levanta caídos), Monge (corpo a corpo + buffs) | Druida (cura, raízes + invocação) — pronto |

- **Decidido — o que dá:** crescimento próprio do nível 20 em diante e cinco habilidades fixas, nos níveis 20,
  35, 50, 65 e 80, iguais para toda raridade. Somam-se às da classe base; os espaços continuam 4 e 2.
  Promover tarde não deixa ninguém para trás: no mesmo nível, o personagem é o mesmo.
- **Decidido — troca:** a primeira é grátis; mudar entre as opções da mesma base custa 6 andares de ouro.
  O que ele deixa de conhecer sai da preparação, e a arma que deixa de servir volta para a cidade.
- **Decidido — Clérigo opcional** (13/12, `planos/classes-13-12.md`): toda cura do Clérigo, do Sacerdote e do
  Monge caiu 20% (o Milagre de 2,1 para 1,68 da Magia), e a força dos biomas baixou para o grupo esperado seguir
  em 60–70%. A torre estava calibrada contando com a cura: sem Clérigo, do andar 41 em diante, quase ninguém
  passava. Agora, nos biomas 1 a 5, o grupo sem Clérigo fica a até 10 pontos do esperado; do 6 em diante ainda
  perde para os chefes (lutas longas, e na luta só o Clérigo e a absorção recuperam vida).
- **Decidido — Paladino:** tanque que cura. A cura dele é uma fração da vida máxima de quem recebe, sem
  depender da Magia: Imposição de Mãos (25% de um), Luz Restauradora (14% do grupo), Égide Divina (15% do grupo
  e +20% de Defesa e Defesa mágica). É o curandeiro alternativo ao Clérigo. A Imposição foi a 35% em 14/12 e
  voltou a 25% no mesmo dia: jogando, o Paladino ficou forte demais.
- **Decidido — Bardo:** reforça o grupo, enfraquece os inimigos e é o único que devolve PM na luta: Balada
  Serena (15% do PM de quem tem a menor fração de mana, por 4 PM) e Hino Heroico (3% do PM do grupo e reforços).
  Até 15/12 as duas devolviam 15% ao grupo todo: os curadores nunca ficavam sem mana, e um grupo de Paladino,
  Berserker, Bardo, Domador e Druida, 12 níveis abaixo do andar, subia do 82 ao 100 sem perder. Na simulação, o
  efeito era de liga/desliga: acima de ~5% para o grupo, nada mudava; sem ele, o grupo caía. Mirando um só, a
  Balada passou a tirar força aos poucos (esse grupo foi de 100% a 60% de chegar ao topo). Subir o custo de mana
  com o andar e fortalecer os biomas 9 e 10 foram testados e descartados: os dois puniam mais quem não tem Bardo.
- **Decidido — invocação** (segunda parte): a criatura entra na luta como combatente aliado, com carta e vida,
  pode ser atacada e dura até cair ou a luta acabar; uma por invocador.
  - Uma habilidade ativa a chama, pagando PM e gastando a vez. Com a criatura de pé, chamar de novo devolve a
    vida toda dela. Caída, ela sai da luta e volta se for chamada de novo.
  - Os atributos são uma fração dos de quem invoca (o ATQ e o ATM partem do maior entre os dois dele), e as
    passivas de invocação aumentam essa fração. A sequência vem dos dados; o jogador não monta.
  - Cada criatura entra na frente do grupo (vira o "inimigo da frente" para os inimigos) ou atrás dele.
  - Curas e reforços do grupo valem para ela; o reviver, não. Com todos os personagens caídos é derrota, mesmo
    com a criatura de pé. Ela não ganha XP e não sai da luta com nada.
  - As da frente são frágeis (15% a 40% da vida de quem chama): na frente, cada uma toma golpes que iriam para
    o grupo, e mais vida que isso fazia o Domador vencer quase todo chefe.
- **Decidido — Domador:** o lobo (nível 20) e o urso (80) vão na frente; Vínculo Selvagem os fortalece. Chamar
  Fera custa 12 PM (era 22, mais que o dobro do Espírito do Bosque, que ajuda mais o grupo a sobreviver). O Grito
  da Matilha (+15% de AGI para o grupo) virou Marcar a Presa: a AGI do grupo inteiro rendia mais que a fera.
- **Decidido — Necromante:** o esqueleto (20) e o cavaleiro morto (80) vão na frente; Pacto Sombrio os fortalece.
  Toque Sepulcral suga vida e a Maldição da Carne enfraquece todos os inimigos.
- **Decidido — Druida:** o Espírito do Bosque fica atrás e, a cada vez, cura um pouco o mais ferido. Se alguém do
  grupo caiu, ele se sacrifica para levantá-lo com 30% da vida e cai no lugar; o Druida pode chamá-lo de novo, mas
  desde 01/01/2027 ele só levanta uma pessoa por luta: depois disso, volta só para curar. Sem limite, o Druida levantava alguém a cada
  chamada e passava o Sacerdote em quase toda a torre. Medido com peças Comuns e poções, 120 sementes, antes / depois (Cavaleiro,
  Feiticeiro, Druida e Assassino; com Sacerdote no lugar): 100 / 100% no 35 (90%), 68 / 64% no 55 (46%), 61 / 57% no 65 (52%) e
  28 / 28% no 75 (18%).
  Desde 01/01/2027, o Espírito, o urso e o lobo invocados têm desenho próprio, para não se confundirem com a Dríade, o Urso e o
  Lobo inimigos: azul com galhada, flores e um pó brilhante em volta, preto e avermelhado.
  Sem levantar ninguém, o Druida ficava em 31% contra 73% do grupo padrão: quem cai segue caído o andar todo.
  As Raízes Constritoras podem prender cada inimigo (§9).
- **Decidido — Monge:** usa arma física. O Ataque dele parte da Magia que o Clérigo tinha, e a Magia fica,
  crescendo menos: continua curando um pouco.
- **Decidido:** o Explorador luta menos que o Assassino; rende mais ouro, itens e segredos.
- **Decidido:** aventureiros chegam sempre na classe base.

## 9. Combate

- **Decidido:** automático. O jogador define uma sequência de ações por personagem, repetida em
  loop; assiste à luta até o fim, e o log inteiro fica a um toque. Cartas com barras de PV e PM, velocidade 1×, 2× e pular.
- **Decidido — ritmo da luta na tela** (27/12, `planos/lutas-animadas.md`): cada ação é um momento só, de 0,7 s em 1×, com
  todos os efeitos juntos (antes, cada linha do log tinha a sua pausa, e quase todo mundo pulava as lutas). Golpe repetido
  no mesmo alvo soma 0,15 s e cada queda, 0,3 s; veneno e vez perdida levam 0,25 s. Os tempos estão em `TEMPOS`
  (`src/ui/batidas.ts`). Medido no andar 100 (100 sementes, grupo Lendário com peças Épicas +3): a luta típica foi de
  ~2min25 para 49 s, e o grande chefe, de ~5min15 para 1min45; em 2×, metade. Luta típica dos andares 10, 25, 63 e 99:
  12, 17, 32 e 53 s. Ferramenta: `scripts/duracao-lutas.ts`. Velocidade 3×: só se 2× ainda parecer lenta.
- **Proposto:** ordem de turno por AGI (quem é mais rápido age mais vezes).
- **Decidido — linha:** o grupo tem ordem. O primeiro de pé é o alvo dos golpes no "inimigo da frente";
  o jogador muda a ordem na cidade e no descanso da torre. Quem caiu e ficou para trás ao subir de andar volta ao lugar de antes na linha
  quando o grupo chega à cidade; quem entrou no grupo na torre fica no fim.
- **Decidido — veneno:** dano por turno, no início do turno da vítima.
- **Decidido — preso** (Druida): o preso perde a próxima vez. O chefe (o primeiro inimigo do encontro de chefe)
  resiste, para não desmontar as lutas calibradas dos andares de chefe.
- **Decidido — elementos** (Fase 3b, `planos/fase-3b-biomas.md`): fogo, gelo, raio, luz e veneno.
  Fraqueza dá +50% de dano e resistência tira 50%, sem imunidade, e só os inimigos têm. O golpe físico
  comum não tem elemento e ninguém resiste a ele: elemento é vantagem, não exigência. A cidade mostra a
  fraqueza e a resistência do bioma ao escolher o andar.
- **Decidido — dificuldade alvo:** com nível igual ao andar, 60–70% de chance de completar o andar
  inteiro, boss incluído. Grupo esperado: principal Épico + Comuns, com 3 personagens até o andar 4
  e 4 a partir do 5. A torre não escala com o tamanho do grupo. Do andar 11 em diante, o
  alvo vale para o grupo com peças Comuns do andar. Do 91 ao 100, ele baixa para 50–60%.
  Do 21 em diante, conta com o grupo já promovido. O alvo é medido sem elixires e vale para a média de cada
  bioma; andares soltos variam (o grande chefe do 50 e o 65 saem bem mais fáceis; o 31, o 41 e o 61, mais
  difíceis).
- **Decidido — torre para o grupo de 4** (26/12): a meta foi manter a dificuldade que o grupo de 5 tinha, não o alvo
  acima, do qual os biomas 6 a 10 já estavam longe (§14). A força dos biomas 2 a 10 caiu de 13% a 22%, para 0,96; 1,03;
  1,135; 1,15; 1,15; 1,31; 1,3; 1,31 e 1,39. O andar 10 usa os encontros dos andares 5 a 9. Os chefes do 70, do 80 e do
  100 ficaram mais fracos: a luta longa pesava mais com um a menos.
- **Decidido — 51 a 70 um pouco mais duros** (30/12): fáceis demais para quem jogou com 4. A força do Vulcão foi de 1,15
  para 1,265 e a da Cidadela, de 1,31 para 1,57. O Colosso (70) ficou com menos vida e ataque, porque o 70 já estava no ponto.
  Medido com peças Raras, 3 níveis abaixo e poções (40 sementes; 60 no 70), andar completo com Feiticeiro / com Berserker:
  52, 98 / 100 → 83 / 93%; 62, 100 / 100 → 93 / 90%; 68, 100 / 100 → 93 / 100%; 70, 100 / 38 → 73 / 55%.
- **Decidido — 81 a 100 mais duros** (01/01/2027, `planos/fim-mais-duro.md`): fáceis demais para quem jogou, que só gastava poção de
  mana. Todos os inimigos comuns do Abismo e do Salão ferem o grupo inteiro; a Chama Profana
  (Cavaleiro Infernal) e a Luz Cortante (Anjo e Querubim) também cortam a cura de todos pela metade por 2 turnos. A força do Abismo foi
  de 1,31 para 1,70 e a do Salão, de 1,39 para 1,55. Medido com Paladino, Berserker, Necromante e Druida, poções e os 5 elixires (30
  sementes antes, 40 depois), andares 82/85/88/92/95/98. Três Lendários e um Épico com peças Épicas, no nível do andar: de 100% em todos
  para 90/80/83/78/73/85%; os chefes do 90 e do 100 ficaram em 98%. Um Lendário e três Épicos com peças Raras, 3 níveis abaixo: no 85 e
  no 95, de 100 e 83% para 8 e 0%. Quem chega ao 81 abaixo do nível precisa subir antes.
- **Decidido — mais dano em área no 81 a 100** (01/01/2027, `planos/avatar-e-area.md`): ainda fáceis para quem joga com peças +5. Os inimigos
  comuns do Abismo e do Salão agora ferem o grupo todo em 2 de cada 3 ações, metade deles com dano físico (Chicote de Fogo, Varredura, Pisão) e
  metade com mágico (Labareda, Chama Profana, Luz Cortante). O diabrete só usa Labareda. A Luz Cortante foi de 0,6 para 0,85. A força dos
  biomas não mudou. Medido no andar completo (20 sementes, peças Épicas +5 encantadas, 5 elixires e poções): três Lendários e um Épico no nível
  do andar, 85–100% no 83 e no 88 e 60–100% no 93 e no 98; dois Lendários e dois Épicos 3 níveis abaixo, 50–80% no 83 e 35–100% no 93 e no
  98. Antes, 96–100% com o primeiro grupo. O Necromante é o que mais sofre; Paladino, dois magos e Druida ainda vencem quase sempre.
- **Decidido — ataque básico** (30/12): devolve 5% da mana máxima ao acertar (`MANA_DO_ATAQUE`), e quem usa arma mágica
  bate com a Magia. Vale só para o grupo, e a descrição diz. Antes, o Berserker ficava sem mana na 4ª luta seguida.
- **Decidido — buffs e debuffs** (30/12): medidos, vários rendiam menos que bater. Postura Defensiva, Grito de Guerra,
  Escudo Arcano, Escudo Sagrado e Canção de Coragem ficaram mais fortes. Fúria Ancestral, Mira Apurada, Quebra-Armadura,
  Maldição da Fraqueza e Maldição da Carne agora ferem e aplicam o efeito na mesma ação. Os inimigos seguem com as antigas.
- **Decidido — o alvo segue no primeiro de pé** (30/12), até jogar as mudanças deste dia. Sorteio medido: hoje o tanque toma ~62% do dano; com 50/25/15/10 pela
  posição, ~26%. Números e prazo em `planos/melhorias-andar-70.md`.
- **Decidido — mecânicas das classes avançadas:** absorção (parte do dano volta como vida), crítico extra
  (dentro do teto de 50%), defesa ignorada, golpe no inimigo com menos vida e reviver, que só levanta quem
  caiu naquela luta.
- **Decidido — ritmo:** do andar 11 ao 40, cerca de 3 andares jogados por nível (medido: 2,5 a 3,2). Do 41 em
  diante, cerca de 2 (medido: 1,7 a 2,4).
- **Futuro:** condições estilo gambit ("se aliado com PV < 30% → Curar").
- **Proposto — dificuldade do fim da torre** (18/12): o conforto do meio vem da dupla tanque + curandeiro (fora do
  chefe, quase todo o dano cai no tanque e uma cura dá conta). Para o fim, atacar essa dupla, nesta ordem
  (1 e 2 decididos logo abaixo):
  1. Inimigos que escolhem o alvo: arqueiros e assassinos mirando quem tem menos PV ou quem cura.
  2. Ferida: golpes que cortam a cura recebida por alguns turnos.
  3. Inimigos de elite: de vez em quando um inimigo com um traço a mais (regenera, devolve dano, enfurece abaixo
     da metade do PV).
  4. Menos recursos: sala de descanso a cada 2 ou 3 andares em vez de em todo andar, e menos poções por incursão
     nos andares altos. O descanso segue recuperando tudo quando existe.
  Descartado por ora: inimigos que tiram mana (a mana já é gargalo e isso fortaleceria demais o Bardo).
- **Decidido — alvo no mais fraco e ferida** (18/12, `planos/fim-da-torre.md`): três inimigos do fim miram quem tem
  menos PV agora: Arqueiro Elfo (Flecha Caçadora, 71–80), Carrasco (Decapitar, 81–90) e Anjo (Lança Celeste,
  91–100). Ferida: −50% de toda cura recebida (absorção e cura por fração inclusas, reviver não) por 2 turnos da
  vítima; reaplicar renova. Aplicam: Lâmina Infernal (Cavaleiro Infernal) e Golpe Dilacerante (Sentinela). Os Elfos
  ficam só com o alvo, para as duas novidades não chegarem juntas. Medido (40 sementes, `--calibrar --de=71`):
  grupo esperado de ~27% para ~22% na média do 71 ao 100; no teto de nível, 71–90 de 50–87% para 37–75%. Os golpes
  no mais fraco começaram mais fortes (Flecha 1,6, Decapitar 1,8) e foram baixados: o 71 caía para 2,5%.
- **Decidido — fim da torre mais duro** (21/12):
  a partir do andar 70 a sala de descanso só aparece em 1 andar a cada 3 (andares múltiplos de 3; `MAPA.descansoRaroDesde`
  e `descansoUmACada`); se ficar difícil demais, passar para 2 a cada 3. Do 80 em diante há mais lutas e emboscadas com
  Cavaleiro Infernal (81–90) e Sentinela (91–100), os que aplicam ferida. Do 70 ao 99, 1 em cada 3 guardiões da escada
  tem 4 inimigos em vez de 3 (os grandes chefes dos andares 70, 80, 90 e 100 não mudam). O jogador
  automático de `scripts/simular.ts`, que travava desde o movimento em tempo real, voltou a funcionar em 24/12.
- **Decidido — Sentença Divina** (01/01/2027, `planos/avatar-e-area.md`): o Avatar tem um golpe que mata na hora: sem defesa, esquiva nem vida que
  segure, em qualquer um de pé, sorteado, criaturas inclusas. Sai em 3 dos 12 primeiros turnos dele, sorteados a cada luta e nunca dois
  seguidos (`sorteado`, em `inimigos.ts`); se a luta acaba antes, saem menos. Ele perdeu a cura, que alongava a luta até empatar, e ganhou 25%
  de Ataque e Magia. Antes eram duas seguidas, e todo grupo com Druida vencia sempre. Pesam mais quem revive (Druida, Sacerdote), quem invoca
  e a Pena da Fênix, que age no meio da luta para servir a quem não tem nenhum dos dois.
- **Medido — o Avatar** (01/01/2027, só a luta, vida e mana cheias, os 5 elixires, nível 98, três Lendários e um Épico, peças Épicas +5
  encantadas): vitória sem / com a Pena da Fênix. "Antes" e as alternativas com 200 sementes, com os ajudantes ainda sem os golpes novos;
  "Agora" com 300, com eles.

  | Grupo | Antes | Antes, +50% de ataque | Antes, 3 ajudantes | Agora |
  |---|---|---|---|---|
  | Paladino, Berserker, Feiticeiro, Druida | 100 / 100% | 94 / 100% | 90 / 100% | 85 / 99% |
  | Paladino, Berserker, Necromante, Druida | 100 / 100% | 88 / 100% | 73 / 100% | 59 / 90% |
  | Paladino, Feiticeiro, Bruxo, Druida | 100 / 100% | 100 / 100% | 100 / 100% | 97 / 100% |
  | Cavaleiro, Feiticeiro, Sacerdote, Assassino | 61 / 93% | 54 / 83% | 53 / 87% | 47 / 74% |
  | Cavaleiro, Assassino, Monge, Bruxo | 84 / 99% | 62 / 99% | 63 / 99% | 56 / 92% |
  | Paladino, Berserker, Atirador, Feiticeiro | 30 / 82% | 11 / 60% | 7 / 38% | 20 / 45% |

  Só as sentenças sorteadas apertam os grupos com Druida sem fechar a porta a quem não revive. Três ajudantes junto com elas derrubavam o
  grupo com Necromante para 9%.
- **Proposto — restrições por bioma** (01/01/2027, `planos/restricoes-por-bioma.md`): andar custa vida ou mana, ou o bioma tira atributos.
  Medido, não implementado.

## 10. Cidade

- **Decidido — preços:** em **andares de ouro**, o ouro médio de um andar completo no recorde do
  jogador (51 no andar 1, 267 no 10). Assim nada fica barato demais com o tempo.
- **Decidido — taverna:** 4 aventureiros à venda, no nível do recorde e com as raridades da torre
  no recorde (§7). Comum 2 andares de ouro, Raro 6, Épico 15, Lendário 40. O preço é fixado quando a
  pessoa aparece. Contratar exige vaga no grupo ou na casa.
- **Decidido — evolução** (§7): 25% acima do preço de contratar a categoria de destino: Raro 7,5 andares de ouro,
  Épico 18,75, Lendário 50. De Comum a Lendário, 76,25 (~139 mil de ouro com o recorde no 75).
- **Decidido — renovação:** a lista muda quando o grupo volta da torre com ao menos uma vitória. Dá
  para **reservar** 1 pessoa, que fica com o mesmo preço até o jogador desfazer.
- **Decidido — casa:** onde moram os que não estão no grupo. 3 lugares por 3 andares de ouro; depois
  5, 7 e 9 lugares, por 5, 8 e 12.
- **Decidido — loja:** poção de vida 0,2; poção de mana 0,3; poção de reviver 0,6. Estoque sem limite. A poção
  mista e os elixires não se vendem; os guardados aparecem na loja, em "Achados guardados".
  Desde 17/12 a loja usa a grade de ícones da mochila: cada item com a quantidade que o jogador tem e o preço
  embaixo; tocar mostra o efeito, o limite por incursão e o botão de comprar.
- **Decidido — limite por incursão:** 5 poções de vida, 5 de mana, 2 de reviver, 3 mistas e 1 elixir de cada tipo.
  O excesso fica na cidade sozinho; o que se acha na torre não conta. O ouro vai todo. Com a Mochila Sem Fim equipada, 8, 8,
  3 e 5; os elixires seguem 1 de cada.
- **Decidido — equipar relíquia** (31/12): uma por vez, para o grupo todo, e só na cidade: a escolha precisa pesar, e a
  achada na torre vale a partir da próxima incursão. O espaço fica no alto da aba Grupo; o toque explica como funciona e
  abre a lista, com o bioma de cada uma. Não se vende, não se melhora e não se descarta. Nenhuma age na cidade (desconto na
  Forja ou na taverna): bastaria equipar, comprar e trocar de volta. Na torre, a Mochila mostra a equipada, se o uso do andar
  já foi gasto e o botão da Brasa Eterna.
- **A definir:** compra de habilidades.

### Equipamento

- **Decidido — espaços:** uma arma e uma armadura por personagem. Arma física para Guerreiro, Ladino e
  Arqueiro; mágica para Mago e Clérigo. A armadura segue a arma (17/12, `planos/armaduras-por-tipo.md`): física
  para quem usa arma física (o Monge também), mágica para os outros. Os dois tipos dão o mesmo, vida e as duas
  defesas; até então uma armadura servia em todos.
- **Decidido — nomes:** a arma tem nome sorteado (Espada, Adaga, Arco, Machado, Lança; Cajado, Varinha, Orbe,
  Grimório). A armadura tem o da faixa de andar em que foi achada, pelos biomas: até o 30, Couraça de couro ou
  Túnica; do 31 ao 60, Cota de malha ou Manto reforçado; do 61 em diante, Armadura completa ou Manto arcano. O nome
  não muda o que a peça dá: o andar já dá. Nos baús, 3 armaduras físicas para 2 mágicas, como as armas.
- **Decidido — conversão das armaduras** (versão 10): a vestida passou a ser do tipo de quem a veste, para ninguém
  perder a sua; a guardada foi pelo nome (Manto reforçado virou mágica; Cota de malha, Gibão de couro e Brigantina,
  físicas); todas ganharam o nome da faixa. Trocar para uma avançada de outro tipo (Clérigo para Monge) devolve à
  cidade a arma e a armadura que deixam de servir.
- **Decidido — força:** valor fixo pelo nível da peça (andar em que foi achada) e pela raridade, sem
  habilidades. Para quem está no nível dela, uma arma Comum dá cerca de +6% de ataque e uma armadura
  Comum, +3% de vida e +8% das defesas; Lendária, o triplo. Contratados chegam sem peças.
- **Decidido — origem:** 30% em cada baú (o dobro no da sala secreta), sem efeito da Sorte, e uma Rara
  ou melhor no grande chefe do bioma. Nada à venda. Dá cerca de 3 peças a cada 4 andares.
- **Decidido — uso:** as peças ficam guardadas na cidade, sem limite, e só se troca lá. As achadas
  chegam na volta, menos as achadas numa incursão que termina em derrota (§4). Quem vai para a casa leva as suas; quem vai esperar na taverna
  as deixa.
- **Decidido — Forja:** melhora de +1 a +5, sem falha e sem desgaste. Uma +5 rende como a raridade
  seguinte (a Lendária anda no passo da Épica), e custa 1,15 andar de ouro somando as cinco, no nível
  da peça.
- **Decidido — encantamento** (`planos/forja-encantar.md`): a partir do recorde 50, a Forja sorteia um encantamento
  para a peça, um só, com semente (a peça e o número da tentativa; nunca `Math.random`). Na arma, 30% das vezes é
  dano elemental (fogo, gelo, raio, luz ou veneno): cada golpe causa um extra de 10–30% do dano (pela
  raridade), com a reação do elemento (×1,5 na fraqueza do inimigo, ×0,5 na resistência). No resto, é um bônus de
  atributo: arma física atq, agi, sor ou per; mágica atm, pm, agi, sor ou per; armadura pv, def, defm, agi ou per,
  no valor de uma peça Comum de nível 1 × nível × raridade × sorte de 0,8 a 1,2. Custa 0,5 (Comum), 0,8, 1,2 ou 2
  (Lendária) andar de ouro no nível da peça; encantar de novo custa 1,5× e **substitui** o anterior, depois de
  confirmar. Não mexe no +N e não muda o preço de venda; a peça encantada pede confirmação ao vender. Não existe
  desmonte. Salvo: versão 13 (toda peça ganha `encantamento: null`).
- **Decidido — venda:** só de peças guardadas: Comum 0,1 andar de ouro no nível da peça, Rara 0,25,
  Épica 0,6, Lendária 2. O gasto em melhorias não volta. Poções não se vendem: o preço da loja sobe com
  o recorde, e guardar para vender depois daria lucro.
- **Decidido — dificuldade:** os inimigos não mudaram; o alvo de 60–70% (§9) é para quem está sem peças.
  Com o grupo todo de Comuns do andar, 79–89%; de Lendárias, 95–99%.

## 11. Online, ranking e conquistas

- **Decidido:** jogável offline com salvamento local; sincroniza com a nuvem quando há rede.
- **Decidido — versões:** publicado no GitHub Pages. Mudança no formato do jogo salvo converte o jogo
  antigo; ninguém recomeça do zero por causa de uma atualização. Salvo que não abre não é apagado: a tela
  avisa e só um herói novo o substitui.
- **Decidido (MVP online):** ranking por andar mais fundo pisado; conquistas únicas do tipo
  "primeiro a…" (chegar ao 10º andar, conseguir um lendário etc.).
- **Proposto:** recordes validados pela hora do servidor (o relógio do celular é
  burlável). Combate com semente permite reexecutar no servidor para checar.
- **Proposto — PvP assíncrono (depende da Fase 6):** botão na cidade. O adversário não precisa estar
  online: ao entrar, o jogo publica um retrato do grupo (fichas, nível médio e nível mais alto) e sorteia
  o retrato de outro jogador que tenha diferença de no máximo X em cada um desses dois números. A luta
  usa o mesmo motor, com a semente sorteada, e roda no aparelho. Cada um vê o próprio grupo à esquerda:
  a tela só espelha os lados. O motor continua igual. Sem servidor não há onde os jogadores se
  encontrarem: o GitHub Pages é estático. Fila ao vivo (Supabase Realtime) fica para depois. Com poucos
  jogadores ela esvazia, e o assíncrono sempre acha adversário.
  - **Ajustes no motor antes:** a regra de vitória já vale igual para os dois lados (feito com o Reflexo). O empate na ordem de turnos deixa de
    favorecer sempre o lado `aliados`.
  - **Em aberto:** valor de X; somar o equipamento ao critério de pareamento (raridade pesa tanto
    quanto nível); recompensa e ranking de PvP. Com recompensa ou ranking, o retrato do grupo é
    validado no servidor, porque o celular pode forjá-lo.
- **Futuro:** amigos, eventos, premiação semanal/mensal.

## 12. Monetização (fora do MVP)

- **Decidido:** sem gacha. Proteger o ranking de pay-to-win.
- **Candidatos, do mais seguro ao mais arriscado para o ranking:**
  1. Cosméticos: customização do rosto/retrato, molduras de carta, temas. Zero impacto no ranking.
  2. Mais vagas de reserva na taverna; mais espaço na casa.
  3. Anúncio recompensado para reduzir a espera (com limite diário).
  4. Pular a espera pagando — acelera o ranking; exigiria limite diário.
  5. Loja de itens melhores — impacto direto no ranking; evitar.
- **Para o MVP:** só deixar vagas de reserva como valor configurável. A espera da derrota saiu em 14/12 (§4).

## 13. Visual

- **Decidido:** texto + desenhos. Personagens exibidos como cartas (desenho, raridade, classe).
  No mapa, só o principal, de corpo inteiro.
- **Decidido:** medieval escuro à luz de tocha (quase preto, dourado e pergaminho), só com o celular
  em pé.
- **Decidido — pixel art:** desenhos de 32×32 do Dungeon Crawl Stone Soup (domínio público, CC0),
  montados por `scripts/montar-arte.py`, que recusa os que o pacote lista como sem licença conhecida.
  A luta é uma cena só, com os dois lados no cenário do lugar. Inimigo, bioma ou classe novos precisam de
  desenho: `src/ui/arte.test.ts` cobra.
- **Decidido — mochila em grade** (17/12): poções e elixires viram ícones em pixel art (16 × 16, desenhados em
  `montar-arte.py`: poção em frasco redondo, elixir em vidro comprido, cada um na sua cor; a mista é metade azul,
  metade vermelha), com a quantidade no canto. Só aparece o que o grupo tem, mais o elixir valendo, marcado com
  estrela. Um toque abre embaixo o nome, o efeito e os alvos (poção) ou "Beber" (elixir); outro toque fecha. Peças
  achadas e o cristal de retorno seguem abaixo, como antes.
- **Decidido — peças em ícones** (17/12): um desenho por nome de peça (13), dos tiles do DCSS, gerados em
  `montar-arte.py`. A ficha da peça mostra o ícone ao lado do texto em todas as telas. Na mochila ("Peças achadas")
  e na Forja ("Guardadas" e "Em uso"), as peças viram grade: borda na cor da qualidade e a melhoria (+N) no canto;
  um toque abre a ficha embaixo e, na Forja, melhorar e vender. A troca de equipamento segue em lista, por causa da
  comparação de atributos.
- **Decidido — relíquias em ícones** (31/12): um desenho de 32 × 32 por relíquia em `montar-arte.py`; 16 são próprios, 4 e o baú
  vêm do DCSS. No minimapa, o baú é rosa.
- **Decidido — arma equipada no boneco** (17/12): sem arma, o herói segura a da classe e da aparência; com uma
  equipada, ele aparece sem ela e com a da peça na mão direita (uma camada por nome de arma, dos tiles do DCSS, em
  `montar-arte.py`). Orbe e grimório, que o pacote só tem para a mão esquerda, vão espelhados para a direita, para
  não brigar com o escudo do Clérigo. Vale na carta, na luta, na fileira e no mapa.
- **Decidido — armadura equipada no boneco** (17/12): a roupa do herói dá lugar à da armadura (uma por nome, das
  seis do §10, dos tiles do DCSS). Cada armadura traz bota e calça próprias e veste o
  corpo todo: sem isso, quem anda de túnica (Mago, Clérigo) ficava sem calça. Com qualquer peça equipada, o boneco se monta em
  partes: o que fica atrás da roupa, a roupa, o que fica na frente (cabelo, elmo, escudo) e a arma. Sem peça, segue
  o boneco inteiro de antes. As partes e o índice `herois/partes.json` saem de `montar-arte.py`.
- **Decidido — roupa sem armadura** (17/12): sem peça, todo herói anda de roupa comum (bota, calça e camisa, ou
  túnica), uma por classe, em vez das armaduras e elmos variados de antes: Guerreiro de camisa branca e calça
  marrom, Ladino de preto, Arqueiro de verde-claro, Mago de túnica vermelho-clara, Clérigo de túnica azul-clara.
  As avançadas variam a da classe de origem (Cavaleiro listrado, Assassino de preto e pano, Atirador de verde,
  Feiticeiro de vermelho forte, Bruxo de lilás, Necromante de cinza, Sacerdote de branco, Monge de bege, Druida
  de verde; o Berserker veste pele de bicho). Capa e chapéu seguem por aparência. Sem arma equipada, as classes
  iniciais levam pouco: faca no Guerreiro e no Ladino, arco curto no Arqueiro, maça pequena no Clérigo, cajado no
  Mago; os escudos ficam, só de enfeite. A Couraça de couro é um colete de couro vermelho fechado, e o Manto arcano, preto com dourado.
- **Decidido — animações** (16/12, `planos/animacoes.md`): na luta, o valor do golpe ou da cura sobe e some sobre
  o retrato; o crítico vem maior, com "!" e tremida mais forte; o clarão de quem apanha ganha a cor do elemento
  (fogo laranja, gelo azul, raio amarelo, luz branca, veneno verde, inclusive o veneno por turno); quem cai tomba
  um pouco e escurece; a esquiva dá um pulinho para o lado com o rótulo "Esquivou". As durações acompanham a
  velocidade, para acabar antes do próximo momento. No mapa, o baú dá um brilho dourado e um pulo.
  São só visuais e somem com "reduzir movimento" no aparelho. O evento de dano do log leva o elemento do golpe.
- **Decidido — armadilhas na tela** (27/12, `planos/armadilhas.md`), nas duas visões:
  - **Gatilho no chão** (30/12, `planos/passagens-e-gatilhos.md`): um objeto só de cada bioma, no lugar do botão de antes, que não
    combinava com eles. Bioma novo precisa do seu (`src/ui/gatilhos.ts`).

    | Bioma | Gatilho | Bioma | Gatilho |
    |---|---|---|---|
    | Goblins | boca de ferro | Vulcão | crosta rachada |
    | Catacumbas | caveira de olhos acesos | Cidadela | engrenagem com lente |
    | Gelo | cristais | Elfos | flor |
    | Ruínas | laje com runa | Abismo | olho |
    | Bosque | roda de cogumelos | Deuses | selo dourado com gema |

  - **Qual é a armadilha:** duas pistas. O gatilho acende na cor do tipo (espinhos vermelho, veneno verde, gelo azul, pedra laranja,
    alarme amarelo, runa sombria roxa), e o piso em volta tem um sinal igual em todos os biomas: pontas
    de ferro, poça, geada, cascalho, fio com sinos e círculo de runas. O alçapão não tem gatilho: é o próprio buraco. Só a cor não bastava: vermelho, laranja e
    amarelo se confundem no escuro.
  - **Estados:** pisado, afunda e se apaga; desarmado, fica partido; nos dois, o sinal some. O não percebido só aparece depois da
    pisada. As marcas ficam até o grupo subir; no minimapa, só a ativa tem cor. A visão de cima, desligada, mantém os botões.
  - **Golpe:** o grupo fica parado de 0,6 a 1,6 s, e a vida só desce na carta quando o golpe chega. Os espinhos saltam da parede,
    com o grupo virado para ela (na passagem larga, das duas paredes), e ficam um pouco para fora, também na desarmada. A pedra desce numa corrente e volta ao
    teto, à vista. O veneno solta uma fumaça verde que cobre a visão, menos as cartas; o gelo dá um clarão azul e o alarme,
    um dourado. Tempos em `src/ui/armadilhas.ts`.
  - **Jato, runa sombria e alçapão** (30/12): o jato não tem gatilho, só o chão queimado e a boca na parede; a chama segue o
    mesmo relógio que o motor usa para queimar. A runa dá um clarão roxo, e a carta mostra a mana perdida em azul.
  - **Alçapão é um buraco** (01/01/2027): percebido, o piso da passagem inteira está aberto, com paredes que somem no escuro e lascas
    na beirada; gasto, tem três tábuas por cima. Na queda, o piso se parte (só se ninguém o percebeu), a vista se inclina e
    desce até a beirada (0,75 s), o poço com a pedra do bioma passa pelos lados até o piso de baixo (1 s), e o grupo se levanta
    no baque (`src/ui/alcapao.ts`). Antes eram um sinal de frestas e dobradiças no piso e uma figura parada de molduras.
  - **Cartas:** veneno e gelo têm ícone fora da luta e desde o primeiro momento dela.
  - Em jogo salvo antigo a armadilha pode estar longe das paredes: os espinhos saem do chão, em volta do gatilho.
  - Com "reduzir movimento", ficam só as marcas e os ícones, sem os golpes.
- **Decidido — golpes e efeitos na luta** (27/12, `planos/lutas-animadas.md`): no corpo a corpo, a carta avança um pouco na
  direção do alvo e um corte aparece nele; magia e flecha cruzam a arena, uma por alvo, e a magia estoura ao chegar, com
  um desenho por elemento (sem elemento, uma estrela roxa; Labareda, Sopro de Fogo, Chuva Infernal, Fogo
  Sagrado e Chamas Negras têm só o desenho de fogo, sem o elemento no dano). Golpes seguidos no mesmo alvo mostram os
  números em sequência.
  Os efeitos ativos ficam em ícones ao lado da carta (nos inimigos, embaixo das barras): seta com a sigla do atributo,
  veneno, ferida e preso, até 4 e "+N"; em tela baixa, os inimigos mostram só as setas. Desenhos do DCSS, menos o corte e
  as setas, feitos em `montar-arte.py`. Com "reduzir movimento", somem voo, corte e avanço.
- **Decidido — sono, nível e viagens** (16/12, `planos/descanso-nivel-viagens.md`): ao descansar, o grupo dorme
  por ~3 s: pálpebras fecham a tela (0,8 s), "z z z" sobe sobre o herói no escuro (1,5 s) e a tela reabre (0,7 s)
  com as barras de vida e mana enchendo; um toque pula, e nada se faz durante o sono. Quem sobe de nível ganha, na
  tela de fim da luta, o letreiro "Novo nível!" no vão acima da carta, em pixel art (letra preta com contorno
  dourado, desenhada em `montar-arte.py`) e sem cobrir o herói (a coroa sobre a carta foi
  testada e saiu: cobria o herói). Cada letreiro fica 0,9 s e some; com vários, o próximo só aparece quando o
  anterior sumiu (17/12: a 0,3 s um do outro, ficavam juntos na tela e, mais largos que a carta, se cobriam). Com
  "reduzir movimento", o letreiro não sobe nem brilha, só acende e apaga na mesma ordem. Nas viagens, uma cena em pixel
  art cobre a tela, a troca acontece por trás e a cena some (~1,3 s): estrada com a cidade ao fundo ("De volta à
  cidade", pelo cristal ou pela vitória), estrada com a torre ao fundo ("Andar N", ao entrar pela cidade) e escada
  de pedra dentro da torre ("Andar N", ao subir). A cidade é uma vila de telhados de alturas variadas atrás de um
  muro baixo, com um campanário fino fora do centro: a primeira versão, com uma torre central e bandeira, parecia
  um castelo. Na derrota não há cena: a folha do fim já basta, e a volta é direta (a tela preta com "Você foi
  derrotado!" foi testada e saiu). As cenas são desenhos próprios em `montar-arte.py`; a íris e o clarão da View
  Transitions API foram testados e saíram, por estranhos.
- **Decidido — no mapa** (20/12): o inimigo aparece onde está e desliza de casa em casa a cada passo (ver §5,
  inimigos que andam). Substitui a ronda só visual de 14/12, em que a luta ficava presa à casa do evento. O aventureiro perdido é um
  viajante de capuz verde, sem arma, com uma tocha (montado com peças do kit em `montar-arte.py`): o de
  antes, armado, parecia inimigo.
- **Decidido — cenários de luta** (30/12): a luta não mostra onde o grupo está, e sim um cenário próprio, em pixel art de
  240 × 360. São três por bioma, conforme o lugar do encontro (`lugarDaLuta`, em `src/ui/CenarioDaLuta.tsx`): sala,
  corredor (também as emboscadas e os invasores que alcançam o grupo ali) e guardião da escada. Valem nas duas visões.
  As cenas saem de `scripts/cenarios/cenas.py`; bioma novo precisa das três. Antes, o fundo era a primeira pessoa parada.
- **Decidido — contorno nos inimigos** (30/12): todo inimigo tem contorno preto fechado em volta. Os tiles do DCSS trazem o
  deles em parte dos desenhos; `contornar`, em `montar-arte.py`, completa os outros.
- **Decidido — arte da primeira pessoa** (26/12): cada bioma tem teto próprio (4 variações, nunca a pedra da parede,
  para a quina de cima aparecer). Os enfeites de parede saem nas quatro faces, e a porta secreta segue sem nada que a denuncie. Figuras em pé
  têm sombra no chão, e a luz da tocha oscila de leve (firme com "reduzir movimento"). As faixas de fundo da luta antiga
  saíram.
- **Decidido — passagem secreta** (30/12): descoberta, abre um vão em 3D na própria parede, com moldura e folha de cada bioma
  (`src/ui/passagens.ts`), e o corredor segue reto ou para o lado. A folha fica aberta para dentro, no lado em que o corredor
  não passa. Substitui a figura plana no meio da casa, que tapava a curva. Antes de descoberta, é parede como as outras. Bioma novo
  precisa da sua.
- **Decidido — porta da escada** (27/12): a escada fica atrás de uma porta trancada numa parede da sala do guardião
  (`escadaDe`, em `src/engine/mapa.ts`), e não mais onde ele estava. Ao vencê-lo e pegar a chave, o grupo se vira para
  ela e a porta se abre, com os degraus à vista; sobe-se da casa em frente. O lugar sai só do mapa: vale também para
  andares já salvos. Fechada, já aparece no mapa e no minimapa depois de vista. Desde 28/12, na primeira pessoa ela é um
  modelo 3D (`portaDaEscada`, em `src/ui/modelos.ts`): batente de pedra saliente, vão aberto na parede (`vaos`, em
  `visao.ts`), folha recuada e, aberta, os degraus subindo para a luz. As cores vêm de cada bioma, que precisa das suas.
- **Decidido — pés no chão** (28/12): quem anda pisa na última linha do próprio desenho, e respira esticando, sem sair do
  chão. Lobos, cão infernal e rato, desenhados na diagonal, tiveram as patas de trás baixadas, e a sombra preta pintada
  saiu (`NO_CHAO` e `NO_AR` em `montar-arte.py`). Quem voa ou nada (`FLUTUAM`, em `Retrato.tsx`) fica acima do chão,
  subindo e descendo. Na luta, todos têm sombra no piso.
- **Decidido — enfeites:** rachaduras, teias, caixas, ossos, estalactites e outros, próprios de cada bioma
  (`src/ui/enfeites.ts`). São só visuais: não bloqueiam o movimento, saem da semente do andar e não
  cobrem nem denunciam evento ou segredo. Bioma novo precisa dos seus.
  Na primeira pessoa, os ossos também têm volume, baixinhos no piso (27/12).
- **Decidido — caveiras** (31/12): têm testa larga, nariz, dentes um a um e mandíbula separada, em todos os biomas. Nas
  paredes do Abismo são demoníacas, com chifres, presas e brasa nos olhos; no chão, nas jaulas e nos nichos dele, são as
  comuns (`caveira` e `caveiraDemoniaca` em `src/ui/nichos/pecas.ts`).
- **Decidido — caveiras quebradas** (01/01/2027): sem mandíbula, furada, rachada, sem o topo ou só metade. Numa pilha, parede ou
  prateleira, metade delas sempre sai quebrada, de jeitos diferentes, menos a de só metade, que empilhada ficava estranha; a que está sozinha, metade das vezes. A da armadilha e a de olhos
  acesos do ossuário ficam inteiras. Todo objeto com volume passou de 3 para 5 formas.
- **Decidido — enfeites com volume** (27/12): na primeira pessoa, caixotes, barris, vasos, cogumelos, pedras, colunas,
  cristais, plantas e afins são modelos 3D de poucas faces, feitos por código (`src/ui/modelos.ts`), com texturas na
  escala de ponto das paredes. Ficam sempre encostados: os grandes nas salas, de preferência nos cantos, às vezes com
  um pequeno ao lado; nos corredores, só os pequenos (`objetosDoAndar` em `src/ui/enfeites.ts`). Desde 28/12
  também têm volume as conchas, as algas e o musgo, as algemas e os estandartes da parede, e o que pende do teto
  (estalactites, gelo, basalto, mármore e cipós). Só o que é da superfície segue pintado (rachaduras, fendas, folhas e
  cinzas). A visão de cima mantém os desenhos dela.
- **Decidido — arte do acampamento** (27/12): fogo animado sobre lenha e brasa, pedras de sentar, e nos cantos fechados
  da sala uma tenda, uma pilha de lenha e uma cama. O clarão do fogo ilumina chão, paredes, objetos e inimigos em volta,
  sem atravessar parede, e a fogueira já achada se vê além do alcance da tocha. Ao descansar, o grupo se vira para ela.
- **Decidido — salas com tema** (30/12, `planos/andares-com-detalhes.md`): nos 10 biomas, cada sala tem um tema, sem
  repetir no andar enquanto houver outro: três por bioma, e um só da sala do guardião (tabela no plano). O acampamento
  fica sem tema. O marco da sala fica num **nicho** aberto na rocha, que se vê e não se pisa: é só visual, não muda o mapa
  nem os jogos salvos, e nunca toma a porta da escada nem uma passagem secreta. Os objetos da sala seguem o tema. Temas em
  `src/ui/temas.ts`, marcos em `src/ui/nichos/<bioma>.ts`, objetos em `src/ui/objetosDosTemas.ts`.
- **Decidido — luz própria** (30/12): o marco de cada sala ilumina o que está em volta, na cor dele, sem atravessar parede, e
  se vê além da tocha, até 14 casas. Nos corredores, cada bioma tem a sua luz de parede: tocha (Goblins), tocha verde
  (Catacumbas), cristal (Gelo e Elfos), líquen (Ruínas), fungos (Bosque), rachadura acesa (Vulcão e Abismo), lâmpada
  (Cidadela) e sol (Deuses). É calculada uma vez por andar. A fogueira usa o mesmo sistema.
- **Decidido — altura e céu aberto** (30/12): corredores e acampamento têm teto de 1 casa; a sala do guardião é sempre alta (1,8 a
  2,2) e as outras, às vezes. No alto há vitrais, colunas inteiras, cascatas, engrenagens e correntes, conforme o bioma. Bosque (noite),
  Ruínas (entardecer) e Deuses (dia) têm partes a céu aberto. Só visual: vale também para andar salvo. Números em
  `src/ui/alturas.ts`, peças em `src/ui/altos.ts`.
- **Decidido — marca de cada andar** (30/12): alagado, desabado, tomado por teias, às escuras, em festa, florido ou ossário,
  conforme o bioma, pela semente e sem repetir a do andar anterior. Muda os objetos, as luzes de parede e a cor da tocha; o
  último andar do bioma é o mais carregado. Só visual: "às escuras" não encurta o alcance da tocha. Em `src/ui/marcas.ts`.
- **Decidido — desempenho da primeira pessoa** (31/12): o cenário do andar só se refaz quando muda algo que se vê nele (porta
  secreta ou fogueira achada, escada aberta), nunca a cada passo; cada objeto só é preparado quando aparece na tela pela
  primeira vez. Antes, o andar inteiro se refazia a cada casa: no computador, 36 ms no Abismo e nos Deuses, 22 no Vulcão
  e de 5 a 17 nos outros, várias vezes mais no celular. Agora fica abaixo de 1 ms em todos.
- **Decidido — desempenho do mapa:** o andar é desenhado inteiro uma vez, ao entrar (`src/ui/cenario.ts`), e
  uma camada de escuridão esconde o não revelado. Detalhe de cenário novo entra nesse desenho, para não
  pesar ao andar.
- **Decidido:** aparências e nomes são marcados como masculinos ou femininos e sorteados juntos; barba só
  nos masculinos. São 42 nomes por gênero (eram 10 até 13/12, e dois Magos de mesmo nome e rosto pareciam a
  mesma pessoa). Os rostos ainda são 3 por gênero.

### Ícone

- **Decidido:** um guerreiro do próprio jogo na porta acesa da torre, em pixel art (`scripts/montar-icone.py`).
  Os deuses ficam de fora: só aparecem no começo e no fim da história.

### Som

- **Decidido:** a cidade tem cinco músicas, que se revezam a cada 5 minutos; a torre, a luta e o guardião da
  escada têm uma cada. A fanfarra do fim da luta para quando o jogador continua.
  Efeitos nos acontecimentos do mapa, em cada golpe da luta, nas compras e nos botões (`src/ui/sons.ts`).
  Entrar na torre e subir de andar soam como passos na escada. Desde 26/12, na primeira pessoa, andar soa:
  uma pisada baixa a cada duas casas (uma por casa seriam 4 por segundo).
- **Decidido — sons da primeira pessoa** (26/12): esbarrar na parede dá um tranco, uma vez por toque. O inimigo que chega
  a até 4 casas sem estar à vista rosna uma vez, do lado em que está (com fone, dá para saber qual), junto da borda
  vermelha. São derivados dos efeitos que já existiam (`montar-som.py --derivados`).
- **Decidido — armadilhas** (27/12): um estalo na pisada e, quando o golpe chega, um som por tipo, entre os que já existiam
  (`SOM_DO_GOLPE` em `src/ui/sons.ts`).
- **Decidido — descanso e nível** (16/12): o descanso toca uma cantiga de ninar sintetizada (8 notas descendo até
  o Sol grave, ~3 s) enquanto o grupo dorme, e a música da torre baixa e volta de onde parou. O som de subir de
  nível toca com o aviso "Novo nível!", no fim da luta, uma vez por personagem; no mapa ele não toca mais.
- **Decidido — cura, bênção e caçada** (30/12): curar tem um som próprio, calmo, e fortalecer, outro; nenhum abre mais com o
  som do feitiço de ataque. A caçada tem música derivada da faixa da torre. Tudo sai de `montar-som.py --derivados`.
- **Decidido:** música e sons se desligam e têm volume (0 a 100%) em separado, no botão do cabeçalho. A escolha é do aparelho, não do
  jogo salvo.
- **Decidido:** só arquivos CC0, montados por `scripts/montar-som.py`. Em segundo plano, o jogo se cala.

## 14. Pendências gerais

- Tempo até zerar: medir com os primeiros andares jogáveis. Com a curva atual, completar o andar
  rende o XP de 1,3 nível no andar 1, 0,4 no 5 e no 10 (`npm run simular`).
- Salto de 3 para 4 personagens: no andar 5, com nível = andar, um grupo de 3 completa 0% e um de 4,
  67%. Com 3 níveis a mais, o de 3 chega a 76%. O 4º vem da taverna (um Comum cabe no bolso ao fim
  do andar 4, com pouca folga) ou do aventureiro garantido no andar 4. Com 4, o andar 3 fica em 100%: conferir jogando.
- Sem repetir andares, um Raro não cabe no bolso no 1º bioma: ao fim do andar 10 há ~1.540 de ouro, e
  ele custa ~1.750. Conferir jogando se o preço desanima.
- Nível pesa muito: 2 níveis acima do andar levam de ~65% para ~98%.
- Clérigo (anotações de 12/12): cura 25% maior no Clérigo, no Sacerdote e no Monge, Luz Sagrada de 1,1 para 1,3
  e 4 habilidades novas de buff e debuff. A força dos biomas subiu para manter o alvo (1,04; 1,2; 1,3; 1,43; 1,45;
  1,475). Do andar 11 em diante, trocar o Clérigo por um Ladino ou Arqueiro tira de 4 a 60 pontos; no 1º bioma,
  na média, 3 (66% contra 63%). Nos andares 1 e 3, com 3 personagens, o grupo sem Clérigo ainda vai 10 pontos
  melhor: a cura sai na ordem da sequência mesmo sem ninguém ferido. A saída seria a condição "se aliado ferido"
  (§9, Futuro).
- Clérigo (13/12): com a cura −20% e as forças 1,01; 1,17; 1,255; 1,365; 1,4; 1,41; 1,545; 1,49; 1,6; 1,79, o
  grupo esperado faz 67, 66, 65, 65, 64, 63, 64, 64, 66 e 60% por bioma. Sem Clérigo (2 Ladinos): 75, 63, 59, 55,
  55, 24, 21, 18, 4 e 1%. Andares soltos seguem fáceis onde chega uma habilidade avançada: o 65 (94%); o 50 e o 80
  foram corrigidos pelos grandes chefes (67% e 72%).
- Grupo de 4 (26/12, peças Comuns, média de três grupos: sem Arqueiro, sem Ladino e sem Mago), 5 antes contra 4 agora, em
  andares diferentes dos usados para calibrar. Sem poções, biomas 1 a 5: 98/83, 58/47, 55/50, 31/30 e 38/47%. Com
  poções, 6 e 7: 62/60 e 64/64%. Grupo forte (3 Lendários e 1 ou 2 Épicos) com poções, 6 níveis abaixo no 8 e no 9:
  4/6 e 24/27%; no nível do andar, no 10: 86/91%. Chefes, grupo forte: 70, 98/94%; 80, 70/72%; 100, 23/23%. No andar
  10, grupo esperado sem poções: 60/58%. Falta conferir jogando.
- Fim da torre (26/12): já com 5 e antes desta mudança, o grupo esperado sem poções fazia 18, 18, 2, 1 e 0% nos biomas 6
  a 10, bem abaixo do alvo. Decidir se o alvo ainda vale ali.
- Segunda leva, parte 1 (13/12), andares 25 a 95, 100 sementes: grupo padrão 67%; Paladino no lugar do Cavaleiro
  77%; Bardo no lugar do Assassino 63%; Paladino no lugar do Clérigo 54% (sem curandeiro, 34%). O Paladino no
  lugar do Clérigo ainda cai no alto (34% no 55, 11% no 95). O Bardo é fraco no 45 (22%), antes da Dissonância.
- Segunda leva, parte 2 (13/12), andares 25 a 95, 100 sementes: grupo padrão 67%; Domador no lugar do Atirador
  80%; Necromante no lugar do Feiticeiro 73%; Druida no lugar do Sacerdote 63%. O Druida cai do 75 em diante
  (45, 42 e 38%) e o Domador sobe (95 e 89% no 85 e no 95). As ações das criaturas não contam no limite de 500
  da luta. Um grupo só de apoio (Paladino, Necromante, Druida, Bardo e Domador) empatava sem fim com o grande
  chefe do 80: o simulador desiste do andar depois de 3 empates seguidos.
- Estilo de jogo (13/12, 40 sementes, andares 25/45/65/85/95, peças Comuns): no nível do andar, 60/48/98/78/58%.
  Com +2 níveis, 100/80/100/88/78%; os 5 elixires bebidos na entrada, 95 a 100%; 5 poções de vida, 5 de mana e
  2 de reviver, 92/90/100/92/70%; elixires e poções juntos, 100% em todos, mesmo um nível abaixo do andar. O
  alvo de 60–70% vale para quem entra sem nada; quem entra com tudo isso vence quase sempre. Os elixires na
  entrada pesam mais que tudo: o grupo acha 35% de chance por baú e cada incursão leva 1 de cada.
- Elixires: bebidos antes do boss, sobem o andar completo em 0 a 7 pontos. Juntados para um chefe, pesam mais.
- Recuperação de 10% do PV e 5% do PM e elixires de +10% (14/12, 40 sementes; `npm run simular -- 40 --estilo`, que
  agora também usa as poções de mana): andares 25/45/65/85/95 com peças Comuns, no nível do andar, de
  50/30/95/52/25% para 35/30/82/45/15%; com os 5 elixires na entrada, de 98–100% para 72/82/98/88/58%; com 5
  poções de vida, 5 de mana e 2 de reviver, de 92/80/100/85/70% para 88/85/100/90/72% (a poção de mana compensa a
  recuperação menor); elixires e poções juntos seguem em 98–100%. Andares 1 a 10, mesmas peças: de 78–90% para
  38–75% sem nada, e 88–100% com as poções. No `--calibrar`, o grupo esperado sem nada cai de 69% para 36% nos
  andares 1 a 10 e de 64% para 45% do 11 ao 100, uniforme por bioma (~−20) menos no 10 (66% → 19%), onde as lutas
  são longas. O alvo de 60–70% passa a valer para quem entra com poções; sem nada, fica perto de 40%. Meio-termo
  medido, 15% e 10%: 58–85% nos andares 1 a 10 e 42/28/92/48/18% nos altos, sem nada; ficou 10% e 5%, por
  decisão de 14/12. Conferir jogando, sobretudo
  o andar 1 (sem ouro para poções na primeira entrada) e o bioma 10.
- Imposição de Mãos (14/12, 40 sementes, andares 25 a 95, peças Comuns, já com a recuperação de 10% e 5%): grupo
  padrão 44% em média. Paladino no lugar do Cavaleiro: 58% com 25%, 65% com 35% e 68% com 40%. No lugar do Clérigo:
  34%, 43% e 45% (sem curandeiro, 23%). Ficou 35%, e voltou a 25% no mesmo dia: jogando, o Paladino ficou
  desbalanceado. Os dois sofrem do 75 em diante (no lugar do Clérigo, de 0% a 10% com qualquer valor), onde só a cura
  do Clérigo segura.
- Chamar Fera (14/12, 40 sementes, `--avancadas`, andares 21 a 100, peças Comuns): grupo padrão 44% em média; Domador
  no lugar do Atirador 40% com 22 PM e 44% com 12 (nos andares 21 a 60, 46% e 51%, contra 47%). Ficou 12. O Domador
  faz 0% nos grandes chefes do 80, do 90 e do 100 com os dois custos.
- Raridade: o alvo "Comuns +2 níveis ≈ Épicos" (§7) só vale perto do andar 20 (86% e 91%). No 1º
  bioma, os 2 níveis pesam mais que a raridade.
- Evolução de categoria (24/12, 40 sementes, `npm run simular -- 40 --evolucao`, peças Comuns e poções no limite),
  andares 75/80/81/85/90/91/95/100: Épico + Comuns 33/0/50/23/65/0/5/0%; principal Lendário + Comuns
  40/0/70/58/78/10/13/0%; todos Épicos 70/48/85/73/93/50/45/10%; todos Lendários 93/98/100/98/98/95/100/70%. Um
  grupo todo Lendário quase não perde; o que segura é o preço (355 andares de ouro para evoluir o grupo inicial e
  mais dois Comuns). Conferir jogando; se chegar cedo demais, o ajuste é `EVOLUCAO.fatorPreco`. A medida não
  conta as habilidades novas: a preparação padrão usa as primeiras aprendidas.
- Preparar o elemento pesa muito: com peças Comuns, escolher as habilidades para a fraqueza do bioma leva
  de 62–74% para 91–100% nos andares 21 a 40, e de 66–79% para 73–90% nas Catacumbas. Conferir jogando se
  ficou fácil demais; o ajuste é o multiplicador de fraqueza (+50%).
- Classes avançadas, andares 21 a 60 com peças Comuns: o grupo promovido completa 62–67% em média por bioma, mas
  varia por andar (45% no 31, 94% no 50), porque todos aprendem juntos nos níveis 35 e 50. O 21 e o 31 ficaram
  mais difíceis que antes, e o grande chefe do 50, mais fácil.
- Sem promover, o grupo cai para ~15% nos andares 21 a 30, ~35% do 31 ao 40 e perto de zero do 41 em diante. A
  troca é grátis e a cidade avisa; conferir se alguém fica preso por não ver.
- Trocar uma só classe do grupo muda o resultado em até 15 pontos na média do bioma, com exceções: no
  Bioma 4, o Bruxo rende 25 a mais, porque o fogo do Feiticeiro é resistido; nos biomas 4 e 5, um Arqueiro
  Arcano fica 15 abaixo e 14 acima, conforme o elemento.
- Preparar o elemento, com o grupo promovido, leva a 75–94% em média por bioma. Antes eram 91–100%.
- Biomas 7 e 8 (força 1,63 e 1,52; XP 3,1 e 3,3), grupo promovido com peças Comuns: 48/93/55% nos andares
  61/65/70 e 60/64/79% nos 71/75/80, médias de 65% e 68%; 1,7 a 2,4 andares por nível. Sem Clérigo, o grupo
  quase não passa (0–29%). Com elixires antes do boss, o grande chefe do 70 vai de 55% a 77%.
- O grande chefe do 80 é sensível: entre 610 e 680 de vida, a chance vai de 98% a 49%. Ficou em 650 (79%).
  Em 13/12, com a cura menor, subiu para 680 (72%; 700 já dá 55%). O Ent Ancião (grande chefe do 50) foi de 470
  para 650 de vida (94% → 67%). Os dois caem nos níveis em que chega uma habilidade avançada. O 65 fica como o
  andar de folga da Cidadela (94%): fortalecer o chefe dele pesaria também no 61 e no 70.
- Biomas 9 e 10 (força 1,68 e 1,93; XP 3,5 e 3,7): 60/76/68% nos andares 81/85/90 e 58/50/52% nos 91/95/100,
  médias de 68% e 53%; 1,7 a 2,3 andares por nível. O Avatar dos Deuses ficou com menos vida que os outros
  grandes chefes (450): o Salão já é forte pela força do bioma. Sem Clérigo, o grupo quase não passa (0–3%).
- O Salão é o bioma mais sensível: força de 1,9 a 1,95 leva a média de 65% a 50%.
- Andares 61 a 80 conferidos em 13/12, depois de uma partida que os achou fáceis: no nível do andar, seguem
  na faixa dos vizinhos (48–79%), salvo o 65 (93–98%), que cai no nível da 4ª habilidade avançada. O que deixou
  fácil foi o grupo acima do nível (+3: 78–100%; +5: 93–100%) e o Clérigo Lendário (75–100% sozinho). A margem
  de XP caiu para 3 (§4); o 65, o 80 e o peso do Clérigo ficam para a revisão das classes.
- **Medido — relíquias** (31/12, `npm run simular -- 200 --reliquias --andares=55,75,85,95`): andar completo do grupo
  esperado, com peças Comuns e poções no limite. Diferença em pontos para o mesmo grupo sem relíquia, nas mesmas 200
  sementes (margem de ±2 a ±7):

  | Relíquia | 55 (43%) | 75 (17,5%) | 85 (47%) | 95 (17,5%) |
  |---|---|---|---|---|
  | Mochila Sem Fim | +8 | +1,5 | +11,5 | +27,5 |
  | Punhal do Regicida | +1,5 | +10,5 | +14,5 | +18 |
  | Cálice da Vida | −2 | +6 | +8,5 | +18,5 |
  | Pena da Fênix | +16,5 | +4 | +3,5 | +0,5 |
  | Brasa Eterna | +1,5 | +5 | +5,5 | +8 |
  | Chave Mestra | +4,5 | +2 | +4 | +10,5 |
  | Frasco sem Fundo | +5,5 | +1 | +2 | +8 |
  | Presa do Caçador | +4,5 | +2 | −1 | +6 |
  | Sino do Despertar | +5 | +5 | +4 | 0 |
  | Trevo de Prata | +2 | −0,5 | +4,5 | +4,5 |
  | Botas do Vento | +0,5 | +7 | −0,5 | +2,5 |
  | Ampulheta, Olho da Coruja, Mapa do Arquiteto, Amuleto | −3 a +0,5 | 0 a +1,5 | −1,5 a +1,5 | 0 a +2 |

  - As Botas cortam de 24 a 29% do tempo de exploração do andar (87 → 64 s no 55, 155 → 112 s no 95), sem contar as lutas.
  - A Ampulheta dá 25% mais XP; a Chave Mestra, de 44 a 115% mais ouro, contando os andares completados a mais.
  - Moeda, Ímã, Pedra do Eco, Bússola e Âncora não entram: não mudam a chance de completar um andar. O jogador automático não
    usa a Pedra nem a Bússola.
- **Decidido — Sino e Cálice mais fracos** (31/12): o Sino valia mais que qualquer outra e tirava a escolha. O peso era da Agilidade, que
  fazia o grupo agir antes, e ela saiu; o Cálice disparava nos andares longos e caiu pela metade. Versões medidas, em pontos no 55/75/85/95:
  - Sino com 20% por 3 turnos (antes): +54/+38,5/+23,5/+20,5; 20% por 1 turno: +50,5/+26,5/+13,5/+16; 10% por 3 turnos:
    +38,5/+22/+11,5/+14; só contra emboscada, sem Agilidade (agora): +5/+5/+4/0.
  - Cálice com 10% da vida e 5% da mana (antes): 0/+11/+10,5/+39; com a metade (agora): −2/+6/+8,5/+18,5.
- **Calculado — achar relíquias** (31/12, `npm run simular -- --achados`): numa subida do 1 ao 100 sem repetir andar aparecem,
  em média, 2,0 sem Ladino, 2,6 com um Ladino e 3,6 com quatro; 10%, 5% e 1% das subidas não têm nenhuma. Juntar as 10 pede
  cerca de 505, 400 e 270 andares (com o Trevo, 430, 335 e 235). Conferir jogando se a espera desanima; os números
  estão em `CHANCE_DE_RELIQUIA`.
- Rostos: 3 por gênero. Dois do mesmo gênero e classe têm 1 chance em 3 de sair iguais. Mais rostos pedem arte
  nova em `scripts/montar-arte.py`.

## 15. Fases

| Fase | Conteúdo | Estado |
|---|---|---|
| 1 | Motor de combate | Feita |
| 2 | Nível, raridade, classes e habilidades | Feita |
| 3 | Mapa, eventos e incursão no 1º bioma | Feita |
| 3b | Elementos e os biomas 2 a 4 (andares 11 a 40) | No ar; falta o teste no celular |
| 3c | Biomas 5 a 10, em três partes: 41–60, 61–80, 81–100 com o fim da torre | No ar; falta o teste no celular |
| – | Classes avançadas, primeira leva (dez) | No ar; falta o teste no celular |
| – | Classes avançadas, segunda leva (cinco, com invocação) | No ar; falta o teste no celular |
| 4 | Tela (Vite, React, PWA) e gravação local | Feita; falta o teste no celular |
| 4b | Publicação com HTTPS, para instalar como aplicativo | No ar; falta o teste no celular |
| 5a | Cidade: taverna, casa e loja de itens | No ar; falta o teste no celular |
| 5b | Equipamento, Forja e venda de peças | No ar; falta o teste no celular |
| 6 | Supabase: nuvem, ranking e conquistas | – |
