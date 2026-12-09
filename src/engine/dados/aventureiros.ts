import type { Raridade } from '../types';

/** Peso de cada raridade no sorteio de aventureiros. */
export const PESO_RARIDADE: Record<Raridade, number> = {
  comum: 60,
  raro: 28,
  epico: 10,
  lendario: 2,
};

export const NOMES = [
  'Alda', 'Bento', 'Caio', 'Dalva', 'Elói', 'Flora', 'Galeno', 'Heitor', 'Iara', 'Jonas',
  'Kira', 'Lauro', 'Mirela', 'Nuno', 'Olga', 'Petra', 'Quirino', 'Rosa', 'Saulo', 'Teodora',
];
