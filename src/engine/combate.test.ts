import { describe, expect, it } from 'vitest';
import { calcularDanoBase, chanceCritico, executarCombate } from './combate';
import { MANA_DO_ATAQUE } from './dados/balanceamento';
import { CRIATURAS } from './dados/criaturas';
import { habilidade } from './dados/habilidades';
import { inimigo } from './dados/inimigos';
import { criarRng } from './rng';
import type { Atributos, EventoCombate, FichaCombatente, ResultadoCombate } from './types';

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
  it('entra com veneno e lentidão, e o log os conta antes da primeira ação', () => {
    const r = executarCombate({
      aliados: [{
        ...ficha('heroi', { pv: 1000, agi: 10 }),
        venenos: [{ dano: 7, turnosRestantes: 2, origem: 'v' }],
        modificadores: [{ atributo: 'agi', valor: -0.5, turnosRestantes: 2, origem: 'g' }],
      }],
      inimigos: [ficha('alvo', { pv: 5000, agi: 1, atq: 0 })],
      semente: 1,
    });
    expect(r.log.slice(0, 2)).toEqual([
      { tipo: 'veneno', alvo: 'heroi', dano: 7, duracao: 2, origem: 'v' },
      { tipo: 'modificador', alvo: 'heroi', atributo: 'agi', valor: -0.5, duracao: 1, origem: 'g' },
    ]);
    expect(r.log.filter((e) => e.tipo === 'dano_veneno')).toHaveLength(2);
    const tempos = r.log.flatMap((e) => (e.tipo === 'acao' && e.ator === 'heroi' ? [e.tempo] : []));
    const [a = 0, b = 0, c = 0, d = 0] = tempos;
    // A espera até a primeira ação e a seguinte são dobradas; dali em diante, a de sempre.
    expect([a / (d - c), (b - a) / (d - c)]).toEqual([2, 2]);
    expect(c - b).toBeCloseTo(d - c);
  });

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

