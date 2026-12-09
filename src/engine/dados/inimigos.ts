import type { Atributo, FichaCombatente } from '../types';
import { CRESCIMENTO_INIMIGO, EXPOENTE_INIMIGO } from './balanceamento';

interface ModeloInimigo extends Omit<FichaCombatente, 'id'> {
  /** XP que cada sobrevivente recebe, no 1º andar. */
  xp: number;
}

/** Inimigos do 1º bioma, com os atributos do 1º andar. */
export const INIMIGOS: Record<string, ModeloInimigo> = {
  slime: {
    nome: 'Slime',
    atributos: { pv: 50, pm: 0, atq: 13, def: 4, atm: 2, defm: 2, agi: 6, per: 2, sor: 2 },
    sequencia: ['ataque'],
    xp: 6,
  },
  goblin: {
    nome: 'Goblin',
    atributos: { pv: 62, pm: 10, atq: 17, def: 6, atm: 3, defm: 4, agi: 12, per: 6, sor: 6 },
    sequencia: ['ataque', 'ataque', 'golpe_pesado'],
    xp: 10,
  },
  esqueleto: {
    nome: 'Esqueleto',
    atributos: { pv: 95, pm: 0, atq: 22, def: 12, atm: 0, defm: 2, agi: 8, per: 4, sor: 2 },
    sequencia: ['ataque'],
    xp: 12,
  },
  rei_goblin: {
    nome: 'Rei Goblin',
    atributos: { pv: 215, pm: 40, atq: 18, def: 10, atm: 6, defm: 8, agi: 10, per: 8, sor: 8 },
    sequencia: ['ataque', 'grito_de_guerra', 'golpe_pesado', 'ataque'],
    xp: 60,
  },
};

function modeloDe(chave: string): ModeloInimigo {
  const modelo = INIMIGOS[chave];
  if (!modelo) throw new Error(`Inimigo desconhecido: ${chave}`);
  return modelo;
}

const escalar = (valor: number, taxa: number, andar: number): number =>
  Math.round(valor * (1 + taxa * (andar - 1) ** EXPOENTE_INIMIGO));

export function inimigo(chave: string, sufixo = '', andar = 1): FichaCombatente {
  const { nome, atributos: doPrimeiroAndar, sequencia } = modeloDe(chave);
  const atributos = { ...doPrimeiroAndar };
  for (const a of Object.keys(atributos) as Atributo[]) {
    atributos[a] = escalar(atributos[a], CRESCIMENTO_INIMIGO[a], andar);
  }
  return {
    id: `${chave}${sufixo}`,
    nome: sufixo ? `${nome} ${sufixo}` : nome,
    atributos,
    sequencia: [...sequencia],
  };
}

export function xpDoInimigo(chave: string, andar: number): number {
  return escalar(modeloDe(chave).xp, CRESCIMENTO_INIMIGO.xp, andar);
}
