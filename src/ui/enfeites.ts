import { CHAO, FUNDO, PORTA_SECRETA, distancia, escadaDe, indiceDe, mesmoPonto, pontoDe } from '../engine/mapa';
import { criarRng, derivarSemente, sortearPorPeso } from '../engine/rng';
import type { EstadoIncursao, Ponto } from '../engine/types';
import type { AlturaDoAndar } from './alturas';
import type { Malha } from './malhas';
import { marcaDoAndar } from './marcas';
import { VARIACOES_DO_MODELO, temModelo, type Porte } from './modelos';
import { LUZES, TEMAS, faceTomada, naSala, paredesDasCostelas, temasDoAndar } from './temas';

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
    parede: { fenda0: 2, fenda1: 2, estandarte: 2, correntes: 1, tocha: 4 },
  },
  catacumbas: {
    chao: { rachadura0: 3, rachadura1: 3, pedras0: 1, pedras1: 1, ossos0: 3, ossos1: 3, ossos2: 3 },
    encosto: { vaso0: 3, vaso1: 3, velas: 3, caixa1: 1, raizes: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 3, tocha_verde: 4 },
  },
  gelo: {
    chao: { rachadura0: 2, rachadura1: 2, neve0: 4, neve1: 4, ossos1: 1, ossos2: 1 },
    encosto: { cristal0: 4, cristal1: 4, caixa1: 1, barril: 1 },
    teto: { pingentes0: 1, pingentes1: 1 },
    canto: { pingentes0: 2, pingentes1: 2, teia: 1 },
    parede: { fenda0: 1, fenda1: 1, cristal_gelo: 4 },
  },
  ruinas: {
    chao: { rachadura0: 2, rachadura1: 2, conchas: 3, algas: 4, pedras0: 2, pedras1: 2, ossos2: 1, tabuas: 1 },
    encosto: { coluna0: 3, coluna1: 3, arbusto: 3, vaso0: 1, vaso1: 2 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 1, liquen: 4 },
  },
  bosque: {
    chao: { folhas: 5, cogumelos: 3, musgo0: 2, musgo1: 2, pedras0: 1, pedras1: 1, ossos2: 1, tabuas: 1 },
    encosto: { toco: 4, samambaia: 4, arbusto: 3, raizes: 2 },
    teto: { cipos0: 1, cipos1: 1 },
    canto: { teia: 3, cipos0: 1 },
    parede: { fenda0: 1, fenda1: 1, fungos: 4 },
  },
  // Nada aceso no chão: brasa nele pareceria armadilha ou fogueira.
  vulcao: {
    chao: { rachadura0: 3, rachadura1: 3, basalto0: 3, basalto1: 3, cinzas: 4, ossos0: 1, ossos1: 1 },
    encosto: { basalto0: 2, basalto1: 2, coluna0: 1, coluna1: 1, vaso1: 1 },
    teto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    canto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    parede: { fenda0: 1, fenda1: 1, correntes: 2, veio: 4 },
  },
  cidadela: {
    chao: { rachadura0: 2, rachadura1: 2, sucata0: 3, sucata1: 3, engrenagem: 3, tabuas: 1 },
    encosto: { barril: 3, caixa0: 3, caixa1: 2, coluna0: 1, coluna1: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 1 },
    parede: { fenda0: 1, fenda1: 1, correntes: 4, estandarte: 1, lampada: 4 },
  },
  elfos: {
    chao: { rachadura0: 2, rachadura1: 2, pedras_sombrias0: 3, pedras_sombrias1: 3, cogumelos: 2, ossos2: 1 },
    encosto: { cristal_sombrio0: 4, cristal_sombrio1: 4, vaso0: 2, velas: 2, coluna1: 1 },
    teto: { estalactites0: 1, estalactites1: 1 },
    canto: { teia: 3 },
    parede: { fenda0: 1, fenda1: 1, estandarte_elfo: 4, cristal_lua: 4 },
  },
  abismo: {
    chao: { rachadura0: 3, rachadura1: 3, pedras_rubras0: 3, pedras_rubras1: 3, ossos0: 2, ossos1: 2, ossos2: 2, cinzas: 2 },
    encosto: { pedras_rubras0: 2, pedras_rubras1: 2, coluna0: 1, coluna1: 1, vaso1: 2 },
    teto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    canto: { pontas_basalto0: 1, pontas_basalto1: 1 },
    parede: { fenda0: 2, fenda1: 2, correntes: 3, estandarte_rubro: 2, veio_rubro: 4 },
  },
  deuses: {
    chao: { rachadura0: 1, rachadura1: 1, pedras_douradas0: 3, pedras_douradas1: 3 },
    encosto: { coluna0: 4, coluna1: 4, vaso0: 3, velas: 3 },
    teto: { pontas_marmore0: 1, pontas_marmore1: 1 },
    canto: { pontas_marmore0: 1, pontas_marmore1: 1 },
    parede: { fenda0: 1, fenda1: 1, estandarte_celeste: 4, sol: 4 },
  },
};

