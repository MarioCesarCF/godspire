/** Reino dos Deuses: mármore, ouro e céu. */
import { bloco, colocar, cone, face, FOLHAGEM, liquido, liso, manchado, MARMORE, pedra, torno, tubo, type Malha } from '../malhas';
import { modelo } from '../modelos';
import { aceso, anel, BAIXO, degraus, disco, dosDois, encaixar, pira, piso, repetir, salao, tijolos, type Medidas } from './pecas';

const PAREDE = tijolos('#b9ab8a', 16, 16, 0.65);
const TETO = manchado('#9c8f72', 0.16);
const LAJE = tijolos('#d3c8ac', 16, 16, 0.7);
const PEDRA = manchado('#e2dac4', 0.1);
const PEDRA_ESCURA = manchado('#b5a98c', 0.14, 3);
const OURO = manchado('#d8a93c', 0.24, 2);
const LUZ = aceso('#ffe9a0', 0.12);
const AZUL = manchado('#2f56a0', 0.18);
const TONS = ['#c08a24', '#dca63a', '#f0c458', '#ffe28c', '#fffbe0'] as const;
const NECTAR = liquido(TONS, 1, 1);
const QUEDA = liquido(TONS, 0.5, -16);
/** Do horizonte para cima. */
const CEU = ['#f6dcae', '#ecd8bc', '#c9d3d8', '#a3c0dc', '#83acd8', '#6b98d0'].map((c) => liso(c, true));
const NUVEM = aceso('#fbf4e6', 0.05);

const ceu = ({ largura, fundo, rng }: Medidas, alto: number): Malha => {
  const [meia, y] = [largura / 2 - 0.03, fundo - 0.05];
  const faixa = (x0: number, x1: number, z0: number, z1: number, mat: (typeof CEU)[number], ondeY: number) =>
    face([[x0, ondeY, z0], [x1, ondeY, z0], [x1, ondeY, z1], [x0, ondeY, z1]], [[0, 0], [(x1 - x0) * 32, 0], [(x1 - x0) * 32, (z1 - z0) * 32], [0, (z1 - z0) * 32]], mat, [0, 99, 0]);
  return [
    ...CEU.map((mat, i) => faixa(-meia, meia, BAIXO + (i * (alto - BAIXO)) / CEU.length, BAIXO + ((i + 1) * (alto - BAIXO)) / CEU.length, mat, y)),
    // Nuvens: três faixas empilhadas, a do meio mais comprida.
    ...repetir(largura + 1, (i) => {
      const [x, z] = [(((i + 0.5) / (largura + 1)) * 2 - 1) * (meia - 0.25), rng.entre(0.25, alto - 0.35)];
      const w = rng.entre(0.14, 0.24);
      const dentro = (v: number): number => Math.max(-meia, Math.min(meia, v));
      return [[0.8, 0], [1, 0.045], [0.5, 0.09]].map(([f = 1, dz = 0]) => faixa(dentro(x - w * f), dentro(x + w * f), z + dz, z + dz + 0.046, NUVEM, y - 0.01));
    }),
  ];
};
/** Aberto para o céu no fundo. */
const varanda = (m: Medidas): Malha => {
  const alto = m.fundo > 1 ? 1.65 : 1.35;
  return [...salao(m, alto, PAREDE, TETO), ...piso(m.largura, m.fundo, 0, LAJE), ...ceu(m, alto)];
};
const coluna = (alto: number, raio = 0.1): Malha => [
  ...bloco(raio * 2.8, raio * 2.8, 0.07, PEDRA, true),
  ...colocar(torno([[raio * 1.2, 0], [raio, 0.05], [raio * 0.88, alto - 0.21]], MARMORE, { lados: 10, voltas: 3 }), { z: 0.07 }),
  ...colocar(torno([[raio * 0.9, 0], [raio * 1.35, 0.07]], OURO, { lados: 10 }), { z: alto - 0.14 }),
  ...colocar(bloco(raio * 2.9, raio * 2.9, 0.07, PEDRA, true), { z: alto - 0.07 }),
];
const balaustrada = (largo: number, y: number): Malha => [
  ...colocar(bloco(largo, 0.12, 0.05, PEDRA, true), { y }),
  ...colocar(bloco(largo, 0.13, 0.06, PEDRA, true), { y, z: 0.36 }),
  ...repetir(Math.round(largo / 0.17), (i) => colocar(torno([[0.035, 0], [0.055, 0.09], [0.028, 0.2], [0.04, 0.31]], PEDRA, { lados: 6, voltas: 1 }), { x: ((i + 0.5) / Math.round(largo / 0.17) - 0.5) * largo, y, z: 0.05 })),
];

