import { describe, expect, it } from 'vitest';
import { BIOMAS } from '../engine/dados/biomas';
import { mapaDe } from '../engine/cenario-teste';
import { gerarMapa } from '../engine/mapa';
import { colocar } from './malhas';
import { aberturasDaPassagem, folhaDaPassagem, lugarDaFolha, molduraDaPassagem, noVaoDaPassagem, paredeFurada } from './passagens';

describe('passagem secreta', () => {
  it('reta: abre só para o lado conhecido, com a folha numa das paredes', () => {
    const mapa = mapaDe(['#####', '#...#', '##+##', '##.##', '#####'], { x: 1, y: 1 });
    expect(aberturasDaPassagem(mapa, { x: 2, y: 2 })).toEqual([{ face: 0, folha: 1 }]);
  });

  it('no canto: a folha fica do lado em que o corredor não passa', () => {
    // Olhando do norte, o x da face vai para o leste.
    const praLeste = mapaDe(['#####', '#...#', '##+.#', '#####'], { x: 1, y: 1 });
    praLeste.casas[1] = '#..##';
    expect(aberturasDaPassagem(praLeste, { x: 2, y: 2 })).toEqual([{ face: 0, folha: -1 }]);
    const praOeste = mapaDe(['#####', '##..#', '#.+##', '#####'], { x: 3, y: 1 });
    expect(aberturasDaPassagem(praOeste, { x: 2, y: 2 })).toEqual([{ face: 0, folha: 1 }]);
  });

  it('em todo andar gerado há por onde entrar, e sobra o lado do corredor secreto', () => {
    let portas = 0;
    for (const andar of [3, 18, 28, 38, 48, 58, 68, 78, 88, 98]) {
      for (let semente = 1; semente <= 15; semente++) {
        const mapa = gerarMapa(semente, andar);
        const porta = mapa.eventos.find((ev) => ev.tipo === 'porta_secreta')?.posicao;
        if (!porta) continue;
        portas++;
        const aberturas = aberturasDaPassagem(mapa, porta);
        expect(aberturas.length).toBeGreaterThan(0);
        expect(aberturas.length).toBeLessThan(4);
      }
    }
    expect(portas).toBeGreaterThan(20);
  });

  it('todo bioma tem a sua, que deixa livre o meio do vão', () => {
    for (const { id } of BIOMAS) {
      for (const folha of [undefined, 1, -1] as const) {
        const malha = [...molduraDaPassagem(id), ...(folha ? colocar(folhaDaPassagem(id), lugarDaFolha(folha)) : [])];
        const pontos = malha.flatMap((f) => f.pontos);
        // Um `expect` por medida, e não por ponto: são dezenas de milhares.
        const extremos = (valores: number[]): [number, number] => valores.reduce(([de, ate], v) => [Math.min(de, v), Math.max(ate, v)], [Infinity, -Infinity]);
        expect(pontos.every(([x, y, z]) => Number.isFinite(x + y + z)), id).toBe(true);
        const [ys, zs] = [extremos(pontos.map((p) => p[1])), extremos(pontos.map((p) => p[2]))];
        expect(extremos(pontos.map((p) => Math.abs(p[0])))[1], id).toBeLessThan(0.62);
        expect(ys[0], id).toBeGreaterThan(-0.25);
        expect(ys[1], id).toBeLessThan(0.75);
        expect(zs[0], id).toBeGreaterThan(-0.06);
        expect(zs[1], id).toBeLessThan(1.06);
        expect(extremos(pontos.filter((p) => p[2] < 0.6).map((p) => Math.abs(p[0])))[0], id).toBeGreaterThan(0.14);
      }
    }
    expect(() => molduraDaPassagem('nenhum')).toThrow();
  });

  it('a parede só some no vão', () => {
    const cheia = new Uint8ClampedArray(32 * 32 * 4).fill(200);
    const furos = paredeFurada(cheia, 0).reduce((soma, f) => soma + f.material.pontos.filter((v, i) => i % 4 === 3 && v === 0).length, 0);
    let esperado = 0;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (noVaoDaPassagem((x + 0.5) / 32 - 0.5, (y + 0.5) / 32)) esperado++;
    expect(furos).toBe(esperado);
    expect(noVaoDaPassagem(0, 0.5)).toBe(true);
    expect(noVaoDaPassagem(0.4, 0.5)).toBe(false);
    expect(noVaoDaPassagem(0, 0.9)).toBe(false);
  });
});
