import type { FichaCombatente } from '../types';

/** Inimigos de teste do 1º bioma, para o simulador da Fase 1. */
export const INIMIGOS: Record<string, Omit<FichaCombatente, 'id'>> = {
  slime: {
    nome: 'Slime',
    atributos: { pv: 30, pm: 0, atq: 8, def: 4, atm: 2, defm: 2, agi: 6, per: 2, sor: 2 },
    sequencia: ['ataque'],
  },
  goblin: {
    nome: 'Goblin',
    atributos: { pv: 40, pm: 10, atq: 11, def: 6, atm: 3, defm: 4, agi: 12, per: 6, sor: 6 },
    sequencia: ['ataque', 'ataque', 'golpe_pesado'],
  },
  esqueleto: {
    nome: 'Esqueleto',
    atributos: { pv: 55, pm: 0, atq: 13, def: 12, atm: 0, defm: 2, agi: 8, per: 4, sor: 2 },
    sequencia: ['ataque'],
  },
  rei_goblin: {
    nome: 'Rei Goblin',
    atributos: { pv: 180, pm: 40, atq: 16, def: 10, atm: 6, defm: 8, agi: 10, per: 8, sor: 8 },
    sequencia: ['ataque', 'grito_de_guerra', 'golpe_pesado', 'ataque'],
  },
};

export function inimigo(chave: string, sufixo = ''): FichaCombatente {
  const modelo = INIMIGOS[chave];
  if (!modelo) throw new Error(`Inimigo desconhecido: ${chave}`);
  return {
    ...modelo,
    id: `${chave}${sufixo}`,
    nome: sufixo ? `${modelo.nome} ${sufixo}` : modelo.nome,
  };
}
