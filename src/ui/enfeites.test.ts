import { describe, expect, it } from 'vitest';
import { PORTA_SECRETA, gerarMapa, mesmoPonto } from '../engine/mapa';
import { enfeitesDoAndar } from './enfeites';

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
});
