import { describe, expect, it } from 'vitest';
import { heroi } from '../engine/cenario-teste';
import { executarCombate } from '../engine/combate';
import { inimigo } from '../engine/dados/inimigos';
import { fichaDeCombate } from '../engine/personagem';
import type { ClasseId } from '../engine/types';
import { reproduzir } from './reproducao';

const CLASSES: ClasseId[] = ['guerreiro', 'ladino', 'arqueiro', 'mago', 'clerigo'];

describe('reproduzir', () => {
  it('termina com o mesmo PV e PM que o motor calculou', () => {
    for (let semente = 1; semente <= 100; semente++) {
      const aliados = CLASSES.slice(semente % 3).map((classe) => ({
        ...fichaDeCombate(heroi({ id: classe, nome: classe, classe, nivel: 20, raridade: 'lendario', semente })),
        pvAtual: 100,
        pmAtual: 60,
      }));
      const r = executarCombate({
        aliados,
        inimigos: [inimigo('soberano_goblin', '', 12), inimigo('goblin_xama', '', 12)],
        semente,
      });
      const momentos = reproduzir(r);
      expect(momentos).toHaveLength(r.log.length);
      expect(momentos.at(-1)?.estado).toEqual(r.combatentes.map(({ pv, pm }) => ({ pv, pm })));
      for (const m of momentos) {
        for (const c of m.estado) expect(Math.min(c.pv, c.pm)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
