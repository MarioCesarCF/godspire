import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { ARMADILHAS, EXPLORACAO, INVENTARIO_VAZIO, LIMITE_POR_INCURSAO, ouroDoAndar } from './dados/balanceamento';
import { EFEITO_DA_RELIQUIA as R } from './dados/reliquias';
import { atributosNaTorre, chanceDeDesarmar, chancePercepcao, conteudoDoBau, melhorDoGrupo, pecaDoBau, raioDaTocha, somaDaSorte } from './eventos';
import { passoDoGrupo } from './exploracao';
import { passosDesde } from './grade';
import { agir, iniciarIncursao } from './incursao';
import { entrarNaTorre, limiteNaTorre, novoJogo } from './jogo';
import { indiceDe } from './mapa';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Personagem, ReliquiaId, TipoEventoMapa } from './types';

const SALA = ['########', '#......#', '########'];
const evento = (tipo: TipoEventoMapa, x = 4, armadilha?: ArmadilhaId): EventoMapa => ({ id: `${tipo}-1`, tipo, posicao: { x, y: 1 }, ...(armadilha && { armadilha }) });
const forte = (dados: Parameters<typeof heroi>[0] = {}): Personagem => heroi({ nivel: 30, ...dados });
const dupla = () => [forte(), forte({ id: 'l', nome: 'L', classe: 'ladino' })];

/** Num corredor com o evento à frente, já visto e parado. */
function cenario(reliquia: ReliquiaId | null, eventos: EventoMapa[] = [evento('luta')], grupo = dupla(), andar = 1): EstadoIncursao {
  const e = tudoRevelado(incursaoEm(mapaDe(SALA, { x: 1, y: 1 }, eventos), grupo, andar));
  const parados = eventos.map((v) => [v.id, { posicao: v.posicao, espera: 1e9, perseguindo: false, passos: 0 }]);
  return { ...e, reliquia, conhecidos: eventos.map((v) => v.id), inimigos: Object.fromEntries(parados) };
}
/** Armadilha que o grupo não notou: ele pisa nela. */
const semVer = (e: EstadoIncursao): EstadoIncursao => ({ ...e, conhecidos: [], testados: e.mapa.eventos.map((v) => v.id) });
const ir = (e: EstadoIncursao, x = 6) => agir(e, { tipo: 'mover', destino: { x, y: 1 } });
const lutaDe = (r: ReturnType<typeof agir>) => {
  const a = r.acontecimentos.find((x) => x.tipo === 'luta');
  if (a?.tipo !== 'luta') throw new Error('não lutou');
  return a;
};
const agiu = (r: ReturnType<typeof agir>) => r.acontecimentos.filter((a) => a.tipo === 'reliquia_agiu');
const comMembro = (e: EstadoIncursao, i: number, muda: Partial<EstadoIncursao['grupo'][number]>): EstadoIncursao => ({
  ...e,
  grupo: e.grupo.map((m, j) => (i === j ? { ...m, ...muda } : m)),
});
const xpDe = (r: ReturnType<typeof agir>) => r.acontecimentos.find((a) => a.tipo === 'ganhou_xp')?.quantidade ?? 0;