export function trono_sol(m: Medidas): Malha {
  const { largura, fundo } = m;
  const r = Math.min(0.36, largura / 2 - 0.2);
  const trono: Malha = [
    ...degraus(3, 1.4, 1, PEDRA, 0.07),
    ...colocar(bloco(0.5, 0.36, 0.2, PEDRA, true), { y: 0.62, z: 0.21 }),
    ...colocar(bloco(0.4, 0.33, 0.04, AZUL, true), { y: 0.6, z: 0.41 }),
    ...colocar(bloco(0.5, 0.09, 0.62, PEDRA, true), { y: 0.8, z: 0.21 }),
    ...colocar(bloco(0.36, 0.02, 0.3, AZUL, true), { y: 0.75, z: 0.45 }),
    ...dosDois((l) => [...colocar(bloco(0.08, 0.36, 0.22, OURO, true), { x: l * 0.27, y: 0.62, z: 0.36 }), ...colocar(torno([[0.05, 0], [0.065, 0.05], [0, 0.11]], OURO, { lados: 7 }), { x: l * 0.24, y: 0.8, z: 0.83 })]),
    // O sol por trás do encosto.
    ...colocar(disco(r, 0.03, OURO, LUZ, 16), { y: 0.93, z: 0.92 }),
    ...colocar(anel(r, 0.03, OURO, 16), { y: 0.89, z: 0.92 }),
    ...repetir(14, (i) => {
      const [c, s] = [Math.cos((i / 14) * 2 * Math.PI), Math.sin((i / 14) * 2 * Math.PI)];
      const longe = r + (i % 2 ? 0.14 : 0.24);
      return tubo([[c * (r + 0.02), 0.91, 0.92 + s * (r + 0.02)], [c * longe, 0.91, 0.92 + s * longe]], [0.05, 0.004], OURO, 4);
    }),
    // O tapete, pelos degraus abaixo.
    ...repetir(3, (i) => colocar(bloco(0.34, 0.17, 0.075, AZUL, true), { y: 0.07 + i * 0.08, z: i * 0.07 })),
  ];
  return [
    ...varanda(m),
    ...encaixar(trono, m, { frente: fundo > 1 ? 0.3 : 0.06, alto: fundo > 1 ? 1.58 : 1.12, folga: largura > 1 ? 0.3 : 0.06 }),
    ...(largura >= 2 ? dosDois((l) => [...colocar(coluna(1.62), { x: l * (largura / 2 - 0.17), y: Math.min(0.9, fundo - 0.2) }), ...colocar(pira(0.42, OURO), { x: l * (largura / 2 - 0.28), y: 0.3 })]) : []),
  ];
}

