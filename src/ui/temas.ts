import { aberta, temLinhaDeVisao } from '../engine/exploracao';
import { CHAO, PAREDE, casasDoEvento, escadaDe, indiceDe, mesmoPonto, paredeDaArmadilha } from '../engine/mapa';
import { criarRng, derivarSemente } from '../engine/rng';
import type { EstadoIncursao, Mapa, Ponto, Sala } from '../engine/types';
import type { Vetor } from './malhas';

export type TemaId =
  | 'lago' | 'forja' | 'colunas' | 'ossada'
  | 'trono_goblin' | 'saque' | 'cozinha' | 'dormitorio'
  | 'ceifador' | 'cripta' | 'ossuario' | 'capela'
  | 'trono_gelo' | 'lago_gelado' | 'cristais_gigantes' | 'congelados'
  | 'cabeca' | 'patio' | 'colunata' | 'jardim'
  | 'arvore_rosto' | 'cogumelos_gigantes' | 'menires' | 'nascente'
  | 'nucleo' | 'maquinas' | 'deposito' | 'golens'
  | 'altar_lua' | 'salao_cristais' | 'biblioteca' | 'fonte_elfica'
  | 'boca_demonio' | 'prisao' | 'altar_sangue' | 'fenda'
  | 'trono_sol' | 'jardim_suspenso' | 'estatuas' | 'fonte_dourada';

/** O que o nicho ilumina: a cor, a força ao lado dele e até quantas casas chega. */
export interface Brilho {
  cor: Vetor;
  forca: number;
  raio: number;
}

interface Tema {
  /** Objetos da sala, com o peso de cada um; `chance` é por casa com parede ao lado. */
  objetos: Record<string, number>;
  chance: { canto: number; parede: number };
  luz: Brilho;
  /** Até quantas casas o nicho entra na rocha. */
  fundoMax: number;
  /** Na visão de cima, que está guardada, o desenho do nicho. Só os do Vulcão têm. */
  deCima?: { marco?: string; lava?: boolean };
  /** Costelas subindo pelas paredes dos lados. */
  costelas?: boolean;
}

