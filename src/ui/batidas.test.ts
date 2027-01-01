import { describe, expect, it } from 'vitest';
import type { EventoCombate, ResultadoCombate } from '../engine/types';
import { TEMPOS, agruparEmBatidas, type Batida } from './batidas';
import { lutaComDeTudo } from './luta-teste';
import { reproduzir } from './reproducao';

const batidasDe = (r: ResultadoCombate, ehArqueiro = (id: string): boolean => id === 'arqueiro_arcano') =>
  agruparEmBatidas(r, reproduzir(r), ehArqueiro);

/** Cada batida com os eventos do log que ela cobre. */
const comEventos = (r: ResultadoCombate): [Batida, EventoCombate[]][] => {
  let de = 0;
  return batidasDe(r).map((b) => {
    const eventos = r.log.slice(de, b.ultimo + 1);
    de = b.ultimo + 1;
    return [b, eventos];
  });
};
const LUTAS = Array.from({ length: 40 }, (_, i) => lutaComDeTudo(i + 1));
const TODAS = LUTAS.flatMap(comEventos);

const acao = (habilidade: string, ator = 'a'): EventoCombate => ({ tipo: 'acao', tempo: 0, ator, habilidade, semPm: false });
const dano = (alvo: string, valor: number, critico = false): EventoCombate => ({ tipo: 'dano', alvo, valor, critico, pvRestante: 100 - valor });
/** A primeira batida de uma luta escrita à mão. */
const umaBatida = (...log: EventoCombate[]): Batida | undefined => {
  const base = lutaComDeTudo(1).combatentes[0]!;
  const combatentes = ['a', 'x', 'y'].map((id) => ({ ...base, id, nome: id.toUpperCase() }));
  return batidasDe({ vencedor: 'aliado', acoes: 1, inicio: combatentes.map(() => ({ pv: 100, pm: 100 })), log, combatentes }, () => false)[0];
};

