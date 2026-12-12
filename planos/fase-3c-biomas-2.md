# fase-3c-biomas-2 — Biomas 7 e 8 (andares 61 a 80)

**Estado:** `verificado` · 2026-12-12 · falta o roteiro manual no celular de verdade

## Pedido

Parte 2 da Fase 3c: Cidadela de Ferro (61–70) e Corte dos Elfos Sombrios (71–80), com inimigos, chefes, cenário
e enfeites próprios. Pronto quando dá para subir do 61 ao 80 com dificuldade e ritmo no alvo, sem mudar nada do
1 ao 60.

**Fora do escopo:** andares 81 a 100 e fim da torre (parte 3), música por bioma, mecânica nova de combate.

## Classificação

Natureza: conteúdo · Toca: dados de biomas, inimigos, encontros e habilidades de inimigos, desenhos, enfeites,
cores, simulador, GDD · Dado externo: pacote CC0 do Dungeon Crawl (`crawl/tiles`) · Nível: completo

## Contexto lido

- `planos/fase-3c-biomas.md` — temas, inimigos, papéis e regras das três partes
- `planos/ajustes-anotacoes.md` — calibragem nova (Clérigo mais forte, força dos biomas 1 a 6)
- `src/engine/combate.ts` — o veneno já usa fraqueza e resistência: a fraqueza dos elfos não pede mecânica
- `src/engine/dados/biomas.ts` — acima do último bioma a torre recomeça; o XP fica no do último
- **Referência:** as entradas do bioma `vulcao` em `types.ts`, `inimigos.ts`, `encontros.ts`, `biomas.ts`,
  `montar-arte.py`, `enfeites.ts` e `estilo.css`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Branch | `fase-3c-biomas-2`, a partir de `ajustes-anotacoes`; publica depois dela, com autorização |
| Q2 | Desenhos | Pacote `crawl/tiles` clonado na pasta temporária da sessão |
| Q3 | Sequência | Esta parte, depois o grill de 81–100 com o fim da torre e o rascunho da história |

| Andares | Bioma | Fraco a | Resiste a | Comuns | Guardião | Grande chefe |
|---|---|---|---|---|---|---|
| 61–70 | Cidadela de Ferro | Raio | Gelo | Golem de Ferro, Armadura Viva, Diabrete de Ferro, Guardião de Cristal | Golem Elétrico | Colosso |
| 71–80 | Corte dos Elfos Sombrios | Veneno | Raio | Guerreiro Elfo, Arqueiro Elfo, Maga Elfa, Sacerdotisa Elfa (cura) | Mestre das Lâminas | Alta Sacerdotisa |

**Premissas:**
- Papéis: o Golem de Ferro e o Colosso batem forte; a Armadura Viva aguenta; o Diabrete é rápido e frágil, com
  magia; o Guardião de Cristal protege os aliados; os elfos se dividem em espada, arco, magia e cura; a Alta
  Sacerdotisa amaldiçoa o grupo e cura os seus.
- Fora da regra do bioma: o Diabrete de Ferro é fraco a luz e não resiste a nada.
- Nenhum inimigo resiste a golpe físico, nem tem defesa que anule Guerreiro e Arqueiro.
- Habilidades de inimigo continuam sem elemento.
- Alvo de 60–70% na média do bioma, cerca de 2 andares por nível, medido sem elixires e com o grupo promovido.
- Acima do 80 a torre recomeça dos goblins, até a parte 3. A música é a mesma.
- O salvo não muda de formato.

**Pendências:** nenhuma

## Execução

### Dados
1. [x] `src/engine/types.ts` — `cidadela` e `elfos` em `BiomaId`
2. [x] `src/engine/dados/habilidades.ts` — habilidades próprias dos inimigos novos
3. [x] `src/engine/dados/inimigos.ts` — os 12 inimigos, no nível dos equivalentes do Vulcão
4. [x] `src/engine/dados/encontros.ts` — lutas, emboscadas e guardião dos dois biomas
5. [x] `src/engine/dados/biomas.ts` — os dois biomas, com fraqueza, resistência, grande chefe e fatores

### Testes
6. [x] `src/engine/eventos.test.ts` — viradas 60/61, 70/71 e 80/81; grandes chefes dos andares 70 e 80
7. [x] `src/engine/conversao.test.ts` — salvo no meio dos andares 65 e 75 luta no bioma novo
8. [x] `src/engine/dados/catalogo.test.ts` — biomas 1 a 6 não mudam

### Calibragem
9. [x] `scripts/simular.ts` — andares 61, 65, 70, 71, 75 e 80
10. [x] `src/engine/dados/biomas.ts` — força e XP até o alvo

### Desenhos
11. [x] `scripts/montar-arte.py` — os 12 inimigos, chão e parede dos dois biomas, enfeites novos
12. [x] `src/ui/arte/` — arquivos gerados; os dos biomas 1 a 6 não podem mudar
13. [x] `src/ui/enfeites.ts` — enfeites dos dois biomas
14. [x] `src/ui/estilo.css` — tom da tocha dos dois biomas

### Documentos
15. [x] `docs/GDD.md` — §5, §9, §14 e §15

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular -- 100 --calibrar`
- Simulador: andares 1 a 60 iguais aos de `ajustes-anotacoes`; média dos biomas 7 e 8 em 60–70%; sem queda
  brusca nas viradas 60/61 e 70/71; andares por nível entre 1,7 e 2,5
- Roteiro manual, celular (375 px): escolher os andares 61, 70, 71 e 80 na cidade (bioma, fraqueza e
  resistência); entrar nos dois biomas (caminho, inimigos e herói visíveis; enfeites não confundem o caminho);
  lutar com Raio na Cidadela e Nuvem Tóxica na Corte ("fraco" e "resistiu")
- Roteiro manual, desktop: mapa e luta dentro da coluna, console sem erros

## Revisão

- Golem Elétrico distinguível do Golem de Ferro; elfos distinguíveis entre si no tamanho de 32 px.
- Com a mesma semente, as lutas dos andares 1 a 60 dão o mesmo resultado de antes.
- Arquivos de desenho dos biomas 1 a 6 idênticos (`git diff --stat src/ui/arte`).

## Resultado

Simulador, 100 sementes, grupo promovido com peças Comuns, sem elixires (`npm run simular -- 100 --calibrar`):

| Andar | 61 | 65 | 70 | 71 | 75 | 80 |
|---|---|---|---|---|---|---|
| Grupo esperado | 48% | 93% | 55% | 60% | 64% | 79% |
| Com elixires antes do boss | 50% | 93% | 77% | 71% | 81% | 92% |
| Andares por nível | 2,4 | 1,9 | 1,9 | 2,1 | 2,1 | 1,7 |

- Médias: Cidadela 65%, Corte 68%. Andares 1 a 60 idênticos aos de `ajustes-anotacoes`.
- `npm run lint` sem erro · `npm test` 263/263 · `npm run build` ok · nenhum desenho dos biomas 1 a 6 mudou.

## Divergências

- `scripts/simular.ts` ganhou `--de=N` no modo `--calibrar`, para medir só os andares altos a partir de N.
- Habilidade nova não listada: `cura_sombria` (cura em grupo da Alta Sacerdotisa).
- O chão da Corte é calcário tingido: o cobalto repetia o desenho da parede e confundia o caminho.
- A virada 60/61 cai 12 pontos (60% → 48%), como a 40/41 (66% → 48%).
- O roteiro manual no navegador não foi feito; os desenhos foram conferidos numa prévia montada.
