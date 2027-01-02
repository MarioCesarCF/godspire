import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { raioDaTocha } from './eventos';
import { assentos, caminho, casasIluminadas, transitavel } from './exploracao';
import { passosDesde } from './grade';
import { CHAO, gerarMapa, indiceDe, pontoDe } from './mapa';
import { agir, podeDescansar, podePreparar } from './incursao';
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

  it('não passa entre duas paredes que só se tocam na quina, mas mostra a parede do canto', () => {
    const fechada = casasIluminadas(incursaoEm(mapaDe(['#####', '#.###', '##..#', '#####'], inicio)), 3);
    expect(fechada).not.toContainEqual({ x: 2, y: 2 });
    expect(fechada).not.toContainEqual({ x: 3, y: 2 });
    expect(fechada).toContainEqual({ x: 0, y: 0 });
    const comUmLado = casasIluminadas(incursaoEm(mapaDe(['#####', '#..##', '##..#', '#####'], inicio)), 3);
    expect(comUmLado).toContainEqual({ x: 2, y: 2 });
  });

  it('não mostra chão de sala secreta antes de a porta ser achada', () => {
    let comSecreta = 0;
    for (let semente = 1; semente <= 30; semente++) {
      for (const andar of [1, 4, 9]) {
        const mapa = gerarMapa(semente * 7919, andar);
        if (!mapa.eventos.some((ev) => ev.tipo === 'porta_secreta')) continue;
        comSecreta++;
        const e = incursaoEm(mapa);
        const conhecido = passosDesde(mapa.casas.map((l) => [...l]), mapa.entrada);
        for (const i of conhecido.keys()) {
          const vistas = casasIluminadas({ ...e, posicao: pontoDe(mapa.lado, i) }, 3).filter((p) => mapa.casas[p.y]?.[p.x] === CHAO);
          expect(vistas.every((p) => conhecido.has(indiceDe(mapa.lado, p)))).toBe(true);
        }
      }
    }
    expect(comSecreta).toBeGreaterThan(20);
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

describe('acampamento', () => {
  const fogo: EventoMapa = { id: 'descanso-1', tipo: 'descanso', posicao: { x: 3, y: 3 } };
  const ACAMPAMENTO = ['#######', '#######', '##...##', '#....##', '##...##', '#######'];
  const chegada = (() => {
    const e = tudoRevelado(incursaoEm(mapaDe(ACAMPAMENTO, { x: 1, y: 3 }, [fogo])));
    return { ...e, conhecidos: [fogo.id] };
  })();
  const ir = (x: number, y: number) => agir(chegada, { tipo: 'mover', destino: { x, y } }).estado;

  it('ninguém pisa na fogueira, mas a luz passa por ela', () => {
    expect(transitavel(chegada, fogo.posicao)).toBe(false);
    expect(() => ir(3, 3)).toThrow('fora de alcance');
    expect(casasIluminadas(ir(2, 3), 2)).toContainEqual({ x: 4, y: 3 });
  });

  it('descansa em qualquer das quatro pedras, e em nenhuma outra casa', () => {
    expect(assentos(chegada, fogo)).toHaveLength(4);
    for (const { x, y } of assentos(chegada, fogo)) expect(podeDescansar(ir(x, y))).toBe(true);
    for (const [x, y] of [[2, 2], [4, 4]] as const) expect(podeDescansar(ir(x, y))).toBe(false);
  });

  it('descansa uma vez só; prepara o grupo em outra pedra e de novo na volta', () => {
    let e = agir(ir(2, 3), { tipo: 'descansar' }).estado;
    for (const destino of [{ x: 4, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 3 }]) {
      e = agir(e, { tipo: 'mover', destino }).estado;
      expect(podeDescansar(e)).toBe(false);
      expect(podePreparar(e)).toBe(destino.x !== 1);
    }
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
    expect(estado.posicao).toEqual({ x: 13, y: 1 });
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
