import { NOMES } from './dados/aventureiros';
import { CLASSES, ROSTOS, type Genero } from './dados/classes';
import { criarPersonagem, prepararPadrao } from './personagem';
import { sortearRaridade } from './raridade';
import { criarRng, sortear } from './rng';
import type { ClasseId, Personagem } from './types';

/** Alguém pronto para lutar, sempre igual para a mesma semente. Só repete um nome em uso se faltar outro. */
export function sortearAventureiro(
  semente: number,
  nivel: number,
  nomesEmUso: readonly string[] = [],
): Personagem {
  const rng = criarRng(semente);
  const classe = sortear(rng, Object.keys(CLASSES) as ClasseId[]);
  const genero = sortear(rng, Object.keys(NOMES) as Genero[]);
  const livres = NOMES[genero].filter((n) => !nomesEmUso.includes(n));
  return prepararPadrao(
    criarPersonagem({
      id: `aventureiro-${semente}`,
      nome: sortear(rng, livres.length > 0 ? livres : NOMES[genero]),
      classe,
      raridade: sortearRaridade(rng),
      retrato: sortear(rng, ROSTOS[genero]),
      nivel,
      semente,
    }),
  );
}
