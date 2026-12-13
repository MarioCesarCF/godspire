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

/**
 * Os dez primeiros de cada lista vêm da primeira versão: a conversão do salvo da versão 1 acha o gênero
 * pelo nome. Nenhum repete os companheiros do começo nem aparece nas duas listas.
 */
export const NOMES: Record<Genero, string[]> = {
  feminino: [
    'Alda', 'Dalva', 'Flora', 'Iara', 'Kira', 'Mirela', 'Olga', 'Petra', 'Rosa', 'Teodora',
    'Adélia', 'Amara', 'Bárbara', 'Benta', 'Brites', 'Celeste', 'Clara', 'Dara', 'Edite', 'Elvira',
    'Fausta', 'Gilda', 'Helena', 'Ilsa', 'Ina', 'Joana', 'Leonor', 'Lúcia', 'Mafalda', 'Marta',
    'Nádia', 'Neusa', 'Odete', 'Paula', 'Quitéria', 'Rute', 'Sancha', 'Tália', 'Úrsula', 'Vera',
    'Violante', 'Zélia',
  ],
  masculino: [
    'Bento', 'Caio', 'Elói', 'Galeno', 'Heitor', 'Jonas', 'Lauro', 'Nuno', 'Quirino', 'Saulo',
    'Afonso', 'Álvaro', 'Amaro', 'Anselmo', 'Baltasar', 'Brás', 'Ciro', 'Dinis', 'Duarte', 'Egas',
    'Fernão', 'Gaspar', 'Gil', 'Gonçalo', 'Hugo', 'Ivo', 'Jacó', 'Lourenço', 'Martim', 'Mem',
    'Nestor', 'Otão', 'Paio', 'Rodrigo', 'Rui', 'Sancho', 'Tristão', 'Urbano', 'Vasco', 'Vicente',
    'Xisto', 'Zacarias',
  ],
};
