/**
 * O que enche o alto das salas de teto alto e o que fica no meio da lava, da água e do vazio. Os altos são presos na
 * face da parede (y = 0, o lado de fora é -y), de z = 1 até `teto`.
 */
import { CHAO, FUNDO, PAREDE, escadaDe, mesmoPonto, ocupa, pontoDe } from '../engine/mapa';
import { criarRng, derivarSemente, type Rng } from '../engine/rng';
import type { EstadoIncursao } from '../engine/types';
import { fundoDo, type AlturaDoAndar } from './alturas';
import { naFace, type Objeto } from './enfeites';
import { bloco, CASCA, colocar, cone, DEITADO, FERRO, FOLHAGEM, LAVA_CAINDO, liquido, manchado, MARMORE, OSSO, pedra, TABUA, torno, tubo, type Malha } from './malhas';
import { aceso, caveiraDemoniaca, corrente, cristal, dosDois, engrenagem, espinho, plaquinha, repetir, estragoDeUma } from './nichos/pecas';

type Alto = (rng: Rng, teto: number) => Malha;

/** Janela de vidro aceso, com moldura e travessas. */
const vitral = (cores: string[], moldura: string): Alto => (rng, teto) => {
  const [vidros, pedraDaMoldura] = [cores.map((c) => aceso(c, 0.16)), manchado(moldura, 0.2)];
  const [alto, largo] = [teto - 1.14, 0.44];
  const linhas = Math.max(2, Math.round(alto / 0.16));
  return [
    ...repetir(linhas * 3, (i) => [plaquinha(((i % 3) - 1) * (largo / 3), 1.06 + Math.floor(i / 3) * (alto / linhas), largo / 3 - 0.012, alto / linhas - 0.012, -0.012, vidros[rng.inteiro(0, vidros.length - 1)]!)]),
    ...dosDois((l) => colocar(bloco(0.05, 0.05, alto + 0.05, pedraDaMoldura, true), { x: l * (largo / 2 + 0.025), y: -0.025, z: 1.03 })),
    ...[1.02, 1.05 + alto].flatMap((z) => colocar(bloco(largo + 0.12, 0.06, 0.05, pedraDaMoldura, true), { y: -0.03, z })),
  ];
};
/** Fio que escorre de uma rachadura no alto da parede. */
const escorrido = (mat: typeof LAVA_CAINDO, borda: string): Alto => (rng, teto) => {
  const x = rng.entre(-0.18, 0.18);
  const rocha = manchado(borda, 0.3);
  return [
    ...repetir(3, (i) => [plaquinha(x + (i - 1) * 0.07, 1.02 + rng.entre(0, 0.25), 0.075, teto - 1.5 + 0.3 + rng.entre(0, 0.05), -0.015 - (i % 2) * 0.01, mat)]),
    ...repetir(5, (i) => colocar(pedra(rng, 0.06, 0.08, rocha), { x: x + (i - 2) * 0.075, y: -0.045, z: teto - 0.16 })),
  ];
};
const pendentes = (rng: Rng, teto: number, quantos: number, um: (rng: Rng, x: number, comprido: number) => Malha): Malha =>
  repetir(quantos, (i) => um(rng, ((i + 0.5) / quantos - 0.5) * 0.9, rng.entre(0.3, 0.85) * (teto - 1)));

const COBRE = manchado('#b06a3c', 0.22);
const GELO = manchado('#a9dcf0', 0.18);

