import type { Bioma } from '../types';

export const ANDARES_POR_BIOMA = 10;

/** Na ordem da torre. Os biomas 7 a 10 (Fase 3c) entram no fim da lista. */
export const BIOMAS: Bioma[] = [
  {
    id: 'goblins',
    nome: 'Covil dos Goblins',
    grandeChefe: ['soberano_goblin', 'goblin', 'goblin_xama'],
    forca: 1.01,
    xp: 1,
  },
  {
    id: 'catacumbas',
    nome: 'Catacumbas',
    fraqueza: 'luz',
    resistencia: 'veneno',
    grandeChefe: ['lich', 'zumbi', 'cultista'],
    forca: 1.17,
    xp: 1.15,
  },
  {
    id: 'gelo',
    nome: 'Cavernas de Gelo',
    fraqueza: 'fogo',
    resistencia: 'gelo',
    grandeChefe: ['rainha_do_gelo', 'elemental_de_gelo', 'lobo_branco'],
    forca: 1.255,
    xp: 1.5,
  },
  {
    id: 'ruinas',
    nome: 'Ruínas Alagadas',
    fraqueza: 'raio',
    resistencia: 'fogo',
    grandeChefe: ['hidra', 'homem_peixe', 'sereia'],
    forca: 1.365,
    xp: 1.7,
  },
  {
    id: 'bosque',
    nome: 'Bosque Sombrio',
    fraqueza: 'fogo',
    resistencia: 'raio',
    grandeChefe: ['ent_anciao', 'aranha', 'driade'],
    forca: 1.4,
    xp: 2.7,
  },
  {
    id: 'vulcao',
    nome: 'Coração do Vulcão',
    fraqueza: 'gelo',
    resistencia: 'fogo',
    grandeChefe: ['dragao', 'salamandra', 'cao_infernal'],
    forca: 1.41,
    xp: 2.9,
  },
  {
    id: 'cidadela',
    nome: 'Cidadela de Ferro',
    fraqueza: 'raio',
    resistencia: 'gelo',
    grandeChefe: ['colosso', 'golem_de_ferro', 'guardiao_de_cristal'],
    forca: 1.545,
    xp: 3.1,
  },
  {
    id: 'elfos',
    nome: 'Corte dos Elfos Sombrios',
    fraqueza: 'veneno',
    resistencia: 'raio',
    grandeChefe: ['alta_sacerdotisa', 'guerreiro_elfo', 'maga_elfa'],
    forca: 1.49,
    xp: 3.3,
  },
  {
    id: 'abismo',
    nome: 'Abismo',
    fraqueza: 'luz',
    resistencia: 'fogo',
    grandeChefe: ['senhor_do_abismo', 'carrasco', 'diabo_vermelho'],
    forca: 1.6,
    xp: 3.5,
  },
  // Sem fraqueza de bioma: cada inimigo tem a sua.
  {
    id: 'deuses',
    nome: 'Salão dos Deuses',
    resistencia: 'luz',
    grandeChefe: ['avatar_dos_deuses', 'anjo', 'sentinela'],
    forca: 1.79,
    xp: 3.7,
  },
];

const bioma = (indice: number): Bioma => {
  const achado = BIOMAS[indice];
  if (!achado) throw new Error(`Bioma inexistente: ${indice}`);
  return achado;
};

/** Vencer o boss deste andar e subir encerra a torre: não há andar acima. */
export const ANDAR_DO_TOPO = BIOMAS.length * ANDARES_POR_BIOMA;

const dezena = (andar: number): number => Math.floor((andar - 1) / ANDARES_POR_BIOMA);

/** Depois do último bioma pronto, a torre recomeça do primeiro. */
export const biomaDoAndar = (andar: number): Bioma => bioma(dezena(andar) % BIOMAS.length);

/** O XP não recomeça: acima do último bioma pronto vale o dele. A força acompanha os inimigos do bioma. */
export const fatorDeXp = (andar: number): number =>
  bioma(Math.min(dezena(andar), BIOMAS.length - 1)).xp;

export const ehAndarDeGrandeChefe = (andar: number): boolean => andar % ANDARES_POR_BIOMA === 0;

