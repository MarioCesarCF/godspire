import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { ARMADILHAS, EXPLORACAO } from './dados/balanceamento';
import { persegue } from './inimigos';
import { agir, iniciarIncursao } from './incursao';
import { distancia, patrulhaDe } from './mapa';
import type { EstadoIncursao, EventoMapa, Ponto, TipoEventoMapa } from './types';

const I = EXPLORACAO.inimigos;
const SALA = ['#########', ...Array<string>(7).fill('#.......#'), '#########'];
const CORREDOR = ['#'.repeat(32), `#${'.'.repeat(30)}#`, '#'.repeat(32)];
const forte = () => heroi({ nivel: 30 });

const evento = (tipo: TipoEventoMapa, posicao: Ponto, id = `${tipo}-1`): EventoMapa => ({ id, tipo, posicao });

function cenario(desenho: string[], grupo: Ponto, eventos: EventoMapa[], andar = 1): EstadoIncursao {
  const e = tudoRevelado(incursaoEm(mapaDe(desenho, grupo, eventos), [forte()], andar));
  return { ...e, conhecidos: eventos.map((v) => v.id) };
}
const parado = (posicao: Ponto) => ({ posicao, espera: 1e9, perseguindo: false, passos: 0 });
const lutou = (r: ReturnType<typeof agir>): boolean => r.acontecimentos.some((a) => a.tipo === 'luta');

/** Espera de `passo` em `passo` ms; devolve o estado de cada momento até a primeira luta. */
function esperando(e: EstadoIncursao, total: number, passo = 100): { estados: EstadoIncursao[]; lutou: boolean } {
  const estados: EstadoIncursao[] = [];
  let atual = e;
  for (let t = 0; t < total; t += passo) {
    const r = agir(atual, { tipo: 'esperar', ms: passo });
    if (lutou(r)) return { estados, lutou: true };
    atual = r.estado;
    estados.push(atual);
  }
  return { estados, lutou: false };
}

/** Ids de luta que perseguem ou não no andar dado. */
function idsQue(querPerseguir: boolean, andar: number): string {
  const e = cenario(CORREDOR, { x: 1, y: 1 }, [], andar);
  for (let n = 0; n < 200; n++) {
    const ev = evento('luta', { x: 1, y: 1 }, `luta-${n}`);
    if (persegue(e, ev) === querPerseguir) return ev.id;
  }
  throw new Error('nenhum id');
}

describe('contato', () => {
  const luta = evento('luta', { x: 4, y: 4 });
  const comLutaParada = (grupo: Ponto) => ({ ...cenario(SALA, grupo, [luta]), inimigos: { 'luta-1': parado(luta.posicao) } });

  it('só pisar na casa do inimigo começa a luta, sem perguntar', () => {
    const r = agir(comLutaParada({ x: 4, y: 1 }), { tipo: 'mover', destino: { x: 4, y: 4 } });
    expect(lutou(r)).toBe(true);
    expect(r.estado.posicao).toEqual({ x: 4, y: 4 });
  });

  it('ao lado, em cruz ou na diagonal, ainda não é contato', () => {
    for (const destino of [{ x: 4, y: 3 }, { x: 3, y: 3 }]) {
      const r = agir(comLutaParada({ x: 4, y: 1 }), { tipo: 'mover', destino });
      expect(lutou(r)).toBe(false);
      expect(r.estado.posicao).toEqual(destino);
    }
  });

  it('o inimigo que anda até o grupo parado também começa a luta', () => {
    // Corredor de uma casa: a ronda só vai para os lados, e a casa do grupo está a 2 da origem.
    const e = cenario(CORREDOR, { x: 3, y: 1 }, [evento('luta', { x: 5, y: 1 })]);
    expect(esperando(e, 30_000).lutou).toBe(true);
  });

  it('a luta segue a posição de agora, não a casa do evento', () => {
    const luta = evento('luta', { x: 6, y: 1 });
    const e = { ...cenario(CORREDOR, { x: 1, y: 1 }, [luta]), inimigos: { 'luta-1': parado({ x: 4, y: 1 }) } };
    const r = agir(e, { tipo: 'mover', destino: { x: 4, y: 1 } });
    expect(lutou(r)).toBe(true);
    expect(r.estado.posicao).toEqual({ x: 4, y: 1 });
  });
});

