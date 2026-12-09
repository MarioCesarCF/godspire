/** Gerador pseudoaleatório com semente (mulberry32). Mesma semente → mesma sequência. */
export interface Rng {
  /** Número em [0, 1). */
  proximo(): number;
  /** Verdadeiro com probabilidade `p` (0–1). */
  chance(p: number): boolean;
  /** Número em [min, max). */
  entre(min: number, max: number): number;
}

export function criarRng(semente: number): Rng {
  let estado = semente >>> 0;
  const proximo = (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    proximo,
    chance: (p) => proximo() < p,
    entre: (min, max) => min + proximo() * (max - min),
  };
}
