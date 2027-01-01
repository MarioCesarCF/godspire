/** Cavernas dos Goblins: madeira roubada, ossos e fogo de tocha. */
import { bloco, colocar, cone, DEITADO, ESCURO, FERRO, liquido, manchado, OSSO, OSSO_VELHO, PANO, pedra, TABUA, torno, tubo, type Malha } from '../malhas';
import { modelo } from '../modelos';
import { caveira, chama, corrente, dosDois, encaixar, gruta, pedregulhos, piso, pira, repetir, vela, type Medidas, estragoDeUma, estragosDaPilha } from './pecas';

const ROCHA = manchado('#5b452f', 0.3);
const ROCHA_ESCURA = manchado('#3d2d20', 0.3, 5);
const PEDRAS = [ROCHA, ROCHA_ESCURA] as const;
const TERRA = manchado('#4a3725', 0.3, 2);
const OURO = manchado('#d9a53a', 0.42, 4);
const PALHA = manchado('#b99648', 0.38, 6);
const COBERTA = manchado('#7c3427', 0.22);
const CARNE = manchado('#9a4a3a', 0.25);
const SOPA = liquido(['#3c5a1e', '#5d8a2a', '#86b83a', '#b4dc58', '#e2f59a'], 1, 1.2);

const caverna = (m: Medidas): Malha => [...gruta(m, m.fundo > 1 ? 1.65 : 1.35, PEDRAS), ...piso(m.largura, m.fundo, 0, TERRA)];

export function trono_goblin(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const trono: Malha = [
    ...colocar(pedra(rng, 0.5, 0.2, ROCHA_ESCURA), { y: 0.05 }),
    // O encosto de tábuas desiguais, com a caveira no alto e as costelas de um bicho grande dos lados.
    ...[-0.2, -0.1, 0, 0.1, 0.2].flatMap((x, i) => colocar(bloco(0.095, 0.05, 0.62 + (i % 2) * 0.09 - Math.abs(x) * 0.4, TABUA, true), { x, y: 0.2, z: 0.17, giro: rng.entre(-0.06, 0.06) })),
    ...colocar(bloco(0.52, 0.36, 0.07, TABUA, true), { z: 0.36 }),
    ...colocar(bloco(0.46, 0.05, 0.2, TABUA, true), { y: -0.15, z: 0.17 }),
    ...dosDois((l) => [
      ...colocar(bloco(0.07, 0.36, 0.05, TABUA, true), { x: l * 0.27, z: 0.56 }),
      ...colocar(bloco(0.06, 0.06, 0.42, TABUA, true), { x: l * 0.27, y: -0.14, z: 0.16 }),
      ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: l * 0.27, y: -0.15, z: 0.6, escala: 0.8 }),
      ...[0.42, 0.6, 0.78].flatMap((z, i) => tubo([[l * 0.2, 0.2, z], [l * (0.42 - i * 0.03), 0.16, z + 0.05], [l * (0.5 - i * 0.03), 0.04, z + 0.2]], [0.028, 0.025, 0.004], OSSO_VELHO, 5)),
      ...tubo([[l * 0.12, 0.15, 0.98], [l * 0.32, 0.13, 1.04], [l * 0.42, 0.08, 1.28]], [0.045, 0.036, 0.004], OSSO),
    ]),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { y: 0.13, z: 0.84, escala: 1.9 }),
    ...estragosDaPilha(rng, 5).flatMap((estrago, i) => colocar(caveira(i % 2 ? OSSO : OSSO_VELHO, estrago), { x: (i - 2) * 0.2 + rng.entre(-0.04, 0.04), y: -0.42 + Math.abs(i - 2) * 0.05, z: 0.02, giro: rng.entre(-0.5, 0.5), escala: rng.entre(0.8, 1.1) })),
  ];
  return [
    ...caverna(m),
    ...encaixar(trono, m, { frente: fundo > 1 ? 0.3 : 0.1, folga: largura > 1 ? 0.4 : 0.1, alto: fundo > 1 ? 1.45 : 0.98 }),
    ...(largura >= 2 ? dosDois((l) => colocar(pira(0.46, FERRO), { x: l * (largura / 2 - 0.32), y: 0.4 })) : []),
    ...(largura >= 3 ? dosDois((l) => colocar(modelo('parede', 'estandarte'), { x: l * 0.82, y: fundo - 0.16, z: 0.08, escala: 1.15 })) : []),
  ];
}