/** Sem parede: chão ou o que se vê por cima dele. */
const semParede = (casa: string | undefined): boolean => casa === CHAO || casa === FUNDO;

/** Os pesos e as chances do bioma, com o que a marca do andar muda. */
function opcoesDoAndar(andar: Pick<EstadoIncursao, 'semente' | 'andar'>, bioma: string) {
  const opcoes = ENFEITES[bioma];
  if (!opcoes) throw new Error(`Bioma sem enfeites: ${bioma}`);
  const marca = marcaDoAndar(andar, bioma);
  const parede = Object.fromEntries(Object.entries(opcoes.parede).map(([nome, peso]) => [nome, nome in LUZES ? peso * marca.luzes : peso]));
  return {
    pesos: { ...opcoes, chao: { ...opcoes.chao, ...marca.chao }, parede: { ...parede, ...marca.parede }, teto: { ...opcoes.teto, ...marca.teto } },
    chance: { ...CHANCE, parede: CHANCE.parede * marca.chance.parede, teto: CHANCE.teto * marca.chance.teto },
    /** Dos objetos pequenos, ao pé da parede dos corredores. */
    corredor: CHANCE_DO_OBJETO.corredor * marca.chance.chao,
  };
}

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
  const { pesos, chance } = opcoesDoAndar({ semente, andar }, bioma);
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const escada = escadaDe(mapa);
  const tomada = faceTomada({ mapa }, temasDoAndar({ mapa, semente, andar }, bioma));
  return Array.from({ length: mapa.lado ** 2 }, (_, i) => pontoDe(mapa.lado, i)).flatMap((em) => {
    if (semParede(casa(em)) || casa(em) === PORTA_SECRETA || (escada && mesmoPonto(escada.porta, em))) return [];
    return OUTRAS_FACES.flatMap(({ face, dx, dy }) => {
      if (!semParede(casa({ x: em.x + dx, y: em.y + dy })) || tomada(em, face)) return [];
      const rng = criarRng(derivarSemente(semente, andar, 'face', indiceDe(mapa.lado, em), face));
      return rng.chance(chance.parede) ? [{ em, face, nome: sortearPorPeso(rng, pesos.parede) }] : [];
    });
  });
}

/**
 * Os enfeites presos numa parede ou no teto que têm volume, na primeira pessoa: os de parede no plano da face, virados
 * para fora dela; os de teto perto da parede do norte, para deixar o meio da casa livre.
 */
export function objetosSuspensos(soltos: Enfeite[], nasFaces: { em: Ponto; face: number; nome: string }[], lado: number, { teto, aberto }: AlturaDoAndar): Objeto[] {
  const daParede = [...soltos.filter((e) => e.lugar === 'parede').map(({ em, nome }) => ({ em, nome, face: 2 })), ...nasFaces];
  const variacao = (em: Ponto): number => indiceDe(lado, em) % VARIACOES_DO_MODELO;
  // Pendem junto da parede do norte da casa: ali não podem ficar na frente de uma luz.
  const tapaLuz = ({ x, y }: Ponto): boolean => daParede.some(({ em, nome, face }) => face === 2 && nome in LUZES && em.x === x && em.y === y - 1);
  return [
    ...daParede
      .filter(({ nome }) => temModelo('parede', nome))
      .map(({ em, nome, face }): Objeto => ({ porte: 'parede', nome, variacao: variacao(em), ...naFace(em, face), escala: 1 })),
    ...soltos
      .filter(({ em, nome, lugar }) => lugar === 'teto' && temModelo('teto', nome) && !tapaLuz(em) && !aberto[indiceDe(lado, em)])
      .map(({ em, nome }): Objeto => ({ porte: 'teto', nome, variacao: variacao(em), x: em.x + 0.5, y: em.y + 0.26, z: (teto[indiceDe(lado, em)] ?? 1) - 1, giro: 0, escala: 1 })),
  ];
}