export const TEMAS: Record<TemaId, Tema> = {
  // Coração do Vulcão
  lago: {
    objetos: { basalto0: 3, basalto1: 3 },
    chance: { canto: 0.75, parede: 0.15 },
    luz: { cor: [1.3, 0.62, 0.24], forca: 0.68, raio: 4.4 },
    fundoMax: 3,
    deCima: { lava: true },
  },
  forja: {
    objetos: { bigorna: 4, lingotes: 3, barril: 2, caixa0: 2 },
    chance: { canto: 0.95, parede: 0.4 },
    luz: { cor: [1.3, 0.78, 0.36], forca: 0.7, raio: 3.6 },
    fundoMax: 1,
    deCima: { marco: 'fornalha' },
  },
  colunas: {
    objetos: { colunas_basalto: 5, basalto0: 2, basalto1: 2 },
    chance: { canto: 1, parede: 0.35 },
    luz: { cor: [1.25, 0.42, 0.16], forca: 0.7, raio: 3.8 },
    fundoMax: 3,
    deCima: { marco: 'colunas_basalto', lava: true },
  },
  ossada: {
    objetos: { vertebras: 3, basalto1: 1 },
    chance: { canto: 0.7, parede: 0.1 },
    luz: { cor: [1.35, 0.5, 0.2], forca: 0.65, raio: 4.4 },
    fundoMax: 3,
    deCima: { marco: 'cranio_dragao', lava: true },
    costelas: true,
  },

  // Cavernas dos Goblins
  trono_goblin: { objetos: { ouro: 3, pilha_ossos: 3, vaso1: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [1.3, 0.8, 0.38], forca: 0.7, raio: 4.2 }, fundoMax: 2 },
  saque: { objetos: { ouro: 4, caixa0: 3, barril: 2, vaso0: 2 }, chance: { canto: 0.95, parede: 0.4 }, luz: { cor: [1.3, 0.8, 0.38], forca: 0.55, raio: 3.6 }, fundoMax: 2 },
  cozinha: { objetos: { barril: 3, vaso0: 2, caixa0: 2, pilha_ossos: 1 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [1.3, 0.8, 0.38], forca: 0.68, raio: 3.8 }, fundoMax: 2 },
  dormitorio: { objetos: { palha: 5, caixa1: 1, vaso1: 1 }, chance: { canto: 0.95, parede: 0.45 }, luz: { cor: [1.3, 0.8, 0.38], forca: 0.5, raio: 3.2 }, fundoMax: 2 },

  // Catacumbas
  ceifador: { objetos: { pilha_ossos: 3, velas: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.35, 1.15, 0.6], forca: 0.62, raio: 4.4 }, fundoMax: 2 },
  cripta: { objetos: { lapide: 4, velas: 2, vaso0: 1 }, chance: { canto: 0.9, parede: 0.35 }, luz: { cor: [0.35, 1.15, 0.6], forca: 0.5, raio: 3.6 }, fundoMax: 2 },
  ossuario: { objetos: { pilha_ossos: 5, velas: 1 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [1.1, 0.95, 0.5], forca: 0.5, raio: 3.4 }, fundoMax: 2 },
  capela: { objetos: { velas: 4, lapide: 1 }, chance: { canto: 0.9, parede: 0.25 }, luz: { cor: [1.3, 0.95, 0.5], forca: 0.62, raio: 3.8 }, fundoMax: 2 },

  // Cavernas Congeladas
  trono_gelo: { objetos: { cristal0: 3, estalagmites: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.45, 0.95, 1.3], forca: 0.6, raio: 4.4 }, fundoMax: 2 },
  lago_gelado: { objetos: { estalagmites: 4, cristal1: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.45, 0.95, 1.3], forca: 0.55, raio: 4 }, fundoMax: 3 },
  cristais_gigantes: { objetos: { cristal0: 3, cristal1: 3 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [0.45, 0.95, 1.3], forca: 0.65, raio: 4.4 }, fundoMax: 2 },
  congelados: { objetos: { estalagmites: 3, caixa1: 1, barril: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.45, 0.95, 1.3], forca: 0.5, raio: 3.6 }, fundoMax: 2 },

  // Ruínas Submersas
  cabeca: { objetos: { coluna1: 3, vaso1: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.35, 1.15, 1.0], forca: 0.6, raio: 4.4 }, fundoMax: 2 },
  patio: { objetos: { coluna0: 2, coluna1: 3, samambaia: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.35, 1.15, 1.0], forca: 0.58, raio: 4.2 }, fundoMax: 3 },
  colunata: { objetos: { coluna0: 4, coluna1: 3 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [0.35, 1.15, 1.0], forca: 0.52, raio: 3.8 }, fundoMax: 2 },
  jardim: { objetos: { arbusto: 4, samambaia: 4, vaso0: 1 }, chance: { canto: 0.95, parede: 0.45 }, luz: { cor: [0.7, 1.2, 0.45], forca: 0.5, raio: 3.6 }, fundoMax: 2 },

  // Bosque Sombrio
  arvore_rosto: { objetos: { raizes: 3, cogumelo_grande: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.7, 1.2, 0.45], forca: 0.6, raio: 4.2 }, fundoMax: 2 },
  cogumelos_gigantes: { objetos: { cogumelo_grande: 6, samambaia: 1 }, chance: { canto: 0.95, parede: 0.4 }, luz: { cor: [0.4, 1.15, 0.85], forca: 0.6, raio: 4.2 }, fundoMax: 2 },
  menires: { objetos: { menir: 5, samambaia: 2 }, chance: { canto: 0.95, parede: 0.3 }, luz: { cor: [0.7, 1.2, 0.45], forca: 0.55, raio: 3.8 }, fundoMax: 2 },
  nascente: { objetos: { samambaia: 4, arbusto: 3 }, chance: { canto: 0.95, parede: 0.4 }, luz: { cor: [0.4, 1.15, 0.8], forca: 0.55, raio: 4 }, fundoMax: 3 },

  // Cidadela Mecânica
  nucleo: { objetos: { maquina: 3, barril: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.55, 0.85, 1.35], forca: 0.7, raio: 4.6 }, fundoMax: 2 },
  maquinas: { objetos: { maquina: 5, barril: 1 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [0.55, 0.85, 1.35], forca: 0.5, raio: 3.6 }, fundoMax: 2 },
  deposito: { objetos: { caixa0: 4, barril: 3, caixa1: 1, lingotes: 1 }, chance: { canto: 1, parede: 0.5 }, luz: { cor: [0.55, 0.85, 1.35], forca: 0.55, raio: 3.6 }, fundoMax: 2 },
  golens: { objetos: { maquina: 2, lingotes: 2, bigorna: 2 }, chance: { canto: 0.9, parede: 0.35 }, luz: { cor: [0.55, 0.85, 1.35], forca: 0.55, raio: 3.8 }, fundoMax: 2 },

  // Cidadela dos Elfos Negros
  altar_lua: { objetos: { cristal_sombrio0: 4, velas: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.95, 0.6, 1.35], forca: 0.65, raio: 4.6 }, fundoMax: 2 },
  salao_cristais: { objetos: { cristal_sombrio0: 4, cristal_sombrio1: 4 }, chance: { canto: 0.95, parede: 0.4 }, luz: { cor: [0.95, 0.6, 1.35], forca: 0.65, raio: 4.4 }, fundoMax: 2 },
  biblioteca: { objetos: { estante: 6, vaso0: 1 }, chance: { canto: 1, parede: 0.45 }, luz: { cor: [0.95, 0.6, 1.35], forca: 0.5, raio: 3.6 }, fundoMax: 2 },
  fonte_elfica: { objetos: { cristal_sombrio1: 2, vaso0: 3 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [0.95, 0.6, 1.35], forca: 0.58, raio: 4 }, fundoMax: 2 },

  // Abismo Demoníaco
  boca_demonio: { objetos: { espinhos_rubros: 4, pilha_ossos: 1 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [1.35, 0.35, 0.25], forca: 0.72, raio: 4.6 }, fundoMax: 2 },
  prisao: { objetos: { jaula: 4, pilha_ossos: 2 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [1.35, 0.35, 0.25], forca: 0.55, raio: 3.6 }, fundoMax: 2 },
  altar_sangue: { objetos: { velas: 3, pilha_ossos: 2, espinhos_rubros: 1 }, chance: { canto: 0.9, parede: 0.3 }, luz: { cor: [1.35, 0.35, 0.25], forca: 0.6, raio: 3.8 }, fundoMax: 2 },
  fenda: { objetos: { espinhos_rubros: 5, pedras_rubras1: 2 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [1.35, 0.35, 0.25], forca: 0.68, raio: 4.4 }, fundoMax: 3 },

  // Reino dos Deuses
  trono_sol: { objetos: { coluna0: 3, vaso0: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [1.3, 1.08, 0.66], forca: 0.55, raio: 4.6 }, fundoMax: 2 },
  jardim_suspenso: { objetos: { canteiro: 5, vaso0: 1 }, chance: { canto: 0.95, parede: 0.45 }, luz: { cor: [1.3, 1.08, 0.66], forca: 0.5, raio: 4 }, fundoMax: 2 },
  estatuas: { objetos: { busto: 5, coluna0: 1 }, chance: { canto: 0.95, parede: 0.35 }, luz: { cor: [1.3, 1.08, 0.66], forca: 0.5, raio: 4 }, fundoMax: 2 },
  fonte_dourada: { objetos: { vaso0: 3, canteiro: 2 }, chance: { canto: 0.85, parede: 0.25 }, luz: { cor: [1.3, 1.08, 0.66], forca: 0.55, raio: 4.2 }, fundoMax: 2 },
};

