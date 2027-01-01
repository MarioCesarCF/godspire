import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe } from '../engine/cenario-teste';
import type { ArmadilhaId, EstadoIncursao, EventoMapa } from '../engine/types';
import { ARMADILHAS } from '../engine/dados/balanceamento';
import { ritmoDoJato } from '../engine/exploracao';
import {
  GOLPE_DA_ARMADILHA,
  RESTO_DOS_ESPINHOS,
  chamaDoJato,
  desenhoDoBotao,
  marcasDeArmadilha,
  poeiraDoTeto,
  quedaDaPedra,
  saidaDosEspinhos,
} from './armadilhas';

const SALA = ['########', '#......#', '########'];
const armadilha = (armadilha?: ArmadilhaId): EventoMapa => ({
  id: 'a', tipo: 'armadilha', posicao: { x: 3, y: 1 }, ...(armadilha && { armadilha }),
});
const cena = (ev: EventoMapa, muda: Partial<EstadoIncursao> = {}): EstadoIncursao => ({
  ...incursaoEm(mapaDe(SALA, { x: 1, y: 1 }, [ev]), [heroi()]),
  conhecidos: [], resolvidos: [], desarmadas: [], ...muda,
});

describe('marcas das armadilhas', () => {
  it('só aparece depois de percebida ou pisada, com o botão de cada estado', () => {
    const botao = (muda: Partial<EstadoIncursao>) => marcasDeArmadilha(cena(armadilha('veneno'), muda)).map(desenhoDoBotao);
    expect(botao({})).toEqual([]);
    expect(botao({ conhecidos: ['a'] })).toEqual(['objetos/botao_veneno']);
    expect(botao({ resolvidos: ['a'] })).toEqual(['objetos/botao_acionado']);
    expect(botao({ conhecidos: ['a'], resolvidos: ['a'], desarmadas: ['a'] })).toEqual(['objetos/botao_quebrado']);
  });

  it('o alçapão percebido é um buraco, e o gasto tem tábuas por cima', () => {
    const botao = (muda: Partial<EstadoIncursao>) => marcasDeArmadilha(cena(armadilha('alcapao'), muda)).map(desenhoDoBotao);
    expect(botao({ conhecidos: ['a'] })).toEqual(['objetos/alcapao_aberto']);
    expect(botao({ resolvidos: ['a'] })).toEqual(['objetos/alcapao_tampado']);
  });

  it('a chama do jato só é grande quando ele queima, e avisa antes', () => {
    const em = { x: 3, y: 1 };
    const { acesoMs, apagadoMs } = ARMADILHAS.jato;
    const avisos = new Set<number>();
    for (let hora = 0; hora < acesoMs + apagadoMs; hora += 20) {
      const chama = chamaDoJato(em, hora);
      if (ritmoDoJato(em, hora).aceso) expect(chama).toBeGreaterThanOrEqual(0.6);
      else avisos.add(chama);
    }
    expect(avisos).toEqual(new Set([0, 0.25]));
    expect(marcasDeArmadilha(cena(armadilha('jato'), { conhecidos: ['a'] }))[0]?.parede).toMatchObject({ x: 3 });
  });

  it('na passagem larga, há uma marca em cada casa, e a chama do jato cobre todas', () => {
    const larga = mapaDe(['#####', '#...#', '#...#', '#...#', '#####'], { x: 1, y: 1 }, [
      { id: 'a', tipo: 'armadilha', posicao: { x: 2, y: 1 }, armadilha: 'jato', tambemEm: [{ x: 2, y: 2 }, { x: 2, y: 3 }] },
    ]);
    const marcas = marcasDeArmadilha({ ...cena(armadilha('jato'), { conhecidos: ['a'] }), mapa: larga });
    expect(marcas.map((m) => m.em.y)).toEqual([1, 2, 3]);
    expect(marcas.map((m) => m.parede?.y)).toEqual([0, undefined, 4]);
    expect(marcas.every((m) => m.chamaDe && m.dona.y === 1)).toBe(true);
  });

  it('armadilha sem tipo, de jogo salvo antigo, é de espinhos, que saem de uma parede ao lado', () => {
    const [marca] = marcasDeArmadilha(cena(armadilha(), { resolvidos: ['a'] }));
    expect(marca).toMatchObject({ qual: 'espinhos', parede: { x: 3 } });
  });

  it('a poeira só cai a um passo de uma pedra que ninguém percebeu nem pisou', () => {
    const aoLado = { posicao: { x: 2, y: 1 } };
    expect(poeiraDoTeto(cena(armadilha('pedra'), aoLado))).toEqual({ x: 3, y: 1 });
    expect(poeiraDoTeto(cena(armadilha('pedra')))).toBeUndefined();
    expect(poeiraDoTeto(cena(armadilha('gelo'), aoLado))).toBeUndefined();
    expect(poeiraDoTeto(cena(armadilha('pedra'), { ...aoLado, conhecidos: ['a'] }))).toBeUndefined();
    expect(poeiraDoTeto(cena(armadilha('pedra'), { ...aoLado, resolvidos: ['a'] }))).toBeUndefined();
  });
});

describe('golpes', () => {
  it('chegam no impacto e terminam no lugar em que a marca fica', () => {
    const { espinhos, pedra } = GOLPE_DA_ARMADILHA;
    expect([0, espinhos.impacto, espinhos.fim, Infinity].map(saidaDosEspinhos)).toEqual([0, 1, RESTO_DOS_ESPINHOS, RESTO_DOS_ESPINHOS]);
    expect([0, pedra.impacto, pedra.fim, Infinity].map(quedaDaPedra)).toEqual([0, 1, 0, 0]);
  });
});
