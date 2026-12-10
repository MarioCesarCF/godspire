import type { Raridade } from '../types';
import type { Genero } from './classes';

/** Peso de cada raridade no sorteio de aventureiros, na torre e na taverna. */
export const PESO_RARIDADE: Record<Raridade, number> = {
  comum: 60,
  raro: 28,
  epico: 10,
  lendario: 2,
};

export const NOMES: Record<Genero, string[]> = {
  feminino: ['Alda', 'Dalva', 'Flora', 'Iara', 'Kira', 'Mirela', 'Olga', 'Petra', 'Rosa', 'Teodora'],
  masculino: ['Bento', 'Caio', 'Elói', 'Galeno', 'Heitor', 'Jonas', 'Lauro', 'Nuno', 'Quirino', 'Saulo'],
};
