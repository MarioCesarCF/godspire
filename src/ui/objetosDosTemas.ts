/** Os objetos que só aparecem nas salas com tema, e as luzes presas nas paredes dos corredores de cada bioma. */
import type { Rng } from '../engine/rng';
import { bloco, CASCA, colocar, cone, DEITADO, ESCURO, face, FERRO, FOLHAGEM, LAVA, liso, liquido, manchado, OSSO, OSSO_VELHO, PANO, pedra, TABUA, TALO, torno, tubo, type Malha, type Material, type Vetor } from './malhas';
import { aceso, caveira, chama, cristal, disco, dosDois, espinho, plaquinha, repetir, estragoDeUma, estragosDaPilha } from './nichos/pecas';

const OURO = manchado('#d9a53a', 0.42, 4);
const PALHA = manchado('#b99648', 0.38, 6);
const LAPIDE = manchado('#7b8274', 0.22);
const GELO = [manchado('#b8dff0', 0.16, 2), manchado('#7fa9c4', 0.22)];
const MENIR = manchado('#737a6a', 0.22);
const MUSGO = manchado('#557a34', 0.42);
const COBRE = manchado('#b06a3c', 0.22);
const ACO = manchado('#7c8796', 0.16, 3);
const MADEIRA = manchado('#4a2f3a', 0.25);
const CAPAS = ['#8a3550', '#3f5aa0', '#4a8068', '#b08a42', '#6b4aa8'].map((c) => manchado(c, 0.18));
const CHIFRE = manchado('#5a4648', 0.25);
const MARMORE_CLARO = manchado('#e2dac4', 0.1);

