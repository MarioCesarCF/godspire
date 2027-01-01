/** O que a marca de cada andar espalha por ele. */
import type { Rng } from '../engine/rng';
import { bloco, colocar, cor, ESCURO, FOLHAGEM, grao, liquido, liso, manchado, material, monte, OSSO, OSSO_VELHO, pedra, TABUA, torno, tubo, vezes, type Malha, type Material } from './malhas';
import { aceso, caveira, caveiraDemoniaca, dosDois, plaquinha, repetir, type Estrago, estragosDaPilha } from './nichos/pecas';

const AGUA = { ...liquido(['#1d3c4c', '#28505f', '#356876', '#4c8794', '#9ccfd6'], 1, 0.8), aceso: false };
const PEDRA = manchado('#7a736a', 0.28);
const CORES_DA_FESTA = ['#d8483c', '#e8b23c', '#3f9a5c', '#4a78c8', '#b45cc0'].map((c) => manchado(c, 0.14));
const PETALAS = ['#e8d3f0', '#e88aa8', '#f0d25a', '#8ab4f0'].map((c) => manchado(c, 0.14));
/** Fios em leque, com as voltas da teia. */
const TEIA = material((x, y) => {
  const [r, a] = [Math.hypot(x, y), Math.atan2(y, x) / (Math.PI / 2)];
  const raio = Math.abs((a * 4) % 1 - 0.5) > 0.5 - 0.7 / Math.max(2, r);
  const volta = Math.abs((r + Math.cos(a * 8 * Math.PI) * 0.8) % 4) < 0.8;
  return r < 16 && (raio || volta) ? vezes(cor('#c9cdd2'), 0.75 + 0.3 * grao(x, y)) : null;
});

const flor = (rng: Rng, alto: number): Malha => [
  ...tubo([[0, 0, 0], [rng.entre(-0.02, 0.02), 0, alto]], [0.008, 0.008], FOLHAGEM, 3),
  ...colocar(torno([[0.012, 0], [0.042, 0.022], [0, 0.036]], PETALAS[rng.inteiro(0, 3)]!, { lados: 5 }), { z: alto - 0.01 }),
];

export const PEQUENOS_DAS_MARCAS: Record<string, (rng: Rng) => Malha> = {
  poca: (rng) => {
    const raios = Array.from({ length: 11 }, () => rng.entre(0.72, 1.15));
    return torno([[0.25, 0.004], [0.24, 0.008]], AGUA, { lados: 11, raio: (i) => raios[i] ?? 1 }).filter((f) => f.normal[2] > 0.5);
  },
  entulho: (rng) => [
    ...monte(rng, 6, 0.19, (i) => pedra(rng, i === 0 ? 0.13 : rng.entre(0.05, 0.1), i === 0 ? 0.16 : rng.entre(0.05, 0.1), PEDRA)),
    ...colocar(bloco(0.34, 0.05, 0.05, TABUA, true), { x: 0.03, y: -0.04, z: 0.1, giro: rng.entre(0, 3), tombo: 0.25 }),
  ],
  confete: (rng) => repetir(16, (i) => colocar(bloco(0.026, 0.02, 0.006, CORES_DA_FESTA[i % 5]!), { x: rng.entre(-0.26, 0.26), y: rng.entre(-0.26, 0.2), giro: rng.entre(0, 3) })),
  flores: (rng) => repetir(8, () => colocar(flor(rng, rng.entre(0.07, 0.17)), { x: rng.entre(-0.22, 0.22), y: rng.entre(-0.2, 0.16) })).concat(repetir(3, () => colocar(pedra(rng, 0.05, 0.045, FOLHAGEM), { x: rng.entre(-0.18, 0.18), y: rng.entre(-0.14, 0.14) }))),
};

/** Cinco caveiras cravadas na parede. */
const cranios = (cabeca: (osso: Material, estrago: Estrago) => Malha) => (rng: Rng): Malha =>
  estragosDaPilha(rng, 5).flatMap((estrago, i) => colocar(cabeca(i % 2 ? OSSO : OSSO_VELHO, estrago), { x: [0, -0.17, 0.17, -0.09, 0.09][i]!, y: -0.065, z: [0.42, 0.42, 0.42, 0.56, 0.56][i]! + rng.entre(-0.01, 0.01), giro: rng.entre(-0.3, 0.3), escala: 0.9 }).filter((f) => f.pontos.every((p) => p[1] < 0.005)));