describe('ronda', () => {
  const origem = { x: 4, y: 4 };
  // Grupo do outro lado de uma parede: vê e não é visto.
  const sala = [...SALA.slice(0, 1), '#.#######', ...SALA.slice(2)];
  const e = cenario(sala, { x: 1, y: 1 }, [evento('luta', origem)]);

  it('anda cerca de uma casa a cada 0,7 s, sem passar de 2 casas da origem', () => {
    const { estados, lutou } = esperando(e, 20_000);
    expect(lutou).toBe(false);
    const posicoes = estados.map((x) => x.inimigos['luta-1']?.posicao ?? origem);
    for (const p of posicoes) expect(distancia(p, origem)).toBeLessThanOrEqual(I.raioRonda);
    const passos = estados.at(-1)?.inimigos['luta-1']?.passos ?? 0;
    expect(passos).toBeGreaterThanOrEqual(20_000 / (I.ritmoRondaMs * I.variacaoMax));
    expect(passos).toBeLessThanOrEqual(20_000 / (I.ritmoRondaMs * I.variacaoMin) + 1);
    expect(new Set(posicoes.map((p) => `${p.x},${p.y}`)).size).toBeGreaterThan(3);
  });

  it('é a mesma com a mesma semente, em pedaços ou de uma vez', () => {
    const picado = esperando(e, 5000).estados.at(-1);
    const deUmaVez = agir(e, { tipo: 'esperar', ms: 5000 }).estado;
    const [a, b] = [picado?.inimigos['luta-1'], deUmaVez.inimigos['luta-1']];
    expect(a).toMatchObject({ posicao: b?.posicao, passos: b?.passos });
    expect(a?.espera).toBeCloseTo(b?.espera ?? NaN, 6);
  });

  it('o guardião da escada e a emboscada escondida não saem do lugar', () => {
    const boss = evento('boss', { x: 6, y: 6 });
    const emboscada = evento('emboscada', { x: 3, y: 6 });
    const escondida = { ...cenario(sala, { x: 1, y: 1 }, [boss, emboscada]), conhecidos: ['boss-1'] };
    expect(agir(escondida, { tipo: 'esperar', ms: 10_000 }).estado.inimigos).toEqual({});
  });

  it('andando, o grupo leva os inimigos junto, casa a casa', () => {
    const r = agir(e, { tipo: 'mover', destino: { x: 1, y: 7 } });
    const andou = r.acontecimentos.find((a) => a.tipo === 'andou');
    expect(andou?.inimigos).toHaveLength(andou?.caminho.length ?? -1);
    expect(r.estado.inimigos['luta-1']?.passos).toBeGreaterThan(0);
  });
});

