import { describe, expect, it } from 'vitest';
import { calcularDanoBase, executarCombate } from './combate';
import { inimigo } from './dados/inimigos';
import { criarRng } from './rng';
import type { Atributos, FichaCombatente } from './types';

const BASE: Atributos = { pv: 100, pm: 20, atq: 10, def: 10, atm: 10, defm: 10, agi: 10, per: 5, sor: 5 };

function ficha(id: string, atributos: Partial<Atributos>, sequencia: string[] = ['ataque']): FichaCombatente {
  return { id, nome: id, atributos: { ...BASE, ...atributos }, sequencia };
}

describe('rng', () => {
  it('repete a sequência com a mesma semente e fica em [0, 1)', () => {
    const a = criarRng(42);
    const b = criarRng(42);
    for (let i = 0; i < 100; i++) {
      const x = a.proximo();
      expect(x).toBe(b.proximo());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('calcularDanoBase', () => {
  it('reduz pela metade quando DEF = constante da defesa', () => {
    expect(calcularDanoBase(100, 1, 100)).toBe(50);
  });
  it('aplica o poder da habilidade', () => {
    expect(calcularDanoBase(50, 1.6, 0)).toBe(80);
  });
});

describe('executarCombate', () => {
  const entrada = {
    aliados: [ficha('heroi', { atq: 14 }, ['ataque', 'golpe_pesado'])],
    inimigos: [inimigo('goblin', 'A'), inimigo('slime', 'B')],
  };

  it('é determinístico pela semente', () => {
    const a = executarCombate({ ...entrada, semente: 7 });
    const b = executarCombate({ ...entrada, semente: 7 });
    const c = executarCombate({ ...entrada, semente: 8 });
    expect(a.log).toEqual(b.log);
    expect(a.log).not.toEqual(c.log);
  });

  it('termina com vencedor e evento de fim', () => {
    const r = executarCombate({
      aliados: [ficha('heroi', { atq: 40, pv: 300 })],
      inimigos: [inimigo('slime')],
      semente: 1,
    });
    expect(r.vencedor).toBe('aliado');
    expect(r.log.at(-1)).toEqual({ tipo: 'fim', vencedor: 'aliado' });
  });

  it('quem tem o dobro de AGI age o dobro de vezes', () => {
    const r = executarCombate({
      aliados: [ficha('rapido', { agi: 20, atq: 0, pv: 1e6 })],
      inimigos: [ficha('lento', { agi: 10, atq: 0, pv: 1e6 })],
      semente: 1,
    });
    expect(r.vencedor).toBe('empate');
    const acoes = (id: string) => r.log.filter((e) => e.tipo === 'acao' && e.ator === id).length;
    expect(acoes('rapido') / acoes('lento')).toBeCloseTo(2, 1);
  });

  it('sem PM usa o ataque básico', () => {
    const r = executarCombate({
      aliados: [ficha('heroi', { pm: 0 }, ['golpe_pesado'])],
      inimigos: [inimigo('slime')],
      semente: 1,
    });
    const primeira = r.log.find((e) => e.tipo === 'acao' && e.ator === 'heroi');
    expect(primeira).toMatchObject({ habilidade: 'ataque', semPm: true });
  });

  it('cura o aliado com menor % de PV', () => {
    const r = executarCombate({
      aliados: [ficha('tanque', { agi: 5 }), ficha('clerigo', { agi: 5, atq: 0 }, ['curar'])],
      inimigos: [ficha('lobo', { agi: 10, atq: 30, def: 1000 })],
      semente: 3,
    });
    const cura = r.log.find((e) => e.tipo === 'cura');
    expect(cura).toMatchObject({ alvo: 'tanque' });
  });
});

describe('passivas', () => {
  // Alvo com AGI alta esquiva no teto contra dano físico; DEF e DEFM bem diferentes.
  const alvo = ficha('alvo', { pv: 5000, def: 300, defm: 0, agi: 60, atq: 1 });
  const lutar = (passivas: string[], semente = 3) =>
    executarCombate({
      aliados: [{ ...ficha('heroi', { pv: 5000, atq: 50, atm: 1 }), passivas }],
      inimigos: [alvo],
      semente,
    });
  const danosNoAlvo = (r: ReturnType<typeof lutar>): number[] =>
    r.log.flatMap((e) => (e.tipo === 'dano' && e.alvo === 'alvo' ? [e.valor] : []));

  it('de atributo aumenta inclusive o PV máximo', () => {
    const heroi = lutar(['vigor']).combatentes[0];
    expect(heroi?.base.pv).toBe(5750);
  });

  it('de conversão usa a DEFM, ignora esquiva e mantém o ATQ', () => {
    const r = lutar(['lamina_encantada']);
    expect(r.log.some((e) => e.tipo === 'esquiva' && e.alvo === 'alvo')).toBe(false);
    expect(Math.min(...danosNoAlvo(r))).toBeGreaterThanOrEqual(45);
    const semPassiva = lutar([]);
    expect(semPassiva.log.some((e) => e.tipo === 'esquiva' && e.alvo === 'alvo')).toBe(true);
    expect(Math.max(...danosNoAlvo(semPassiva))).toBeLessThan(25);
  });

  it('ao acertar aplica o efeito só em parte dos golpes', () => {
    const r = lutar(['laminas_sujas']);
    const aplicados = r.log.filter((e) => e.tipo === 'veneno').length;
    expect(aplicados).toBeGreaterThan(0);
    expect(aplicados).toBeLessThan(danosNoAlvo(r).length);
  });

  it('recusa habilidade ativa no lugar de passiva', () => {
    expect(() => lutar(['golpe_pesado'])).toThrow('não é passiva');
  });
});

describe('veneno', () => {
  const envenenar = (pvAlvo: number, sequencia: string[], pm: number) =>
    executarCombate({
      aliados: [ficha('ladino', { pv: 5000, pm, atq: 100, agi: 10 }, sequencia)],
      inimigos: [ficha('alvo', { pv: pvAlvo, def: 0, agi: 10, atq: 1 })],
      semente: 1,
    });

  it('ignora a defesa, dura o número de turnos e expira', () => {
    // PM para uma única Nuvem Tóxica (8); depois só ataque básico.
    const r = envenenar(2000, ['nuvem_toxica'], 8);
    const ticks = r.log.filter((e) => e.tipo === 'dano_veneno');
    expect(ticks.map((e) => e.valor)).toEqual([35, 35, 35]);
  });

  it('derruba a vítima antes de ela agir', () => {
    const r = envenenar(30, ['nuvem_toxica'], 8);
    expect(r.vencedor).toBe('aliado');
    expect(r.log.slice(-3).map((e) => e.tipo)).toEqual(['dano_veneno', 'queda', 'fim']);
    expect(r.log.some((e) => e.tipo === 'acao' && e.ator === 'alvo')).toBe(false);
  });

  it('reaplicar renova em vez de acumular', () => {
    const r = envenenar(2000, ['nuvem_toxica'], 16);
    // Duas aplicações em turnos seguidos: 1 tick da primeira + 3 da renovada.
    expect(r.log.filter((e) => e.tipo === 'dano_veneno')).toHaveLength(4);
  });

  it('golpe esquivado não envenena', () => {
    for (let semente = 1; semente <= 50; semente++) {
      const { log } = executarCombate({
        aliados: [ficha('ladino', { pm: 5 }, ['lamina_envenenada'])],
        inimigos: [ficha('alvo', { agi: 60 })],
        semente,
      });
      log.forEach((e, i) => {
        if (e.tipo === 'veneno') expect(log[i - 1]?.tipo).toBe('dano');
      });
    }
  });
});

describe('estado de entrada', () => {
  it('usa o PV e o PM com que o personagem chega, sem passar do máximo', () => {
    const r = executarCombate({
      aliados: [{ ...ficha('heroi', { pm: 20 }, ['golpe_pesado']), pvAtual: 1, pmAtual: 0 }],
      inimigos: [{ ...ficha('alvo', { pv: 50 }), pvAtual: 999 }],
      semente: 1,
    });
    expect(r.vencedor).toBe('inimigo');
    expect(r.log.some((e) => e.tipo === 'acao' && e.habilidade === 'golpe_pesado')).toBe(false);
    expect(r.combatentes[1]?.pv).toBeLessThanOrEqual(50);
  });

  it('na emboscada cada inimigo age antes do grupo, mesmo mais lento', () => {
    const { log } = executarCombate({
      aliados: [ficha('heroi', { agi: 50, pv: 500 })],
      inimigos: [ficha('a', { agi: 1 }), ficha('b', { agi: 1 })],
      semente: 1,
      inimigosPrimeiro: true,
    });
    const atores = log.flatMap((e) => (e.tipo === 'acao' ? [e.ator] : []));
    expect(atores.slice(0, 3)).toEqual(['a', 'b', 'heroi']);
  });
});

describe('elementos', () => {
  /** Dano do primeiro golpe e do primeiro veneno num alvo com essas reações. */
  const golpe = (habilidade: string, reacoes: Pick<FichaCombatente, 'fraqueza' | 'resistencia'> = {}) => {
    const { log } = executarCombate({
      aliados: [ficha('heroi', { atq: 200, atm: 200, pm: 100, agi: 100 }, [habilidade])],
      inimigos: [{ ...ficha('alvo', { pv: 100_000, agi: 5 }), ...reacoes }],
      semente: 3,
    });
    const dano = log.find((e) => e.tipo === 'dano');
    const veneno = log.find((e) => e.tipo === 'veneno');
    const turno = log.find((e) => e.tipo === 'dano_veneno');
    return { dano, veneno, turno };
  };

  it.each([
    ['bola_de_fogo', 'fogo'],
    ['nevasca', 'gelo'],
    ['raio', 'raio'],
    ['luz_sagrada', 'luz'],
    ['martelo_sagrado', 'luz'],
  ] as const)('%s bate mais no fraco a %s e menos no resistente', (habilidade, elemento) => {
    const neutro = golpe(habilidade).dano?.valor ?? 0;
    const fraco = golpe(habilidade, { fraqueza: elemento }).dano;
    const resistente = golpe(habilidade, { resistencia: elemento }).dano;
    expect((fraco?.valor ?? 0) / neutro).toBeCloseTo(1.5, 1);
    expect((resistente?.valor ?? 0) / neutro).toBeCloseTo(0.5, 1);
    expect([fraco?.reacao, resistente?.reacao]).toEqual(['fraco', 'resistiu']);
  });

  it('o veneno muda uma vez só, e o golpe que o leva segue neutro', () => {
    const neutro = golpe('lamina_envenenada');
    const fraco = golpe('lamina_envenenada', { fraqueza: 'veneno' });
    const resistente = golpe('lamina_envenenada', { resistencia: 'veneno' });
    expect(fraco.dano).toEqual(neutro.dano);
    expect([neutro.veneno?.dano, fraco.veneno?.dano, resistente.veneno?.dano]).toEqual([70, 105, 35]);
    expect(fraco.turno?.valor).toBe(105);
    expect(fraco.veneno?.reacao).toBe('fraco');
  });

  it('golpe comum e magia sem elemento não mudam', () => {
    for (const habilidade of ['ataque', 'golpe_pesado', 'seta_magica']) {
      for (const elemento of ['fogo', 'gelo', 'raio', 'luz', 'veneno'] as const) {
        expect(golpe(habilidade, { fraqueza: elemento }).dano).toEqual(golpe(habilidade).dano);
        expect(golpe(habilidade, { resistencia: elemento }).dano).toEqual(golpe(habilidade).dano);
      }
    }
  });
});
