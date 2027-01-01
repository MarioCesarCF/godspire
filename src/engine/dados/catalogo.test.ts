import { describe, expect, it } from 'vitest';
import { sortearAventureiro } from '../aventureiros';
import { pesosDoAndar } from '../raridade';
import { NOMES, PESO_RARIDADE, RARIDADE_POR_ANDAR } from './aventureiros';
import { COMPANHEIROS } from '../jogo';
import { AVANCADAS, avancadasDe } from './avancadas';
import { ATAQUE_BASICO, AVANCADA } from './balanceamento';
import { CLASSES } from './classes';
import type { Bioma, ClasseId } from '../types';
import { ANDARES_POR_BIOMA, BIOMAS, biomaDoAndar, fatorDeXp } from './biomas';
import { ENCONTROS } from './encontros';
import { CRIATURAS } from './criaturas';
import { HABILIDADES, IDS_DE_CRIATURAS, IDS_DE_INIMIGOS, habilidade } from './habilidades';
import { INIMIGOS, inimigo, xpDoInimigo } from './inimigos';

const tipos = (ids: string[]) => ids.map((id) => HABILIDADES[id]?.tipo);

describe('catálogo', () => {
  it.each(Object.entries(CLASSES))('%s tem 2 iniciais ativas, 10 sorteáveis e 2 raras', (_id, classe) => {
    expect(tipos(classe.habilidadesIniciais)).toEqual(['ativa', 'ativa']);
    const sorteaveis = tipos(classe.habilidadesSorteaveis);
    expect(sorteaveis).toHaveLength(10);
    expect(sorteaveis.filter((t) => t === 'utilitaria')).toHaveLength(1);
    expect(sorteaveis.filter((t) => t === 'passiva').length).toBeGreaterThanOrEqual(2);
    const raras = tipos(classe.habilidadesRaras);
    expect(raras).toHaveLength(2);
    expect(raras).not.toContain('utilitaria');
  });

  it('cada classe base tem três avançadas, com uma habilidade para cada nível', () => {
    for (const id of Object.keys(CLASSES) as ClasseId[]) expect(avancadasDe(id)).toHaveLength(3);
    for (const { habilidades } of Object.values(AVANCADAS)) {
      expect(habilidades).toHaveLength(AVANCADA.niveis.length);
    }
  });

  it('cada uma das 145 habilidades de classe está em uma só classe', () => {
    const usadas = [
      ...Object.values(CLASSES).flatMap((c) => [
        ...c.habilidadesIniciais,
        ...c.habilidadesSorteaveis,
        ...c.habilidadesRaras,
      ]),
      ...Object.values(AVANCADAS).flatMap((c) => c.habilidades),
    ];
    const catalogo = Object.keys(HABILIDADES).filter(
      (id) => ![ATAQUE_BASICO, 'ataque_fisico', 'ataque_magico'].includes(id) && !IDS_DE_INIMIGOS.includes(id) && !IDS_DE_CRIATURAS.includes(id),
    );
    expect(catalogo).toHaveLength(145);
    expect([...usadas].sort()).toEqual([...catalogo].sort());
  });

  it('inimigos só usam habilidades ativas que existem', () => {
    for (const { sequencia } of Object.values(INIMIGOS)) {
      for (const id of sequencia) expect(() => habilidade(id, 'ativa')).not.toThrow();
    }
  });

  it('criaturas só usam habilidades ativas que existem e não custam PM', () => {
    for (const { sequencia } of Object.values(CRIATURAS)) {
      for (const id of sequencia) expect(habilidade(id, 'ativa').custoPm).toBe(0);
    }
  });
});

