/** Gerador pseudoaleatório com semente (mulberry32). Mesma semente → mesma sequência. */
export interface Rng {
  /** Número em [0, 1). */
  proximo(): number;
  /** Verdadeiro com probabilidade `p` (0–1). */
  chance(p: number): boolean;
  /** Número em [min, max). */
  entre(min: number, max: number): number;
  /** Inteiro em [min, max]. */
  inteiro(min: number, max: number): number;
  /** Cópia em ordem aleatória. */
  embaralhar<T>(itens: readonly T[]): T[];
}

/** Semente própria para cada parte do jogo (FNV-1a): a ordem em que são usadas não importa. */
export function derivarSemente(...partes: (number | string)[]): number {
  let hash = 0x811c9dc5;
  for (const letra of partes.join('|')) {
    hash = Math.imul(hash ^ letra.charCodeAt(0), 0x01000193);
  }
  return hash >>> 0;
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
  const embaralhar = <T>(itens: readonly T[]): T[] => {
    const restantes = [...itens];
    const ordem: T[] = [];
    while (restantes.length > 0) {
      ordem.push(...restantes.splice(Math.floor(proximo() * restantes.length), 1));
    }
    return ordem;
  };
  return {
    proximo,
    embaralhar,
    inteiro: (min, max) => min + Math.floor(proximo() * (max - min + 1)),
    chance: (p) => proximo() < p,
    entre: (min, max) => min + proximo() * (max - min),
  };
}

export function sortear<T>(rng: Rng, opcoes: readonly T[]): T {
  const [escolhido] = rng.embaralhar(opcoes);
  if (escolhido === undefined) throw new Error('Nada para sortear');
  return escolhido;
}

export function sortearPorPeso<T extends string>(rng: Rng, pesos: Partial<Record<T, number>>): T {
  const opcoes = Object.entries(pesos) as [T, number][];
  const ultima = opcoes.at(-1);
  if (!ultima) throw new Error('Nada para sortear');
  let ponto = rng.entre(0, opcoes.reduce((s, [, peso]) => s + peso, 0));
  return (opcoes.find(([, peso]) => (ponto -= peso) < 0) ?? ultima)[0];
}