export const GRANDES_DOS_TEMAS: Record<string, (rng: Rng) => Malha> = {
  ouro: (rng) => {
    const lado = Array.from({ length: 9 }, () => rng.entre(0.8, 1.12));
    return [
      ...torno([[0.24, 0], [0.19, 0.08], [0.1, 0.16], [0, 0.19]], OURO, { lados: 9, raio: (i) => lado[i] ?? 1 }),
      ...repetir(5, () => colocar(torno([[0.03, 0], [0.03, 0.012]], OURO, { lados: 6 }), { x: rng.entre(-0.3, 0.3), y: rng.entre(-0.28, -0.1) })),
      ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: 0.05, y: -0.12, z: 0.08, giro: 0.4 }),
    ];
  },
  palha: () => [
    ...torno([[0.22, 0], [0.21, 0.07], [0.12, 0.11], [0, 0.12]], PALHA, { lados: 10, raio: (i) => (i % 2 ? 0.9 : 1.08) }).map((f) => ({ ...f, pontos: f.pontos.map(([a, b, c]) => [a * 1.25, b, c] as const) })),
    ...colocar(torno([[0.09, 0], [0.1, 0.05], [0, 0.08]], PANO, { lados: 7 }), { x: -0.14, y: 0.02, z: 0.08 }),
  ],
  lapide: (rng) =>
    colocar(
      [
        ...colocar(bloco(0.36, 0.16, 0.06, LAPIDE, true), {}),
        ...colocar(torno([[0.15, 0], [0.15, 0.08]], LAPIDE, { lados: 12, voltas: 4 }), { y: 0.04, z: 0.38, tombo: DEITADO }),
        ...colocar(bloco(0.3, 0.08, 0.33, LAPIDE, true), { z: 0.05 }),
        plaquinha(0, 0.2, 0.03, 0.2, -0.043, ESCURO),
        plaquinha(0, 0.31, 0.12, 0.03, -0.044, ESCURO),
      ],
      { giro: rng.entre(-0.1, 0.1), tombo: rng.entre(-0.14, 0.04) },
    ),
  pilha_ossos: (rng) => [
    ...estragosDaPilha(rng, 6).flatMap((estrago, i) => {
      const [x, y, z] = ([[-0.15, 0, 0], [0, -0.03, 0], [0.15, 0.01, 0], [-0.07, 0.01, 0.12], [0.08, 0, 0.12], [0, 0, 0.24]] as const)[i]!;
      return colocar(caveira(i % 2 ? OSSO : OSSO_VELHO, estrago), { x, y, z, giro: rng.entre(-0.5, 0.5), escala: 1.05 });
    }),
    ...repetir(4, (i) => colocar(tubo([[-0.12, 0, 0.02], [0.12, 0, 0.02]], [0.022, 0.022], OSSO_VELHO, 5), { x: (i - 1.5) * 0.12, y: -0.17, giro: rng.entre(-1, 1) })),
  ],
  estalagmites: (rng) => repetir(5, (i) => colocar(cone([0.12, 0.08, 0.075, 0.06, 0.05][i]!, [0.72, 0.42, 0.34, 0.24, 0.18][i]! * rng.entre(0.85, 1.1), GELO[i % 2]!), { x: [0, 0.17, -0.16, 0.05, -0.08][i]!, y: [0.05, 0, 0.02, -0.17, -0.16][i]! })),
  cogumelo_grande: (rng) => {
    const um = (alto: number, cor: Material): Malha => [
      ...torno([[alto * 0.13, 0], [alto * 0.09, alto * 0.5], [alto * 0.1, alto * 0.76]], TALO, { lados: 7, voltas: 2 }),
      ...torno([[alto * 0.1, alto * 0.75], [alto * 0.48, alto * 0.69]], TALO, { lados: 10 }).slice(0, 10),
      ...colocar(torno([[alto * 0.5, 0], [alto * 0.45, alto * 0.16], [alto * 0.28, alto * 0.31], [0, alto * 0.38]], cor, { lados: 10, voltas: 3 }), { z: alto * 0.68 }),
    ];
    const [azul, roxo] = [manchado('#4f8f8a', 0.25), manchado('#7a5aa0', 0.25)];
    return [...um(rng.entre(0.5, 0.62), azul), ...colocar(um(0.28, roxo), { x: 0.2, y: -0.12 }), ...colocar(um(0.18, azul), { x: -0.18, y: -0.13 })];
  },
  menir: (rng) => [
    ...tubo([[0, 0, 0], [0.01, 0, 0.35], [-0.01, 0, 0.62], [0, 0, 0.7]], [0.15, 0.14, 0.11, 0.05], MENIR, 5),
    ...colocar(pedra(rng, 0.11, 0.05, MUSGO), { z: 0.66 }),
    ...colocar(pedra(rng, 0.11, 0.08, MUSGO), { x: 0.12, y: -0.08 }),
  ],
  maquina: () => [
    ...bloco(0.42, 0.3, 0.4, ACO, true),
    ...colocar(bloco(0.46, 0.34, 0.04, FERRO, true), { z: 0.4 }),
    ...colocar(disco(0.08, 0.03, COBRE, ESCURO, 9), { x: -0.09, y: -0.15, z: 0.27 }),
    ...[0.08, 0.14].flatMap((x) => colocar(bloco(0.03, 0.04, 0.1, COBRE), { x, y: -0.16, z: 0.2 })),
    ...tubo([[0.12, 0.05, 0.42], [0.12, 0.05, 0.62], [0.12, 0.28, 0.62]], [0.045, 0.045, 0.045], COBRE),
    ...tubo([[-0.1, 0.05, 0.42], [-0.1, 0.05, 0.56]], [0.07, 0.05], COBRE),
  ],
  estante: (rng) => [
    ...colocar(bloco(0.52, 0.03, 0.8, ESCURO), { y: 0.1 }),
    ...dosDois((l) => colocar(bloco(0.04, 0.22, 0.82, MADEIRA, true), { x: l * 0.26 })),
    ...[0.02, 0.28, 0.54, 0.8].flatMap((z) => colocar(bloco(0.54, 0.22, 0.03, MADEIRA, true), { z })),
    ...[0.05, 0.31, 0.57].flatMap((z) => repetir(8, (i) => (rng.chance(0.15) ? [] : [plaquinha((i - 3.5) * 0.058, z, 0.052, rng.entre(0.14, 0.2), -0.08, CAPAS[rng.inteiro(0, 4)]!)]))),
  ],
  espinhos_rubros: (rng) => repetir(5, (i) => colocar(espinho([0.62, 0.42, 0.38, 0.26, 0.2][i]!, CHIFRE), { x: [0, 0.16, -0.16, 0.08, -0.07][i]!, y: [0.08, 0.03, 0.04, -0.12, -0.13][i]!, giro: rng.entre(2.4, 3.8) })),
  jaula: (rng) => [
    ...torno([[0.2, 0], [0.2, 0.04]], FERRO, { lados: 8 }),
    ...repetir(8, (i) => {
      const [c, s] = [Math.cos(i * 0.785) * 0.18, Math.sin(i * 0.785) * 0.18];
      return tubo([[c, s, 0.03], [c, s, 0.42], [0, 0, 0.6]], [0.013, 0.013, 0.013], FERRO, 3);
    }),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { z: 0.04, giro: 0.3 }),
    ...colocar(tubo([[-0.1, 0, 0.05], [0.1, 0, 0.05]], [0.02, 0.02], OSSO_VELHO, 5), { y: -0.09, giro: 0.4 }),
  ],
  busto: () => [
    ...bloco(0.26, 0.26, 0.05, MARMORE_CLARO, true),
    ...colocar(bloco(0.19, 0.19, 0.36, MARMORE_CLARO, true), { z: 0.05 }),
    ...colocar(bloco(0.26, 0.26, 0.05, MARMORE_CLARO, true), { z: 0.41 }),
    ...colocar(torno([[0.09, 0], [0.13, 0.07], [0.05, 0.12], [0.05, 0.16], [0.075, 0.21], [0.065, 0.28], [0, 0.31]], MARMORE_CLARO, { lados: 9 }), { z: 0.46 }),
    ...colocar(torno([[0.076, 0], [0.076, 0.025]], OURO, { lados: 9 }), { z: 0.69 }),
  ],
  canteiro: (rng) => [
    ...bloco(0.5, 0.28, 0.16, MARMORE_CLARO, true),
    ...repetir(5, (i) => colocar(pedra(rng, 0.1, rng.entre(0.16, 0.28), FOLHAGEM), { x: (i - 2) * 0.09, y: rng.entre(-0.03, 0.03), z: 0.13 })),
    ...repetir(6, (i) => colocar(torno([[0.01, 0], [0.032, 0.02], [0, 0.034]], OURO, { lados: 5 }), { x: (i - 2.5) * 0.075, y: -0.09, z: 0.25 + ((i * 3) % 4) * 0.035 })),
  ],
};

