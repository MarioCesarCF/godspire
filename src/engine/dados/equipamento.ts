import type { Atributo, Raridade, TipoPeca } from '../types';

/** Um nome é sorteado para cada peça; não muda o que ela dá. */
export const NOMES_PECA: Record<TipoPeca, string[]> = {
  arma_fisica: ['Espada', 'Adaga', 'Arco', 'Machado', 'Lança'],
  arma_magica: ['Cajado', 'Varinha', 'Orbe', 'Grimório'],
  armadura: ['Cota de malha', 'Gibão de couro', 'Brigantina', 'Manto reforçado'],
};

/** Na proporção do que um grupo de 5 usa. */
export const PESO_TIPO_PECA: Record<TipoPeca, number> = { arma_fisica: 3, arma_magica: 2, armadura: 5 };

/**
 * O que uma peça Comum de nível 1 dá. Arma ≈ 6% do atributo de quem está no nível dela; armadura ≈ 3%
 * da vida e 8% das defesas. Abaixo de 1, o arredondamento engoliria melhorias: só o PV pode repetir.
 */
export const ATRIBUTOS_PECA: Record<TipoPeca, Partial<Record<Atributo, number>>> = {
  arma_fisica: { atq: 1 },
  arma_magica: { atm: 1 },
  armadura: { pv: 3, def: 1, defm: 1 },
};

export const EQUIPAMENTO = {
  /** Aumento por nível da peça, no ritmo em que os personagens crescem. */
  crescimento: 0.1,
  fatorRaridade: { comum: 1, raro: 1.5, epico: 2.2, lendario: 3 } satisfies Record<Raridade, number>,

  /** Por baú; o da sala secreta dobra. Não depende da Sorte, para ela não virar obrigatória. */
  chanceBau: 0.3,
  /** O grande chefe do bioma sempre dá uma peça, no mínimo desta raridade. */
  minimoGrandeChefe: 'raro',

  /** Preço de cada melhoria, em andares de ouro no nível da peça. A última iguala a raridade seguinte. */
  melhorias: [0.1, 0.15, 0.2, 0.3, 0.4],
  /** Em andares de ouro no nível da peça; as melhorias não contam. */
  venda: { comum: 0.1, raro: 0.25, epico: 0.6, lendario: 2 } satisfies Record<Raridade, number>,
} as const;
