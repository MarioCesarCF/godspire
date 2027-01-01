# restricoes-por-bioma — Cada bioma cobra algo de quem anda nele

**Estado:** `em grill` · 01/01/2027

## Pedido

Calcular os impactos e como aplicar: Vulcão e Abismo tiram vida ao andar (mais no Abismo), os Elfos tiram um pouco de mana, os biomas
anteriores dão debuffs constantes em atributos e o Salão dos Deuses tira um pouco de tudo. Do 51 em diante, ou do 11 com pouco impacto no
começo e mais conforme sobe.

## Classificação

Natureza: feature (balanceamento) · Toca: `src/engine`, aviso na cidade e na torre · Dado externo: nenhum · Nível: leve

## Medido

Simulador das lutas do andar em sequência, 80 sementes, média de 4 grupos. Um andar tem uns 380 passos explorando tudo (680 no Salão).
Até o 70, quatro Épicos, 1 nível abaixo, peças Épicas +2, poucas poções e sem elixires. Do 71 em diante, 2 Lendários e 2 Épicos, 3 níveis
abaixo, peças Épicas +5, elixires e poções.

| Bioma | Proposta | Vitória sem → com | Poções a mais por andar |
|---|---|---|---|
| Catacumbas (11–20) | −5% de Defesa e Defesa Mágica | 70 → 69% | 0,1 de vida |
| Gelo (21–30) | −5% de Agilidade | 100 → 96% | 0,2 de vida |
| Ruínas (31–40) | −5% de Ataque e Magia | 98 → 95% | 0,1 |
| Bosque (41–50) | −10% de Defesa e Defesa Mágica | 100 → 100% | 0,1 de vida |
| Vulcão (51–60) | −0,15% da vida por passo | 98 → 96% | 0,4 de vida |
| Cidadela (61–70) | −5% de Ataque e Magia | 94 → 89% | 0,1 de mana |
| Elfos (71–80) | −0,05% da mana por passo | 100 → 100% | 0,5 de mana |
| Abismo (81–90) | −0,25% da vida por passo | 72 → 60% | 1,1 de vida |
| Salão (91–100) | −0,05% da vida e −0,02% da mana por passo, −3% em Ataque, Magia e Defesas | 66 → 54% | 0,4 de vida, 0,3 de mana |

- A vitória devolve 10% da vida e 5% da mana. Entre duas lutas são uns 55 passos: abaixo de 0,1% da vida por passo, quase nada se sente.
- Agilidade é a mais perigosa: −10% já tira 13 pontos na média do 15 ao 65, e −20% tira 42. Não passar de −5%.
- No 15, −5% de ataque tira 11 pontos: as Catacumbas já são o bioma mais difícil do começo.
- O simulador rápido é mais duro que o andar completo: valem as diferenças, não os valores.

## Como aplicar

- Números em `balanceamento.ts`, por bioma, e um aviso na cidade ao escolher o andar e outro ao entrar.
- Atributos: no mesmo lugar dos elixires (`comBonusDoGrupo`), que já vale para o mapa e para a luta.
- Vida e mana: em `percorrer`, como o veneno de armadilha. Não derruba ninguém: para em 1 de vida. Só andando, nunca parado, e nunca na
  sala de descanso.
- A perda por passo é menor que 1 ponto: cobrar 1% a cada tantos passos, contados pelo `relogio` do andar. Assim o jogo salvo não muda, e as Botas do
  Vento ajudam.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quando aplicar | Nada agora (01/01/2027): o usuário joga antes o Avatar e o 81 a 100 novos |
| Q2 | De que andar começa | aberta: 51 ao 80 (recomendado), 51 ao 100 ou 11 ao 100 |

**Pendências:** resultado do usuário no Avatar e no 81 a 100; com ele, fechar a Q2.
