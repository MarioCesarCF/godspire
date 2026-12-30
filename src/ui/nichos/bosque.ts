/** Bosque Sombrio: casca, musgo e luz de fungo. */
import { bloco, CASCA, colocar, ESCURO, FOLHAGEM, liquido, manchado, pedra, TALO, torno, tubo, type Malha, type Material, type Vetor } from '../malhas';
import { modelo } from '../modelos';
import { aceso, BAIXO, beirada, cascata, dosDois, encaixar, galho, gruta, piso, plaquinha, repetir, type Medidas } from './pecas';

const TERRA = manchado('#46492a', 0.35);
const RAIZ = manchado('#4a3a28', 0.32);
const VERDE = manchado('#3a4a28', 0.35, 4);
const PEDRAS = [RAIZ, VERDE] as const;
const PEDRA = manchado('#737a6a', 0.22);
const MUSGO = manchado('#557a34', 0.42);
const LUZ = aceso('#b9f27a', 0.2);
const LUZ_FRIA = aceso('#7ff0c8', 0.2);
const TONS = ['#205a52', '#2c7a66', '#46a882', '#86dcae', '#e6ffe0'] as const;
const AGUA = liquido(TONS, 1, 1);
const QUEDA = liquido(TONS, 0.5, -18);

const toca = (m: Medidas): Malha => [
  ...gruta(m, m.fundo > 1 ? 1.7 : 1.35, PEDRAS),
  ...piso(m.largura, m.fundo, 0, TERRA),
  // Raízes que descem pelas laterais.
  ...dosDois((l) => repetir(Math.ceil(m.fundo * 1.5), (i) => galho(m.rng, [l * (m.largura / 2 - 0.2), 0.25 + i * 0.5, 1.2], [l * (m.largura / 2 - 0.3), 0.2 + i * 0.45, 0], 0.06, CASCA, 0.05))),
];
const cogumelo = (alto: number, chapeu: Material, r = alto * 0.5): Malha => [
  ...torno([[alto * 0.13, 0], [alto * 0.09, alto * 0.45], [alto * 0.1, alto * 0.78]], TALO, { lados: 8, voltas: 2 }),
  // Por baixo do chapéu, as lâminas acesas.
  ...torno([[alto * 0.1, alto * 0.76], [r * 0.97, alto * 0.7]], LUZ_FRIA, { lados: 11 }).slice(0, 11),
  ...colocar(torno([[r, 0], [r * 0.93, r * 0.3], [r * 0.6, r * 0.62], [0, r * 0.76]], chapeu, { lados: 11, voltas: 3 }), { z: alto * 0.7 }),
];
const CHAPEUS = [manchado('#4f8f8a', 0.25), manchado('#7a5aa0', 0.25), manchado('#5b9a5a', 0.28)];

export function arvore_rosto(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const arvore: Malha = [
    ...torno([[0.52, 0], [0.4, 0.2], [0.36, 0.6], [0.4, 0.95], [0.5, 1.2]], CASCA, { lados: 12, voltas: 5, raio: (i) => (i % 3 === 0 ? 1.1 : i % 3 === 1 ? 0.94 : 1) }),
    // O rosto: olhos fundos e acesos, nariz de nó e a boca rasgada.
    ...dosDois((l) => [
      ...colocar(bloco(0.17, 0.06, 0.13, ESCURO), { x: l * 0.15, y: -0.34, z: 0.67, giro: l * 0.3 }),
      ...colocar(bloco(0.09, 0.03, 0.055, LUZ), { x: l * 0.145, y: -0.385, z: 0.7, giro: l * 0.3 }),
      ...tubo([[l * 0.03, -0.42, 0.78], [l * 0.16, -0.4, 0.86], [l * 0.29, -0.28, 0.93]], [0.045, 0.05, 0.02], CASCA, 5),
      ...galho(rng, [l * 0.35, 0, 0.95], [l * 0.85, -0.1, 1.28], 0.12, CASCA, 0.06),
    ]),
    ...tubo([[0, -0.36, 0.72], [0, -0.46, 0.58], [0, -0.38, 0.5]], [0.04, 0.065, 0.03], CASCA, 6),
    ...[-0.16, -0.08, 0, 0.08, 0.16].map((x, i) => plaquinha(x, 0.3 - (i % 2) * 0.03, 0.082, 0.13 + (i % 2) * 0.05 - Math.abs(x) * 0.4, -0.415 + Math.abs(x) * 0.25, i === 2 ? LUZ : aceso('#6f9a34', 0.3))),
    ...repetir(7, (i) => {
      const a = Math.PI + (i / 6) * Math.PI;
      return galho(rng, [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.14], [Math.cos(a) * 0.8, Math.sin(a) * 0.62, 0], 0.09, CASCA, 0.04);
    }),
  ];
  return [
    ...toca(m),
    ...encaixar(arvore, m, { frente: 0.1, alto: fundo > 1 ? 1.4 : 1.15, folga: 0.06 }),
    ...(largura >= 2 ? dosDois((l) => [...colocar(cogumelo(0.38, CHAPEUS[0]!), { x: l * (largura / 2 - 0.3), y: 0.3 }), ...colocar(cogumelo(0.2, CHAPEUS[2]!), { x: l * (largura / 2 - 0.55), y: 0.22 })]) : []),
    ...(largura >= 3 ? dosDois((l) => colocar(modelo('grande', 'samambaia', l > 0 ? 1 : 2), { x: l * 1.15, y: Math.min(0.7, fundo - 0.45), escala: 1 })) : []),
  ];
}

