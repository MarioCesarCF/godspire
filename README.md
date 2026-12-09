# Godspire: Desafio dos Deuses

RPG de torre para celular, em português. Você cria um herói, monta um grupo de até 5 aventureiros e
sobe uma torre de 100 andares: explora cada andar à luz da tocha e assiste aos combates, que correm
sozinhos na ordem de ataque que você preparou.

**Jogar:** https://mariocesarcf.github.io/godspire/

Feito para o celular em pé. Dá para instalar como aplicativo e jogar sem internet. O jogo salvo fica
só no seu aparelho.

Em desenvolvimento: há inimigos de um só bioma, e os números ainda vão mudar.

## Rodar no computador

Precisa do Node 22.

```bash
npm ci
npm run dev       # http://localhost:5173, aberto também na rede local
npm test
npm run build     # checa os tipos e gera dist/
npm run preview   # serve a versão final em /godspire/
```

## Por dentro

- `src/engine`: as regras do jogo em TypeScript puro. Com a mesma semente, o resultado é sempre o mesmo.
- `src/ui`: a interface, em React.
- `docs/GDD.md`: as decisões de design.
- `planos/`: o plano de cada fase.