/** Em cada bioma, o tema da sala do guardião e os que as outras dividem. */
const DO_BIOMA: Record<string, { guardiao: TemaId; outras: TemaId[] }> = {
  goblins: { guardiao: 'trono_goblin', outras: ['saque', 'cozinha', 'dormitorio'] },
  catacumbas: { guardiao: 'ceifador', outras: ['cripta', 'ossuario', 'capela'] },
  gelo: { guardiao: 'trono_gelo', outras: ['lago_gelado', 'cristais_gigantes', 'congelados'] },
  ruinas: { guardiao: 'cabeca', outras: ['patio', 'colunata', 'jardim'] },
  bosque: { guardiao: 'arvore_rosto', outras: ['cogumelos_gigantes', 'menires', 'nascente'] },
  vulcao: { guardiao: 'ossada', outras: ['lago', 'forja', 'colunas'] },
  cidadela: { guardiao: 'nucleo', outras: ['maquinas', 'deposito', 'golens'] },
  elfos: { guardiao: 'altar_lua', outras: ['salao_cristais', 'biblioteca', 'fonte_elfica'] },
  abismo: { guardiao: 'boca_demonio', outras: ['prisao', 'altar_sangue', 'fenda'] },
  deuses: { guardiao: 'trono_sol', outras: ['jardim_suspenso', 'estatuas', 'fonte_dourada'] },
};

