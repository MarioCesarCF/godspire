import { expect, it } from 'vitest';
import type { AtributoModificavel } from '../engine/types';
import { iconesDe } from './EfeitosAtivos';

const mod = (atributo: AtributoModificavel, valor: number, origem: string) => ({ atributo, valor, turnosRestantes: 2, origem });

it('um ícone por atributo, na direção da soma, e nenhum quando se anulam', () => {
  const modificadores = [mod('atq', 0.3, 'a'), mod('atq', -0.1, 'b'), mod('def', -0.2, 'c'), mod('agi', 0.1, 'd'), mod('agi', 0.2, 'e'), mod('agi', -0.3, 'f')];
  expect(iconesDe({ modificadores, venenos: [] })).toEqual([{ nome: 'sobe', sigla: 'ATQ' }, { nome: 'desce', sigla: 'DEF' }]);
});

it('preso, ferida e veneno vêm antes, e vários venenos são um ícone só', () => {
  const veneno = { dano: 5, turnosRestantes: 2, origem: 'x' };
  const icones = iconesDe({
    modificadores: [mod('atq', 0.3, 'a')],
    venenos: [veneno, { ...veneno, origem: 'y' }],
    ferida: { corte: 0.5, turnosRestantes: 1 },
    preso: true,
  });
  expect(icones.map((i) => i.nome)).toEqual(['preso', 'ferida', 'veneno', 'sobe']);
});
