# fase-5b-equipamento — Equipamento, Forja e venda

**Estado:** `verificado, publicado` · 2026-12-09

## Pedido

Dar arma e armadura aos personagens: achar peças na torre, equipar na cidade, melhorar e vender na
Forja. Pronto quando dá para achar uma peça num baú, equipá-la, sentir a diferença na luta, melhorá-la
com ouro e vender a que sobrou, e quando os jogos salvos das versões 1 e 2 continuam de onde pararam.

**Fora do escopo:** acessórios, peças com habilidade ou efeito, desgaste e conserto, equipamento à
venda, venda de poções e pergaminhos, troca de peças dentro da torre, novo balanceamento dos inimigos.

## Classificação

Natureza: feature · Toca: motor, dados de balanceamento, telas, formato do jogo salvo ·
Dado externo: nenhum · Nível: completo

## Contexto lido

- `docs/GDD.md` §5, §6, §7, §10 — baús dariam equipamento "na fase da cidade"; nada define espaços,
  tipos ou força
- `src/engine/personagem.ts` — `atributosFinais` (mapa e tela) e `fichaDeCombate` (luta) calculam os
  atributos por caminhos separados; a peça tem de entrar nos dois
- `src/engine/jogo.ts` — `separar` e `somar` tratam o inventário como números; peça é objeto e não cabe ali
- `src/engine/conversao.ts` — converte 1 → 2; a versão 1 é a publicada
- Simulador, 100 andares, grupo esperado, andares 3/5/7/10: sem bônus 73/69/66/62; vida, ataques e
  defesas +5% 90/79/82/87; +10% 93/92/92/94; 1 nível a mais 93/94/95/90; só defesas +20% 83/70/76/68.
  Com 3 membros e +10%, o andar 5 fica em 13
- **Referência:** `src/engine/cidade.ts` (regra e erro de cada ação) e `src/ui/Loja.tsx`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Espaços | 2 por personagem: arma e armadura |
| Q2 | Quem usa | Arma física: Guerreiro, Ladino e Arqueiro. Arma mágica: Mago e Clérigo. Armadura serve em todos e dá vida e as duas defesas |
| Q3 | Força | Valor fixo pelo nível da peça (andar onde foi achada) e pela raridade. No próprio andar, arma e armadura Comuns somam cerca de +4% e Lendárias +12%. Raridades 60/28/10/2. Só atributos |
| Q4 | Origem | Baús, 30% cada. O grande chefe do andar 10 sempre dá uma Rara ou melhor. Nada à venda |
| Q5 | Melhoria | Forja: de +1 a +5, sempre dá certo, cada vez mais cara. Uma +5 rende como a raridade seguinte. Preços saem do simulador |
| Q6 | Ferreiro e desgaste | Sem desgaste. A habilidade Ferreiro continua com +10% de DEF na luta após o descanso |
| Q7 | Venda | Só equipamento, com preço pelo nível e raridade da peça. Poções não: o preço da loja sobe com o recorde e guardar para vender depois daria lucro |
| Q8 | Baú e troca | Baú na cidade, sem limite e sem exigir a casa. Troca só na cidade; o achado chega na volta, mesmo após derrota |
| Q9 | Dificuldade | Inimigos não mudam. Sem equipamento continua em 60–70%; com ele fica mais fácil |

**Premissas:**
- A Forja é a 5ª aba: melhorar e vender. Equipar fica na preparação do personagem, mostrando o que muda
  em cada atributo.
- Quem vai para a casa leva as suas peças. Quem fica esperando na taverna as deixa no baú. O trocado ou
  caído na torre segue com elas até a volta.
- Contratados e aventureiros achados chegam sem equipamento.
- Os 30% não dependem da Sorte, para ela não virar atributo obrigatório (risco do GDD §6). O baú da sala
  secreta dobra a chance, como já faz com os outros itens.
- O sorteio da peça tem semente própria: o resto do baú de um andar em curso não muda com a atualização.
- Uma Lendária melhora pelo mesmo passo de uma Épica; não há raridade seguinte.
- As passivas de atributo (porcentagem) contam também sobre o que a peça dá.
- Preço de melhoria e de venda usa o ouro do andar da peça, não o recorde. Vender não devolve o que se
  gastou em melhorias. Peça equipada não se vende; melhorada, Épica ou Lendária pede confirmação.
- Jogo salvo na versão 3. A conversão passa por todas as versões, 1 → 2 → 3, e vale no meio de um andar.
- Só vai para a `main`, e ao ar, com autorização.

**Pendências:** retorno do Mario sobre o teste no celular (Fase 4b) — não bloqueia

## Execução

### Antes de mudar o motor
1. [x] `src/engine/salvos-teste/versao-2.json` — gerar com o motor de `8882ad9`: na cidade com casa e
   reservado, com gente esperando, e no meio de um andar com itens que ficaram na cidade

### Dados
2. [x] `src/engine/dados/equipamento.ts` — nomes das peças por tipo, atributos por nível e raridade, passo
   da melhoria, preços de melhoria e venda, chances (Q3, Q4, Q5, Q7)
3. [x] `src/engine/dados/classes.ts` — tipo de arma de cada classe
4. [x] `src/engine/dados/aventureiros.ts` — os pesos de raridade passam a valer também para peças

