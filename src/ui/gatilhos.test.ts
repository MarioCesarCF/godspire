import { describe, expect, it } from 'vitest';
import { ARMADILHAS } from '../engine/dados/balanceamento';
import { BIOMAS } from '../engine/dados/biomas';
import type { ArmadilhaId } from '../engine/types';
import { gatilho } from './gatilhos';

const TIPOS = (Object.keys(ARMADILHAS) as ArmadilhaId[]).filter((q) => q !== 'jato');

describe('gatilhos das armadilhas', () => {
  it('todo bioma tem o seu, baixo e dentro da casa, com o sinal de cada tipo', () => {
    for (const { id } of BIOMAS) {
      for (const qual of TIPOS) {
        const { objeto, sinal } = gatilho(id, qual, 'ativa');
        for (const [malha, alto, longe] of [[objeto, 0.23, 0.3], [sinal, 0.1, 0.48]] as const) {
          expect(malha.length, `${id} ${qual}`).toBeGreaterThan(0);
          for (const [x, y, z] of malha.flatMap((f) => f.pontos)) {
            expect(z, `${id} ${qual}`).toBeGreaterThan(-0.05);
            expect(z, `${id} ${qual}`).toBeLessThan(alto);
            expect(Math.max(Math.abs(x), Math.abs(y)), `${id} ${qual}`).toBeLessThan(longe);
          }
        }
        expect(objeto.some((f) => f.material.aceso), id).toBe(true);
      }
    }
  });

  it('a que já não faz mal se apaga e perde o sinal', () => {
    for (const { id } of BIOMAS) {
      for (const estado of ['acionada', 'quebrada'] as const) {
        const { objeto, sinal } = gatilho(id, 'veneno', estado);
        expect(sinal).toEqual([]);
        expect(objeto.length).toBeGreaterThan(0);
        expect(objeto.some((f) => f.material.aceso), id).toBe(false);
      }
    }
  });
});
