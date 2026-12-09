# Fase 1 — Motor de combate

Objetivo: combate automático rodando em TypeScript puro, sem tela, reproduzível por semente, com
testes e um simulador de lutas para balancear. Base: `docs/GDD.md` §6, §7, §9.

## Fora do escopo
Nível, raridade e classes (Fase 2) — aqui os combatentes recebem atributos prontos. Mapa (Fase 3).
UI, Vite e React (Fase 4): o projeto por enquanto tem só TypeScript, Vitest e tsx.

## Decisões desta fase
- **RNG:** mulberry32 com semente de 32 bits. Nenhum `Math.random()` no motor.
- **Ordem de turno:** tempo contínuo. Cada combatente age a cada `1000 / AGI` unidades de tempo;
  age quem tem o menor tempo; empate por ordem de entrada (aliados primeiro). AGI 20 age 2× mais
  que AGI 10.
- **Dano:** `ATQ × poder × 100 / (100 + DEF)` (mágico: ATM/DEFM), variação ±10%, mínimo 1.
- **Crítico:** `5% + SOR × 0,5%`, teto 50%, multiplica o dano por 1,5.
- **Esquiva (só físico):** `5% + (AGI alvo − AGI atacante) × 1%`, entre 0% e 40%.
- **Sequência:** cada combatente tem uma lista de habilidades ativas repetida em loop. Sem PM
  suficiente, usa o Ataque básico (custo 0) e a sequência avança assim mesmo.
- **Alvos (regra fixa por habilidade, até os gambits):** primeiro inimigo vivo, todos os inimigos,
  aliado com menor % de PV, o próprio, todos os aliados.
- **Buff/debuff:** modificador percentual sobre um atributo, com duração em turnos do alvo.
- **Fim:** um lado sem ninguém vivo; ou limite de ações (empate), para não travar.
- **Log:** eventos estruturados (ação, dano, esquiva, cura, efeito, queda, fim) e um formatador de
  texto em português.

## Arquivos
- `src/engine/rng.ts`, `types.ts`, `combate.ts`, `log.ts`
- `src/engine/dados/balanceamento.ts` (constantes acima), `habilidades.ts`, `inimigos.ts`
- `src/engine/*.test.ts`
- `scripts/simular.ts` — N lutas com sementes 1..N; taxa de vitória, ações médias, PV restante.

## Pronto quando
- Mesma semente → mesmo log; testes de fórmula, ordem por AGI, falta de PM, cura no alvo certo.
- `npm run lint`, `npm run build`, `npm test` passam; `npm run simular` imprime o relatório.