/* Luzes da parede: a face dela é o plano y = 0, o lado de fora é -y e o pé do chão é z = 0. */

/** Rachadura acesa na pedra, com o que há por trás da parede. */
const rachadura = (mat: Material) => (rng: Rng): Malha => {
  const linha = (pontos: [number, number, number][]): Malha =>
    pontos.slice(1).map(([x, z, l], i) => {
      const [x0, z0, l0] = pontos[i] ?? [0, 0, 0];
      const quinas: Vetor[] = [[x0 - l0, -0.004, z0], [x0 + l0, -0.004, z0], [x + l, -0.004, z], [x - l, -0.004, z]];
      return face(quinas, quinas.map(([a, , c]) => [a * 32, -c * 32] as const), mat, [0, 9, 0]);
    });
  const x = rng.entre(-0.12, 0.12);
  return linha([[x + 0.1, 0.92, 0.004], [x + 0.03, 0.76, 0.022], [x + 0.1, 0.6, 0.03], [x - 0.03, 0.45, 0.04], [x + 0.02, 0.28, 0.026], [x - 0.08, 0.1, 0.004]])
    .concat(linha([[x + 0.08, 0.6, 0.018], [x + 0.2, 0.52, 0.014], [x + 0.27, 0.4, 0.003]]), linha([[x - 0.02, 0.45, 0.02], [x - 0.15, 0.4, 0.014], [x - 0.24, 0.27, 0.003]]));
};
const tocha = (fogo?: readonly [Material, Material]) => (): Malha => [
  ...colocar(bloco(0.1, 0.03, 0.14, FERRO), { y: -0.015, z: 0.46 }),
  ...tubo([[0, -0.03, 0.44], [0, -0.095, 0.66]], [0.022, 0.03], TABUA, 6),
  ...colocar(torno([[0.032, 0], [0.05, 0.05]], FERRO, { lados: 7, tampa: ESCURO }), { y: -0.09, z: 0.64 }),
  ...colocar(fogo ? chama(0.24, ...fogo) : chama(0.24), { y: -0.068, z: 0.67 }),
];
/** Um leque de cristais que nasce da pedra. */
const cristaisDaParede = (cores: readonly [string, string]) => (rng: Rng): Malha => {
  const mats = cores.map((c) => aceso(c, 0.18));
  const z = rng.entre(0.36, 0.46);
  return [0, 0.55, -0.6, 1.15, -1.2].flatMap((abre, i) =>
    colocar(cristal(0.055 - i * 0.004, (i === 0 ? 0.4 : 0.32 - i * 0.03) * rng.entre(0.9, 1.1), mats[i % 2]!), { y: -0.065, z, tombo: abre, giro: Math.PI / 2 }),
  );
};

