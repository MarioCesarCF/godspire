# segunda-leva-1 — Paladino e Bardo

**Estado:** `implementado` · 2026-12-13

## Pedido

Primeira parte da segunda leva de classes avançadas: Paladino (Guerreiro, tanque que cura) e Bardo (Ladino,
reforços e mana). Fica pronto quando os dois aparecem como terceira opção na troca de classe, lutam com as
habilidades novas e o simulador os põe a até 15 pontos do grupo padrão.

**Fora do escopo:** invocação, Domador, Necromante e Druida (parte 2).

## Classificação

Natureza: feature + conteúdo · Toca: tipos, combate, dados, log, reprodução da luta, sons, descrições, troca de
classe, desenhos, GDD · Dado externo: pacote CC0 do Dungeon Crawl (`crawl/tiles`) · Nível: completo (combate)

## Contexto lido

- `src/engine/dados/avancadas.ts`, `src/engine/combate.ts` (`aplicarEfeito`), `src/ui/reproducao.ts`
- `planos/classes-avancadas.md` — molde da primeira leva
- **Referência:** Monge (`bateComMagia`) e Sacerdote; modo `--avancadas` do simulador

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Escopo | Duas partes: Paladino e Bardo agora; invocação depois |
| Q2 | Cura do Paladino | Efeito novo `cura_vida`: fração da vida máxima de quem recebe |
| Q3 | Bardo | Efeito novo `mana`: devolve PM ao grupo |
| Q4 | Invocação (parte 2) | Combatente aliado com carta e vida, um por invocador |

**Premissas:** 5 habilidades nos níveis 20, 35, 50, 65 e 80; desenhos do mesmo pacote; meta de ±15 pontos.

**Pendências:** nenhuma.

## Execução

1. [x] `src/engine/types.ts` — `paladino`, `bardo`; efeitos `cura_vida` e `mana`; evento `mana`
2. [x] `src/engine/combate.ts` — os dois efeitos (a Graça e a Devoção valem na `cura_vida`)
3. [x] `src/engine/dados/avancadas.ts` — crescimento e habilidades das duas
4. [x] `src/engine/dados/habilidades.ts` — 10 habilidades novas
5. [x] `src/engine/log.ts`, `src/ui/reproducao.ts`, `src/ui/sons.ts`, `src/ui/descricoes.ts` — PM na luta e textos
6. [x] `src/ui/ClasseAvancada.tsx` — "X, Y ou Z" com três opções
7. [x] `src/engine/combate.test.ts`, `src/engine/dados/catalogo.test.ts`
8. [x] `scripts/montar-arte.py` — roupas do Paladino e do Bardo; `src/ui/arte/herois/{paladino,bardo}*.png`
9. [x] `docs/GDD.md` — §8, §15 e medições

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 100 --avancadas`
- Roteiro manual, celular (375 px): Guerreiro nível 20+ na cidade → três opções → Paladino → luta com Imposição
  de Mãos; Ladino → Bardo → Balada Serena enche a barra de PM dos aliados
- Roteiro manual, desktop: as mesmas telas dentro da coluna, console sem erros

## Resultado

Andares 25 a 95 (um por bioma do 3 ao 10), 100 sementes, peças Comuns:

| Grupo | 25 | 35 | 45 | 55 | 65 | 75 | 85 | 95 | Média |
|---|---|---|---|---|---|---|---|---|---|
| Padrão | 63 | 70 | 53 | 70 | 94 | 55 | 69 | 60 | 67 |
| Paladino no lugar do Cavaleiro | 96 | 89 | 69 | 79 | 100 | 25 | 77 | 79 | 77 |
| Bardo no lugar do Assassino | 59 | 62 | 22 | 73 | 90 | 66 | 67 | 68 | 63 |
| Paladino no lugar do Clérigo | 84 | 78 | 62 | 34 | 74 | 47 | 40 | 11 | 54 |
| Sem curandeiro (2 Ladinos) | 56 | 64 | 48 | 28 | 46 | 24 | 8 | 0 | 34 |

## Divergências

- Ajustes depois da 1ª medição (Paladino 84% no lugar do Cavaleiro; Bardo de 15% a 98%): curas do Paladino de
  30/15/20% para 25/14/15%, crescimento de PV 13 → 12,5; Canção de Coragem +20% → +25%; Dissonância −20/−15% →
  −12/−10%; Hino Heroico mais fraco.

## Revisão

- A reprodução da luta mostra o PM subindo com a Balada Serena.
- Personagens que já são de outra classe avançada não mudam.
