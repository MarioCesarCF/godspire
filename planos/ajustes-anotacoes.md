# ajustes-anotacoes — Anotações de jogo de 12/12

**Estado:** `verificado` · 2026-12-12 · falta o teste no celular de verdade · 2026-12-12

## Pedido

Ajustes vindos das anotações depois de jogar:
- mais Raros no late game;
- mais variedade de habilidades entre os Comuns;
- trocas e dispensas diretas entre grupo, casa e taverna;
- elixires de buff que só se acham na torre, com menos poções nos baús;
- Clérigo mais forte, com cura maior também nas avançadas e mais buffs e debuffs.

Pronto quando o simulador mostra o Clérigo valendo a vaga, os andares 1 a 60 seguem no alvo de 60–70%
e um salvo da versão 4 abre na versão 5.

**Fora do escopo:** andares 61 a 100 (planos próprios, depois deste) e raridade das peças.

## Classificação

Natureza: feature e balanceamento · Toca: dados, cidade, incursão, telas Grupo/Casa/Taverna/Mochila/Loja,
simulador, GDD · Dado externo: nenhum · Nível: completo (muda o formato do salvo)

## Contexto lido

- `docs/GDD.md` §3, §5, §7, §9, §10, §14 — regras de grupo/casa/taverna, baús, aprendizado e a pendência do Clérigo
- `src/engine/dados/aventureiros.ts` — `PESO_RARIDADE` fixo, usado por aventureiros e peças
- `src/engine/personagem.ts` — `ordemHabilidades` embaralha as 8 sorteáveis; Comum aprende todas no nível 40
- `src/engine/cidade.ts` — `tirarDoGrupo`/`hospedar`; não há troca nem dispensa
- `src/engine/incursao.ts`, `eventos.ts` — baú, poções e ficha de combate (o bônus do Ferreiro é o modelo do buff)
- `src/engine/dados/inimigos.ts` — 4 inimigos usam `curar`; não podem ficar mais fortes
- `src/engine/conversao.ts` — conversão em cadeia por versão
- **Referência:** `fichaDoMembro` (bônus do Ferreiro) para o buff; `usarPocao` e `Pocao` (FolhasDaTorre) para o
  uso do elixir; `tirarDoGrupo` para a dispensa

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Entrega | Este plano primeiro; depois 61–80 e 81–100 + fim da torre, cada um com plano e branch próprios |
| Q2 | Raridade | Pesos por andar, lineares entre: até 30 → 60/28/10/2; 50 → 45/40/12/3; 70 → 35/45/16/4; 100 → 25/45/24/6. Taverna usa o recorde; aventureiro da torre, o andar. Peças não mudam |
| Q3 | Habilidades | +4 sorteáveis por classe (2 normais, 2 raras com peso 1/3). Cada um aprende 8 das 12. Quem já existe mantém a ordem gravada |
| Q4 | Trocas | "Trocar" entre grupo e casa numa ação; "Dispensar" no grupo (menos o principal) e na casa; "Dispensar agora" na taverna. Dispensa pede confirmação; as peças ficam na cidade |
| Q5 | Elixires | 5 tipos (ATQ, DEF, ATM, DEFM, PV máx.), +25% para o grupo todo até sair da torre; o mesmo tipo não acumula. 20% por baú, tipo sorteado. Baús: vida 30%, reviver 9%, pergaminho 12%. Sobra volta para a cidade; nada se compra nem se vende; leva 1 de cada por incursão |
| Q6 | Clérigo | Cura +25% no Clérigo, no Sacerdote e no Monge; as 4 novas dele são buffs e debuffs. Meta: trocar o Clérigo por Ladino ou Arqueiro não sobe mais de 5 pontos em nenhum bioma |
| Q7 | Andares 1–60 | Recalibrar a força dos biomas para manter 60–70% |
| Q8 | História final | Fica para o plano 81–100 (rascunho meu, revisão do Mario) |

**Premissas:**
- Inimigos que curam passam a usar uma `curar` só deles, com o poder de hoje.
- Habilidades novas usam só efeitos que o combate já tem; nada de mecânica nova.
- As raras de Arqueiro e Mago trazem elementos que a classe base não tinha. É isso que faz valer a pena manter
  um Comum por causa de uma habilidade.
- O elixir de vida soma ao PV atual o que o máximo aumentou, como acontece ao subir de nível.
- O aventureiro da torre usa a raridade do andar; o grande chefe continua garantindo só a peça.
- O trabalho fica na branch `ajustes-anotacoes` até a autorização de publicar.

**Pendências:** nenhuma

## Execução

### Raridade
1. [x] `src/engine/dados/aventureiros.ts` — pontos da curva de raridade por andar
2. [x] `src/engine/raridade.ts` — peso pelo andar; peças continuam com o peso de hoje
3. [x] `src/engine/aventureiros.ts` — sorteio pela raridade do nível (= andar ou recorde)

### Habilidades
4. [x] `src/engine/dados/habilidades.ts` — 20 novas, `curar` própria dos inimigos, curas +25% (Clérigo, Sacerdote, Monge)
5. [x] `src/engine/types.ts` + `src/engine/dados/classes.ts` — lista de raras por classe
6. [x] `src/engine/personagem.ts` — ordem = 8 das 12, sorteio com peso
7. [x] `src/engine/dados/inimigos.ts` — inimigos que curam usam a cura própria

