import { describe, expect, it } from 'vitest';
import { peca } from './cenario-teste';
import { executarCombate } from './combate';
import { AVANCADAS } from './dados/avancadas';
import { APRENDIZADO } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import { atributosFinais, atributosNoNivel, criarPersonagem, fichaDeCombate, repertorio } from './personagem';
import type { AvancadaId, ClasseId, Personagem, Raridade } from './types';

const RARIDADES: Raridade[] = ['comum', 'raro', 'epico', 'lendario'];

const novo = (raridade: Raridade, nivel: number, semente = 1): Personagem =>
  criarPersonagem({ id: 'g', nome: 'G', classe: 'guerreiro', raridade, semente, nivel });

describe('atributosNoNivel', () => {
  it('no nível 1 é igual para todas as raridades', () => {
    for (const r of RARIDADES) {
      expect(atributosNoNivel('guerreiro', r, 1)).toEqual(CLASSES.guerreiro.iniciais);
    }
  });

  it('cresce conforme o multiplicador da raridade', () => {
    // Guerreiro: 120 + 12 × multiplicador × 10 níveis.
    expect(RARIDADES.map((r) => atributosNoNivel('guerreiro', r, 11).pv)).toEqual([240, 246, 252, 264]);
  });
});

describe('repertorio', () => {
  it('no nível 1 tem só as iniciais', () => {
    expect(repertorio(novo('lendario', 1))).toEqual(CLASSES.guerreiro.habilidadesIniciais);
  });

  it('no nível 20 tem 4, 5, 6 e 8 sorteadas conforme a raridade', () => {
    expect(RARIDADES.map((r) => repertorio(novo(r, 20)).length - 2)).toEqual([4, 5, 6, 8]);
  });

  it('a semente define a ordem, sem repetir habilidade', () => {
    const ordem = novo('comum', 1, 5).ordemHabilidades;
    expect(novo('comum', 1, 5).ordemHabilidades).toEqual(ordem);
    expect(novo('comum', 1, 6).ordemHabilidades).not.toEqual(ordem);
    const { habilidadesSorteaveis, habilidadesRaras } = CLASSES.guerreiro;
    expect(ordem).toHaveLength(APRENDIZADO.sorteadas);
    expect(new Set(ordem).size).toBe(ordem.length);
    for (const id of ordem) expect([...habilidadesSorteaveis, ...habilidadesRaras]).toContain(id);
  });

  it('as raras saem menos que as normais', () => {
    const { habilidadesRaras } = CLASSES.guerreiro;
    const vezes = Array.from({ length: 400 }, (_, s) => novo('comum', 1, s).ordemHabilidades);
    const media = (ids: string[]) =>
      vezes.reduce((t, ordem) => t + ordem.filter((id) => ids.includes(id)).length, 0) / vezes.length / ids.length;
    const normais = CLASSES.guerreiro.habilidadesSorteaveis;
    expect(media(habilidadesRaras)).toBeLessThan(media(normais) * 0.7);
    expect(media(habilidadesRaras)).toBeGreaterThan(0.2);
  });
});

describe('fichaDeCombate', () => {
  const completo = {
    ...novo('lendario', 20),
    ordemHabilidades: ['investida', 'vigor', 'lamina_encantada', 'ferreiro'],
  };

  it('aceita repetir ativa e usar o ataque básico', () => {
    const sequencia = ['golpe_pesado', 'golpe_pesado', 'ataque', 'investida'];
    const ficha = fichaDeCombate({ ...completo, sequencia, passivas: ['vigor', 'lamina_encantada'] });
    expect(ficha.sequencia).toEqual(['golpe_pesado', 'golpe_pesado', 'ataque_fisico', 'investida']);
    expect(ficha.passivas).toEqual(['vigor', 'lamina_encantada']);
  });

  it('espaço vazio luta com Ataque, no mesmo lugar', () => {
    const ficha = fichaDeCombate({ ...completo, sequencia: [null, 'investida', null, 'golpe_pesado'] });
    expect(ficha.sequencia).toEqual(['ataque_fisico', 'investida', 'ataque_fisico', 'golpe_pesado']);
  });

  it('o Ataque segue a arma: Magia para quem usa a mágica, Ataque para os outros, o Monge entre eles', () => {
    const basico = (classe: ClasseId, avancada?: AvancadaId) =>
      fichaDeCombate({ ...criarPersonagem({ id: 'x', nome: 'X', classe, raridade: 'raro', semente: 1, nivel: 25 }), ...(avancada && { avancada }) }).basico;
    expect((['guerreiro', 'ladino', 'arqueiro', 'mago', 'clerigo'] as const).map((c) => basico(c))).toEqual([
      'ataque_fisico', 'ataque_fisico', 'ataque_fisico', 'ataque_magico', 'ataque_magico',
    ]);
    expect(basico('clerigo', 'monge')).toBe('ataque_fisico');
    expect(basico('clerigo', 'druida')).toBe('ataque_magico');
  });

  it('personagem novo começa com as iniciais e o resto vazio', () => {
    expect(novo('comum', 1).sequencia).toEqual([...CLASSES.guerreiro.habilidadesIniciais, null, null]);
  });

  it.each([
    ['mais de 4 espaços', { sequencia: Array<string>(5).fill('ataque') }, 'tem 4 espaços'],
    ['menos de 4 espaços', { sequencia: ['ataque'] }, 'tem 4 espaços'],
    ['mais de 2 passivas', { passivas: ['vigor', 'lamina_encantada', 'ferreiro'] }, 'no máximo 2'],
    ['passiva repetida', { passivas: ['vigor', 'vigor'] }, 'repetida'],
    ['habilidade de outra classe', { sequencia: ['curar', null, null, null] }, 'não conhece'],
    ['utilitária na sequência', { sequencia: [null, 'ferreiro', null, null] }, 'não é ativa'],
  ])('recusa %s', (_caso, preparo, mensagem) => {
    expect(() => fichaDeCombate({ ...completo, ...preparo })).toThrow(mensagem);
  });

  it('recusa habilidade ainda não aprendida', () => {
    expect(() => fichaDeCombate({ ...novo('comum', 1), passivas: ['vigor'] })).toThrow('não conhece');
  });
});