export function jardim_suspenso(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const FOLHA_DE_OURO = manchado('#c9b03e', 0.4);
  const TRONCO = manchado('#cbbd9c', 0.2);
  const y = fundo > 1 ? 0.95 : 0.5;
  const alto = fundo > 1 ? 1.05 : 0.74;
  const flor = (x: number, ondeY: number, z: number, mat = LUZ): Malha => colocar(torno([[0.012, 0], [0.045, 0.03], [0, 0.045]], mat, { lados: 5 }), { x, y: ondeY, z });
  return [
    ...varanda(m),
    ...balaustrada(largura - 0.1, fundo - 0.16),
    // A árvore dourada num canteiro redondo.
    ...colocar(torno([[0.32, 0], [0.34, 0.14], [0.29, 0.14]], PEDRA, { lados: 12, voltas: 5, tampa: FOLHAGEM }), { y: y - 0.02 }),
    ...tubo([[0, y, 0.1], [0.04, y, alto * 0.45], [-0.02, y, alto * 0.85]], [0.07, 0.05, 0.035], TRONCO, 6),
    ...repetir(6, (i) => colocar(pedra(rng, i === 5 ? 0.24 : 0.2, 0.26, FOLHA_DE_OURO), { x: i === 5 ? 0 : Math.cos(i * 1.26) * 0.2, y: y + (i === 5 ? 0 : Math.sin(i * 1.26) * 0.13), z: alto - 0.2 + (i === 5 ? 0.18 : 0) })),
    ...repetir(6, (i) => flor(Math.cos(i * 1.05) * 0.27, y - 0.2, 0.17 + (i % 2) * 0.03)),
    ...(largura >= 2
      ? dosDois((l) => {
          const x = l * (largura / 2 - 0.34);
          return [
            ...colocar(bloco(0.46, 0.28, 0.16, PEDRA, true), { x, y: 0.34 }),
            ...colocar(modelo('grande', 'arbusto', l > 0 ? 0 : 1), { x, y: 0.34, z: 0.14, escala: 0.85 }),
            ...repetir(5, (i) => flor(x + (i - 2) * 0.08, 0.2, 0.24 + ((i * 3) % 4) * 0.05, i % 2 ? LUZ : NUVEM)),
          ];
        })
      : []),
    // Vasos pendurados, com ramos que caem.
    ...repetir(largura, (i) => {
      const x = (i - (largura - 1) / 2) * 0.95 + (largura === 1 ? 0.28 : 0.2);
      const z = 1.02;
      return [
        ...tubo([[x, 0.42, 1.5], [x, 0.42, z + 0.1]], [0.008, 0.008], OURO, 3),
        ...colocar(torno([[0.04, 0], [0.1, 0.08], [0.09, 0.11]], OURO, { lados: 8, tampa: FOLHAGEM }), { x, y: 0.42, z }),
        ...repetir(4, (k) => tubo([[x + Math.cos(k * 1.6) * 0.08, 0.42 + Math.sin(k * 1.6) * 0.08, z + 0.1], [x + Math.cos(k * 1.6) * 0.14, 0.42 + Math.sin(k * 1.6) * 0.14, z], [x + Math.cos(k * 1.6) * 0.13, 0.42 + Math.sin(k * 1.6) * 0.13, z - rng.entre(0.12, 0.26)]], [0.02, 0.025, 0.006], FOLHAGEM, 4)),
      ];
    }),
  ];
}

export function estatuas(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const guardiao = (espada: boolean): Malha => [
    ...bloco(0.44, 0.4, 0.16, PEDRA_ESCURA, true),
    ...colocar(bloco(0.36, 0.33, 0.04, OURO, true), { z: 0.16 }),
    ...colocar(torno([[0.16, 0], [0.13, 0.22], [0.1, 0.42], [0.15, 0.6], [0.07, 0.68]], PEDRA, { lados: 9, voltas: 3, raio: (i) => (i % 2 ? 0.92 : 1.05) }), { z: 0.2 }),
    ...colocar(torno([[0.06, 0], [0.085, 0.07], [0.07, 0.15], [0, 0.18]], PEDRA, { lados: 8 }), { z: 0.86 }),
    ...colocar(anel(0.13, 0.014, LUZ, 12), { y: 0.05, z: 0.99 }),
    ...dosDois((l) => [
      // As asas, em três penas compridas.
      ...[0, 1, 2].flatMap((i) => tubo([[l * 0.08, 0.1, 0.74], [l * (0.26 + i * 0.05), 0.13, 1.02 - i * 0.12], [l * (0.42 + i * 0.01), 0.14, 0.78 - i * 0.2]], [0.045, 0.06, 0.006], PEDRA, 4)),
      ...tubo([[l * 0.13, 0, 0.76], [l * 0.18, -0.08, 0.6], [l * 0.03, -0.17, 0.58]], [0.045, 0.042, 0.032], PEDRA, 5),
    ]),
    ...(espada
      ? [...colocar(bloco(0.05, 0.02, 0.38, OURO, true), { y: -0.18, z: 0.21 }), ...colocar(bloco(0.16, 0.03, 0.03, OURO), { y: -0.18, z: 0.58 }), ...colocar(bloco(0.03, 0.03, 0.09, OURO), { y: -0.18, z: 0.61 })]
      : colocar(torno([[0.02, 0], [0.09, 0.07], [0.08, 0.1]], OURO, { lados: 8, tampa: LUZ }), { y: -0.18, z: 0.57 })),
  ];
  const lugares = largura === 1 ? [0] : largura === 2 ? [-0.5, 0.5] : [-0.98, 0, 0.98];
  const so = { ...m, largura: 1, fundo: Math.min(fundo, 1.7) };
  const comeca = rng.inteiro(0, 1);
  return [
    ...varanda(m),
    ...lugares.flatMap((x, i) => colocar(encaixar(guardiao((i + comeca) % 2 === 0), so, { frente: fundo > 1 ? 0.45 + (i === 1 && largura === 3 ? 0.25 : 0) : 0.2, alto: fundo > 1 ? 1.38 : 0.99, folga: 0.05 }), { x })),
    ...lugares.slice(1).flatMap((x, i) => colocar(coluna(1.6, 0.085), { x: (x + lugares[i]!) / 2, y: fundo - 0.22 })),
    ...(largura >= 2 ? dosDois((l) => colocar(coluna(1.6, 0.085), { x: l * (largura / 2 - 0.14), y: fundo - 0.22 })) : []),
  ];
}

