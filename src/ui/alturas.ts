/**
 * O que há acima e abaixo do andar, na primeira pessoa: salas de teto alto ou a céu aberto, e lava, água ou vazio nas
 * casas em que não se pisa. Só visual: a altura sai do mapa e da semente, e vale também para andares já salvos.
 */
import { CHAO, FUNDO, distancia, indiceDe, pontoDe } from '../engine/mapa';
import { criarRng, derivarSemente } from '../engine/rng';
import type { EstadoIncursao, Ponto } from '../engine/types';
import { cor, grao, LAVA, liquido, manchado, vezes, type Cor, type Material } from './malhas';
import { fimDoBioma } from './marcas';
import { espalhar, naSala, type Brilho, type FocoNoAndar } from './temas';

type Andar = Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>;

interface Alturas {
  /** Teto das salas altas, em casas; o dos corredores é 1. */
  alta: number;
  guardiao: number;
  /** Das salas comuns: quantas são altas e quantas, a céu aberto. */
  chance: { alta: number; ceu: number };
  guardiaoNoCeu?: boolean;
  /** Sobre a lava, a água e o vazio. */
  sobreFundo?: 'alta' | 'ceu';
  /** Até quantas casas em volta: dá a largura do corredor, para o teto não mudar no meio dele. */
  beirada?: number;
}

const ALTURAS: Record<string, Alturas> = {
  goblins: { alta: 1.4, guardiao: 1.8, chance: { alta: 0.35, ceu: 0 } },
  catacumbas: { alta: 1.6, guardiao: 2, chance: { alta: 0.45, ceu: 0 } },
  gelo: { alta: 1.8, guardiao: 2.2, chance: { alta: 0.7, ceu: 0 }, sobreFundo: 'alta' },
  ruinas: { alta: 1.6, guardiao: 2, chance: { alta: 0.35, ceu: 0.35 }, sobreFundo: 'ceu' },
  bosque: { alta: 1.7, guardiao: 1.9, chance: { alta: 0.25, ceu: 0.55 }, guardiaoNoCeu: true, sobreFundo: 'ceu', beirada: 2 },
  vulcao: { alta: 1.6, guardiao: 2, chance: { alta: 0.45, ceu: 0 }, sobreFundo: 'alta' },
  cidadela: { alta: 1.7, guardiao: 2.2, chance: { alta: 0.5, ceu: 0 }, sobreFundo: 'alta' },
  elfos: { alta: 1.7, guardiao: 2.2, chance: { alta: 0.6, ceu: 0 } },
  abismo: { alta: 1.7, guardiao: 2.1, chance: { alta: 0.45, ceu: 0 }, sobreFundo: 'alta' },
  deuses: { alta: 1.8, guardiao: 2.2, chance: { alta: 0.4, ceu: 0.4 }, guardiaoNoCeu: true, sobreFundo: 'ceu' },
};

export interface AlturaDoAndar {
  /** Por casa: onde fica o teto ou, a céu aberto, o alto das paredes. */
  teto: Float32Array;
  /** Por casa: 1 a céu aberto. */
  aberto: Uint8Array;
}

