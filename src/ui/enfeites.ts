import { CHAO, PORTA_SECRETA, indiceDe, mesmoPonto, pontoDe } from '../engine/mapa';
import { criarRng, derivarSemente, sortearPorPeso } from '../engine/rng';
import type { EstadoIncursao, Ponto } from '../engine/types';

/**
 * Onde o enfeite cabe: solto no chão; encostado na parede de cima de uma sala; pendurado dela; no
 * canto entre duas paredes; ou na própria parede, acima do chão.
 */
type Lugar = 'chao' | 'encosto' | 'teto' | 'canto' | 'parede';

/** Por casa em que o enfeite cabe. */
const CHANCE: Record<Lugar, number> = { chao: 0.1, encosto: 0.32, teto: 0.2, canto: 0.45, parede: 0.16 };
/** Pontos que o objeto encostado sobe sobre a parede, para deixar o meio da casa livre. */
const SUBIDA_DO_ENCOSTO = 9;

/** Desenhos de cada bioma, com o peso de cada um no sorteio. */
export const ENFEITES: Record<string, Record<Lugar, Record<string, number>>> = {
  goblins: {
    chao: { rachadura0: 2, rachadura1: 2, pedras0: 3, pedras1: 3, ossos0: 2, ossos1: 2, ossos2: 2, tabuas: 2, cogumelos: 2 },
    encosto: { caixa0: 3, caixa1: 2, barril: 3, vaso0: 1, vaso1: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 2, fenda1: 2, estandarte: 2, correntes: 1 },
  },
  catacumbas: {
    chao: { rachadura0: 3, rachadura1: 3, pedras0: 1, pedras1: 1, ossos0: 3, ossos1: 3, ossos2: 3 },
    encosto: { vaso0: 3, vaso1: 3, velas: 3, caixa1: 1, raizes: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 3 },
  },
  gelo: {
    chao: { rachadura0: 2, rachadura1: 2, neve0: 4, neve1: 4, ossos1: 1, ossos2: 1 },
    encosto: { cristal0: 4, cristal1: 4, caixa1: 1, barril: 1 },
    teto: { pingentes0: 1, pingentes1: 1 },
    canto: { pingentes0: 2, pingentes1: 2, teia: 1 },
    parede: { fenda0: 1, fenda1: 1 },
  },
  ruinas: {
    chao: { rachadura0: 2, rachadura1: 2, conchas: 3, musgo0: 2, musgo1: 2, pedras0: 2, pedras1: 2, ossos2: 1, tabuas: 1 },
    encosto: { coluna0: 3, coluna1: 3, arbusto: 3, vaso0: 1, vaso1: 2 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 1 },
  },
  bosque: {
    chao: { folhas: 5, cogumelos: 3, musgo0: 2, musgo1: 2, pedras0: 1, pedras1: 1, ossos2: 1, tabuas: 1 },
    encosto: { toco: 4, samambaia: 4, arbusto: 3, raizes: 2 },
    teto: { cipos0: 1, cipos1: 1 },
    canto: { teia: 3, cipos0: 1 },
    parede: { fenda0: 1, fenda1: 1 },
  },
  // Nada aceso: brasa no chão pareceria armadilha ou fogueira.
  vulcao: {
    chao: { rachadura0: 3, rachadura1: 3, basalto0: 3, basalto1: 3, cinzas: 4, ossos0: 1, ossos1: 1 },
    encosto: { basalto0: 2, basalto1: 2, coluna0: 1, coluna1: 1, vaso1: 1 },
    teto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    canto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 2 },
  },
  cidadela: {
    chao: { rachadura0: 2, rachadura1: 2, sucata0: 3, sucata1: 3, engrenagem: 3, tabuas: 1 },
    encosto: { barril: 3, caixa0: 3, caixa1: 2, coluna0: 1, coluna1: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 1, fenda1: 1, correntes: 4, estandarte: 1 },
  },
  elfos: {
    chao: { rachadura0: 2, rachadura1: 2, pedras_sombrias0: 3, pedras_sombrias1: 3, cogumelos: 2, ossos2: 1 },
    encosto: { cristal_sombrio0: 4, cristal_sombrio1: 4, vaso0: 2, velas: 2, coluna1: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 3 },
    parede: { fenda0: 1, fenda1: 1, estandarte_elfo: 4 },
  },
  abismo: {
    chao: { rachadura0: 3, rachadura1: 3, pedras_rubras0: 3, pedras_rubras1: 3, ossos0: 2, ossos1: 2, ossos2: 2, cinzas: 2 },
    encosto: { pedras_rubras0: 2, pedras_rubras1: 2, coluna0: 1, coluna1: 1, vaso1: 2 },
    teto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    canto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 3, estandarte_rubro: 2 },
  },
  deuses: {
    chao: { rachadura0: 1, rachadura1: 1, pedras_douradas0: 3, pedras_douradas1: 3 },
    encosto: { coluna0: 4, coluna1: 4, vaso0: 3, velas: 3 },
    teto: { pontas_marmore0: 1, pontas_marmore1: 1 },
    canto: { pontas_marmore0: 1, pontas_marmore1: 1 },
    parede: { fenda0: 1, fenda1: 1, estandarte_celeste: 4 },
  },
};