describe('mecânicas das classes avançadas', () => {
  /** O alvo não esquiva e aguenta tudo. */
  const ATOR = { atq: 100, atm: 100, agi: 20, sor: -10, pm: 999, pv: 1000 };
  const SACO = { pv: 100_000, atq: 0, def: 100, defm: 100, agi: 1, sor: -10 };
  type Extra = Partial<FichaCombatente>;
  const lutar = (
    sequencia: string[],
    { ator = {}, alvos = [ficha('saco', SACO)], aliados = [] }: { ator?: Extra; alvos?: FichaCombatente[]; aliados?: FichaCombatente[] } = {},
  ) =>
    executarCombate({
      aliados: [{ ...ficha('heroi', ATOR, sequencia), ...ator }, ...aliados],
      inimigos: alvos,
      semente: 3,
    });
  const primeiro = <T extends EventoCombate['tipo']>(r: ResultadoCombate, tipo: T, alvo?: string) =>
    r.log.find(
      (e): e is Extract<EventoCombate, { tipo: T }> => e.tipo === tipo && (!alvo || ('alvo' in e && e.alvo === alvo)),
    );

  const { efeitos } = habilidade('golpe_sedento', 'ativa');
  const absorve = (efeitos[0]?.tipo === 'dano' && efeitos[0].absorve) || 0;
  const bonusDe = (id: string): number => {
    const { efeito } = habilidade(id, 'passiva');
    return efeito.tipo === 'bonus' ? efeito.valor : 0;
  };

  it('o Ataque do grupo devolve mana ao acertar, até o máximo, e o dos inimigos não', () => {
    const volta = primeiro(lutar(['ataque_fisico'], { ator: { pmAtual: 0 } }), 'mana', 'heroi');
    expect(volta).toMatchObject({ valor: Math.round(ATOR.pm * MANA_DO_ATAQUE), pmRestante: Math.round(ATOR.pm * MANA_DO_ATAQUE) });
    expect(primeiro(lutar(['ataque_fisico'], { ator: { pmAtual: ATOR.pm - 1 } }), 'mana', 'heroi')).toMatchObject({ valor: 1 });
    expect(primeiro(lutar(['ataque'], { ator: { pmAtual: 0 } }), 'mana', 'heroi')).toBeUndefined();
  });

  it('sem mana para a habilidade, usa o Ataque de quem é', () => {
    const r = lutar(['golpe_pesado'], { ator: { pmAtual: 0, basico: 'ataque_magico' } });
    expect(r.log.find((e) => e.tipo === 'acao' && e.ator === 'heroi')).toMatchObject({ habilidade: 'ataque_magico', semPm: true });
  });

  it('Mira Apurada fortalece quem atira, e não o alvo, já nesse golpe', () => {
    const mods = lutar(['mira_apurada']).log.filter((e) => e.tipo === 'modificador');
    expect(new Set(mods.map((e) => e.tipo === 'modificador' && e.alvo))).toEqual(new Set(['heroi']));
    const dano = (id: string) => primeiro(lutar([id]), 'dano')?.valor ?? 0;
    expect(dano('mira_apurada') / dano('ataque')).toBeCloseTo(1.35, 1);
  });

  it('a cura do Paladino vem da vida máxima de quem recebe, não da Magia', () => {
    const { efeitos: [imposicao] } = habilidade('imposicao_de_maos', 'ativa');
    const fracao = imposicao?.tipo === 'cura_vida' ? imposicao.fracao : 0;
    const curaDe = (atm: number) =>
      primeiro(lutar(['imposicao_de_maos'], { ator: { pvAtual: 100, atributos: { ...BASE, ...ATOR, atm } } }), 'cura', 'heroi');
    expect(curaDe(100)).toMatchObject({ valor: Math.round(1000 * fracao), pvRestante: 100 + Math.round(1000 * fracao) });
    expect(curaDe(1)?.valor).toBe(curaDe(100)?.valor);
  });

  it('a Balada devolve PM só a quem tem a menor fração de mana', () => {
    const { efeitos: [balada] } = habilidade('balada_serena', 'ativa');
    const fracao = balada?.tipo === 'mana' ? balada.fracao : 0;
    const vazio = ficha('vazio', { pm: 200 });
    const meio = ficha('meio', { pm: 200 });
    const r = lutar(['balada_serena'], { aliados: [{ ...vazio, pmAtual: 0 }, { ...meio, pmAtual: 100 }] });
    const primeiraMana = r.log.find((e) => e.tipo === 'mana');
    expect(primeiraMana).toMatchObject({ alvo: 'vazio', valor: Math.round(200 * fracao), pmRestante: Math.round(200 * fracao) });
    // Na mesma ação ninguém mais recebe: o evento seguinte já não é de mana.
    expect(r.log[r.log.indexOf(primeiraMana!) + 1]?.tipo).not.toBe('mana');
  });

  it('absorção devolve parte do dano, sem passar do máximo', () => {
    const ferido = lutar(['golpe_sedento'], { ator: { pvAtual: 100 } });
    const dano = primeiro(ferido, 'dano', 'saco')?.valor ?? 0;
    expect(primeiro(ferido, 'cura', 'heroi')).toMatchObject({
      valor: Math.round(dano * absorve),
      pvRestante: 100 + Math.round(dano * absorve),
    });
    // De vida cheia, nada a recuperar no primeiro golpe.
    expect(lutar(['golpe_sedento']).log.slice(0, 3).map((e) => e.tipo)).toEqual(['acao', 'dano', 'acao']);
    expect(primeiro(lutar(['golpe_sedento'], { ator: { pvAtual: 999 } }), 'cura')?.valor).toBe(1);
  });

  it('do alvo que cai, só conta a vida que ele ainda tinha', () => {
    const r = lutar(['golpe_sedento'], { ator: { pvAtual: 100 }, alvos: [ficha('fraco', { ...SACO, pv: 20 })] });
    expect(primeiro(r, 'cura', 'heroi')?.valor).toBe(Math.round(20 * absorve));
  });

  it('a passiva de absorção vale para qualquer golpe', () => {
    const r = lutar(['ataque'], { ator: { pvAtual: 100, passivas: ['sede_de_sangue'] } });
    expect(primeiro(r, 'cura', 'heroi')?.valor).toBe(Math.round((primeiro(r, 'dano')?.valor ?? 0) * 0.1));
  });

  it('Execução mira em quem tem menos vida', () => {
    const alvos = [ficha('a', SACO), ficha('b', { ...SACO, pv: 5000 }), ficha('c', { ...SACO, pv: 9000 })];
    expect(primeiro(lutar(['execucao'], { alvos }), 'dano')?.alvo).toBe('b');
  });

  it('o crítico extra soma à sorte e respeita o teto', () => {
    const ator = (sor: number) =>
      executarCombate({ aliados: [ficha('x', { sor })], inimigos: [ficha('y', {})], semente: 1 }).combatentes[0];
    const normal = ator(0);
    const sortudo = ator(1000);
    if (!normal || !sortudo) throw new Error('sem combatente');
    expect(chanceCritico(normal, 0.25)).toBeCloseTo(chanceCritico(normal) + 0.25);
    expect(chanceCritico(sortudo, 0.25)).toBe(0.5);
  });

  it('defesa ignorada pela metade aumenta o dano na medida certa', () => {
    const golpe = primeiro(lutar(['flecha_atravessa_aco']), 'dano');
    const dano = (golpe?.valor ?? 0) / (golpe?.critico ? 1.5 : 1);
    // 100 × 1,8 contra DEF 50 em vez de 100, com a variação de ±10%.
    expect(dano).toBeGreaterThanOrEqual(108);
    expect(dano).toBeLessThanOrEqual(132);
  });

  it('passivas mudam o dano recebido, a fraqueza e a cura', () => {
    const medir = (sequencia: string[], passivas: string[], alvo: Extra = {}) =>
      primeiro(lutar(sequencia, { ator: { passivas }, alvos: [{ ...ficha('saco', SACO), ...alvo }] }), 'dano')?.valor ?? 0;
    expect(medir(['ataque'], [], { passivas: ['couraca'] }) / medir(['ataque'], [])).toBeCloseTo(1 + bonusDe('couraca'), 1);
    const fraco = { fraqueza: 'fogo' } as const;
    expect(medir(['bola_de_fogo'], ['dominio_elemental'], fraco) / medir(['bola_de_fogo'], [], fraco)).toBeCloseTo(1 + bonusDe('dominio_elemental') / 1.5, 1);
    const curar = (passivas: string[]) => primeiro(lutar(['curar'], { ator: { pvAtual: 1, passivas } }), 'cura')?.valor ?? 0;
    expect(curar(['graca']) / curar([])).toBeCloseTo(1 + bonusDe('graca'), 1);
  });

  describe('Ressurreição', () => {
    // O inimigo derruba o da frente antes de o clérigo agir, e depois só arranha.
    const cena = () =>
      executarCombate({
        aliados: [ficha('frente', { pv: 50, agi: 60 }, ['ataque']), ficha('heroi', { ...ATOR, agi: 30 }, ['ressurreicao'])],
        inimigos: [ficha('algoz', { pv: 3000, atq: 60, agi: 100, sor: -10 })],
        semente: 2,
      });

    it('levanta quem caiu, com vida, e a cura da habilidade também vale', () => {
      const { log } = cena();
      const i = log.findIndex((e) => e.tipo === 'reviveu');
      expect(log[i]).toMatchObject({ alvo: 'frente', pvRestante: 10 });
      expect(log[i + 1]).toMatchObject({ tipo: 'cura', alvo: 'frente' });
      expect(log.slice(0, i).some((e) => e.tipo === 'queda' && e.alvo === 'frente')).toBe(true);
    });

    it('quem se levanta espera a vez dele em vez de agir várias vezes seguidas', () => {
      const { log } = cena();
      const i = log.findIndex((e) => e.tipo === 'reviveu');
      const acoes = log.filter((e) => e.tipo === 'acao');
      expect(acoes.length).toBeGreaterThan(3);
      for (let n = 1; n < acoes.length; n++) {
        expect(acoes[n]?.tempo ?? 0).toBeGreaterThanOrEqual(acoes[n - 1]?.tempo ?? 0);
      }
      expect(log.slice(i).find((e) => e.tipo === 'acao')).not.toMatchObject({ ator: 'frente' });
    });

    it('sem ninguém caído, cura o mais ferido', () => {
      const r = lutar(['ressurreicao'], { aliados: [{ ...ficha('ferido', { pv: 500, agi: 1 }), pvAtual: 50 }] });
      expect(primeiro(r, 'reviveu')).toBeUndefined();
      expect(primeiro(r, 'cura')).toMatchObject({ alvo: 'ferido' });
    });
  });
});

