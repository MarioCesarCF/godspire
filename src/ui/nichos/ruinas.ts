/** Ruínas Submersas: pedra verde de musgo, água e o que o tempo derrubou. */
import { bloco, colocar, cone, DEITADO, ESCURO, FOLHAGEM, liquido, manchado, pedra, torno, tronco, tubo, type Malha } from '../malhas';
import { modelo } from '../modelos';
import { aceso, BAIXO, beirada, cascata, disco, dosDois, encaixar, pedregulhos, piso, plaquinha, repetir, salao, tijolos, type Medidas } from './pecas';

const PAREDE = tijolos('#4c6353', 8, 16);
const TETO = manchado('#33453a', 0.28);
const LAJE = tijolos('#4f6a5c', 16, 16);
const PEDRA = manchado('#7d9080', 0.22);
const PEDRA_ESCURA = manchado('#4f6456', 0.25, 3);
const MUSGO = manchado('#4a7a3a', 0.4);
const BRONZE = manchado('#4f8f7a', 0.25, 2);
const TONS = ['#1c5f63', '#26807f', '#38a59c', '#6fd3c2', '#d6fff0'] as const;
const AGUA = liquido(TONS, 1, 1);
const QUEDA = liquido(TONS, 0.5, -18);
const LUZ = aceso('#9dffe6', 0.15);

const seca = (m: Medidas): Malha => [...salao(m, m.fundo > 1 ? 1.6 : 1.35, PAREDE, TETO), ...piso(m.largura, m.fundo, 0, LAJE)];
const alagada = (m: Medidas): Malha => [...salao(m, m.fundo > 1 ? 1.6 : 1.35, PAREDE, TETO), ...piso(m.largura, m.fundo, BAIXO + 0.02, AGUA), ...beirada(m, [PEDRA_ESCURA, MUSGO])];
const coluna = (alto: number, raio = 0.12): Malha => [
  ...bloco(raio * 2.7, raio * 2.7, 0.09, PEDRA_ESCURA, true),
  ...colocar(torno([[raio * 1.15, 0], [raio, 0.05], [raio * 0.9, alto - 0.18]], PEDRA, { lados: 10, voltas: 3, raio: (i) => (i % 2 ? 0.92 : 1.04) }), { z: 0.09 }),
  ...colocar(bloco(raio * 2.6, raio * 2.6, 0.09, PEDRA_ESCURA, true), { z: alto - 0.09 }),
];
const cipo = (x: number, y: number, de: number, ate: number): Malha => [
  ...tubo([[x, y, de], [x + 0.03, y - 0.02, (de + ate) / 2], [x, y, ate]], [0.016, 0.014, 0.006], MUSGO, 4),
  ...repetir(4, (i) => colocar(bloco(0.09, 0.02, 0.05, FOLHAGEM), { x: x + (i % 2 ? 0.04 : -0.04), y, z: de - ((de - ate) * (i + 0.7)) / 4.5, giro: i })),
];

