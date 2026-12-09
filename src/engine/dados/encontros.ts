import type { TipoEventoMapa } from '../types';

interface Encontro {
  /** Faixa de andares, inclusive. */
  de: number;
  ate: number;
  /** Chaves de `INIMIGOS`. O primeiro é o primeiro alvo do grupo. */
  inimigos: string[];
}

type TipoLuta = Extract<TipoEventoMapa, 'luta' | 'emboscada' | 'boss'>;

/**
 * 1º bioma. O número de inimigos acompanha o grupo esperado: 3 personagens até o andar 4, 4 do 5 ao
 * 9 e 5 a partir do 10. Até existirem outros biomas (Fase 3b), os andares acima do 10 repetem este.
 */
export const ENCONTROS: Record<TipoLuta, Encontro[]> = {
  luta: [
    { de: 1, ate: 4, inimigos: ['slime', 'slime', 'slime'] },
    { de: 1, ate: 4, inimigos: ['goblin', 'slime'] },
    { de: 1, ate: 4, inimigos: ['goblin', 'goblin'] },
    { de: 2, ate: 4, inimigos: ['lobo', 'lobo'] },
    { de: 3, ate: 4, inimigos: ['esqueleto', 'slime'] },

    { de: 5, ate: 9, inimigos: ['goblin', 'goblin', 'goblin_xama'] },
    { de: 5, ate: 9, inimigos: ['esqueleto', 'esqueleto'] },
    { de: 5, ate: 9, inimigos: ['lobo', 'lobo', 'lobo'] },
    { de: 5, ate: 9, inimigos: ['esqueleto', 'goblin', 'slime'] },

    { de: 10, ate: Infinity, inimigos: ['esqueleto', 'esqueleto', 'goblin_xama'] },
    { de: 10, ate: Infinity, inimigos: ['goblin', 'goblin', 'goblin_xama', 'slime'] },
    { de: 10, ate: Infinity, inimigos: ['lobo', 'lobo', 'lobo', 'lobo'] },
    { de: 10, ate: Infinity, inimigos: ['esqueleto', 'goblin', 'lobo', 'slime'] },
  ],
  emboscada: [
    { de: 1, ate: 4, inimigos: ['lobo', 'lobo'] },
    { de: 1, ate: 4, inimigos: ['goblin', 'slime'] },
    { de: 5, ate: 9, inimigos: ['lobo', 'lobo', 'lobo'] },
    { de: 5, ate: 9, inimigos: ['goblin', 'goblin', 'slime'] },
    { de: 10, ate: Infinity, inimigos: ['lobo', 'lobo', 'lobo', 'lobo'] },
    { de: 10, ate: Infinity, inimigos: ['goblin', 'goblin', 'lobo', 'lobo'] },
  ],
  boss: [
    { de: 1, ate: 4, inimigos: ['rei_goblin', 'goblin'] },
    { de: 5, ate: 9, inimigos: ['rei_goblin', 'goblin', 'goblin_xama'] },
    { de: 10, ate: Infinity, inimigos: ['rei_goblin', 'esqueleto', 'goblin', 'goblin_xama'] },
  ],
};

/** Grande chefe, no último andar de cada bioma. */
export const ANDARES_POR_BIOMA = 10;
export const GRANDE_CHEFE = ['soberano_goblin', 'goblin', 'goblin_xama'];