export function cogumelos_gigantes(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = fundo > 1 ? 0.95 : 0.52;
  const maior = fundo > 1 ? 1.25 : 0.9;
  return [
    ...toca(m),
    ...colocar(cogumelo(maior, CHAPEUS[1]!, Math.min(0.62, largura * 0.4, y - 0.1, fundo - y - 0.06)), { y }),
    ...(largura >= 2
      ? [
          ...colocar(cogumelo(maior * 0.66, CHAPEUS[0]!, 0.3), { x: -largura * 0.3, y: y * 0.75 }),
          ...colocar(cogumelo(maior * 0.52, CHAPEUS[2]!, 0.27), { x: largura * 0.3, y: y * 0.7 }),
        ]
      : []),
    ...(largura >= 3 ? [...colocar(cogumelo(maior * 0.8, CHAPEUS[2]!, 0.36), { x: 1, y: Math.min(y + 0.4, fundo - 0.42) }), ...colocar(cogumelo(0.4, CHAPEUS[1]!), { x: -1.2, y: 0.32 })] : []),
    ...repetir(largura * 4, (i) => colocar(cogumelo(rng.entre(0.1, 0.24), CHAPEUS[i % 3]!), { x: (i / (largura * 4 - 1) - 0.5) * (largura - 0.45), y: rng.entre(0.17, 0.32) })),
  ];
}

export function menires(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const RUNAS: Vetor[][] = [[[0, 0, 0], [0, 0, 0.16], [0.05, 0, 0.1]], [[-0.04, 0, 0], [0, 0, 0.15], [0.04, 0, 0]], [[-0.04, 0, 0.15], [0.04, 0, 0.08], [-0.04, 0, 0]]];
  const menir = (alto: number, i: number): Malha => [
    ...tubo([[0, 0, -0.03], [0.01, 0, alto * 0.5], [-0.01, 0, alto * 0.92], [0, 0, alto]], [0.17, 0.155, 0.12, 0.05], PEDRA, 5),
    ...[0.3, 0.55].flatMap((t, j) => colocar(tubo(RUNAS[(i + j) % 3]!, [0.012, 0.012, 0.012], LUZ, 4), { y: -0.158 + t * 0.015, z: alto * t })),
    ...colocar(pedra(rng, 0.12, 0.05, MUSGO), { z: alto - 0.05 }),
    ...colocar(pedra(rng, 0.13, 0.08, MUSGO), { x: 0.13, y: -0.08 }),
  ];
  // Em arco: os do meio, mais altos, ficam no fundo.
  const quantos = largura * 2 + (largura > 1 ? 1 : 0);
  const longe = Math.min(fundo - 0.3, 1.5);
  return [
    ...toca(m),
    ...repetir(quantos, (i) => {
      const t = quantos === 1 ? 0 : (i / (quantos - 1)) * 2 - 1;
      return colocar(menir((fundo > 1 ? 0.75 : 0.55) + (1 - Math.abs(t)) * (fundo > 1 ? 0.5 : 0.3), i), { x: t * (largura / 2 - 0.27), y: 0.35 + (longe - 0.35) * Math.sqrt(Math.max(0, 1 - t * t)), giro: t * 0.4 });
    }),
    // A pedra deitada no meio do círculo.
    ...(fundo > 1 && largura > 1
      ? colocar([...bloco(0.55, 0.32, 0.09, PEDRA, true), ...colocar(bloco(0.4, 0.2, 0.012, LUZ), { z: 0.09 }), ...dosDois((l) => colocar(pedra(rng, 0.12, 0.2, PEDRA), { x: l * 0.18 }))].map((f) => ({ ...f, pontos: f.pontos.map(([a, b, c]) => [a, b, c + 0.05] as const) })), { y: 0.6 })
      : []),
    ...repetir(largura * 2, (i) => colocar(modelo('grande', 'samambaia', i % 3), { x: (i - largura + 0.5) * 0.45, y: 0.4, escala: 0.45 })),
  ];
}

export function nascente(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const quedas = largura === 3 ? [-0.75, 0.55] : [0];
  return [
    ...gruta(m, 1.7, PEDRAS),
    ...piso(largura, fundo, BAIXO + 0.02, AGUA),
    ...beirada(m, [PEDRA, MUSGO]),
    // A água salta de pedra em pedra.
    ...quedas.flatMap((x) => [
      ...cascata(rng, x, fundo - 0.16, Math.min(0.44, largura * 0.4), 1.6, QUEDA),
      ...dosDois((l) => repetir(3, (i) => colocar(pedra(rng, rng.entre(0.12, 0.17), rng.entre(0.2, 0.3), i % 2 ? MUSGO : PEDRA), { x: Math.max(-largura / 2 + 0.24, Math.min(largura / 2 - 0.24, x + l * 0.34)), y: fundo - 0.24 - i * 0.03, z: BAIXO + i * 0.24 }))),
    ]),
    ...dosDois((l) => [
      ...colocar(modelo('grande', 'samambaia', l > 0 ? 0 : 1), { x: l * (largura / 2 - 0.36), y: 0.46, z: -0.04, escala: 0.8 }),
      ...repetir(Math.ceil(fundo), (i) => colocar(pedra(rng, 0.14, rng.entre(0.2, 0.45), i % 2 ? PEDRA : MUSGO), { x: l * (largura / 2 - 0.2), y: 0.6 + i * 0.6 > fundo - 0.2 ? fundo - 0.25 : 0.6 + i * 0.6, z: BAIXO })),
      ...colocar(cogumelo(0.2, CHAPEUS[0]!), { x: l * (largura / 2 - 0.16), y: 0.17 }),
    ]),
    ...repetir(largura * 3, () => colocar(torno([[0.07, 0], [0.065, 0.012]], FOLHAGEM, { lados: 7 }), { x: rng.entre(-1, 1) * (largura / 2 - 0.35), y: rng.entre(0.28, Math.max(0.32, fundo - 0.6)), z: BAIXO + 0.03 })),
  ];
}
