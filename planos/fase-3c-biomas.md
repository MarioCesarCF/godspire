# fase-3c-biomas — Biomas 5 a 10, parte 1 (andares 41 a 60)

**Estado:** `verificado, publicado` · 2026-12-10

## Pedido

Dar conteúdo próprio aos andares 41 a 100, dois biomas por vez. Esta parte entrega o Bosque Sombrio
(41–50) e o Coração do Vulcão (51–60). Pronto quando dá para subir do 41 ao 60 com inimigos, chefes e
cenário próprios, dificuldade e ritmo dentro do alvo, e sem mudar nada do 1 ao 40.

**Fora do escopo:** biomas 7 a 10, classes avançadas, final da torre, música por bioma, novo formato de
mapa, elemento com efeito próprio (queimar, congelar).

## Classificação

Natureza: feature e conteúdo · Toca: dados de biomas, inimigos e encontros, desenhos, enfeites, cores ·
Dado externo: nenhum · Nível: completo (vai ao ar e há jogos salvos)

## Contexto lido

- `docs/GDD.md` §5, §7, §9, §13, §14 — alvo de dificuldade, ritmo, regra dos elementos e dos desenhos
- `src/engine/dados/biomas.ts` — a lista recomeça depois do último bioma pronto; o XP fica no do último
- `src/engine/dados/encontros.ts` — do andar 10 em diante o encontro é sempre para 5 membros
- `src/engine/dados/catalogo.test.ts` — cada inimigo num bioma só; a fraqueza anunciada é a da maioria
- `src/ui/arte.test.ts` — todo bioma tem cenário e enfeites; todo inimigo tem desenho
- `src/engine/incursao.ts` — vencer o andar 100 abre o 101: a torre não tem fim (parte 3)
- `src/engine/dados/balanceamento.ts` — um Comum aprende a última habilidade no nível 40 e um Épico no 24
- Pacote de desenhos — os monstros escolhidos existem e não estão na lista de licença desconhecida
- **Referência:** `planos/fase-3b-biomas.md` e as entradas do bioma `ruinas` em cada arquivo de dados

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Temas | A tabela abaixo |
| Q2 | Entrega | Três partes: 41–60, 61–80 e 81–100. Cada uma tem plano próprio e só vai ao ar com autorização |
| Q3 | Dificuldade | 60–70% até o andar 90; 50–60% do 91 ao 100. Nível = andar e peças Comuns do andar |
| Q4 | Ritmo | Cerca de 2 andares jogados por nível a partir do 41 (hoje, 3): não há habilidade nova a aprender |
| Q5 | Classes avançadas | Entre a parte 1 e a parte 2, com plano próprio. Do 61 em diante a calibragem já conta com elas |
| Q6 | Final da torre | Na parte 3: tela de vitória no andar 100 com a história e os números da jornada; depois o jogador segue livre para repetir andares, e o 101 deixa de existir |

| Andares | Bioma | Fraco a | Resiste a | Comuns | Guardião | Grande chefe |
|---|---|---|---|---|---|---|
| 41–50 | Bosque Sombrio | Fogo | Raio | Aranha, Vespa, Urso, Dríade (cura) | Espinheiro | Ent Ancião |
| 51–60 | Coração do Vulcão | Gelo | Fogo | Cão Infernal, Elemental de Fogo, Morcego de Fogo, Salamandra | Gigante de Fogo | Dragão |
| 61–70 | Cidadela de Ferro | Raio | Gelo | Golem de Ferro, Armadura Viva, Diabrete de Ferro, Guardião de Cristal | Golem Elétrico | Colosso |
| 71–80 | Corte dos Elfos Sombrios | Veneno | Raio | Guerreiro, Arqueiro, Maga, Sacerdotisa (cura) | Mestre das Lâminas | Alta Sacerdotisa |
| 81–90 | Abismo | Luz | Fogo | Diabrete, Diabo Vermelho, Carrasco, Cavaleiro Infernal | Balrug | Senhor do Abismo |
| 91–100 | Salão dos Deuses | Varia | Luz | Anjo, Querubim, Sentinela, Touro Sagrado | Serafim | Avatar dos Deuses |

**Premissas:**
- Fora da regra do bioma: a Vespa é fraca a gelo e o Morcego de Fogo a raio, ambos sem resistência.
- O papel de cada um: Aranha envenena; Vespa é rápida e frágil; Urso e Salamandra batem forte; Dríade cura;
  Elemental e Dragão atacam todos com magia; Cão Infernal vem em bando.
- Nenhum inimigo resiste a golpe físico, e nenhum tem defesa fora da curva que anule Guerreiro e Arqueiro.
- Habilidades de inimigo continuam sem elemento nos dados: o grupo não tem fraquezas.
- O jogo salvo não muda de formato. Quem está no meio de um andar do 41 ao 60 encontra o bioma novo na
  próxima luta.
- Acima do 60 a torre recomeça dos goblins, até a parte 2. Continua mais fácil que o andar 60.
- O mínimo de Rara do grande chefe vale também nos andares 50 e 60.
- A música da torre é a mesma em todos os biomas.
- O trabalho fica na branch `fase-3c-biomas` até a autorização de publicar.
- O GDD §8 troca a classe no nível 20. As avançadas vão mexer também na dificuldade dos andares 20 a 60: o
  plano delas terá de recalibrar esses andares, inclusive os desta parte.

