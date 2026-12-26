# primeira-pessoa — Protótipo da exploração em primeira pessoa

**Estado:** visão aprovada, andares novos e cartas nos cantos feitos · 26/12/2026 · branch `primeira-pessoa`

## Pedido

Exploração em primeira pessoa, no estilo do Arcana (SNES). Esta etapa é só a visão, para decidir jogando: 5
personagens, andares, luta, dificuldade e jogo salvo como estão.

## Decisões do protótipo

| Assunto | Como está |
|---|---|
| Desenho | Um raio por coluna num canvas com metade da resolução (`src/ui/visao.ts`), sem motor de jogo |
| Controle | ↑ e ↓ andam (segurar segue andando); os lados viram 90° por toque, em 200 ms |
| Direção do olhar | Só na tela (`src/ui/olhar.ts`): não entra no salvo nem nas regras |
| Alcance da vista | Raio da tocha + 2,5 casas, escurecendo. Só o desenho: o que é revelado e notado não mudou |
| Quem está fora da vista | Minimapa sempre visível e a borda vermelha do lado de onde o inimigo vem (até 4 casas) |
| Vista de cima | Abre ao tocar no minimapa; o tempo para enquanto está aberta |

## O que decidir jogando

1. É gostoso andar, e dá para se localizar?
2. Inimigos em tempo real funcionam sem ver as costas? Virar custa tempo na fuga (andar 51 em diante).
3. As salas de 4 a 6 casas parecem vazias? Os corredores agradam mais?
4. Roda liso no aparelho?

## Próximas etapas

Feito em 26/12: andares com mais corredores e salas menores (GDD §5); luta
com inimigos no centro e cartas nos cantos. Falta: grupo de 4 (limite,
jogos salvos e balanceamento); arte e som. Medido em 26/12: com 4, reduzir a força dos inimigos em ~15% devolve
perto da dificuldade de hoje até o andar 75.
