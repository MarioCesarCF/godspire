import { describe, expect, it } from 'vitest';
import { ANDARES_POR_BIOMA, BIOMAS, biomaDoAndar } from '../engine/dados/biomas';
import { CHAO, FUNDO, PAREDE, gerarMapa, indiceDe, pontoDe } from '../engine/mapa';
import { alturasDoAndar, ceuDo, fundoDo } from './alturas';
import { objetosAltos } from './altos';
import { ENFEITES } from './enfeites';
import { MARCAS, fimDoBioma, marcaDoAndar, type MarcaId } from './marcas';
import { DE_PAREDE_DAS_MARCAS, DE_TETO_DAS_MARCAS, PEQUENOS_DAS_MARCAS } from './objetosDasMarcas';
import { VARIACOES_DO_MODELO, modelo, temModelo } from './modelos';
import { naSala } from './temas';

const cena = (andar: number, semente: number) => ({ mapa: gerarMapa(semente, andar), semente, andar });

describe.each(BIOMAS.map((b, i) => [b.id, i * ANDARES_POR_BIOMA] as const))('alturas: %s', (bioma, base) => {
  const andares = [1, 4, 7, 10].map((a) => cena(base + a, a * 7));

  it('a sala do guardião é alta, os corredores e o acampamento não, e só há céu onde ele está desenhado', () => {
    for (const e of andares) {
      const { teto, aberto } = alturasDoAndar(e, bioma);
      const altura = (tipo: string) => {
        const p = e.mapa.eventos.find((ev) => ev.tipo === tipo)?.posicao;
        return p && teto[indiceDe(e.mapa.lado, p)];
      };
      expect(altura('boss')).toBeGreaterThan(1.5);
      expect(altura('descanso') ?? 1).toBe(1);
      expect([...teto].every((h) => h >= 1 && h <= 2.5)).toBe(true);
      if (aberto.includes(1)) expect(ceuDo(bioma)).toBeDefined();
    }
  });

  it('o que não se pisa tem o que mostrar embaixo', () => {
    for (const e of andares) if (e.mapa.casas.some((l) => l.includes(FUNDO))) expect(fundoDo(bioma)).toBeDefined();
  });

  it('as peças altas ficam acima da porta e das luzes, e dentro do teto', () => {
    for (const e of andares) {
      const alturas = alturasDoAndar(e, bioma);
      for (const o of objetosAltos(e, bioma, alturas).filter((o) => o.nome.startsWith('alto_'))) {
        const zs = (o.malha ?? []).flatMap((f) => f.pontos.map((p) => p[2]));
        expect(Math.min(...zs), o.nome).toBeGreaterThan(0.9);
        expect(Math.max(...zs), o.nome).toBeLessThan(2.4);
      }
    }
  });
});

describe('marca de cada andar', () => {
  it('nunca repete a do andar anterior, e é sempre a mesma para a mesma semente', () => {
    for (let semente = 1; semente <= 20; semente++) {
      for (let andar = 1; andar <= 100; andar++) {
        const bioma = biomaDoAndar(andar).id;
        const { id } = marcaDoAndar({ semente, andar }, bioma);
        expect(marcaDoAndar({ semente, andar }, bioma).id).toBe(id);
        expect(MARCAS[id].biomas).toContain(bioma);
        if (andar % ANDARES_POR_BIOMA !== 1) expect(marcaDoAndar({ semente, andar: andar - 1 }, bioma).id).not.toBe(id);
      }
    }
  });

  it('o último andar do bioma é o mais carregado', () => {
    const { id, chance } = marcaDoAndar({ semente: 3, andar: 20 }, 'catacumbas');
    expect(fimDoBioma(20)).toBe(true);
    expect(chance.chao).toBeGreaterThan(MARCAS[id].chance.chao);
  });

  it('as caveiras da parede são demoníacas no Abismo, e só nele', () => {
    const paredes = (bioma: string, primeiro: number) =>
      new Set([1, 2, 3, 4, 5].flatMap((semente) => Array.from({ length: ANDARES_POR_BIOMA }, (_, i) => Object.keys(marcaDoAndar({ semente, andar: primeiro + i }, bioma).parede ?? {})).flat()));
    expect([...paredes('abismo', 81)].filter((n) => n.startsWith('cranios'))).toEqual(['cranios_demoniacos']);
    expect(temModelo('parede', 'cranios_demoniacos')).toBe(true);
    for (const [bioma, primeiro] of [['gelo', 21], ['vulcao', 51]] as const) expect([...paredes(bioma, primeiro)].filter((n) => n.startsWith('cranios'))).toEqual(['cranios']);
  });

  it('tudo o que uma marca espalha tem desenho', () => {
    // Os que não têm modelo são pintados na pedra, e são os mesmos dos biomas.
    const pintados = new Set(Object.values(ENFEITES).flatMap((e) => [...Object.keys(e.parede), ...Object.keys(e.chao)]));
    for (const id of Object.keys(MARCAS) as MarcaId[]) {
      for (const nome of Object.keys(MARCAS[id].parede ?? {})) expect(temModelo('parede', nome) || pintados.has(nome), nome).toBe(true);
      for (const nome of Object.keys(MARCAS[id].chao ?? {})) expect(temModelo('pequeno', nome) || pintados.has(nome), nome).toBe(true);
      for (const nome of Object.keys(MARCAS[id].teto ?? {})) expect(temModelo('teto', nome), nome).toBe(true);
    }
    for (const [porte, lista] of [['pequeno', PEQUENOS_DAS_MARCAS], ['parede', DE_PAREDE_DAS_MARCAS], ['teto', DE_TETO_DAS_MARCAS]] as const) {
      for (const nome of Object.keys(lista)) {
        for (let v = 0; v < VARIACOES_DO_MODELO; v++) {
          const pontos = modelo(porte, nome, v).flatMap((f) => f.pontos);
          expect(pontos.length, nome).toBeGreaterThan(0);
          for (const [x, y, z] of pontos) {
            expect(Math.max(Math.abs(x), Math.abs(y)), nome).toBeLessThanOrEqual(0.5);
            expect(z, nome).toBeGreaterThanOrEqual(-0.05);
            expect(z, nome).toBeLessThanOrEqual(1.01);
          }
        }
      }
    }
  });
});

it('nada alto nasce solto no meio da sala', () => {
  const e = cena(64, 5);
  const { casas, lado, salas } = e.mapa;
  for (const o of objetosAltos(e, 'cidadela', alturasDoAndar(e, 'cidadela')).filter((o) => o.nome === 'coluna_inteira')) {
    const p = { x: Math.floor(o.x), y: Math.floor(o.y) };
    expect(casas[p.y]?.[p.x]).toBe(CHAO);
    expect([p.x - 1, p.x + 1].some((x) => casas[p.y]?.[x] === PAREDE)).toBe(true);
    expect(pontoDe(lado, indiceDe(lado, p))).toEqual(p);
    expect(salas.some((s) => naSala(s, p)) || casas.some((l) => l.includes(FUNDO))).toBe(true);
  }
});
