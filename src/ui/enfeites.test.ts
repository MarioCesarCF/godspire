import { describe, expect, it } from 'vitest';
import { CHAO, PORTA_SECRETA, distancia, escadaDe, gerarMapa, mesmoPonto, vizinhos } from '../engine/mapa';
import { enfeitesDasOutrasFaces, enfeitesDoAndar, objetosDoAcampamento, objetosDoAndar } from './enfeites';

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

  it('nada cobre a porta da escada nem fica em frente a ela', () => {
    for (const andar of ANDARES) {
      const escada = escadaDe(andar.mapa);
      if (!escada) throw new Error('andar sem escada');
      const objetos = objetosDoAndar(andar, 'goblins').map((o) => ({ x: Math.floor(o.x), y: Math.floor(o.y) }));
      const lisos = [...enfeitesDoAndar(andar, 'goblins'), ...enfeitesDasOutrasFaces(andar, 'goblins')].map((e) => e.em);
      for (const em of [...objetos, ...lisos]) {
        expect(mesmoPonto(em, escada.porta) || mesmoPonto(em, escada.pe)).toBe(false);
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

  it('os objetos com volume ficam encostados em parede, fora dos eventos, do acampamento e da porta secreta', () => {
    for (const andar of ANDARES) {
      const casa = (x: number, y: number) => andar.mapa.casas[y]?.[x];
      const fogo = andar.mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
      const objetos = objetosDoAndar(andar, 'goblins');
      expect(objetos.length).toBeGreaterThan(15);
      expect(objetos).toEqual(objetosDoAndar(andar, 'goblins'));
      for (const o of objetos) {
        const em = { x: Math.floor(o.x), y: Math.floor(o.y) };
        expect(casa(em.x, em.y)).toBe(CHAO);
        expect(andar.mapa.eventos.some((ev) => mesmoPonto(ev.posicao, em))).toBe(false);
        expect(fogo && distancia(fogo, em)).toBeGreaterThan(1);
        const emVolta = vizinhos(andar.mapa.lado, em).map((p) => casa(p.x, p.y));
        expect(emVolta).not.toContain(PORTA_SECRETA);
        // Fora do meio da casa, para o lado de uma parede.
        const [dx, dy] = [o.x - em.x - 0.5, o.y - em.y - 0.5];
        const encostado = [[Math.sign(dx), 0, dx], [0, Math.sign(dy), dy]] as const;
        expect(encostado.some(([x, y, longe]) => Math.abs(longe) >= 0.2 && casa(em.x + x, em.y + y) !== CHAO)).toBe(true);
      }
    }
  });

  it('o acampamento tem a fogueira no meio, quatro pedras e nada sobre um evento', () => {
    for (const andar of ANDARES) {
      const fogo = andar.mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
      if (!fogo) throw new Error('andar sem descanso');
      const nomes = objetosDoAcampamento(andar, fogo, vizinhos(andar.mapa.lado, fogo)).map((o) => {
        const em = { x: Math.floor(o.x), y: Math.floor(o.y) };
        expect(andar.mapa.eventos.some((ev) => ev.tipo !== 'descanso' && mesmoPonto(ev.posicao, em))).toBe(false);
        return o.nome;
      });
      expect(nomes.filter((n) => n === 'fogueira')).toHaveLength(1);
      expect(nomes.filter((n) => n === 'assento')).toHaveLength(4);
    }
  });
});
