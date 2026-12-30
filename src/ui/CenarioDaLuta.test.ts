import { describe, expect, it } from 'vitest';
import { mapaDe } from '../engine/cenario-teste';
import { BIOMAS } from '../engine/dados/biomas';
import { LUGARES_DA_LUTA, desenhoDoCenario, lugarDaLuta } from './CenarioDaLuta';

describe('cenário da luta', () => {
  const mapa = { ...mapaDe(['######', '#..###', '#....#', '######'], { x: 1, y: 1 }), salas: [{ x: 1, y: 1, largura: 2, altura: 2 }] };

  it('segue o lugar do encontro', () => {
    expect(lugarDaLuta({ mapa, posicao: { x: 2, y: 2 } }, { tipo: 'luta' })).toBe('sala');
    expect(lugarDaLuta({ mapa, posicao: { x: 3, y: 2 } }, { tipo: 'emboscada' })).toBe('corredor');
    expect(lugarDaLuta({ mapa, posicao: { x: 3, y: 2 } }, { tipo: 'invasores' })).toBe('corredor');
  });

  it('o guardião tem o dele em qualquer lugar', () => {
    for (const x of [1, 3]) expect(lugarDaLuta({ mapa, posicao: { x, y: 2 } }, { tipo: 'boss' })).toBe('guardiao');
  });

  it('todo bioma tem os três desenhos', () => {
    for (const { id } of BIOMAS) for (const lugar of LUGARES_DA_LUTA) expect(desenhoDoCenario(id, lugar)).toBeTruthy();
  });
});
