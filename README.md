# Godspire: Desafio dos Deuses

RPG de torre para celular, em português. Você cria um herói, monta um grupo de até 5 aventureiros e
sobe uma torre de 100 andares: explora cada andar à luz da tocha e assiste aos combates, que correm
sozinhos na ordem de ataque que você preparou.

**Jogar:** https://mariocesarcf.github.io/godspire/

Feito para o celular em pé. Dá para instalar como aplicativo e jogar sem internet. O jogo salvo fica
só no seu aparelho.

Em desenvolvimento: há 4 dos 10 biomas, e os números ainda vão mudar.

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
- `scripts/montar-arte.py`: monta os desenhos de `src/ui/arte`.
- `scripts/montar-icone.py`: monta os ícones de `public/`.
- `scripts/montar-som.py`: monta as músicas e os efeitos de `src/ui/som`.
- `docs/GDD.md`: as decisões de design.
- `planos/`: o plano de cada fase.

## Arte

Feita a partir dos [tiles do Dungeon Crawl Stone Soup](https://github.com/crawl/tiles), em domínio
público (CC0).

## Som

Músicas e efeitos em domínio público (CC0), do OpenGameArt, recortados por `scripts/montar-som.py`:

- Efeitos: [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx), de rubberduck, e
  [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack), de artisticdude. Os de nível, descanso,
  derrota e parte do da chave são próprios.
- Passos: [Fantozzi's Footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone), de Fantozzi.
- Cidade: [The Old Tower Inn](https://opengameart.org/content/medieval-the-old-tower-inn),
  [The Bard's Tale](https://opengameart.org/content/medieval-the-bards-tale),
  [Minstrel Dance](https://opengameart.org/content/medieval-minstrel-dance),
  [King's Feast](https://opengameart.org/content/medieval-kings-feast) e
  [Market Day](https://opengameart.org/content/medieval-market-day), de RandomMind.
- Luta e vitória:
  [Battle](https://opengameart.org/content/medieval-battle) e
  [Victory Theme](https://opengameart.org/content/medieval-victory-theme), de RandomMind.
- Torre: [Dungeon Ambience](https://opengameart.org/content/dungeon-ambience), de yd.
- Guardião da escada: [Battle Theme A](https://opengameart.org/content/battle-theme-a), de cynicmusic.
