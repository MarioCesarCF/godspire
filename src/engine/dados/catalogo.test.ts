import { describe, expect, it } from 'vitest';
import { ATAQUE_BASICO } from './balanceamento';
import { CLASSES } from './classes';
import { ENCONTROS, GRANDE_CHEFE } from './encontros';
import { HABILIDADES, habilidade } from './habilidades';
import { INIMIGOS, inimigo, xpDoInimigo } from './inimigos';

const tipos = (ids: string[]) => ids.map((id) => HABILIDADES[id]?.tipo);

describe('catálogo', () => {
  it.each(Object.entries(CLASSES))('%s tem 2 iniciais ativas e 5 + 2 + 1 sorteáveis', (_id, classe) => {
    expect(tipos(classe.habilidadesIniciais)).toEqual(['ativa', 'ativa']);
    const sorteaveis = tipos(classe.habilidadesSorteaveis);
    const contar = (tipo: string) => sorteaveis.filter((t) => t === tipo).length;
    expect([contar('ativa'), contar('passiva'), contar('utilitaria')]).toEqual([5, 2, 1]);
  });

  it('tem 50 habilidades de classe, cada uma em uma só classe', () => {
    const usadas = Object.values(CLASSES).flatMap((c) => [
      ...c.habilidadesIniciais,
      ...c.habilidadesSorteaveis,
    ]);
    const catalogo = Object.keys(HABILIDADES).filter((id) => id !== ATAQUE_BASICO);
    expect(catalogo).toHaveLength(50);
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

describe('encontros', () => {
  it('só citam inimigos que existem', () => {
    const citados = Object.values(ENCONTROS).flatMap((lista) => lista.flatMap((e) => e.inimigos));
    for (const chave of [...citados, ...GRANDE_CHEFE]) expect(INIMIGOS).toHaveProperty(chave);
  });

  it.each(Object.entries(ENCONTROS))('há %s para todos os andares', (_tipo, lista) => {
    for (let andar = 1; andar <= 100; andar++) {
      expect(lista.some((e) => andar >= e.de && andar <= e.ate)).toBe(true);
    }
  });
});
