import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { INVASORES } from './dados/balanceamento';
import { ANDAR_DO_TOPO, ANDARES_POR_BIOMA, BIOMAS, biomaDoAndar } from './dados/biomas';
import { BANDOS_DE_CACA } from './dados/encontros';
import { inimigosDoEvento } from './eventos';
import { agir, iniciarIncursao } from './incursao';
import { chamarInvasores, contarGuardiao, origemDosInvasores } from './invasores';
import { agirNaTorre, entrarNaTorre, novoJogo } from './jogo';
import { escadaDe, gerarMapa, indiceDe } from './mapa';
import type { BiomaId, EstadoIncursao, EventoMapa, Invasoes, Mapa } from './types';

const SEMENTES = Array.from({ length: 400 }, (_, i) => i + 1);
/** Um mapa por andar basta: o sorteio dos invasores tem a sua própria semente. */
const MAPAS = Array.from({ length: ANDAR_DO_TOPO + 1 }, (_, andar) => gerarMapa(1, Math.max(1, andar)));
const mapaDoAndar = (andar: number): Mapa => MAPAS[andar] ?? gerarMapa(1, andar);
const veio = (semente: number, andar: number, invasoes: Invasoes = {}) =>
  chamarInvasores(semente, andar, invasoes, mapaDoAndar(andar));
const SALA = ['#########', ...Array<string>(5).fill('#.......#'), '#########'];
const invasores: EventoMapa = { id: 'invasores-1', tipo: 'invasores', posicao: { x: 7, y: 5 } };
/** Um grupo de `nivel` com os invasores já no andar. */
function cacado(andar: number, nivel = 100, desenho = SALA, evento = invasores): EstadoIncursao {
  const grupo = ['a', 'b', 'c', 'd'].map((id) => heroi({ id, nome: id, nivel, raridade: 'lendario' }));
  return tudoRevelado(incursaoEm(mapaDe(desenho, { x: 1, y: 1 }, [evento]), grupo, andar));
}
function ateLutar(e: EstadoIncursao) {
  let atual = e;
  for (let i = 0; i < 400; i++) {
    const r = agir(atual, { tipo: 'esperar', ms: 100 });
    const luta = r.acontecimentos.find((a) => a.tipo === 'luta');
    if (luta?.tipo === 'luta') return { ...r, luta };
    atual = r.estado;
  }
  throw new Error('ninguém chegou');
}

