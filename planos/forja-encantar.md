# forja-encantar — Encantamentos de peças na Forja

**Estado:** `verificado` · 2026-12-21
<estados: em grill → planejado → implementado → verificado>

## Pedido

A partir do andar 50 (recorde), a Forja deixa **encantar** uma peça: sorteia, com semente, um bônus de
atributo e, só na arma, às vezes dano elemental. Pode re-rolar (substitui). Convive com o +N (melhorar até +5).
Pronto = engine testada, salvo da v12 converte para a v13, UI testada no navegador, GDD atualizado.

## Classificação

Natureza: feature · Toca: engine (equipamento, cidade, combate, conversão), dados, UI Forja/Pecas, GDD ·
Dado externo: nenhum · Nível: **completo** (muda `EstadoJogo`, formato do salvo é difícil de desfazer).

## Contexto lido

- `src/engine/equipamento.ts` — `atributosDaPeca` soma tipo × fator(raridade+melhoria) × nível; `precoDaMelhoria` em andares de ouro no nível da peça.
- `src/engine/cidade.ts` §melhorarPeca/venderPeca — achar a peça guardada ou com dono; `pagar` lança "Falta ouro".
- `src/engine/personagem.ts` — `atributosComPecas` e `fichaDeCombate` (daqui o elemento da arma entra na luta).
- `src/engine/combate.ts` §aplicarDano — `reacaoAo`/`multiplicadorDe` já tratam fraqueza e resistência a `Elemento`.
- `src/engine/types.ts` — `Elemento` = fogo, gelo, raio, luz, veneno (todos já existem); `Peca.melhoria`.
- `src/engine/conversao.ts` — cadeia `daVersaoN`; `mudarTodos` cobre grupo, casa, taverna e torre.
- `src/ui/Forja.tsx`, `src/ui/Pecas.tsx`, `src/ui/descricoes.ts` — detalhe da peça, confirmação de venda, `nomeDaPeca`.
- Liberação por andar: a Loja e os preços usam `jogo.recorde`; não há outra trava na Forja.
- **Referência:** `melhorarPeca` + o botão "Melhorar por N" da Forja; `daVersao9` (mexe em `Peca` em todos os lugares).

## Decisões

Sem o usuário na conversa (sessão filha): decidi pela recomendação; quem revisar contesta aqui.

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Libera quando? | `jogo.recorde >= 50` (`ENCANTAMENTO.andarMinimo`). Abaixo, a Forja mostra a dica "a partir do andar 50"; o engine também recusa. |
| Q2 | Custo e moeda | Ouro, em andares de ouro no nível da peça (como a melhoria): comum 0,5 · raro 0,8 · épico 1,2 · lendário 2. Re-rolar custa 1,5× isso. |
| Q3 | Re-rolar? | Sim, quantas vezes quiser, pagando. O novo **substitui** o anterior sem desfazer; a UI confirma antes de substituir. |
| Q4 | Quantos por peça | 1. Peça sem encantamento: botão "Encantar"; com: "Re-rolar". |
| Q5 | Aleatoriedade | `criarRng(derivarSemente(peca.id, 'encantamento', rolagens))`; `rolagens` fica gravado na peça (cada re-roll é outro sorteio, reproduzível). Nunca `Math.random`. |
| Q6 | O que sai | Arma: 30% elemental, 70% atributo. Armadura: sempre atributo. Atributo sorteado entre os que servem ao tipo (arma física: atq, agi, sor, per; mágica: atm, pm, agi, sor, per; armadura: pv, def, defm, agi, per). |
| Q7 | Valor do atributo | `base[atributo] × (1 + 0,1·(nível−1)) × fatorRaridade × sorte[0,8; 1,2]`, uma casa decimal (PV inteiro). Bases e faixa em `ENCANTAMENTO`. |
| Q8 | Dano elemental | Elemento sorteado entre os 5. Cada golpe com dano da portadora causa um extra = fração (10–30% por raridade, sorteada) do dano do golpe, com a reação normal do elemento (×1,5 na fraqueza, ×0,5 na resistência). Veneno só dano, sem DoT. |
| Q9 | Interação com +N | Independentes: melhorar não muda o encantamento e re-rolar não zera o +N. |
| Q10 | Venda | Preço da venda não muda. Peça encantada conta como "valiosa": a venda confirma e avisa que o encantamento não é devolvido. Não existe desmonte no jogo. |
| Q11 | Formato do salvo | `Peca.encantamento: Encantamento \| null` + `rolagens`; `VERSAO_JOGO` 12→13, `daVersao12` põe `null` em toda peça. |
| Q12 | UI | Nome ganha ✦ se encantada; detalhe da peça lista o encantamento e mostra "Encantar por N"/"Re-rolar por N"; confirmação ao substituir; Forja sem andar 50 mostra uma linha de dica. |

**Premissas:** armadura nunca recebe elemento; o extra elemental não crita nem esquiva à parte (herda o golpe); o
bônus de atributo entra em `atributosDaPeca` e vale em tudo que já lê peças.

**Pendências:** nenhuma. Outras branches podem também subir `VERSAO_JOGO` para 13: quem mesclar renumera.

## Execução

1. [x] `src/engine/salvos-teste/versao-12.json` — salvo gravado pelo motor da v12 (antes de qualquer mudança).
2. [x] `src/engine/types.ts` — `Encantamento` (atributo | elemento), `Peca.encantamento`, `FichaCombatente.elementoArma`.
3. [x] `src/engine/dados/balanceamento.ts` — `ENCANTAMENTO` (andar, preços, bases, faixas, fração elemental, chance).
4. [x] `src/engine/equipamento.ts` — `sortearEncantamento`, `precoDeEncantar`, soma do atributo em `atributosDaPeca`.
5. [x] `src/engine/cidade.ts` — `encantarPeca` (trava de andar, ouro, guardada ou com dono).
6. [x] `src/engine/personagem.ts` + `src/engine/combate.ts` — `elementoArma` na ficha e o extra em `aplicarDano`.
7. [x] `src/engine/jogo.ts` + `src/engine/conversao.ts` — v13 e `daVersao12`.
8. [x] `src/ui/Forja.tsx`, `src/ui/Pecas.tsx`, `src/ui/descricoes.ts`, `src/ui/estilo.css` — botões, ficha, confirmação.
9. [x] Testes: `equipamento.test.ts`, `cidade.test.ts`, `combate.test.ts`, `conversao.test.ts`.
10. [x] `docs/GDD.md` — seção de equipamento/Forja.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual (preview): 1. celular 375px, jogo com recorde 50 e ouro: Forja → tocar peça → Encantar → ver bônus; re-rolar com confirmação. 2. recorde <50: dica sem botão. 3. desktop: o mesmo. 4. vender peça encantada confirma.

## Revisão

- Conferir `daVersao12` cobrindo grupo, casa, taverna, torre (grupo, naCidade, convite) e `pecas` da cidade e da incursão.
- Conferir que `atributosDaPeca` com `encantamento: null` dá o mesmo de antes (salvos antigos).
