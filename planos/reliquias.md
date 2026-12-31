# reliquias — Relíquias: um item raro que vale para o grupo todo

**Estado:** etapas 1 a 5 implementadas; depois de medir, o Sino perdeu a Agilidade e o Cálice caiu pela metade (GDD §14) · 31/12/2026 · branch `reliquias` (push na `main` publica) ·
decisões confirmadas pelo usuário em 31/12

**Dependia de** (já na `main`, 5586026): a sessão das armadilhas, que subiu `VERSAO_JOGO` para 22 e mexeu em `src/engine`. Começar só depois que ela
entrar na `main`, e reler os pontos citados aqui: as linhas podem ter mudado. Se a 22 não sair, trocar 23 por 22 e 22 por
21 neste plano.

## Pedido

Um tipo novo de item, a relíquia. Cada bioma dá no máximo uma, então o jogador junta até 10. Só uma fica equipada por
vez, e o efeito vale para o grupo inteiro: bônus de atributo, de XP, de ouro ou uma habilidade única, como
teletransportar uma vez por andar. A chance de achar é bem baixa e cresce com a sorte **somada** do grupo. Relíquia de
bioma alto não é mais forte que a de bioma baixo: o jogador escolhe conforme o cenário. Há um espaço próprio na tela
que, vazio ou não, explica como funciona ao toque.

Pronto quando: as 20 funcionam, um salvo da versão 22 abre com o andar em curso, a tela foi conferida em 360 px e a
chance e o peso na dificuldade foram medidos.

## Classificação

Natureza: feature · Toca: regras da torre, combate, jogo salvo, cidade, tela da torre, mapa inteiro, arte, simulador,
GDD · Dado externo: nenhum · Nível: completo (muda o jogo salvo)

## Contexto lido

Commit `3823738`.

- `src/engine/incursao.ts`: `andarNovo` monta o andar; `fichaDoMembro` e `lutar` levam o grupo à luta;
  `cairNaArmadilha`, `usarPocao`, `perderEspolio` e `cairUmAndar` são os pontos de alguns efeitos
- `src/engine/eventos.ts`: `atributosNaTorre` aplica os elixires; `melhorDoGrupo` usa o **maior** atributo, não a soma
- `src/engine/invasores.ts`: `chamarInvasores` acrescenta um evento ao mapa pronto, com semente própria
- `src/engine/jogo.ts`: `agirNaTorre` copia `invasoes` e `recorde` da incursão para o jogo a cada ação
- `src/engine/eventos.ts`: `melhorDoGrupo` e `chanceDeDesarmar` leem `atributosFinais`, sem nenhum bônus da torre. Não
  aparecia porque nenhum elixir mexe em SOR, PER ou AGI; com o Trevo, aparece
- `src/engine/exploracao.ts`: `passoDoGrupo` é o único lugar do ritmo do grupo, no motor e na tela
- `src/engine/incursao.ts`: `mover` já aceita destino longe, desvia de perigo à vista e para quando algo aparece. Na
  primeira pessoa, a tela só pede uma casa por vez
- `src/engine/jogo.ts`: `separar` aplica `LIMITE_POR_INCURSAO` ao entrar na torre; `src/ui/Loja.tsx` mostra o limite
- `src/engine/combate.ts`: `criarCombatente` lê passivas por id; `bonusDe` soma `dano_na_fraqueza`
- `src/ui/Minimapa.tsx`: `MapaInteiro` só desenha, não recebe toque
- `src/engine/dados/equipamento.ts`: a chance de peça no baú não depende da Sorte, "para ela não virar obrigatória".
  A relíquia é uma exceção pedida pelo usuário: registrar no GDD
- **Referência:** `chamarInvasores` para pôr o baú no mapa; `invasoes` para o dado que passa da torre ao jogo; elixires
  (`ELIXIRES`, `usarElixir`) para o efeito que vale para o grupo todo

## Decisões