export function alturasDoAndar({ mapa, semente, andar }: Andar, bioma: string): AlturaDoAndar {
  const regra = ALTURAS[bioma];
  if (!regra) throw new Error(`Bioma sem alturas: ${bioma}`);
  const { lado } = mapa;
  const teto = new Float32Array(lado ** 2).fill(1);
  const aberto = new Uint8Array(lado ** 2);
  const por = (i: number, altura: number, ceu: boolean): void => {
    teto[i] = altura;
    aberto[i] = ceu ? 1 : 0;
  };
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const casas = Array.from({ length: lado ** 2 }, (_, i) => pontoDe(lado, i));
  const { sobreFundo, beirada = 1 } = regra;
  if (sobreFundo) {
    for (const p of casas) {
      if (casa(p) !== FUNDO) continue;
      for (let dy = -beirada; dy <= beirada; dy++) {
        for (let dx = -beirada; dx <= beirada; dx++) {
          const perto = { x: p.x + dx, y: p.y + dy };
          if (casa(perto) !== undefined) por(indiceDe(lado, perto), regra.alta, sobreFundo === 'ceu');
        }
      }
    }
  }
  const daSala = (tipo: string) => mapa.salas.find((s) => mapa.eventos.some((ev) => ev.tipo === tipo && naSala(s, ev.posicao)));
  const [guardiao, acampamento] = [daSala('boss'), daSala('descanso')];
  // A avenida até o trono, larga de três casas.
  const trono = mapa.eventos.find((ev) => ev.tipo === 'boss')?.posicao;
  if (bioma === 'deuses' && trono?.x === mapa.entrada.x) {
    for (const p of casas) if (Math.abs(p.x - trono.x) <= 1 && p.y > trono.y && p.y < mapa.entrada.y) por(indiceDe(lado, p), regra.alta, true);
  }
  const rng = criarRng(derivarSemente(semente, andar, 'alturas'));
  for (const sala of mapa.salas) {
    const [ceu, alta] = [rng.chance(regra.chance.ceu), fimDoBioma(andar) || rng.chance(regra.chance.alta)];
    const [altura, noCeu] =
      sala === guardiao ? [regra.guardiao, regra.guardiaoNoCeu === true] : sala === acampamento ? [1, false] : ceu ? [regra.alta, true] : [alta ? regra.alta : 1, false];
    for (const p of casas) if (naSala(sala, p)) por(indiceDe(lado, p), altura, noCeu);
  }
  return { teto, aberto };
}

/* O céu */

/** Uma volta inteira de horizonte; a altura vai do horizonte (0) para cima. */
export interface Ceu {
  largura: number;
  altura: number;
  pontos: Uint8ClampedArray;
}
/** Tangente da elevação no alto da faixa. */
export const TOPO_DO_CEU = 1.3;

interface CorDoCeu {
  /** Do horizonte para cima. */
  faixas: string[];
  nuvem?: string;
  estrelas?: boolean;
  lua?: string;
  luz: Brilho;
}
const CEUS: Record<string, CorDoCeu> = {
  bosque: { faixas: ['#2f5a5c', '#24485a', '#1b3650', '#152843', '#101d36'], estrelas: true, lua: '#f0f4d8', luz: { cor: [0.62, 0.95, 1.05], forca: 0.42, raio: 4.5 } },
  ruinas: { faixas: ['#e0b48a', '#c79a94', '#8f8aa4', '#5f7a9c', '#44648c'], nuvem: '#e8c8ac', luz: { cor: [1.05, 0.9, 0.85], forca: 0.45, raio: 4.5 } },
  deuses: { faixas: ['#f6dcae', '#ecd8bc', '#c9d3d8', '#a3c0dc', '#83acd8', '#6b98d0'], nuvem: '#fbf4e6', luz: { cor: [1.12, 1.04, 0.88], forca: 0.42, raio: 4.5 } },
};
const ceus = new Map<string, Ceu>();

export function ceuDo(bioma: string): Ceu | undefined {
  const tons = CEUS[bioma];
  if (!tons) return undefined;
  const pronto = ceus.get(bioma);
  if (pronto) return pronto;
  const [largura, altura] = [512, 96];
  const pontos = new Uint8ClampedArray(largura * altura * 4);
  const faixas = tons.faixas.map(cor);
  const [luaX, luaY] = [140, 52];
  // Nuvens em faixas achatadas: ondas que fecham na volta inteira.
  const nublado = (x: number, y: number): number => {
    const a = (x / largura) * 2 * Math.PI;
    return Math.sin(a * 5 + y * 0.31) + Math.sin(a * 11 - y * 0.47 + 1.7) * 0.8 + Math.sin(a * 23 + y * 0.9 + 0.6) * 0.45;
  };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      // A passagem de uma faixa a outra é pontilhada, como o resto do desenho.
      const f = (y / altura) * faixas.length + (((x + y) % 2) - 0.5) * 0.35;
      let c: Cor = faixas[Math.max(0, Math.min(faixas.length - 1, Math.floor(f)))] ?? [0, 0, 0];
      if (tons.nuvem && y > 8 && nublado(x, y) > 1.25) c = vezes(cor(tons.nuvem), nublado(x, y - 2) > 1.25 ? 1 : 0.86);
      if (tons.estrelas && y > 14 && grao(x, y, 5) > 0.992) c = [226, 236, 240];
      const daLua = Math.hypot(x - luaX, y - luaY);
      if (tons.lua && daLua < 9) c = vezes(cor(tons.lua), grao(x >> 1, y >> 1, 8) > 0.72 ? 0.84 : 1);
      else if (tons.lua && daLua < 14) c = vezes(c, 1.5);
      pontos.set([...c, 255], (y * largura + x) * 4);
    }
  }
  const ceu = { largura, altura, pontos };
  ceus.set(bioma, ceu);
  return ceu;
}

