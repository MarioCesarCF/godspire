import { describe, expect, it } from 'vitest';
import { mapaDe } from '../engine/cenario-teste';
import { DESCIDA_MS, beiradaDoBuraco, olharDaDescida, olharDeQuemCaiu, pedacosDoPiso, tabuasNoBuraco } from './alcapao';
import { GOLPE_DA_ARMADILHA } from './armadilhas';
import type { Malha } from './malhas';

const largura = (malha: Malha, eixo: 0 | 1): number => {
  const v = malha.flatMap((f) => f.pontos.map((p) => p[eixo]));
  return Math.max(...v) - Math.min(...v);
};

describe('alçapão', () => {
  // O corredor vai de norte a sul, e o buraco toma as duas casas da largura.
  const mapa = mapaDe(['####', '#..#', '#..#', '#..#', '####'], { x: 1, y: 1 }, []);
  const casas = [{ x: 1, y: 2 }, { x: 2, y: 2 }];

  it('as lascas ficam só do lado de quem chega, e as tábuas vão de um lado ao outro', () => {
    for (const em of casas) {
      for (const [, y] of beiradaDoBuraco(mapa, em, casas).flatMap((f) => f.pontos)) expect(Math.abs(y)).toBeGreaterThan(0.4);
      const tabuas = tabuasNoBuraco(mapa, em, casas);
      expect(largura(tabuas, 1)).toBeGreaterThan(1);
      expect(largura(tabuas, 0)).toBeLessThan(1);
    }
  });

  it('a vista desce até a beirada sem passar do piso, e embaixo o grupo se levanta', () => {
    expect(olharDaDescida(0)).toEqual({ olho: 0.5, inclinacao: 0 });
    let antes = 0.5;
    for (let ms = 0; ms <= DESCIDA_MS + 500; ms += 25) {
      const { olho } = olharDaDescida(ms);
      expect(olho).toBeLessThanOrEqual(antes);
      expect(olho).toBeGreaterThan(0);
      antes = olho;
    }
    const golpe = GOLPE_DA_ARMADILHA.alcapao;
    expect(olharDeQuemCaiu(0, golpe).olho).toBeLessThan(0.2);
    expect(olharDeQuemCaiu(golpe.fim, golpe)).toEqual({ olho: 0.5, inclinacao: 0 });
  });

  it('o piso começa inteiro e some no buraco', () => {
    const piso = new Uint8ClampedArray(32 * 32 * 4).fill(200);
    const inteiro = pedacosDoPiso(piso, 0);
    expect([largura(inteiro, 0), largura(inteiro, 1)]).toEqual([expect.closeTo(1), expect.closeTo(1)]);
    expect(Math.max(...inteiro.flatMap((f) => f.pontos.map((p) => Math.abs(p[2]))))).toBeCloseTo(0);
    expect(Math.max(...pedacosDoPiso(piso, DESCIDA_MS).flatMap((f) => f.pontos.map((p) => p[2])))).toBeLessThan(-1);
  });
});