/** O que ilumina a parede dos corredores. */
export const LUZES: Record<string, Brilho> = {
  veio: { cor: [1.3, 0.5, 0.18], forca: 0.55, raio: 2.1 },
  veio_rubro: { cor: [1.35, 0.32, 0.24], forca: 0.52, raio: 2.1 },
  tocha: { cor: [1.3, 0.8, 0.38], forca: 0.62, raio: 2.6 },
  tocha_verde: { cor: [0.35, 1.15, 0.6], forca: 0.52, raio: 2.5 },
  cristal_gelo: { cor: [0.45, 0.95, 1.3], forca: 0.5, raio: 2.2 },
  liquen: { cor: [0.35, 1.15, 1], forca: 0.45, raio: 2.1 },
  fungos: { cor: [0.7, 1.2, 0.45], forca: 0.45, raio: 2.1 },
  lampada: { cor: [0.6, 0.88, 1.3], forca: 0.58, raio: 2.5 },
  cristal_lua: { cor: [0.95, 0.6, 1.35], forca: 0.52, raio: 2.2 },
  sol: { cor: [1.3, 1.08, 0.66], forca: 0.5, raio: 2.4 },
};

/** Uma abertura na parede da sala, com o marco do tema lá dentro: vê-se, mas não se entra. */
export interface Nicho {
  /** As paredes abertas, em ordem crescente de posição. */
  casas: Ponto[];
  /** A face que dá para a sala: 0 norte, 1 leste, 2 sul, 3 oeste. */
  face: number;
  /** Quantas casas entra na rocha. */
  fundo: number;
}

export interface SalaComTema {
  sala: Sala;
  tema: TemaId;
  nicho?: Nicho;
}

type Andar = Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>;

export const naSala = (s: Sala, { x, y }: Ponto): boolean => x >= s.x && x < s.x + s.largura && y >= s.y && y < s.y + s.altura;

/** Para fora da face, na direção da sala. */
export const praFora = (face: number): Ponto => [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }][face] ?? { x: 0, y: 0 };

/** Os marcos são feitos para até tantas casas de largura. */
const LARGURA_DO_NICHO = 3;