export const LUZES_DA_PAREDE: Record<string, (rng: Rng) => Malha> = {
  veio: rachadura(LAVA),
  veio_rubro: rachadura(liquido(['#4a0a10', '#7a1218', '#b01c20', '#e23a30', '#ff9a7a'], 1, 0.8)),
  tocha: tocha(),
  tocha_verde: tocha([aceso('#3fc873', 0.25), liso('#d8ffd0', true)]),
  cristal_gelo: cristaisDaParede(['#a9ecff', '#5cb8f0']),
  cristal_lua: cristaisDaParede(['#e39bff', '#a767f0']),
  // Manchas de luz na pedra, como lodo aceso.
  liquen: (rng) => {
    const cores = [aceso('#6fd3c2', 0.3), aceso('#38a59c', 0.3)];
    const [cx, cz] = [rng.entre(-0.1, 0.1), rng.entre(0.35, 0.55)];
    return repetir(9, (i) => {
      const [a, longe] = [i * 2.4, i === 0 ? 0 : rng.entre(0.09, 0.26)];
      return colocar(torno([[i === 0 ? 0.1 : rng.entre(0.03, 0.07), 0], [0.02, 0.02]], cores[i % 2]!, { lados: 7 }), { x: cx + Math.cos(a) * longe, z: cz + Math.sin(a) * longe, tombo: DEITADO });
    });
  },
  // Orelhas-de-pau, em degraus, acesas por baixo.
  fungos: (rng) => {
    const [cima, luz] = [manchado('#8a7a4a', 0.3), aceso('#b9f27a', 0.2)];
    return repetir(5, (i) => {
      const r = rng.entre(0.09, 0.16);
      const meia = torno([[r * 0.8, 0], [r, 0.02]], luz, { lados: 10, tampa: cima }).concat(torno([[r, 0.02], [r * 0.7, 0.05], [0, 0.06]], cima, { lados: 10 }));
      // Só a metade de fora da parede.
      return colocar(meia.filter((f) => f.pontos.every((p) => p[1] <= 0.001)), { x: (i % 2 ? 0.1 : -0.08) + rng.entre(-0.04, 0.04), z: 0.22 + i * 0.13 });
    }).concat(colocar(tubo([[0, -0.03, 0.1], [0.03, -0.035, 0.5], [0, -0.03, 0.88]], [0.03, 0.035, 0.02], CASCA, 5), {}));
  },
  lampada: () => {
    const luz = aceso('#cfeaff', 0.08);
    return [
      ...colocar(bloco(0.16, 0.04, 0.24, FERRO, true), { y: -0.02, z: 0.52 }),
      ...colocar(torno([[0.02, 0], [0.05, 0.03], [0.05, 0.12], [0, 0.17]], luz, { lados: 8 }), { y: -0.08, z: 0.56 }),
      ...[0.57, 0.63, 0.69].flatMap((z) => colocar(torno([[0.066, 0], [0.066, 0.012]], COBRE, { lados: 8 }).slice(0, 8), { y: -0.08, z })),
      ...tubo([[0, -0.03, 0.76], [0, -0.03, 0.99]], [0.018, 0.018], COBRE, 5),
    ];
  },
  sol: () => {
    const luz = aceso('#ffe9a0', 0.1);
    return [
      ...colocar(disco(0.13, 0.03, OURO, luz, 12), { z: 0.62 }),
      ...repetir(12, (i) => {
        const [c, s] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)];
        const longe = i % 2 ? 0.2 : 0.25;
        return tubo([[c * 0.13, -0.03, 0.62 + s * 0.13], [c * longe, -0.03, 0.62 + s * longe]], [0.028, 0.004], OURO, 4);
      }),
    ];
  },
};
