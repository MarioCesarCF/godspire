# fase-3-exploracao — Mapa, eventos e incursão

**Estado:** `verificado` · 2026-12-09

## Pedido

Andar jogável do começo ao fim no motor: gerar o mapa, revelar com a tocha, encontrar eventos,
lutar com PV e PM que se gastam, vencer o boss e subir. Cobre o 1º bioma (andares 1 a 10).
Pronto quando o simulador joga andares inteiros dentro da dificuldade alvo (Q5) e imprime o mapa.

**Fora do escopo:** elementos e os outros 9 biomas (Fase 3b), tela e gravação (Fase 4), taverna,
casa, loja e equipamento (Fase 5).

## Classificação

Natureza: feature · Toca: motor, dados, simulador · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md` §3 a §7, §9, §10, §14 — grupo, morte, exploração, PER/SOR, raridade, pendências
- `src/engine/combate.ts` — todos entram com PV e PM cheios; a ordem de ação sai só da AGI
- `src/engine/xp.ts` — ganho, limite por andar e perda já prontos
- `scripts/simular.ts` — mede lutas isoladas, não andares
- **Referência:** `src/engine/xp.ts` (funções puras que devolvem estado novo) e
  `src/engine/dados/balanceamento.ts` (números)

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Escopo | 1º bioma completo. Elementos e demais biomas na Fase 3b; tela na Fase 4 |
| Q2 | Formato | Grade 32×32, 8 a 12 salas e corredores. Escolhe casa revelada; o grupo anda e para ao revelar algo |
| Q3 | Repetir andar | Mapa novo a cada incursão, com boss de novo. Da cidade, vai direto a qualquer andar já pisado |
| Q4 | Inimigos | Parados e visíveis ao iluminar. Emboscadas escondidas, detectadas por PER |
| Q5 | Recuperação | 25% do PV e PM após vitória + 1 descanso por andar, uso único, recupera tudo. Alvo: 60–70% de completar o andar inteiro com nível = andar |
| Q6 | Tamanho do grupo | Torre não escala. Calibrada para 3 (andares 1–4), 4 (5–9) e 5 (10+) |
| Q7 | Raridade | Multiplicadores 1,00 / 1,05 / 1,10 / 1,20. Alvo: Comuns 2 níveis acima ≈ Épicos |
| Q8 | Baús | Ouro, poção de vida, poção de reviver e pergaminho de retorno. SOR melhora o conteúdo |
| Q9 | Reviver e XP | Reviver evita a perda. Aplicada a quem segue caído ao subir ou sair; grupo todo caído, na hora |
| Q10 | Utilitárias | Batedor: raio da tocha. Luz Arcana: portas secretas. Desarmar: anula armadilha detectada. Cozinhar: recuperação de 35%. Ferreiro: +10% DEF na luta após o descanso |

**Premissas:**
- PER: um teste por segredo, quando a tocha o alcança, com o maior valor do grupo.
- Cada evento tem semente própria, derivada da incursão, do andar e do evento. A ordem em que o
  jogador explora não muda o conteúdo, e recarregar não dá outra chance.
- Armadilha tira PV, mas nunca derruba. Emboscada não detectada: os inimigos agem primeiro.
- Aventureiro perdido entra se houver vaga; com o grupo cheio, o jogador troca ou recusa.
- O estado da incursão é só dados (serializável em JSON).
- Entrada, boss, descanso e saída são sempre alcançáveis sem achar porta secreta.
- Não há fuga de luta. Empate conta como recuo: o grupo volta à casa anterior com o PV e PM que
  sobrou, e os inimigos ficam cheios.
- Caído não luta, não recebe a recuperação nem é revivido pelo descanso. Ao subir, o auxiliar caído
  vai para a cidade. O principal nunca sai: segue caído até ser revivido, e cada queda custa XP uma
  só vez.

**Pendências:** nenhuma

## Execução

1. [x] `src/engine/types.ts` — mapa, segredo, evento, inventário, membro da incursão (personagem +
   PV/PM atuais) e estado da incursão; PV/PM atuais opcionais na ficha de combate
2. [x] `src/engine/dados/balanceamento.ts` — raridades da Q7; mapa, tocha, PER, recuperação,
   armadilha, baús, utilitárias e tamanho esperado do grupo por faixa
3. [x] `src/engine/rng.ts` — derivar semente a partir de incursão, andar e evento
4. [x] `src/engine/combate.ts` — entrar com PV/PM gastos, caído fora da luta e emboscada (inimigos
   primeiro). Sem esses campos, o log continua igual
5. [x] `src/engine/dados/encontros.ts` — grupos de inimigos do 1º bioma por andar, emboscadas, boss
   e o grande chefe do andar 10
6. [x] `src/engine/dados/inimigos.ts` — inimigos que faltam no bioma; comuns mais leves
7. [x] `src/engine/mapa.ts` — gerar salas, corredores, portas secretas e posição dos eventos
8. [x] `src/engine/exploracao.ts` — área iluminada, caminho por casas reveladas e parada ao revelar
9. [x] `src/engine/eventos.ts` — baú, armadilha, porta secreta, descanso e aventureiro perdido
10. [x] `src/engine/incursao.ts` — iniciar num andar, aplicar a ação do jogador e devolver estado
    novo + acontecimentos; lutas, XP, consumíveis, chave, subir, sair e derrota
11. [x] `src/engine/mapa.test.ts` — em muitas sementes: 8 a 12 salas, pontos essenciais alcançáveis,
    mesma semente e mesmo mapa
12. [x] `src/engine/exploracao.test.ts` — não anda por casa não revelada; para ao revelar; Batedor
    aumenta o raio
13. [x] `src/engine/eventos.test.ts` — SOR e PER mudam as chances; armadilha não derruba; cada
    utilitária tem efeito
14. [x] `src/engine/incursao.test.ts` — recuperação, reviver, perda de XP nos três casos da Q9, chave,
    grupo cheio, e estado que passa por JSON e continua igual
15. [x] `src/engine/combate.test.ts` — PV/PM gastos, caído fora e emboscada
16. [x] `scripts/simular.ts` — jogador automático que explora o andar; mede andar inteiro, duração,
    XP e nível por andar; opção que imprime o mapa
17. [x] `src/engine/personagem.test.ts` — valores esperados com os multiplicadores da Q7
18. [x] `docs/GDD.md` — números que a calibração mudar

Arquivos a mais que o planejado: `src/engine/dados/aventureiros.ts` (nomes e peso das raridades),
`src/engine/cenario-teste.ts` (apoio dos testes) e `scripts/jogador-automatico.ts` (separado do
simulador pelo tamanho).

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test` · `npm run simular`
- O simulador confere, com grupo no tamanho esperado: andar inteiro em 60–70% nos andares 1, 5 e 10;
  Comuns com nível +2 próximos de Épicos
- Roteiro manual: ler 3 mapas impressos e conferir se parecem andares de verdade

## Resultado

Simulador, 300 andares por cenário, grupo esperado com nível = andar, chegando cheio e sem itens:

| Andar | Personagens | Completa o andar | Vence o boss ao chegar nele |
|---|---|---|---|
| 1 | 3 | 61,7% | 68,0% |
| 3 | 3 | 71,3% | 72,5% |
| 5 | 4 | 67,3% | 74,8% |
| 7 | 4 | 64,0% | 72,2% |
| 9 | 4 | 70,0% | 79,5% |
| 10 | 5 | 68,3% | 76,5% |

Comuns com nível +2 ficaram acima dos Épicos no 1º bioma (andar 10: 96% e 82%) e próximos no andar
20 (86% e 91%). O motor deu o mesmo log da Fase 2 em 2000 lutas com PV e PM cheios.

## Revisão

- Nenhum número de balanceamento fora de `src/engine/dados/`; motor sem `Math.random()` e `Date.now()`.
- Luta com PV e PM cheios e sem emboscada dá o mesmo log da Fase 2 (comparar com `d93499d`).
- O jogador automático só usa o que está revelado, sem ler o mapa escondido.