/** O maior trecho de parede inteira em volta da sala; no empate, o que entra mais fundo na rocha. */
function acharNicho(mapa: Mapa, sala: Sala, fundoMax: number): Nicho | undefined {
  const porta = escadaDe(mapa)?.porta;
  const deArmadilha = mapa.eventos.flatMap((ev) => (ev.armadilha ? casasDoEvento(ev).map((p) => paredeDaArmadilha(mapa, p)) : []));
  const rocha = (p: Ponto): boolean => mapa.casas[p.y]?.[p.x] === PAREDE && !(porta && mesmoPonto(p, porta));
  let melhor: Nicho | undefined;
  for (const face of [2, 0, 1, 3]) {
    const fora = praFora(face);
    const deitada = fora.x === 0;
    const linha = deitada ? (face === 2 ? sala.y - 1 : sala.y + sala.altura) : face === 1 ? sala.x - 1 : sala.x + sala.largura;
    const [inicio, tamanho] = deitada ? [sala.x, sala.largura] : [sala.y, sala.altura];
    let trecho: Ponto[] = [];
    for (let i = inicio; i <= inicio + tamanho; i++) {
      const p = deitada ? { x: i, y: linha } : { x: linha, y: i };
      // Numa sala de cantos comidos, a parede de fora pode dar para rocha.
      const daSala = mapa.casas[p.y + fora.y]?.[p.x + fora.x] === CHAO;
      if (i < inicio + tamanho && rocha(p) && daSala && !deArmadilha.some((a) => a && mesmoPonto(a, p))) {
        trecho.push(p);
        continue;
      }
      if (trecho.length > 0) {
        const sobra = Math.max(0, trecho.length - LARGURA_DO_NICHO) >> 1;
        trecho = trecho.slice(sobra, sobra + LARGURA_DO_NICHO);
        let fundo = 1;
        while (fundo < fundoMax && trecho.every((q) => rocha({ x: q.x - fora.x * fundo, y: q.y - fora.y * fundo }))) fundo++;
        const nota = (n: Nicho): number => n.casas.length * 10 + n.fundo;
        const este = { casas: trecho, face, fundo };
        if (!melhor || nota(este) > nota(melhor)) melhor = este;
      }
      trecho = [];
    }
  }
  return melhor;
}

/** O tema de cada sala, fora a do acampamento. Sai só do mapa e da semente: vale também para andares já salvos. */
export function temasDoAndar({ mapa, semente, andar }: Andar, bioma: string): SalaComTema[] {
  const opcoes = DO_BIOMA[bioma];
  if (!opcoes) throw new Error(`Bioma sem temas: ${bioma}`);
  const tem = (s: Sala, tipo: string): boolean => mapa.eventos.some((ev) => ev.tipo === tipo && naSala(s, ev.posicao));
  const rng = criarRng(derivarSemente(semente, andar, 'temas'));
  const salas = mapa.salas.filter((s) => !tem(s, 'descanso'));
  const fila = rng.embaralhar(opcoes.outras);
  const sorteadas = rng.embaralhar(salas.filter((s) => !tem(s, 'boss')));
  return salas.map((sala) => {
    const i = sorteadas.indexOf(sala);
    const tema = i < 0 ? opcoes.guardiao : (fila[i % fila.length] ?? opcoes.guardiao);
    return { sala, tema, nicho: acharNicho(mapa, sala, TEMAS[tema].fundoMax) };
  });
}

/** O meio da abertura, no plano da parede, com o -y do modelo virado para a sala. */
export function meioDoNicho({ casas, face }: Nicho): { x: number; y: number; giro: number } {
  const fora = praFora(face);
  const media = (eixo: 'x' | 'y'): number => casas.reduce((soma, c) => soma + c[eixo], 0) / casas.length + 0.5 + fora[eixo] / 2;
  return { x: media('x'), y: media('y'), giro: (face * Math.PI) / 2 };
}

/** Uma luz parada do andar. */
export interface Foco extends Brilho {
  x: number;
  y: number;
  z: number;
}
/** Com as casas em que ela bate, sem atravessar parede. */
export interface FocoNoAndar extends Foco {
  casas: ReadonlySet<number>;
}

/** `de` é a casa de chão de onde a luz se espalha. */
export function espalhar(cena: EstadoIncursao, foco: Foco, de: Ponto): FocoNoAndar {
  const { lado } = cena.mapa;
  const casas = new Set<number>();
  const longe = Math.ceil(foco.raio);
  for (let y = Math.max(0, de.y - longe); y <= Math.min(lado - 1, de.y + longe); y++) {
    for (let x = Math.max(0, de.x - longe); x <= Math.min(lado - 1, de.x + longe); x++) {
      const p = { x, y };
      if (aberta(cena, p) && temLinhaDeVisao(cena, de, p)) casas.add(indiceDe(lado, p));
    }
  }
  return { ...foco, casas };
}

