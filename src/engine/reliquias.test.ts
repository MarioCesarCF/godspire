import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { equiparReliquia } from './cidade';
import { BIOMAS, biomaDoAndar } from './dados/biomas';
import { CHANCE_DE_RELIQUIA, RELIQUIAS } from './dados/reliquias';
import { somaDaSorte } from './eventos';
import { agir, iniciarIncursao } from './incursao';
import { agirNaTorre, entrarNaTorre, novoJogo, voltarACidade } from './jogo';
import { escadaDe, gerarMapa, indiceDe, mesmoPonto } from './mapa';
import { passosDesde } from './grade';
import { atributosFinais } from './personagem';
import { chanceDeReliquia, esconderReliquia, sortearReliquia } from './reliquias';
import type { EstadoIncursao, EstadoJogo, EventoMapa, ReliquiaId, Reliquias } from './types';

const SEMENTES = Array.from({ length: 1500 }, (_, i) => i + 1);
const IDS = Object.keys(RELIQUIAS) as ReliquiaId[];
/** Sorte de sobra: a chance fica no máximo. */
const MUITA = 1e6;
const bau: EventoMapa = { id: 'reliquia-1', tipo: 'reliquia', posicao: { x: 3, y: 1 } };
const doBau = (eventos: EventoMapa[]) => eventos.find((ev) => ev.tipo === 'reliquia');

const jogo = (muda: Partial<EstadoJogo> = {}): EstadoJogo => ({ ...novoJogo({ nome: 'Ana', classe: 'guerreiro', retrato: 0 }, 1), ...muda });
/** O grupo num corredor com o baú duas casas à frente. */
function comBau(base: EstadoJogo, eventos: EventoMapa[] = [bau]): EstadoJogo {
  const j = entrarNaTorre(base, 1, 7).jogo;
  if (!j.incursao) throw new Error('sem incursão');
  const mapa = mapaDe(['########', '#......#', '########'], { x: 1, y: 1 }, eventos);
  const e: EstadoIncursao = { ...j.incursao, mapa, posicao: mapa.entrada, resolvidos: [], conhecidos: eventos.map((ev) => ev.id), testados: [], inimigos: {}, reveladas: Array<boolean>(mapa.lado ** 2).fill(true) };
  return { ...j, incursao: e };
}
const abrir = (j: EstadoJogo) => agirNaTorre(j, { tipo: 'mover', destino: bau.posicao });

describe('chance de relíquia', () => {
  it('cresce com a soma da Sorte, da base até o máximo', () => {
    const { base, porPontoDeSorte, maxima } = CHANCE_DE_RELIQUIA;
    expect(chanceDeReliquia(0)).toBe(base);
    expect(chanceDeReliquia(100)).toBeCloseTo(base + 100 * porPontoDeSorte);
    expect(chanceDeReliquia(MUITA)).toBe(maxima);
  });

  it('soma a Sorte de quem está de pé; o caído não conta', () => {
    const grupo = [heroi({ id: 'a', classe: 'ladino', nivel: 40 }), heroi({ id: 'b', nivel: 40 })];
    const e = incursaoEm(mapaDe(['###', '#.#', '###'], { x: 1, y: 1 }), grupo);
    const [a, b] = grupo.map((p) => atributosFinais(p).sor);
    expect(somaDaSorte(e)).toBeCloseTo((a ?? 0) + (b ?? 0));
    expect(somaDaSorte({ ...e, grupo: e.grupo.map((m, i) => (i === 0 ? { ...m, pv: 0 } : m)) })).toBeCloseTo(b ?? 0);
  });

  it('a frequência no mapa segue a chance', () => {
    const mapa = gerarMapa(1, 5);
    const quantos = (soma: number): number => SEMENTES.filter((s) => doBau(esconderReliquia(s, 5, {}, soma, mapa).eventos)).length / SEMENTES.length;
    expect(quantos(MUITA)).toBeGreaterThan(0.04);
    expect(quantos(MUITA)).toBeLessThan(0.08);
    expect(quantos(0)).toBeLessThan(0.015);
  });
});