describe('progresso', () => {
  it('Ampulheta: 25% mais experiência', () => {
    expect(xpDe(ir(cenario('ampulheta')))).toBe(Math.round(xpDe(ir(cenario(null))) * (1 + R.ampulheta.xp)));
  });

  it('Moeda do Dragão: mais ouro no baú, e um pouco a cada vitória', () => {
    const bau = evento('bau');
    const [sem, com] = [null, 'moeda_dragao' as const].map((r) => conteudoDoBau(cenario(r, [bau]), bau));
    expect(com?.ouro).toBeGreaterThan((sem?.ouro ?? 0) * 1.45);
    expect({ ...com, ouro: 0 }).toEqual({ ...sem, ouro: 0 });
    const r = ir(cenario('moeda_dragao'));
    const ouro = Math.round(ouroDoAndar(1) * R.moeda_dragao.porLuta);
    expect(r.estado.inventario.ouro).toBe(ouro);
    expect(agiu(r)).toEqual([{ tipo: 'reliquia_agiu', reliquia: 'moeda_dragao', ouro }]);
    expect(ir(cenario(null)).estado.inventario.ouro).toBe(0);
  });

  it('Trevo: 25% mais Sorte na torre, nos baús, no desarme, na luta e na busca por relíquias', () => {
    const [sem, com] = [cenario(null), cenario('trevo')];
    const [, ladino] = dupla();
    if (!ladino) throw new Error('sem ladino');
    expect(atributosNaTorre(com, ladino).sor).toBeCloseTo(atributosNaTorre(sem, ladino).sor * 1.25, 0);
    expect({ ...atributosNaTorre(com, ladino), sor: 0 }).toEqual({ ...atributosNaTorre(sem, ladino), sor: 0 });
    expect(melhorDoGrupo(com, 'sor')).toBeGreaterThan(melhorDoGrupo(sem, 'sor'));
    expect(somaDaSorte(com)).toBeCloseTo(somaDaSorte(sem) * 1.25, 0);
    const alto = { andar: 60, buffs: [] };
    expect(chanceDeDesarmar({ ...alto, reliquia: 'trevo' }, ladino)).toBeGreaterThan(chanceDeDesarmar({ ...alto, reliquia: null }, ladino));
    const bau = evento('bau');
    expect(conteudoDoBau(com, bau).ouro).toBeGreaterThan(conteudoDoBau(sem, bau).ouro);
    const sorteNaLuta = (e: EstadoIncursao) => lutaDe(ir(e)).resultado.combatentes.find((c) => c.id === 'l')?.base.sor ?? 0;
    expect(sorteNaLuta(com)).toBeCloseTo(sorteNaLuta(sem) * 1.25, 0);
  });

  it('Chave Mestra: um baú a mais por andar, e o resto do mapa igual', () => {
    for (let semente = 1; semente <= 20; semente++) {
      const entrar = (reliquia: ReliquiaId | null) =>
        iniciarIncursao({ semente, andar: 1, recorde: 1, grupo: dupla(), idPrincipal: 'h', reliquia }).estado.mapa;
      const [sem, com] = [entrar(null), entrar('chave_mestra')];
      expect(com.eventos.slice(0, -1)).toEqual(sem.eventos);
      const extra = com.eventos.at(-1);
      expect(extra?.tipo).toBe('bau');
      expect(com.casas).toEqual(sem.casas);
      expect(sem.eventos.some((v) => v.posicao.x === extra?.posicao.x && v.posicao.y === extra.posicao.y)).toBe(false);
    }
  });

  it('Ímã: a peça do baú é Rara ou melhor, e sai nas mesmas vezes', () => {
    const pecas = (r: ReliquiaId | null) => Array.from({ length: 200 }, (_, i) => pecaDoBau({ ...cenario(null), reliquia: r, semente: i }, evento('bau')));
    const [sem, com] = [pecas(null), pecas('ima')];
    expect(com.map((p) => p !== null)).toEqual(sem.map((p) => p !== null));
    expect(sem.some((p) => p?.raridade === 'comum')).toBe(true);
    expect(com.some((p) => p?.raridade === 'comum')).toBe(false);
    // Gera 400 andares: passa dos 5 s do padrão com a máquina ocupada.
  }, 20_000);
});