describe('chance dos invasores', () => {
  it('só do andar 51 em diante, e todo bioma dali tem a sua regra', () => {
    for (const s of SEMENTES) expect(veio(s, 50, { bosque: 9 })).toMatchObject({ invasoes: { bosque: 9 } });
    for (let andar = 51; andar <= ANDAR_DO_TOPO; andar++) {
      expect(INVASORES.porBioma[biomaDoAndar(andar).id]).toBeDefined();
      expect(origemDosInvasores(andar) ?? 0).toBeLessThanOrEqual(ANDAR_DO_TOPO);
    }
  });

  it('cresce a cada andar do bioma sem eles e a cada bioma', () => {
    const quantos = (andar: number, invasoes: Invasoes): number =>
      SEMENTES.filter((s) => veio(s, andar, invasoes).mapa.eventos.some((ev) => ev.tipo === 'invasores')).length;
    expect(quantos(55, { vulcao: 9 })).toBeGreaterThan(quantos(55, {}) * 3);
    const chances = BIOMAS.flatMap((b) => INVASORES.porBioma[b.id]?.chancePorAndar ?? []);
    expect(chances).toEqual([...chances].sort((a, b) => a - b));
  });

  it('conta os andares até virem e, depois, não voltam sem o grupo vencer guardiões ali', () => {
    for (const s of SEMENTES.slice(0, 50)) {
      let invasoes: Invasoes = {};
      let vezes = 0;
      for (let i = 0; i < 80; i++) {
        const r = veio(s * 1000 + i, 61 + (i % 10), invasoes);
        if (r.mapa.eventos.some((ev) => ev.tipo === 'invasores')) vezes++;
        else if (vezes === 0) expect(r.invasoes.cidadela).toBe(i + 1);
        invasoes = r.invasoes;
      }
      expect(vezes).toBe(1);
      expect(invasoes).toEqual({ cidadela: { vencidos: 0 } });
    }
  });

  it('com 30 guardiões vencidos no bioma, a chance volta a crescer do zero, como da primeira vez', () => {
    let invasoes: Invasoes = { cidadela: { vencidos: 0 } };
    for (let i = 1; i < INVASORES.andaresParaVoltar; i++) {
      invasoes = contarGuardiao(61 + (i % 10), invasoes);
      expect(invasoes).toEqual({ cidadela: { vencidos: i } });
      expect(veio(i, 65, invasoes).invasoes).toEqual(invasoes);
    }
    // Guardião de outro bioma não conta, nem o de onde eles ainda não foram.
    expect(contarGuardiao(75, invasoes)).toEqual(invasoes);
    invasoes = contarGuardiao(70, invasoes);
    expect(invasoes).toEqual({ cidadela: 0 });
    expect(contarGuardiao(65, invasoes)).toEqual(invasoes);
    expect(SEMENTES.some((s) => veio(s, 65, invasoes).mapa.eventos.some((ev) => ev.tipo === 'invasores'))).toBe(true);
  });

  it('vencer o guardião na torre entra na conta', () => {
    const boss: EventoMapa = { id: 'boss-1', tipo: 'boss', posicao: { x: 3, y: 1 } };
    const base = cacado(65, 400, SALA, boss);
    const forte = { ...base, grupo: base.grupo.map((m) => ({ ...m, pv: 99999 })), invasoes: { cidadela: { vencidos: 4 } }, conhecidos: [boss.id] };
    const { estado } = agir(forte, { tipo: 'mover', destino: boss.posicao });
    expect(estado).toMatchObject({ temChave: true, invasoes: { cidadela: { vencidos: 5 } } });
  });

  it('descem ao lado da escada, em casa livre', () => {
    for (const s of SEMENTES) {
      const mapa = gerarMapa(s, 85);
      const { eventos } = chamarInvasores(1, 85, { abismo: 19 }, mapa).mapa;
      const [boss, eles] = [eventos.find((ev) => ev.tipo === 'boss'), eventos.find((ev) => ev.tipo === 'invasores')];
      if (!boss || !eles) throw new Error('faltou alguém');
      expect(Math.max(Math.abs(boss.posicao.x - eles.posicao.x), Math.abs(boss.posicao.y - eles.posicao.y))).toBe(1);
      const casas = eventos.map((ev) => indiceDe(mapa.lado, ev.posicao));
      expect(new Set(casas).size).toBe(casas.length);
    }
  }, 30_000);

  it('o jogo guarda a contagem ao entrar e ao subir, e avisa quando eles vêm', () => {
    const j = { ...novoJogo({ nome: 'Ana', classe: 'guerreiro' as const, retrato: 0 }, 1), recorde: 99 };
    const dentro = entrarNaTorre({ ...j, invasoes: { vulcao: 49 } }, 55, 1);
    expect(dentro.jogo.invasoes).toEqual({ vulcao: { vencidos: 0 } });
    expect(dentro.acontecimentos).toContainEqual({ tipo: 'invasao', origem: 'cidadela' });
    expect(entrarNaTorre({ ...j, invasoes: { deuses: 49 } }, 95, 1).acontecimentos).toContainEqual({ tipo: 'invasao', origem: null });

    const escada = dentro.jogo.incursao && escadaDe(dentro.jogo.incursao.mapa);
    if (!dentro.jogo.incursao || !escada) throw new Error('sem escada');
    const naEscada = { ...dentro.jogo.incursao, andar: 60, temChave: true, posicao: escada.pe };
    const acima = agirNaTorre({ ...dentro.jogo, incursao: { ...naEscada, invasoes: { vulcao: { vencidos: 3 } } } }, { tipo: 'subir' });
    expect(acima.jogo.invasoes.vulcao).toEqual({ vencidos: 3 });
    expect(acima.jogo.invasoes.cidadela).toBeDefined();
  });
});

