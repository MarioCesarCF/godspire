import { describe, expect, it } from 'vitest';
import { ENFEITES } from './enfeites';
import { ARMADILHAS } from '../engine/dados/balanceamento';
import { VARIACOES_DO_MODELO, espinhos, modelo, pedraNaCorrente, temModelo, type Malha, type Vetor } from './modelos';

const DO_ACAMPAMENTO = ['fogueira', 'assento', 'tenda', 'lenha', 'cama'];

describe('modelos dos enfeites', () => {
  it('todo objeto encostado de cada bioma tem modelo, e há sempre um pequeno para os corredores', () => {
    for (const { encosto, chao } of Object.values(ENFEITES)) {
      for (const nome of Object.keys(encosto)) expect(temModelo('grande', nome), nome).toBe(true);
      expect(Object.keys(chao).some((nome) => temModelo('pequeno', nome))).toBe(true);
    }
  });

  it('cabem numa casa, em pé no chão e abaixo do teto', () => {
    const nomes = [...DO_ACAMPAMENTO, ...Object.values(ENFEITES).flatMap((e) => Object.keys(e.encosto))];
    for (const nome of new Set(nomes)) {
      for (let v = 0; v < VARIACOES_DO_MODELO; v++) {
        const pontos = modelo('grande', nome, v).flatMap((f) => f.pontos);
        const eixo = (i: 0 | 1 | 2) => pontos.map((p: Vetor) => p[i]);
        expect(Math.min(...eixo(2)), nome).toBeGreaterThan(-0.06);
        expect(Math.max(...eixo(2)), nome).toBeLessThan(0.75);
        for (const i of [0, 1] as const) expect(Math.max(...eixo(i).map(Math.abs)), nome).toBeLessThan(0.55);
      }
    }
  });

  it('os ossos ficam rentes ao chão, dentro da casa', () => {
    for (const nome of ['ossos0', 'ossos1', 'ossos2']) {
      for (let v = 0; v < VARIACOES_DO_MODELO; v++) {
        const pontos = modelo('pequeno', nome, v).flatMap((f) => f.pontos);
        expect(Math.min(...pontos.map((p) => p[2])), nome).toBeGreaterThan(-0.01);
        expect(Math.max(...pontos.map((p) => p[2])), nome).toBeLessThan(0.12);
        expect(Math.max(...pontos.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])])), nome).toBeLessThan(0.35);
      }
    }
  });

  it('botões rentes ao chão; a pedra parada passa acima das cabeças e, caída, não atravessa o piso', () => {
    const alturas = (m: Malha) => m.flatMap((f) => f.pontos.map((p) => p[2]));
    for (const nome of [...Object.keys(ARMADILHAS), 'acionado', 'quebrado']) {
      expect(Math.min(...alturas(modelo('grande', `botao_${nome}`))), nome).toBeGreaterThan(-0.02);
      expect(Math.max(...alturas(modelo('grande', `botao_${nome}`))), nome).toBeLessThan(0.12);
    }
    for (const [queda, pe] of [[0, 0.72], [1, 0.02]] as const) {
      const pedra = alturas(pedraNaCorrente(queda));
      expect(Math.min(...pedra)).toBeCloseTo(pe);
      expect(Math.max(...pedra)).toBeLessThanOrEqual(1.0001);
    }
  });

  it('os espinhos crescem da base, sem recuar para trás dela', () => {
    expect(espinhos(0)).toEqual([]);
    const pontas = [0.35, 1].map((saida) => Math.max(...espinhos(saida).flatMap((f) => f.pontos.map((p) => p[2]))));
    expect(pontas[0]).toBeLessThan(pontas[1] ?? 0);
    expect(Math.min(...espinhos(1).flatMap((f) => f.pontos.map((p) => p[2])))).toBeCloseTo(0);
  });

  it('as faces de cima olham para cima', () => {
    for (const nome of ['pedras0', 'cogumelos']) {
      const malha = modelo('pequeno', nome);
      const topo = Math.max(...malha.flatMap((f) => f.pontos.map((p) => p[2])));
      const doTopo = malha.filter((f) => f.pontos.some((p) => p[2] === topo));
      expect(doTopo.length).toBeGreaterThan(0);
      for (const f of doTopo) expect(f.normal[2], nome).toBeGreaterThan(0);
    }
  });
});