export function fonte_dourada(m: Medidas): Malha {
  const { largura, fundo } = m;
  const fonte: Malha = [
    ...bloco(1.5, 0.9, 0.05, PEDRA_ESCURA, true),
    ...colocar(bloco(1.42, 0.8, 0.012, NECTAR), { z: 0.13 }),
    ...colocar(bloco(1.5, 0.08, 0.19, PEDRA, true), { y: -0.41 }),
    ...dosDois((l) => colocar(bloco(0.08, 0.9, 0.19, PEDRA, true), { x: l * 0.71 })),
    ...colocar(torno([[0.16, 0], [0.09, 0.12], [0.1, 0.34], [0.36, 0.47], [0.34, 0.51]], OURO, { lados: 12, voltas: 4, tampa: NECTAR }), { y: 0.05, z: 0.12 }),
    ...colocar(torno([[0.06, 0], [0.05, 0.15], [0.19, 0.24], [0.18, 0.27]], OURO, { lados: 10, voltas: 3, tampa: NECTAR }), { y: 0.05, z: 0.62 }),
    ...colocar(cone(0.04, 0.26, NECTAR), { y: 0.05, z: 0.87 }),
    ...repetir(8, (i) => {
      const [c, s] = [Math.cos(i * 0.785 + 0.39), Math.sin(i * 0.785 + 0.39)];
      return [...tubo([[c * 0.35, 0.05 + s * 0.35, 0.61], [c * 0.43, 0.05 + s * 0.39, 0.45], [c * 0.46, 0.05 + s * 0.4, 0.14]], [0.014, 0.022, 0.034], QUEDA, 4), ...tubo([[c * 0.18, 0.05 + s * 0.18, 0.87], [c * 0.24, 0.05 + s * 0.24, 0.78], [c * 0.25, 0.05 + s * 0.25, 0.63]], [0.01, 0.014, 0.02], QUEDA, 4)];
    }),
  ];
  return [
    ...varanda(m),
    ...encaixar(fonte, m, { frente: fundo > 1 ? 0.35 : 0.08, alto: fundo > 1 ? 1.4 : 0.98, folga: 0.06, maior: 1.25 }),
    ...(largura >= 2 ? dosDois((l) => colocar(coluna(1.6), { x: l * (largura / 2 - 0.17), y: Math.min(1.5, fundo - 0.2) })) : []),
    ...(largura >= 3 ? dosDois((l) => [...colocar(torno([[0.09, 0], [0.16, 0.14], [0.13, 0.28], [0.17, 0.33]], PEDRA, { lados: 9, voltas: 3, tampa: FOLHAGEM }), { x: l * 1.2, y: 0.32 }), ...colocar(modelo('grande', 'samambaia', l > 0 ? 0 : 1), { x: l * 1.2, y: 0.42, z: 0.3, escala: 0.65 })]) : []),
    ...(fundo > 1 ? balaustrada(largura - 0.1, fundo - 0.16) : []),
  ];
}