describe('baú de relíquia no andar', () => {
  it('o resto do mapa não muda, e a casa é livre, de sala comum e alcançável', () => {
    for (const { id } of BIOMAS) {
      const andar = 1 + BIOMAS.findIndex((b) => b.id === id) * 10 + 4;
      const mapa = gerarMapa(3, andar);
      const alcancadas = passosDesde(mapa.casas.map((l) => [...l]), mapa.entrada);
      const salaDe = (p: { x: number; y: number }) =>
        mapa.salas.find((s) => p.x >= s.x && p.y >= s.y && p.x < s.x + s.largura && p.y < s.y + s.altura);
      let postos = 0;
      for (const s of SEMENTES.slice(0, 500)) {
        const depois = esconderReliquia(s, andar, {}, MUITA, mapa);
        const ev = doBau(depois.eventos);
        expect(depois).toEqual(ev ? { ...mapa, eventos: [...mapa.eventos, ev] } : mapa);
        if (!ev) continue;
        postos++;
        const sala = salaDe(ev.posicao);
        expect(sala).toBeDefined();
        expect(alcancadas.has(indiceDe(mapa.lado, ev.posicao))).toBe(true);
        expect(mapa.eventos.some((x) => mesmoPonto(x.posicao, ev.posicao))).toBe(false);
        const reservadas = [mapa.entrada, ...mapa.eventos.filter((x) => x.tipo === 'boss' || x.tipo === 'descanso').map((x) => x.posicao)];
        for (const r of reservadas) expect(salaDe(r)).not.toBe(sala);
      }
      expect(postos).toBeGreaterThan(0);
    }
  });

  it('o bioma que já deu a sua não gera outra; os outros ainda geram', () => {
    const s = SEMENTES.find((x) => doBau(esconderReliquia(x, 5, {}, MUITA, gerarMapa(x, 5)).eventos)) ?? 0;
    const mapa = gerarMapa(s, 5);
    expect(doBau(esconderReliquia(s, 5, { goblins: 'trevo' }, MUITA, mapa).eventos)).toBeUndefined();
    expect(doBau(esconderReliquia(s, 5, { gelo: 'trevo' }, MUITA, mapa).eventos)).toBeDefined();
  });

  it('com as 10, nenhuma aparece em andar nenhum', () => {
    const todas = Object.fromEntries(BIOMAS.map((b, i) => [b.id, IDS[i]])) as Reliquias;
    for (let andar = 5; andar <= 95; andar += 10) {
      const mapa = gerarMapa(1, andar);
      for (const s of SEMENTES.slice(0, 200)) expect(esconderReliquia(s, andar, todas, MUITA, mapa)).toBe(mapa);
    }
  });

  it('vale ao entrar na torre e ao subir, sem aviso antes de a tocha alcançar o baú', () => {
    const grupo = ['a', 'b', 'c', 'd'].map((id) => heroi({ id, classe: 'ladino', nivel: 100, raridade: 'lendario' }));
    const entrar = (semente: number) => iniciarIncursao({ semente, andar: 1, recorde: 1, grupo, idPrincipal: 'a' });
    const entradas = SEMENTES.slice(0, 100).map(entrar);
    const com = entradas.filter((p) => doBau(p.estado.mapa.eventos));
    expect(com.length).toBeGreaterThan(0);
    for (const { estado, acontecimentos } of com) {
      if (estado.conhecidos.includes('reliquia-1')) continue;
      expect(JSON.stringify(acontecimentos)).not.toContain('reliquia');
    }
    // Chega ao andar 2 pela escada, com a chave na mão.
    const subidos = entradas.flatMap(({ estado }) => {
      const pe = escadaDe(estado.mapa)?.pe;
      return pe ? [agir({ ...estado, temChave: true, posicao: pe, reliquiaUsada: true }, { tipo: 'subir' }).estado] : [];
    });
    expect(subidos).toHaveLength(entradas.length);
    expect(subidos.every((e) => e.andar === 2 && !e.reliquiaUsada)).toBe(true);
    expect(subidos.some((e) => doBau(e.mapa.eventos))).toBe(true);
  });
});

