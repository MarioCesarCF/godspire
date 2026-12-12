import type { Atributo, FichaCombatente } from '../types';
import { CRESCIMENTO_INIMIGO, EXPOENTE_INIMIGO } from './balanceamento';
import { biomaDoAndar, fatorDeXp } from './biomas';

interface ModeloInimigo extends Omit<FichaCombatente, 'id'> {
  /** XP que cada sobrevivente recebe, no 1º andar. */
  xp: number;
}

/** Inimigos de todos os biomas, com os atributos que teriam no 1º andar. */
export const INIMIGOS: Record<string, ModeloInimigo> = {
  slime: {
    nome: 'Slime',
    atributos: { pv: 46, pm: 0, atq: 12, def: 4, atm: 2, defm: 2, agi: 6, per: 2, sor: 2 },
    sequencia: ['ataque'],
    xp: 6,
  },
  goblin: {
    nome: 'Goblin',
    atributos: { pv: 57, pm: 10, atq: 16, def: 6, atm: 3, defm: 4, agi: 12, per: 6, sor: 6 },
    sequencia: ['ataque', 'ataque', 'golpe_pesado'],
    xp: 10,
  },
  lobo: {
    nome: 'Lobo',
    atributos: { pv: 31, pm: 0, atq: 11, def: 4, atm: 0, defm: 3, agi: 15, per: 8, sor: 5 },
    sequencia: ['ataque'],
    xp: 9,
  },
  goblin_xama: {
    nome: 'Goblin Xamã',
    atributos: { pv: 33, pm: 24, atq: 6, def: 4, atm: 10, defm: 8, agi: 9, per: 6, sor: 4 },
    sequencia: ['seta_magica', 'curar_inimigo', 'seta_magica'],
    xp: 12,
  },
  esqueleto: {
    nome: 'Esqueleto',
    atributos: { pv: 87, pm: 0, atq: 20, def: 12, atm: 0, defm: 2, agi: 8, per: 4, sor: 2 },
    sequencia: ['ataque'],
    xp: 12,
  },
  rei_goblin: {
    nome: 'Rei Goblin',
    atributos: { pv: 215, pm: 40, atq: 18, def: 10, atm: 6, defm: 8, agi: 10, per: 8, sor: 8 },
    sequencia: ['ataque', 'grito_de_guerra', 'golpe_pesado', 'ataque'],
    xp: 60,
  },
  soberano_goblin: {
    nome: 'Soberano Goblin',
    atributos: { pv: 225, pm: 70, atq: 15, def: 13, atm: 8, defm: 12, agi: 11, per: 10, sor: 10 },
    sequencia: ['grito_de_guerra', 'corte_giratorio', 'golpe_pesado', 'quebra_armadura'],
    xp: 120,
  },

  // Catacumbas
  zumbi: {
    nome: 'Zumbi',
    atributos: { pv: 85, pm: 10, atq: 17, def: 6, atm: 0, defm: 3, agi: 6, per: 2, sor: 2 },
    sequencia: ['ataque', 'ataque', 'golpe_pesado'],
    fraqueza: 'luz',
    resistencia: 'veneno',
    xp: 12,
  },
  fantasma: {
    nome: 'Fantasma',
    atributos: { pv: 36, pm: 24, atq: 5, def: 10, atm: 14, defm: 8, agi: 13, per: 8, sor: 5 },
    sequencia: ['toque_espectral', 'ataque', 'toque_espectral'],
    fraqueza: 'luz',
    resistencia: 'veneno',
    xp: 11,
  },
  rato_gigante: {
    nome: 'Rato Gigante',
    atributos: { pv: 31, pm: 12, atq: 11, def: 4, atm: 0, defm: 3, agi: 15, per: 8, sor: 5 },
    sequencia: ['mordida_pestilenta', 'ataque', 'ataque'],
    xp: 9,
  },
  cultista: {
    nome: 'Cultista',
    atributos: { pv: 38, pm: 28, atq: 6, def: 5, atm: 13, defm: 8, agi: 9, per: 6, sor: 4 },
    sequencia: ['seta_magica', 'curar_inimigo', 'seta_magica'],
    fraqueza: 'veneno',
    xp: 12,
  },
  cavaleiro_morto: {
    nome: 'Cavaleiro Morto',
    atributos: { pv: 215, pm: 45, atq: 19, def: 13, atm: 4, defm: 7, agi: 9, per: 8, sor: 6 },
    sequencia: ['quebra_armadura', 'ataque', 'golpe_pesado', 'corte_giratorio'],
    fraqueza: 'luz',
    resistencia: 'veneno',
    xp: 60,
  },
  lich: {
    nome: 'Lich',
    atributos: { pv: 250, pm: 90, atq: 8, def: 9, atm: 17, defm: 13, agi: 11, per: 10, sor: 8 },
    sequencia: ['onda_necrotica', 'seta_sombria', 'maldicao_fraqueza', 'seta_sombria'],
    fraqueza: 'luz',
    resistencia: 'veneno',
    xp: 120,
  },

  // Cavernas de Gelo
  lobo_branco: {
    nome: 'Lobo Branco',
    atributos: { pv: 36, pm: 0, atq: 12, def: 5, atm: 0, defm: 9, agi: 15, per: 8, sor: 5 },
    sequencia: ['ataque'],
    fraqueza: 'fogo',
    resistencia: 'gelo',
    xp: 10,
  },
  elemental_de_gelo: {
    nome: 'Elemental de Gelo',
    atributos: { pv: 70, pm: 25, atq: 11, def: 10, atm: 14, defm: 12, agi: 7, per: 4, sor: 2 },
    sequencia: ['lanca_de_gelo', 'ataque', 'ataque'],
    fraqueza: 'fogo',
    resistencia: 'gelo',
    xp: 13,
  },
  troll_da_neve: {
    nome: 'Troll da Neve',
    atributos: { pv: 110, pm: 10, atq: 20, def: 7, atm: 0, defm: 9, agi: 6, per: 3, sor: 3 },
    sequencia: ['ataque', 'golpe_pesado', 'ataque'],
    fraqueza: 'fogo',
    resistencia: 'gelo',
    xp: 15,
  },
  morcego: {
    nome: 'Morcego',
    atributos: { pv: 27, pm: 0, atq: 10, def: 3, atm: 0, defm: 3, agi: 18, per: 10, sor: 6 },
    sequencia: ['ataque'],
    fraqueza: 'raio',
    xp: 8,
  },
  yeti: {
    nome: 'Yeti',
    atributos: { pv: 230, pm: 40, atq: 19, def: 9, atm: 4, defm: 12, agi: 10, per: 8, sor: 8 },
    sequencia: ['investida', 'ataque', 'golpe_pesado', 'corte_giratorio'],
    fraqueza: 'fogo',
    resistencia: 'gelo',
    xp: 60,
  },
  rainha_do_gelo: {
    nome: 'Rainha do Gelo',
    atributos: { pv: 245, pm: 90, atq: 8, def: 10, atm: 18, defm: 18, agi: 12, per: 10, sor: 8 },
    sequencia: ['sopro_gelado', 'lanca_de_gelo', 'lanca_de_gelo'],
    fraqueza: 'fogo',
    resistencia: 'gelo',
    xp: 120,
  },

  // Ruínas Alagadas
  homem_peixe: {
    nome: 'Homem-Peixe',
    atributos: { pv: 60, pm: 12, atq: 16, def: 7, atm: 3, defm: 4, agi: 12, per: 6, sor: 5 },
    sequencia: ['ataque', 'ataque', 'investida'],
    fraqueza: 'raio',
    resistencia: 'fogo',
    xp: 11,
  },
  agua_viva: {
    nome: 'Água-Viva',
    atributos: { pv: 36, pm: 24, atq: 6, def: 4, atm: 15, defm: 9, agi: 9, per: 4, sor: 3 },
    sequencia: ['descarga', 'ataque', 'descarga'],
    fraqueza: 'raio',
    resistencia: 'fogo',
    xp: 11,
  },
  caranguejo: {
    nome: 'Caranguejo',
    atributos: { pv: 72, pm: 0, atq: 17, def: 17, atm: 0, defm: 3, agi: 6, per: 3, sor: 2 },
    sequencia: ['ataque'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 12,
  },
  sereia: {
    nome: 'Sereia',
    atributos: { pv: 38, pm: 32, atq: 6, def: 5, atm: 13, defm: 9, agi: 10, per: 8, sor: 6 },
    sequencia: ['canto_da_sereia', 'curar_inimigo', 'seta_magica'],
    fraqueza: 'veneno',
    xp: 12,
  },
  tritao: {
    nome: 'Tritão',
    atributos: { pv: 215, pm: 50, atq: 18, def: 11, atm: 13, defm: 9, agi: 10, per: 8, sor: 8 },
    sequencia: ['onda_gigante', 'ataque', 'golpe_pesado', 'ataque'],
    fraqueza: 'raio',
    resistencia: 'fogo',
    xp: 60,
  },
  hidra: {
    nome: 'Hidra',
    atributos: { pv: 260, pm: 70, atq: 15, def: 10, atm: 8, defm: 9, agi: 10, per: 10, sor: 8 },
    sequencia: ['muitas_cabecas', 'corte_giratorio', 'muitas_cabecas', 'mordida_pestilenta'],
    fraqueza: 'raio',
    resistencia: 'fogo',
    xp: 120,
  },

  // Bosque Sombrio
  aranha: {
    nome: 'Aranha',
    atributos: { pv: 40, pm: 16, atq: 13, def: 6, atm: 0, defm: 5, agi: 13, per: 7, sor: 5 },
    sequencia: ['mordida_pestilenta', 'ataque', 'ataque'],
    fraqueza: 'fogo',
    resistencia: 'raio',
    xp: 10,
  },
  vespa: {
    nome: 'Vespa',
    atributos: { pv: 27, pm: 0, atq: 11, def: 3, atm: 0, defm: 3, agi: 18, per: 9, sor: 6 },
    sequencia: ['ataque'],
    fraqueza: 'gelo',
    xp: 8,
  },
  urso: {
    nome: 'Urso',
    atributos: { pv: 105, pm: 10, atq: 20, def: 8, atm: 0, defm: 5, agi: 7, per: 4, sor: 3 },
    sequencia: ['ataque', 'golpe_pesado', 'ataque'],
    fraqueza: 'fogo',
    resistencia: 'raio',
    xp: 15,
  },
  driade: {
    nome: 'Dríade',
    atributos: { pv: 40, pm: 32, atq: 6, def: 6, atm: 13, defm: 9, agi: 10, per: 8, sor: 6 },
    sequencia: ['raizes', 'curar_inimigo', 'seta_magica'],
    fraqueza: 'fogo',
    resistencia: 'raio',
    xp: 12,
  },
  espinheiro: {
    nome: 'Espinheiro',
    atributos: { pv: 220, pm: 50, atq: 18, def: 11, atm: 4, defm: 8, agi: 9, per: 8, sor: 6 },
    sequencia: ['chicote_de_espinhos', 'ataque', 'golpe_pesado', 'ataque'],
    fraqueza: 'fogo',
    resistencia: 'raio',
    xp: 60,
  },
  ent_anciao: {
    nome: 'Ent Ancião',
    atributos: { pv: 470, pm: 80, atq: 28, def: 13, atm: 14, defm: 10, agi: 8, per: 10, sor: 8 },
    sequencia: ['pisao', 'golpe_pesado', 'raizes', 'golpe_pesado'],
    fraqueza: 'fogo',
    resistencia: 'raio',
    xp: 120,
  },

  // Coração do Vulcão
  cao_infernal: {
    nome: 'Cão Infernal',
    atributos: { pv: 38, pm: 12, atq: 12, def: 8, atm: 0, defm: 4, agi: 15, per: 8, sor: 5 },
    sequencia: ['ataque', 'mordida_em_brasa', 'ataque'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 10,
  },
  elemental_de_fogo: {
    nome: 'Elemental de Fogo',
    atributos: { pv: 62, pm: 30, atq: 9, def: 13, atm: 14, defm: 8, agi: 9, per: 4, sor: 2 },
    sequencia: ['labareda', 'ataque', 'cuspe_de_fogo'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 13,
  },
  morcego_de_fogo: {
    nome: 'Morcego de Fogo',
    atributos: { pv: 28, pm: 16, atq: 8, def: 5, atm: 12, defm: 4, agi: 17, per: 10, sor: 6 },
    sequencia: ['cuspe_de_fogo', 'ataque', 'ataque'],
    fraqueza: 'raio',
    xp: 9,
  },
  salamandra: {
    nome: 'Salamandra',
    atributos: { pv: 72, pm: 12, atq: 18, def: 12, atm: 3, defm: 5, agi: 11, per: 6, sor: 5 },
    sequencia: ['ataque', 'golpe_pesado', 'ataque'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 12,
  },
  gigante_de_fogo: {
    nome: 'Gigante de Fogo',
    atributos: { pv: 230, pm: 45, atq: 20, def: 14, atm: 4, defm: 8, agi: 8, per: 8, sor: 7 },
    sequencia: ['investida', 'ataque', 'golpe_pesado', 'corte_giratorio'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 60,
  },
  dragao: {
    nome: 'Dragão',
    atributos: { pv: 265, pm: 95, atq: 16, def: 15, atm: 15, defm: 10, agi: 11, per: 10, sor: 8 },
    sequencia: ['sopro_de_fogo', 'golpe_pesado', 'sopro_de_fogo', 'corte_giratorio'],
    fraqueza: 'gelo',
    resistencia: 'fogo',
    xp: 120,
  },
};

function modeloDe(chave: string): ModeloInimigo {
  const modelo = INIMIGOS[chave];
  if (!modelo) throw new Error(`Inimigo desconhecido: ${chave}`);
  return modelo;
}

/** Atributos que a força do bioma multiplica; defesas e agilidade seguem só a curva. */
const DE_FORCA: Atributo[] = ['pv', 'atq', 'atm'];

const escalar = (valor: number, taxa: number, andar: number, fator: number): number =>
  Math.round(valor * (1 + taxa * (andar - 1) ** EXPOENTE_INIMIGO) * fator);

export function inimigo(chave: string, sufixo = '', andar = 1): FichaCombatente {
  const { nome, atributos: doPrimeiroAndar, sequencia, fraqueza, resistencia } = modeloDe(chave);
  const { forca } = biomaDoAndar(andar);
  const atributos = { ...doPrimeiroAndar };
  for (const a of Object.keys(atributos) as Atributo[]) {
    atributos[a] = escalar(atributos[a], CRESCIMENTO_INIMIGO[a], andar, DE_FORCA.includes(a) ? forca : 1);
  }
  return {
    id: `${chave}${sufixo}`,
    nome: sufixo ? `${nome} ${sufixo}` : nome,
    atributos,
    sequencia: [...sequencia],
    ...(fraqueza && { fraqueza }),
    ...(resistencia && { resistencia }),
  };
}

export function xpDoInimigo(chave: string, andar: number): number {
  return escalar(modeloDe(chave).xp, CRESCIMENTO_INIMIGO.xp, andar, fatorDeXp(andar));
}
