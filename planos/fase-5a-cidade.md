# fase-5a-cidade — Taverna, casa e loja de itens

**Estado:** `verificado, publicado` · 2026-12-09

## Pedido

Dar uso ao ouro e um jeito de montar o grupo fora da torre: contratar na taverna, guardar gente na
casa e comprar itens. Pronto quando dá para juntar ouro, contratar o 4º membro e entrar no andar 5 com
ele, e quando o jogo salvo da versão publicada continua de onde parou depois da atualização.

**Fora do escopo:** equipamento, melhorias do Ferreiro e venda de itens (Fase 5b), compra de
habilidades, classes avançadas, cidade ilustrada, novo balanceamento das lutas.

## Classificação

Natureza: feature · Toca: motor, dados de balanceamento, telas, formato do jogo salvo ·
Dado externo: nenhum · Nível: completo

## Contexto lido

- `docs/GDD.md` §3, §4, §7, §10, §12, §14 — taverna, casa, prazo de 24 h e o salto de 3 para 4 membros
- `src/engine/jogo.ts` — reserva sem limite e grátis; durante a incursão, o inventário do jogo fica
  parado e é trocado pelo da incursão na volta
- `src/engine/eventos.ts` — sorteio de aventureiro com raridade, a reaproveitar na taverna
- `src/ui/Retrato.tsx` — a barba do mago é fixa; a dos outros depende do rosto
- `npm run simular` — com 4 membros o andar 3 vai de 73% para 100%; com 3, o andar 5 fica em 1%. Um
  andar completo rende 51 de ouro no 1, 140 no 5 e 267 no 10
- **Referência:** `src/engine/jogo.ts` (estado + ação → estado novo) e `src/ui/Acampamento.tsx`

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Tamanho | Dividir. 5a: taverna, casa e loja de itens. 5b: equipamento, Ferreiro e venda |
| Q2 | Taverna | 4 aventureiros no nível do recorde, com as raridades da torre (60/28/10/2). Preço em andares de ouro: Comum 3, Raro 6, Épico 15, Lendário 40 |
| Q3 | Renovação | Só se o grupo venceu ao menos uma luta na incursão. O pergaminho grátis continua. 1 vaga para reservar alguém da lista |
| Q4 | Casa | Comprada por 3 andares de ouro, com 3 lugares; ampliações de 2 em 2 até 9. Sem lugar, a pessoa espera 24 h na taverna, volta de graça e depois some |
| Q5 | Loja | Em andares de ouro: poção de vida 0,2; pergaminho 0,4; poção de reviver 0,6. Estoque sem limite |
| Q6 | Limite por incursão | 5 poções de vida, 2 de reviver, 2 pergaminhos. O excesso fica na cidade sozinho; o achado na torre não conta |
| Q7 | Tela | Abas embaixo: Grupo, Taverna, Loja e Casa. O botão de entrar na torre fica sempre visível |
| Q8 | Rosto e nome | Rostos e nomes marcados como masculinos ou femininos, sorteados juntos |

**Premissas:**
- "Andar de ouro" é o ouro médio de um andar completo no recorde do jogador. Fica nos dados e é
  conferido pelo simulador.
- O preço de quem está na taverna é fixado quando a pessoa aparece; reservar segura pessoa e preço.
- As ampliações da casa custam mais a cada vez; os valores saem do simulador.
- Contratar exige vaga no grupo ou na casa. Quem sai do grupo vai para a casa; sem lugar, para a
  espera de 24 h. Vale também para o caído que não coube e o trocado na torre.
- As 24 h usam o relógio do aparelho. O prazo só é cobrado na cidade: quem venceu durante uma
  incursão some na volta.
- A cidade funciona durante a espera da derrota.
- Aventureiros garantidos nos andares 4 e 9 continuam.
- Conversão do jogo salvo: quem tem gente na reserva ganha a casa com lugar para todos. Vale no meio
  de um andar. Salvo ilegível ou de versão mais nova que o app não é apagado: a tela avisa.
- Na conversão, auxiliares com rosto que não combina com o nome trocam de rosto. O principal não muda.
- Só vai para a `main`, e ao ar, com autorização.

**Pendências:** retorno do Mario sobre o teste no celular (Fase 4b) — não bloqueia

## Execução

### Dados
1. [x] `src/engine/dados/balanceamento.ts` — ouro médio por andar, preços (Q2, Q4, Q5), lugares da casa,
   prazo de 24 h, limites por incursão (Q6) e tamanho da lista da taverna
2. [x] `src/engine/dados/aventureiros.ts` — nomes separados em masculinos e femininos
3. [x] `src/engine/dados/classes.ts` — quais rostos são de cada um. Os rostos com barba (1º e 4º) ficam
   masculinos, para não mudar quem já foi criado

### Motor
4. [x] `src/engine/types.ts` — casa, taverna (lista, reservado, esperando) no `EstadoJogo`; lutas
   vencidas no `EstadoIncursao`, porque `resolvidos` zera a cada andar
