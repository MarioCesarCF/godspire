# fase-2-progressao — Nível, raridade, classes e habilidades

**Estado:** `verificado` · 2026-12-09

## Pedido

Produzir a ficha de combate a partir de classe, raridade, nível e semente, no lugar dos atributos
fixos da Fase 1. Inclui 5 classes base, 50 habilidades, XP e inimigos que crescem por andar.
Pronto quando o simulador roda grupos por nível e andar dentro da dificuldade alvo (Q9).

**Fora do escopo:** classes avançadas e invocação (tarefa própria), elementos, mapa e efeito das
utilitárias (Fase 3), tela de criação do personagem principal (Fase 4).

## Classificação

Natureza: feature · Toca: motor, dados, simulador · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md` §3, §4, §6 a §9 — regras de grupo, XP, atributos, raridade, classes e combate
- `src/engine/combate.ts` — recebe ficha pronta; só trata habilidades ativas
- `scripts/simular.ts` — grupo com atributos fixos, a substituir
- **Referência:** `src/engine/dados/habilidades.ts` (catálogo) e `dados/balanceamento.ts` (números)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Escopo das classes | Só as 5 base. Troca para avançada no nível 20, em tarefa própria |
| Q2 | Acólito ou Clérigo | Clérigo |
| Q3 | Efeito da raridade | Só no crescimento; nível 1 igual para todas. Sem sorteio de atributos |
| Q4 | Limite de XP por andar | Para de ganhar ao atingir `andar + 5` (andar 1 → nível 6). Nível máximo 105 |
| Q5 | Divisão do XP | Valor cheio para cada sobrevivente; nada para quem terminou caído |
| Q6 | Aprender habilidade | 10 por classe: 2 iniciais fixas + 8 sorteáveis pela semente (5 ativas, 2 passivas, 1 utilitária), sem repetir |
| Q7 | Espaços | 4 ativas (pode repetir) + 2 passivas; utilitária não ocupa; não cresce com o nível |
| Q8 | Efeitos novos no motor | Passivas (atributo, tipo do dano, chance ao acertar) e veneno |
| Q9 | Dificuldade alvo | 1 Épico + 2 Comuns com nível = andar: ~95% em luta comum, 60–70% no boss |

**Premissas:**
- Atributo no nível N = `inicial + crescimento da classe × raridade × (N − 1)`, arredondado só no fim.
- A ordem do sorteio é gravada no personagem ao criá-lo: mudar o catálogo depois não altera o que
  ele já tem.
- O Ataque básico está sempre disponível e não conta nas 10.
- Passiva que troca o tipo do dano mantém o atributo de ataque original; muda a defesa usada e a
  possibilidade de esquiva. Senão, um Guerreiro com dano mágico bateria com o ATM baixo dele.
- Veneno: dano fixado ao aplicar, ignora defesa, age no início do turno da vítima e pode matá-la
  antes de agir. Reaplicar a mesma habilidade renova, sem acumular, como os modificadores.
- XP que passa do necessário sobra para o nível seguinte; ao atingir o limite do andar, o excedente
  é descartado.

**Pendências:**
- Reviver evita a perda de XP? — Mario — não bloqueia; decidir na Fase 3.
- Manter ou tirar SOR — Mario — não bloqueia; decidir com o número do item 14.

## Execução

1. [x] `src/engine/types.ts` — tipos de classe, raridade e personagem; habilidade ativa, passiva ou
   utilitária; efeito e evento de veneno; passivas na ficha de combate
2. [x] `src/engine/dados/balanceamento.ts` — raridades (multiplicador e intervalo do GDD §7), espaços,
   curva de XP, limite `andar + 5`, crescimento dos inimigos por andar
3. [x] `src/engine/dados/classes.ts` — 5 classes: atributos iniciais, crescimento, 2 iniciais e 8
   sorteáveis. Ladino cresce mais em PER/SOR
4. [x] `src/engine/dados/habilidades.ts` — catálogo de 50, reaproveitando as 7 da Fase 1; veneno no
   Ladino e no Arqueiro; utilitárias só com nome e descrição
5. [x] `src/engine/personagem.ts` — criar personagem, atributos por nível, repertório por nível, e
   ficha de combate com validação dos espaços (Q7)
6. [x] `src/engine/xp.ts` — ganho com limite por andar (Q4, Q5), subida de nível e perda na morte
   (GDD §4, piso em 0)
7. [x] `src/engine/combate.ts` — passivas e veneno
8. [x] `src/engine/log.ts` — texto do veneno em português
9. [x] `src/engine/dados/inimigos.ts` — XP por inimigo e escala por andar. Os inimigos da Fase 1
   ficaram mais fortes no 1º andar, e a escala usa expoente 1,1 (linear não acertava os 4 andares)
10. [x] `src/engine/personagem.test.ts` — raridades iguais no nível 1 e diferentes no 20; mesma
    semente, mesmo repertório; no nível 20, 4/5/6/8 sorteadas por raridade; espaços excedidos falham
11. [x] `src/engine/xp.test.ts` — limite nos andares 1 e 10, caído não ganha, perda nunca reduz nível
12. [x] `src/engine/combate.test.ts` — cada tipo de passiva; veneno mata, expira e renova
13. [x] `src/engine/dados/catalogo.test.ts` — toda habilidade citada existe; cada classe tem 2 + 5 + 2 + 1
14. [x] `scripts/simular.ts` — grupos por classe, raridade e nível contra andares 1, 5, 10 e 20;
    comparação com e sem SOR alta
15. [x] `docs/GDD.md` — ajustar os números que o balanceamento mudar

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular`
- O simulador confere a Q9 nos quatro andares e mostra o boss mais fácil com 5 níveis acima
- Roteiro manual: não há tela nesta fase

## Resultado

Simulador, 3000 lutas por cenário, preparação sem otimizar, PV e PM cheios:

| Andar | 3 slimes | 2 goblins + esqueleto | Boss | Boss, nível +5 |
|---|---|---|---|---|
| 1 | 100% | 90,5% | 69,6% | 100% |
| 5 | 100% | 97,6% | 61,0% | 100% |
| 10 | 100% | 97,5% | 63,2% | 100% |
| 20 | 100% | 97,0% | 64,3% | 100% |

O motor novo deu o mesmo log da Fase 1 em 2000 lutas sem passivas nem veneno.

## Revisão

- Nenhum número de balanceamento fora de `src/engine/dados/`.
- `src/engine` sem `Math.random()` nem `Date.now()`; semente e andar entram como parâmetro.
- Luta sem passivas nem veneno continua com o mesmo log da Fase 1 para a mesma semente.