describe('invocação', () => {
  const INVOCADOR = { pv: 200, pm: 999, atq: 40, atm: 80, def: 20, defm: 20, agi: 20, sor: -10 };
  const lutar = (sequencia: string[], inimigos: FichaCombatente[], aliados: FichaCombatente[] = [], passivas?: string[]) =>
    executarCombate({
      aliados: [{ ...ficha('dono', INVOCADOR, sequencia), ...(passivas && { passivas }) }, ...aliados],
      inimigos,
      semente: 5,
    });
  const saco = ficha('saco', { pv: 100_000, atq: 0, def: 100, defm: 100, agi: 1, sor: -10 });
  const invocacoes = (r: ResultadoCombate) => r.log.filter((e) => e.tipo === 'invocou');

  it('a criatura entra no meio da luta, no fim de combatentes, com atributos em fração dos do dono', () => {
    const r = lutar(['erguer_esqueleto', 'ataque'], [saco]);
    const esqueleto = r.combatentes.find((c) => c.id === 'dono:esqueleto');
    expect(r.inicio).toHaveLength(2);
    expect(r.combatentes.at(-1)).toBe(esqueleto);
    expect(esqueleto).toMatchObject({ lado: 'aliado', invocador: 'dono', criatura: 'esqueleto' });
    // ATQ parte do maior entre ATQ e ATM do dono; o PV, do PV dele.
    const { fracao } = CRIATURAS.esqueleto;
    expect(esqueleto?.base.atq).toBe(Math.round(80 * fracao.atq));
    expect(esqueleto?.base.pv).toBe(Math.round(200 * fracao.pv));
    expect(invocacoes(r)[0]).toMatchObject({ alvo: 'dono:esqueleto', pv: esqueleto?.base.pv, pm: 0 });
    expect(r.log.some((e) => e.tipo === 'acao' && e.ator === 'dono:esqueleto')).toBe(true);
  });

  it('uma por invocador: com a dela de pé, invocar de novo só recupera a vida', () => {
    const algoz = ficha('algoz', { pv: 100_000, atq: 30, def: 100, defm: 100, agi: 5, sor: -10 });
    const r = lutar(['erguer_esqueleto', 'erguer_cavaleiro'], [algoz]);
    expect(r.combatentes.filter((c) => c.invocador === 'dono')).toHaveLength(1);
    expect(invocacoes(r)).toHaveLength(1);
    expect(r.log.some((e) => e.tipo === 'cura' && e.alvo === 'dono:esqueleto')).toBe(true);
  });

  it('a da frente vira o alvo dos inimigos; a de trás fica depois do grupo', () => {
    const algoz = ficha('algoz', { pv: 100_000, atq: 30, def: 100, defm: 100, agi: 5, sor: -10 });
    const naFrente = lutar(['chamar_fera'], [algoz]);
    const depois = naFrente.log.slice(naFrente.log.findIndex((e) => e.tipo === 'invocou'));
    expect(depois.find((e) => e.tipo === 'dano' && e.alvo !== 'algoz')).toMatchObject({ alvo: 'dono:lobo' });
    const atras = lutar(['chamar_espirito'], [algoz]);
    const resto = atras.log.slice(atras.log.findIndex((e) => e.tipo === 'invocou'));
    expect(resto.find((e) => e.tipo === 'dano' && e.alvo !== 'algoz')).toMatchObject({ alvo: 'dono' });
  });

  it('a passiva de invocação fortalece a criatura', () => {
    const pv = (passivas?: string[]) =>
      lutar(['erguer_esqueleto'], [saco], [], passivas).combatentes.find((c) => c.invocador)?.base.pv ?? 0;
    const pacto = habilidade('pacto_sombrio', 'passiva').efeito;
    const bonus = pacto.tipo === 'bonus' ? pacto.valor : 0;
    expect(pv(['pacto_sombrio'])).toBe(Math.round(200 * CRIATURAS.esqueleto.fracao.pv * (1 + bonus)));
    expect(pv(['pacto_sombrio'])).toBeGreaterThan(pv());
  });

  it('vale para os dois lados: o inimigo que sobra só com a criatura perdeu', () => {
    // O espírito fica atrás de quem o chamou: o golpe pega o dono primeiro.
    const dono = ficha('d', { pv: 1, agi: 50 }, ['chamar_espirito']);
    const r = executarCombate({ aliados: [ficha('a', { atq: 500, per: 100 })], inimigos: [dono], semente: 1 });
    expect(r.vencedor).toBe('aliado');
    expect(r.combatentes.find((c) => c.criatura)?.pv).toBeGreaterThan(0);
  });

  it('com o grupo todo caído é derrota, mesmo com a criatura de pé', () => {
    const r = executarCombate({
      // O espírito fica atrás: o golpe no da frente derruba o dono, e ele continua de pé.
      aliados: [ficha('dono', { ...INVOCADOR, pv: 1, agi: 100 }, ['chamar_espirito'])],
      inimigos: [ficha('algoz', { pv: 100_000, atq: 50, def: 100, defm: 100, agi: 50, sor: -10 })],
      semente: 1,
    });
    expect(r.vencedor).toBe('inimigo');
    expect(r.combatentes.find((c) => c.invocador)?.pv).toBeGreaterThan(0);
  });

  it('o reviver não levanta criatura; caída, ela volta invocada de novo', () => {
    const algoz = ficha('algoz', { pv: 100_000, atq: 200, def: 100, defm: 100, agi: 30, sor: -10 });
    const tanque = ficha('tanque', { pv: 100_000, def: 1000, defm: 1000, agi: 1 });
    const r = executarCombate({
      aliados: [tanque, ficha('dono', { ...INVOCADOR, agi: 5 }, ['erguer_esqueleto', 'ressurreicao'])],
      inimigos: [algoz],
      semente: 4,
    });
    expect(r.log.some((e) => e.tipo === 'queda' && e.alvo === 'dono:esqueleto')).toBe(true);
    expect(r.log.some((e) => e.tipo === 'reviveu' && e.alvo === 'dono:esqueleto')).toBe(false);
    expect(invocacoes(r).length).toBeGreaterThan(1);
    expect(r.combatentes.filter((c) => c.invocador)).toHaveLength(1);
  });

  it('é determinística pela semente', () => {
    const a = lutar(['chamar_fera', 'tiro_de_caca'], [inimigo('goblin', 'A'), inimigo('slime', 'B')]);
    const b = lutar(['chamar_fera', 'tiro_de_caca'], [inimigo('goblin', 'A'), inimigo('slime', 'B')]);
    expect(a.log).toEqual(b.log);
  });

  it('o espírito se sacrifica para levantar quem caiu, e cai no lugar', () => {
    const algoz = ficha('algoz', { pv: 100_000, atq: 60, def: 100, defm: 100, agi: 30, sor: -10 });
    const r = executarCombate({
      aliados: [ficha('frente', { pv: 50, agi: 1 }), ficha('dono', { ...INVOCADOR, agi: 60 }, ['chamar_espirito', 'ataque'])],
      inimigos: [algoz],
      semente: 2,
    });
    const i = r.log.findIndex((e) => e.tipo === 'reviveu');
    expect(r.log[i]).toMatchObject({ alvo: 'frente' });
    expect(r.log.slice(i).find((e) => e.tipo === 'queda')).toMatchObject({ alvo: 'dono:espirito_do_bosque' });
  });
});