/** As costelas da ossada, subindo pelas paredes da sala do guardião. */
export const costelasDoAndar = (andar: Andar, bioma: string): Objeto[] =>
  paredesDasCostelas(andar, temasDoAndar(andar, bioma)).map(({ em, face }): Objeto => ({
    porte: 'parede', nome: 'costela', variacao: indiceDe(andar.mapa.lado, em) % VARIACOES_DO_MODELO, ...naFace(em, face), escala: 1,
  }));

/** O meio de uma face da parede (0 norte, 1 leste, 2 sul, 3 oeste), com o -y do modelo virado para fora dela. */
export function naFace(parede: Ponto, face: number): { x: number; y: number; giro: number } {
  const giro = (face * Math.PI) / 2;
  return { x: parede.x + 0.5 + Math.sin(giro) / 2, y: parede.y + 0.5 - Math.cos(giro) / 2, giro };
}

/** Um objeto com volume, na primeira pessoa. */
export interface Objeto {
  porte: Porte;
  nome: string;
  variacao: number;
  /** Em casas, a partir do canto do mapa. */
  x: number;
  y: number;
  /** Acima do piso, em casas. */
  z?: number;
  /** Em radianos. */
  giro: number;
  escala: number;
  /** Já pronta: não sai de `modelos.ts`. */
  malha?: Malha;
  /** Some para quem está atrás dele. */
  soDeFrente?: boolean;
}

/** Por casa com parede ao lado: nos cantos das salas, no resto da parede delas e nos corredores. */
const CHANCE_DO_OBJETO = { canto: 0.62, parede: 0.22, corredor: 0.14 };
/** Do meio da casa até o objeto: perto da parede, para deixar o caminho livre, sem entrar nela. */
const AO_PE_DA_PAREDE = { grande: 0.25, pequeno: 0.31 };
const LADOS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
] as const;

type Andar = Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>;

/**
 * Os objetos com volume da primeira pessoa, sempre encostados em parede: os grandes nas salas, de preferência nos
 * cantos e às vezes com um pequeno ao lado; nos corredores, só os pequenos. Casa com evento, ao lado de porta secreta
 * ou do acampamento, ou em frente à escada, fica sem nenhum.
 */
