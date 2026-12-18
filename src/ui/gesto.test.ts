import { describe, expect, it } from 'vitest';
import { destinoDoGesto, passosDoGesto, seguirDedo } from './gesto';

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

  it('andando num eixo, a diagonal segue reto até o outro passar bem dele', () => {
    expect(passosDoGesto(APOIO, { x: 120, y: 125 }, DIREITA)).toEqual([DIREITA, BAIXO]);
    expect(passosDoGesto(APOIO, { x: 120, y: 131 }, DIREITA)).toEqual([BAIXO, DIREITA]);
    expect(passosDoGesto(APOIO, { x: 125, y: 120 }, BAIXO)).toEqual([BAIXO, DIREITA]);
  });

  it('rente à parede, entra na primeira abertura; na sala aberta, segue reto', () => {
    const CIMA = { x: 0, y: -1 };
    // Parede em y = 4, com passagem em x = 5; o grupo anda em y = 5, indo para a direita.
    const corredor = (p: { x: number; y: number }) => p.y === 5 || (p.y === 4 && p.x === 5);
    expect(destinoDoGesto({ x: 4, y: 5 }, [DIREITA, CIMA], corredor)).toEqual({ x: 5, y: 5 });
    expect(destinoDoGesto({ x: 5, y: 5 }, [DIREITA, CIMA], corredor)).toEqual({ x: 5, y: 4 });
    expect(destinoDoGesto({ x: 5, y: 5 }, [DIREITA], corredor)).toEqual({ x: 6, y: 5 });
    expect(destinoDoGesto({ x: 5, y: 5 }, [DIREITA, CIMA], () => true)).toEqual({ x: 6, y: 5 });
  });

  it('depois de um arraste longo, voltar um pouco já inverte a direção', () => {
    const apoio = seguirDedo(APOIO, { x: 300, y: 100 });
    expect(apoio).toEqual({ x: 260, y: 100 });
    expect(passosDoGesto(apoio, { x: 240, y: 100 })).toEqual([{ x: -1, y: 0 }]);
  });
});
