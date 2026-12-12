# fase-3c-biomas-3 — Biomas 9 e 10 e o fim da torre (andares 81 a 100)

**Estado:** `verificado` · 2026-12-12 · falta o roteiro manual no celular de verdade

## Pedido

Parte 3 da Fase 3c: Abismo (81–90), Salão dos Deuses (91–100) e o fim da torre. Pronto quando vencer o
boss do andar 100 encerra a incursão com a tela de vitória, a história e o grupo da jornada, e não existe
andar 101.

**Fora do escopo:** contadores da jornada (incursões, quedas, inimigos vencidos), cutscene de abertura,
música por bioma, mecânica nova de combate.

## Classificação

Natureza: conteúdo + feature · Toca: dados, motor (`subir`), formato do salvo, cidade, torre, desenhos,
simulador, GDD · Dado externo: pacote CC0 do Dungeon Crawl · Nível: completo (muda o salvo)

## Contexto lido

- `src/engine/incursao.ts` — `subir` no andar 100 abria o 101 e punha o recorde em 101
- `src/engine/types.ts` — o salvo não guarda números da jornada, só o recorde
- `planos/fase-3c-biomas.md` — tabela dos biomas 9 e 10
- `docs/GDD.md` §1 (lore), §5 (fim da torre), §13 (os deuses só no começo e no fim)
- **Referência:** biomas 7 e 8 (`planos/fase-3c-biomas-2.md`); conversão da versão 4 (`conversao.ts`)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | O que marca a conquista | Campo `conquistou` no salvo (versão 6). Subir no 100 encerra a incursão como "venceu"; o recorde para em 100 |
| Q2 | Números da jornada | Só o retrato do momento: grupo final (nome, classe, nível, raridade), peças, ouro, moradores |
| Q3 | Depois da vitória | Tela só na primeira conquista; depois, "O topo, de novo." Selo "Torre conquistada" na cidade; jogo livre do 1 ao 100 |
| Q4 | História | O rascunho aprovado, em que o principal recusa o tesouro e o grupo desce à cidade |

| Andares | Bioma | Fraco a | Resiste a | Comuns | Guardião | Grande chefe |
|---|---|---|---|---|---|---|
| 81–90 | Abismo | Luz | Fogo | Diabrete Rubro, Diabo Vermelho, Carrasco, Cavaleiro Infernal | Demônio das Chamas | Senhor do Abismo |
| 91–100 | Salão dos Deuses | Cada um o seu | Luz | Anjo, Querubim, Sentinela, Touro Sagrado | Serafim | Avatar dos Deuses |

**Premissas:**
- "Balrug" (nome do DCSS) vira Demônio das Chamas; o Diabrete do Abismo vira Diabrete Rubro.
- No Salão, cada inimigo tem a própria fraqueza e todos resistem a luz; a cidade avisa que varia.
- Alvo de 60–70% no Abismo e 50–60% no Salão, sem elixires, grupo promovido com peças Comuns.
- Salvo da versão 5 com recorde acima de 100 (subiu além do topo antes desta parte): recorde volta a 100 e
  conta como conquista.
- Sem música nova; a tela de vitória toca o som de vitória que já existe.

**Pendências:** nenhuma

## Execução

### Dados
1. [x] `src/engine/types.ts` — `abismo` e `deuses` em `BiomaId`; situação "venceu"; `conquistou`
2. [x] `src/engine/dados/habilidades.ts` — habilidades próprias dos inimigos novos
3. [x] `src/engine/dados/inimigos.ts` — os 12 inimigos
4. [x] `src/engine/dados/encontros.ts` — lutas, emboscadas e guardião dos dois biomas
5. [x] `src/engine/dados/biomas.ts` — os dois biomas; o Salão sem fraqueza de bioma

### Motor e salvo
6. [x] `src/engine/incursao.ts` — subir no topo encerra como "venceu"
7. [x] `src/engine/jogo.ts` — `VERSAO_JOGO = 6`; voltar à cidade depois da vitória marca `conquistou`
8. [x] `src/engine/conversao.ts` — da versão 5: `conquistou` e recorde limitado a 100
9. [x] `src/engine/salvos-teste/versao-5.json` — gerado com o motor publicado (`371599a`)

### Tela
10. [x] `src/ui/Vitoria.tsx` — história e grupo da jornada
11. [x] `src/ui/Torre.tsx` — fim "venceu": a tela na primeira vez, a linha curta depois
12. [x] `src/ui/Cidade.tsx` — selo "Torre conquistada"
13. [x] `src/ui/descricoes.ts` — aviso do Salão (fraqueza varia)
14. [x] `src/ui/sons.ts` — som da vitória no fim

### Desenhos
15. [x] `scripts/montar-arte.py` — os 12 inimigos, chão e parede, enfeites
16. [x] `src/ui/enfeites.ts` e `src/ui/estilo.css` — enfeites e tom da tocha

### Testes e calibragem
17. [x] `src/engine/incursao.test.ts`, `jogo.test.ts`, `eventos.test.ts`, `conversao.test.ts`
18. [x] `scripts/simular.ts` — andares 81, 85, 90, 91, 95 e 100
19. [x] `src/engine/dados/biomas.ts` — força e XP até o alvo

### Documentos
20. [x] `docs/GDD.md` — §1, §5, §9, §13, §14 e §15

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular -- 100 --calibrar`
- Simulador: andares 1 a 80 iguais aos de `fase-3c-biomas-2`; Abismo 60–70%; Salão 50–60%
- Roteiro manual, celular (375 px): salvo no andar 100 com a chave → subir → tela de vitória com o nome do
  principal e o grupo → cidade com o selo → escolher andar só até o 100; vencer de novo → linha curta
- Roteiro manual, desktop: a tela de vitória dentro da coluna, console sem erros

## Resultado

Simulador, 100 sementes, grupo promovido com peças Comuns, sem elixires:

| Andar | 81 | 85 | 90 | 91 | 95 | 100 |
|---|---|---|---|---|---|---|
| Grupo esperado | 60% | 76% | 68% | 58% | 50% | 52% |
| Com elixires antes do boss | 60% | 77% | 73% | 69% | 62% | 60% |
| Andares por nível | 2,3 | 2,1 | 1,9 | 2,0 | 2,1 | 1,7 |

- Médias: Abismo 68%, Salão 53%. Força 1,68 e 1,93; XP 3,5 e 3,7.
- `npm run lint` sem erro · `npm test` 277/277 · `npm run build` ok · desenhos dos biomas 1 a 8 sem mudança.
- Navegador, 375 px, salvo parado na escada do 100: botão "Subir ao topo da torre" → "A torre conquistada" com
  a história (nome da principal) e o grupo → cidade com o selo, aviso do Salão e andares até o 100; com a
  conquista já feita, "O topo, de novo." Console sem erros.

## Divergências

- O Avatar dos Deuses ficou com 450 de vida, menos que os outros grandes chefes: com 650, 0% de vitória.
- A tela de vitória põe o foco no começo da história: a folha focava o botão do fim e abria rolada até lá.
- O botão da escada no 100 diz "Subir ao topo da torre", e não "Subir ao andar 101".
- `versao-5.json` traz também `comElixir`: o salvo no meio do andar com um elixir de força bebido.