### Motor
5. [x] `src/engine/types.ts` — peça; arma e armadura no `Personagem`; baú de peças no `EstadoJogo`; peças
   achadas no `EstadoIncursao`; peça no acontecimento do baú e no do grande chefe
6. [x] `src/engine/aventureiros.ts` — separar o sorteio de raridade, agora com mínimo, para os dois usos
7. [x] `src/engine/equipamento.ts` — sortear a peça e calcular o que ela dá com nível, raridade e melhoria
8. [x] `src/engine/personagem.ts` — somar as peças num ponto só, usado por `atributosFinais` e
   `fichaDeCombate`; recusar arma do tipo errado
9. [x] `src/engine/eventos.ts` — peça do baú, com semente própria
10. [x] `src/engine/incursao.ts` — guardar a peça achada e dar a do grande chefe na vitória
11. [x] `src/engine/cidade.ts` — equipar e tirar peça, melhorar, vender; devolver ao baú as peças de quem
    vai esperar na taverna
12. [x] `src/engine/jogo.ts` — baú vazio no jogo novo; na volta, levar ao baú o que foi achado
13. [x] `src/engine/conversao.ts` — 2 → 3, encadeada depois de 1 → 2
14. [x] `scripts/simular.ts` — andares completos com peças Comuns e com Lendárias, peças por andar e
    quando cada melhoria cabe no bolso junto com a taverna

### Testes
15. [x] `src/engine/equipamento.test.ts` — +5 igual à raridade seguinte, peça do nível maior é melhor,
    chances do sorteio
16. [x] `src/engine/personagem.test.ts` — luta e mapa enxergam os mesmos atributos; arma do tipo errado
17. [x] `src/engine/cidade.test.ts` — equipar troca com o baú sem sumir nem duplicar; melhorar até o
    limite e sem ouro; vender equipada; quem vai esperar deixa as peças
18. [x] `src/engine/incursao.test.ts` — grande chefe sempre dá Rara ou melhor; derrota mantém o achado
19. [x] `src/engine/conversao.test.ts` — salvos das versões 1 e 2, inclusive no meio de um andar

### Telas
20. [x] `src/ui/descricoes.ts` — nome da peça com melhoria e texto do que ela dá
21. [x] `src/ui/Preparacao.tsx` — arma e armadura, com a escolha do baú e a diferença em cada atributo
22. [x] `src/ui/Forja.tsx` — melhorar e vender, com as peças equipadas e as do baú separadas
23. [x] `src/ui/Cidade.tsx` — 5ª aba, cabendo em 375 px
24. [x] `src/ui/mensagens.ts` — peça achada no baú e a do grande chefe
25. [x] `src/ui/FolhasDaTorre.tsx` — peças achadas na incursão, na mochila
26. [x] `src/ui/estilo.css` — peças e a 5ª aba

### Documentos
27. [x] `docs/GDD.md` — §5 (baús), §7 (Ferreiro, sem "até existir equipamento"), §10 (Forja, baú, venda),
    seção nova de equipamento, §14 e §15

## Divergências

- **Armadura dá mais defesa do que o combinado (Q3):** +8% nas defesas para uma Comum, e não cerca de
  +4%. Com menos, o arredondamento apagava melhorias: o jogador pagaria sem ganhar nada. A vida segue em
  +3%.
- **Preços da melhoria pela metade do primeiro palpite:** um grupo de 4 todo em +5 sairia por 18 andares
  de ouro para ganhar uns 8 pontos. Agora são 9.
- **`src/engine/raridade.ts` e `src/engine/rng.ts`:** o sorteio por peso e o de raridade saíram de
  `aventureiros.ts` para lá, para peças e pessoas usarem sem importação em círculo.
- **`src/ui/Pecas.tsx`, fora da lista:** a ficha da peça serve à Forja, à mochila e à preparação.
- **Aba Grupo avisa "Há peça para usar"** quando há espaço vazio: sem isso, nada levava até a escolha.

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Simulador: sem peças, os mesmos números de antes; com arma e armadura Comuns do andar, abaixo de 95%
  nos andares 5, 7 e 10; uma melhoria não pode ser sempre melhor compra que o 4º membro
- Roteiro manual, celular (375 px):
  1. Abrir salvos das versões 1 e 2, na cidade e no meio de um andar: nada se perde.
  2. Achar uma peça, ver na mochila, voltar e encontrá-la no baú. Repetir saindo por derrota.
  3. Equipar, conferir a diferença mostrada com o atributo depois, trocar e tirar.
  4. Tentar arma mágica num Guerreiro: não aparece como opção.
  5. Melhorar até +5; sem ouro, o botão fica desligado.
  6. Vender uma comum; vender uma Épica pede confirmação; a equipada não se vende.
  7. Mandar alguém equipado para a casa e outro para a espera: só o segundo devolve as peças.
- Roteiro manual, desktop: as 5 abas ficam dentro da coluna

## Revisão

- Nenhuma peça some nem duplica: contar equipadas + baú + achadas antes e depois de cada caminho.
- O PV mostrado na torre é o mesmo com que a luta começa.
- Quem está sem peças luta exatamente como antes.
- Números só nos dados; a tela lê, não repete.