describe('sorteio de qual sai', () => {
  it('nunca repete, e todas podem sair', () => {
    const vistas = new Set<ReliquiaId>();
    for (const s of SEMENTES.slice(0, 200)) {
      let reliquias: Reliquias = {};
      for (const { id } of BIOMAS) reliquias = { ...reliquias, [id]: sortearReliquia(s, 1, `x-${id}`, reliquias) };
      const minhas = Object.values(reliquias);
      expect(new Set(minhas).size).toBe(BIOMAS.length);
      minhas.forEach((id) => vistas.add(id));
    }
    expect(vistas.size).toBe(IDS.length);
  });
});

describe('achar e guardar', () => {
  it('o baú dá a relíquia na hora, uma vez só, pelo bioma do andar', () => {
    const { jogo: j, acontecimentos } = abrir(comBau(jogo()));
    const achou = acontecimentos.find((a) => a.tipo === 'achou_reliquia');
    if (achou?.tipo !== 'achou_reliquia') throw new Error('não achou');
    expect(achou.bioma).toBe(biomaDoAndar(1).id);
    expect(j.reliquias).toEqual({ [achou.bioma]: achou.reliquia });
    expect(j.reliquia).toBeNull();
    expect(j.incursao?.reliquia).toBeNull();
    const volta = agirNaTorre(agirNaTorre(j, { tipo: 'mover', destino: { x: 1, y: 1 } }).jogo, { tipo: 'mover', destino: bau.posicao });
    expect(volta.acontecimentos.some((a) => a.tipo === 'achou_reliquia')).toBe(false);
  });

  it('a derrota não tira a relíquia', () => {
    const emboscada: EventoMapa = { id: 'boss-1', tipo: 'boss', posicao: { x: 5, y: 1 } };
    const base = jogo();
    const achada = abrir(comBau(base, [bau, emboscada])).jogo;
    if (!achada.incursao) throw new Error('sem incursão');
    const fraca = { ...achada, incursao: { ...achada.incursao, grupo: achada.incursao.grupo.map((m) => ({ ...m, pv: 1 })) } };
    let j: EstadoJogo = fraca;
    for (let i = 0; i < 5 && j.incursao?.situacao === 'explorando'; i++) j = agirNaTorre(j, { tipo: 'mover', destino: emboscada.posicao }).jogo;
    expect(j.incursao?.situacao).toBe('derrotado');
    const cidade = voltarACidade(j, 1, 1);
    expect(cidade.reliquias).toEqual(achada.reliquias);
    expect(Object.values(cidade.reliquias)).toHaveLength(1);
  });

  it('cair por um alçapão e voltar não devolve o uso do andar', () => {
    const alcapao: EventoMapa = { id: 'armadilha-1', tipo: 'armadilha', armadilha: 'alcapao', posicao: { x: 2, y: 1 } };
    const base = tudoRevelado(incursaoEm(mapaDe(['####', '#..#', '####'], { x: 1, y: 1 }, [alcapao]), [heroi({ nivel: 90 })], 85));
    const { estado } = agir({ ...base, reliquiaUsada: true }, { tipo: 'mover', destino: { x: 2, y: 1 } });
    expect(estado.andar).toBe(84);
    expect(estado.reliquiaUsada).toBe(true);
    expect(doBau(estado.mapa.eventos)).toBeUndefined();
  });
});

describe('equipar', () => {
  const dono = jogo({ reliquias: { goblins: 'trevo', gelo: 'botas' } });

  it('uma por vez, troca e tira', () => {
    const com = equiparReliquia(dono, 'trevo');
    expect(com.reliquia).toBe('trevo');
    expect(equiparReliquia(com, 'botas').reliquia).toBe('botas');
    expect(equiparReliquia(com, null).reliquia).toBeNull();
  });

  it('recusa a que o jogador não tem, e tudo com o grupo na torre', () => {
    expect(() => equiparReliquia(dono, 'sino')).toThrow('não tem');
    expect(() => equiparReliquia(entrarNaTorre(dono, 1, 1).jogo, 'trevo')).toThrow('torre');
  });

  it('a equipada entra na torre com o grupo', () => {
    const j = entrarNaTorre(equiparReliquia(dono, 'botas'), 1, 1).jogo;
    expect(j.incursao).toMatchObject({ reliquia: 'botas', reliquias: dono.reliquias, reliquiaUsada: false });
  });
});
