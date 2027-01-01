import { describe, expect, it } from 'vitest';
import { rumoDoToque } from './Setas';

const nome = (dx: number, dy: number, atual: string | null = null) => rumoDoToque(dx, dy, atual)?.nome;

describe('área de toque das setas', () => {
  it('em cima de cada seta, no canto ao lado dela e um pouco fora da cruz, vale ela', () => {
    for (const [x, y, qual] of [[0, -1, 'cima'], [1, 0, 'direita'], [0, 1, 'baixo'], [-1, 0, 'esquerda']] as const) {
      for (const longe of [0.2, 0.33, 0.5, 0.58]) {
        for (const torto of [-0.9, 0, 0.9]) expect(nome((x + y * torto) * longe, (y + x * torto) * longe)).toBe(qual);
      }
    }
  });

  it('o meio não escolhe nada', () => {
    for (const [x, y] of [[0, 0], [0.15, 0], [-0.1, 0.16]] as const) expect(nome(x, y)).toBeUndefined();
  });

  it('tremer na diagonal não troca de seta; passar bem dela, sim', () => {
    expect(nome(0.34, -0.32, 'cima')).toBe('cima');
    expect(nome(0.32, -0.34, 'direita')).toBe('direita');
    expect(nome(0.4, -0.2, 'cima')).toBe('direita');
    expect(nome(0, 0.3, 'cima')).toBe('baixo');
  });
});