Vieram do pedido: Q1, Q2 e Q3. Q4 a Q12 foram propostas e o usuário confirmou.

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quantas? | Uma por bioma, no máximo 10. Achada a do bioma, ele não gera outra |
| Q2 | Equipar | Uma por vez, para o grupo todo |
| Q3 | Chance | Usa a soma da SOR de quem está de pé ao entrar no andar |
| Q4 | Qual relíquia sai? | Sorteada entre as 20 da lista, sem as que o jogador já tem. Nenhuma é presa a um bioma: cada jogo termina com 10 diferentes |
| Q5 | Onde aparece? | Baú próprio, com desenho próprio, além dos baús normais. O conteúdo dos outros não muda |
| Q6 | Avisar que o andar tem uma? | **Não.** Entrar e sair da torre é grátis: com aviso, bastaria repetir a entrada até ele aparecer. O baú só aparece quando a tocha o alcança |
| Q7 | Perde na derrota? | Não. Fica com o jogador assim que o baú abre |
| Q8 | Quando equipar? | Só na cidade. A achada na torre vale a partir da próxima incursão. A escolha precisa pesar |
| Q9 | Vender, melhorar ou descartar? | Não |
| Q10 | O Reflexo copia? | Copia o Trevo de Prata e a Presa do Caçador, como já copia os elixires. Não copia o Punhal do Regicida nem o Sino do Despertar |
| Q11 | Avisar que o bioma se esgotou? | Sim, na folha de quem acabou de achar: "Este bioma já entregou a sua relíquia." Sem isso, o jogador poderia repetir para sempre um bioma que não dá mais nada |
| Q12 | O foco da lista? | Menos combate, mais exploração e tempo. Coroa do Conquistador, Escudo dos Antigos e Coração de Titã saíram, por repetirem os elixires ou valerem sempre. Entraram Bússola do Viajante, Botas do Vento e Mochila Sem Fim |

**Premissas:**

- O limite de uma por bioma só aparece depois de achar: na folha do achado e na lista, que diz de que bioma veio cada
  uma. A explicação geral não o conta, e nenhum texto conta o total de 10.
- Nenhuma relíquia age na cidade (desconto na Forja, na taverna): a troca lá é livre, e bastaria equipar, comprar e
  trocar de volta. A Mochila Sem Fim conta ao entrar na torre.
- Sem garantia depois de muitas tentativas: é sorte mesmo.
- "Uma vez por andar" renova só em andar novo. Cair por um alçapão e voltar não renova.
- Andar já começado num jogo salvo não ganha baú de relíquia; vale do próximo em diante.
- O andar de baixo, depois de um alçapão, não tem relíquia.
- Relíquia somada a elixir, passiva ou utilitária: todas valem.
- O limite de XP por andar (`andar + 3`) continua valendo com a Ampulheta.

## Chance

`chance por andar = 0,5% + 0,02% × soma da SOR`, com máximo de 6%.

Calculado com o motor atual, personagens Comuns no nível do andar, sem peças:

| Andar | Sem Ladino: soma · chance | Guerreiro, Ladino, Mago e Clérigo | 4 Ladinos |
|---|---|---|---|
| 5 | 27 · 1,0% | 34 · 1,2% | 52 · 1,5% |
| 45 | 67 · 1,8% | 99 · 2,5% | 184 · 4,2% |
| 95 | 117 · 2,8% | 184 · 4,2% | 364 · 6,0% |
| **Relíquias em uma subida do 1 ao 100, sem repetir andar** | **1,8** | **2,3** | **3,5** |

A última linha supõe que o jogador acha todo baú de relíquia que existir. Juntar as 10 pede repetir andares. Os três
números ficam em dados, para ajustar depois de jogar.

## As 20 relíquias

Valores iniciais, para medir na etapa 5. "1/andar" gasta o uso único do andar; as marcadas com ▶ são acionadas pelo
jogador, e as demais agem sozinhas.

### Progresso

| Id | Nome | Efeito | Onde entra |
|---|---|---|---|
| `ampulheta` | Ampulheta do Aprendiz | +25% de XP nas lutas | `receberXp` |
| `moeda_dragao` | Moeda do Dragão | +50% de ouro nos baús, e cada luta vencida dá 5% do ouro de um andar | `conteudoDoBau`, `lutar`, `ouroDoAndar` |
| `trevo` | Trevo de Prata | +25% de Sorte para todos: crítico, ouro e itens dos baús, desarme e a chance de achar outras relíquias | `atributosNaTorre`, `melhorDoGrupo`, `chanceDeDesarmar`, soma da SOR |
| `chave_mestra` | Chave Mestra | Um baú comum a mais em cada andar | `andarNovo` |
| `ima` | Ímã do Ferreiro | Toda peça de baú vem no mínimo Rara | `pecaDoBau` (`sortearPeca` já aceita mínimo) |