export function cabeca(m: Medidas): Malha {
  const { largura, fundo } = m;
  const rosto: Malha = [
    ...torno([[0.36, 0], [0.43, 0.16], [0.46, 0.45], [0.42, 0.72], [0.26, 0.9], [0, 0.96]], PEDRA, { lados: 12, voltas: 5 }),
    // Sobrancelhas, nariz e a boca aberta por onde a água sai.
    ...dosDois((l) => [
      ...colocar(bloco(0.22, 0.14, 0.07, PEDRA, true), { x: l * 0.16, y: -0.4, z: 0.6, giro: l * 0.25 }),
      ...colocar(bloco(0.12, 0.05, 0.055, LUZ), { x: l * 0.155, y: -0.42, z: 0.53, giro: l * 0.3 }),
      ...colocar(bloco(0.1, 0.12, 0.26, PEDRA_ESCURA, true), { x: l * 0.42, y: -0.05, z: 0.38 }),
      ...colocar(bloco(0.09, 0.12, 0.24, PEDRA, true), { x: l * 0.2, y: -0.38, z: 0.1 }),
    ]),
    ...colocar(tronco([0.13, 0.08], [0.09, 0.24], 0.16, PEDRA), { y: -0.54, z: 0.36 }),
    ...colocar(bloco(0.34, 0.12, 0.07, PEDRA, true), { y: -0.42, z: 0.27 }),
    ...colocar(bloco(0.3, 0.05, 0.22, ESCURO), { y: -0.4, z: 0.06 }),
    // A coroa.
    ...colocar(torno([[0.4, 0], [0.42, 0.09]], BRONZE, { lados: 12 }), { z: 0.72 }),
    ...repetir(7, (i) => {
      const a = Math.PI + (i / 6) * Math.PI;
      return colocar(cone(0.055, i === 3 ? 0.3 : 0.2, BRONZE), { x: Math.cos(a) * 0.38, y: Math.sin(a) * 0.38, z: 0.8 });
    }),
    ...colocar(pedra(m.rng, 0.16, 0.08, MUSGO), { x: -0.2, y: -0.1, z: 0.86 }),
  ];
  const frente = fundo > 1 ? 0.34 : 0.2;
  const escala = Math.min(fundo > 1 ? 1.4 : 0.72, (largura - 0.2) / 1.15);
  return [
    ...alagada(m),
    ...encaixar(rosto, m, { frente, alto: fundo > 1 ? 1.42 : 1.02, folga: 0.08, z: -0.05, maior: escala }),
    ...cascata(m.rng, 0, frente + 0.12 * escala, 0.24 * escala, 0.3 * escala, QUEDA),
    ...(largura >= 2
      ? dosDois((l) =>
          colocar(
            [
              ...tubo([[0, 0, -0.1], [0, 0, 1.02]], [0.026, 0.024], BRONZE, 5),
              ...tubo([[-0.13, 0, 1.24], [-0.12, 0, 1.03], [0.12, 0, 1.03], [0.13, 0, 1.24]], [0.004, 0.024, 0.024, 0.004], BRONZE, 5),
              ...tubo([[0, 0, 1], [0, 0, 1.32]], [0.024, 0.004], BRONZE, 5),
            ],
            { x: l * (largura / 2 - 0.26), y: 0.42 },
          ),
        )
      : []),
  ];
}

export function patio(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  // Bicas na parede do fundo, cada uma com a sua queda.
  const bicas = largura === 1 ? [0] : largura === 2 ? [-0.45, 0.45] : [-0.9, 0, 0.9];
  return [
    ...alagada(m),
    ...bicas.flatMap((x) => [
      ...colocar(disco(0.2, 0.09, PEDRA, PEDRA_ESCURA, 8), { x, y: fundo - 0.04, z: 0.92 }),
      ...colocar(bloco(0.15, 0.16, 0.05, PEDRA, true), { x, y: fundo - 0.16, z: 0.82 }),
      plaquinha(x - 0.06, 0.95, 0.045, 0.045, fundo - 0.14, LUZ),
      plaquinha(x + 0.06, 0.95, 0.045, 0.045, fundo - 0.14, LUZ),
      ...cascata(rng, x, fundo - 0.18, 0.2, 0.86, QUEDA),
    ]),
    ...(largura >= 2 ? dosDois((l) => colocar(coluna(l > 0 ? 1.5 : 0.62), { x: l * (largura / 2 - 0.2), y: Math.min(0.5, fundo - 0.3), z: BAIXO })) : []),
    ...(fundo > 1 && largura >= 2
      ? [
          // Uma coluna caída na água.
          ...colocar(torno([[0.14, 0], [0.12, 0.85]], PEDRA, { lados: 10, voltas: 3 }), { x: 0.1, y: fundo * 0.48, z: 0.02, giro: 1.15, tombo: DEITADO }),
          ...colocar(modelo('pequeno', 'algas', 1), { x: -largura * 0.22, y: fundo * 0.4, z: BAIXO, escala: 0.9 }),
        ]
      : []),
    // Folhas redondas boiando.
    ...repetir(largura * 2, () => colocar(torno([[0.075, 0], [0.07, 0.012]], MUSGO, { lados: 7 }), { x: rng.entre(-1, 1) * (largura / 2 - 0.3), y: rng.entre(0.25, Math.max(0.3, fundo - 0.4)), z: BAIXO + 0.03 })),
  ];
}