describe('agruparEmBatidas', () => {
  it('cobre o log inteiro, sem perder nem repetir evento', () => {
    for (const r of LUTAS) {
      const batidas = comEventos(r);
      expect(batidas.flatMap(([, eventos]) => eventos)).toEqual(r.log);
      expect(batidas.every(([, eventos]) => eventos.length > 0)).toBe(true);
      expect(batidas.filter(([b]) => b.tipo === 'acao')).toHaveLength(r.log.filter((e) => e.tipo === 'acao').length);
      expect(batidas.at(-1)?.[0]).toMatchObject({ tipo: 'fim', duracao: 0 });
    }
  });

  it('o golpe que mata na hora voa até o alvo e não mostra número', () => {
    const b = umaBatida(acao('sentenca_divina'), { tipo: 'fulminou', alvo: 'x' }, { tipo: 'queda', alvo: 'x' });
    expect(b).toMatchObject({ forma: 'magia', elemento: 'luz', alvos: [{ id: 'x', fulminado: true, atacado: true, caiu: true, golpes: [] }] });
  });

  it('a soma dos números na tela é a do log', () => {
    const somaDe = (tipos: string[], es: EventoCombate[]) =>
      es.reduce((s, e) => s + (tipos.includes(e.tipo) && 'valor' in e ? e.valor : 0), 0);
    for (const [b, eventos] of TODAS) {
      const golpes = b.alvos.flatMap((a) => a.golpes);
      const naTela = (efeito: string) => golpes.reduce((s, g) => s + (g.efeito === efeito ? (g.valor ?? 0) : 0), 0);
      expect(naTela('dano')).toBe(somaDe(['dano', 'dano_veneno'], eventos));
      expect(naTela('cura')).toBe(somaDe(['cura'], eventos));
    }
  });

  it('golpe em área acerta todos na mesma batida, sem demorar mais', () => {
    const b = umaBatida(acao('bola_de_fogo'), dano('x', 10), dano('y', 20));
    expect(b?.alvos.map((a) => [a.id, a.atacado, a.golpes.length])).toEqual([['x', true, 1], ['y', true, 1]]);
    expect(b).toMatchObject({ forma: 'magia', elemento: 'fogo', preparo: TEMPOS.preparo, duracao: TEMPOS.preparo + TEMPOS.impacto });
  });

  it('golpes de inimigo que são fogo só no nome têm o desenho de fogo e seguem sem elemento', () => {
    for (const habilidade of ['labareda', 'sopro_de_fogo', 'chuva_infernal', 'fogo_sagrado', 'chamas_negras']) {
      const b = umaBatida(acao(habilidade), dano('x', 10));
      expect(b).toMatchObject({ forma: 'magia', elemento: 'fogo', alvos: [{ golpes: [{ elemento: null }] }] });
    }
  });

  it('golpes repetidos no mesmo alvo ficam em sequência e somam tempo', () => {
    const b = umaBatida(acao('ataque'), dano('x', 10), dano('x', 12), dano('x', 14));
    expect(b?.alvos[0]?.golpes.map((g) => g.valor)).toEqual([10, 12, 14]);
    expect(b?.duracao).toBe(TEMPOS.preparo + TEMPOS.impacto + 2 * TEMPOS.golpeRepetido);
  });

  it('o que o atacante absorve de cada golpe vira um número só, e ele não conta como atacado', () => {
    const cura = (valor: number): EventoCombate => ({ tipo: 'cura', alvo: 'a', valor, pvRestante: 50 });
    const b = umaBatida(acao('ataque'), dano('x', 10), cura(3), dano('y', 10), cura(4));
    expect(b?.alvos.find((a) => a.id === 'a')).toMatchObject({ atacado: false, golpes: [{ efeito: 'cura', valor: 7 }] });
    expect(b?.duracao).toBe(TEMPOS.preparo + TEMPOS.impacto);
  });

  it('os venenos da mesma vítima somam numa batida; os de outra, em outra', () => {
    const tique = (alvo: string, valor: number, pvRestante: number): EventoCombate => ({ tipo: 'dano_veneno', alvo, valor, pvRestante });
    const b = umaBatida(tique('x', 5, 95), tique('x', 8, 87), tique('y', 9, 91));
    expect(b).toMatchObject({ tipo: 'veneno', ultimo: 1, linha: 'X sofre 13 de veneno (PV 87)', preparo: 0, duracao: TEMPOS.veneno });
    expect(b?.alvos[0]?.golpes).toMatchObject([{ valor: 13, elemento: 'veneno' }]);
  });

  it('cada queda segura a batida, também a do veneno', () => {
    const queda = (alvo: string): EventoCombate => ({ tipo: 'queda', alvo });
    const area = umaBatida(acao('bola_de_fogo'), dano('x', 100), queda('x'), dano('y', 100), queda('y'));
    expect(area?.duracao).toBe(TEMPOS.preparo + TEMPOS.impacto + 2 * TEMPOS.queda);
    expect(area?.alvos.every((a) => a.caiu)).toBe(true);
    const veneno = umaBatida({ tipo: 'dano_veneno', alvo: 'x', valor: 100, pvRestante: 0 }, queda('x'));
    expect(veneno?.duracao).toBe(TEMPOS.veneno + TEMPOS.queda);
  });

  it('no impacto toca um golpe só, o crítico antes dos outros, e a queda junto', () => {
    const b = umaBatida(acao('ataque'), { tipo: 'esquiva', alvo: 'y' }, dano('x', 10), dano('x', 90, true), { tipo: 'queda', alvo: 'x' });
    expect(b?.som).toEqual({ preparo: 'ataque', impacto: ['critico', 'queda'] });
    expect(umaBatida(acao('ataque'), { tipo: 'esquiva', alvo: 'x' })?.som.impacto).toEqual(['esquiva']);
  });

  it('diz como o golpe chega: magia, flecha do arqueiro, corpo a corpo, ou nada', () => {
    const formas = new Map<string, Set<Batida['forma']>>();
    for (const [b, [e]] of TODAS) {
      if (e?.tipo === 'acao') formas.set(e.habilidade, (formas.get(e.habilidade) ?? new Set()).add(b.forma));
    }
    expect([...(formas.get('chuva_elemental') ?? [])]).toEqual(['flecha']);
    expect([...(formas.get('praga') ?? [])]).toEqual(['magia']);
    expect([...(formas.get('golpe_dilacerante') ?? [])]).toEqual(['corpo']);
    expect([...(formas.get('curar') ?? [])]).toEqual([null]);
    expect([...(formas.get('maldicao_da_carne') ?? [])]).toEqual(['magia']);
  });
});