### Exploração

| Id | Nome | Efeito | Onde entra |
|---|---|---|---|
| `pedra_eco` | Pedra do Eco | ▶ 1/andar: abre o mapa e teletransporta o grupo para uma casa já vista | ação nova |
| `bussola` | Bússola do Viajante | ▶ Sem limite: abre o mapa, o jogador toca numa casa já vista e o grupo anda até lá sozinho. Para se algo aparecer | tela, com a ação `mover` |
| `botas` | Botas do Vento | O grupo leva 30% menos tempo por passo (250 → 175 ms; na runa de gelo, 340 → 238) | `passoDoGrupo` |
| `olho_coruja` | Olho da Coruja | Tocha com 1 casa a mais, e toda porta secreta iluminada é notada | `raioDaTocha`, `chancePercepcao` |
| `mapa_arquiteto` | Mapa do Arquiteto | O andar começa com salas e corredores revelados, sem mostrar inimigos, baús, armadilhas nem a sala secreta | `andarNovo` |
| `amuleto` | Amuleto do Caminhante | 1/andar: a primeira armadilha em que o grupo cair não faz efeito. Não vale para o jato de fogo | `cairNaArmadilha` |

### Sobrevivência

| Id | Nome | Efeito | Onde entra |
|---|---|---|---|
| `calice` | Cálice da Vida | Após cada vitória, recupera mais 5% da vida e 2,5% da mana | `lutar` |
| `pena_fenix` | Pena da Fênix | 1/andar: depois de uma luta vencida, o primeiro caído da linha levanta com 30% da vida, e volta a poder perder XP se cair de novo | `lutar`, depois do XP; zera `perdaCobrada`, como `usarPocao` |
| `brasa` | Brasa Eterna | ▶ 1/andar: fora de luta, em qualquer lugar, quem está de pé recupera 40% da vida e da mana | ação nova |
| `frasco` | Frasco sem Fundo | 1/andar: a primeira poção usada não é gasta | `usarPocao` |
| `mochila` | Mochila Sem Fim | Leva mais poções da cidade: 8 de vida, 8 de mana, 3 de reviver e 5 mistas (hoje 5, 5, 2 e 3). Elixires seguem 1 de cada | `separar`, `Loja.tsx` |
| `ancora` | Âncora da Alma | Na derrota, o grupo não perde ouro, itens nem peças. A perda de XP continua | `encerrar` |

### Combate

| Id | Nome | Efeito | Onde entra |
|---|---|---|---|
| `presa` | Presa do Caçador | Golpe na fraqueza causa +75% em vez de +50% | `dano_na_fraqueza` +0,25 |
| `sino` | Sino do Despertar | Emboscada nunca age primeiro | `lutar` |
| `punhal` | Punhal do Regicida | +15% de Ataque e de Magia contra o guardião da escada, o grande chefe e os caçadores | `lutar` |

## Dados

- `EstadoJogo`: `reliquias: Partial<Record<BiomaId, ReliquiaId>>` (a chave por bioma já garante o limite) e
  `reliquia: ReliquiaId | null` (a equipada)
- `EstadoIncursao`: os mesmos dois, mais `reliquiaUsada: boolean`. `agirNaTorre` copia `reliquias` para o jogo a cada
  ação, como `invasoes`: por isso a derrota não a tira
- `TipoEventoMapa`: `'reliquia'`
- `AcaoIncursao`: `{ tipo: 'teletransportar'; destino: Ponto }` e `{ tipo: 'usar_reliquia' }` (Brasa Eterna)
- `Acontecimento`: `achou_reliquia`, `teletransportou` e `reliquia_agiu` (com o id, para a tela contar o que ela fez)
- Semente própria em cada sorteio: `derivarSemente(semente, andar, 'reliquia')` para existir e para a casa, e outra com o
  id do evento para qual sai. Salas, inimigos, armadilhas e baús de uma semente antiga não mudam

## Execução

Cada etapa termina com `npm run lint`, `npm run build` e `npm test` passando.