export const DE_PAREDE_DAS_MARCAS: Record<string, (rng: Rng) => Malha> = {
  goteira: (rng) => {
    const x = rng.entre(-0.2, 0.2);
    return [plaquinha(x, 0.06, 0.1, 0.8, -0.006, manchado('#26343a', 0.2)), plaquinha(x + 0.01, 0.06, 0.035, 0.86, -0.012, { ...liquido(['#28505f', '#356876', '#4c8794', '#7fb4be', '#c4e8ec'], 0.5, -12), aceso: false })];
  },
  viga: (rng) => {
    const l = rng.chance(0.5) ? 1 : -1;
    return [...tubo([[l * 0.36, -0.075, 0.07], [l * -0.3, -0.06, 0.92]], [0.05, 0.05], TABUA, 4), ...colocar(pedra(rng, 0.06, 0.07, PEDRA), { x: l * 0.24, y: -0.075, z: 0.06 })];
  },
  teia_grande: (rng) => {
    const l = rng.chance(0.5) ? 1 : -1;
    // O canto da teia fica no alto, de um dos lados.
    const f = plaquinha(0, 0.3, 0.92, 0.68, -0.02, TEIA);
    return [{ ...f, uv: f.pontos.map(([x, , z]) => [((0.46 - x * l) / 0.92) * 15.9, ((0.98 - z) / 0.68) * 15.9] as const), doisLados: true }];
  },
  bandeirolas: () => [
    ...tubo([[-0.48, -0.03, 0.93], [-0.24, -0.04, 0.83], [0, -0.04, 0.8], [0.24, -0.04, 0.83], [0.48, -0.03, 0.93]], [0.008, 0.008, 0.008, 0.008, 0.008], ESCURO, 3),
    ...repetir(6, (i) => {
      const x = (i - 2.5) * 0.155;
      const z = 0.8 + x * x * 0.55;
      return [{ ...plaquinha(x, z - 0.15, 0.11, 0.15, -0.045, CORES_DA_FESTA[i % 5]!), pontos: [[x - 0.055, -0.045, z], [x + 0.055, -0.045, z], [x, -0.05, z - 0.16]], uv: [[0, 0], [4, 0], [2, 5]], doisLados: true }];
    }),
  ],
  hera: (rng) =>
    repetir(5, (i) => {
      const x = (i - 2) * 0.17 + rng.entre(-0.04, 0.04);
      const fim = rng.entre(0.2, 0.62);
      return [
        ...tubo([[x, -0.02, 0.97], [x + rng.entre(-0.05, 0.05), -0.03, (0.97 + fim) / 2], [x, -0.02, fim]], [0.018, 0.02, 0.008], FOLHAGEM, 4),
        ...repetir(4, (k) => colocar(pedra(rng, 0.036, 0.05, k === 2 ? PETALAS[i % 4]! : FOLHAGEM), { x: x + rng.entre(-0.04, 0.04), y: -0.045, z: fim + ((0.9 - fim) * k) / 4 })),
      ];
    }),
  cranios: cranios(caveira),
  cranios_demoniacos: cranios(caveiraDemoniaca),
};

export const DE_TETO_DAS_MARCAS: Record<string, (rng: Rng) => Malha> = {
  teia_do_teto: (rng) => [
    ...repetir(5, () => {
      const [x, y] = [rng.entre(-0.3, 0.3), rng.entre(-0.1, 0.25)];
      return tubo([[x, y, 1], [x * 0.7, y * 0.8, rng.entre(0.62, 0.85)]], [0.012, 0.004], liso('#b9bec4'), 3);
    }),
    // O casulo, com o que a aranha guardou.
    ...colocar(torno([[0, 0], [0.055, 0.06], [0.06, 0.14], [0.02, 0.23]], manchado('#c4c8cc', 0.16), { lados: 6 }), { x: rng.entre(-0.1, 0.1), y: 0.05, z: 0.6 }),
    ...tubo([[0, 0.05, 0.82], [0, 0.05, 1]], [0.008, 0.008], liso('#b9bec4'), 3),
  ],
  lanterna: (rng) => {
    const papel = aceso(['#ff8a5a', '#ffd06a', '#ff6a7a'][rng.inteiro(0, 2)]!, 0.14);
    return [
      ...tubo([[0, 0, 0.82], [0, 0, 1]], [0.008, 0.008], ESCURO, 3),
      ...colocar(torno([[0.05, 0], [0.095, 0.05], [0.095, 0.12], [0.05, 0.17]], papel, { lados: 8, voltas: 1 }), { z: 0.64 }),
      ...[0.625, 0.81].flatMap((z) => colocar(torno([[0.052, 0], [0.052, 0.02]], ESCURO, { lados: 8 }), { z })),
      ...dosDois((l) => tubo([[l * 0.015, 0, 0.63], [l * 0.02, 0, 0.53]], [0.008, 0.003], CORES_DA_FESTA[0]!, 3)),
    ];
  },
};
