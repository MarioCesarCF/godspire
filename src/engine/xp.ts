import { PROGRESSAO as P } from './dados/balanceamento';
import type { Personagem } from './types';

/** XP necessário para sair do nível informado. */
export function xpParaProximoNivel(nivel: number): number {
  return Math.round(P.xpBase * nivel ** P.xpExpoente);
}

/** Nível em que um personagem para de ganhar XP no andar. */
export function nivelLimite(andar: number): number {
  return Math.min(andar + P.margemNivelAndar, P.nivelMaximo);
}

/** Soma XP e sobe de nível. Ao atingir o limite do andar, o excedente é descartado. */
export function ganharXp(p: Personagem, quantidade: number, andar: number): Personagem {
  const limite = nivelLimite(andar);
  if (p.nivel >= limite) return p;
  let nivel = p.nivel;
  let xp = p.xp + quantidade;
  while (nivel < limite && xp >= xpParaProximoNivel(nivel)) {
    xp -= xpParaProximoNivel(nivel);
    nivel++;
  }
  return { ...p, nivel, xp: nivel >= limite ? 0 : xp };
}

/** Valor cheio para cada sobrevivente; quem terminou a luta caído não ganha. */
export function distribuirXp(
  grupo: Personagem[],
  idsSobreviventes: string[],
  quantidade: number,
  andar: number,
): Personagem[] {
  return grupo.map((p) => (idsSobreviventes.includes(p.id) ? ganharXp(p, quantidade, andar) : p));
}

/** Perda na morte: proporcional ao andar, só sobre o XP do nível atual. Nunca reduz o nível. */
export function perderXp(p: Personagem, andar: number): Personagem {
  const perda = Math.round((p.xp * andar) / P.andarPerdaTotal);
  return { ...p, xp: Math.max(0, p.xp - perda) };
}
