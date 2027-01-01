import { describe, expect, it } from 'vitest';
import { criarRng } from '../engine/rng';
import { OSSO } from './malhas';
import { caveira, caveiraDemoniaca, estragoDeUma, estragosDaPilha, type Estrago } from './nichos/pecas';

const ESTRAGOS: Estrago[] = ['inteira', 'sem_mandibula', 'furada', 'rachada', 'sem_topo', 'meia'];

describe('caveiras', () => {
  it('cada estrago muda a forma, apoiada no chão e do tamanho da inteira', () => {
    const formas = ESTRAGOS.map((estrago) => {
      const pontos = caveira(OSSO, estrago).flatMap((f) => f.pontos);
      for (const [x, y, z] of [...pontos, ...caveiraDemoniaca(OSSO, estrago).flatMap((f) => f.pontos)]) {
        expect(Number.isFinite(x + y + z), estrago).toBe(true);
        expect(Math.abs(x), estrago).toBeLessThan(0.12);
        expect(Math.abs(y), estrago).toBeLessThan(0.1);
        expect(z, estrago).toBeLessThan(0.19);
      }
      const pe = Math.min(...pontos.map((p) => p[2]));
      expect(pe, estrago).toBeGreaterThan(-0.005);
      expect(pe, estrago).toBeLessThan(0.02);
      return JSON.stringify(pontos);
    });
    expect(new Set(formas).size).toBe(ESTRAGOS.length);
  });

  it('numa pilha há sempre inteiras e quebradas, de mais de um jeito', () => {
    for (let semente = 1; semente <= 50; semente++) {
      for (const quantas of [3, 5, 6, 26]) {
        const pilha = estragosDaPilha(criarRng(semente), quantas);
        expect(pilha).toHaveLength(quantas);
        expect(pilha.filter((e) => e === 'inteira')).toHaveLength(Math.floor(quantas / 2));
        expect(pilha).not.toContain('meia');
        if (quantas > 4) expect(new Set(pilha).size).toBeGreaterThan(2);
      }
    }
  });

  it('a que está sozinha às vezes também sai quebrada', () => {
    const sozinhas = Array.from({ length: 40 }, (_, semente) => estragoDeUma(criarRng(semente)));
    expect(new Set(sozinhas).size).toBeGreaterThan(3);
    expect(sozinhas).toContain('inteira');
  });
});
