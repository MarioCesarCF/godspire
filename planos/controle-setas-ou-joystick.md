# controle-setas-ou-joystick — Joystick fixo ou quatro setas na faixa

**Estado:** `verificado` · 20/12/2026

## Pedido

O joystick flutuante da faixa (o anel vai para onde o dedo encosta) e o deslizar/tocar no mapa não estão bons.
Testar duas opções na faixa da torre, **joystick fixo no meio da área** e **quatro setas que é preciso tocar
para andar**, e deixar só a que dá mais controle. Pronto quando sobra um único controle, verificado no celular.

## Classificação

Natureza: feature (controle) · Toca: `Joystick.tsx`, `Mapa.tsx`, `Torre.tsx`, `gesto.ts`, `estilo.css`,
`docs/GDD.md` · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/GDD.md §5`: controle, joystick, ritmo do passo, faixa de controle
- `src/ui/Joystick.tsx`: anel flutuante na metade direita da faixa
- `src/ui/gesto.ts`: `passosDoGesto`, `destinoDoGesto`, `FOLGA`, `ALCANCE`
- `src/ui/Mapa.tsx`: deslizar com joystick flutuante, clique num destino, setas do teclado
- `src/ui/Torre.tsx`: `deslizar` / `esperandoSoltar`, e o efeito que dá um passo por vez enquanto há `passos`
- **Referência:** o `Joystick` atual, com os mesmos eventos de ponteiro e o mesmo `deslizar`

## Decisões

Tomadas pela sessão (filha, sem o usuário na conversa) e mostradas a ele no fim.

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Segurar repete o passo? | Sim: segurar anda uma casa a cada `PASSO_MS` (o laço de `Torre.tsx` já faz isso); um toque curto anda uma casa |
| Q2 | Deslizar e tocar no mapa continuam? | Saem os dois: andar só pela faixa. O pedido diz "precisa clicar nelas para andar", e o mapa fica livre para olhar. Setas do teclado continuam no desktop |
| Q3 | Joystick fixo | Centro fixo no meio da metade direita; encostar em qualquer ponto dela conta a direção do dedo em relação a esse centro (não ao ponto do toque). Zona morta `FOLGA`; a bolinha segue o dedo até `ALCANCE` |
| Q4 | Quatro setas | Cruz de botões no meio da metade direita. Só um rumo por vez; deslizar o dedo de uma seta para outra troca o rumo sem soltar |
| Q5 | Interrupção (luta, baú, convite) | Igual a hoje: soltar e tocar de novo |
| Q6 | Na luta | O controle escolhido aparece apagado, como o joystick hoje |

**Premissas:** as duas opções ficaram lado a lado só durante o teste, escolhidas por `?controle=`; o código da
perdedora saiu antes do commit, junto com o que só o deslizar usava (`passosDoGesto`, `seguirDedo`,
`destinoDoGesto` e seus testes).

**Pendências:** nenhuma

## Execução

1. [x] `src/ui/Joystick.tsx`: joystick com centro fixo; cruz de setas (só no teste)
2. [x] `src/ui/Torre.tsx`: faixa com o controle; o mapa sem deslizar nem toque
3. [x] `src/ui/Mapa.tsx`: tirar o deslizar, o joystick flutuante e o clique num destino; manter o teclado
4. [x] `src/ui/estilo.css`: aparência do controle escolhido
5. [x] Teste no navegador (375 px): precisão, passo a passo numa passagem estreita, repetir ao segurar; escolher
6. [x] `src/ui/Joystick.tsx`, `src/ui/estilo.css`, `src/ui/gesto.ts`: tirar a opção perdedora e o que sobrou sem uso
7. [x] `docs/GDD.md`: §5 controle com a decisão e o motivo

## Resultado do teste (navegador, 375×812, ponteiros de toque simulados)

| Caso | Joystick fixo | Quatro setas |
|---|---|---|
| Toque curto | 1 casa | 1 casa |
| Segurar 1 s | 4 casas, para ao soltar | 4 casas, para ao soltar |
| Dedo 20° fora do eixo | um rumo | um rumo (a seta inteira vale) |
| Dedo 22°+ fora do eixo | dois rumos: entra em abertura lateral | um rumo |
| Subir rente à parede, polegar 25° torto, com passagem ao lado | puxado para a passagem (25,20→22,20) | subiu reto e parou na parede (25,18) |
| Entrar numa passagem de uma casa | sozinho, com o dedo na diagonal | com toques, ou trocando de seta sem soltar (↑ depois ←: 25,20→24,20) |
| Meio do controle | zona morta de 12 px, invisível | o meio da cruz, visível |

**Escolha:** setas. Fazem o que o dedo pede, sem leitura de ângulo, e o alvo é visível; o joystick acerta a
passagem sozinho, mas pelo mesmo motivo erra quando o jogador quer seguir reto. Capturas na pasta de notas da
sessão: `controle-joystick-fixo.jpg`, `controle-setas.jpg`.

## Verificação

- Comandos: `npm run lint` · `npm run build` · `npm test`
- Roteiro manual: 1. celular (375 px): toque curto anda uma casa; segurar anda seguido e para ao soltar;
  entrar numa porta de uma casa sem passar dela; trocar de rumo sem soltar; tocar/deslizar no mapa não anda.
  2. desktop: o mesmo com o mouse; setas do teclado andam.
