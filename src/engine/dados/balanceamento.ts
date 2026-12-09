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

export const ATAQUE_BASICO = 'ataque';
