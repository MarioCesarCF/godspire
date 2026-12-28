import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe } from '../engine/cenario-teste';
import { indiceDe } from '../engine/mapa';
import { pedacoVisto } from './Minimapa';

describe('mapa inteiro', () => {
  it('enquadra só o que foi visto, com o grupo dentro', () => {
    const cena = incursaoEm(mapaDe(['######', '#....#', '#.##.#', '#....#', '######', '######'], { x: 1, y: 1 }), [heroi()]);
    const { lado } = cena.mapa;
    const reveladas = Array.from({ length: lado * lado }, () => false);
    for (const p of [{ x: 2, y: 1 }, { x: 4, y: 3 }]) reveladas[indiceDe(lado, p)] = true;
    expect(pedacoVisto({ ...cena, posicao: { x: 1, y: 1 }, reveladas })).toEqual({ x0: 1, y0: 1, colunas: 4, linhas: 3 });
    expect(pedacoVisto({ ...cena, reveladas: reveladas.map(() => true) })).toEqual({ x0: 0, y0: 0, colunas: lado, linhas: lado });
  });
});