### Cidade
8. [x] `src/engine/cidade.ts` — trocar grupo↔casa, dispensar (grupo ou casa), dispensar da taverna
9. [x] `src/ui/Grupo.tsx` + `src/ui/Casa.tsx` + `src/ui/Taverna.tsx` — botões novos e confirmação

### Elixires
10. [x] `src/engine/types.ts` — itens novos, buffs ativos na incursão, ação de usar elixir
11. [x] `src/engine/dados/balanceamento.ts` — força do elixir, chances do baú, limite por incursão, loja só das 3
12. [x] `src/engine/eventos.ts` — elixir no baú
13. [x] `src/engine/incursao.ts` — usar elixir; buff na ficha e no PV máximo
14. [x] `src/engine/jogo.ts` + `src/engine/conversao.ts` — `VERSAO_JOGO` 5 e conversão da 4
15. [x] `src/ui/FolhasDaTorre.tsx` + `src/ui/descricoes.ts` + `src/ui/Loja.tsx` — usar na mochila, nomes, loja só com o que se vende
16. [x] `scripts/jogador-automatico.ts` — usa elixir antes do boss

### Testes
17. [x] `src/engine/cidade.test.ts` — troca, dispensa da casa, do grupo e da taverna
18. [x] `src/engine/incursao.test.ts` — elixir: efeito, não acumula, some na volta
19. [x] `src/engine/conversao.test.ts` + `src/engine/salvos-teste/versao-4.json` — salvo da versão 4
20. [x] `src/engine/personagem.test.ts` + `src/engine/dados/catalogo.test.ts` — 8 das 12, raras menos frequentes, curva de raridade

### Calibragem
21. [x] `scripts/simular.ts` — cenário sem Clérigo em todos os andares altos
22. [x] `src/engine/dados/habilidades.ts` + `src/engine/dados/biomas.ts` — Clérigo e força dos biomas até as metas

### Documentos
23. [x] `docs/GDD.md` — §3, §5, §7, §10, §14 e a nova seção dos elixires

## Divergências

- **Luz Sagrada de 1,1 para 1,3:** sem isso o Clérigo seguia sem valer a vaga no 1º bioma.
- **Meta do Clérigo medida na média do bioma:** nos andares 1 e 3 (grupo de 3) o grupo sem Clérigo ainda vai
  10 pontos melhor, porque a cura sai mesmo sem ninguém ferido. Corrigir pede regra nova de combate (GDD §9, Futuro).
- **Alvo medido sem elixires:** o simulador tem a linha "com elixires antes do boss" à parte.
- **Botões da linha quebram no celular** (`estilo.css`): com Trocar e Dispensar, não cabiam em 375 px.
- **`--calibrar` no simulador:** mede só o necessário para esta régua, em 3 minutos.

## Resultado do simulador

100 andares por caso, em %, peças Comuns do andar do 11 em diante, sem elixires:

| Andar | 1 | 3 | 5 | 7 | 9 | 10 | 11 | 15 | 20 | 21 | 25 | 30 | 31 | 35 | 40 | 41 | 45 | 50 | 51 | 55 | 60 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Antes (motor publicado) | 60 | 73 | 69 | 66 | 70 | 62 | 71 | 66 | 79 | 49 | 63 | 84 | 45 | 78 | 72 | 52 | 59 | 94 | 67 | 71 | 57 |
| Grupo esperado | 55 | 84 | 59 | 70 | 71 | 60 | 66 | 56 | 73 | 52 | 57 | 82 | 50 | 75 | 66 | 48 | 57 | 95 | 65 | 72 | 60 |
| Sem Clérigo (pior caso) | 65 | 94 | 48 | 55 | 55 | 63 | 50 | 45 | 63 | 26 | 34 | 38 | 26 | 41 | 18 | 20 | 16 | 14 | 8 | 8 | 0 |
| Com elixires antes do boss | – | – | – | – | – | – | 67 | 58 | 76 | 53 | 58 | 85 | 52 | 75 | 67 | 52 | 59 | 97 | 65 | 72 | 67 |
| Andares por nível | – | – | – | – | – | – | 2,6 | 3,1 | 2,8 | 3,2 | 3,3 | 2,6 | 3,2 | 3,0 | 2,7 | 2,4 | 2,4 | 1,7 | 2,2 | 2,2 | 2,0 |

Média por bioma: 66, 65, 64, 64, 67, 66.

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Simulador, com 100 andares por caso:
  - grupo esperado de 60–70% nos andares do simulador (tolerância de 5 pontos);
  - sem Clérigo, no máximo 5 pontos acima do grupo esperado, em todos os biomas;
  - ritmo dentro das faixas do GDD §9.
- Roteiro manual, celular (375 px):
  1. Grupo cheio e casa cheia: trocar um do grupo por um morador numa ação só.
  2. Dispensar um morador: confirmação, e as peças aparecem guardadas.
  3. Taverna: "Dispensar agora" em quem espera.
  4. Na torre, abrir baús até achar um elixir, usar e ver o efeito na luta; voltar e ver que o buff sumiu.
  5. A loja não oferece elixires.
- Roteiro manual, desktop: as mesmas telas dentro da coluna, console sem erros

## Revisão

- Salvo da versão 4 com o grupo na torre abre, segue jogando e volta à cidade sem perder item.
- A força dos inimigos que curam é a mesma de antes.
- Sementes iguais dão a mesma ordem de habilidades e a mesma raridade.
