import { describe, expect, it } from 'vitest';
import { CHAO, PORTA_SECRETA, gerarMapa, indiceDe, pontoDe, vizinhos } from './mapa';
import type { Mapa } from './types';

const MAPAS = Array.from({ length: 300 }, (_, i) => gerarMapa(i + 1, 1 + (i % 10)));

/** Casas alcançáveis a partir da entrada. */
function alcance(m: Mapa, comPortaSecreta: boolean): Set<number> {
  const vistas = new Set([indiceDe(m.lado, m.entrada)]);
  for (const i of vistas) {
    for (const v of vizinhos(m.lado, pontoDe(m.lado, i))) {
      const casa = m.casas[v.y]?.[v.x];
      if (casa === CHAO || (comPortaSecreta && casa === PORTA_SECRETA)) vistas.add(indiceDe(m.lado, v));
    }
  }
  return vistas;
}

describe('gerarMapa', () => {
  it('mesma semente e andar dão o mesmo mapa; mudar um deles muda o mapa', () => {
    expect(gerarMapa(7, 3)).toEqual(gerarMapa(7, 3));
    expect(gerarMapa(7, 3)).not.toEqual(gerarMapa(7, 4));
    expect(gerarMapa(7, 3)).not.toEqual(gerarMapa(8, 3));
  });

  it('tem 32×32 casas e de 8 a 12 salas', () => {
    for (const m of MAPAS) {
      expect(m.casas).toHaveLength(32);
      expect(m.casas.every((linha) => linha.length === 32)).toBe(true);
      expect(m.salas.length).toBeGreaterThanOrEqual(8);
      expect(m.salas.length).toBeLessThanOrEqual(12);
    }
  });

  it('a borda é sempre parede', () => {
    for (const m of MAPAS) {
      const borda = m.casas[0] + (m.casas[31] ?? '') + m.casas.map((l) => `${l[0]}${l[31]}`).join('');
      expect(borda).toMatch(/^#+$/);
    }
  });

  it('do andar 70 em diante só um andar a cada três tem descanso', () => {
    const tem = (andar: number): boolean =>
      gerarMapa(7, andar).eventos.some((e) => e.tipo === 'descanso');
    expect([69, 70, 71, 72, 99, 100].map(tem)).toEqual([true, false, false, true, true, false]);
    expect([60, 61, 62].every(tem)).toBe(true);
  });

  it('do andar 51 em diante há duas emboscadas', () => {
    for (let semente = 1; semente <= 100; semente++) {
      const quantas = (andar: number): number =>
        gerarMapa(semente, andar).eventos.filter((e) => e.tipo === 'emboscada').length;
      expect([1, 50, 51, 100].map(quantas)).toEqual([1, 1, 2, 2]);
    }
  });

  it('tudo, menos o baú secreto, é alcançável sem porta secreta', () => {
    for (const m of MAPAS) {
      const semPorta = alcance(m, false);
      const comPorta = alcance(m, true);
      for (const tipo of ['boss', 'descanso', 'luta', 'bau']) {
        expect(m.eventos.some((e) => e.tipo === tipo)).toBe(true);
      }
      for (const e of m.eventos) {
        const i = indiceDe(m.lado, e.posicao);
        expect(comPorta.has(i)).toBe(true);
        const escondido = e.tipo === 'porta_secreta' || e.id.startsWith('bau_secreto');
        expect(semPorta.has(i)).toBe(!escondido);
      }
    }
  });

  it('não põe dois eventos na mesma casa nem na entrada', () => {
    for (const m of MAPAS) {
      const casas = [m.entrada, ...m.eventos.map((e) => e.posicao)].map((p) => indiceDe(m.lado, p));
      expect(new Set(casas).size).toBe(casas.length);
    }
  });

  it('parte dos andares tem sala secreta', () => {
    const comSecreta = MAPAS.filter((m) => m.eventos.some((e) => e.tipo === 'porta_secreta')).length;
    expect(comSecreta).toBeGreaterThan(MAPAS.length * 0.3);
    expect(comSecreta).toBeLessThan(MAPAS.length * 0.7);
  });
});
