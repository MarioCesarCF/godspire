import { describe, expect, it } from 'vitest';
import { ARMADILHAS, MAPA, PLANTAS } from './dados/balanceamento';
import { BIOMAS, biomaDoAndar } from './dados/biomas';
import { passosDesde } from './grade';
import { CHAO, FUNDO, PAREDE, PORTA_SECRETA, casasDoEvento, ehPatrulha, escadaDe, gerarMapa, indiceDe, mesmoPonto, paredeDaArmadilha, pontoDe, sobTetoAlto, vizinhos } from './mapa';
import type { Mapa } from './types';

/** Trinta de cada bioma. */
const MAPAS = Array.from({ length: 300 }, (_, i) => ({ ...gerarMapa(i + 1, 1 + ((i * 13) % 100)), andar: 1 + ((i * 13) % 100) }));
const doBioma = (id: string) => MAPAS.filter((m) => biomaDoAndar(m.andar).id === id);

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

  it('tem o tamanho certo e salas que bastam para as lutas', () => {
    for (const m of MAPAS) {
      const lado = (m.andar >= MAPA.topo.desde ? MAPA.topo.malha : MAPA.malha) * MAPA.bloco;
      expect(m.lado).toBe(lado);
      expect(m.casas).toHaveLength(lado);
      expect(m.casas.every((linha) => linha.length === lado && /^[#.+~]+$/.test(linha))).toBe(true);
      expect(m.salas.length).toBeGreaterThanOrEqual(7);
      expect(m.salas.length).toBeLessThanOrEqual(m.andar >= MAPA.topo.desde ? MAPA.topo.salasMax : MAPA.salasMax);
      expect(m.eventos.filter((e) => e.tipo === 'luta' && !ehPatrulha(e))).toHaveLength(m.andar >= MAPA.topo.desde ? MAPA.topo.lutas : MAPA.lutas);
    }
  });

  it('as salas não se encostam e têm o lado da planta', () => {
    for (const m of MAPAS) {
      const planta = PLANTAS[biomaDoAndar(m.andar).id];
      m.salas.forEach((a, i) => {
        // O salão, o trono e a sala secreta têm medida própria.
        expect(Math.min(a.largura, a.altura)).toBeGreaterThanOrEqual(2);
        expect(Math.max(a.largura, a.altura)).toBeLessThanOrEqual(Math.max(5, planta.lado[1]));
        for (const b of m.salas.slice(i + 1)) {
          expect(a.x + a.largura < b.x || b.x + b.largura < a.x || a.y + a.altura < b.y || b.y + b.altura < a.y).toBe(true);
        }
      });
    }
  });

  it('o caminho até o guardião fica na média de quando a planta era uma só, com folga de 10%', () => {
    for (const { id } of BIOMAS) {
      const mapas = doBioma(id);
      const media = mapas.reduce((soma, m) => soma + (passosDesde(m.casas.map((l) => [...l]), m.entrada).get(indiceDe(m.lado, escadaDe(m)!.pe)) ?? NaN), 0) / mapas.length;
      const antes = id === 'deuses' ? 52.7 : 38.3;
      expect(media, id).toBeGreaterThan(antes * 0.9);
      expect(media, id).toBeLessThan(antes * 1.1);
    }
  });

  it('cada bioma tem a sua planta', () => {
    const casasDe = (id: string, casa: string): number => doBioma(id).reduce((n, m) => n + m.casas.join('').split(casa).length - 1, 0) / doBioma(id).length;
    for (const id of ['goblins', 'catacumbas', 'elfos']) expect(casasDe(id, FUNDO), id).toBe(0);
    for (const id of ['gelo', 'ruinas', 'bosque', 'vulcao', 'cidadela', 'abismo', 'deuses']) expect(casasDe(id, FUNDO), id).toBeGreaterThan(8);
    // Os elfos: o que há de um lado há do outro, fora a sala secreta e o que se perdeu por não ter ligação.
    for (const m of doBioma('elfos').filter((m) => !m.eventos.some((e) => e.tipo === 'porta_secreta'))) {
      for (const linha of m.casas) expect([...linha].reverse().join('')).toBe(linha);
    }
    // A avenida: do pórtico se vê o trono em linha reta, sem parede no meio.
    for (const m of doBioma('deuses')) {
      const boss = m.eventos.find((e) => e.tipo === 'boss')!.posicao;
      expect(m.entrada.x).toBe(boss.x);
      for (let y = boss.y; y <= m.entrada.y; y++) expect(m.casas[y]?.[boss.x]).not.toBe(PAREDE);
    }
  });

  it('os corredores têm a largura da planta', () => {
    for (const id of ['goblins', 'catacumbas', 'gelo', 'ruinas', 'vulcao', 'cidadela', 'abismo']) {
      let [corredor, largas] = [0, 0];
      for (const m of doBioma(id)) {
        const livre = (x: number, y: number): boolean =>
          m.casas[y]?.[x] === CHAO && !m.salas.some((s) => x >= s.x && y >= s.y && x < s.x + s.largura && y < s.y + s.altura);
        for (let y = 1; y < m.lado - 2; y++) {
          for (let x = 1; x < m.lado - 2; x++) {
            if (livre(x, y)) corredor++;
            if (livre(x, y) && livre(x + 1, y) && livre(x, y + 1) && livre(x + 1, y + 1)) largas++;
          }
        }
      }
      expect(largas / corredor, id).toBeLessThan(0.05);
    }
  });

  it('em quase todo andar dá para chegar ao boss sem passar pela casa de uma luta', () => {
    const livres = MAPAS.filter((m) => {
      const lutas = m.eventos.filter((e) => e.tipo === 'luta').map((e) => e.posicao);
      const casas = m.casas.map((linha, y) =>
        [...linha].map((casa, x) => (lutas.some((p) => p.x === x && p.y === y) ? PAREDE : casa)).join(''),
      );
      const boss = m.eventos.find((e) => e.tipo === 'boss');
      return boss && alcance({ ...m, casas }, false).has(indiceDe(m.lado, boss.posicao));
    });
    expect(livres.length / MAPAS.length).toBeGreaterThan(0.8);
  });

  it('a borda é sempre parede', () => {
    for (const m of MAPAS) {
      const borda = m.casas[0] + (m.casas[m.lado - 1] ?? '') + m.casas.map((l) => `${l[0]}${l[m.lado - 1]}`).join('');
      expect(borda).toMatch(/^#+$/);
    }
  });

  it('do andar 70 em diante só um andar a cada três tem descanso', () => {
    const tem = (andar: number): boolean =>
      gerarMapa(7, andar).eventos.some((e) => e.tipo === 'descanso');
    expect([69, 70, 71, 72, 99, 100].map(tem)).toEqual([true, false, false, true, true, false]);
    expect([60, 61, 62].every(tem)).toBe(true);
  });

  it('o acampamento tem chão em toda a volta e as pedras livres, e dá para ir a tudo sem pisar no fogo', () => {
    for (const m of MAPAS) {
      const fogo = m.eventos.find((e) => e.tipo === 'descanso')?.posicao;
      if (!fogo) {
        expect(m.andar).toBeGreaterThanOrEqual(MAPA.descansoRaroDesde);
        continue;
      }
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) expect(m.casas[fogo.y + dy]?.[fogo.x + dx]).toBe(CHAO);
      const pedras = vizinhos(m.lado, fogo).map((p) => indiceDe(m.lado, p));
      const ocupadas = [m.entrada, ...m.eventos.map((e) => e.posicao)].map((p) => indiceDe(m.lado, p));
      expect(pedras.filter((p) => ocupadas.includes(p))).toEqual([]);
      const casas = m.casas.map((linha, y) => [...linha].map((c, x) => (x === fogo.x && y === fogo.y ? PAREDE : c)).join(''));
      expect(alcance({ ...m, casas }, true).size).toBe(alcance(m, true).size - 1);
    }
  });

  it('do andar 51 em diante há duas emboscadas', () => {
    for (let semente = 1; semente <= 100; semente++) {
      const quantas = (andar: number): number =>
        gerarMapa(semente, andar).eventos.filter((e) => e.tipo === 'emboscada').length;
      expect([1, 50, 51, 100].map(quantas)).toEqual([1, 1, 2, 2]);
    }
  }, 30_000);

  it('tudo, menos o baú secreto, é alcançável sem porta secreta', () => {
    for (const m of MAPAS) {
      const semPorta = alcance(m, false);
      const comPorta = alcance(m, true);
      for (const tipo of ['boss', 'luta', 'bau']) {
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

  it('a porta da escada fica numa parede da sala do guardião, fora da casa dele', () => {
    for (const m of MAPAS) {
      const boss = m.eventos.find((e) => e.tipo === 'boss')?.posicao;
      const escada = escadaDe(m);
      if (!boss || !escada) throw new Error('andar sem escada');
      const { porta, pe } = escada;
      expect(m.casas[porta.y]?.[porta.x]).toBe(PAREDE);
      expect(m.casas[pe.y]?.[pe.x]).toBe(CHAO);
      expect(Math.abs(porta.x - pe.x) + Math.abs(porta.y - pe.y)).toBe(1);
      const naSala = m.salas.some((s) =>
        [boss, pe].every((p) => p.x >= s.x && p.y >= s.y && p.x < s.x + s.largura && p.y < s.y + s.altura),
      );
      expect(naSala).toBe(true);
      expect(mesmoPonto(pe, boss)).toBe(false);
    }
  });

  it('não põe dois eventos na mesma casa nem na entrada', () => {
    for (const m of MAPAS) {
      const casas = [m.entrada, ...m.eventos.map((e) => e.posicao)].map((p) => indiceDe(m.lado, p));
      expect(new Set(casas).size).toBe(casas.length);
    }
  });

  it('os tipos de armadilha se acumulam com os andares, com no máximo uma pedra', () => {
    const tiposEm = (andar: number) => Array.from({ length: 200 }, (_, i) => {
      const armadilhas = gerarMapa(i + 1, andar).eventos.filter((e) => e.tipo === 'armadilha').map((e) => e.armadilha);
      expect(armadilhas).toHaveLength(andar >= MAPA.topo.desde ? MAPA.topo.armadilhas : MAPA.armadilhas);
      expect(armadilhas.filter((a) => a === 'alcapao').length).toBeLessThanOrEqual(ARMADILHAS.alcapao.maximoPorAndar);
      expect(armadilhas.filter((a) => a === 'pedra').length).toBeLessThanOrEqual(ARMADILHAS.pedra.maximoPorAndar);
      return armadilhas;
    }).flat();
    const todos = ['espinhos', 'veneno', 'gelo', 'pedra', 'alarme', 'jato', 'dreno', 'alcapao'];
    for (const [andar, quantos] of [[1, 1], [10, 1], [11, 2], [20, 2], [21, 3], [50, 3], [61, 6], [70, 6], [91, 8], [100, 8]] as const) {
      expect([...new Set(tiposEm(andar))].sort()).toEqual(todos.slice(0, quantos).sort());
    }
    // Gelo não combina com lava, nem fogo com os elfos.
    expect([...new Set(tiposEm(51))].sort()).toEqual(['espinhos', 'jato', 'pedra', 'veneno']);
    expect([...new Set(tiposEm(60))].sort()).toEqual(['espinhos', 'jato', 'pedra', 'veneno']);
    expect([...new Set(tiposEm(75))].sort()).toEqual(['alarme', 'dreno', 'espinhos', 'gelo', 'pedra', 'veneno']);
    // No Abismo os corredores têm o vazio ao lado e o teto alto: nada de onde a pedra pender.
    expect([...new Set(tiposEm(85))].sort()).toEqual(['alarme', 'alcapao', 'dreno', 'espinhos', 'jato', 'veneno']);
  }, 30_000);

  it('a armadilha do bioma aparece na maioria dos andares dele', () => {
    for (const [andar, qual] of [[55, 'jato'], [75, 'dreno'], [85, 'alcapao']] as const) {
      const com = Array.from({ length: 200 }, (_, i) => gerarMapa(i + 1, andar)).filter((m) => m.eventos.some((e) => e.armadilha === qual));
      expect(com.length / 200).toBeGreaterThan(MAPA.chanceArmadilhaDoBioma - 0.05);
    }
  }, 30_000);

  it('do andar 91 em diante o andar é maior, com tudo ao alcance, e a borda segue fechada', () => {
    for (let semente = 1; semente <= 60; semente++) {
      const m = gerarMapa(semente, 91 + (semente % 10));
      expect(m.lado).toBe(MAPA.topo.malha * MAPA.bloco);
      expect(m.casas).toHaveLength(m.lado);
      expect([m.casas[0], m.casas[m.lado - 1], ...m.casas.map((l) => `${l[0]}${l[m.lado - 1]}`)].join('')).toMatch(/^#+$/);
      expect(m.salas.length).toBeGreaterThanOrEqual(MAPA.topo.salasMin);
      expect(m.salas.length).toBeLessThanOrEqual(MAPA.topo.salasMax);
      expect(m.eventos.filter((e) => e.tipo === 'luta')).toHaveLength(MAPA.topo.lutas);
      const ate = alcance(m, true);
      expect(m.eventos.every((e) => ate.has(indiceDe(m.lado, e.posicao)))).toBe(true);
      for (const jato of m.eventos.filter((e) => e.armadilha === 'jato')) expect(paredeDaArmadilha(m, jato.posicao)).toBeDefined();
    }
    expect(gerarMapa(1, 90).lado).toBe(MAPA.malha * MAPA.bloco);
  }, 30_000);

  it('em todo bioma, a armadilha fecha a passagem de beirada a beirada, e a volta é longa', () => {
    for (const m of BIOMAS.flatMap(({ id }) => doBioma(id))) {
      const casa = (x: number, y: number): string | undefined => m.casas[y]?.[x];
      const faixas = m.eventos.filter((e) => e.tipo === 'armadilha').map(casasDoEvento);
      const todas = m.eventos.flatMap(casasDoEvento).map((p) => indiceDe(m.lado, p));
      expect(new Set(todas).size).toBe(todas.length);
      for (const faixa of faixas) {
        const [xs, ys] = [faixa.map((p) => p.x), faixa.map((p) => p.y)];
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const deitada = y0 === y1 && casa(x0 - 1, y0) !== CHAO && casa(x1 + 1, y0) !== CHAO;
        const emPe = x0 === x1 && casa(x0, y0 - 1) !== CHAO && casa(x0, y1 + 1) !== CHAO;
        expect(deitada || emPe).toBe(true);
        expect(faixa.every((p) => casa(p.x, p.y) === CHAO)).toBe(true);
        // De um lado ao outro sem pisar nela.
        const grade = m.casas.map((linha) => [...linha]);
        for (const p of faixa) grade[p.y]![p.x] = PAREDE;
        const [antes, depois] = deitada ? [{ x: x0, y: y0 - 1 }, { x: x0, y: y0 + 1 }] : [{ x: x0 - 1, y: y0 }, { x: x0 + 1, y: y0 }];
        expect(passosDesde(grade, antes).get(indiceDe(m.lado, depois)) ?? Infinity).toBeGreaterThanOrEqual(MAPA.armadilhaLarga.volta);
      }
    }
  });

  it('a pedra só fica sob teto baixo, e o jato, ao lado de uma parede que não é a da porta', () => {
    let pedras = 0;
    for (const m of BIOMAS.flatMap(({ id }) => doBioma(id))) {
      const trono = m.eventos.find((e) => e.tipo === 'boss')?.posicao;
      for (const ev of m.eventos.filter((e) => e.armadilha === 'pedra')) {
        pedras++;
        expect(casasDoEvento(ev).some((p) => sobTetoAlto(m.casas, PLANTAS[biomaDoAndar(m.andar).id], m.entrada, trono, p))).toBe(false);
      }
      for (const ev of m.eventos.filter((e) => e.armadilha === 'jato')) {
        const parede = paredeDaArmadilha(m, ev.posicao);
        expect(parede && m.casas[parede.y]?.[parede.x]).toBe(PAREDE);
        expect(parede).not.toEqual(escadaDe(m)?.porta);
      }
    }
    expect(pedras).toBeGreaterThan(5);
  });

  it('parte dos andares tem sala secreta', () => {
    const comSecreta = MAPAS.filter((m) => m.eventos.some((e) => e.tipo === 'porta_secreta')).length;
    expect(comSecreta).toBeGreaterThan(MAPAS.length * 0.3);
    expect(comSecreta).toBeLessThan(MAPAS.length * 0.7);
  });
});
