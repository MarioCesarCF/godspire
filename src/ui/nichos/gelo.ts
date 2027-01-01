/** Cavernas Congeladas: gelo azul, neve e o que ficou preso nele. */
import { bloco, colocar, cone, ESCURO, FERRO, liquido, manchado, OSSO, OSSO_VELHO, pedra, torno, tubo, type Malha } from '../malhas';
import { aceso, BAIXO, beirada, caveira, cristais, cristal, degraus, dosDois, encapuzado, encaixar, gruta, piso, repetir, type Medidas, estragoDeUma } from './pecas';

const GELO = manchado('#7fa9c4', 0.22);
const GELO_ESCURO = manchado('#4d7698', 0.25, 4);
const PEDRAS = [GELO, GELO_ESCURO] as const;
const NEVE = manchado('#dcebf4', 0.1);
const CLARO = manchado('#b8dff0', 0.16, 2);
const LUZ = aceso('#a9ecff', 0.16);
const LUZ_AZUL = aceso('#5cb8f0', 0.2);
const LAGO = liquido(['#4a92bd', '#5aa6cf', '#6bb6db', '#82c8e6', '#b4e6f6'], 1, 0);
const FUNDO_DO_BLOCO = aceso('#3f84b0', 0.14);

const caverna = (m: Medidas, chao = NEVE): Malha => [...gruta(m, m.fundo > 1 ? 1.75 : 1.4, PEDRAS), ...piso(m.largura, m.fundo, 0, chao)];
/** Pontas que descem do teto. */
const pingentes = ({ largura, fundo, rng }: Medidas, quantos: number, alto: number): Malha =>
  repetir(quantos, () => colocar(cone(rng.entre(0.04, 0.08), rng.entre(0.3, 0.6), CLARO), { x: rng.entre(-1, 1) * (largura / 2 - 0.22), y: rng.entre(0.25, fundo - 0.2), z: alto, tombo: Math.PI }));

export function trono_gelo(m: Medidas): Malha {
  const { largura, fundo } = m;
  const trono: Malha = [
    ...degraus(2, 1.3, 0.8, GELO_ESCURO, 0.08),
    ...colocar(bloco(0.46, 0.34, 0.24, CLARO, true), { y: 0.5, z: 0.16 }),
    ...dosDois((l) => colocar(bloco(0.09, 0.36, 0.38, GELO, true), { x: l * 0.27, y: 0.5, z: 0.16 })),
    // O encosto em leque: lâminas que se abrem do assento.
    ...repetir(9, (i) => {
      const angulo = (i - 4) * 0.27;
      const alto = 0.98 - Math.abs(i - 4) * 0.09;
      const [s, c] = [Math.sin(angulo), Math.cos(angulo)];
      return tubo([[s * 0.1, 0.7, 0.2], [s * alto * 0.6, 0.72, 0.2 + c * alto * 0.6], [s * alto, 0.74, 0.2 + c * alto]], [0.05, 0.075, 0.004], i % 2 ? LUZ_AZUL : LUZ, 4);
    }),
  ];
  return [
    ...caverna(m, GELO_ESCURO),
    ...encaixar(trono, m, { frente: fundo > 1 ? 0.35 : 0.08, folga: largura > 1 ? 0.28 : 0.08, alto: fundo > 1 ? 1.5 : 1.02 }),
    ...(largura >= 2 ? dosDois((l) => [...colocar(cristais(m.rng, 5, 0.6, [LUZ_AZUL, CLARO, GELO]), { x: l * (largura / 2 - 0.26), y: 0.36 })]) : []),
    ...pingentes(m, largura * 3, 1.6),
  ];
}

export function lago_gelado(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  // A cascata parada: colunas de gelo coladas, mais grossas embaixo.
  const queda = (x: number, quantas: number): Malha =>
    repetir(quantas, (i) => {
      const px = x + (i - (quantas - 1) / 2) * 0.13;
      return tubo([[px, fundo - 0.12, 1.7], [px + rng.entre(-0.02, 0.02), fundo - 0.24, 0.9], [px, fundo - 0.3, 0.3], [px, fundo - 0.36, BAIXO]], [0.05, rng.entre(0.06, 0.09), 0.09, rng.entre(0.12, 0.17)], i % 2 ? LUZ : CLARO, 6);
    });
  return [
    ...gruta(m, 1.75, PEDRAS),
    ...piso(largura, fundo, BAIXO + 0.03, LAGO),
    ...beirada(m, [NEVE, GELO]),
    ...queda(0, largura >= 2 ? 5 : 3),
    ...(largura >= 3 ? dosDois((l) => queda(l * 1.02, 2)) : []),
    ...dosDois((l) => repetir(Math.ceil(fundo * 1.5), (i) => colocar(cone(rng.entre(0.07, 0.12), rng.entre(0.25, 0.75), i % 2 ? GELO : CLARO), { x: l * (largura / 2 - 0.16), y: 0.3 + i * 0.45, z: BAIXO }))),
    ...pingentes(m, largura * 4, 1.65),
    ...(fundo > 1 ? colocar(pedra(rng, 0.2, 0.16, NEVE), { x: rng.entre(-0.2, 0.2) * largura, y: fundo * 0.45, z: BAIXO }) : []),
  ];
}

/** Quase um quarto de volta: os cristais de lado tombam para os lados, e não para a sala. */
const DE_LADO = 1.45;

