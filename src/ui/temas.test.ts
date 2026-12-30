import { describe, expect, it } from 'vitest';
import { CHAO, PAREDE, escadaDe, gerarMapa, mesmoPonto } from '../engine/mapa';
import { BIOMAS } from '../engine/dados/biomas';
import { ENFEITES, enfeitesDasOutrasFaces, enfeitesDoAndar, objetosDoAndar } from './enfeites';
import { temModelo } from './modelos';
import { nicho as modeloDoNicho } from './nichos';
import { LUZES, TEMAS, naSala, praFora, temasDoAndar, vaoDoNicho, type TemaId } from './temas';

const BIOMA_IDS = BIOMAS.map((b) => b.id);
/** Quatro andares de cada bioma. */
const ANDARES = BIOMA_IDS.flatMap((bioma, b) =>
  Array.from({ length: 4 }, (_, i) => {
    const [semente, andar] = [b * 4 + i + 1, b * 10 + 1 + ((i * 3) % 10)];
    return { semente, andar, bioma, mapa: gerarMapa(semente, andar) };
  }),
);

describe('salas com tema', () => {
  it('são as mesmas a cada visita, e cada bioma tem os seus', () => {
    const vistos = new Map<string, string>();
    for (const andar of ANDARES) {
      const temas = temasDoAndar(andar, andar.bioma);
      expect(temas).toEqual(temasDoAndar(andar, andar.bioma));
      for (const { tema } of temas) expect(vistos.get(tema) ?? andar.bioma, tema).toBe(andar.bioma);
      for (const { tema } of temas) vistos.set(tema, andar.bioma);
    }
    expect([...vistos.keys()].sort()).toEqual(Object.keys(TEMAS).sort());
  });

  it('a sala do guardião tem o seu tema, o acampamento fica de fora e as outras não repetem enquanto houver outro', () => {
    for (const andar of ANDARES) {
      const temas = temasDoAndar(andar, andar.bioma);
      const guardiao = andar.mapa.eventos.find((ev) => ev.tipo === 'boss')?.posicao;
      const fogo = andar.mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
      const outros = temas.filter((t) => !guardiao || !naSala(t.sala, guardiao)).map((t) => t.tema);
      if (fogo) expect(temas.some(({ sala }) => naSala(sala, fogo))).toBe(false);
      expect(new Set(outros).size).toBe(Math.min(3, outros.length));
      expect(temas.filter((t) => !outros.includes(t.tema)).length).toBe(guardiao ? 1 : 0);
    }
  });

  it('o nicho só abre rocha inteira: nunca a porta da escada, nem chão ou passagem secreta', () => {
    for (const andar of ANDARES) {
      const porta = escadaDe(andar.mapa)?.porta;
      const temas = temasDoAndar(andar, andar.bioma);
      expect(temas.filter((t) => t.nicho).length).toBeGreaterThanOrEqual(temas.length - 1);
      for (const { sala, nicho } of temas) {
        if (!nicho) continue;
        const fora = praFora(nicho.face);
        for (const c of nicho.casas) {
          expect(naSala(sala, { x: c.x + fora.x, y: c.y + fora.y })).toBe(true);
          expect(andar.mapa.casas[c.y + fora.y]?.[c.x + fora.x]).toBe(CHAO);
          for (let k = 0; k < nicho.fundo; k++) {
            const p = { x: c.x - fora.x * k, y: c.y - fora.y * k };
            expect(andar.mapa.casas[p.y]?.[p.x]).toBe(PAREDE);
            expect(porta && mesmoPonto(p, porta)).toBe(false);
          }
        }
      }
    }
  });

  it('nada fica preso na parede aberta', () => {
    for (const andar of ANDARES) {
      const abertas = temasDoAndar(andar, andar.bioma).flatMap(({ nicho }) => (nicho ? nicho.casas.map((em) => ({ em, face: nicho.face })) : []));
      const presos = [
        ...enfeitesDasOutrasFaces(andar, andar.bioma),
        ...enfeitesDoAndar(andar, andar.bioma).filter((e) => e.lugar === 'parede').map(({ em }) => ({ em, face: 2 })),
      ];
      for (const a of abertas) expect(presos.some((p) => p.face === a.face && mesmoPonto(p.em, a.em))).toBe(false);
      expect(objetosDoAndar(andar, andar.bioma).length).toBeGreaterThan(15);
    }
  });

  it('todo objeto de tema tem modelo, e toda luz de parede aparece no bioma dela', () => {
    for (const { objetos } of Object.values(TEMAS)) for (const nome of Object.keys(objetos)) expect(temModelo('grande', nome), nome).toBe(true);
    for (const nome of Object.keys(LUZES)) expect(temModelo('parede', nome), nome).toBe(true);
    for (const id of BIOMA_IDS) expect(Object.keys(ENFEITES[id]?.parede ?? {}).filter((nome) => nome in LUZES), id).toHaveLength(1);
  });

  it.each(Object.keys(TEMAS) as TemaId[])('o marco %s cabe no nicho, sem sair para a sala nem entrar na rocha vizinha', (tema) => {
    for (const largura of [1, 2, 3]) {
      for (let fundo = 1; fundo <= TEMAS[tema].fundoMax; fundo++) {
        for (let v = 0; v < 3; v++) {
          const pontos = modeloDoNicho(tema, largura, fundo, v).flatMap((f) => f.pontos);
          const nome = `${largura}x${fundo}`;
          expect(Math.max(...pontos.map((p) => Math.abs(p[0]))), nome).toBeLessThanOrEqual(largura / 2 + 0.001);
          expect(Math.min(...pontos.map((p) => p[1])), nome).toBeGreaterThan(-0.08);
          expect(Math.max(...pontos.map((p) => p[1])), nome).toBeLessThanOrEqual(fundo + 0.001);
        }
      }
    }
  });

  it('a beirada do vão deixa pedra dos lados e abre o meio', () => {
    const nicho = { casas: [{ x: 1, y: 1 }, { x: 2, y: 1 }], face: 2, fundo: 1 };
    expect(vaoDoNicho(nicho, 0)(-0.49, 0.5)).toBe(false);
    expect(vaoDoNicho(nicho, 0)(0.49, 0.5)).toBe(true);
    expect(vaoDoNicho(nicho, 1)(0.49, 0.5)).toBe(false);
    expect(vaoDoNicho(nicho, 1)(0, 0.5)).toBe(true);
  });
});
