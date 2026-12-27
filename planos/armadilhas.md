# armadilhas — Cinco armadilhas e o botão no chão

**Estado:** implementado · 27/12/2026 · branch `armadilhas`

## Pedido

Hoje há uma armadilha só, igual do andar 1 ao 100: tira 15% da vida de todos e some. Passam a ser cinco
(espinhos, veneno, gelo, pedra e alarme), cada uma com efeito e aparência próprios. Um botão no chão mostra onde o
grupo vai pisar ou pisou, e continua lá, usado ou quebrado, até o grupo subir. Nada em baús. Pronto quando as cinco
funcionam nas duas visões, um jogo salvo da versão 16 abre com o andar em curso e a dificuldade foi medida.

## Classificação

Natureza: feature · Toca: regras da torre, combate, jogo salvo, as duas visões, arte, simulador · Dado externo:
nenhum · Nível: completo (muda o jogo salvo)

## Contexto lido

- `docs/GDD.md` §5 (exploração, segredos, perseguição) — um teste de PER por segredo; armadilha nunca derruba
- `src/engine/incursao.ts` — `iluminar` percebe e desarma; `cairNaArmadilha` fere; `mover` anda casa a casa
- `src/engine/mapa.ts` — 2 armadilhas por andar, sempre em corredor, a mais de 6 casas da entrada
- `src/engine/inimigos.ts` — ronda, perseguição do 51 em diante, volta à origem
- `src/engine/combate.ts` — `Veneno` tira vida no início do turno da vítima; `Modificador` conta turnos do dono
- `src/engine/conversao.ts` — uma função por versão, testada com os salvos de `src/engine/salvos-teste`
- **Referência:** porta da escada (`escadaDe` em `mapa.ts` e `naParede` em `PrimeiraPessoa.tsx`) para o que fica na
  parede; `ossos` em `src/ui/modelos.ts` para o que fica baixo no piso

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Espinhos ferem quem? | Um só, sorteado entre os de pé: 30% da vida máxima. Nunca derruba |
| Q2 | Veneno | Todos os de pé: 1% da vida máxima por passo ou por turno do personagem, 25 vezes ao todo. Andando para em 1 de vida; na luta pode derrubar |
| Q3 | Cura do veneno antes da hora | Descansar na fogueira cura todos; a poção de vida cura quem a bebe |
| Q4 | Andar da pedra | 51 em diante |
| Q5 | Alvo da pedra | Qualquer um de pé, inclusive o principal: cai na hora. Com um só de pé, tira 30% e não derruba. Quem cai segue a regra atual de XP (só perde se continuar caído ao subir ou sair) |
| Q6 | Mistura | Acumulam: espinhos no 1, veneno no 11, gelo no 21, pedra no 51, alarme no 61. Seguem 2 por andar, no máximo uma pedra |
| Q7 | Runa de gelo | −25% de AGI para todos nos 3 primeiros turnos da próxima luta. Descansar tira |
| Q8 | Alarme | Lutas comuns a até 10 casas correm até o ponto do alarme, não atrás do grupo. O guardião não sai do lugar |

**Premissas:**

- O tipo sai da semente do andar, sem mudar a ordem dos sorteios que já existem: salas, inimigos e baús não mudam.
- O botão percebido está inteiro e na cor do tipo; acionado fica afundado e apagado; desarmado fica quebrado.
  Não percebido, só aparece depois da pisada.
- Marcas usadas não são perigo: não param o grupo, não pedem confirmação e não entram no desvio de caminho.
- "Ficar | Passar" continua, com o efeito do tipo no texto. Desarmar Armadilhas vale para os cinco tipos.
- Poção de vida pode ser bebida com a vida cheia por quem está envenenado. Poção mista também cura, porque é
  poção de vida e de mana. Quem cai perde o veneno.
- Veneno novo sobre veneno em curso renova as 25 vezes, sem somar. Parado, o veneno não conta.
- Quem já corre para o alarme e vê o grupo no caminho se comporta como hoje (contato é luta). Chegando ao ponto sem
  achar ninguém, volta para a origem. Invasores e emboscada ainda escondida não atendem ao alarme.
- Pedra não percebida: poeira cai do teto na casa quando o grupo está a um passo. Depois do golpe, ela volta para o
  teto e fica à vista.
- Andar já começado num jogo salvo: as armadilhas dele viram espinhos; as já resolvidas aparecem como acionadas.

**Pendências:** nenhuma

## Execução

### Etapa 1 — regras

1. [x] `src/engine/dados/balanceamento.ts` — números das cinco num bloco só (andar inicial, dano, passos do veneno,
   corte e turnos do gelo, alcance do alarme); sai `danoArmadilha`
2. [x] `src/engine/types.ts` — tipo da armadilha no evento; no `EstadoIncursao`, veneno por membro, gelo pendente,
   ponto do alarme por inimigo e ids desarmados (separados dos acionados); acontecimentos novos por tipo
3. [x] `src/engine/mapa.ts` — sorteia o tipo por andar com no máximo uma pedra, e diz de que parede saem os espinhos.
   `[~] divergiu`: os espinhos só caem em casa com parede ao lado, então a posição de algumas armadilhas também muda
4. [x] `src/engine/incursao.ts` — efeito de cada tipo, veneno por passo, cura por descanso e por poção, gelo e veneno
   entrando e saindo da luta
5. [x] `src/engine/combate.ts` — a ficha pode entrar com veneno e modificador já ativos, com o evento no log para a
   tela mostrar o ícone desde o começo