describe('Espírito do Bosque: um por luta', () => {
  it('chamado de novo, só cura: não levanta mais ninguém', () => {
    const r = executarCombate({
      aliados: [
        ficha('x', { pv: 50, agi: 1 }),
        ficha('y', { pv: 50, agi: 1 }),
        ficha('dono', { pv: 100_000, pm: 9999, atm: 80, def: 1000, defm: 1000, agi: 60 }, ['chamar_espirito']),
      ],
      inimigos: [ficha('algoz', { pv: 1_000_000, atq: 300, def: 1000, defm: 1000, agi: 30, sor: -10 })],
      semente: 3,
    });
    const i = r.log.findIndex((e) => e.tipo === 'reviveu');
    const depois = r.log.slice(i + 1);
    expect(r.log.filter((e) => e.tipo === 'reviveu')).toHaveLength(1);
    expect(depois.some((e) => e.tipo === 'invocou')).toBe(true);
    // Com gente caída, ele passa a curar quem está de pé.
    expect(r.combatentes.filter((c) => c.pv === 0).map((c) => c.id)).toEqual(['x', 'y']);
    const seiva = depois.findLastIndex((e) => e.tipo === 'acao' && e.habilidade === 'seiva');
    expect(depois[seiva + 1]).toMatchObject({ tipo: 'cura' });
  });
});