describe('peças', () => {
  const armado = {
    ...novo('comum', 10),
    ordemHabilidades: ['vigor'],
    passivas: ['vigor'],
    arma: peca({ nivel: 10 }),
    armadura: peca({ id: 'q', tipo: 'armadura_fisica', nivel: 10 }),
  };

  it('somam aos atributos, e a luta parte dos mesmos números do mapa', () => {
    const sem = atributosFinais({ ...armado, arma: null, armadura: null });
    const com = atributosFinais(armado);
    for (const a of ['atq', 'pv', 'def', 'defm'] as const) expect(com[a]).toBeGreaterThan(sem[a]);
    expect(com).toMatchObject({ atm: sem.atm, agi: sem.agi, pm: sem.pm });
    expect(Number.isInteger(com.pv)).toBe(true);
    const luta = executarCombate({
      aliados: [fichaDeCombate(armado)],
      inimigos: [fichaDeCombate(novo('comum', 1))],
      semente: 1,
    });
    expect(luta.combatentes[0]?.base).toEqual(com);
  });

  it('arma do tipo errado não entra na luta', () => {
    const errada = { ...armado, arma: peca({ tipo: 'arma_magica', nome: 'Orbe' }) };
    expect(() => fichaDeCombate(errada)).toThrow('Orbe não serve');
  });
});

describe('classe avançada', () => {
  const promovido = (nivel: number, avancada: AvancadaId, base: Partial<Personagem> = {}): Personagem => ({
    ...novo('comum', nivel),
    ...base,
    avancada,
  });

  it('até o nível da troca não muda nada; depois cresce no ritmo dela', () => {
    expect(atributosNoNivel('guerreiro', 'comum', 20, 'berserker')).toEqual(atributosNoNivel('guerreiro', 'comum', 20));
    // Guerreiro no 20: 120 + 12 × 19. Berserker dali em diante: 13 por nível.
    expect(atributosNoNivel('guerreiro', 'comum', 30, 'berserker').pv).toBe(348 + 130);
    expect(atributosNoNivel('guerreiro', 'epico', 30, 'berserker').pv).toBe(Math.round(120 + (228 + 130) * 1.1));
  });

  it('o Monge bate com a Magia que o Clérigo tinha, sem perdê-la', () => {
    const clerigo = atributosNoNivel('clerigo', 'comum', 20);
    const monge = atributosNoNivel('clerigo', 'comum', 20, 'monge');
    expect(monge).toEqual({ ...clerigo, atq: clerigo.atm });
  });

  it('as habilidades chegam no nível certo, para toda raridade, depois das da base', () => {
    for (const raridade of RARIDADES) {
      const novas = (nivel: number): string[] =>
        repertorio({ ...promovido(nivel, 'cavaleiro'), raridade }).filter((id) =>
          AVANCADAS.cavaleiro.habilidades.includes(id),
        );
      expect(novas(34)).toEqual(['muralha']);
      expect(novas(35)).toEqual(['muralha', 'couraca']);
      expect(novas(80)).toEqual(AVANCADAS.cavaleiro.habilidades);
    }
  });
});
