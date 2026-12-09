import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { raioDaTocha } from './eventos';
import { caminho, casasIluminadas } from './exploracao';
import { agir } from './incursao';
import type { EventoMapa } from './types';

const CORREDOR = ['#'.repeat(22), `#${'.'.repeat(20)}#`, '#'.repeat(22)];
const inicio = { x: 1, y: 1 };

describe('tocha', () => {
  it('não atravessa parede', () => {
    const e = incursaoEm(mapaDe(['#######', '#..#..#', '#######'], inicio));
    const casas = casasIluminadas(e, 5);
    expect(casas).toContainEqual({ x: 3, y: 1 });
    expect(casas).not.toContainEqual({ x: 4, y: 1 });
  });

  it('Batedor de pé aumenta o raio; caído, não', () => {
    const batedor = { ...heroi({ classe: 'arqueiro' }), nivel: 5, ordemHabilidades: ['batedor'] };
    const e = incursaoEm(mapaDe(CORREDOR, inicio), [batedor]);
    const comum = raioDaTocha(incursaoEm(mapaDe(CORREDOR, inicio)));
    expect(raioDaTocha(e)).toBeGreaterThan(comum);
    const caido = { ...e, grupo: e.grupo.map((m) => ({ ...m, pv: 0 })) };
    expect(raioDaTocha(caido)).toBe(comum);
  });
});

describe('movimento', () => {
  it('recusa casa não revelada', () => {
    const e = incursaoEm(mapaDe(CORREDOR, inicio));
    expect(() => agir(e, { tipo: 'mover', destino: { x: 15, y: 1 } })).toThrow('fora de alcance');
  });

  it('para ao revelar algo', () => {
    const bau: EventoMapa = { id: 'bau-1', tipo: 'bau', posicao: { x: 15, y: 1 } };
    const e = tudoRevelado(incursaoEm(mapaDe(CORREDOR, inicio, [bau])));
    const { estado, acontecimentos } = agir(e, { tipo: 'mover', destino: { x: 20, y: 1 } });
    expect(acontecimentos.at(-1)).toEqual({ tipo: 'revelou', evento: bau });
    expect(estado.posicao).toEqual({ x: 10, y: 1 });
  });

  it('desvia de inimigo visível quando há outro caminho', () => {
    // Dois corredores entre as mesmas pontas; o inimigo está no mais curto.
    const mapa = mapaDe(
      ['###########', '#.........#', '#.#######.#', '#.#######.#', '#.........#', '###########'],
      inicio,
      [{ id: 'luta-1', tipo: 'luta', posicao: { x: 5, y: 1 } }],
    );
    const e = tudoRevelado(incursaoEm(mapa));
    const destino = { x: 9, y: 1 };
    expect(caminho(e, destino)).toHaveLength(8);
    const desvio = caminho({ ...e, conhecidos: ['luta-1'] }, destino);
    expect(desvio).toHaveLength(14);
    expect(desvio).toContainEqual({ x: 5, y: 4 });
  });

  it('sem outro caminho, passa pelo perigo', () => {
    const mapa = mapaDe(CORREDOR, inicio, [{ id: 'luta-1', tipo: 'luta', posicao: { x: 5, y: 1 } }]);
    const e = { ...tudoRevelado(incursaoEm(mapa)), conhecidos: ['luta-1'] };
    expect(caminho(e, { x: 9, y: 1 })).toHaveLength(8);
  });

  it('porta secreta só se atravessa depois de descoberta', () => {
    const mapa = mapaDe(['#######', '#..+..#', '#######'], inicio, [
      { id: 'porta_secreta-1', tipo: 'porta_secreta', posicao: { x: 3, y: 1 } },
    ]);
    const e = tudoRevelado(incursaoEm(mapa));
    expect(caminho(e, { x: 5, y: 1 })).toBeNull();
    expect(caminho({ ...e, conhecidos: ['porta_secreta-1'] }, { x: 5, y: 1 })).toHaveLength(4);
  });
});