describe('Sentença Divina e Pena da Fênix', () => {
  // Nenhuma defesa, esquiva ou vida segura o golpe.
  const parado = (id: string, agi = 1) => ficha(id, { pv: 1_000_000, pm: 1000, def: 100_000, defm: 100_000, agi });
  const custo = habilidade('sentenca_divina', 'ativa').custoPm;
  const deus = (usos: number) => ficha('deus', { pv: 1_000_000, pm: custo * usos, atq: 0, agi: 50 }, ['sentenca_divina']);
  const fulminados = (r: ResultadoCombate) => r.log.flatMap((e) => (e.tipo === 'fulminou' ? [e.alvo] : []));

  it('mata na hora quem acerta, só até a mana acabar', () => {
    const r = executarCombate({ aliados: ['a', 'b', 'c'].map((id) => parado(id)), inimigos: [deus(2)], semente: 1 });
    const mortos = fulminados(r);
    expect(new Set(mortos).size).toBe(2);
    for (const c of r.combatentes.filter((x) => x.lado === 'aliado')) expect(c.pv === 0).toBe(mortos.includes(c.id));
  });

  it('sorteada: três vezes nos turnos combinados, nunca seguidas e em turnos que mudam de luta para luta', () => {
    const avatar = { ...ficha('deus', { pv: 1_000_000, pm: 1000, atq: 0, agi: 50 }), sorteado: { habilidade: 'sentenca_divina', vezes: 3, turnos: 12 } };
    const vistos = new Set<string>();
    for (let semente = 1; semente <= 60; semente++) {
      const r = executarCombate({ aliados: ['a', 'b', 'c', 'd'].map((id) => parado(id)), inimigos: [avatar], semente });
      const golpes = r.log.flatMap((e) => (e.tipo === 'acao' && e.ator === 'deus' ? [e.habilidade] : []));
      const em = golpes.flatMap((h, i) => (h === 'sentenca_divina' ? [i] : []));
      expect(em).toHaveLength(3);
      expect(Math.max(...em)).toBeLessThan(12);
      for (const i of em) expect(em).not.toContain(i + 1);
      vistos.add(em.join());
    }
    expect(vistos.size).toBeGreaterThan(20);
  });

  it('sorteia entre todos de pé, criatura inclusa', () => {
    const alvos = new Set<string>();
    for (let semente = 1; semente <= 60; semente++) {
      const dono = { ...parado('dono', 200), sequencia: ['chamar_espirito'] };
      const r = executarCombate({ aliados: [parado('a'), dono], inimigos: [deus(1)], semente });
      for (const id of fulminados(r)) alvos.add(id);
    }
    expect([...alvos].sort()).toEqual(['a', 'dono', 'dono:espirito_do_bosque']);
  });

  it('a Pena levanta na hora o primeiro que cai, uma vez, mesmo sendo o último de pé', () => {
    const lutar = (pena?: number) => executarCombate({ aliados: [parado('a')], inimigos: [deus(2)], semente: 1, ...(pena && { pena }) });
    expect(fulminados(lutar())).toEqual(['a']);
    const com = lutar(0.3);
    expect(com.log.filter((e) => e.tipo === 'reviveu')).toEqual([{ tipo: 'reviveu', alvo: 'a', pvRestante: 300_000, pena: true }]);
    expect(fulminados(com)).toEqual(['a', 'a']);
    expect(com.vencedor).toBe('inimigo');
  });

  it('a Pena não se gasta com criatura', () => {
    for (let semente = 1; semente <= 30; semente++) {
      const dono = { ...parado('dono', 200), sequencia: ['chamar_espirito'] };
      const r = executarCombate({ aliados: [dono], inimigos: [deus(1)], semente, pena: 0.3 });
      for (const e of r.log) if (e.tipo === 'reviveu') expect(e.alvo).toBe('dono');
    }
  });
});

