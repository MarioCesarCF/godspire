import { describe, expect, it, vi } from 'vitest';
import { emLoop, heroi, incursaoEm, mapaDe, tudoRevelado } from './cenario-teste';
import { ARMADILHAS, BALANCEAMENTO, ELIXIRES, EXPLORACAO } from './dados/balanceamento';
import { EQUIPAMENTO } from './dados/equipamento';
import { armaDe } from './equipamento';
import { atributosNaTorre, chanceDeDesarmar, quemDesarma } from './eventos';
import { armadilhasUsadas, caminho, eventosVisiveis, ritmoDoJato, transitavel } from './exploracao';
import { agir, iniciarIncursao } from './incursao';
import { agirNaTorre, entrarNaTorre, novoJogo, voltarACidade } from './jogo';
import { proximoPasso } from './inimigos';
import { distancia, escadaDe, vizinhos } from './mapa';
import { atributosFinais, criarPersonagem, fichaDeCombate, prepararPadrao } from './personagem';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Personagem, TipoEventoMapa } from './types';

const SALA = ['########', '#......#', '########'];
const inicio = { x: 1, y: 1 };
const fim = { x: 6, y: 1 };
const ev = (tipo: TipoEventoMapa, x = 4): EventoMapa => ({ id: `${tipo}-1`, tipo, posicao: { x, y: 1 } });

/** Forte o bastante para vencer qualquer luta do andar 1. */
const forte = (dados: Parameters<typeof heroi>[0] = {}): Personagem => heroi({ nivel: 30, ...dados });

/** Os inimigos ficam parados: aqui o que conta é o grupo chegar até eles. Os que andam estão em `inimigos.test`. */
function cenario(eventos: EventoMapa[], grupo: Personagem[] = [forte()]): EstadoIncursao {
  const e = tudoRevelado(incursaoEm(mapaDe(SALA, inicio, eventos), grupo));
  const parados = eventos.map((v) => [v.id, { posicao: v.posicao, espera: 1e9, perseguindo: false, passos: 0 }]);
  return { ...e, conhecidos: eventos.map((v) => v.id), inimigos: Object.fromEntries(parados) };
}
/** Altera um membro do grupo pelo índice. */
function comMembro(e: EstadoIncursao, i: number, muda: Partial<EstadoIncursao['grupo'][number]>) {
  return { ...e, grupo: e.grupo.map((m, j) => (i === j ? { ...m, ...muda } : m)) };
}
const comXp = (p: Personagem, xp: number): Personagem => ({ ...p, xp });
const irAoFim = (e: EstadoIncursao) => agir(e, { tipo: 'mover', destino: fim });

describe('iniciarIncursao', () => {
  const base = { semente: 1, grupo: [heroi()], idPrincipal: 'h' };

  it('recusa andar que o jogador ainda não pisou', () => {
    expect(() => iniciarIncursao({ ...base, andar: 4, recorde: 3 })).toThrow('não foi pisado');
    expect(iniciarIncursao({ ...base, andar: 2, recorde: 3 }).estado).toMatchObject({ andar: 2, recorde: 3 });
  });

  it('recusa grupo sem o principal', () => {
    expect(() => iniciarIncursao({ ...base, andar: 1, recorde: 1, idPrincipal: 'x' })).toThrow('principal');
  });
});

describe('agir', () => {
  it('não altera o estado recebido', () => {
    const e = cenario([ev('luta'), ev('bau', 6)]);
    const copia = structuredClone(e);
    irAoFim(e);
    expect(e).toEqual(copia);
  });

  it('continua igual depois de passar por JSON', () => {
    const { estado } = iniciarIncursao({ semente: 5, andar: 1, recorde: 1, grupo: [forte()], idPrincipal: 'h' });
    const recarregado = JSON.parse(JSON.stringify(estado)) as EstadoIncursao;
    expect(recarregado).toEqual(estado);
    const destino = vizinhos(estado.mapa.lado, estado.posicao).find((p) => transitavel(estado, p));
    if (!destino) throw new Error('Entrada sem saída');
    expect(agir(recarregado, { tipo: 'mover', destino })).toEqual(agir(estado, { tipo: 'mover', destino }));
  });
});

describe('mover', () => {
  const comLutaConhecida = (novo: EventoMapa): EstadoIncursao => ({
    ...cenario([ev('luta', 6), novo]),
    conhecidos: ['luta-1'],
  });

  it('a caminho de uma luta escolhida, um achado inofensivo não interrompe', () => {
    const { estado, acontecimentos } = irAoFim(comLutaConhecida(ev('bau', 1)));
    expect(acontecimentos.map((a) => a.tipo).slice(0, 3)).toEqual(['andou', 'revelou', 'luta']);
    expect(estado.posicao).toEqual({ x: 6, y: 1 });
  });

  it('a caminho de uma luta escolhida, outro perigo interrompe', () => {
    const { estado, acontecimentos } = irAoFim(comLutaConhecida(ev('boss', 4)));
    expect(acontecimentos.map((a) => a.tipo)).toEqual(['andou', 'revelou']);
    expect(estado.posicao).toEqual({ x: 2, y: 1 });
  });

  it('sem perigo no caminho, qualquer achado interrompe', () => {
    const e = { ...cenario([ev('bau', 6)]), conhecidos: [] };
    expect(irAoFim(e).estado.posicao).toEqual({ x: 4, y: 1 });
  });
});