describe('caçada', () => {
  it('esperam um pouco, vão até o grupo sem serem vistos antes e não desistem de longe', () => {
    const corredor = ['#'.repeat(32), `#${'.'.repeat(30)}#`, '#'.repeat(32)];
    const armadilha: EventoMapa = { id: 'armadilha-1', tipo: 'armadilha', posicao: { x: 15, y: 1 } };
    const base = cacado(55, 100, corredor, { ...invasores, posicao: { x: 30, y: 1 } });
    // A armadilha fecha o corredor para os outros inimigos, não para eles.
    const e = { ...base, mapa: { ...base.mapa, eventos: [...base.mapa.eventos, armadilha] } };
    const cedo = agir(e, { tipo: 'esperar', ms: INVASORES.esperaInicialMs - 1 }).estado;
    expect(cedo.inimigos['invasores-1']?.posicao).toEqual({ x: 30, y: 1 });
    expect(ateLutar(e).luta.surpresa).toBe(false);
  });

  it('são mais lentos que o grupo', () => {
    expect(INVASORES.ritmoMs).toBeGreaterThan(250);
  });

  it.each([55, 65, 75, 85])('no andar %i vêm os do bioma de cima, no nível de lá, e deixam peça Épica ou melhor', (andar) => {
    const origem = origemDosInvasores(andar) ?? 0;
    const e = cacado(andar);
    const chaves = inimigosDoEvento(e, invasores);
    expect(BANDOS_DE_CACA[biomaDoAndar(origem).id]).toContainEqual(chaves);
    const fortes = { ...e, grupo: e.grupo.map((m) => ({ ...m, personagem: { ...m.personagem, nivel: 400 }, pv: 99999 })) };
    const r = ateLutar(fortes);
    expect(r.luta.resultado.vencedor).toBe('aliado');
    expect(r.estado.resolvidos).toContain('invasores-1');
    const [peca] = r.estado.pecas;
    expect(peca?.nivel).toBe(origem);
    expect(['epico', 'lendario']).toContain(peca?.raridade);
  });

  it('todo bioma de onde eles vêm tem mais de um bando, e nenhum tem dois arqueiros', () => {
    for (let andar = 51; andar <= 90; andar += 10) {
      const bandos = BANDOS_DE_CACA[biomaDoAndar(origemDosInvasores(andar) ?? 0).id] ?? [];
      expect(bandos.length).toBeGreaterThan(1);
      for (const b of bandos) expect(b.filter((chave) => chave === 'arqueiro_elfo').length).toBeLessThanOrEqual(1);
    }
  });

  it('no último bioma vem o Reflexo: cópia um pouco mais fraca de quem está de pé, com a vida e a mana do momento', () => {
    const base = cacado(95);
    const e = { ...base, grupo: base.grupo.map((m, i) => ({ ...m, pv: i === 0 ? 0 : i === 1 ? 10 : m.pv })) };
    const { luta } = ateLutar(e);
    const { combatentes, inicio } = luta.resultado;
    const copias = combatentes.filter((c) => c.lado === 'inimigo');
    expect(copias.map((c) => c.id)).toEqual(['b', 'c', 'd'].map((id) => `reflexo:${id}`));
    expect(copias[0]?.nome).toBe('Reflexo de b');
    for (const c of copias) {
      const dono = combatentes.find((x) => `reflexo:${x.id}` === c.id);
      if (!dono) throw new Error('cópia sem dono');
      expect(c.base).toMatchObject({ pm: dono.base.pm, agi: dono.base.agi });
      expect(c.base.pv / dono.base.pv).toBeCloseTo(INVASORES.reflexo.pv, 1);
      const [dele, copia] = [inicio[combatentes.indexOf(dono)], inicio[combatentes.indexOf(c)]];
      expect(copia?.pm).toBe(dele?.pm);
      expect((copia?.pv ?? 0) / c.base.pv).toBeCloseTo((dele?.pv ?? 0) / dono.base.pv, 1);
    }
  });
});

it('a incursão começa sem invasões se ninguém disser nada', () => {
  const p = heroi();
  const { estado } = iniciarIncursao({ semente: 1, andar: 1, recorde: 1, grupo: [p], idPrincipal: p.id });
  expect(estado.invasoes).toEqual({} satisfies Partial<Record<BiomaId, number>>);
  expect(ANDARES_POR_BIOMA).toBe(10);
});
