import { PESO_RARIDADE } from './dados/aventureiros';
import { sortearPorPeso, type Rng } from './rng';
import type { Raridade } from './types';

/** Com `minimo`, as raridades abaixo dele ficam de fora e as outras mantêm a proporção. */
export function sortearRaridade(rng: Rng, minimo: Raridade = 'comum'): Raridade {
  const raridades = Object.keys(PESO_RARIDADE) as Raridade[];
  const aceitas = raridades.slice(raridades.indexOf(minimo));
  const pesos: Partial<Record<Raridade, number>> = {};
  for (const r of aceitas) pesos[r] = PESO_RARIDADE[r];
  return sortearPorPeso(rng, pesos);
}
