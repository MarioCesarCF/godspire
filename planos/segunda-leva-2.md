# segunda-leva-2 — Invocação: Domador, Necromante e Druida

**Estado:** `implementado` · 2026-12-13

## Pedido

Segunda parte da segunda leva de classes avançadas: a mecânica de invocação no combate e as três classes que a
usam, Domador (Arqueiro), Necromante (Mago) e Druida (Clérigo). Fica pronto quando as três aparecem na troca de
classe, invocam a criatura na luta (com carta, vida e alvo dos inimigos), a reprodução mostra a criatura
entrando e o simulador põe cada uma a até 15 pontos do grupo padrão.

## Classificação

Natureza: feature + conteúdo · Toca: tipos, combate, dados, log, reprodução, tela de combate, sons, descrições,
troca de classe, desenhos, simulador, GDD · Dado externo: pacote CC0 do Dungeon Crawl (`crawl/tiles`) ·
Nível: completo (combate)

## Contexto lido

- `docs/GDD.md §8` — regra já decidida: combatente aliado, com carta e vida, pode ser atacado e dura até cair ou
  a luta acabar; um por invocador
- `src/engine/combate.ts` — laço, `escolherAlvos`, `aplicarEfeito`, `reviver` (ajusta `proximaAcao`)
- `src/engine/incursao.ts:237` — pós-luta lê `combatentes[i]` por índice, aliados primeiro
- `src/ui/Combate.tsx`, `src/ui/reproducao.ts` — `inicio` indexado na ordem de `combatentes`
- **Referência:** `planos/segunda-leva-1.md` (efeito novo + dados + log + reprodução); inimigos com sequência
  fixa em `src/engine/dados/inimigos.ts`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Escopo | A mecânica e as três classes num plano só |
| Q2 | Como invoca | Ativa com efeito novo `invocar` (custa PM, ocupa a vez); com a criatura de pé, restaura a vida dela |
| Q3 | Força | Atributos = fração dos do invocador, fração em dados por criatura |
| Q4 | Lugar na linha | Por criatura, em dados: frente (fera, esqueleto, cavaleiro morto) ou atrás (espírito do Druida) |
| Q5 | Controle | Sequência fixa nos dados; o jogador não monta |
| Q6 | Vitória/derrota | Todos os personagens caídos é derrota, mesmo com criatura de pé |
| Q7 | Interação | Curas e reforços de grupo valem para a criatura; reviver não. Caída sai da luta e pode ser invocada de novo |
| Q8 | Identidade | Domador: Chamar Fera (lobo) no 20, reforços da fera, urso no 80. Necromante: Erguer Esqueleto (frágil e barato), dreno, maldição, cavaleiro morto no 80. Druida: curas menores que as do Clérigo, Espírito do Bosque (atrás, cura o grupo a cada turno), espinhos e reforço de grupo |
| Q9 | Tela (375 px) | Carta menor, sem barra de PM, na fileira dos aliados, à frente ou atrás de quem invocou |
| Q10 | Druida (depois da 1ª medição) | O espírito cura um pouco o mais ferido e, com alguém caído, se sacrifica para levantá-lo; Raízes Constritoras no lugar de Espinhos |
| Q11 | Preso | Todos os inimigos, 35% de chance cada; o chefe (1º do encontro de chefe) resiste |

**Premissas:** desenhos do Dungeon Crawl; o salvo não muda (só entram três `AvancadaId`); a criatura não ganha XP
nem aparece no pós-luta; o log ganha "X invoca Y"; a criatura entra no meio da luta por um evento `invocou`
(com PV e PM de entrada), e `inicio` continua só com quem começou a luta; 5 habilidades nos níveis 20, 35, 50,
65 e 80; meta de ±15 pontos.

**Pendências:** nenhuma.

## Execução

1. [x] `src/engine/types.ts` — `domador`, `necromante`, `druida`; efeito `invocar`; tipo `Criatura` (fração dos
   atributos, frente/atrás, sequência); `Combatente.invocador`; evento `invocou`