describe('preso', () => {
  const RAIZES = ['raizes_constritoras'];
  const druida = ficha('druida', { pv: 10_000, pm: 9999, atm: 50, agi: 50 }, RAIZES);
  const lutar = (alvo: FichaCombatente, semente = 1) =>
    executarCombate({ aliados: [druida], inimigos: [alvo], semente });
  const alvo = ficha('alvo', { pv: 100_000, atq: 1, def: 100, defm: 100, agi: 10 });

  it('o preso perde a próxima vez, e só ela', () => {
    const { log } = lutar(alvo);
    const i = log.findIndex((e) => e.tipo === 'preso' && !e.resistiu);
    expect(i).toBeGreaterThan(-1);
    const depois = log.slice(i).filter((e) => (e.tipo === 'acao' && e.ator === 'alvo') || e.tipo === 'perdeu_vez');
    expect(depois[0]).toMatchObject({ tipo: 'perdeu_vez', alvo: 'alvo' });
  });

  it('o chefe resiste', () => {
    const { log } = lutar({ ...alvo, chefe: true });
    expect(log.some((e) => e.tipo === 'preso' && e.resistiu)).toBe(true);
    expect(log.some((e) => e.tipo === 'perdeu_vez')).toBe(false);
  });
});

describe('fim da torre', () => {
  // O inimigo age primeiro e só golpeia o tanque; a curandeira só cura o mais ferido.
  const lutar = (golpe: string) =>
    executarCombate({
      aliados: [
        ficha('tanque', { pv: 1000, agi: 10 }),
        ficha('curandeira', { pv: 1000, pm: 500, atm: 30, agi: 9 }, ['curar']),
      ],
      inimigos: [ficha('fera', { pv: 100000, pm: 500, atq: 60, agi: 20 }, [golpe])],
      semente: 3,
    });
  const primeiraCura = (r: ResultadoCombate) => r.log.find((e) => e.tipo === 'cura' && e.alvo === 'tanque');

  it('ferida corta a cura pela metade, com o mesmo golpe', () => {
    const sem = primeiraCura(lutar('golpe_pesado'));
    const com = primeiraCura(lutar('golpe_dilacerante'));
    expect(sem?.tipo === 'cura' && com?.tipo === 'cura').toBe(true);
    if (sem?.tipo !== 'cura' || com?.tipo !== 'cura') return;
    expect(Math.abs(com.valor - sem.valor / 2)).toBeLessThanOrEqual(1);
  });

  it('a Flecha Caçadora mira quem tem menos PV, não o primeiro da linha', () => {
    const r = executarCombate({
      aliados: [ficha('tanque', { pv: 1000, def: 50 }), ficha('mago', { pv: 300 })],
      inimigos: [ficha('arqueiro', { pv: 100000, atq: 30, agi: 20 }, ['flecha_cacadora'])],
      semente: 1,
    });
    const golpes = r.log.filter((e) => e.tipo === 'dano' && e.alvo !== 'arqueiro');
    expect(golpes[0]).toMatchObject({ alvo: 'mago' });
  });
});

