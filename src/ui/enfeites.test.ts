import { describe, expect, it } from 'vitest';
import { CHAO, PORTA_SECRETA, gerarMapa, mesmoPonto } from '../engine/mapa';
import { enfeitesDasOutrasFaces, enfeitesDoAndar } from './enfeites';

const ANDARES = Array.from({ length: 40 }, (_, i) => ({ semente: i + 1, andar: 1, mapa: gerarMapa(i + 1, 1) }));

describe('enfeites do andar', () => {
  it('são os mesmos a cada visita', () => {
    const [andar] = ANDARES;
    expect(andar && enfeitesDoAndar(andar, 'gelo')).toEqual(andar && enfeitesDoAndar(andar, 'gelo'));
  });

  it('todo andar tem enfeites, sem cobrir evento nem porta secreta', () => {
    for (const andar of ANDARES) {
      const enfeites = enfeitesDoAndar(andar, 'goblins');
      expect(enfeites.length).toBeGreaterThan(20);
      for (const { em } of enfeites) {
        expect(andar.mapa.eventos.some((ev) => mesmoPonto(ev.posicao, em))).toBe(false);
        expect(andar.mapa.casas[em.y]?.[em.x]).not.toBe(PORTA_SECRETA);
      }
    }
  });

  it('nas outras faces, só parede que dá para o chão, e nada marca a porta secreta', () => {
    for (const andar of ANDARES) {
      const casa = (x: number, y: number) => andar.mapa.casas[y]?.[x];
      const faces = enfeitesDasOutrasFaces(andar, 'goblins');
      expect(faces.length).toBeGreaterThan(20);
      expect(faces).toEqual(enfeitesDasOutrasFaces(andar, 'goblins'));
      for (const { em, face } of faces) {
        expect([CHAO, PORTA_SECRETA]).not.toContain(casa(em.x, em.y));
        const vizinha = { 0: [0, -1], 1: [1, 0], 3: [-1, 0] }[face] ?? [0, 0];
        expect(casa(em.x + (vizinha[0] ?? 0), em.y + (vizinha[1] ?? 0))).toBe(CHAO);
      }
    }
  });
});