### Etapa 1 — achar, guardar e equipar

1. [x] `src/engine/salvos-teste/versao-22.json`: gerar com a versão publicada, com o grupo no meio de um andar,
   **antes** de mudar o formato
2. [x] `src/engine/types.ts`: `ReliquiaId` e os campos de "Dados"
3. [x] `src/engine/dados/reliquias.ts`: as 20, com nome, descrição e números; a regra da chance (base, por ponto e
   máximo)
4. [x] `src/engine/reliquias.ts`: soma da SOR, chance, pôr o baú no mapa e sortear qual sai. A casa é de sala, livre,
   fora da entrada, da sala do guardião e do acampamento
5. [x] `src/engine/incursao.ts`: `andarNovo` chama o sorteio quando o bioma ainda não deu a sua; `dispararEventos` abre
   o baú
6. [x] `src/engine/jogo.ts`: `VERSAO_JOGO` 23, campos no jogo novo, ida e volta com a torre
7. [x] `src/engine/cidade.ts`: `equiparReliquia(jogo, id | null)`, só na cidade e só com uma que o jogador tem
8. [x] `src/engine/conversao.ts`: da 22 para a 23, sem relíquias e com o andar em curso intacto

### Etapa 2 — efeitos

9. [x] `src/engine/eventos.ts`: o Trevo entra em `atributosNaTorre`, em `fichaDoMembro` (hoje cada um aplica os elixires
   por si) por uma função só, e em `melhorDoGrupo` e `chanceDeDesarmar`, que passam a ler `atributosNaTorre`. Listar
   antes quem chama as duas. Sem relíquia, nenhum resultado muda. Nenhuma relíquia mexe na vida máxima: se um dia
   mexer, `membroCheio` (entrada na torre e aventureiro recrutado) também precisa do bônus
10. [x] `src/engine/combate.ts`: a ficha aceita efeitos passivos além das habilidades equipadas (`dano_na_fraqueza`), sem
    ocupar espaço de passiva
11. [x] `src/engine/incursao.ts` e `eventos.ts`: os demais, nos pontos da tabela. Punhal e Sino entram depois da cópia
    do Reflexo, como `efeitosDeArmadilha`
12. [x] Mapa do Arquiteto: revelar só o que se alcança a partir da entrada sem passar por porta secreta, com as paredes
    em volta. O baú de relíquia também não aparece
13. [x] `src/engine/exploracao.ts`: `passoDoGrupo` com as Botas. `src/engine/jogo.ts`: `separar` recebe o limite, por uma
    função que a `Loja.tsx` também usa

### Etapa 3 — escolher no mapa: teletransporte e Bússola

14. [x] `src/engine/incursao.ts`: o destino precisa estar revelado, ser transitável e não ter inimigo nem armadilha à
    vista. Ilumina a chegada e dispara o que houver na casa, como um passo; não passa tempo. Vale durante a caçada
15. [x] `src/ui/Minimapa.tsx`: `MapaInteiro` ganha o modo de escolher destino. Num mapa de 32 casas em 360 px, cada
    casa tem cerca de 11 px, pequena demais para o dedo: o toque marca a casa válida **mais perto**, e só o botão
    "Teletransportar" ou "Ir até lá" confirma
16. [x] `src/ui/Torre.tsx`: o botão de teletransporte aparece no mapa aberto só com a Pedra do Eco, e apagado depois de usado. Os inimigos
    seguem andando com o mapa aberto: se um ocupar o destino marcado, a marca sai
17. [x] `src/ui/Torre.tsx`, Bússola: confirmar fecha o mapa e chama `mover` com o destino. Só vale casa a que se chega sem
    passar por perigo à vista, jato incluído. Na primeira pessoa, a câmera precisa virar em cada curva da rota: hoje o
    giro só vem das setas. Tocar numa seta não interrompe, porque a rota já foi resolvida pelo motor

### Etapa 4 — tela

18. [x] `src/ui/Reliquia.tsx`: o espaço e a folha. Vazio, é um contorno apagado com "Sem relíquia"; equipado, mostra
    ícone, nome e efeito. O toque abre a folha com a explicação e a lista das que o jogador tem, com o bioma de cada uma
