import type { Atributos, Raridade } from '../types';

/** Números de balanceamento do combate. Ajustar pelo simulador (`npm run simular`). */
export const BALANCEAMENTO = {
  /** Constante da defesa: dano × K / (K + DEF). */
  constanteDefesa: 100,
  variacaoDano: 0.1,
  danoMinimo: 1,

  criticoBase: 0.05,
  criticoPorSorte: 0.005,
  criticoMaximo: 0.5,
  multiplicadorCritico: 1.5,

  esquivaBase: 0.05,
  esquivaPorAgi: 0.01,
  esquivaMaxima: 0.4,

  /** Um combatente age a cada `tempoPorAcao / AGI`. */
  tempoPorAcao: 1000,
  /** Limite de ações; passou disso é empate. */
  limiteAcoes: 500,
} as const;

/** Crescimento e ritmo de aprendizado por raridade (GDD §7). */
export const RARIDADES: Record<Raridade, { multiplicador: number; niveisPorHabilidade: number }> = {
  comum: { multiplicador: 1, niveisPorHabilidade: 5 },
  raro: { multiplicador: 1.15, niveisPorHabilidade: 4 },
  epico: { multiplicador: 1.3, niveisPorHabilidade: 3 },
  lendario: { multiplicador: 1.5, niveisPorHabilidade: 2 },
};

export const ESPACOS = { ativas: 4, passivas: 2 } as const;

export const PROGRESSAO = {
  /** XP para sair do nível N: `xpBase × N ^ xpExpoente`. */
  xpBase: 100,
  xpExpoente: 1.5,
  /** Um personagem para de ganhar XP num andar ao atingir `andar + margemNivelAndar`. */
  margemNivelAndar: 5,
  /** Perda na morte: `xp × andar / andarPerdaTotal`. */
  andarPerdaTotal: 100,
} as const;

/**
 * Inimigos por andar: `valor do 1º andar × (1 + taxa × (andar − 1) ^ expoente)`.
 * Acima de 1 porque o grupo também ganha habilidades, não só atributos. Calibrado até o andar 20.
 */
export const EXPOENTE_INIMIGO = 1.1;

export const CRESCIMENTO_INIMIGO: Atributos & { xp: number } = {
  pv: 0.104,
  pm: 0.035,
  atq: 0.104,
  def: 0.07,
  atm: 0.07,
  defm: 0.07,
  agi: 0.024,
  per: 0.028,
  sor: 0.028,
  xp: 0.35,
};

export const ATAQUE_BASICO = 'ataque';