describe('luta no mapa', () => {
  it('dispara ao chegar perto, rende XP e recupera 5% da mana, além da que o Ataque devolveu', () => {
    // Nível 3 no andar 1 ainda ganha XP; o forte garante a vitória.
    const p = heroi({ nivel: 3, raridade: 'lendario' });
    const e = comMembro(cenario([ev('luta')], [p, forte({ id: 'b' })]), 0, { pm: 0 });
    const { estado, acontecimentos } = irAoFim(e);
    expect(estado.posicao).toEqual({ x: 4, y: 1 });
    expect(acontecimentos.map((a) => a.tipo)).toEqual(['andou', 'luta', 'ganhou_xp', 'recuperou']);
    expect(estado.grupo[0]?.personagem.xp).toBeGreaterThan(0);
    const luta = acontecimentos.find((a) => a.tipo === 'luta');
    const naLuta = luta?.tipo === 'luta' ? (luta.resultado.combatentes[0]?.pm ?? 0) : 0;
    expect(estado.grupo[0]?.pm).toBe(naLuta + Math.round(atributosFinais(p).pm * 0.05));
    expect(estado.resolvidos).toContain('luta-1');
  });

  it('Cozinhar dobra a recuperação', () => {
    const base = { classe: 'clerigo', nivel: 30 } as const;
    const p = { ...forte(base), ordemHabilidades: ['cozinhar'], sequencia: emLoop(['luz_sagrada']), passivas: [] };
    expect(irAoFim(cenario([ev('luta')], [p])).acontecimentos).toContainEqual({ tipo: 'recuperou', pv: 0.2, pm: 0.1 });
  });

  it('caído não luta, não ganha XP e não se recupera', () => {
    const e = comMembro(cenario([ev('luta')], [forte(), heroi({ id: 'b' })]), 1, { pv: 0 });
    const { estado, acontecimentos } = irAoFim(e);
    const luta = acontecimentos.find((a) => a.tipo === 'luta');
    expect(luta?.resultado.combatentes.map((c) => c.id)).not.toContain('b');
    expect(estado.grupo[1]).toMatchObject({ pv: 0, personagem: { xp: 0 } });
  });

  it('emboscada só surpreende quem não a percebeu', () => {
    const e = cenario([ev('emboscada')]);
    const surpresa = (estado: EstadoIncursao) =>
      irAoFim(estado).acontecimentos.find((a) => a.tipo === 'luta')?.surpresa;
    expect(surpresa(e)).toBe(false);
    expect(surpresa({ ...e, conhecidos: [], testados: ['emboscada-1'] })).toBe(true);
  });

  it('subir de nível soma o PV novo', () => {
    // Ordem fixa: o teste é do PV, não da sorte nas habilidades.
    const base = heroi({ nivel: 3, raridade: 'lendario' });
    const p = comXp(prepararPadrao({ ...base, ordemHabilidades: ['grito_de_guerra', 'vigor'] }), 519);
    const { estado } = irAoFim(cenario([ev('luta')], [p, forte({ id: 'b' })]));
    expect(estado.grupo[0]?.personagem.nivel).toBe(4);
    expect(() => fichaDeCombate(estado.grupo[0]?.personagem ?? p)).not.toThrow();
  });

  it('subir de nível de pé recupera o dobro do após a luta', () => {
    const base = heroi({ nivel: 3, raridade: 'lendario' });
    const p = comXp(prepararPadrao({ ...base, ordemHabilidades: ['grito_de_guerra', 'vigor'] }), 519);
    // Pela metade: longe do máximo e longe de cair na luta.
    const metade = Math.round(atributosNaTorre(cenario([], [p]), p).pv / 2);
    const inicial = comMembro(cenario([ev('luta')], [p, forte({ id: 'b' })]), 0, { pv: metade });
    const pvDepois = () => irAoFim(inicial).estado.grupo[0]?.pv ?? 0;
    const com = pvDepois();
    vi.spyOn(EXPLORACAO, 'recuperacaoAoSubirNivel', 'get').mockReturnValue({ pv: 0, pm: 0 } as never);
    const sem = pvDepois();
    vi.restoreAllMocks();
    expect(EXPLORACAO.recuperacaoAoSubirNivel.pv).toBe(2 * EXPLORACAO.recuperacaoAposLuta.pv);
    expect(sem).toBeGreaterThan(0);
    expect(com).toBeGreaterThan(sem);
  });

  it('empate afasta o grupo e mantém o inimigo', () => {
    // Com limite de uma ação, nenhuma luta contra dois inimigos termina.
    vi.spyOn(BALANCEAMENTO, 'limiteAcoes', 'get').mockReturnValue(1 as never);
    const { estado, acontecimentos } = irAoFim(cenario([ev('luta')]));
    vi.restoreAllMocks();
    const luta = acontecimentos.find((a) => a.tipo === 'luta');
    expect(luta?.resultado.vencedor).toBe('empate');
    expect(estado).toMatchObject({ situacao: 'explorando', posicao: { x: 3, y: 1 }, resolvidos: [] });
    expect(estado.empates).toEqual({ 'luta-1': 1 });
  });
});

describe('queda e perda de XP', () => {
  const xp = 200;
  const grupo = () => [comXp(forte(), xp), comXp(heroi({ id: 'b' }), 50)];
  const andar10 = (e: EstadoIncursao): EstadoIncursao => ({ ...e, andar: 10 });

  it('grupo inteiro caído perde na hora e encerra', () => {
    const fraco = [comXp(heroi(), 60), comXp(heroi({ id: 'b' }), 40)];
    const { estado, acontecimentos } = irAoFim(andar10(cenario([ev('boss')], fraco)));
    expect(estado.situacao).toBe('derrotado');
    expect(estado.grupo.map((m) => m.personagem.xp)).toEqual([54, 36]);
    expect(acontecimentos.at(-1)).toEqual({ tipo: 'fim', situacao: 'derrotado' });
    expect(() => irAoFim(estado)).toThrow('já terminou');
  });

  it('reviver a tempo evita a perda', () => {
    const e = andar10(comMembro(cenario([], grupo()), 1, { pv: 0 }));
    const comItens = { ...e, inventario: { ...e.inventario, pocao_reviver: 1 } };
    const revivido = agir(comItens, { tipo: 'usar_pocao', item: 'pocao_reviver', alvo: 'b' }).estado;
    expect(revivido.grupo[1]?.pv).toBeGreaterThan(0);
    expect(agir(revivido, { tipo: 'retornar' }).estado.grupo[1]?.personagem.xp).toBe(50);
    const semReviver = agir(comItens, { tipo: 'retornar' }).estado;
    expect(semReviver.grupo.map((m) => m.personagem.xp)).toEqual([xp, 45]);
    expect(semReviver.situacao).toBe('saiu');
  });

  it('ao subir, o auxiliar caído vai para a cidade e o principal fica', () => {
    const pronto = (caido: number): EstadoIncursao => {
      const e = andar10(comMembro(cenario([ev('boss', 1)], grupo()), caido, { pv: 0 }));
      return { ...e, temChave: true, resolvidos: ['boss-1'] };
    };
    const semAuxiliar = agir(pronto(1), { tipo: 'subir' }).estado;
    expect(semAuxiliar.grupo).toHaveLength(1);
    expect(semAuxiliar.naCidade).toMatchObject([{ motivo: 'caido', personagem: { id: 'b', xp: 45 } }]);

    const semPrincipal = agir(pronto(0), { tipo: 'subir' }).estado;
    expect(semPrincipal.grupo).toHaveLength(2);
    expect(semPrincipal.grupo[0]).toMatchObject({ pv: 0, perdaCobrada: true, personagem: { xp: 180 } });

    // A mesma queda não é cobrada de novo no andar seguinte.
    const outra = { ...pronto(0), grupo: semPrincipal.grupo };
    expect(agir(outra, { tipo: 'subir' }).estado.grupo[0]?.personagem.xp).toBe(180);
  });
});