export interface Enfeite {
  em: Ponto;
  nome: string;
  lugar: Lugar;
  espelhado: boolean;
  /** Pontos acima da casa. */
  subida: number;
}

/** As faces de uma parede que o mapa de cima não mostra; a do sul sai de `enfeitesDoAndar`. */
const OUTRAS_FACES = [
  { face: 0, dx: 0, dy: -1 },
  { face: 1, dx: 1, dy: 0 },
  { face: 3, dx: -1, dy: 0 },
] as const;

/** Na primeira pessoa se vê a parede por todos os lados: os enfeites do norte, do leste e do oeste. */
export function enfeitesDasOutrasFaces(
  { mapa, semente, andar }: Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>,
  bioma: string,
): { em: Ponto; face: number; nome: string }[] {
  const opcoes = ENFEITES[bioma];
  if (!opcoes) throw new Error(`Bioma sem enfeites: ${bioma}`);
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  return Array.from({ length: mapa.lado ** 2 }, (_, i) => pontoDe(mapa.lado, i)).flatMap((em) => {
    if (casa(em) === CHAO || casa(em) === PORTA_SECRETA) return [];
    return OUTRAS_FACES.flatMap(({ face, dx, dy }) => {
      if (casa({ x: em.x + dx, y: em.y + dy }) !== CHAO) return [];
      const rng = criarRng(derivarSemente(semente, andar, 'face', indiceDe(mapa.lado, em), face));
      return rng.chance(CHANCE.parede) ? [{ em, face, nome: sortearPorPeso(rng, opcoes.parede) }] : [];
    });
  });
}

/**
 * Só visual: nenhum enfeite muda o movimento. Saem da semente do andar, então são os mesmos a cada
 * visita. Casa com evento fica limpa, e uma porta secreta conta como parede: nada a denuncia.
 */
export function enfeitesDoAndar(
  { mapa, semente, andar }: Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>,
  bioma: string,
): Enfeite[] {
  const opcoes = ENFEITES[bioma];
  if (!opcoes) throw new Error(`Bioma sem enfeites: ${bioma}`);
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];

  const lugarDe = (p: Ponto): { lugar: Lugar; espelhado?: boolean }[] => {
    const chao = (dx: number, dy: number): boolean => casa({ x: p.x + dx, y: p.y + dy }) === CHAO;
    if (casa(p) === PORTA_SECRETA) return [];
    if (casa(p) !== CHAO) return chao(0, 1) ? [{ lugar: 'parede' }] : [];
    if (chao(0, -1)) return [{ lugar: 'chao' }];
    const lugares: { lugar: Lugar; espelhado?: boolean }[] = [];
    if (!chao(-1, 0) || !chao(1, 0)) lugares.push({ lugar: 'canto', espelhado: chao(-1, 0) });
    // Num corredor, um objeto pareceria fechar a passagem.
    const deSala = chao(0, 1) && ((chao(-1, 0) && chao(-1, 1)) || (chao(1, 0) && chao(1, 1)));
    const atrasDePorta = casa({ x: p.x, y: p.y - 1 }) === PORTA_SECRETA;
    if (deSala && !atrasDePorta) lugares.push({ lugar: 'encosto' });
    lugares.push({ lugar: 'teto' }, { lugar: 'chao' });
    return lugares;
  };

  const enfeites: Enfeite[] = [];
  for (let i = 0; i < mapa.lado ** 2; i++) {
    const em = pontoDe(mapa.lado, i);
    if (mapa.eventos.some((ev) => mesmoPonto(ev.posicao, em))) continue;
    const rng = criarRng(derivarSemente(semente, andar, 'enfeite', indiceDe(mapa.lado, em)));
    const achado = lugarDe(em).find(({ lugar }) => rng.chance(CHANCE[lugar]));
    if (!achado) continue;
    const { lugar } = achado;
    enfeites.push({
      em,
      nome: sortearPorPeso(rng, opcoes[lugar]),
      lugar,
      espelhado: achado.espelhado ?? rng.chance(0.5),
      subida: lugar === 'encosto' ? SUBIDA_DO_ENCOSTO : 0,
    });
  }
  return enfeites;
}
