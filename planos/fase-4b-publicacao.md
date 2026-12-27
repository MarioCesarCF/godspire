# fase-4b-publicacao — Publicação e instalação como aplicativo

**Estado:** `implementado` e no ar; falta o teste no celular do Mario · 2026-12-09

## Pedido

Publicar o Godspire com HTTPS, para instalar no celular como aplicativo. Pronto quando o jogo abre em
`https://mariocesarcf.github.io/godspire/`, instala no celular do Mario, funciona em modo avião e
recebe sozinho a versão seguinte sem perder o jogo salvo.

**Fora do escopo:** domínio próprio, lojas de aplicativos, conta e nuvem (Fase 6), conversão de jogo
salvo (nasce com a primeira mudança de formato), balanceamento, aparecer no Google.

## Classificação

Natureza: infra · Toca: deploy, configuração do PWA, gravação local, acampamento ·
Dado externo: GitHub · Nível: completo

## Contexto lido

- `vite.config.ts` e `index.html` — manifesto, ícones e service worker prontos, mas para a raiz do
  endereço; no GitHub Pages o jogo fica em `/godspire/`
- `src/ui/gravacao.ts` — usa o banco padrão do `idb-keyval`, com nome genérico
- `docs/GDD.md` §15 — a fase é só a publicação
- `.claude/settings.json` — push pede confirmação; `gh` já aponta para a conta pessoal
- `../liga-cores/sw.js` — ao ativar, apaga todos os caches da origem, inclusive os de outros jogos
- **Referência:** ConectCor, publicado no GitHub Pages da mesma conta

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Hospedagem | GitHub Pages, com repositório público `MarioCesarCF/godspire`. Código, GDD, planos e o e-mail dos commits ficam visíveis |
| Q2 | ConectCor | O `sw.js` dele passa a apagar só os próprios caches, antes de o Godspire ir ao ar |
| Q3 | Quando publicar | A cada push na `main`, se lint, testes e build passarem. Fases 2 a 4 entram na `main`; as próximas seguem em branch |
| Q4 | Jogo salvo entre versões | Depois da publicação, toda mudança de formato converte o jogo antigo. Agora é só regra escrita |
| Q5 | Ajuda para instalar | Uma linha no acampamento, só para quem não instalou: botão no Android, instrução no iPhone. Pedir ao navegador para não apagar o jogo salvo |
| Q6 | Quem encontra | Quem tem o link. Fora dos buscadores até o balanceamento e a cidade |

**Premissas:**
- O endereço não muda depois: o jogo salvo fica preso a ele.
- A versão nova baixa em segundo plano e vale na próxima abertura. Não recarrega a página sozinha,
  para não cortar uma luta.
- O banco local ganha nome próprio. O jogo salvo hoje na rede de casa é de teste e se perde.
- `noindex` vai na página: um `robots.txt` em `/godspire/` seria ignorado pelos buscadores.
- No desenvolvimento o jogo continua na raiz (`localhost:5173/`); só a versão final usa `/godspire/`.
- Os 4 avisos moderados do `npm audit` são de pacotes que só rodam no build e não travam a publicação.
- Nada sai do computador sem autorização na hora: push do ConectCor, criação do repositório e
  primeiro push do Godspire são três pedidos separados.

**Pendências:** nenhuma

## Execução

### ConectCor (outro repositório, commit próprio)
1. [x] `../liga-cores/sw.js` — ao ativar, apagar só caches com o prefixo `conectcor-`

### Preparar o Godspire
2. [x] `vite.config.ts` — caminho `/godspire/` na versão final e no `preview`; manifesto e service
   worker acompanham
3. [x] `index.html` — `noindex` e descrição da página
4. [x] `src/ui/gravacao.ts` — banco com nome próprio e pedido de armazenamento persistente na primeira
   gravação. Recusa do navegador não é erro
5. [x] `src/ui/instalacao.ts` — saber se já está instalado, guardar o convite do Android e reconhecer
   o iPhone
6. [x] `src/ui/main.tsx` — começar a ouvir o convite antes de montar a tela, senão ele se perde
7. [x] `src/ui/Acampamento.tsx` — a linha de instalação (Q5). Sem convite e fora do iPhone, não aparece
8. [-] não foi preciso: `src/ui/estilo.css` — estilo da linha, se os existentes não bastarem

### Publicação
9. [x] `.github/workflows/publicar.yml` — em push na `main`: instalar pelo lockfile, testes, build (já
   inclui o lint) e publicar `dist`. Só as permissões que o Pages exige
10. [x] `README.md` — o que é o jogo, o endereço e como rodar; é a capa do repositório público
11. [x] `CLAUDE.md` — endereço, push na `main` publica, e a regra da Q4
12. [x] `docs/GDD.md` — §15 e a decisão sobre o jogo salvo entre versões

### Ir ao ar (sem arquivo; cada passo com autorização)
Ordem: push do ConectCor → revisar o histórico do Godspire em busca de segredos → `main` avança até a
Fase 4b → criar o repositório público e ligar o Pages pelo workflow → push da `main` → conferir.

## Verificação

- Comandos: `npm run lint` · `npm test` · `npm run build` · `npm run preview` (abre em `/godspire/`)
- Publicação: o workflow termina verde e `curl -I https://mariocesarcf.github.io/godspire/` responde 200
- Roteiro no navegador, celular (375 px) e desktop, no endereço publicado:
  1. Abrir, criar o herói, andar e recarregar: continua de onde parou, sem erro no console.
  2. Conferir que ícones, fontes e manifesto carregam de `/godspire/`.
  3. Cortar a rede e reabrir: o jogo abre.
  4. Abrir o ConectCor e voltar: o Godspire ainda abre sem rede.
  5. Publicar uma mudança pequena: aparece na reabertura, com o jogo salvo intacto.
- No celular do Mario: instalar pela linha do acampamento, abrir pelo ícone em tela cheia e em pé,
  jogar em modo avião. A linha some depois de instalado.

## Revisão

- Nenhum segredo, caminho de trabalho ou dado do STAR no histórico que vai a público.
- A versão publicada não tem o botão de pular a espera.
- O workflow não publica se um teste falhar.
- O ícone não fica cortado no formato redondo do Android.

## Divergências do plano

- `src/ui/Instalar.tsx`: a linha de instalação virou componente próprio. No iPhone ela aparece também
  na criação do herói, porque lá o aplicativo instalado não recebe o jogo salvo no navegador.
  Desde 27/12/2026, o botão do Android também aparece nessa tela.
- `public/icone-mascara-512.png`: ícone com folga, para o formato redondo do Android não cortar a torre.
- `.claude/launch.json`: servidor `godspire-final`, que serve a versão final em `/godspire/`.

## Resultado da verificação local

- Lint, 116 testes e build passam. A versão final não tem o botão de pular a espera.
- Na versão final, em 375 px: caminhos, fontes e service worker em `/godspire/`; banco `godspire`;
  versão nova na segunda abertura com o jogo salvo intacto; abre e joga com o servidor desligado.
- Botão do Android e instrução do iPhone conferidos com eventos simulados, não em aparelho.

## Resultado no endereço publicado

- Workflow verde no primeiro push da `main`; a página responde 200.
- Em 375 px: criar o herói, andar e reabrir continua de onde parou, sem erro no console. Ícones e
  manifesto carregam de `/godspire/`.
- Depois de abrir o ConectCor, o cache e o jogo salvo do Godspire continuam lá.
- Falta, no celular: instalar, modo avião e receber uma versão nova.