describe('perseguição', () => {
  const origem = { x: 10, y: 1 };

  it('só do andar 51 em diante, em cerca de 1 a cada 3 lutas comuns', () => {
    const fracao = (andar: number, tipo: TipoEventoMapa = 'luta') => {
      const e = cenario(CORREDOR, { x: 1, y: 1 }, [], andar);
      const ids = Array.from({ length: 600 }, (_, n) => evento(tipo, origem, `${tipo}-${n}`));
      return ids.filter((ev) => persegue(e, ev)).length / ids.length;
    };
    expect(fracao(50)).toBe(0);
    expect(fracao(51)).toBeGreaterThan(0.25);
    expect(fracao(51)).toBeLessThan(0.42);
    expect(fracao(80, 'emboscada')).toBe(0);
    expect(fracao(80, 'boss')).toBe(0);
  });

  it('a 2 casas, à vista, vem atrás e alcança o grupo parado', () => {
    const id = idsQue(true, 60);
    const e = { ...cenario(CORREDOR, { x: 13, y: 1 }, [evento('luta', origem, id)], 60) };
    // Do lado oposto ao grupo, a 2 casas dele, já fora do raio da ronda se fosse andar mais.
    e.inimigos = { [id]: { posicao: { x: 11, y: 1 }, espera: 0, perseguindo: false, passos: 0 } };
    const r = agir(e, { tipo: 'esperar', ms: I.ritmoPerseguicaoMs });
    expect(lutou(r)).toBe(true);
  });

  it('quem não persegue não sai da ronda, mesmo com o grupo perto', () => {
    const id = idsQue(false, 60);
    const e = cenario(CORREDOR, { x: 14, y: 1 }, [evento('luta', origem, id)], 60);
    const { estados } = esperando(e, 10_000);
    for (const x of estados) expect(distancia(x.inimigos[id]?.posicao ?? origem, origem)).toBeLessThanOrEqual(I.raioRonda);
  });

  it('o grupo pode fugir: com mais de 4 casas, larga e volta para a origem', () => {
    const id = idsQue(true, 60);
    const e = cenario(CORREDOR, { x: 25, y: 1 }, [evento('luta', origem, id)], 60);
    e.inimigos = { [id]: { posicao: { x: 18, y: 1 }, espera: 0, perseguindo: true, passos: 0 } };
    const depois = agir(e, { tipo: 'esperar', ms: 10 }).estado.inimigos[id];
    expect(depois).toMatchObject({ perseguindo: false, posicao: { x: 17, y: 1 } });
    const { estados } = esperando(e, 15_000);
    expect(distancia(estados.at(-1)?.inimigos[id]?.posicao ?? { x: 99, y: 1 }, origem)).toBeLessThanOrEqual(I.raioRonda);
  });

  it('perseguindo, anda no dobro do ritmo da ronda, mais devagar que o grupo', () => {
    expect(I.ritmoPerseguicaoMs).toBeGreaterThan(EXPLORACAO.passoGrupoMs);
    const id = idsQue(true, 60);
    const e = cenario(CORREDOR, { x: 25, y: 1 }, [evento('luta', origem, id)], 60);
    e.inimigos = { [id]: { posicao: { x: 21, y: 1 }, espera: 0, perseguindo: true, passos: 0 } };
    const um = agir(e, { tipo: 'esperar', ms: 10 }).estado.inimigos[id];
    expect(um).toMatchObject({ posicao: { x: 22, y: 1 }, espera: I.ritmoPerseguicaoMs - 10 });
  });
});