describe('exploração', () => {
  it('Botas: 30% menos tempo por passo, também na runa de gelo e no relógio do andar', () => {
    expect(passoDoGrupo({ gelado: false, reliquia: null })).toBe(EXPLORACAO.passoGrupoMs);
    expect(passoDoGrupo({ gelado: false, reliquia: 'botas' })).toBe(175);
    expect(passoDoGrupo({ gelado: true, reliquia: null })).toBe(ARMADILHAS.gelo.passoMs);
    expect(passoDoGrupo({ gelado: true, reliquia: 'botas' })).toBe(238);
    expect(ir(cenario('botas', []), 3).estado.relogio).toBe(2 * 175);
  });

  it('Olho da Coruja: uma casa a mais de tocha, e a porta secreta sempre notada', () => {
    const porta = evento('porta_secreta');
    const [sem, com] = [cenario(null, [porta]), cenario('olho_coruja', [porta])];
    expect(raioDaTocha(com)).toBe(raioDaTocha(sem) + 1);
    expect(chancePercepcao(sem, porta)).toBeLessThan(1);
    expect(chancePercepcao(com, porta)).toBe(1);
    expect(chancePercepcao(com, evento('emboscada'))).toBe(chancePercepcao(sem, evento('emboscada')));
  });

  it('Mapa do Arquiteto: mostra todo o chão alcançável, nunca a sala secreta nem o que há no andar', () => {
    let comSecreta = 0;
    for (let semente = 1; semente <= 30; semente++) {
      const andar = (semente % 10) * 10 + 5;
      const entrar = (reliquia: ReliquiaId | null) =>
        iniciarIncursao({ semente, andar, recorde: 100, grupo: dupla(), idPrincipal: 'h', reliquia }).estado;
      const [sem, com] = [entrar(null), entrar('mapa_arquiteto')];
      const { casas, lado, entrada } = com.mapa;
      const alcancadas = passosDesde(casas.map((l) => [...l]), entrada);
      const escondidas = casas.flatMap((l, y) => [...l].flatMap((c, x) => (c === '.' && !alcancadas.has(indiceDe(lado, { x, y })) ? [indiceDe(lado, { x, y })] : [])));
      if (escondidas.length > 0) comSecreta++;
      expect([...alcancadas.keys()].every((i) => com.reveladas[i])).toBe(true);
      expect(escondidas.some((i) => com.reveladas[i])).toBe(false);
      expect(com.conhecidos).toEqual(sem.conhecidos);
    }
    expect(comSecreta).toBeGreaterThan(0);
  });

  it('Amuleto: só a primeira armadilha do andar não faz efeito, e nem o alçapão derruba', () => {
    const duas = [evento('armadilha', 3, 'veneno'), { ...evento('armadilha', 5, 'veneno'), id: 'armadilha-2' }];
    const primeira = ir(semVer(cenario('amuleto', duas)));
    expect(primeira.estado.grupo.every((m) => m.veneno === 0)).toBe(true);
    expect(agiu(primeira)).toEqual([{ tipo: 'reliquia_agiu', reliquia: 'amuleto' }]);
    expect(primeira.acontecimentos.some((a) => a.tipo === 'armadilha')).toBe(false);
    const segunda = ir(primeira.estado);
    expect(segunda.estado.grupo.every((m) => m.veneno > 0)).toBe(true);
    expect(ir(semVer(cenario(null, duas))).estado.grupo.every((m) => m.veneno > 0)).toBe(true);
    const queda = ir(semVer(cenario('amuleto', [evento('armadilha', 3, 'alcapao')], dupla(), 85)));
    expect(queda.estado.andar).toBe(85);
  });

  it('Amuleto: não vale para o jato de fogo', () => {
    const jato = evento('armadilha', 2, 'jato');
    const queima = (relogio: number) => ir({ ...cenario('amuleto', [jato]), relogio }, 2);
    const aceso = [0, 700, 1400, 2100].map(queima).find((r) => r.acontecimentos.some((a) => a.tipo === 'armadilha'));
    expect(aceso).toBeDefined();
    expect(aceso?.estado.reliquiaUsada).toBe(false);
  });
});

