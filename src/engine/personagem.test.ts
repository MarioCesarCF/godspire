import { describe, expect, it } from 'vitest';
import { CLASSES } from './dados/classes';
import { atributosNoNivel, criarPersonagem, fichaDeCombate, repertorio } from './personagem';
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