describe('alarme', () => {
  const alarme: EventoMapa = { ...evento('armadilha', { x: 15, y: 1 }), armadilha: 'alarme' };
  /** O grupo pisa no alarme sem ter percebido. */
  const tocar = (eventos: EventoMapa[], inimigos: Record<string, ReturnType<typeof parado>>): EstadoIncursao => {
    const e = cenario(CORREDOR, { x: 16, y: 1 }, [alarme, ...eventos]);
    return agir({ ...e, conhecidos: e.conhecidos.filter((id) => id !== alarme.id), testados: [alarme.id], inimigos }, { tipo: 'mover', destino: alarme.posicao }).estado;
  };
  const luta = (x: number, id = 'luta-1') => evento('luta', { x, y: 1 }, id);

  it('chama a luta a até 18 casas, e não a de mais longe nem o guardião', () => {
    const perto = { ...alarme, posicao: { x: 5, y: 1 } };
    const base = cenario(CORREDOR, { x: 6, y: 1 }, [luta(23), luta(24, 'luta-2'), evento('boss', { x: 4, y: 1 })]);
    base.inimigos = { 'luta-1': parado({ x: 23, y: 1 }), 'luta-2': parado({ x: 24, y: 1 }) };
    const mapa = { ...base.mapa, eventos: [...base.mapa.eventos, perto] };
    const e = agir({ ...base, mapa, testados: [perto.id] }, { tipo: 'mover', destino: perto.posicao }).estado;
    expect(e.inimigos['luta-1']?.alarme).toMatchObject({ ponto: perto.posicao });
    expect(e.inimigos['luta-2']?.alarme).toBeUndefined();
    expect(e.inimigos['boss-1']).toBeUndefined();
  });

  it('quem ouviu corre e alcança o grupo que ficou parado no alarme', () => {
    const e = tocar([luta(20)], { 'luta-1': parado({ x: 20, y: 1 }) });
    expect(esperando(e, 5 * I.ritmoPerseguicaoMs + 100).lutou).toBe(true);
  });

  it('vai até o alarme, não atrás do grupo: quem sai de lá escapa, e o inimigo volta à origem', () => {
    const e = { ...tocar([luta(20)], { 'luta-1': parado({ x: 20, y: 1 }) }), posicao: { x: 1, y: 1 } };
    const { estados, lutou } = esperando(e, 30_000);
    expect(lutou).toBe(false);
    const xs = estados.map((x) => x.inimigos['luta-1']?.posicao.x ?? 0);
    expect(xs).toContain(alarme.posicao.x);
    // Depois do alarme ele só ronda: nunca passa muito dali.
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(alarme.posicao.x - I.raioRonda);
    expect(estados.at(-1)?.inimigos['luta-1']?.alarme).toBeUndefined();
    expect(Math.abs((xs.at(-1) ?? 0) - 20)).toBeLessThanOrEqual(I.raioRonda + 1);
  });

  const patrulha = evento('luta', { x: 25, y: 1 }, `patrulha-${alarme.id}`);
  const comPatrulha = (outros: EventoMapa[] = []) => {
    const base = cenario(CORREDOR, { x: 16, y: 1 }, [alarme, patrulha, ...outros], 65);
    const inimigos = Object.fromEntries(outros.map((ev) => [ev.id, parado(ev.posicao)]));
    return agir({ ...base, conhecidos: [], testados: [alarme.id], resolvidos: [patrulha.id], inimigos }, { tipo: 'mover', destino: alarme.posicao });
  };

  it('sem ninguém para atender, entra uma patrulha, que persegue o grupo', () => {
    const { estado, acontecimentos } = comPatrulha();
    expect(estado.resolvidos).not.toContain(patrulha.id);
    expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'armadilha', patrulha: true }));
    expect(persegue(estado, patrulha)).toBe(true);
    expect(esperando(estado, 12 * I.ritmoPerseguicaoMs).lutou).toBe(true);
  });

  it('com alguém para atender, a patrulha não vem', () => {
    const { estado, acontecimentos } = comPatrulha([luta(20)]);
    expect(estado.resolvidos).toContain(patrulha.id);
    expect(estado.inimigos['luta-1']?.alarme).toBeDefined();
    expect(acontecimentos.some((a) => a.tipo === 'armadilha' && a.patrulha)).toBe(false);
  });

  it('todo alarme do andar tem a sua patrulha, longe dele e fora de cena até tocar', () => {
    const p = forte();
    let vistos = 0;
    for (let semente = 1; semente <= 60; semente++) {
      const { estado } = iniciarIncursao({ semente, andar: 65, recorde: 65, grupo: [p], idPrincipal: p.id });
      for (const a of estado.mapa.eventos.filter((ev) => ev.armadilha === 'alarme')) {
        const dela = patrulhaDe(estado.mapa, a);
        if (!dela) throw new Error('alarme sem patrulha');
        expect(estado.resolvidos).toContain(dela.id);
        expect(Math.abs(dela.posicao.x - a.posicao.x) + Math.abs(dela.posicao.y - a.posicao.y)).toBeGreaterThan(2);
        vistos++;
      }
    }
    expect(vistos).toBeGreaterThan(5);
  });

  it('dois no mesmo corredor não ficam presos', () => {
    const ids = { 'luta-1': parado({ x: 20, y: 1 }), 'luta-2': parado({ x: 23, y: 1 }) };
    const e = { ...tocar([luta(20), luta(23, 'luta-2')], ids), posicao: { x: 1, y: 1 } };
    const fim = esperando(e, ARMADILHAS.alarme.passos * I.ritmoPerseguicaoMs * 2 + 20_000).estados.at(-1);
    for (const [id, x] of [['luta-1', 20], ['luta-2', 23]] as const) {
      expect(fim?.inimigos[id]?.alarme).toBeUndefined();
      expect(Math.abs((fim?.inimigos[id]?.posicao.x ?? 0) - x)).toBeLessThanOrEqual(I.raioRonda + 1);
    }
  });

  it('os invasores e a emboscada escondida não atendem', () => {
    const e = cenario(CORREDOR, { x: 16, y: 1 }, [alarme, evento('emboscada', { x: 18, y: 1 }), evento('invasores', { x: 24, y: 1 })]);
    const escondidas = { ...e, conhecidos: ['invasores-1'], testados: [alarme.id, 'emboscada-1'], inimigos: { 'invasores-1': parado({ x: 24, y: 1 }) } };
    const { inimigos } = agir(escondidas, { tipo: 'mover', destino: alarme.posicao }).estado;
    expect(Object.values(inimigos).some((i) => i.alarme)).toBe(false);
  });
});
