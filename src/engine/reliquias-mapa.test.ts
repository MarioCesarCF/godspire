import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { ARMADILHAS } from './dados/balanceamento';
import { destinosDaBussola, destinosDoTeletransporte } from './exploracao';
import { agir } from './incursao';
import { indiceDe } from './mapa';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Ponto, ReliquiaId, TipoEventoMapa } from './types';

/** Duas salas ligadas por cima e por baixo, com lava no meio da de baixo e uma sala atrás da porta secreta. */
const ANDAR = [
  '##########',
  '#........#',
  '#.######.#',
  '#...~....#',
  '#.######.#',
  '#........#',
  '#####+####',
  '#####..###',
  '##########',
];
const inicio = { x: 1, y: 1 };
const ev = (tipo: TipoEventoMapa, posicao: Ponto, armadilha?: ArmadilhaId): EventoMapa => ({ id: `${tipo}-${posicao.x}-${posicao.y}`, tipo, posicao, ...(armadilha && { armadilha }) });

function cenario(reliquia: ReliquiaId | null, vistos: EventoMapa[] = [], escondidos: EventoMapa[] = []): EstadoIncursao {
  const eventos = [...vistos, ...escondidos];
  const e = tudoRevelado(incursaoEm(mapaDe(ANDAR, inicio, eventos), [heroi({ nivel: 60 }), heroi({ id: 'b', nivel: 60 })]));
  return {
    ...e,
    reliquia,
    conhecidos: vistos.map((v) => v.id),
    testados: escondidos.map((v) => v.id),
    inimigos: Object.fromEntries(eventos.map((v) => [v.id, { posicao: v.posicao, espera: 1e9, perseguindo: false, passos: 0 }])),
  };
}
const ir = (e: EstadoIncursao, x: number, y: number) => agir(e, { tipo: 'teletransportar', destino: { x, y } });
const tem = (ps: Ponto[], x: number, y: number) => ps.some((p) => p.x === x && p.y === y);
const esconder = (e: EstadoIncursao, x: number, y: number): EstadoIncursao => ({
  ...e,
  reveladas: e.reveladas.map((v, i) => v && i !== indiceDe(e.mapa.lado, { x, y })),
});

describe('Pedra do Eco', () => {
  it('leva a uma casa já vista, sem passar tempo, e ilumina a chegada', () => {
    const e = { ...cenario('pedra_eco'), relogio: 500 };
    const nadaVisto = { ...e, reveladas: e.reveladas.map((_, i) => i === indiceDe(e.mapa.lado, { x: 8, y: 5 })) };
    const { estado, acontecimentos } = ir(nadaVisto, 8, 5);
    expect(estado).toMatchObject({ posicao: { x: 8, y: 5 }, relogio: 500, reliquiaUsada: true });
    expect(estado.reveladas[indiceDe(e.mapa.lado, { x: 7, y: 5 })]).toBe(true);
    expect(acontecimentos).toEqual([{ tipo: 'teletransportou' }]);
  });

  it('recusa casa não vista, parede, lava, a própria casa e a porta secreta não achada', () => {
    const e = cenario('pedra_eco', [], [ev('porta_secreta', { x: 5, y: 6 })]);
    expect(() => ir(esconder(e, 8, 5), 8, 5)).toThrow('não leva');
    for (const [x, y] of [[2, 2], [4, 3], [1, 1], [5, 6]] as const) expect(() => ir(e, x, y)).toThrow('não leva');
  });

  it('recusa inimigo e armadilha à vista, o jato também; e só a equipada, uma vez por andar', () => {
    const perigos = [ev('luta', { x: 8, y: 1 }), ev('armadilha', { x: 8, y: 3 }, 'veneno'), ev('armadilha', { x: 8, y: 5 }, 'jato')];
    const e = cenario('pedra_eco', perigos);
    for (const { posicao } of perigos) expect(() => ir(e, posicao.x, posicao.y)).toThrow('não leva');
    expect(() => ir(cenario(null), 8, 5)).toThrow('não leva');
    expect(() => ir(cenario('bussola'), 8, 5)).toThrow('não leva');
    const depois = ir(e, 3, 5).estado;
    expect(() => ir(depois, 1, 5)).toThrow('não leva');
    expect(destinosDoTeletransporte(depois)).toEqual([]);
  });

  it('dispara o que houver na casa: baú, armadilha não notada e inimigo escondido', () => {
    const bau = ir(cenario('pedra_eco', [ev('bau', { x: 8, y: 5 })]), 8, 5);
    expect(bau.acontecimentos.some((a) => a.tipo === 'bau')).toBe(true);
    const veneno = ir(cenario('pedra_eco', [], [ev('armadilha', { x: 8, y: 5 }, 'veneno')]), 8, 5);
    expect(veneno.estado.grupo.every((m) => m.veneno === ARMADILHAS.veneno.vezes)).toBe(true);
    const emboscada = ir(cenario('pedra_eco', [], [ev('emboscada', { x: 8, y: 5 })]), 8, 5);
    expect(emboscada.acontecimentos.find((a) => a.tipo === 'luta')).toMatchObject({ surpresa: true });
  });

  it('vale com a caçada no andar', () => {
    expect(ir(cenario('pedra_eco', [ev('invasores', { x: 2, y: 1 })]), 8, 5).estado.posicao).toEqual({ x: 8, y: 5 });
  });
});

describe('Bússola do Viajante', () => {
  it('só oferece o que se alcança sem passar por perigo, e o grupo chega lá', () => {
    // Os dois caminhos de volta fechados por uma armadilha e por um jato.
    const e = cenario('bussola', [ev('armadilha', { x: 5, y: 1 }, 'veneno'), ev('armadilha', { x: 5, y: 5 }, 'jato')]);
    const destinos = destinosDaBussola(e);
    expect(tem(destinos, 4, 5)).toBe(true);
    for (const [x, y] of [[1, 1], [5, 1], [5, 5], [8, 3], [4, 3]] as const) expect(tem(destinos, x, y)).toBe(false);
    for (const destino of destinos) expect(agir(e, { tipo: 'mover', destino }).estado.posicao).toEqual(destino);
  });

  it('para no meio se algo aparecer, e não se gasta', () => {
    const e = cenario('bussola', [], [ev('bau', { x: 8, y: 1 })]);
    const { estado } = agir(e, { tipo: 'mover', destino: { x: 8, y: 5 } });
    expect(estado.posicao).not.toEqual({ x: 8, y: 5 });
    expect(estado.reliquiaUsada).toBe(false);
    expect(destinosDaBussola(estado).length).toBeGreaterThan(0);
    expect(destinosDaBussola({ ...e, reliquia: null })).toEqual([]);
  });
});