describe('chave e escada', () => {
  it('vencer o boss dá a chave, e subir abre um andar novo', () => {
    const { estado } = irAoFim(cenario([ev('boss')]));
    expect(estado.temChave).toBe(true);
    // A porta fica ao lado de onde o guardião estava; longe dela, não sobe.
    const longe = agir(estado, { tipo: 'mover', destino: fim }).estado;
    expect(() => agir(longe, { tipo: 'subir' })).toThrow('sala do boss');
    const naEscada = agir(longe, { tipo: 'mover', destino: { x: 4, y: 1 } }).estado;
    const acima = agir(naEscada, { tipo: 'subir' }).estado;
    expect(acima).toMatchObject({ andar: 2, recorde: 2, temChave: false, resolvidos: [] });
    expect(acima.posicao).toEqual(acima.mapa.entrada);
  });

  it('no topo, subir encerra a torre: não há andar 101', () => {
    const e = cenario([ev('boss', 1)]);
    const noTopo = { ...e, andar: 100, recorde: 100, temChave: true, resolvidos: ['boss-1'] };
    const { estado, acontecimentos } = agir(noTopo, { tipo: 'subir' });
    expect(estado).toMatchObject({ situacao: 'venceu', andar: 100, recorde: 100 });
    expect(acontecimentos).toContainEqual({ tipo: 'fim', situacao: 'venceu' });
    expect(() => agir(estado, { tipo: 'subir' })).toThrow('já terminou');
  });

  it('não sobe sem a chave', () => {
    expect(() => agir(cenario([ev('boss', 1)]), { tipo: 'subir' })).toThrow('chave');
  });
});

describe('eventos do caminho', () => {
  it('Desarmar Armadilhas anula a armadilha percebida', () => {
    const ladino = { ...forte({ classe: 'ladino' }), ordemHabilidades: ['desarmar_armadilhas'] };
    // Procura uma semente em que a PER percebe a armadilha.
    for (let semente = 1; semente <= 50; semente++) {
      const e = { ...cenario([ev('armadilha')], [ladino]), conhecidos: [], semente };
      const { estado, acontecimentos } = irAoFim(e);
      if (!acontecimentos.some((a) => a.tipo === 'revelou')) continue;
      expect(acontecimentos.some((a) => a.tipo === 'armadilha_desarmada')).toBe(true);
      expect(irAoFim(estado).estado.grupo[0]?.pv).toBe(atributosFinais(ladino).pv);
      expect(armadilhasUsadas(estado)).toMatchObject([{ evento: { id: 'armadilha-1' }, desarmada: true }]);
      return;
    }
    throw new Error('Nenhuma semente percebeu a armadilha');
  });

  it('baú vai para o inventário uma vez só', () => {
    const { estado } = irAoFim(cenario([ev('bau')]));
    expect(estado.inventario.ouro).toBeGreaterThan(0);
    const depois = agir(irAoFim(estado).estado, { tipo: 'mover', destino: inicio }).estado;
    expect(depois.inventario).toEqual(estado.inventario);
  });

  it('baú às vezes traz peça do andar; sem peça, o resto do baú é o mesmo', () => {
    const N = 400;
    const com = (semente: number) => irAoFim({ ...cenario([ev('bau')]), semente });
    const achadas = Array.from({ length: N }, (_, i) => com(i)).filter((p) => p.estado.pecas.length > 0);
    expect(achadas.length / N).toBeCloseTo(EQUIPAMENTO.chanceBau, 1);
    for (const { estado, acontecimentos } of achadas) {
      expect(estado.pecas[0]).toMatchObject({ nivel: 1, melhoria: 0 });
      expect(acontecimentos).toContainEqual({ tipo: 'achou_peca', peca: estado.pecas[0] });
    }
  }, 30_000);

  it('o grande chefe sempre dá peça Rara ou melhor; os outros bosses, nenhuma', () => {
    const vencer = (andar: number, semente: number) => {
      const e = cenario([ev('boss')], [forte({ nivel: 90 })]);
      return irAoFim({ ...e, andar, semente }).estado;
    };
    for (let semente = 1; semente <= 30; semente++) {
      const { temChave, pecas } = vencer(10, semente);
      expect(temChave).toBe(true);
      expect(pecas).toHaveLength(1);
      expect(pecas[0]?.raridade).not.toBe('comum');
      expect(vencer(9, semente).pecas).toEqual([]);
    }
  });

  it('descanso recupera tudo, uma vez, e ativa o Ferreiro na luta seguinte', () => {
    const ferreiro = { ...forte(), ordemHabilidades: ['ferreiro'], sequencia: emLoop(['ataque']), passivas: [] };
    const e = comMembro(cenario([ev('descanso', 1), ev('luta')], [ferreiro]), 0, { pv: 1, pm: 0 });
    const { estado } = agir(e, { tipo: 'descansar' });
    const cheio = atributosFinais(ferreiro);
    expect(estado.grupo[0]).toMatchObject({ pv: cheio.pv, pm: cheio.pm });
    expect(() => agir(estado, { tipo: 'descansar' })).toThrow('descansar');
    const luta = irAoFim(estado).acontecimentos.find((a) => a.tipo === 'luta');
    expect(luta?.resultado.combatentes[0]?.base.def).toBe(Math.round(cheio.def * 1.1));
  });

  describe('preparar o grupo no descanso', () => {
    const descansado = () => {
      const e = cenario([ev('descanso', 1)], [forte(), forte({ id: 'b' })]);
      return agir(e, { tipo: 'descansar' }).estado;
    };

    it('só no descanso já usado, parado nele', () => {
      const antes = cenario([ev('descanso', 1)], [forte()]);
      expect(() => agir(antes, { tipo: 'avancar_na_linha', id: 'h' })).toThrow('descansar');
      const longe = agir(descansado(), { tipo: 'mover', destino: fim }).estado;
      expect(() => agir(longe, { tipo: 'avancar_na_linha', id: 'b' })).toThrow('descansar');
    });

    it('muda a ordem da linha e a preparação', () => {
      const linha = agir(descansado(), { tipo: 'avancar_na_linha', id: 'b' }).estado;
      expect(linha.grupo.map((m) => m.personagem.id)).toEqual(['b', 'h']);
      const preparo = { sequencia: ['ataque', null, null, 'ataque'], passivas: [] };
      const pronto = agir(linha, { tipo: 'preparar', id: 'h', preparo }).estado;
      expect(pronto.grupo[1]?.personagem).toMatchObject(preparo);
      expect(() => agir(linha, { tipo: 'preparar', id: 'h', preparo: { sequencia: ['inexistente', null, null, null], passivas: [] } })).toThrow();
      expect(() => agir(linha, { tipo: 'preparar', id: 'h', preparo: { sequencia: ['ataque'], passivas: [] } })).toThrow('4 espaços');
    });

    it('veste a peça achada e a tirada vai para a mochila', () => {
      const e = descansado();
      const vestida = e.grupo[0]?.personagem.arma ?? null;
      const achada = { id: 'achada', tipo: armaDe(e.grupo[0]!.personagem), nome: 'Achada', nivel: 30, raridade: 'epico' as const, melhoria: 0, encantamento: null };
      const { estado } = agir({ ...e, pecas: [achada] }, { tipo: 'vestir', id: 'h', idPeca: 'achada' });
      expect(estado.grupo[0]?.personagem.arma).toEqual(achada);
      expect(estado.pecas).toEqual(vestida ? [vestida] : []);
      expect(() => agir(estado, { tipo: 'vestir', id: 'h', idPeca: 'achada' })).toThrow('mochila');
    });
  });

  it('descanso não revive', () => {
    const e = comMembro(cenario([ev('descanso', 1)], [forte(), heroi({ id: 'b' })]), 1, { pv: 0 });
    expect(agir(e, { tipo: 'descansar' }).estado.grupo[1]?.pv).toBe(0);
  });
});