describe('escala dos inimigos', () => {
  it('no 1º andar usa os atributos do modelo', () => {
    // Vida e ataques levam a força do bioma; o resto é o do modelo.
    const modelo = INIMIGOS.goblin?.atributos;
    const forca = BIOMAS[0]?.forca ?? 1;
    expect(inimigo('goblin').atributos).toEqual({
      ...modelo,
      pv: Math.round((modelo?.pv ?? 0) * forca),
      atq: Math.round((modelo?.atq ?? 0) * forca),
      atm: Math.round((modelo?.atm ?? 0) * forca),
    });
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
      // Bioma que resiste sem fraqueza: a cidade avisa que cada inimigo tem a sua.
      if (campo === 'fraqueza' && !b.fraqueza && b.resistencia) {
        for (const c of chaves) {
          const iguais = chaves.filter((o) => INIMIGOS[o]?.fraqueza === INIMIGOS[c]?.fraqueza).length;
          expect(iguais).toBeLessThanOrEqual(chaves.length / 2);
        }
        continue;
      }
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

  // Quem já passou por eles não pode encontrar outra torre. Do 3º em diante, a força conta com o grupo já
  // promovido; desde as anotações de 12/12, também com o Clérigo mais forte (planos/ajustes-anotacoes.md).
  it('os biomas prontos não mudam quando entra outro', () => {
    // Recalibrados juntos em 26/12, para o grupo de 4 (planos/primeira-pessoa.md); o 6º e o 7º subiram em 30/12,
    // fáceis demais para quem jogou (planos/melhorias-andar-70.md); o 9º e o 10º, em 01/01 (planos/fim-mais-duro.md).
    expect(BIOMAS.map(({ id, forca, xp }) => [id, forca, xp])).toEqual([
      ['goblins', 1.01, 1],
      ['catacumbas', 0.96, 1.15],
      ['gelo', 1.03, 1.5],
      ['ruinas', 1.135, 1.7],
      ['bosque', 1.15, 2.7],
      ['vulcao', 1.265, 2.9],
      ['cidadela', 1.57, 3.1],
      ['elfos', 1.3, 3.3],
      ['abismo', 1.7, 3.5],
      ['deuses', 1.55, 3.7],
    ]);
  });
});

describe('raridade dos aventureiros', () => {
  it('até o andar 30 é a de sempre; depois cresce até o topo e para', () => {
    expect(pesosDoAndar(1)).toEqual(PESO_RARIDADE);
    expect(pesosDoAndar(30)).toEqual(PESO_RARIDADE);
    expect(pesosDoAndar(60)).toEqual({ comum: 40, raro: 42.5, epico: 14, lendario: 3.5 });
    expect(pesosDoAndar(100)).toEqual(RARIDADE_POR_ANDAR.at(-1)?.pesos);
    expect(pesosDoAndar(130)).toEqual(RARIDADE_POR_ANDAR.at(-1)?.pesos);
  });

  it('no andar 60 aparecem menos Comuns e mais Raros que no 20', () => {
    const contar = (nivel: number) => {
      const ps = Array.from({ length: 1000 }, (_, s) => sortearAventureiro(s, nivel));
      return (r: string) => ps.filter((p) => p.raridade === r).length;
    };
    const [baixo, alto] = [contar(20), contar(60)];
    expect(alto('comum')).toBeLessThan(baixo('comum') - 100);
    expect(alto('raro')).toBeGreaterThan(baixo('raro') + 80);
  });
});

describe('nomes de aventureiros', () => {
  const todos = [...NOMES.feminino, ...NOMES.masculino];

  it('são muitos, sem repetir entre si nem com os companheiros do começo', () => {
    expect(NOMES.feminino.length).toBeGreaterThanOrEqual(40);
    expect(NOMES.masculino.length).toBeGreaterThanOrEqual(40);
    expect(new Set(todos).size).toBe(todos.length);
    for (const c of COMPANHEIROS) expect(todos).not.toContain(c.nome);
  });

  it('guardam os dez da primeira versão, que a conversão usa', () => {
    expect(NOMES.feminino.slice(0, 10)).toEqual(['Alda', 'Dalva', 'Flora', 'Iara', 'Kira', 'Mirela', 'Olga', 'Petra', 'Rosa', 'Teodora']);
    expect(NOMES.masculino.slice(0, 10)).toEqual(['Bento', 'Caio', 'Elói', 'Galeno', 'Heitor', 'Jonas', 'Lauro', 'Nuno', 'Quirino', 'Saulo']);
  });
});

describe('habilidades do grupo', () => {
  it('nenhuma tem o mesmo efeito de outra que caiba na mesma ficha', () => {
    const doGrupo = Object.values(HABILIDADES).filter(
      (h) => !IDS_DE_INIMIGOS.includes(h.id) && !IDS_DE_CRIATURAS.includes(h.id),
    );
    const efeito = (id: string): string => {
      const { id: _, nome: __, ...resto } = HABILIDADES[id] as unknown as Record<string, unknown>;
      return JSON.stringify(resto);
    };
    for (const classe of Object.keys(CLASSES) as ClasseId[]) {
      const base = [...CLASSES[classe].habilidadesIniciais, ...CLASSES[classe].habilidadesSorteaveis, ...CLASSES[classe].habilidadesRaras];
      for (const avancada of avancadasDe(classe)) {
        const ficha = [...base, ...AVANCADAS[avancada].habilidades].filter((id) => doGrupo.some((h) => h.id === id));
        const efeitos = ficha.map(efeito);
        expect(new Set(efeitos).size, `${classe} → ${avancada}`).toBe(efeitos.length);
      }
    }
  });
});