describe('sobrevivência', () => {
  it('Cálice: cada vitória recupera mais 5% da vida e 2,5% da mana', () => {
    const recuperou = (r: ReliquiaId | null) => ir(cenario(r)).acontecimentos.find((a) => a.tipo === 'recuperou');
    const { pv, pm } = EXPLORACAO.recuperacaoAposLuta;
    expect(recuperou(null)).toMatchObject({ pv, pm });
    expect(recuperou('calice')).toMatchObject({ pv: pv + R.calice.pv, pm: pm + R.calice.pm });
  });

  it('Pena da Fênix: levanta o primeiro caído, uma vez por andar, sem dar a ele a experiência da luta', () => {
    const lutas = [evento('luta', 3), { ...evento('luta', 5), id: 'luta-2' }];
    const grupo = [forte({ id: 'a', nome: 'A' }), forte(), forte({ id: 'c', nome: 'C' })];
    const caidos = (r: ReliquiaId | null) => comMembro(comMembro(cenario(r, lutas, grupo), 0, { pv: 0, perdaCobrada: true }), 2, { pv: 0 });
    const r = ir(caidos('pena_fenix'));
    const [a, , c] = r.estado.grupo;
    if (!a) throw new Error('sem grupo');
    expect(a.pv).toBe(Math.round(atributosNaTorre(r.estado, a.personagem).pv * R.pena_fenix.pv));
    expect(a.personagem.xp).toBe(0);
    expect(c?.pv).toBe(0);
    expect(agiu(r)).toEqual([{ tipo: 'reliquia_agiu', reliquia: 'pena_fenix', alvo: 'a' }]);
    expect(agiu(ir(r.estado))).toEqual([]);
    expect(ir(caidos(null)).estado.grupo[0]?.pv).toBe(0);
    // Volta a poder perder XP se cair de novo.
    expect(a.perdaCobrada).toBe(false);
    const comXp = comMembro({ ...r.estado, andar: 50 }, 0, { pv: 0, personagem: { ...a.personagem, xp: 100 } });
    expect(agir(comXp, { tipo: 'retornar' }).acontecimentos).toContainEqual({ tipo: 'perdeu_xp', id: 'a', quantidade: 50 });
  });

  it('Pena da Fênix: quem cai no meio da luta levanta na hora, uma vez por andar', () => {
    const lutas = [evento('luta', 3), { ...evento('luta', 5), id: 'luta-2' }];
    const fragil = (r: ReliquiaId | null) => comMembro(cenario(r, lutas, [heroi({ id: 'a', nome: 'A' }), forte()]), 0, { pv: 1 });
    const levantou = (r: ReturnType<typeof agir>) => lutaDe(r).resultado.log.filter((e) => e.tipo === 'reviveu');
    const r = ir(fragil('pena_fenix'), 3);
    expect(levantou(r)).toMatchObject([{ alvo: 'a', pena: true }]);
    expect(r.estado.reliquiaUsada).toBe(true);
    expect(agiu(r)).toEqual([{ tipo: 'reliquia_agiu', reliquia: 'pena_fenix', alvo: 'a' }]);
    expect(levantou(ir(comMembro(r.estado, 0, { pv: 1 })))).toEqual([]);
    expect(levantou(ir(fragil(null), 3))).toEqual([]);
  });

  it('Pena da Fênix: sem ninguém caído, o uso fica guardado', () => {
    expect(ir(cenario('pena_fenix')).estado.reliquiaUsada).toBe(false);
  });

  it('Brasa: recupera 40% de quem está de pé, uma vez por andar, e não se gasta à toa', () => {
    const cheio = cenario('brasa', []);
    const usar = (e: EstadoIncursao) => agir(e, { tipo: 'usar_reliquia' });
    expect(() => usar(cheio)).toThrow('cheio');
    const ferido = comMembro(comMembro(cheio, 0, { pv: 1, pm: 0 }), 1, { pv: 0 });
    const r = usar(ferido);
    const [m, caido] = r.estado.grupo;
    if (!m) throw new Error('sem grupo');
    const maximo = atributosNaTorre(r.estado, m.personagem);
    expect([m.pv, m.pm]).toEqual([1 + Math.round(maximo.pv * R.brasa.pv), Math.round(maximo.pm * R.brasa.pm)]);
    expect(caido?.pv).toBe(0);
    expect(() => usar(r.estado)).toThrow('já foi usada');
    expect(() => usar({ ...ferido, reliquia: null })).toThrow('equipada');
    expect(() => usar({ ...ferido, reliquia: 'trevo' })).toThrow('equipada');
  });

  it('Frasco: a primeira poção do andar não é gasta; elixir não conta', () => {
    const inventario = { ...INVENTARIO_VAZIO, pocao_vida: 2, elixir_forca: 1 };
    const beber = (e: EstadoIncursao) => agir(comMembro(e, 0, { pv: 1 }), { tipo: 'usar_pocao', item: 'pocao_vida', alvo: 'h' });
    const elixir = agir({ ...cenario('frasco', []), inventario }, { tipo: 'usar_elixir', item: 'elixir_forca' }).estado;
    expect(elixir.inventario.elixir_forca).toBe(0);
    const primeira = beber(elixir);
    expect(primeira.estado.inventario.pocao_vida).toBe(2);
    expect(agiu(primeira)).toHaveLength(1);
    expect(beber(primeira.estado).estado.inventario.pocao_vida).toBe(1);
    expect(beber({ ...cenario(null, []), inventario }).estado.inventario.pocao_vida).toBe(1);
  });

  it('Mochila Sem Fim: leva mais poções; o resto fica na cidade', () => {
    const base = novoJogo({ nome: 'Ana', classe: 'guerreiro', retrato: 0 }, 1);
    const jogo = { ...base, inventario: { ...INVENTARIO_VAZIO, pocao_vida: 20, pocao_mana: 20, pocao_reviver: 20, pocao_mista: 20, elixir_vigor: 20 } };
    const levado = (reliquia: ReliquiaId | null) => {
      const j = entrarNaTorre({ ...jogo, reliquia }, 1, 1).jogo;
      expect((j.incursao?.inventario.pocao_vida ?? 0) + j.inventario.pocao_vida).toBe(20);
      return j.incursao?.entrada;
    };
    expect(levado(null)).toMatchObject({ pocao_vida: 5, pocao_mana: 5, pocao_reviver: 2, pocao_mista: 3, elixir_vigor: 1 });
    expect(levado('mochila')).toMatchObject({ pocao_vida: 8, pocao_mana: 8, pocao_reviver: 3, pocao_mista: 5, elixir_vigor: 1 });
    expect(limiteNaTorre('trevo')).toEqual(LIMITE_POR_INCURSAO);
  });

  it('Âncora: na derrota não perde nada do que carrega, e a experiência ainda se perde', () => {
    const perder = (reliquia: ReliquiaId | null) => {
      const fraco = { ...heroi(), xp: 100 };
      const e = comMembro(cenario(reliquia, [evento('boss')], [fraco], 50), 0, { pv: 1 });
      return ir({ ...e, inventario: { ...INVENTARIO_VAZIO, ouro: 500, pocao_vida: 3 } });
    };
    const [sem, com] = [perder(null), perder('ancora')];
    expect([sem.estado.situacao, com.estado.situacao]).toEqual(['derrotado', 'derrotado']);
    expect(sem.estado.inventario).toMatchObject({ ouro: 0, pocao_vida: 0 });
    expect(com.estado.inventario).toMatchObject({ ouro: 500, pocao_vida: 3 });
    expect(com.estado.grupo[0]?.personagem.xp).toBe(50);
    expect(agiu(com)).toHaveLength(1);
  });
});