/* O fundo */

export interface FundoDoAndar {
  material: Material;
  /** Quanto fica abaixo do piso, em casas. */
  nivel: number;
  /** Quanto brilha sem a tocha. */
  brilho: number;
  luz: Brilho;
}
const agua = (cores: Parameters<typeof liquido>[0], luz: Brilho): FundoDoAndar => ({ material: liquido(cores, 1, 1), nivel: 0.14, brilho: 0.5, luz });
const FUNDOS: Record<string, FundoDoAndar> = {
  gelo: agua(['#1c4a74', '#2a6694', '#3f8cba', '#6bbada', '#d4f4ff'], { cor: [0.45, 0.95, 1.3], forca: 0.3, raio: 2.6 }),
  ruinas: agua(['#1c5f63', '#26807f', '#38a59c', '#6fd3c2', '#d6fff0'], { cor: [0.35, 1.15, 1], forca: 0.3, raio: 2.6 }),
  bosque: agua(['#1b4438', '#275c48', '#397a5c', '#5ca27c', '#b4e6b4'], { cor: [0.5, 1.15, 0.7], forca: 0.26, raio: 2.6 }),
  vulcao: { material: LAVA, nivel: 0.22, brilho: 1, luz: { cor: [1.3, 0.55, 0.2], forca: 0.5, raio: 3.2 } },
  cidadela: { material: liquido(['#123a78', '#1c5cae', '#3a8ee0', '#7cc4ff', '#eafaff'], 1, 3), nivel: 1.3, brilho: 1, luz: { cor: [0.55, 0.85, 1.35], forca: 0.42, raio: 3 } },
  abismo: { material: liquido(['#30060a', '#5a0e14', '#861a1c', '#b8302a', '#ee6a48'], 1, 0.6), nivel: 1.7, brilho: 1, luz: { cor: [1.35, 0.35, 0.25], forca: 0.3, raio: 2.8 } },
  deuses: { material: { ...manchado('#e6e4de', 0.12, 4), corre: 0.8 }, nivel: 1.2, brilho: 1, luz: { cor: [1.2, 1.08, 0.86], forca: 0.3, raio: 2.8 } },
};
export const fundoDo = (bioma: string): FundoDoAndar | undefined => FUNDOS[bioma];

/** A luz que desce do céu nas salas abertas e a que sobe da lava, da água e do vazio. */
export function focosDeFora(cena: EstadoIncursao, bioma: string, { aberto }: AlturaDoAndar): FocoNoAndar[] {
  const { mapa } = cena;
  const { lado } = mapa;
  const focos: FocoNoAndar[] = [];
  const acender = (p: Ponto, luz: Brilho, z: number): void => {
    focos.push(espalhar(cena, { ...luz, x: p.x + 0.5, y: p.y + 0.5, z }, p));
  };
  /** Um a cada tantas casas: a luz de um encosta na do outro. */
  const espacados = (serve: (p: Ponto, i: number) => boolean, folga: number): Ponto[] => {
    const postos: Ponto[] = [];
    for (let i = 0; i < lado ** 2; i++) {
      const p = pontoDe(lado, i);
      if (serve(p, i) && !postos.some((q) => distancia(p, q) < folga)) postos.push(p);
    }
    return postos;
  };
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const doCeu = CEUS[bioma]?.luz;
  if (doCeu) for (const p of espacados((p, i) => aberto[i] === 1 && casa(p) === CHAO, 4)) acender(p, doCeu, 1.3);
  const fundo = FUNDOS[bioma];
  if (fundo) for (const p of espacados((p) => casa(p) === FUNDO, 3)) acender(p, fundo.luz, 0.1);
  return focos;
}