describe('arma com dano elemental', () => {
  const golpes = (arma?: FichaCombatente['elementoArma'], alvo: Partial<FichaCombatente> = {}) => {
    const r = executarCombate({
      aliados: [{ ...ficha('heroi', { atq: 40 }), ...(arma && { elementoArma: arma }) }],
      inimigos: [{ ...ficha('alvo', { pv: 5000, agi: 1 }), ...alvo }],
      semente: 11,
    });
    return r.log.filter((e): e is Extract<EventoCombate, { tipo: 'dano' }> => e.tipo === 'dano' && e.alvo === 'alvo');
  };

  it('soma uma fração do golpe, sem mudar o resto do combate', () => {
    const sem = golpes();
    const com = golpes({ elemento: 'fogo', fracao: 0.2 });
    expect(com.length).toBeGreaterThan(2);
    for (let i = 0; i < 3; i++) {
      const [a, b] = [sem[i]!, com[i]!];
      expect(b.critico).toBe(a.critico);
      expect(b.valor).toBeGreaterThan(a.valor);
      expect(b.valor).toBeLessThanOrEqual(Math.round(a.valor * 1.2) + 1);
    }
  });

  it('dobra no que é fraco ao elemento e encolhe no que resiste', () => {
    const neutro = golpes({ elemento: 'fogo', fracao: 0.3 })[0]!.valor;
    const fraco = golpes({ elemento: 'fogo', fracao: 0.3 }, { fraqueza: 'fogo' })[0]!.valor;
    const resiste = golpes({ elemento: 'fogo', fracao: 0.3 }, { resistencia: 'fogo' })[0]!.valor;
    const puro = golpes()[0]!.valor;
    expect(fraco).toBeGreaterThan(neutro);
    expect(resiste).toBeLessThan(neutro);
    expect(resiste).toBeGreaterThan(puro);
  });

  it('é determinístico', () => {
    const a = golpes({ elemento: 'gelo', fracao: 0.15 });
    expect(a).toEqual(golpes({ elemento: 'gelo', fracao: 0.15 }));
  });
});