export function cristais_gigantes(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = fundo > 1 ? 0.95 : 0.55;
  const grande = (x: number, alto: number, tombo: number, giro: number, i: number): Malha =>
    colocar(cristal(alto * 0.16, alto, i % 3 === 0 ? LUZ : i % 3 === 1 ? LUZ_AZUL : CLARO), { x, y, z: -0.05, tombo, giro });
  const maior = fundo > 1 ? 1.35 : 0.98;
  return [
    ...caverna(m, GELO_ESCURO),
    ...grande(0, maior, 0.05, 0.4, 0),
    ...(largura >= 2
      ? [
          ...grande(0.2, maior * 0.72, 0.45, -DE_LADO, 1),
          ...grande(-0.22, maior * 0.8, 0.4, DE_LADO, 2),
          ...grande(largura * 0.28, maior * 0.6, 0.12, 0.8, 0),
          ...grande(-largura * 0.3, maior * 0.68, 0.1, 0.2, 1),
        ]
      : [...grande(0.17, maior * 0.5, 0.25, -DE_LADO, 1), ...grande(-0.17, maior * 0.58, 0.2, DE_LADO, 2)]),
    ...(largura >= 3 ? dosDois((l) => colocar(cristais(rng, 6, 0.7, [LUZ_AZUL, CLARO, LUZ]), { x: l * 1.2, y: 0.5 })) : []),
    ...repetir(largura * 2, (i) => colocar(cristais(rng, 3, rng.entre(0.14, 0.24), [CLARO, LUZ_AZUL]), { x: (i - largura + 0.5) * 0.45, y: 0.2 + (i % 2) * 0.08 })),
    ...pingentes(m, largura * 2, 1.65),
  ];
}

export function congelados(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const TRAPOS = manchado('#3a4a5c', 0.3);
  const PELE = manchado('#5f7f97', 0.2);
  const guerreiro: Malha = [
    ...dosDois((l) => colocar(bloco(0.1, 0.12, 0.34, TRAPOS, true), { x: l * 0.075 })),
    ...colocar(bloco(0.3, 0.17, 0.32, FERRO, true), { z: 0.33 }),
    ...colocar(torno([[0.07, 0], [0.09, 0.08], [0.06, 0.18], [0, 0.2]], PELE, { lados: 7 }), { z: 0.66 }),
    ...colocar(torno([[0.1, 0], [0.08, 0.07], [0, 0.1]], FERRO, { lados: 7 }), { z: 0.77 }),
    ...tubo([[0.17, 0, 0.6], [0.24, -0.08, 0.72], [0.2, -0.12, 0.9]], [0.05, 0.045, 0.035], PELE, 5),
    ...tubo([[-0.17, 0, 0.6], [-0.22, -0.04, 0.42], [-0.18, -0.12, 0.3]], [0.05, 0.045, 0.035], PELE, 5),
    ...colocar(bloco(0.04, 0.015, 0.42, FERRO, true), { x: 0.2, y: -0.13, z: 0.86 }),
  ];
  const morto: Malha = encapuzado(TRAPOS, OSSO, ESCURO);
  const casca = torno([[0.36, 0], [0.37, 0.5], [0.31, 1.02], [0.17, 1.2]], FUNDO_DO_BLOCO, { lados: 6, voltas: 3 });
  const noGelo = (dentro: Malha, x: number, y: number, giro: number): Malha =>
    colocar(
      [
        ...colocar(dentro, { z: 0.04, escala: 0.95 }),
        // O gelo é claro: vê-se a parede de trás dele, e na frente só as quinas.
        ...casca.filter((f) => f.normal[1] > 0.1).map((f) => ({ ...f, doisLados: true })),
        ...[3, 4, 5, 6].flatMap((i) => {
          const [c, s] = [Math.cos((i / 6) * 2 * Math.PI), Math.sin((i / 6) * 2 * Math.PI)];
          return tubo([[c * 0.36, s * 0.36, 0], [c * 0.37, s * 0.37, 0.5], [c * 0.31, s * 0.31, 1.02], [c * 0.17, s * 0.17, 1.2]], [0.016, 0.014, 0.014, 0.01], LUZ, 4);
        }),
        ...colocar(torno([[0.17, 0], [0.1, 0.04]], CLARO, { lados: 6 }), { z: 1.19 }),
        ...colocar(torno([[0.4, 0], [0.33, 0.14], [0.3, 0.14]], CLARO, { lados: 6 }).slice(0, 12), {}),
        ...colocar(cristais(rng, 4, 0.24, [CLARO, LUZ_AZUL]), { x: 0.3, y: -0.12 }),
      ],
      { x, y, giro, escala: fundo > 1 ? 1.05 : 0.8 },
    );
  const lugares = largura === 1 ? [0] : largura === 2 ? [-0.46, 0.46] : [-0.98, 0, 0.98];
  return [
    ...caverna(m),
    ...lugares.flatMap((x, i) => noGelo(i % 2 ? morto : guerreiro, x, fundo > 1 ? 0.62 + (i % 2) * 0.35 : 0.46, rng.entre(-0.2, 0.2))),
    // A luz fria vem de trás deles.
    ...repetir(largura * 2, (i) => colocar(cristal(0.07, rng.entre(0.5, 1), i % 2 ? LUZ : LUZ_AZUL), { x: (i - largura + 0.5) * 0.44, y: fundo - 0.2 })),
    ...colocar(caveira(OSSO_VELHO, estragoDeUma(rng)), { x: largura > 1 ? 0.02 : 0.34, y: 0.2, giro: 0.4 }),
    ...pingentes(m, largura * 2, 1.65),
  ];
}