6. [x] `src/engine/inimigos.ts` — inimigo chamado corre até o ponto do alarme e depois volta à origem
7. [x] `src/engine/exploracao.ts` — lista das armadilhas usadas, separada de `eventosVisiveis`, para elas não virarem perigo
8. [x] `src/engine/salvos-teste/versao-16.json` — salvo gerado pela versão publicada, com armadilha resolvida e por
   resolver, **antes** de mudar o formato
9. [x] `src/engine/jogo.ts` — `VERSAO_JOGO` 17
10. [x] `src/engine/conversao.ts` — da 16 para a 17, conforme a premissa do andar já começado
11. [x] `scripts/jogador-automatico.ts` — bebe poção ou descansa quando o veneno vai derrubar; revive após a pedra
12. [x] `scripts/simular.ts` — conta armadilhas acionadas por tipo e quedas por pedra

### Etapa 2 — tela

13. [x] `scripts/montar-arte.py` — botão nos três estados e nas cinco cores, espinhos na parede, ícone de gelo
14. [x] `src/ui/modelos.ts` — botão baixo no piso e pedra pendurada no teto, com volume
15. [x] `src/ui/PrimeiraPessoa.tsx` — botão, espinhos saindo da parede (o grupo se vira para ela), pedra descendo e
   voltando, poeira
   Armadilha de jogo salvo antigo pode não ter parede ao lado (`paredeDosEspinhos` devolve nada): os espinhos saem do chão, em volta do botão
16. [x] `src/ui/Mapa.tsx` — as mesmas marcas e golpes na visão de cima
17. [x] `src/ui/Minimapa.tsx` — só a armadilha ainda ativa tem cor
18. [x] `src/ui/Torre.tsx` — texto do "Passar" por tipo, fumaça verde que cobre a vista e some, piscar vermelho,
   ícones de veneno e gelo nas cartas fora da luta. O texto do "Passar" já saiu na etapa 1, conferido em 360 px
19. [x] `src/ui/reproducao.ts` — veneno e lentidão trazidos de fora aparecem desde o primeiro momento da luta
20. [x] `src/ui/mensagens.ts` — uma mensagem curta por tipo, que caiba na faixa em 360 px. Os textos saíram na etapa 1 e cabem
21. [x] `src/ui/sons.ts` — som por tipo entre os que já existem; som novo só se nenhum servir
22. [x] `src/ui/estilo.css` — as animações respeitam o movimento reduzido, como as atuais
23. [x] `src/ui/FolhasDaTorre.tsx` — deixar beber a poção de vida e a mista com a vida cheia quem está envenenado

### Etapa 3 — fechar

24. [x] `docs/GDD.md` — §5 com as regras novas e a medição; corrigir "nunca derruba" e o efeito único

## Medição da etapa 1

Andar completo, peças Comuns do andar, 400 sementes por casa, antes → depois (`npm run simular -- 400 --armadilhas`).
A margem é de até ±5 pontos. "Sem percepção": Guerreiro, Mago, Clérigo e Guerreiro.

| Andar | Grupo esperado | Com poções no limite | Sem percepção | Sem percepção, com poções | Pedra derruba (esperado · sem percepção) |
|---|---|---|---|---|---|
| 5 | 50,7 → 50,7% | 99,8 → 99,3% | – | – | – |
| 15 | 35,0 → 33,5% | 93,3 → 91,8% | – | – | – |
| 25 | 65,5 → 64,0% | 98,3 → 97,5% | 2,3 → 2,8% | 33,8 → 32,0% | – |
| 55 | 39,8 → 37,3% | 82,5 → 80,8% | 0,5 → 0,0% | 10,3 → 8,8% | 3% · 9 a 10% dos andares |
| 65 | 53,0 → 52,0% | 95,3 → 94,8% | 2,0 → 2,0% | 27,0 → 23,0% | 3% · 5 a 6% |
| 85 | 0,0 → 0,0% | 14,5 → 14,0% | 0,3 → 0,0% | 0,3 → 0,3% | 1 a 2% · 3 a 4% |

O jogador automático desvia do que percebe. Com Ladino no grupo, cada tipo é acionado em 2 a 5% dos andares do 55 em
diante: as armadilhas novas quase não aparecem para ele.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular`
- Testes: em `mapa.test.ts`, tipos por andar, no máximo uma pedra e resto do mapa igual ao de antes; em
  `incursao.test.ts`, cada efeito, as curas, o último de pé e a soma de 25 entre passos e turnos; em
  `combate.test.ts`, entrada com veneno e lentidão; em `inimigos.test.ts`, ida ao alarme e volta; em
  `conversao.test.ts`, o salvo da versão 16
- Medição: simulador antes e depois, com os mesmos grupos e sementes, nos andares 5, 15, 25, 55, 65 e 85. Lembrar que
  o jogo real está mais fácil que o simulador. Se a pedra ou o alarme derrubarem demais, trazer os números ao usuário
  antes de mudar as decisões
- Roteiro manual, celular (375 px): 1. cada tipo percebido, com "Ficar" e "Passar"; 2. cada tipo sem perceber;
  3. entrar envenenado numa luta e ver o ícone; 4. beber poção de vida envenenado e com a vida cheia; 5. desarmar com
  o Ladino e ver o botão quebrado; 6. fechar e abrir o jogo envenenado
- Roteiro manual, desktop: os mesmos cinco tipos na visão de cima

## Revisão

- A soma de passos e turnos do veneno nunca passa de 25, inclusive ao salvar no meio.
- O mapa de uma semente antiga só difere no tipo e, às vezes, na casa das armadilhas.
- Com um só de pé, nenhuma armadilha derruba fora da luta.
- `src/engine` segue sem React, DOM e `Date.now()`, e todo sorteio novo tem semente.
