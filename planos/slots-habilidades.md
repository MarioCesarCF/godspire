# slots-habilidades — quatro espaços fixos de habilidade ativa

**Estado:** `verificado` · 2026-12-20

## Pedido

A ordem de ataque deixa de se compactar. Tirar uma habilidade deixa aquele espaço vazio no lugar;
adicionar ocupa o primeiro vazio. Espaço vazio vale Ataque na luta, e a tela diz isso. Vale na
cidade e no descanso da torre (a mesma `Preparacao`). Salvos da versão 11 (e anteriores) são convertidos.

## Classificação

Natureza: feature · Toca: formato do salvo, engine (personagem, cidade, conversão), tela de preparação ·
Dado externo: nenhum · Nível: leve (muda o salvo, mas a conversão é só completar com vazios)

## Contexto lido

- `src/engine/types.ts §Personagem` — `sequencia: string[]`, até 4; `FichaCombatente.sequencia` é a lista do combate
- `src/engine/personagem.ts` — criação (2 iniciais), `prepararPadrao`, `fichaDeCombate`/`validarPreparacao`
- `src/engine/combate.ts` — repete a sequência da ficha em loop; ficha vazia vira `[ataque]`
- `src/engine/cidade.ts §trocarClasse` — filtra as que o personagem deixou de conhecer (compactava)
- `src/ui/Preparacao.tsx` — tirar = `filter`, adicionar = `push`, vazio = "Vazio"
- `src/engine/conversao.ts §daVersao9` e `mudarTodos` — padrão de conversão em todos os personagens
- `docs/GDD.md §7` (4 espaços) e `§9` (sequência em loop)
- **Referência:** `daVersao9` + `mudarTodos` para a conversão; `.sequencia .vazio` para o espaço vazio

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Formato | `Personagem.sequencia` sempre com 4 posições, `string \| null`; `null` = vazio |
| Q2 | Adicionar com mais de um vazio | Ocupa o primeiro vazio (o de menor número) |
| Q3 | Vazio no combate | Vale Ataque na vez daquela posição: `fichaDeCombate` troca `null` por `ataque`; o combate e os inimigos não mudam |
| Q4 | Vazio na tela | O espaço mostra "Ataque" tracejado e apagado, com a legenda "vazio"; o texto da seção diz que espaço vazio ataca |

**Premissas:**
- Quem tinha menos de 4 passa a atacar nas posições que faltavam (antes repetia as que tinha). É o que o
  pedido diz que o vazio faz; vale para o salvo convertido e para o personagem novo (2 iniciais + 2 vazios).
- Trocar de classe esvazia no lugar a habilidade que o personagem deixou de conhecer, sem puxar as outras.
- Ataque continua podendo ser posto de propósito num espaço; vazio e Ataque lutam igual.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts` — `sequencia: (string | null)[]` no `Personagem`; a ficha de combate continua `string[]`
2. [x] `src/engine/personagem.ts` — criação e `prepararPadrao` completam com vazio; validação exige exatamente 4; ficha troca vazio por Ataque
3. [x] `src/engine/cidade.ts` — `trocarClasse` esvazia no lugar em vez de filtrar
4. [x] `src/engine/jogo.ts` — `VERSAO_JOGO` 12 (no merge com o encontro por contato, que ficou com a 11)
5. [x] `src/engine/conversao.ts` — `daVersao10`: completa a sequência de todos com vazio até 4
6. [x] `src/engine/salvos-teste/versao-10.json` — gerado pelo motor da versão 10 (cidade, no meio do andar), antes da mudança; no merge, o salvo da 11 (`versao-11.json`) foi gravado com o motor do encontro por contato (0f290d0) a partir desses mesmos jogos
7. [x] `src/engine/conversao.test.ts` — salvo da 10 convertido: posições mantidas, vazios no fim, ficha válida
8. [x] `src/engine/personagem.test.ts` — vazio vira Ataque na ficha; menos de 4 posições é recusado
9. [~] divergiu: o combate não mudou; o vazio vira Ataque na ficha (`personagem.test.ts`) e o esvaziar no lugar está em `cidade.test.ts` (troca de classe)
10. [x] `src/ui/Preparacao.tsx` — tirar põe `null`; adicionar ocupa o primeiro vazio; vazio mostra Ataque; `temHabilidadeSemUso` conta os vazios
11. [x] `src/ui/estilo.css` — estilo do vazio com Ataque
12. [x] `docs/GDD.md` — §7: espaços fixos, vazio = Ataque (§9 já fala só da sequência em loop)

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. 375px: preparar um personagem com 2 iniciais, ver 3 e 4 como "Ataque · vazio";
  tirar a 1ª, ver a 2ª ficar no lugar; adicionar uma, ver ocupar a 1ª. 2. Desktop: mesma tela sem quebrar a grade.

- Extra: `scripts/simular.ts` e os testes que montavam sequência curta passam a usar os 4 espaços (`emLoop` em `cenario-teste.ts` mantém o loop antigo onde o teste dependia dele).

## Revisão

- Conferir que nenhum outro lugar faz `filter`/`push` em `sequencia` (grep) e que o combate dos inimigos não mudou.
- Conferir `versao-10.json` gerado antes de qualquer mudança no engine.