export function objetosDoAndar({ mapa, semente, andar }: Andar, bioma: string): Objeto[] {
  const { pesos: opcoes, corredor } = opcoesDoAndar({ semente, andar }, bioma);
  const comModelo = (porte: Porte, pesos: Record<string, number>): Record<string, number> =>
    Object.fromEntries(Object.entries(pesos).filter(([nome]) => temModelo(porte, nome)));
  const nomes = { grande: comModelo('grande', opcoes.encosto), pequeno: comModelo('pequeno', opcoes.chao) };
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const fogo = mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
  const escada = escadaDe(mapa);
  const temas = temasDoAndar({ mapa, semente, andar }, bioma);
  const tomada = faceTomada({ mapa }, temas);

  return Array.from({ length: mapa.lado ** 2 }, (_, i) => pontoDe(mapa.lado, i)).flatMap((em): Objeto[] => {
    if (casa(em) !== CHAO || mapa.eventos.some((ev) => mesmoPonto(ev.posicao, em))) return [];
    if (fogo && distancia(fogo, em) <= 1) return [];
    if (escada && mesmoPonto(escada.pe, em)) return [];
    const vizinha = (dx: number, dy: number): string | undefined => casa({ x: em.x + dx, y: em.y + dy });
    if (LADOS.some((l) => vizinha(l.x, l.y) === PORTA_SECRETA)) return [];
    const dono = temas.find(({ sala }) => naSala(sala, em));
    const tema = dono && TEMAS[dono.tema];
    // Nada tapa o nicho. A face que dá para cá é a do lado oposto: ao norte daqui fica uma parede vista pelo sul.
    const doNicho = (l: Ponto, i: number): boolean => dono?.nicho?.face === (i + 2) % 4 && tomada({ x: em.x + l.x, y: em.y + l.y }, (i + 2) % 4);
    const paredes = LADOS.filter((l, i) => !semParede(vizinha(l.x, l.y)) && !doNicho(l, i));
    const [parede] = paredes;
    if (!parede) return [];
    const deSala = tema !== undefined || [-1, 1].some((dx) => [-1, 1].some((dy) => [vizinha(dx, 0), vizinha(0, dy), vizinha(dx, dy)].every((c) => c === CHAO)));
    const doLado = paredes.find((l) => l.x * parede.x + l.y * parede.y === 0);

    const rng = criarRng(derivarSemente(semente, andar, 'objeto', indiceDe(mapa.lado, em)));
    const chance = tema?.chance ?? CHANCE_DO_OBJETO;
    if (!rng.chance(!deSala ? corredor : doLado ? chance.canto : chance.parede)) return [];
    const por = (porte: 'grande' | 'pequeno', paraX: number, paraY: number): Objeto => ({
      porte,
      nome: sortearPorPeso(rng, porte === 'grande' && tema ? tema.objetos : nomes[porte]),
      variacao: rng.inteiro(0, VARIACOES_DO_MODELO - 1),
      x: em.x + 0.5 + paraX,
      y: em.y + 0.5 + paraY,
      // De frente para o meio da casa, um pouco torto.
      giro: Math.atan2(parede.y, parede.x) - Math.PI / 2 + rng.entre(-0.3, 0.3),
      escala: rng.entre(1.1, 1.3),
    });
    const porte = deSala ? 'grande' : 'pequeno';
    const longe = AO_PE_DA_PAREDE[porte];
    if (doLado) {
      const objetos = [por(porte, (parede.x + doLado.x) * longe, (parede.y + doLado.y) * longe)];
      // O pequeno fica junto da mesma parede, do outro lado da casa.
      if (deSala && rng.chance(0.4)) {
        const p = AO_PE_DA_PAREDE.pequeno;
        objetos.push(por('pequeno', parede.x * p - doLado.x * 0.24, parede.y * p - doLado.y * 0.24));
      }
      return objetos;
    }
    // Ao longo da parede, em qualquer ponto dela.
    const desvio = rng.entre(-0.2, 0.2);
    return [por(porte, parede.x * longe + parede.y * desvio, parede.y * longe + parede.x * desvio)];
  });
}

/** O que o acampamento tem em volta da fogueira, um em cada canto da sala. */
const DO_ACAMPAMENTO = ['tenda', 'lenha', 'cama'];

/**
 * A fogueira, as pedras de sentar e, nos cantos fechados da sala, a tenda, a lenha e a cama. A casa que tem outro
 * evento fica livre.
 */
export function objetosDoAcampamento({ mapa }: Pick<EstadoIncursao, 'mapa'>, fogo: Ponto, pedras: Ponto[]): Objeto[] {
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const livre = (p: Ponto): boolean => !mapa.eventos.some((ev) => mesmoPonto(ev.posicao, p));
  const por = (nome: string, x: number, y: number, giro: number, variacao = 0): Objeto => ({
    porte: 'grande', nome, variacao, x: x + 0.5, y: y + 0.5, giro, escala: 1,
  });
  const cantos = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }].filter(({ x, y }) => {
    const em = { x: fogo.x + x, y: fogo.y + y };
    const fechado = [{ x: em.x + x, y: em.y }, { x: em.x, y: em.y + y }].every((p) => casa(p) !== CHAO && casa(p) !== PORTA_SECRETA);
    return casa(em) === CHAO && livre(em) && fechado;
  });
  return [
    por('fogueira', fogo.x, fogo.y, 0),
    // Um pouco mais perto do fogo que o meio da casa: quem senta fica logo atrás da sua.
    ...pedras.filter(livre).map((p, i) => {
      const [dx, dy] = [fogo.x - p.x, fogo.y - p.y];
      return por('assento', p.x + dx * 0.08, p.y + dy * 0.08, Math.atan2(dy, dx), i % VARIACOES_DO_MODELO);
    }),
    ...cantos.slice(0, DO_ACAMPAMENTO.length).map(({ x, y }, i) =>
      // A boca da tenda (o -y do modelo) fica virada para o fogo.
      por(DO_ACAMPAMENTO[i] ?? 'lenha', fogo.x + x * 1.14, fogo.y + y * 1.14, Math.atan2(y, x) - Math.PI / 2),
    ),
  ];
}