5. [x] `src/engine/aventureiros.ts` — sorteio de aventureiro, saindo de `eventos.ts`, com rosto e nome
   combinando; usado pela torre e pela taverna
6. [x] `src/engine/eventos.ts` — usar o sorteio comum
7. [x] `src/engine/incursao.ts` — contar lutas vencidas
8. [x] `src/engine/cidade.ts` — contratar, reservar, renovar a lista, comprar item, comprar e ampliar a
   casa, cobrar o prazo e decidir para onde vai quem sai do grupo. Hora e semente por parâmetro
9. [x] `src/engine/jogo.ts` — jogo novo já com a lista da taverna; na entrada, separar o que vai do que
   fica; na volta, somar os dois, acolher quem chegou e renovar a lista
10. [x] `src/engine/conversao.ts` — versão 1 para 2. No meio de um andar, zerar o inventário parado do
    jogo: hoje ele é uma cópia, e somado na volta duplicaria ouro e itens
11. [x] `scripts/simular.ts` — em que andar cada compra cabe no bolso, sem repetir andares

### Testes
12. [x] `src/engine/cidade.test.ts` — sem ouro, sem vaga, reserva que resiste à renovação, prazo
    vencido e no limite, casa cheia
13. [x] `src/engine/jogo.test.ts` — limite por incursão sem perder nem duplicar itens; lista renova só
    com vitória
14. [x] `src/engine/conversao.test.ts` — salvos reais da versão 1: na cidade, no meio de um andar, com
    incursão terminada, com reserva e com versão desconhecida
15. [x] `src/engine/eventos.test.ts` — nome e rosto sempre combinam

### Telas
16. [x] `src/ui/gravacao.ts` — converter ao carregar e só gravar por cima depois de converter inteiro
17. [x] `src/ui/App.tsx` — avisos de salvo ilegível, sem apagar; trocar o acampamento pela cidade
18. [x] `src/ui/Retrato.tsx` — barba só nos rostos masculinos, inclusive no mago
19. [x] `src/ui/Cidade.tsx` — cabeçalho com ouro, abas, espera da derrota e entrada na torre
20. [x] `src/ui/Acampamento.tsx` — vira a aba Grupo; escolha do andar continua nela. Renomear para
    `src/ui/Grupo.tsx`
21. [x] `src/ui/Taverna.tsx` — lista com classe, raridade, nível, habilidades e preço; reservar; quem
    espera, com o tempo que falta
22. [x] `src/ui/Loja.tsx` — itens, quanto já tem e o limite que leva
23. [x] `src/ui/Casa.tsx` — comprar, ampliar e chamar de volta
24. [x] `src/ui/FolhasDaTorre.tsx` — no convite com grupo cheio, dizer para onde vai quem sai
25. [x] `src/ui/Torre.tsx` — no fim da incursão, textos de cidade no lugar de acampamento
26. [x] `src/ui/estilo.css` — abas e as três telas novas

### Documentos
27. [x] `docs/GDD.md` — §3, §4, §10, §14 e §15: regras novas e a divisão em 5a e 5b
28. [x] `CLAUDE.md` — a conversão do jogo salvo mora em `src/engine/conversao.ts`

## Divergências

- **Comum custa 2 andares de ouro, não 3 (Q2).** Com 3, sem repetir andares, o primeiro só cabia no
  bolso ao chegar ao andar 7. Com 2, cabe ao fim do andar 4 (294 de 303 juntados), no limite da meta.
  Raro, Épico, Lendário e casa ficaram como decidido. O Raro não cabe no 1º bioma sem repetir andares.
- **Ampliações da casa:** 5, 8 e 12 andares de ouro, por julgamento: o simulador só confirmou que nada
  disso cabe cedo demais.
- **`src/ui/SalvoComProblema.tsx`, fora da lista:** o aviso virou tela própria, para ninguém criar um
  herói por cima do salvo sem perceber.

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run simular`
- Economia no simulador: sem repetir andares, o primeiro Comum cabe no bolso entre o fim do andar 3 e o
  do 4; um Lendário não cabe antes do andar 10
- Roteiro manual, celular (375 px):
  1. Abrir com um jogo salvo da versão publicada, na cidade e no meio de um andar: nada se perde.
  2. Contratar com e sem ouro, e com o grupo cheio.
  3. Reservar alguém, vencer uma luta, voltar: a lista muda e o reservado fica.
  4. Entrar e sair sem lutar: a lista não muda.
  5. Sem casa, tirar alguém do grupo: aparece esperando na taverna e volta de graça.
  6. Comprar a casa, ampliar e chamar alguém de volta.
  7. Comprar mais itens que o limite, entrar e conferir a mochila; voltar e conferir o total.
- Roteiro manual, desktop: as abas ficam dentro da coluna

## Revisão

- Nenhum caminho perde personagem sem o jogador ver o prazo antes.
- Ouro e itens somam o mesmo antes e depois de entrar e sair da torre.
- A conversão é testada com salvos gerados pela versão publicada (`68c4f6a`), não montados à mão.
- Preços e limites só nos dados; a tela lê, não repete.
