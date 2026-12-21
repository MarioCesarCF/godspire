import { describe, expect, it } from 'vitest';
import { peca } from './cenario-teste';
import { EQUIPAMENTO } from './dados/equipamento';
import { ENCANTAMENTO, ouroDoAndar } from './dados/balanceamento';
import { atributosDaPeca, encantamentoLiberado, precoDaMelhoria, precoDeEncantar, precoDeVenda, sortearEncantamento, sortearPeca } from './equipamento';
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

describe('encantamento', () => {
  const tipos = ['arma_fisica', 'arma_magica', 'armadura_fisica', 'armadura_magica'] as const;
  const sorteios = (base: Parameters<typeof peca>[0]) =>
    Array.from({ length: 300 }, (_, i) => sortearEncantamento(peca({ ...base, id: `p${i}` })));

  it('libera no andar 50 do recorde', () => {
    expect(encantamentoLiberado(49)).toBe(false);
    expect(encantamentoLiberado(50)).toBe(true);
  });

  it('é determinístico: mesma peça e mesmas tentativas, mesmo resultado; outra tentativa, outro sorteio', () => {
    const p = peca({ id: 'espada-1', nivel: 40, raridade: 'epico' });
    expect(sortearEncantamento(p)).toEqual(sortearEncantamento({ ...p }));
    const primeiro = sortearEncantamento(p);
    expect(primeiro.rolagens).toBe(1);
    const segundo = sortearEncantamento({ ...p, encantamento: primeiro });
    expect(segundo.rolagens).toBe(2);
    const todos = Array.from({ length: 30 }, (_, i) => JSON.stringify({ ...sortearEncantamento({ ...p, id: `x${i}` }), rolagens: 0 }));
    expect(new Set(todos).size).toBeGreaterThan(5);
  });

  it.each(tipos)('%s: só atributos permitidos; elemento só na arma', (tipo) => {
    const ehArma = tipo.startsWith('arma_');
    const lista = sorteios({ tipo, nivel: 30, raridade: 'raro' });
    for (const e of lista) {
      if (e.tipo === 'atributo') {
        expect(ENCANTAMENTO.atributos[tipo]).toContain(e.atributo);
        expect(e.valor).toBeGreaterThan(0);
      } else {
        expect(ehArma).toBe(true);
        expect(ENCANTAMENTO.elementos).toContain(e.elemento);
        const [min, max] = ENCANTAMENTO.fracaoElemental.raro;
        expect(e.fracao).toBeGreaterThanOrEqual(min - 0.005);
        expect(e.fracao).toBeLessThanOrEqual(max + 0.005);
      }
    }
    const elementais = lista.filter((e) => e.tipo === 'elemental').length;
    if (ehArma) {
      expect(elementais / lista.length).toBeGreaterThan(0.2);
      expect(elementais / lista.length).toBeLessThan(0.4);
    } else {
      expect(elementais).toBe(0);
    }
  });

  it('o valor do atributo respeita a faixa da base, do nível e da raridade', () => {
    const [menos, mais] = ENCANTAMENTO.faixaDeSorte;
    for (const raridade of ['comum', 'lendario'] as const) {
      for (const e of sorteios({ tipo: 'armadura_fisica', nivel: 21, raridade })) {
        if (e.tipo !== 'atributo') throw new Error('armadura não tem elemento');
        const cheio = ENCANTAMENTO.base[e.atributo] * 3 * EQUIPAMENTO.fatorRaridade[raridade];
        expect(e.valor).toBeGreaterThanOrEqual(cheio * menos - 0.5);
        expect(e.valor).toBeLessThanOrEqual(cheio * mais + 0.5);
      }
    }
  });

  it('soma o atributo à peça e não muda nada sem encantamento', () => {
    const nua = peca({ tipo: 'arma_fisica', nivel: 10, melhoria: 2 });
    const com = { ...nua, encantamento: { tipo: 'atributo', atributo: 'agi', valor: 2.4, rolagens: 1 } } as const;
    expect(atributosDaPeca(com)).toEqual({ ...atributosDaPeca(nua), agi: 2.4 });
    const soAtq = { ...nua, encantamento: { tipo: 'atributo', atributo: 'atq', valor: 2, rolagens: 1 } } as const;
    expect(atributosDaPeca(soAtq).atq).toBeCloseTo((atributosDaPeca(nua).atq ?? 0) + 2, 5);
    const elemental = { ...nua, encantamento: { tipo: 'elemental', elemento: 'fogo', fracao: 0.2, rolagens: 1 } } as const;
    expect(atributosDaPeca(elemental)).toEqual(atributosDaPeca(nua));
    const vida = peca({ tipo: 'armadura_fisica', encantamento: { tipo: 'atributo', atributo: 'pv', valor: 7, rolagens: 1 } });
    expect(Number.isInteger(atributosDaPeca(vida).pv)).toBe(true);
  });

  it('custa pela raridade no nível da peça, e refazer custa mais', () => {
    for (const raridade of ['comum', 'raro', 'epico', 'lendario'] as const) {
      const p = peca({ nivel: 20, raridade });
      expect(precoDeEncantar(p)).toBe(Math.round(ENCANTAMENTO.preco[raridade] * ouroDoAndar(20)));
      const refazer = precoDeEncantar({ ...p, encantamento: { tipo: 'atributo', atributo: 'atq', valor: 1, rolagens: 1 } });
      expect(refazer).toBeCloseTo(precoDeEncantar(p) * ENCANTAMENTO.fatorRefazer, -1);
    }
  });
});