export function saque(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const monte = (x: number, y: number, raio: number, alto: number): Malha => {
    const lado = Array.from({ length: 9 }, () => rng.entre(0.82, 1.1));
    return colocar(torno([[raio, 0], [raio * 0.8, alto * 0.45], [raio * 0.42, alto * 0.85], [0, alto]], OURO, { lados: 9, raio: (i) => lado[i] ?? 1 }), { x, y });
  };
  const espada = (x: number, y: number, tombo: number): Malha =>
    colocar([...bloco(0.045, 0.014, 0.5, FERRO, true), ...colocar(bloco(0.17, 0.03, 0.035, OURO), { z: 0.5 }), ...colocar(bloco(0.03, 0.03, 0.12, TABUA), { z: 0.53 })], { x, y, z: 0.12, tombo });
  const bau: Malha = [
    ...bloco(0.42, 0.28, 0.2, TABUA, true),
    ...[-0.14, 0.14].flatMap((x) => colocar(bloco(0.04, 0.29, 0.205, FERRO, true), { x })),
    ...monte(0, 0, 0.17, 0.1).map((f) => ({ ...f, pontos: f.pontos.map(([a, b, c]) => [a * 1.15, b * 0.75, c + 0.18] as const) })),
    // A tampa aberta, encostada para trás.
    ...colocar(bloco(0.42, 0.05, 0.24, TABUA, true), { y: 0.15, z: 0.2, tombo: -0.35 }),
  ];
  const y = Math.min(fundo - 0.4, 0.75);
  return [
    ...caverna(m),
    ...monte(0, y, Math.min(0.52, y - 0.05, largura * 0.42), fundo > 1 ? 0.46 : 0.34),
    ...espada(-0.08, y - 0.05, 0.22),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: 0.16, y: y - 0.22, z: 0.18 }),
    ...(largura >= 2
      ? [
          ...colocar(bau, { x: -0.62, y: 0.38, giro: 0.25 }),
          ...colocar(modelo('grande', 'barril'), { x: 0.68, y: 0.42, escala: 1.15 }),
          ...colocar(modelo('grande', 'caixa0', 1), { x: 0.6, y: fundo - 0.42, escala: 1.15 }),
        ]
      : []),
    ...(largura >= 3 ? [...monte(1.12, 0.45, 0.3, 0.24), ...monte(-1.12, Math.min(0.8, fundo - 0.4), 0.3, 0.3), ...espada(-1.1, Math.min(0.8, fundo - 0.4), -0.25), ...colocar(modelo('grande', 'vaso0'), { x: 1.15, y: fundo - 0.35, escala: 1.4 })] : []),
    ...dosDois((l) => colocar(vela(0.14, 0.035), { x: l * (largura / 2 - 0.2), y: 0.2 })),
  ];
}

