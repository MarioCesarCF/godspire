import type { Habilidade } from '../types';

/** Habilidades de teste da Fase 1; o catálogo real vem com as classes (Fase 2). */
const LISTA: Habilidade[] = [
  {
    id: 'ataque',
    nome: 'Ataque',
    custoPm: 0,
    alvo: 'primeiro_inimigo',
    efeitos: [{ tipo: 'dano', natureza: 'fisico', poder: 1 }],
  },
  {
    id: 'golpe_pesado',
    nome: 'Golpe Pesado',
    custoPm: 5,
    alvo: 'primeiro_inimigo',
    efeitos: [{ tipo: 'dano', natureza: 'fisico', poder: 1.6 }],
  },
  {
    id: 'bola_de_fogo',
    nome: 'Bola de Fogo',
    custoPm: 8,
    alvo: 'todos_inimigos',
    efeitos: [{ tipo: 'dano', natureza: 'magico', poder: 0.9 }],
  },
  {
    id: 'seta_magica',
    nome: 'Seta Mágica',
    custoPm: 3,
    alvo: 'primeiro_inimigo',
    efeitos: [{ tipo: 'dano', natureza: 'magico', poder: 1.3 }],
  },
  {
    id: 'curar',
    nome: 'Curar',
    custoPm: 6,
    alvo: 'aliado_menor_pv',
    efeitos: [{ tipo: 'cura', poder: 1.2 }],
  },
  {
    id: 'grito_de_guerra',
    nome: 'Grito de Guerra',
    custoPm: 6,
    alvo: 'todos_aliados',
    efeitos: [{ tipo: 'modificador', atributo: 'atq', valor: 0.2, duracao: 3 }],
  },
  {
    id: 'postura_defensiva',
    nome: 'Postura Defensiva',
    custoPm: 4,
    alvo: 'proprio',
    efeitos: [{ tipo: 'modificador', atributo: 'def', valor: 0.5, duracao: 2 }],
  },
  {
    id: 'maldicao_fraqueza',
    nome: 'Maldição da Fraqueza',
    custoPm: 5,
    alvo: 'primeiro_inimigo',
    efeitos: [{ tipo: 'modificador', atributo: 'def', valor: -0.3, duracao: 3 }],
  },
];

export const HABILIDADES: Record<string, Habilidade> = Object.fromEntries(
  LISTA.map((h) => [h.id, h]),
);