const ALTOS: Record<string, Alto[]> = {
  goblins: [
    // Escudo com duas lanças cruzadas.
    (_, teto) => {
      const z = (1 + teto) / 2;
      return [
        ...dosDois((l) => tubo([[l * -0.28, -0.03, z - 0.16], [l * 0.28, -0.03, z + 0.16]], [0.014, 0.014], TABUA, 4)),
        ...colocar(torno([[0.15, 0], [0.13, 0.03], [0.04, 0.05]], manchado('#8a3a2c', 0.25), { lados: 10, tampa: FERRO }), { y: -0.03, z, tombo: DEITADO }),
      ];
    },
  ],
  catacumbas: [vitral(['#2f7a52', '#4fc480', '#a8e8a0', '#2a5a48'], '#6c7466')],
  gelo: [
    (rng, teto) => pendentes(rng, teto, 7, (r, x, c) => colocar(cone(r.entre(0.05, 0.08), c, GELO), { x, y: -0.07, z: teto, tombo: Math.PI })),
    escorrido(liquido(['#4a9ac4', '#6bb8da', '#92d2ea', '#bfe8f6', '#f0fcff'], 0.5, -5), '#8fb8cc'),
  ],
  ruinas: [
    (rng, teto) => pendentes(rng, teto, 6, (r, x, c) => tubo([[x, -0.03, teto], [x + r.entre(-0.05, 0.05), -0.05, teto - c / 2], [x, -0.03, teto - c]], [0.03, 0.04, 0.008], FOLHAGEM, 4)),
    escorrido(liquido(['#26807f', '#38a59c', '#6fd3c2', '#a8ecdc', '#e6fff6'], 0.5, -12), '#7a8a7c'),
  ],
  bosque: [
    (rng, teto) => pendentes(rng, teto, 4, (r, x, c) => tubo([[x, -0.02, teto], [x + r.entre(-0.1, 0.1), -0.06, teto - c / 2], [x + r.entre(-0.1, 0.1), -0.03, teto - c]], [0.045, 0.035, 0.008], CASCA, 5)),
    (rng, teto) => repetir(6, () => colocar(pedra(rng, 0.12, 0.14, FOLHAGEM), { x: rng.entre(-0.36, 0.36), y: -0.08, z: teto - rng.entre(0.14, 0.34) })),
  ],
  vulcao: [escorrido(LAVA_CAINDO, '#4a3c3c')],
  cidadela: [
    (_, teto) => {
      const z = (1 + teto) / 2;
      return [
        ...colocar(engrenagem(0.22, COBRE), { x: -0.14, z }),
        ...colocar(engrenagem(0.13, FERRO, COBRE), { x: 0.22, z: z + 0.12 }),
      ];
    },
    (_, teto) => [0.2, 0.42].flatMap((d) => tubo([[-0.5, -0.06, 1 + d * (teto - 1) * 1.6], [0.5, -0.06, 1 + d * (teto - 1) * 1.6]], [0.045, 0.045], d < 0.3 ? COBRE : FERRO, 6)),
  ],
  elfos: [vitral(['#5a2c9a', '#8b5ae0', '#d3a8ff', '#e39bff'], '#7c6c98')],
  abismo: [
    (rng, teto) => pendentes(rng, teto, 3, (_, x, c) => colocar(corrente(teto, teto - c, FERRO), { x, y: -0.05 })),
    (rng, teto) => [...dosDois((l) => colocar(espinho(rng.entre(0.4, 0.55), manchado('#5a4648', 0.25)), { x: l * 0.2, y: -0.07, z: 1.06, giro: l * 1.57 })), ...colocar(caveiraDemoniaca(OSSO, estragoDeUma(rng)), { y: -0.07, z: 1 + (teto - 1) * 0.45, escala: 1.7 })],
  ],
  deuses: [vitral(['#d8a93c', '#ffe28c', '#6b98d0', '#fbf4e6'], '#e2dac4')],
};
const CHANCE_DO_ALTO = 0.5;

/** A coluna que vai do chão ao teto nos cantos das salas altas de pedra lavrada. */
const COLUNA: Record<string, string> = { catacumbas: '#7b8274', ruinas: '#8c988a', cidadela: '#5c6878', elfos: '#7c6c98', deuses: '#e2dac4' };
const CHANCE_DA_COLUNA = 0.6;
const colunaInteira = (hex: string, teto: number): Malha => {
  const mat = hex === COLUNA.deuses ? MARMORE : manchado(hex, 0.2);
  return [
    ...bloco(0.24, 0.24, 0.08, mat, true),
    ...colocar(torno([[0.095, 0], [0.075, 0.06], [0.07, teto - 0.24]], mat, { lados: 8, voltas: 2 }), { z: 0.08 }),
    ...colocar(torno([[0.075, 0], [0.12, 0.08]], mat, { lados: 8 }), { z: teto - 0.17 }),
    ...colocar(bloco(0.26, 0.26, 0.09, mat, true), { z: teto - 0.09 }),
  ];
};

/** O que boia, ou flutua, nas casas em que não se pisa. `z` é a partir da superfície. */
const NO_FUNDO: Record<string, { nome: string; z: readonly [number, number]; fazer: (rng: Rng) => Malha }> = {
  gelo: { nome: 'placa_de_gelo', z: [-0.02, 0], fazer: (rng) => colocar(pedra(rng, 0.3, 0.07, GELO), {}) },
  ruinas: { nome: 'coluna_afundada', z: [-0.05, 0], fazer: (rng) => colocar(torno([[0.11, 0], [0.1, rng.entre(0.3, 0.7)]], MARMORE, { lados: 9, borda: () => rng.entre(-0.08, 0.05) }), { tombo: rng.entre(-0.25, 0.25) }) },
  bosque: {
    nome: 'vitoria_regia',
    z: [0, 0],
    fazer: (rng) => repetir(3, (i) => colocar(torno([[0.13, 0.004], [0.14, 0.02], [0.12, 0.014]], manchado('#4f8a3c', 0.25), { lados: 9 }), { x: rng.entre(-0.25, 0.25), y: (i - 1) * 0.27, escala: rng.entre(0.7, 1.1) })).concat(colocar(cristal(0.05, 0.09, manchado('#e8a8c8', 0.12)), { y: 0.02, z: 0.02 })),
  },
  vulcao: { nome: 'ilhota', z: [-0.03, 0], fazer: (rng) => repetir(3, (i) => colocar(pedra(rng, i ? 0.12 : 0.22, i ? 0.12 : 0.26, manchado('#4a3c3c', 0.3)), { x: i * 0.17 - 0.12, y: rng.entre(-0.15, 0.15) })) },
  abismo: { nome: 'rocha_solta', z: [1.5, 2.9], fazer: (rng) => [...pedra(rng, 0.2, 0.16, manchado('#4a2a2c', 0.3)), ...colocar(cone(0.18, 0.34, manchado('#38202a', 0.3)), { z: 0.04, tombo: Math.PI })] },
  deuses: { nome: 'nuvem', z: [0.1, 0.7], fazer: (rng) => repetir(4, (i) => colocar(pedra(rng, i ? 0.17 : 0.25, i ? 0.13 : 0.19, aceso('#fbf4e6', 0.05)), { x: (i - 1.5) * 0.2, y: rng.entre(-0.08, 0.08) })) },
};
const CHANCE_NO_FUNDO = 0.16;

