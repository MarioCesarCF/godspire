import { describe, expect, it } from 'vitest';
import { iniciarIncursao } from '../engine/incursao';
import { transitavel } from '../engine/exploracao';
import { criarPersonagem } from '../engine/personagem';
import { frenteDe, giroInicial, ladoForaDaVista } from './olhar';

describe('para onde o grupo olha', () => {
  it('quatro giros para o mesmo lado voltam à mesma frente, nos dois sentidos', () => {
    expect(frenteDe(0)).toEqual({ x: 0, y: -1 });
    expect(frenteDe(1)).toEqual({ x: 1, y: 0 });
    expect(frenteDe(-1)).toEqual(frenteDe(3));
    expect(frenteDe(-4)).toEqual(frenteDe(0));
  });

  it('avisa de que lado vem quem está fora da vista', () => {
    const aqui = { x: 5, y: 5 };
    expect(ladoForaDaVista(aqui, 0, { x: 5, y: 3 })).toBeNull();
    expect(ladoForaDaVista(aqui, 0, { x: 7, y: 5 })).toBe('direita');
    expect(ladoForaDaVista(aqui, 0, { x: 3, y: 5 })).toBe('esquerda');
    expect(ladoForaDaVista(aqui, 0, { x: 5, y: 7 })).toBe('tras');
    // Olhando para o leste, o norte fica à esquerda.
    expect(ladoForaDaVista(aqui, 1, { x: 5, y: 3 })).toBe('esquerda');
    expect(ladoForaDaVista(aqui, 3, { x: 5, y: 3 })).toBe('direita');
  });

  it('chega ao andar olhando para onde dá para andar', () => {
    const h = criarPersonagem({ id: 'h', nome: 'H', classe: 'guerreiro', raridade: 'epico', nivel: 1, semente: 1 });
    for (let semente = 1; semente <= 20; semente++) {
      const { estado } = iniciarIncursao({ semente, andar: 1, recorde: 1, grupo: [h], idPrincipal: 'h' });
      const f = frenteDe(giroInicial(estado));
      expect(transitavel(estado, { x: estado.posicao.x + f.x, y: estado.posicao.y + f.y })).toBe(true);
    }
  });
});