/**
 * Só visual: nenhum enfeite muda o movimento. Saem da semente do andar, então são os mesmos a cada
 * visita. Casa com evento fica limpa, e uma porta secreta conta como parede: nada a denuncia.
 */
export function enfeitesDoAndar(
  { mapa, semente, andar }: Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>,
  bioma: string,
): Enfeite[] {
  const { pesos: opcoes, chance } = opcoesDoAndar({ semente, andar }, bioma);
  const casa = (p: Ponto): string | undefined => mapa.casas[p.y]?.[p.x];
  const temas = temasDoAndar({ mapa, semente, andar }, bioma);
  const tomada = faceTomada({ mapa }, temas);

  const lugarDe = (p: Ponto): { lugar: Lugar; espelhado?: boolean }[] => {
    const chao = (dx: number, dy: number): boolean => semParede(casa({ x: p.x + dx, y: p.y + dy }));
    if (casa(p) === PORTA_SECRETA || casa(p) === FUNDO) return [];
    if (casa(p) !== CHAO) return chao(0, 1) && !tomada(p, 2) ? [{ lugar: 'parede' }] : [];
    if (chao(0, -1) || tomada({ x: p.x, y: p.y - 1 }, 2)) return [{ lugar: 'chao' }];
    const lugares: { lugar: Lugar; espelhado?: boolean }[] = [];
    if (!chao(-1, 0) || !chao(1, 0)) lugares.push({ lugar: 'canto', espelhado: chao(-1, 0) });
    // Num corredor, um objeto pareceria fechar a passagem.
    const deSala = chao(0, 1) && ((chao(-1, 0) && chao(-1, 1)) || (chao(1, 0) && chao(1, 1)));
    const atrasDePorta = casa({ x: p.x, y: p.y - 1 }) === PORTA_SECRETA;
    if (deSala && !atrasDePorta) lugares.push({ lugar: 'encosto' });
    lugares.push({ lugar: 'teto' }, { lugar: 'chao' });
    return lugares;
  };

  const doTema = (em: Ponto): Record<string, number> | undefined => {
    const dono = temas.find(({ sala }) => naSala(sala, em));
    return dono && TEMAS[dono.tema].objetos;
  };

  const enfeites: Enfeite[] = [];
  const fogo = mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
  const escada = escadaDe(mapa);
  for (let i = 0; i < mapa.lado ** 2; i++) {
    const em = pontoDe(mapa.lado, i);
    if (mapa.eventos.some((ev) => mesmoPonto(ev.posicao, em))) continue;
    if (escada && (mesmoPonto(escada.porta, em) || mesmoPonto(escada.pe, em))) continue;
    // Nas pedras do acampamento não cabe mais nada.
    if (fogo && casa(em) === CHAO && distancia(fogo, em) <= 1) continue;
    const rng = criarRng(derivarSemente(semente, andar, 'enfeite', indiceDe(mapa.lado, em)));
    const achado = lugarDe(em).find(({ lugar }) => rng.chance(chance[lugar]));
    if (!achado) continue;
    const { lugar } = achado;
    enfeites.push({
      em,
      nome: sortearPorPeso(rng, (lugar === 'encosto' && doTema(em)) || opcoes[lugar]),
      lugar,
      espelhado: achado.espelhado ?? rng.chance(0.5),
      subida: lugar === 'encosto' ? SUBIDA_DO_ENCOSTO : 0,
    });
  }
  return enfeites;
}