export function colunata(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = Math.min(fundo - 0.25, 1.1);
  const vaos = largura === 1 ? [-0.32, 0.32] : largura === 2 ? [-0.76, 0, 0.76] : [-1.26, -0.42, 0.42, 1.26];
  const alto = fundo > 1 ? 1.35 : 1.15;
  const quebrada = largura === 1 ? -1 : 1 + rng.inteiro(0, vaos.length - 3);
  return [
    ...seca(m),
    ...vaos.flatMap((x, i) => colocar(coluna(i === quebrada ? alto * 0.36 : alto), { x, y })),
    // O que sobrou do friso, por cima.
    ...vaos.slice(1).flatMap((x, i) => (i + 1 === quebrada ? [] : colocar(bloco(x - vaos[i]! + 0.1, 0.24, 0.13, PEDRA, true), { x: (x + vaos[i]!) / 2, y, z: alto }))),
    // Atrás das colunas, a água acesa das ruínas de baixo.
    ...repetir(vaos.length - 1, (i) => [plaquinha((vaos[i]! + vaos[i + 1]!) / 2, 0.02, (vaos[i + 1]! - vaos[i]!) * 0.62, 0.95, fundo - 0.05, QUEDA)]),
    ...(largura >= 2
      ? [
          ...colocar(torno([[0.13, 0], [0.11, 0.62]], PEDRA, { lados: 10, voltas: 3, tampa: PEDRA_ESCURA }), { x: (vaos[quebrada] ?? 0) + 0.24, y: y - 0.22 > 0.4 ? y - 0.35 : 0.32, z: 0.13, giro: 1.25, tombo: DEITADO }),
          ...colocar(bloco(0.3, 0.3, 0.09, PEDRA_ESCURA, true), { x: (vaos[quebrada] ?? 0) - 0.28, y: 0.3, tombo: -0.3, giro: 0.5 }),
        ]
      : []),
    ...pedregulhos(rng, m, largura * 3, PEDRA_ESCURA, 0.6),
    ...vaos.flatMap((x, i) => (i % 2 ? cipo(x + 0.16, y - 0.12, alto, alto - 0.55) : [])),
  ];
}

export function jardim(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const CASCA = manchado('#5a4a34', 0.3);
  const y = fundo > 1 ? 1 : 0.6;
  const alto = fundo > 1 ? 1.05 : 0.72;
  return [
    ...seca(m),
    ...piso(largura, fundo, 0.012, manchado('#41592c', 0.4)),
    // A árvore que tomou a sala, com as raízes por cima da laje.
    ...tubo([[0, y, 0], [0.05, y, alto * 0.4], [-0.04, y, alto * 0.75], [0, y, alto]], [0.15, 0.1, 0.08, 0.06], CASCA, 7),
    ...repetir(5, (i) => tubo([[0, y, 0.12], [Math.cos(i * 1.25) * 0.2, y - Math.abs(Math.sin(i * 1.25)) * 0.2, 0.05], [Math.cos(i * 1.25) * 0.42, y - Math.abs(Math.sin(i * 1.25)) * 0.34, 0]], [0.07, 0.045, 0.01], CASCA, 5)),
    ...repetir(5, (i) => colocar(pedra(rng, 0.24, 0.3, FOLHAGEM), { x: Math.cos(i * 1.3) * 0.2, y: y + Math.sin(i * 1.3) * 0.12, z: alto - 0.12 + (i % 2) * 0.1 })),
    // Frutos que brilham.
    ...repetir(6, (i) => colocar(torno([[0.02, 0], [0.034, 0.03], [0, 0.065]], LUZ, { lados: 5 }), { x: Math.cos(i * 1.05) * 0.3, y: y - 0.2, z: alto - 0.1 + (i % 3) * 0.1 })),
    ...repetir(largura * 2, (i) => colocar(modelo('grande', i % 2 ? 'samambaia' : 'arbusto', i % 3), { x: (i - largura + 0.5) * 0.46, y: fundo > 1 ? 0.45 + (i % 2) * 0.12 : 0.4, escala: 0.72 })),
    ...(largura >= 2 ? dosDois((l) => [...colocar(coluna(l < 0 ? 1.4 : 0.5), { x: l * (largura / 2 - 0.2), y: fundo - 0.25 }), ...cipo(l * (largura / 2 - 0.1), 0.35, 1.3, 0.5)]) : []),
    ...repetir(largura * 2, () => cipo(rng.entre(-1, 1) * (largura / 2 - 0.2), rng.entre(0.3, fundo - 0.15), 1.4, rng.entre(0.65, 1))),
  ];
}