describe('combate', () => {
  /** Todos do nível do andar, contra o próprio Reflexo. */
  const contraReflexo = (reliquia: ReliquiaId | null) =>
    lutaDe(ir(cenario(reliquia, [evento('invasores')], [forte({ nivel: 95 })], 95))).resultado.combatentes;
  const doGrupo = (e: EstadoIncursao) => lutaDe(ir(e)).resultado.combatentes.find((c) => c.id === 'h');

  it('Presa: +25% na fraqueza, sem ocupar espaço, e o Reflexo copia', () => {
    const extra = { efeito: { tipo: 'bonus', em: 'dano_na_fraqueza', valor: R.presa.danoNaFraqueza } };
    const [sem, com] = [doGrupo(cenario(null)), doGrupo(cenario('presa'))];
    expect(com?.passivas).toHaveLength((sem?.passivas.length ?? 0) + 1);
    expect(com?.passivas.at(-1)).toMatchObject(extra);
    for (const c of contraReflexo('presa')) expect(c.passivas.at(-1)).toMatchObject(extra);
  });

  it('Punhal: +15% de Ataque e Magia só contra guardião e caçadores, e o Reflexo não copia', () => {
    const ataques = (e: EstadoIncursao) => {
      const { atq, atm } = doGrupo(e)?.base ?? { atq: 0, atm: 0 };
      return [atq, atm];
    };
    const [atq, atm] = ataques(cenario(null)) as [number, number];
    expect(ataques(cenario('punhal'))).toEqual([atq, atm]);
    const [maisAtq, maisAtm] = ataques(cenario('punhal', [evento('boss')])) as [number, number];
    expect(maisAtq / atq).toBeCloseTo(1.15, 1);
    expect(maisAtm).toBeGreaterThan(atm);
    const [semP, comP] = [contraReflexo(null), contraReflexo('punhal')];
    const reflexo = (cs: typeof semP) => cs.find((c) => c.lado === 'inimigo')?.base;
    expect(reflexo(comP)).toEqual(reflexo(semP));
    expect(comP.find((c) => c.id === 'h')?.base.atq).toBeGreaterThan(semP.find((c) => c.id === 'h')?.base.atq ?? 0);
  });

  it('Sino: a emboscada não surpreende, e o resto da luta não muda', () => {
    const naoVista = (r: ReliquiaId | null) => lutaDe(ir({ ...cenario(r, [evento('emboscada')]), conhecidos: [], testados: ['emboscada-1'] }));
    expect(naoVista(null).surpresa).toBe(true);
    expect(naoVista('sino').surpresa).toBe(false);
    expect(lutaDe(ir(cenario('sino'))).resultado).toEqual(lutaDe(ir(cenario(null))).resultado);
  });
});
