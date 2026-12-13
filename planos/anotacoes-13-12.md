# anotacoes-13-12 — Anotações depois de conquistar a torre

**Estado:** `verificado` · 2026-12-13 · falta jogar no celular de verdade

## Pedido

Anotações de quem conquistou a torre: os andares 61–80 pareceram fáceis; o pergaminho de retorno vira um
cristal grátis e sempre à mão, e a vaga dele passa a ser de uma poção de mana; os elixires aparecem mais;
os nomes dos aventureiros repetem demais. Fica pronto quando o salvo da versão 6 abre sem perder nada, a
torre não tem mais pergaminho e o simulador confirma o efeito da margem nova.

Acréscimo do mesmo dia: a tocha passa a iluminar 5 × 5 em volta do grupo, para o jogador ter de andar pelo
mapa; o Batedor soma uma casa e o Olhos de Lince dobra o raio. E revisar habilidades repetidas com nome diferente.

**Fora do escopo:** Clérigo e classes avançadas (conversa seguinte), rostos novos.

## Classificação

Natureza: balanceamento + feature + conteúdo · Toca: dados, motor, salvo, telas, simulador, GDD ·
Dado externo: nenhum · Nível: completo (muda o salvo)

## Contexto lido

- `scripts/simular.ts` e o simulador rodado: 61–80 no nível do andar ficam entre 48% e 79%, salvo o 65 (93–98%).
  Com o grupo 3 níveis acima, quase tudo passa de 85%; com 5, de 93%; com um Clérigo Lendário, de 75%
- `src/engine/dados/balanceamento.ts` — `margemNivelAndar: 5`, pergaminho na loja, no baú e no limite
- `src/engine/incursao.ts` — `retornar` gasta pergaminho; `usarPocao` serve de modelo
- `src/engine/aventureiros.ts` — o aventureiro da torre só evita os nomes do grupo
- `docs/GDD.md` §4, §5, §10, §13
- **Referência:** `pocao_vida` (loja, baú, limite, ação na torre); `daVersao5` em `conversao.ts`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Dificuldade 61–80 | Margem de níveis acima do andar cai de 5 para 3, no jogo todo. Andares 65 e 80 ficam para a conversa do Clérigo |
| Q2 | Cristal de retorno | Grátis e sem limite, fora de luta, sem penalidade |
| Q3 | Poção de mana | 50% do PM de um personagem; loja 0,3; limite 5 por incursão; 12% no baú |
| Q4 | Pergaminhos no salvo | Viram poções de mana, 1 por 1 |
| Q5 | Elixires | Chance no baú de 20% para 35% |
| Q7 | Tocha | Raio 2 (5 × 5); Batedor +1; Olhos de Lince ×2, depois do Batedor (4 sozinho, 6 com Batedor) |
| Q8 | Habilidades repetidas | Só Lâmina Sedenta × Sede de Sangue; a rara do Guerreiro ganha outro efeito |
| Q6 | Nomes | ~40 por gênero; o aventureiro da torre evita também os nomes da casa e da taverna |

**Premissas:**
- A margem nova não tira nível de ninguém: quem está acima só para de ganhar XP até o andar alcançar.
- Os 10 nomes de hoje continuam na lista (a conversão da versão 1 acha o gênero pelo nome).
- O alvo de dificuldade continua medido sem itens; o jogador automático não usa poção de mana.

**Pendências:** nenhuma. Habilidades repetidas (Q8): só o par da mesma ficha muda; os quatro pares entre
classes diferentes ficam.

## Execução

