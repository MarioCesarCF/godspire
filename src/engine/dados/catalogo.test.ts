import { describe, expect, it } from 'vitest';
import { AVANCADAS, avancadasDe } from './avancadas';
import { ATAQUE_BASICO, AVANCADA } from './balanceamento';
import { CLASSES } from './classes';
import type { Bioma, ClasseId } from '../types';
import { ANDARES_POR_BIOMA, BIOMAS, biomaDoAndar, fatorDeXp } from './biomas';
import { ENCONTROS } from './encontros';
import { HABILIDADES, IDS_DE_INIMIGOS, habilidade } from './habilidades';
import { INIMIGOS, inimigo, xpDoInimigo } from './inimigos';

const tipos = (ids: string[]) => ids.map((id) => HABILIDADES[id]?.tipo);

describe('catálogo', () => {
  it.each(Object.entries(CLASSES))('%s tem 2 iniciais ativas e 5 + 2 + 1 sorteáveis', (_id, classe) => {
    expect(tipos(classe.habilidadesIniciais)).toEqual(['ativa', 'ativa']);
    const sorteaveis = tipos(classe.habilidadesSorteaveis);
    const contar = (tipo: string) => sorteaveis.filter((t) => t === tipo).length;
    expect([contar('ativa'), contar('passiva'), contar('utilitaria')]).toEqual([5, 2, 1]);
  });

  it('cada classe base tem duas avançadas, com uma habilidade para cada nível', () => {
    for (const id of Object.keys(CLASSES) as ClasseId[]) expect(avancadasDe(id)).toHaveLength(2);
    for (const { habilidades } of Object.values(AVANCADAS)) {
      expect(habilidades).toHaveLength(AVANCADA.niveis.length);
    }
  });

  it('cada uma das 100 habilidades de classe está em uma só classe', () => {
    const usadas = [
      ...Object.values(CLASSES).flatMap((c) => [...c.habilidadesIniciais, ...c.habilidadesSorteaveis]),
      ...Object.values(AVANCADAS).flatMap((c) => c.habilidades),
    ];
    const catalogo = Object.keys(HABILIDADES).filter(
      (id) => id !== ATAQUE_BASICO && !IDS_DE_INIMIGOS.includes(id),
    );
    expect(catalogo).toHaveLength(100);
    expect([...usadas].sort()).toEqual([...catalogo].sort());
  });

  it('inimigos só usam habilidades ativas que existem', () => {
    for (const { sequencia } of Object.values(INIMIGOS)) {
      for (const id of sequencia) expect(() => habilidade(id, 'ativa')).not.toThrow();
    }
  });
});

describe('escala dos inimigos', () => {
  it('no 1º andar usa os atributos do modelo', () => {
    expect(inimigo('goblin').atributos).toEqual(INIMIGOS.goblin?.atributos);
    expect(xpDoInimigo('goblin', 1)).toBe(INIMIGOS.goblin?.xp);
  });

  it('cresce com o andar', () => {
    expect(inimigo('goblin', '', 10).atributos.pv).toBeGreaterThan(inimigo('goblin').atributos.pv);
    expect(xpDoInimigo('goblin', 10)).toBeGreaterThan(xpDoInimigo('goblin', 1));
  });
});

describe('biomas', () => {
  const inimigosDe = (b: Bioma) => [
    ...new Set([...Object.values(ENCONTROS[b.id]).flatMap((l) => l.flatMap((e) => e.inimigos)), ...b.grandeChefe]),
  ];

  it.each(BIOMAS.map((b) => [b.nome, b] as const))('%s só cita inimigos que existem', (_nome, b) => {
    for (const chave of inimigosDe(b)) expect(INIMIGOS).toHaveProperty(chave);
  });

  it('todo inimigo aparece em um só bioma', () => {
    const citados = BIOMAS.flatMap(inimigosDe);
    expect(citados.sort()).toEqual(Object.keys(INIMIGOS).sort());
  });

  // A cidade avisa a do bioma: o aviso tem de valer para a maioria.
  it.each(BIOMAS.map((b) => [b.nome, b] as const))('%s: a fraqueza e a resistência são as da maioria', (_nome, b) => {
    const chaves = inimigosDe(b);
    for (const campo of ['fraqueza', 'resistencia'] as const) {
      const iguais = chaves.filter((c) => INIMIGOS[c]?.[campo] === b[campo]).length;
      expect(iguais).toBeGreaterThan(chaves.length / 2);
    }
  });

  it('há luta, emboscada e boss em todos os andares', () => {
    for (let andar = 1; andar <= 100; andar++) {
      for (const lista of Object.values(ENCONTROS[biomaDoAndar(andar).id])) {
        expect(lista.some((e) => andar >= e.de && andar <= e.ate)).toBe(true);
      }
    }
  });

  it('acima do último bioma pronto, a lista recomeça e o XP não cai', () => {
    const acima = BIOMAS.length * ANDARES_POR_BIOMA + 1;
    expect(biomaDoAndar(acima)).toBe(BIOMAS[0]);
    expect(fatorDeXp(acima)).toBe(BIOMAS.at(-1)?.xp);
  });

  // Quem já passou por eles não pode encontrar outra torre; o 1º segue só a curva dos andares. Do 3º em diante, a
  // força conta com o grupo já promovido.
  it('os biomas prontos não mudam quando entra outro', () => {
    expect(BIOMAS.slice(0, 4).map(({ id, forca, xp }) => [id, forca, xp])).toEqual([
      ['goblins', 1, 1],
      ['catacumbas', 1.15, 1.15],
      ['gelo', 1.265, 1.5],
      ['ruinas', 1.36, 1.7],
    ]);
  });
});