export function cozinha(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const caldeirao: Malha = [
    ...repetir(5, (i) => colocar(torno([[0.045, 0], [0.04, 0.42]], TABUA, { lados: 6 }), { x: Math.sin(i * 1.26) * 0.2, y: -Math.cos(i * 1.26) * 0.2, z: 0.05, giro: i * 1.26, tombo: -DEITADO + 0.15 })),
    ...repetir(4, (i) => colocar(chama(0.26), { x: [-0.17, 0.02, 0.18, 0][i]!, y: [-0.05, -0.14, -0.03, 0.12][i]!, z: 0.04 })),
    ...colocar(torno([[0.14, 0], [0.27, 0.1], [0.31, 0.24], [0.27, 0.36], [0.3, 0.4]], FERRO, { lados: 12, voltas: 3, tampa: SOPA }), { z: 0.27 }),
    ...repetir(3, (i) => tubo([[Math.cos(i * 2.1 + 0.5) * 0.45, Math.sin(i * 2.1 + 0.5) * 0.36, 0], [0, 0, 1.12]], [0.028, 0.02], TABUA, 5)),
    ...colocar(corrente(1.08, 0.72, FERRO), {}),
    // Um osso de fora da sopa.
    ...tubo([[0.08, 0, 0.62], [0.17, -0.04, 0.84]], [0.024, 0.024], OSSO, 5),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: 0.18, y: -0.05, z: 0.8, escala: 0.55 }),
  ];
  const pendurado = (x: number, y: number): Malha => [
    ...colocar(corrente(1.3, 0.92, FERRO), { x, y }),
    ...colocar(torno([[0.03, 0], [0.1, 0.09], [0.085, 0.22], [0.03, 0.34]], CARNE, { lados: 7 }), { x, y, z: 0.6 }),
    ...tubo([[x, y, 0.62], [x, y, 0.5]], [0.02, 0.026], OSSO, 5),
  ];
  const mesa = (x: number, y: number): Malha =>
    colocar(
      [
        ...colocar(bloco(0.56, 0.3, 0.05, TABUA, true), { z: 0.32 }),
        ...dosDois((l) => colocar(bloco(0.06, 0.26, 0.32, TABUA, true), { x: l * 0.22 })),
        ...colocar(bloco(0.2, 0.012, 0.08, FERRO), { x: -0.1, y: -0.02, z: 0.4, giro: 0.4 }),
        ...colocar(torno([[0.04, 0], [0.085, 0.05]], TABUA, { lados: 8, tampa: SOPA }), { x: 0.15, z: 0.37 }),
        ...colocar(vela(0.13), { x: 0.03, y: 0.09, z: 0.37 }),
      ],
      { x, y },
    );
  return [
    ...caverna(m),
    ...encaixar(caldeirao, m, { frente: fundo > 1 ? 0.3 : 0.12, alto: fundo > 1 ? 1.2 : 0.98 }),
    ...(largura >= 2 ? [...mesa(-largura / 2 + 0.38, 0.32), ...pendurado(largura / 2 - 0.32, Math.min(0.55, fundo - 0.3)), ...colocar(modelo('grande', 'vaso0'), { x: largura / 2 - 0.28, y: 0.32, escala: 1.1 })] : []),
    ...(largura >= 3 ? [...pendurado(0.86, Math.min(0.7, fundo - 0.3)), ...colocar(modelo('grande', 'barril'), { x: -0.78, y: fundo - 0.35, escala: 1.15 })] : []),
    ...pedregulhos(rng, m, 3, OSSO_VELHO, 0.4),
  ];
}

export function dormitorio(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const cama = (): Malha => [
    ...torno([[0.27, 0], [0.25, 0.08], [0.14, 0.13], [0, 0.14]], PALHA, { lados: 10, raio: (i) => (i % 2 ? 0.92 : 1.06) }).map((f) => ({ ...f, pontos: f.pontos.map(([a, b, c]) => [a, b * 1.55, c] as const) })),
    ...colocar(torno([[0.22, 0], [0.19, 0.08], [0, 0.11]], COBERTA, { lados: 9 }), { y: -0.12, z: 0.06 }),
    ...colocar(torno([[0.1, 0], [0.11, 0.05], [0, 0.09]], PANO, { lados: 7 }), { y: 0.24, z: 0.1 }),
  ];
  // Uma rede entre duas estacas.
  const rede = (x: number, y: number): Malha => [
    ...dosDois((l) => tubo([[x + l * 0.42, y, 0], [x + l * 0.45, y, 0.86]], [0.035, 0.028], TABUA, 5)),
    ...tubo([[x - 0.43, y, 0.74], [x - 0.2, y, 0.5], [x + 0.2, y, 0.48], [x + 0.43, y, 0.74]], [0.015, 0.14, 0.14, 0.015], PANO, 7),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: x + 0.45, y, z: 0.84, escala: 0.8 }),
  ];
  const camas = largura === 1 ? [0] : largura === 2 ? [-0.6, 0.6] : [-1.1, 0, 1.1];
  return [
    ...caverna(m),
    ...camas.flatMap((x, i) => colocar(cama(), { x, y: fundo > 1 && i % 2 ? 0.75 : 0.52, giro: rng.entre(-0.25, 0.25), escala: fundo > 1 ? 1.12 : 0.88 })),
    ...(largura >= 2 && fundo > 1 ? rede(largura === 3 ? 0.1 : 0, fundo - 0.55) : []),
    ...(largura >= 2
      ? [...colocar(modelo('grande', 'caixa1'), { x: largura === 3 ? -0.55 : 0, y: 0.6, escala: 0.9 }), ...colocar(vela(0.17, 0.04), { x: largura === 3 ? 0.52 : 0.02, y: 0.3 })]
      : colocar(vela(0.15, 0.04), { x: 0.33, y: 0.18 })),
    ...dosDois((l) => colocar(cone(0.05, 0.3, ESCURO), { x: l * (largura / 2 - 0.16), y: fundo - 0.25, z: 1.2, tombo: Math.PI })),
  ];
}
