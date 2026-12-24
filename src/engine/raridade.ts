import { PESO_RARIDADE, RARIDADE_POR_ANDAR } from './dados/aventureiros';
import { sortearPorPeso, type Rng } from './rng';
import type { Raridade } from './types';

const RARIDADES = Object.keys(PESO_RARIDADE) as Raridade[];

/** A categoria acima; `null` no Lendário. */
export const proximaRaridade = (r: Raridade): Raridade | null => RARIDADES[RARIDADES.indexOf(r) + 1] ?? null;

/** Pesos de aventureiro no andar: antes do primeiro ponto vale ele, depois do último também. */
export function pesosDoAndar(andar: number): Record<Raridade, number> {
  const i = RARIDADE_POR_ANDAR.findIndex((p) => p.andar >= andar);
  const [a, b] = [RARIDADE_POR_ANDAR[i - 1], RARIDADE_POR_ANDAR[i]];
  if (!b) return RARIDADE_POR_ANDAR.at(-1)?.pesos ?? PESO_RARIDADE;
  if (!a) return b.pesos;
  const t = (andar - a.andar) / (b.andar - a.andar);
  return Object.fromEntries(
    RARIDADES.map((r) => [r, a.pesos[r] + (b.pesos[r] - a.pesos[r]) * t]),
  ) as Record<Raridade, number>;
}

/** Com `minimo`, as raridades abaixo dele ficam de fora e as outras mantêm a proporção. */
export function sortearRaridade(
  rng: Rng,
  minimo: Raridade = 'comum',
  pesos: Record<Raridade, number> = PESO_RARIDADE,
): Raridade {
  const aceitas = RARIDADES.slice(RARIDADES.indexOf(minimo));
  const escolhidos: Partial<Record<Raridade, number>> = {};
  for (const r of aceitas) escolhidos[r] = pesos[r];
  return sortearPorPeso(rng, escolhidos);
}
