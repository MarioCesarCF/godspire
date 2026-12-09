# CLAUDE.md — masmorra (nome provisório)

RPG de masmorra de 100 andares para celular (PWA), combate automático e grupo de até 5 personagens.
Projeto pessoal, MVP em serviços gratuitos.

## Stack, contra os defaults

| Assunto | O default que não vale aqui | O que este projeto usa |
|---|---|---|
| Framework | Next.js | Vite + React + TypeScript, PWA estático (`vite-plugin-pwa`), sem SSR |
| Motor de jogo | Phaser / canvas | Nenhum: UI em DOM; regras em `src/engine` |
| Backend | Nest / API própria | Supabase (fase 6); até lá tudo local |
| Persistência local | `localStorage` | IndexedDB via `idb-keyval` |
| Aleatoriedade | `Math.random()` | RNG com semente, sempre (combate e geração reproduzíveis) |

## Onde olhar

| Assunto | Onde |
|---|---|
| Design do jogo (regras, decisões, pendências) | `docs/GDD.md` |
| Planos de tarefa | `planos/<slug>.md` |

Documento acima de ~10 KB: leia por seção (`Grep` pelo título, `Read` com `offset`/`limit`).

## Ao implementar

- `src/engine` é TypeScript puro: não importa React, DOM, IndexedDB nem `Date.now()`. Tempo e
  semente entram como parâmetro. Ele vai rodar no servidor para validar o ranking.
- Números de balanceamento (crescimento, multiplicadores, penalidades, tempos) ficam em dados,
  não espalhados no código.
- Decisão de design nova ou alterada: atualizar `docs/GDD.md` no mesmo trabalho.

## Verificação

```bash
npm run lint
npm run build
npm test
```