describe('poções', () => {
  const comPocoes = (pv: number) => {
    const e = comMembro(cenario([], [forte()]), 0, { pv });
    return { ...e, inventario: { ...e.inventario, pocao_vida: 1, pocao_reviver: 1 } };
  };

  it('poção de vida cura e gasta; não serve para caído', () => {
    const { estado } = agir(comPocoes(10), { tipo: 'usar_pocao', item: 'pocao_vida', alvo: 'h' });
    expect(estado.grupo[0]?.pv).toBe(10 + Math.round(atributosFinais(forte()).pv * 0.5));
    expect(estado.inventario.pocao_vida).toBe(0);
    expect(() => agir(estado, { tipo: 'usar_pocao', item: 'pocao_vida', alvo: 'h' })).toThrow('falta');
    expect(() => agir(comPocoes(0), { tipo: 'usar_pocao', item: 'pocao_vida', alvo: 'h' })).toThrow('revivido');
  });

  it('poção de mana enche metade do PM; não serve com PM cheio nem para caído', () => {
    const e = comMembro(cenario([], [forte()]), 0, { pv: 10, pm: 0 });
    const comMana = { ...e, inventario: { ...e.inventario, pocao_mana: 2 } };
    const usar = { tipo: 'usar_pocao', item: 'pocao_mana', alvo: 'h' } as const;
    const { estado, acontecimentos } = agir(comMana, usar);
    const pm = Math.round(atributosFinais(forte()).pm * 0.5);
    expect(estado.grupo[0]).toMatchObject({ pv: 10, pm });
    expect(estado.inventario.pocao_mana).toBe(1);
    expect(acontecimentos).toContainEqual({ tipo: 'usou_pocao', item: 'pocao_mana', alvo: 'h', pv: 10, pm });
    const cheio = comMembro(comMana, 0, { pm: atributosFinais(forte()).pm });
    expect(() => agir(cheio, usar)).toThrow('cheio');
    expect(() => agir(comMembro(comMana, 0, { pv: 0 }), usar)).toThrow('revivido');
  });

  it('poção mista cura vida e mana como as duas juntas; não serve com tudo cheio nem para caído', () => {
    const e = comMembro(cenario([], [forte()]), 0, { pv: 10, pm: 0 });
    const comMista = { ...e, inventario: { ...e.inventario, pocao_mista: 2 } };
    const usar = { tipo: 'usar_pocao', item: 'pocao_mista', alvo: 'h' } as const;
    const { estado } = agir(comMista, usar);
    const maximo = atributosFinais(forte());
    expect(estado.grupo[0]).toMatchObject({
      pv: 10 + Math.round(maximo.pv * 0.5),
      pm: Math.round(maximo.pm * 0.5),
    });
    expect(estado.inventario.pocao_mista).toBe(1);
    expect(agir(comMembro(comMista, 0, { pv: maximo.pv }), usar).estado.grupo[0]?.pm).toBeGreaterThan(0);
    expect(() => agir(comMembro(comMista, 0, { pv: maximo.pv, pm: maximo.pm }), usar)).toThrow('cheio');
    expect(() => agir(comMembro(comMista, 0, { pv: 0 }), usar)).toThrow('revivido');
  });

  it('poção de reviver não serve para quem está de pé', () => {
    expect(() => agir(comPocoes(10), { tipo: 'usar_pocao', item: 'pocao_reviver', alvo: 'h' })).toThrow('de pé');
  });
});

describe('elixires', () => {
  const comElixir = (e: EstadoIncursao = cenario([ev('luta')], [forte()])): EstadoIncursao => ({
    ...e,
    inventario: { ...e.inventario, elixir_forca: 2, elixir_vigor: 1 },
  });
  const ataqueNaLuta = (e: EstadoIncursao): number => {
    const luta = irAoFim(e).acontecimentos.find((a) => a.tipo === 'luta');
    if (luta?.tipo !== 'luta') throw new Error('sem luta');
    return luta.resultado.combatentes[0]?.base.atq ?? 0;
  };

  it('vale para a luta, gasta um e não acumula com o mesmo', () => {
    const e = comElixir();
    const { estado } = agir(e, { tipo: 'usar_elixir', item: 'elixir_forca' });
    expect(estado.buffs).toEqual(['elixir_forca']);
    expect(estado.inventario.elixir_forca).toBe(1);
    expect(ataqueNaLuta(estado)).toBe(Math.round(ataqueNaLuta(e) * (1 + ELIXIRES.elixir_forca.valor)));
    expect(() => agir(estado, { tipo: 'usar_elixir', item: 'elixir_forca' })).toThrow('já está valendo');
    expect(() => agir(cenario([]), { tipo: 'usar_elixir', item: 'elixir_pedra' })).toThrow('falta');
  });

  it('o de vida aumenta o máximo e o PV de quem está de pé', () => {
    const e = comMembro(comElixir(), 0, { pv: 100 });
    const { estado } = agir(e, { tipo: 'usar_elixir', item: 'elixir_vigor' });
    const [antes, depois] = [atributosFinais(forte()).pv, atributosNaTorre(estado, forte()).pv];
    expect(depois).toBe(Math.round(antes * (1 + ELIXIRES.elixir_vigor.valor)));
    expect(estado.grupo[0]?.pv).toBe(100 + depois - antes);
  });

  it('acaba quando o grupo sai da torre', () => {
    const j = novoJogo({ nome: 'Ana', classe: 'guerreiro', retrato: 0 }, 1);
    const dentro = entrarNaTorre({ ...j, inventario: { ...j.inventario, elixir_arcano: 1 } }, 1, 3).jogo;
    const bebeu = agirNaTorre(dentro, { tipo: 'usar_elixir', item: 'elixir_arcano' }).jogo;
    expect(bebeu.incursao?.buffs).toEqual(['elixir_arcano']);
    const volta = voltarACidade(agirNaTorre(bebeu, { tipo: 'retornar' }).jogo, 1, 0);
    expect(volta.inventario.elixir_arcano).toBe(0);
    expect(entrarNaTorre(volta, 1, 4).jogo.incursao?.buffs).toEqual([]);
  });
});