**Pendências:** teste do Mario no celular (andar 5 com 3 personagens, preço do Raro, força do Clérigo,
peso da fraqueza) — não bloqueia; se mudar a régua, refazer a calibragem daqui

## Execução

### Dados
1. [x] `src/engine/types.ts` — os dois biomas novos em `BiomaId`
2. [x] `src/engine/dados/habilidades.ts` — habilidades próprias dos inimigos novos, na lista só de inimigos
3. [x] `src/engine/dados/inimigos.ts` — os 12 inimigos, com atributos de 1º andar no nível dos equivalentes
   das Ruínas (comum, guardião, grande chefe)
4. [x] `src/engine/dados/encontros.ts` — lutas, emboscadas e guardião dos dois biomas, para 5 membros
5. [x] `src/engine/dados/biomas.ts` — os dois biomas, com fraqueza, resistência, grande chefe e fatores

### Testes
6. [x] `src/engine/eventos.test.ts` — viradas 40/41, 50/51 e 60/61; grandes chefes dos andares 50 e 60
7. [x] `src/engine/conversao.test.ts` — salvo no meio de um andar acima do 40 abre e luta no bioma novo
8. [x] `src/engine/dados/catalogo.test.ts` — os fatores dos biomas 1 a 4 não mudaram

### Calibragem
9. [x] `scripts/simular.ts` — andares 41, 45, 50, 51, 55 e 60 na tabela dos andares altos
10. [x] `src/engine/dados/biomas.ts` — força e XP ajustados até os alvos de Q3 e Q4

### Desenhos
11. [x] `scripts/montar-arte.py` — os 12 inimigos, o chão e a parede dos dois biomas e os enfeites novos:
    no Bosque, raízes, cogumelos e troncos; no Vulcão, brasas, rachaduras acesas e pedras queimadas
12. [x] `src/ui/arte/` — arquivos gerados pelo script; os dos biomas 1 a 4 não podem mudar
13. [x] `src/ui/enfeites.ts` — enfeites de cada bioma, com os pesos do sorteio
14. [x] `src/ui/estilo.css` — tom da tocha de cada bioma

### Documentos
15. [x] `docs/GDD.md` — §5 (os 10 biomas), §8 (classes avançadas entre as partes), §9 (dificuldade do 91 ao
    100 e ritmo do 41 em diante), §14 (medições) e §15 (3c em três partes, e onde entra o final da torre)

## Divergências

- **Nada aceso no Vulcão:** o plano pedia brasas e rachaduras acesas. Ficaram basalto e cinzas, para nada no
  chão parecer armadilha ou fogueira.
- **Inimigos do Vulcão com mais defesa física** do que no primeiro desenho: sem isso, o grupo sem Mago
  ficava uns 20 pontos à frente, porque a Bola de Fogo do Mago é resistida.
- **Força menor que a das Ruínas** (1,125 e 0,99, contra 1,27): ver GDD §14.

## Resultado do simulador

100 andares por caso, em %, peças Comuns do andar, salvo a última linha:

| Andar | 41 | 45 | 50 | 51 | 55 | 60 |
|---|---|---|---|---|---|---|
| Grupo esperado | 63 | 71 | 67 | 72 | 61 | 63 |
| Preparado para o elemento | 92 | 94 | 96 | 98 | 100 | 100 |
| Sem Mago, 2 Ladinos | 50 | 62 | 57 | 68 | 67 | 58 |
| Sem Mago, 2 Arqueiros | 61 | 62 | 63 | 74 | 71 | 63 |
| Andares por nível | 2,2 | 2,2 | 2,0 | 2,1 | 2,2 | 1,9 |
| Grupo esperado sem peças | 44 | 39 | 39 | 33 | 32 | 24 |

Andares 1 a 40: resultado idêntico ao de antes. Andar nos dois biomas pesa o mesmo que nas Ruínas (2% de
tempo parado, com a CPU a um quarto).

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Simulador, com 100 andares por caso:
  - andares 1 a 40 idênticos aos de hoje
  - andares 41, 45, 50, 51, 55 e 60, com peças Comuns: 60–70%, com tolerância de 5 pontos para cada lado;
    sem queda brusca nas viradas 40/41 e 50/51
  - grupo sem Mago: no máximo 15 pontos abaixo do grupo esperado
  - andares por nível: entre 1,7 e 2,5
- Navegador, com a CPU reduzida a um quarto: andar nos dois biomas pesa o mesmo que nas Ruínas (2% a 3% de
  tempo parado)
- Roteiro manual, celular (375 px):
  1. Na cidade, escolher os andares 40, 41, 50, 51 e 60: bioma, fraqueza e resistência acompanham.
  2. Entrar em cada bioma: caminho, inimigos e herói visíveis no chão novo; enfeites não confundem o caminho.
  3. Lutar com Bola de Fogo no Bosque e no Vulcão: "fraco" e "resistiu" aparecem.
  4. Vencer o Ent Ancião e passar ao Vulcão.
- Roteiro manual, desktop: mapa e luta dentro da coluna, console sem erros

## Revisão

- Chão e enfeites do Vulcão contra o alerta de perigo e as armadilhas: brasa e rachadura acesa não podem
  parecer evento.
- Morcego de Fogo e Elemental de Fogo distinguíveis do Morcego e do Elemental de Gelo.
- Com a mesma semente, as lutas dos andares 1 a 40 dão o mesmo resultado de antes.
- Só o Mago tem habilidade de gelo (Nevasca): no Vulcão, o grupo sem Mago não pode depender dela.