19. [x] `src/ui/Grupo.tsx`: o espaço no alto da aba Grupo, antes da lista. É a tela em que a cidade abre e onde se
    prepara a incursão
20. [x] `src/ui/FolhasDaTorre.tsx`: na Mochila, a relíquia equipada, o efeito, se o uso do andar já foi gasto e o botão
    da Brasa Eterna. Não pôr ícone novo no cabeçalho da torre, que já está cheio em 360 px
21. [x] Achar uma: folha que trava a tela, com o relógio dos inimigos parado, como o aviso da caçada: desenho, nome,
    efeito, "Equipe na cidade" e "Este bioma já entregou a sua relíquia"
22. [x] `src/ui/mensagens.ts`, `sons.ts`, `descricoes.ts`: uma linha por acontecimento; som próprio só se nenhum dos
    atuais servir
23. [x] `src/ui/PrimeiraPessoa.tsx` e `Minimapa.tsx`: o baú, com altura e cor próprias. Conferir também a volta à
    cidade: se achou uma, citar na folha do fim
24. [x] `scripts/montar-arte.py`: 20 ícones de 32 × 32 e o baú, a partir dos tiles CC0 já usados

**Texto da folha:**

> Relíquias são raras e ficam em baús próprios, escondidos na torre. A sorte somada do grupo ajuda a encontrá-las.
> Só uma pode ficar equipada, e ela vale para o grupo todo. A troca é feita aqui na cidade.

### Etapa 5 — medir e fechar

25. [x] `scripts/jogador-automatico.ts`: pegar o baú de relíquia, e usar a Brasa quando faltar vida. Ele explora
    indo até a beira do que não foi revelado: com o Mapa do Arquiteto não sobra beira, e ele precisa de outro critério
26. [x] `scripts/simular.ts`: letra do evento no mapa e a opção `--reliquias`: andar completo com cada relíquia contra
    nenhuma, relíquias por subida e, para as Botas, o tempo de jogo por andar
27. [x] `docs/GDD.md`: §5 (achar e efeitos), §10 (equipar e limite de poções com a Mochila), §14 (medição) e a exceção da Sorte

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 200 --reliquias`
- Testes:
  - chance com soma 0, no meio e no máximo; caído não conta
  - bioma que já deu a sua não gera outra; a sorteada nunca se repete; com 10, nenhuma aparece
  - mapa de uma semente igual ao de antes, fora o baú novo
  - derrota mantém a relíquia; equipar falha na torre e com uma que o jogador não tem
  - um teste por efeito, com e sem a relíquia
  - Trevo muda o conteúdo do baú e a chance de desarme; sem ele, os dois ficam iguais aos de antes
  - quem a Pena da Fênix levantou perde XP se cair de novo
  - Mochila Sem Fim: leva até o novo limite, e sem ela o excesso fica na cidade
  - o uso do andar renova ao subir e não renova no alçapão
  - teletransporte recusa casa não vista, parede, lava, inimigo e armadilha à vista, e segundo uso
  - Mapa do Arquiteto não revela a sala secreta nem os eventos
  - salvo da versão 22 abre no mesmo ponto
- Medição: andares 5, 25, 45, 65, 85 e 95, mesmos grupos e sementes, com poções. Alvo: nenhuma relíquia de combate ou
  sobrevivência sobe o andar completo mais de 15 pontos em média. Se passar, trazer os números ao usuário antes de mudar
- Roteiro manual, celular (360 px): 1. espaço vazio e explicação; 2. achar uma e ver a folha; 3. equipar, trocar e
  tirar; 4. teletransportar com o dedo, também durante a caçada; 5. Bússola com o dedo, com curvas no
  caminho; Botas sem tranco no aparelho; Brasa pela Mochila; 6. perder de propósito e
  conferir que a relíquia ficou; 7. fechar e abrir o jogo com o uso do andar gasto

## Revisão

- Nada na tela, no log ou no som entrega que o andar tem relíquia antes de a tocha alcançar o baú.
- O limite de uma por bioma só aparece depois de achar; nenhum texto conta o total.
- `src/engine` segue sem React, DOM e `Date.now()`, todo sorteio novo tem semente e todo número fica em dados.
- Sem relíquia equipada, baús, percepção, desarme e luta dão o mesmo resultado de antes, na mesma semente.