describe('aventureiro', () => {
  const grupoDe = (n: number) => Array.from({ length: n }, (_, i) => forte({ id: i === 0 ? 'h' : `a${i}` }));
  const convidado = (n: number) => irAoFim(cenario([ev('aventureiro')], grupoDe(n))).estado;

  it('espera a resposta antes de qualquer outra ação', () => {
    const e = convidado(2);
    expect(e.convite).not.toBeNull();
    expect(() => irAoFim(e)).toThrow('Responda');
    const recusou = agir(e, { tipo: 'responder_convite', aceitar: false }).estado;
    expect(recusou).toMatchObject({ convite: null });
    expect(recusou.grupo).toHaveLength(2);
  });

  it('entra se há vaga', () => {
    expect(agir(convidado(3), { tipo: 'responder_convite', aceitar: true }).estado.grupo).toHaveLength(4);
  });

  it('com o grupo cheio troca por um auxiliar, nunca pelo principal', () => {
    const e = convidado(4);
    expect(() => agir(e, { tipo: 'responder_convite', aceitar: true })).toThrow('cheio');
    expect(() => agir(e, { tipo: 'responder_convite', aceitar: true, substituir: 'h' })).toThrow('principal');
    const { grupo, naCidade } = agir(e, { tipo: 'responder_convite', aceitar: true, substituir: 'a2' }).estado;
    expect(grupo).toHaveLength(4);
    expect(naCidade).toMatchObject([{ motivo: 'retirado', personagem: { id: 'a2' } }]);
  });

  it('é garantido nos andares 4 e 9 enquanto falta gente', () => {
    const tem = (andar: number, tamanho: number): boolean[] =>
      Array.from({ length: 40 }, (_, i) =>
        iniciarIncursao({ semente: i, andar, recorde: andar, grupo: grupoDe(tamanho), idPrincipal: 'h' })
          .estado.mapa.eventos.some((e) => e.tipo === 'aventureiro'),
      );
    expect(tem(4, 3)).not.toContain(false);
    expect(tem(9, 3)).not.toContain(false);
    expect(tem(4, 4)).toContain(false);
    expect(tem(9, 4)).toContain(false);
    expect(tem(5, 3)).toContain(false);
  });
});