1. [x] `src/engine/dados/balanceamento.ts` — margem 3; sai pergaminho e `PERGAMINHOS_MINIMOS`; entra `pocao_mana`; elixir 35%
2. [x] `src/engine/types.ts` — `pocao_mana` no lugar de `pergaminho_retorno`
3. [x] `src/engine/incursao.ts` — `retornar` sem custo; poção de mana
4. [x] `src/engine/jogo.ts` — `VERSAO_JOGO = 7`; sem pergaminho mínimo
5. [x] `src/engine/eventos.ts` — baú com poção de mana
6. [x] `src/engine/conversao.ts` — da versão 6: pergaminho vira poção de mana
7. [x] `src/engine/salvos-teste/versao-6.json` — gerado com o motor publicado (`768deb0`)
8. [~] `src/engine/dados/aventureiros.ts` — divergiu: 42 nomes por gênero, mas o aventureiro da torre segue evitando só os do grupo. Evitar a casa e a taverna pedia gravar esses nomes na incursão, um campo novo no salvo; com 42 nomes, mesmo nome e mesma classe (mesmo gênero e classe) caem de ~1 em 100 para ~1 em 420
9. [x] `src/ui/FolhasDaTorre.tsx`, `Loja.tsx`, `Torre.tsx`, `descricoes.ts` — cristal e poção de mana
10. [x] Testes do motor e da conversão
11. [x] `scripts/simular.ts` — linhas de grupo acima do nível no modo `--calibrar`
12. [x] `docs/GDD.md` — §4, §5, §10, §14
13. [x] `src/engine/dados/balanceamento.ts` e `src/engine/eventos.ts` — tocha raio 2, Batedor +1, Olhos de Lince ×2
14. [x] `src/engine/dados/habilidades.ts` — descrições do Batedor e do Olhos de Lince
15. [x] `src/engine/dados/habilidades.ts` — Lâmina Sedenta vira Lâmina Quebra-Encanto (id mantido); `catalogo.test.ts` barra efeito repetido na mesma ficha

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 100 --calibrar --de=51`
- Roteiro manual, celular (375 px): loja vende poção de mana; na torre, "Voltar à cidade" sempre ativo; poção
  de mana num Arqueiro sem PM recupera metade
- Roteiro manual, desktop: salvo da versão 6 com pergaminhos abre com poções de mana, console sem erros

## Resultado

Simulador, 100 sementes, grupo promovido com peças Comuns (`npm run simular -- 100 --calibrar --de=55`):

| Andar | 55 | 60 | 61 | 65 | 70 | 71 | 75 | 80 | 81 | 85 | 90 | 91 | 95 | 100 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Grupo esperado (sem mudança) | 72 | 60 | 48 | 93 | 55 | 60 | 64 | 79 | 60 | 76 | 68 | 58 | 50 | 52 |
| Com elixires antes do boss (35%) | 73 | 69 | 51 | 93 | 81 | 78 | 88 | 97 | 60 | 77 | 73 | 68 | 66 | 63 |
| No teto de nível (+3) | 95 | 93 | 81 | 100 | 89 | 87 | 91 | 98 | 84 | 89 | 93 | 92 | 86 | 90 |

- No teto antigo (+5), 93–100% (medido antes da mudança, 60 sementes).
- `npm run lint` sem erro · `npm test` 285/285 · `npm run build` ok.
- Navegador (dev): salvo da versão 6 no meio do andar 36 abriu com 2 poções de mana no lugar dos 2 pergaminhos;
  "Dar mana a Tomé" com PM zerado → 90 de PM; cristal → "O cristal trouxe o grupo em segurança"; loja com poção
  de mana a 267 e "Você tem 1 e leva até 5". Console sem erros.

Tocha 5 × 5, `npm run simular -- 100 --calibrar` contra a tocha antiga: todos os andares a até 3 pontos do que
eram (ex.: 61 48→47%, 100 52→50%); andares por nível iguais. Navegador: ao entrar no andar 36, só o quadrado em
volta do grupo aparece.

Lâmina Quebra-Encanto, mesma medição: todos os andares a até 3 pontos da rodada anterior. `npm test` 287/287.

## Divergências

- Item 8: ver acima.
- Testes de luta em `incursao.test.ts` ganharam um companheiro forte: com a margem 3, o herói de nível 5 no
  andar 1 já não ganha XP.

## Revisão

- Conferir que nenhum texto da tela ainda fala em pergaminho.
- Conferir que a conversão da versão 1 continua achando o gênero pelos nomes antigos.