2. [x] `src/engine/dados/criaturas.ts` — lobo, urso, esqueleto, cavaleiro morto, espírito do bosque
3. [x] `src/engine/combate.ts` — `invocar` (cria o combatente, posição na linha, `proximaAcao` como no
   reviver, restaura se já de pé); `verificarVencedor` só por personagens; `aliado_caido` ignora criaturas;
   criaturas fora do pós-luta
4. [x] `src/engine/incursao.ts` — pós-luta por id, não por índice, para não pegar criatura
5. [x] `src/engine/dados/avancadas.ts` — crescimento e habilidades das três
6. [x] `src/engine/dados/habilidades.ts` — 15 habilidades novas e 6 das criaturas
7. [x] `src/engine/log.ts` — linha da invocação
8. [x] `src/ui/reproducao.ts` — `invocou` acrescenta a criatura ao estado
9. [x] `src/ui/Combate.tsx` + `src/ui/estilo.css` — carta menor da criatura, ao lado de quem invocou
10. [x] `src/ui/sons.ts`, `src/ui/descricoes.ts` — som e texto da invocação e das habilidades
11. [-] não será feito: `src/ui/ClasseAvancada.tsx` já lista as opções de `avancadasDe`
12. [x] `scripts/montar-arte.py` — roupas das três classes · [~] divergiu: as criaturas usam os desenhos dos inimigos parecidos (`Retrato.tsx`)
13. [-] não será feito: `--avancadas` já mede toda opção de cada classe base
14. [x] `src/engine/combate.test.ts` — entra no meio, uma por invocador, restaura de pé, alvo dos inimigos,
   derrota com criatura de pé, reviver ignora criatura, determinismo
15. [x] `src/engine/dados/catalogo.test.ts` — criaturas e habilidades novas no catálogo
16. [x] `docs/GDD.md` — §8 (três classes prontas e a regra da invocação), §15 e medições

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular -- 100 --avancadas`
- Roteiro manual, celular (375 px): Arqueiro nível 20+ → Domador → luta: o lobo entra na frente e apanha;
  Mago → Necromante com 5 no grupo e esqueleto: as cartas cabem; Clérigo → Druida: o espírito entra atrás e cura
- Roteiro manual, desktop: as mesmas telas dentro da coluna, console sem erros

## Resultado

Andares 25 a 95 (um por bioma do 3 ao 10), 100 sementes, peças Comuns:

| Grupo | 25 | 35 | 45 | 55 | 65 | 75 | 85 | 95 | Média |
|---|---|---|---|---|---|---|---|---|---|
| Padrão | 63 | 70 | 53 | 70 | 94 | 55 | 69 | 60 | 67 |
| Domador no lugar do Atirador | 64 | 78 | 71 | 73 | 97 | 75 | 95 | 89 | 80 |
| Necromante no lugar do Feiticeiro | 52 | 99 | 52 | 54 | 91 | 47 | 97 | 90 | 73 |
| Druida no lugar do Sacerdote | 89 | 93 | 48 | 78 | 68 | 45 | 42 | 38 | 63 |

## Divergências

- O Grito da Matilha (+20% ATQ e +15% AGI ao grupo) virou Marcar a Presa: sem a fera, só ele já levava o
  Domador de 6 para 22 vitórias em 30 contra o chefe do 60.
- As criaturas da frente ficaram com 15% a 40% da vida de quem chama: com 35%, o lobo sozinho levava o Domador
  a 26 de 30 contra o chefe do 60 (Atirador: 6).
- Casca de Árvore virou a passiva Raízes Profundas, para o espírito caber nas 4 ativas.
- As ações das criaturas não contam no limite de 500 (`combate.ts`), e o jogador automático desiste do andar
  depois de 3 empates seguidos (`scripts/jogador-automatico.ts`): o grupo só de apoio empatava sem fim no 80.
- Sem levantar ninguém, o Druida ficava em 31% contra 73% (mesmo com cura acima da do Clérigo, 40%); daí o
  sacrifício do espírito (Q10) e o preso (Q11).

## Revisão

- Conferir que `incursao.ts` não copia PV de criatura para personagem.
- Conferir que a reprodução, com velocidade "pular", mostra o estado final com as criaturas.
- Personagens que já são de outra classe avançada não mudam.
