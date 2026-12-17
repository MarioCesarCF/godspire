import { describe, expect, it } from 'vitest';
import { peca } from './cenario-teste';
import { EQUIPAMENTO } from './dados/equipamento';
import { atributosDaPeca, precoDaMelhoria, precoDeVenda, sortearPeca } from './equipamento';
import type { Raridade } from './types';

const contar = <T extends string>(xs: T[]) =>
  xs.reduce<Partial<Record<T, number>>>((c, x) => ({ ...c, [x]: (c[x] ?? 0) + 1 }), {});

describe('atributosDaPeca', () => {
  const maximo = EQUIPAMENTO.melhorias.length;

  it.each([
    ['comum', 'raro'],
    ['raro', 'epico'],
    ['epico', 'lendario'],
  ] as const)('%s no máximo rende como %s', (menor, maior) => {
    for (const tipo of ['arma_fisica', 'arma_magica', 'armadura_fisica', 'armadura_magica'] as const) {
      const melhorada = peca({ tipo, nivel: 10, raridade: menor, melhoria: maximo });
      expect(atributosDaPeca(melhorada)).toEqual(atributosDaPeca(peca({ tipo, nivel: 10, raridade: maior })));
    }
  });

  // Ninguém paga por uma melhoria que o arredondamento apaga.
  it.each([
    ['arma_fisica', ['atq']],
    ['arma_magica', ['atm']],
    ['armadura_fisica', ['def', 'defm']],
    ['armadura_magica', ['def', 'defm']],
  ] as const)('%s melhora a cada nível e a cada melhoria, em toda raridade', (tipo, atributos) => {
    for (const raridade of ['comum', 'raro', 'epico', 'lendario'] as Raridade[]) {
      for (let nivel = 1; nivel <= 20; nivel++) {
        const com = (dados: Parameters<typeof peca>[0]) =>
          atributosDaPeca(peca({ tipo, raridade, nivel, ...dados }));
        for (const a of atributos) {
          expect(com({ nivel: nivel + 1 })[a]).toBeGreaterThan(com({})[a] ?? 0);
          for (let m = 1; m <= maximo; m++) {
            expect(com({ melhoria: m })[a]).toBeGreaterThan(com({ melhoria: m - 1 })[a] ?? 0);
          }
        }
      }
    }
  });
});

describe('sortearPeca', () => {
  it('segue os pesos de raridade e de tipo', () => {
    const pecas = Array.from({ length: 4000 }, (_, i) => sortearPeca(i * 7919, 3));
    const raridades = contar(pecas.map((p) => p.raridade));
    expect((raridades.comum ?? 0) / 4000).toBeCloseTo(0.6, 1);
    expect((raridades.lendario ?? 0) / 4000).toBeCloseTo(0.02, 1);
    const tipos = contar(pecas.map((p) => p.tipo));
    expect((tipos.armadura_fisica ?? 0) / 4000).toBeCloseTo(0.3, 1);
    expect((tipos.armadura_magica ?? 0) / 4000).toBeCloseTo(0.2, 1);
    expect(pecas.every((p) => p.nivel === 3 && p.melhoria === 0)).toBe(true);
  });

  it('a armadura tem o nome da faixa de andar; a arma, um sorteado', () => {
    const armadura = (andar: number, tipo: 'armadura_fisica' | 'armadura_magica') =>
      Array.from({ length: 200 }, (_, i) => sortearPeca(i, andar)).find((p) => p.tipo === tipo)?.nome;
    expect([1, 30, 31, 60, 61, 100].map((a) => armadura(a, 'armadura_fisica'))).toEqual([
      'Couraça de couro', 'Couraça de couro', 'Cota de malha', 'Cota de malha', 'Armadura completa', 'Armadura completa',
    ]);
    expect([30, 31, 61].map((a) => armadura(a, 'armadura_magica'))).toEqual(['Túnica', 'Manto reforçado', 'Manto arcano']);
    const espadas = Array.from({ length: 200 }, (_, i) => sortearPeca(i, 90)).filter((p) => p.tipo === 'arma_fisica');
    expect(new Set(espadas.map((p) => p.nome)).size).toBe(5);
  });

  it('respeita a raridade mínima', () => {
    for (let i = 0; i < 300; i++) expect(sortearPeca(i, 10, 'raro').raridade).not.toBe('comum');
  });
});

describe('preços', () => {
  it('cada melhoria custa mais; no máximo não há próxima', () => {
    const precos = EQUIPAMENTO.melhorias.map((_, melhoria) => precoDaMelhoria(peca({ melhoria })) ?? 0);
    expect(precos).toEqual([...precos].sort((a, b) => a - b));
    expect(precoDaMelhoria(peca({ melhoria: precos.length }))).toBeNull();
  });

  it('a venda não conta as melhorias', () => {
    expect(precoDeVenda(peca({ melhoria: 5 }))).toBe(precoDeVenda(peca()));
    expect(precoDeVenda(peca({ raridade: 'epico' }))).toBeGreaterThan(precoDeVenda(peca()));
  });
});
