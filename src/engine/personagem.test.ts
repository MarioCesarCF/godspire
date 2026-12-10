import { describe, expect, it } from 'vitest';
import { peca } from './cenario-teste';
import { executarCombate } from './combate';
import { CLASSES } from './dados/classes';
import { atributosFinais, atributosNoNivel, criarPersonagem, fichaDeCombate, repertorio } from './personagem';
import type { Personagem, Raridade } from './types';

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
    expect([...ordem].sort()).toEqual([...CLASSES.guerreiro.habilidadesSorteaveis].sort());
  });
});

describe('fichaDeCombate', () => {
  const completo = novo('lendario', 20);

  it('aceita repetir ativa e usar o ataque básico', () => {
    const sequencia = ['golpe_pesado', 'golpe_pesado', 'ataque', 'investida'];
    const ficha = fichaDeCombate({ ...completo, sequencia, passivas: ['vigor', 'lamina_encantada'] });
    expect(ficha.sequencia).toEqual(sequencia);
    expect(ficha.passivas).toEqual(['vigor', 'lamina_encantada']);
  });

  it.each([
    ['mais de 4 ativas', { sequencia: Array<string>(5).fill('ataque') }, 'no máximo 4'],
    ['mais de 2 passivas', { passivas: ['vigor', 'lamina_encantada', 'ferreiro'] }, 'no máximo 2'],
    ['passiva repetida', { passivas: ['vigor', 'vigor'] }, 'repetida'],
    ['habilidade de outra classe', { sequencia: ['curar'] }, 'não conhece'],
    ['utilitária na sequência', { sequencia: ['ferreiro'] }, 'não é ativa'],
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
    armadura: peca({ id: 'q', tipo: 'armadura', nivel: 10 }),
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