/** O brilho que sai de cada nicho para a sala. */
export function focosDosNichos(cena: EstadoIncursao, temas: SalaComTema[]): FocoNoAndar[] {
  return temas.flatMap(({ tema, nicho }) => {
    if (!nicho) return [];
    const fora = praFora(nicho.face);
    const { x, y } = meioDoNicho(nicho);
    const meio = nicho.casas[Math.floor(nicho.casas.length / 2)] ?? { x: 0, y: 0 };
    return [espalhar(cena, { ...TEMAS[tema].luz, x: x + fora.x * 0.1, y: y + fora.y * 0.1, z: 0.35 }, { x: meio.x + fora.x, y: meio.y + fora.y })];
  });
}

/** As luzes presas nas paredes; o que não é luz fica de fora. */
export function focosDasParedes(cena: EstadoIncursao, enfeites: { em: Ponto; face: number; nome: string }[]): FocoNoAndar[] {
  return enfeites.flatMap(({ em, face, nome }) => {
    const luz = LUZES[nome];
    if (!luz) return [];
    const fora = praFora(face);
    return [espalhar(cena, { ...luz, x: em.x + 0.5 + fora.x * 0.6, y: em.y + 0.5 + fora.y * 0.6, z: 0.5 }, { x: em.x + fora.x, y: em.y + fora.y })];
  });
}

/** As paredes por onde sobem as costelas: as dos dois lados de quem olha para o nicho. */
export function paredesDasCostelas({ mapa }: Pick<EstadoIncursao, 'mapa'>, temas: SalaComTema[]): { em: Ponto; face: number }[] {
  const porta = escadaDe(mapa)?.porta;
  return temas.flatMap(({ sala, tema, nicho }) => {
    if (!TEMAS[tema].costelas) return [];
    const faces = nicho && nicho.face % 2 === 1 ? [0, 2] : [1, 3];
    return faces.flatMap((face) => {
      const fora = praFora(face);
      return pontosDaSala(sala)
        .filter((p) => mapa.casas[p.y]?.[p.x] === CHAO)
        .map((p) => ({ x: p.x - fora.x, y: p.y - fora.y }))
        .filter((em) => mapa.casas[em.y]?.[em.x] === PAREDE && !(porta && mesmoPonto(em, porta)))
        .map((em) => ({ em, face }));
    });
  });
}

const pontosDaSala = (s: Sala): Ponto[] =>
  Array.from({ length: s.largura * s.altura }, (_, i) => ({ x: s.x + (i % s.largura), y: s.y + Math.floor(i / s.largura) }));

/** `true` na face de parede aberta por um nicho ou tomada por uma costela: nada mais cabe nela. */
export function faceTomada(andar: Pick<EstadoIncursao, 'mapa'>, temas: SalaComTema[]): (em: Ponto, face: number) => boolean {
  const chaves = new Set([
    ...temas.flatMap(({ nicho }) => (nicho ? nicho.casas.map((c) => indiceDe(andar.mapa.lado, c) * 4 + nicho.face) : [])),
    ...paredesDasCostelas(andar, temas).map(({ em, face }) => indiceDe(andar.mapa.lado, em) * 4 + face),
  ]);
  return (em, face) => chaves.has(indiceDe(andar.mapa.lado, em) * 4 + face);
}

/** A abertura de uma das paredes do nicho, de beirada irregular. `x` vai de -0,5 a 0,5 e `z`, do chão ao teto. */
export function vaoDoNicho({ casas }: Nicho, i: number): (x: number, z: number) => boolean {
  const [primeira, ultima] = [i === 0, i === casas.length - 1];
  // Em degraus de dois pontos da textura, como a pedra.
  const dente = (v: number, s: number): number => ((Math.imul(Math.floor(v * 16) + 40, 374761393 + s * 7919) >>> 13) % 4) / 32;
  return (x, z) => {
    const altura = 1 - dente(x + i, 1);
    return z < altura && !(primeira && x < -0.5 + 0.04 + dente(z, 2)) && !(ultima && x > 0.5 - 0.04 - dente(z, 3));
  };
}

