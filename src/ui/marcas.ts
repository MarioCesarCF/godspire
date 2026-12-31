/** A marca de cada andar: o que o faz diferente dos outros do bioma. Só visual, sai da semente e vale para andar salvo. */
import { ANDARES_POR_BIOMA } from '../engine/dados/biomas';
import { criarRng, derivarSemente } from '../engine/rng';
import type { EstadoIncursao } from '../engine/types';

export type MarcaId = 'alagado' | 'desabado' | 'teias' | 'as_escuras' | 'em_festa' | 'florido' | 'ossario';

interface Marca {
  biomas: readonly string[];
  /** Pesos somados aos do bioma. */
  chao?: Record<string, number>;
  parede?: Record<string, number>;
  teto?: Record<string, number>;
  /** Multiplicam a chance de cada coisa aparecer. */
  chance: { chao: number; parede: number; teto: number };
  /** Multiplica o peso e a força das luzes de parede. */
  luzes: number;
  /** Tinge a luz da tocha do grupo. */
  tinta: readonly [number, number, number];
}

export const MARCAS: Record<MarcaId, Marca> = {
  alagado: {
    biomas: ['goblins', 'catacumbas', 'ruinas', 'bosque', 'cidadela', 'elfos'],
    chao: { poca: 26 },
    parede: { goteira: 5 },
    chance: { chao: 3.4, parede: 1.2, teto: 1 },
    luzes: 1,
    tinta: [0.86, 0.98, 1.08],
  },
  desabado: {
    biomas: ['goblins', 'catacumbas', 'gelo', 'ruinas', 'vulcao', 'cidadela', 'abismo', 'deuses'],
    chao: { entulho: 18, rachadura0: 6, rachadura1: 6 },
    parede: { viga: 5, fenda0: 5, fenda1: 5 },
    chance: { chao: 2.8, parede: 1.5, teto: 1.8 },
    luzes: 0.7,
    tinta: [1, 0.96, 0.9],
  },
  teias: {
    biomas: ['goblins', 'catacumbas', 'bosque', 'elfos', 'abismo'],
    parede: { teia_grande: 14 },
    teto: { teia_do_teto: 5 },
    chance: { chao: 1, parede: 2, teto: 2.6 },
    luzes: 0.8,
    tinta: [0.96, 0.98, 1],
  },
  as_escuras: {
    biomas: ['goblins', 'catacumbas', 'gelo', 'ruinas', 'bosque', 'vulcao', 'cidadela', 'elfos', 'abismo'],
    chance: { chao: 1, parede: 1, teto: 1.4 },
    luzes: 0.12,
    tinta: [0.84, 0.84, 0.92],
  },
  em_festa: {
    biomas: ['goblins', 'gelo', 'cidadela', 'elfos', 'deuses'],
    chao: { confete: 14 },
    parede: { bandeirolas: 14 },
    teto: { lanterna: 6 },
    chance: { chao: 2, parede: 2.2, teto: 2 },
    luzes: 1.2,
    tinta: [1.08, 1, 0.9],
  },
  florido: {
    biomas: ['ruinas', 'bosque', 'deuses'],
    chao: { flores: 22 },
    parede: { hera: 12 },
    chance: { chao: 3.4, parede: 2, teto: 1 },
    luzes: 1,
    tinta: [1, 1.05, 0.92],
  },
  ossario: {
    biomas: ['gelo', 'vulcao', 'abismo'],
    chao: { ossos0: 10, ossos1: 10, ossos2: 10 },
    parede: { cranios: 8 },
    chance: { chao: 2.6, parede: 1.6, teto: 1 },
    luzes: 1,
    tinta: [1.04, 0.97, 0.9],
  },
};

/** O último andar do bioma traz a marca mais carregada. */
const NO_FIM_DO_BIOMA = 1.4;
export const fimDoBioma = (andar: number): boolean => andar % ANDARES_POR_BIOMA === 0;

/** No Abismo, as caveiras da parede são as demoníacas. */
const daParede = (parede: Marca['parede'], bioma: string): Marca['parede'] =>
  bioma === 'abismo' && parede?.cranios ? { cranios_demoniacos: parede.cranios } : parede;

/** A marca do andar, nunca a do anterior. */
export function marcaDoAndar({ semente, andar }: Pick<EstadoIncursao, 'semente' | 'andar'>, bioma: string): { id: MarcaId } & Marca {
  const doBioma = (Object.keys(MARCAS) as MarcaId[]).filter((id) => MARCAS[id].biomas.includes(bioma));
  const primeiro = andar - ((andar - 1) % ANDARES_POR_BIOMA);
  let id: MarcaId | undefined;
  for (let a = primeiro; a <= andar; a++) {
    const antes = id;
    id = criarRng(derivarSemente(semente, a, 'marca')).embaralhar(doBioma.filter((m) => m !== antes))[0];
  }
  if (!id) throw new Error(`Bioma sem marcas: ${bioma}`);
  const marca = { ...MARCAS[id], parede: daParede(MARCAS[id].parede, bioma) };
  if (!fimDoBioma(andar)) return { id, ...marca };
  const { chao, parede, teto } = marca.chance;
  return { id, ...marca, chance: { chao: chao * NO_FIM_DO_BIOMA, parede: parede * NO_FIM_DO_BIOMA, teto: teto * NO_FIM_DO_BIOMA } };
}
