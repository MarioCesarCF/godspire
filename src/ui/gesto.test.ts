import { describe, expect, it } from 'vitest';
import { passosDoGesto, seguirDedo } from './gesto';

const APOIO = { x: 100, y: 100 };
const DIREITA = { x: 1, y: 0 };
const BAIXO = { x: 0, y: 1 };

describe('gesto de andar', () => {
  it('movimento pequeno ainda é toque', () => {
    expect(passosDoGesto(APOIO, { x: 108, y: 95 })).toEqual([]);
  });

  it('ignora o tremor no outro eixo', () => {
    expect(passosDoGesto(APOIO, { x: 130, y: 105 })).toEqual([DIREITA]);
  });

  it('na diagonal, o eixo maior vem primeiro', () => {
    expect(passosDoGesto(APOIO, { x: 130, y: 120 })).toEqual([DIREITA, BAIXO]);
    expect(passosDoGesto(APOIO, { x: 120, y: 130 })).toEqual([BAIXO, DIREITA]);
  });

  it('depois de um arraste longo, voltar um pouco já inverte a direção', () => {
    const apoio = seguirDedo(APOIO, { x: 300, y: 100 });
    expect(apoio).toEqual({ x: 260, y: 100 });
    expect(passosDoGesto(apoio, { x: 240, y: 100 })).toEqual([{ x: -1, y: 0 }]);
  });
});