describe('armadilhas', () => {
  const armadilha = (qual: ArmadilhaId, x = 4): EventoMapa => ({ ...ev('armadilha', x), armadilha: qual });
  const dupla = (): Personagem[] => [forte(), forte({ id: 'b' })];
  /** O grupo pisa sem ter percebido. */
  const pisar = (e: EstadoIncursao) => irAoFim({ ...e, conhecidos: [], testados: ['armadilha-1'] });
  const cheio = atributosFinais(forte()).pv;
  const pvs = (e: EstadoIncursao) => e.grupo.map((m) => m.pv);
  const andar = (e: EstadoIncursao, passos: number): EstadoIncursao => {
    for (let i = 0; i < passos; i++) {
      e = agir(e, { tipo: 'mover', destino: { x: e.posicao.x === 1 ? 2 : 1, y: 1 } }).estado;
    }
    return e;
  };
  const envenenado = (e: EstadoIncursao, veneno = 25): EstadoIncursao => ({ ...e, grupo: e.grupo.map((m) => ({ ...m, veneno })) });

  it('para o grupo na casa e fica marcada como acionada, sem ser mais perigo', () => {
    const { estado, acontecimentos } = pisar(cenario([armadilha('espinhos')]));
    expect(estado.posicao).toEqual({ x: 4, y: 1 });
    expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'armadilha', qual: 'espinhos' }));
    expect(armadilhasUsadas(estado)).toMatchObject([{ desarmada: false }]);
    expect(eventosVisiveis(estado)).toEqual([]);
    expect(irAoFim(estado).estado.posicao).toEqual(fim);
  });

  it('espinhos ferem um só, sorteado, em 30% da vida máxima', () => {
    const alvos = new Set<number>();
    for (let semente = 1; semente <= 30; semente++) {
      const { estado } = pisar({ ...cenario([armadilha('espinhos')], dupla()), semente });
      const ferido = pvs(estado).findIndex((pv) => pv < cheio);
      expect([...pvs(estado)].sort((a, b) => a - b)).toEqual([cheio - Math.round(cheio * ARMADILHAS.espinhos.dano), cheio]);
      alvos.add(ferido);
    }
    expect(alvos).toEqual(new Set([0, 1]));
  });

  it('espinhos não derrubam', () => {
    expect(pisar(comMembro(cenario([armadilha('espinhos')]), 0, { pv: 3 })).estado.grupo[0]?.pv).toBe(1);
  });

  it('veneno pega todos e tira 1% por passo, 25 vezes ao todo', () => {
    const { estado } = pisar(cenario([armadilha('veneno')], dupla()));
    expect(estado.grupo.map((m) => m.veneno)).toEqual([25, 25]);
    expect(pvs(estado)).toEqual([cheio, cheio]);
    const porPasso = Math.round(cheio * ARMADILHAS.veneno.dano);
    const longe = { ...estado, posicao: inicio };
    expect(pvs(andar(longe, 1))).toEqual([cheio - porPasso, cheio - porPasso]);
    expect(pvs(andar(longe, 40))).toEqual([cheio - 25 * porPasso, cheio - 25 * porPasso]);
  });

  it('parado, o veneno não conta; andando, não derruba', () => {
    const e = envenenado(comMembro(cenario([]), 0, { pv: 2 }));
    expect(agir(e, { tipo: 'esperar', ms: 5000 }).estado.grupo[0]).toMatchObject({ pv: 2, veneno: 25 });
    expect(andar(e, 5).grupo[0]).toMatchObject({ pv: 1, veneno: 20 });
  });

  it('o veneno entra na luta, gasta as vezes que faltam e sai com o resto', () => {
    const { estado, acontecimentos } = irAoFim(envenenado(cenario([ev('luta')]), 10));
    const luta = acontecimentos.find((a) => a.tipo === 'luta');
    if (luta?.tipo !== 'luta') throw new Error('sem luta');
    // Três passos até a casa da luta, que é a do quarto.
    const naLuta = luta.resultado.log.filter((l) => l.tipo === 'dano_veneno').length;
    expect(naLuta).toBeGreaterThan(0);
    expect(estado.grupo[0]?.veneno).toBe(10 - 3 - naLuta);
  });

  it('na luta, o veneno derruba, e quem cai fica sem ele', () => {
    const e = envenenado(comMembro(cenario([ev('luta', 2)], dupla()), 1, { pv: 1 }));
    const { estado } = irAoFim(e);
    expect(estado.grupo[1]).toMatchObject({ pv: 0, veneno: 0 });
    expect(estado.grupo[0]?.pv).toBeGreaterThan(0);
  });

  it('pisar de novo recomeça a contagem, sem somar', () => {
    const { estado } = pisar(envenenado(cenario([armadilha('veneno')]), 20));
    expect(estado.grupo[0]?.veneno).toBe(25);
  });

  it('poção de vida e mista curam o veneno, mesmo com a vida cheia; a de mana não', () => {
    const base = envenenado(cenario([], dupla()));
    const e = { ...base, inventario: { ...base.inventario, pocao_vida: 1, pocao_mista: 1, pocao_mana: 1 } };
    for (const item of ['pocao_vida', 'pocao_mista'] as const) {
      const { estado } = agir(e, { tipo: 'usar_pocao', item, alvo: 'b' });
      expect(estado.grupo.map((m) => m.veneno)).toEqual([25, 0]);
      expect(estado.inventario[item]).toBe(0);
    }
    const semMana = comMembro(e, 1, { pm: 0 });
    expect(agir(semMana, { tipo: 'usar_pocao', item: 'pocao_mana', alvo: 'b' }).estado.grupo[1]?.veneno).toBe(25);
    expect(() => agir({ ...e, grupo: e.grupo.map((m) => ({ ...m, veneno: 0 })) }, { tipo: 'usar_pocao', item: 'pocao_vida', alvo: 'b' })).toThrow('cheio');
  });

  it('descansar tira o veneno e o gelo', () => {
    const e = envenenado({ ...cenario([ev('descanso', 2)]), gelado: true });
    const { estado } = agir(e, { tipo: 'descansar' });
    expect(estado).toMatchObject({ gelado: false, grupo: [{ veneno: 0, pv: cheio }] });
  });

  it('com a runa de gelo, cada passo do grupo dá mais tempo aos inimigos, mas ainda menos que o de quem persegue', () => {
    expect(ARMADILHAS.gelo.passoMs).toBeGreaterThan(EXPLORACAO.passoGrupoMs);
    expect(ARMADILHAS.gelo.passoMs).toBeLessThan(EXPLORACAO.inimigos.ritmoPerseguicaoMs);
    const longe = ev('luta', 6);
    const esperaDepois = (gelado: boolean): number => {
      const e = { ...cenario([longe]), gelado, inimigos: { 'luta-1': { posicao: longe.posicao, espera: 9000, perseguindo: false, passos: 0 } } };
      return andar(e, 1).inimigos['luta-1']?.espera ?? 0;
    };
    expect(9000 - esperaDepois(false)).toBe(EXPLORACAO.passoGrupoMs);
    expect(9000 - esperaDepois(true)).toBe(ARMADILHAS.gelo.passoMs);
  });

  it('a runa de gelo vale só para a próxima luta, e só para o grupo', () => {
    const { estado } = pisar(cenario([armadilha('gelo', 2), ev('luta', 4), ev('emboscada', 6)]));
    expect(estado.gelado).toBe(true);
    const { estado: depois, acontecimentos } = agir(estado, { tipo: 'mover', destino: { x: 4, y: 1 } });
    const luta = acontecimentos.find((a) => a.tipo === 'luta');
    if (luta?.tipo !== 'luta') throw new Error('sem luta');
    expect(luta.resultado.log.filter((l) => l.tipo === 'modificador' && l.origem === 'armadilha_gelo')).toEqual([
      { tipo: 'modificador', alvo: 'h', atributo: 'agi', valor: ARMADILHAS.gelo.agi, duracao: ARMADILHAS.gelo.turnos, origem: 'armadilha_gelo' },
    ]);
    expect(depois.gelado).toBe(false);
  });

  it('a pedra derruba um, qualquer um, e o XP só se perde se ele seguir caído', () => {
    const alvos = new Set<string | undefined>();
    for (let semente = 1; semente <= 30; semente++) {
      const grupo = [comXp(forte(), 200), comXp(forte({ id: 'b' }), 200)];
      const { estado, acontecimentos } = pisar({ ...cenario([armadilha('pedra')], grupo), semente });
      const a = acontecimentos.find((x) => x.tipo === 'armadilha');
      const caiu = a?.tipo === 'armadilha' ? a.caiu : undefined;
      alvos.add(caiu);
      expect(estado.situacao).toBe('explorando');
      expect(estado.grupo.map((m) => m.pv === 0)).toEqual(estado.grupo.map((m) => m.personagem.id === caiu));
      expect(estado.grupo.every((m) => m.personagem.xp === 200)).toBe(true);
      const revivido = agir(
        { ...estado, inventario: { ...estado.inventario, pocao_reviver: 1 } },
        { tipo: 'usar_pocao', item: 'pocao_reviver', alvo: caiu ?? '' },
      ).estado;
      expect(pvs(revivido).every((pv) => pv > 0)).toBe(true);
    }
    expect(alvos).toEqual(new Set(['h', 'b']));
  });

  describe('na passagem larga', () => {
    /** Corredor de duas casas de largura, fechado em x = 4 por uma armadilha só. */
    const larga = (qual: ArmadilhaId, muda: Partial<EstadoIncursao> = {}): EstadoIncursao => {
      const evento: EventoMapa = { id: 'armadilha-1', tipo: 'armadilha', posicao: { x: 4, y: 1 }, armadilha: qual, tambemEm: [{ x: 4, y: 2 }] };
      const e = tudoRevelado(incursaoEm(mapaDe(['########', '#......#', '#......#', '########'], { x: 3, y: 2 }, [evento]), dupla()));
      return { ...e, conhecidos: ['armadilha-1'], ...muda };
    };

    it('à vista, fecha todas as casas dela, e desarma-se de qualquer uma', () => {
      const e = larga('veneno');
      expect(caminho(e, { x: 6, y: 1 })).toBeNull();
      const { estado } = agir(e, { tipo: 'desarmar', evento: 'armadilha-1' });
      expect(estado.posicao).toEqual({ x: 4, y: 2 });
      expect(estado.resolvidos).toContain('armadilha-1');
      expect(caminho(estado, { x: 6, y: 1 })).not.toBeNull();
    });

    it('não percebida, dispara em qualquer das casas, e uma vez só', () => {
      const e = larga('veneno', { conhecidos: [], testados: ['armadilha-1'] });
      const { estado, acontecimentos } = agir(e, { tipo: 'mover', destino: { x: 4, y: 2 } });
      expect(acontecimentos.filter((a) => a.tipo === 'armadilha')).toHaveLength(1);
      // A outra casa dela já não faz nada, na ida ou na volta.
      const volta = agir(estado, { tipo: 'mover', destino: { x: 4, y: 1 } });
      expect(volta.acontecimentos.some((a) => a.tipo === 'armadilha')).toBe(false);
    });

    it('o jato queima em todas as casas no mesmo ritmo', () => {
      const { acesoMs, apagadoMs } = ARMADILHAS.jato;
      for (let relogio = 0; relogio < acesoMs + apagadoMs; relogio += 100) {
        const queimou = [1, 2].map((y) => agir(larga('jato', { posicao: { x: 3, y }, relogio }), { tipo: 'mover', destino: { x: 4, y } }).acontecimentos.some((a) => a.tipo === 'armadilha'));
        expect(queimou[0]).toBe(queimou[1]);
        expect(queimou[0]).toBe(ritmoDoJato({ x: 4, y: 1 }, relogio + EXPLORACAO.passoGrupoMs).aceso);
      }
    });
  });

  const aoLado = (e: EstadoIncursao) => ({ ...e, posicao: { x: 3, y: 1 } });
  const desarmar = (e: EstadoIncursao) => agir(aoLado(e), { tipo: 'desarmar', evento: 'armadilha-1' });

  it('à vista, fecha o caminho: só se passa tentando desarmar, e só ao lado dela', () => {
    const e = cenario([armadilha('espinhos')]);
    expect(() => irAoFim(e)).toThrow('fora de alcance');
    expect(() => agir(aoLado(e), { tipo: 'mover', destino: { x: 4, y: 1 } })).toThrow('fora de alcance');
    expect(() => agir(e, { tipo: 'desarmar', evento: 'armadilha-1' })).toThrow('desarmar');
    // Quem não a viu não tenta desarmar.
    expect(() => desarmar({ ...e, conhecidos: [], testados: ['armadilha-1'] })).toThrow('desarmar');
  });

  it('desarmada, não fere; se falha, fere como na pisada; nos dois casos abre o caminho', () => {
    const vistos = new Set<boolean>();
    for (let semente = 1; semente <= 40; semente++) {
      const e = { ...cenario([armadilha('espinhos')], dupla()), semente };
      const { estado, acontecimentos } = desarmar(e);
      const [usada] = armadilhasUsadas(estado);
      vistos.add(usada?.desarmada ?? false);
      expect(estado.posicao).toEqual({ x: 4, y: 1 });
      if (usada?.desarmada) {
        expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'armadilha_desarmada', por: 'h' }));
        expect(pvs(estado)).toEqual([cheio, cheio]);
      } else {
        expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'armadilha', falhou: 'h' }));
        expect(pvs(estado)).toEqual(pvs(pisar(e).estado));
      }
      expect(irAoFim(estado).estado.posicao).toEqual(fim);
    }
    expect(vistos).toEqual(new Set([true, false]));
  });

  it('tenta quem está de pé com a maior chance', () => {
    const e = cenario([armadilha('espinhos')], [forte(), forte({ id: 'l', classe: 'ladino' }), forte({ id: 'a', classe: 'arqueiro' })]);
    expect(quemDesarma(e)?.personagem.id).toBe('l');
    expect(quemDesarma(comMembro(e, 1, { pv: 0 }))?.personagem.id).toBe('a');
  });

  it.each([1, 25, 50, 75, 100])('no andar %i, a chance fica perto de 30, 45 e 77%', (andar) => {
    const chance = (classe: Personagem['classe'], raridade: Personagem['raridade'] = 'comum') =>
      chanceDeDesarmar({ andar, buffs: [], reliquia: null }, criarPersonagem({ id: 'x', nome: 'X', classe, raridade, semente: 1, nivel: andar }));
    for (const classe of ['guerreiro', 'mago', 'clerigo'] as const) {
      expect(chance(classe)).toBeGreaterThan(0.24);
      expect(chance(classe)).toBeLessThan(0.36);
    }
    expect(chance('arqueiro')).toBeGreaterThan(0.41);
    expect(chance('arqueiro', 'lendario')).toBeLessThan(0.55);
    expect(chance('ladino')).toBeGreaterThan(0.72);
    expect(chance('ladino', 'lendario')).toBeLessThan(0.93);
  });

  it('a chance nunca sai de 10 a 95%', () => {
    const p = (nivel: number, classe: Personagem['classe']) => criarPersonagem({ id: 'x', nome: 'X', classe, raridade: 'lendario', semente: 1, nivel });
    expect(chanceDeDesarmar({ andar: 100, buffs: [], reliquia: null }, p(1, 'clerigo'))).toBe(0.1);
    expect(chanceDeDesarmar({ andar: 1, buffs: [], reliquia: null }, p(100, 'ladino'))).toBe(0.95);
  });

  it('com um só de pé, a pedra fere e não derruba', () => {
    const e = comMembro(cenario([armadilha('pedra')], dupla()), 1, { pv: 0 });
    expect(pvs(pisar(e).estado)).toEqual([cheio - Math.round(cheio * ARMADILHAS.pedra.dano), 0]);
    expect(pvs(pisar(comMembro(e, 0, { pv: 1 })).estado)).toEqual([1, 0]);
  });
});