const prontas = new Map<string, Malha>();
function guardada(chave: string, fazer: () => Malha): Malha {
  const pronta = prontas.get(chave) ?? fazer();
  prontas.set(chave, pronta);
  return pronta;
}

type Andar = Pick<EstadoIncursao, 'mapa' | 'semente' | 'andar'>;
const LADOS = [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }] as const;

export function objetosAltos({ mapa, semente, andar }: Andar, bioma: string, { teto }: AlturaDoAndar): Objeto[] {
  const { lado } = mapa;
  const casa = (x: number, y: number): string | undefined => mapa.casas[y]?.[x];
  const pe = escadaDe(mapa)?.pe;
  const opcoes = ALTOS[bioma] ?? [];
  const noFundo = NO_FUNDO[bioma];
  const fundo = fundoDo(bioma);
  const objetos: Objeto[] = [];
  for (let i = 0; i < lado ** 2; i++) {
    const p = pontoDe(lado, i);
    const aqui = casa(p.x, p.y);
    const altura = Math.round((teto[i] ?? 1) * 10) / 10;
    if (aqui !== CHAO && aqui !== FUNDO) continue;
    const rng = criarRng(derivarSemente(semente, andar, 'alto', i));
    if (aqui === FUNDO && noFundo && fundo && rng.chance(CHANCE_NO_FUNDO)) {
      const v = rng.inteiro(0, 2);
      objetos.push({
        porte: 'grande', nome: noFundo.nome, variacao: v, x: p.x + 0.5, y: p.y + 0.5, z: rng.entre(...noFundo.z) - fundo.nivel, giro: rng.entre(0, 6), escala: rng.entre(0.9, 1.2),
        malha: guardada(`${noFundo.nome}/${v}`, () => noFundo.fazer(criarRng(v + 1))),
      });
    }
    if (altura < 1.35) continue;
    // `face` é a da parede que dá para cá: ao norte daqui, a do sul dela.
    LADOS.forEach((l, face) => {
      if (casa(p.x + l.x, p.y + l.y) !== PAREDE || opcoes.length === 0 || !rng.chance(CHANCE_DO_ALTO)) return;
      const [qual, v] = [rng.inteiro(0, opcoes.length - 1), rng.inteiro(0, 2)];
      objetos.push({
        porte: 'parede', nome: `alto_${bioma}`, variacao: v, ...naFace({ x: p.x + l.x, y: p.y + l.y }, face), escala: 1,
        malha: guardada(`${bioma}/${qual}/${v}/${altura}`, () => opcoes[qual]!(criarRng(v + 1), altura)),
      });
    });
    const hex = COLUNA[bioma];
    if (!hex || aqui !== CHAO || (pe && mesmoPonto(pe, p)) || mapa.eventos.some((ev) => ocupa(ev, p))) continue;
    const [dx, dy] = [casa(p.x + 1, p.y) === PAREDE ? 1 : -1, casa(p.x, p.y + 1) === PAREDE ? 1 : -1];
    const canto = casa(p.x + dx, p.y) === PAREDE && casa(p.x, p.y + dy) === PAREDE && casa(p.x - dx, p.y) === CHAO && casa(p.x, p.y - dy) === CHAO;
    if (!canto || !rng.chance(CHANCE_DA_COLUNA)) continue;
    objetos.push({ porte: 'parede', nome: 'coluna_inteira', variacao: 0, x: p.x + 0.5 + dx * 0.36, y: p.y + 0.5 + dy * 0.36, giro: 0, escala: 1, malha: guardada(`coluna/${bioma}/${altura}`, () => colunaInteira(hex, altura)) });
  }
  return objetos;
}
