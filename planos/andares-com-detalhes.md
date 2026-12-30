# andares-com-detalhes — Andares diferentes entre si, com o detalhe dos cenários de luta

**Estado:** as cinco etapas feitas; falta medir num celular · 30/12/2026

## Pedido

Refazer os andares dos 10 biomas para terem o detalhe dos cenários de luta e serem mais interessantes e diferentes
entre si.

## Por que os andares parecem iguais hoje

| O que se repete | De onde vem |
|---|---|
| A mesma planta nos 100 andares: 8 a 12 salas (12 a 17 do 91 em diante) soltas numa malha, ligadas por túneis | `gerarMapa` não recebe nada do bioma; só as armadilhas mudam com ele |
| Toda sala é um retângulo de 2 a 3 casas de lado, 6,5 casas em média | `ladoSalaMin` e `ladoSalaMax` |
| Dois terços do chão são corredor de 1 casa, todos iguais (medido em 200 andares: 66% a 73%) | `corredor.alargar` |
| Teto sempre à mesma altura, chão sempre plano: nada é alto, fundo ou aberto | `visao.ts`: parede de altura 1, teto e piso num plano só |
| Uma luz só, a da tocha. Fora dela, preto | `visao.ts`: a única luz do lugar é a da fogueira do acampamento |
| Objetos sorteados casa por casa: nenhuma sala é "alguma coisa" | `objetosDoAndar` |
| Os 10 andares de um bioma usam as mesmas 4 pedras e os mesmos pesos | `ENFEITES` é por bioma, não por andar |

O que faz os cenários de luta funcionarem é o contrário disso: um marco no centro, luz própria, altura e profundidade,
e objetos que contam o que o lugar é.

## Proposta

### 1. Salas com tema

Cada sala ganha um tema do bioma, que arruma os objetos em conjunto em vez de sortear casa por casa: um marco e o que
combina com ele em volta. Três temas por bioma, sem repetir no andar enquanto houver outro. A sala do guardião tem o seu, o do cenário de luta
dele.

| Bioma | Sala do guardião | Temas das outras salas |
|---|---|---|
| Goblins | Trono de tábuas e ossos | Salão do saque · cozinha com caldeirão · dormitório de palha |
| Catacumbas | Estátua com foice | Cripta de sarcófagos · ossuário · capela de velas |
| Gelo | Trono de cristal | Lago congelado · cristais gigantes · corpos no gelo |
| Ruínas | Cabeça de pedra | Pátio alagado · colunata caída · jardim tomado |
| Bosque | Árvore com rosto | Clareira de cogumelos · círculo de menires · nascente |
| Vulcão | Ossada do dragão | Lago de lava · forja velha · colunas de basalto |
| Cidadela | Núcleo de energia | Sala de máquinas · depósito · oficina de golens |
| Elfos | Altar da lua | Salão dos cristais · biblioteca · fonte |
| Abismo | Boca do demônio | Prisão de correntes · altar de sangue · fenda |
| Deuses | Trono do sol | Jardim suspenso · salão de estátuas · fonte dourada |

### 2. Luz própria

Lava, cristais, velas, cogumelos, lua e braseiros iluminam o que está em volta, cada um na sua cor, como a fogueira já faz.
Dá para ver de longe que há algo adiante, e cada sala fica com uma cor. É o que mais aproxima dos cenários de luta.

### 3. Altura

Salas com teto alto e corredores com teto baixo, e no teto alto cabem colunas inteiras, vitrais e cascatas. Bosque, Ruínas e Deuses
podem ter salas a céu aberto, com fundo de céu.

### 4. Planta de cada bioma

| Bioma | Planta |
|---|---|
| Goblins | Túneis tortos e salas irregulares, de cantos comidos |
| Catacumbas | Corredores retos com nichos, salas em fila, simétricas |
| Gelo | Poucas cavernas grandes e abertas |
| Ruínas | Salas com colunas no meio e paredes caídas que abrem passagem |
| Bosque | Clareiras redondas, trilhas de 2 casas |
| Vulcão | Pontes sobre a lava em volta de um lago central |
| Cidadela | Malha de corredores em ângulo reto, salas iguais em volta de um núcleo |
| Elfos | Galerias largas e simétricas, com salão no meio |
| Abismo | Ilhas ligadas por passagens estreitas, com vazio dos lados |
| Deuses | Avenida central até o trono, salões dos lados |

Lava, água e vazio são casas que se veem e não se pisam: hoje toda casa sem chão é uma parede que tapa a vista.

### 5. Cada andar com a sua marca

Além do bioma, cada andar sorteia uma característica, sem repetir a do andar anterior: "alagado", "desabado", "tomado por teias", "às escuras", "em festa".
Muda pesos de objetos, manchas de piso e parede e a cor da luz. Só visual. A cada 10 andares, o do fim do bioma sempre traz a versão mais
rica.

## O que não muda

Quantidade de lutas, baús e armadilhas, alcance da tocha, regras de encontro e fuga, porta da escada e acampamento.
Salas maiores e corredores largos mexem na fuga e em quantas casas se anda: a etapa 4 mede passos até a escada antes e
depois e mantém a média de hoje, com folga de 10%.

## Riscos

| Risco | Cuidado |
|---|---|
| Jogos salvos: o andar em que o grupo está fica gravado inteiro | As etapas 1 a 3 só mudam o desenho e valem para andar salvo. A 4 cria um tipo de casa novo: sobe `VERSAO_JOGO`, e o andar salvo segue com a planta antiga |
| Celular mais lento | Hoje cada quadro é desenhado ponto a ponto no processador. Luzes ficam calculadas uma vez por andar, por casa. Medir num aparelho real ao fim da etapa 1 |
| Sala grande parece vazia (motivo de elas terem encolhido em 26/12) | Só cresce sala que já tem tema, marco e luz |
| Peso do aplicativo | Objetos são feitos por código, sem imagem nova; só as pedras de parede e piso pesam |

## Etapas

Cada uma fecha sozinha e pode ser publicada.

1. **Amostra em 1 bioma, Vulcão:** temas, luz própria e marcos nas salas. Serve para aprovar o visual e medir a velocidade no celular.
   Feita em 30/12. No computador, o quadro mais pesado (ossada, girando) foi de 3,6 para 6 ms; falta medir num celular.
2. **Os outros 9 biomas**, só na primeira pessoa: a visão de cima foi desligada. Feita em 30/12. No computador, 6 a 7,5 ms
   por quadro em frente aos marcos, como no Vulcão; falta medir num celular.
3. **Altura e céu aberto.** Feita em 30/12.
4. **Planta de cada bioma**, com lava, água e vazio. Feita em 30/12. Média de passos até a escada: 37,6 a 39,4 (era 37,0 a
   39,8) e 54,4 nos Deuses (era 52,7). Gerar um andar leva 3 ms no Abismo e 13 ms nos Deuses, no computador.
5. **Marca de cada andar.** Feita em 30/12, com mais duas marcas: florido e ossário. No computador, 5 a 7 ms por quadro com
   as etapas 3 a 5, como antes delas.

**Recomendação:** começar pela etapa 1 no Vulcão, por ter a luz mais forte e o maior contraste com o que existe hoje.

## A decidir

1. ~~Bioma da amostra~~: Vulcão.
2. Lava, água e vazio só enfeitam (feito assim). No futuro também ferem?