describe('armadilhas dos biomas altos', () => {
  const dupla = (): Personagem[] => [forte(), forte({ id: 'b', classe: 'mago' })];
  const com = (qual: ArmadilhaId, grupo = dupla()): EstadoIncursao => cenario([{ ...ev('armadilha'), armadilha: qual }], grupo);
  const maximos = (e: EstadoIncursao) => e.grupo.map((m) => atributosNaTorre(e, m.personagem));

  it('a runa sombria tira mana de todos, e nenhuma vida', () => {
    const e = { ...com('dreno'), conhecidos: [], testados: ['armadilha-1'] };
    const quase = comMembro(e, 0, { pm: 2 });
    const { estado, acontecimentos } = irAoFim(quase);
    const [, mago] = maximos(e);
    const perda = Math.round((mago?.pm ?? 0) * ARMADILHAS.dreno.pm);
    expect(estado.grupo.map((m) => m.pm)).toEqual([0, (mago?.pm ?? 0) - perda]);
    expect(estado.grupo.map((m) => m.pv)).toEqual(e.grupo.map((m) => m.pv));
    expect(acontecimentos).toContainEqual(expect.objectContaining({ qual: 'dreno', danos: {}, mana: { h: 2, b: perda } }));
  });

  describe('jato de fogo', () => {
    const casa = { x: 4, y: 1 };
    const { acesoMs, apagadoMs, dano } = ARMADILHAS.jato;
    /** O relógio com que falta isto para o jato acender. */
    const faltando = (ms: number): number => (ritmoDoJato(casa, 0).falta + (ritmoDoJato(casa, 0).aceso ? apagadoMs : 0) - ms + acesoMs + apagadoMs) % (acesoMs + apagadoMs);
    const aoLado = (ms: number): EstadoIncursao => ({ ...com('jato'), posicao: { x: 3, y: 1 }, relogio: faltando(ms) });
    const passar = (e: EstadoIncursao) => agir(e, { tipo: 'mover', destino: casa });
    const queimados = (e: EstadoIncursao) => maximos(e).map(({ pv }) => pv - Math.round(pv * dano));
    const pvs = (e: EstadoIncursao) => e.grupo.map((m) => m.pv);

    it('acende e apaga no ritmo', () => {
      expect(ritmoDoJato(casa, faltando(1))).toEqual({ aceso: false, falta: 1 });
      expect(ritmoDoJato(casa, faltando(0))).toEqual({ aceso: true, falta: acesoMs });
      expect(ritmoDoJato(casa, faltando(0) + acesoMs)).toEqual({ aceso: false, falta: apagadoMs });
    });

    it('vê-se sem percepção e não fecha o caminho nem aceita desarme', () => {
      const e = { ...com('jato'), conhecidos: [] };
      const { estado, acontecimentos } = agir(e, { tipo: 'mover', destino: { x: 2, y: 1 } });
      expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'revelou' }));
      expect(estado.conhecidos).toEqual(['armadilha-1']);
      expect(() => agir({ ...estado, posicao: { x: 3, y: 1 } }, { tipo: 'desarmar', evento: 'armadilha-1' })).toThrow('desarmar');
    });

    it('apagado, deixa passar; aceso, queima todos, para o grupo e não se gasta', () => {
      const livre = passar(aoLado(EXPLORACAO.passoGrupoMs + 50));
      expect(livre.acontecimentos.some((a) => a.tipo === 'armadilha')).toBe(false);
      expect(livre.estado.relogio).toBe(faltando(EXPLORACAO.passoGrupoMs + 50) + EXPLORACAO.passoGrupoMs);

      const e = aoLado(EXPLORACAO.passoGrupoMs - 50);
      const { estado, acontecimentos } = agir(e, { tipo: 'mover', destino: fim });
      expect(acontecimentos).toContainEqual(expect.objectContaining({ tipo: 'armadilha', qual: 'jato' }));
      expect(estado.posicao).toEqual(casa);
      expect(pvs(estado)).toEqual(queimados(e));
      expect(estado.resolvidos).toEqual([]);
      // Sair da casa não queima de novo.
      expect(pvs(agir(estado, { tipo: 'mover', destino: { x: 5, y: 1 } }).estado)).toEqual(queimados(e));
    });

    it('quem fica na casa se queima cada vez que ele acende, e nunca cai', () => {
      const e = { ...aoLado(300), posicao: casa };
      expect(proximoPasso(e)).toBe(300);
      expect(pvs(agir(e, { tipo: 'esperar', ms: 299 }).estado)).toEqual(pvs(e));
      const { estado } = agir(e, { tipo: 'esperar', ms: 300 });
      expect(pvs(estado)).toEqual(queimados(e));
      expect(proximoPasso(estado)).toBe(acesoMs + apagadoMs);
      expect(agir(comMembro(e, 0, { pv: 1 }), { tipo: 'esperar', ms: 300 }).estado.grupo[0]?.pv).toBe(1);
    });
  });

  describe('alçapão', () => {
    /** Um andar de verdade do Abismo, com o alçapão ao lado da entrada. */
    const noAbismo = (semente = 1): EstadoIncursao => {
      const { estado } = iniciarIncursao({ semente, andar: 85, recorde: 86, grupo: dupla().map((p) => ({ ...p, nivel: 100 })), idPrincipal: 'h', invasoes: { abismo: { vencidos: 0 } } });
      const ao = vizinhos(estado.mapa.lado, estado.posicao).find((p) => transitavel(estado, p));
      if (!ao) throw new Error('Entrada sem saída');
      const buraco: EventoMapa = { id: 'buraco', tipo: 'armadilha', armadilha: 'alcapao', posicao: ao };
      return { ...estado, mapa: { ...estado.mapa, eventos: [buraco, ...estado.mapa.eventos] }, testados: [...estado.testados, 'buraco'] };
    };
    const buracoDe = (e: EstadoIncursao) => e.mapa.eventos[0]?.posicao ?? inicio;
    const cair = (e: EstadoIncursao) => agir(e, { tipo: 'mover', destino: buracoDe(e) });

    it('derruba o grupo no andar de baixo, já vencido, longe dos inimigos, com um pouco de dano', () => {
      for (let semente = 1; semente <= 20; semente++) {
        const e = noAbismo(semente);
        const { estado, acontecimentos } = cair(e);
        expect(acontecimentos.map((a) => a.tipo)).toEqual(expect.arrayContaining(['andou', 'armadilha', 'caiu_andar']));
        expect(estado).toMatchObject({ andar: 84, recorde: 86, temChave: true, relogio: 0, invasoes: e.invasoes });
        expect(estado.grupo.map((m) => m.pv)).toEqual(maximos(e).map(({ pv }) => pv - Math.round(pv * ARMADILHAS.alcapao.dano)));
        expect(estado.mapa.eventos.every((v) => ['luta', 'emboscada', 'boss'].includes(v.tipo))).toBe(true);
        expect(eventosVisiveis(estado).some((v) => v.tipo === 'boss')).toBe(false);
        expect(Math.min(...estado.mapa.eventos.map((v) => distancia(v.posicao, estado.posicao)))).toBeGreaterThanOrEqual(ARMADILHAS.alcapao.longeDeInimigo);
        expect(transitavel(estado, estado.posicao)).toBe(true);
      }
    });

    it('a escada de baixo leva de volta ao andar como ele estava, na entrada, com o buraco à vista', () => {
      const antes = noAbismo();
      const { estado: embaixo } = cair({ ...antes, resolvidos: ['luta-1'] });
      const salvo = JSON.parse(JSON.stringify(embaixo)) as EstadoIncursao;
      const pe = escadaDe(embaixo.mapa)?.pe;
      if (!pe) throw new Error('andar sem escada');
      const { estado } = agir({ ...salvo, posicao: pe }, { tipo: 'subir' });
      expect(estado).toMatchObject({ andar: 85, recorde: 86, temChave: false, acima: null, posicao: antes.mapa.entrada, mapa: antes.mapa });
      expect(estado.resolvidos).toEqual(['luta-1', 'buraco']);
      expect(armadilhasUsadas(estado)).toMatchObject([{ evento: { id: 'buraco' }, desarmada: false }]);
      for (const m of embaixo.mapa.eventos) expect(estado.inimigos[m.id]?.passos ?? 0).toBe(0);
    });

    it('não derruba quem está com pouca vida', () => {
      expect(cair(comMembro(noAbismo(), 0, { pv: 3 })).estado.grupo[0]?.pv).toBe(1);
    });
  });
});
