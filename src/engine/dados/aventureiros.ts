import type { Raridade } from '../types';
import type { Genero } from './classes';

/** Peso de cada raridade no sorteio de peças, e de aventureiros até o andar 30. */
export const PESO_RARIDADE: Record<Raridade, number> = {
  comum: 60,
  raro: 28,
  epico: 10,
  lendario: 2,
};

/** Aventureiros: pesos nesses andares, em linha reta entre eles. Mais Raros no fim, Épicos só perto do topo. */
export const RARIDADE_POR_ANDAR: { andar: number; pesos: Record<Raridade, number> }[] = [
  { andar: 30, pesos: PESO_RARIDADE },
  { andar: 50, pesos: { comum: 45, raro: 40, epico: 12, lendario: 3 } },
  { andar: 70, pesos: { comum: 35, raro: 45, epico: 16, lendario: 4 } },
  { andar: 100, pesos: { comum: 25, raro: 45, epico: 24, lendario: 6 } },
];

export const NOMES: Record<Genero, string[]> = {
  feminino: ['Alda', 'Dalva', 'Flora', 'Iara', 'Kira', 'Mirela', 'Olga', 'Petra', 'Rosa', 'Teodora'],
  masculino: ['Bento', 'Caio', 'Elói', 'Galeno', 'Heitor', 'Jonas', 'Lauro', 'Nuno', 'Quirino', 'Saulo'],
};
