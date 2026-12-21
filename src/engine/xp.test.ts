import { describe, expect, it } from 'vitest';
import { criarPersonagem } from './personagem';
import { distribuirXp, ganharXp, perderXp, xpParaProximoNivel } from './xp';

const heroi = (nivel: number, xp = 0, id = 'h') => ({
  ...criarPersonagem({ id, nome: id, classe: 'mago', raridade: 'comum', semente: 1, nivel }),
  xp,
});

describe('ganharXp', () => {
  it('sobe de nível e guarda o que sobra', () => {
    expect(ganharXp(heroi(1), xpParaProximoNivel(1) + 7, 1)).toMatchObject({ nivel: 2, xp: 7 });
  });

  it('sobe vários níveis de uma vez', () => {
    const total = xpParaProximoNivel(1) + xpParaProximoNivel(2);
    expect(ganharXp(heroi(1), total, 1)).toMatchObject({ nivel: 3, xp: 0 });
  });

  it.each([
    [1, 4],
    [10, 13],
    [97, 100],
    [100, 100],
  ])('no andar %i para no nível %i e descarta o excedente', (andar, limite) => {
    expect(ganharXp(heroi(limite - 1), 1e9, andar)).toMatchObject({ nivel: limite, xp: 0 });
  });

  it('acima do limite não ganha nem perde o XP que já tinha', () => {
    expect(ganharXp(heroi(6, 50), 1000, 1)).toMatchObject({ nivel: 6, xp: 50 });
  });
});

describe('distribuirXp', () => {
  it('dá o valor cheio a cada sobrevivente e nada a quem caiu', () => {
    const grupo = [heroi(1, 0, 'a'), heroi(1, 0, 'b'), heroi(1, 0, 'c')];
    expect(distribuirXp(grupo, ['a', 'c'], 30, 1).map((p) => p.xp)).toEqual([30, 0, 30]);
  });
});

describe('perderXp', () => {
  it('perde proporcional ao andar', () => {
    expect(perderXp(heroi(5, 100), 10).xp).toBe(90);
  });

  it('nunca reduz o nível nem deixa XP negativo', () => {
    expect(perderXp(heroi(5, 100), 100)).toMatchObject({ nivel: 5, xp: 0 });
    expect(perderXp(heroi(5, 0), 50)).toMatchObject({ nivel: 5, xp: 0 });
  });
});
