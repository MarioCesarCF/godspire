import { NOMES, PESO_RARIDADE } from './dados/aventureiros';
import { CLASSES, ROSTOS, type Genero } from './dados/classes';
import { criarPersonagem, prepararPadrao } from './personagem';
import { criarRng, type Rng } from './rng';
import type { ClasseId, Personagem, Raridade } from './types';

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

export function sortear<T>(rng: Rng, opcoes: readonly T[]): T {
  const [escolhido] = rng.embaralhar(opcoes);
  if (escolhido === undefined) throw new Error('Nada para sortear');
  return escolhido;
}

function sortearRaridade(rng: Rng): Raridade {
  const opcoes = Object.entries(PESO_RARIDADE) as [Raridade, number][];
  let ponto = rng.entre(0, opcoes.reduce((s, [, peso]) => s + peso, 0));
  for (const [raridade, peso] of opcoes) {
    ponto -= peso;
    if (ponto < 0) return raridade;
  }
  return 'comum';
}
