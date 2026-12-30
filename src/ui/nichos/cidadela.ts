/** Cidadela Mecânica: chapa, cobre e eletricidade. */
import { bloco, colocar, ESCURO, FERRO, manchado, material, cor, grao, liso, torno, tubo, vezes, type Malha, type Vetor } from '../malhas';
import { modelo } from '../modelos';
import { aceso, anel, corrente, degraus, disco, dosDois, encaixar, engrenagem, piso, plaquinha, repetir, salao, type Medidas } from './pecas';

/** Chapa com rebites nas quinas. */
const CHAPA = material((x, y) => {
  const borda = Math.min(x, y, 15 - x, 15 - y);
  const rebite = (x === 2 || x === 13) && (y === 2 || y === 13);
  return vezes(cor('#4c5868'), (borda === 0 ? 0.5 : rebite ? 1.6 : borda === 1 ? 1.15 : 0.9) * (0.9 + 0.2 * grao(x, y)));
});
const TETO = manchado('#2c3440', 0.2);
const GRADE = material((x, y) => vezes(cor('#4a525e'), (x % 4 === 0 || y % 4 === 0 ? 1.15 : 0.45) * (0.9 + 0.2 * grao(x, y))));
const COBRE = manchado('#b06a3c', 0.22);
const LATAO = manchado('#a98a4a', 0.22, 2);
const ACO = manchado('#7c8796', 0.16, 3);
const LUZ = aceso('#cfeaff', 0.1);
const AZUL = aceso('#58a8ff', 0.2);
const AMBAR = liso('#ffc860', true);

const oficina = (m: Medidas): Malha => [
  ...salao(m, m.fundo > 1 ? 1.6 : 1.35, CHAPA, TETO),
  ...piso(m.largura, m.fundo, 0, GRADE),
];
const cano = (pontos: Vetor[], raio = 0.05, mat = COBRE): Malha => tubo(pontos, pontos.map(() => raio), mat, 6);
/** Raio de um ponto a outro, em zigue-zague. */
const faisca = ({ rng }: Medidas, de: Vetor, ate: Vetor): Malha => {
  const nos = Array.from({ length: 6 }, (_, i): Vetor => {
    const [t, fora] = [i / 5, i % 5 ? 0.06 : 0];
    return [0, 1, 2].map((e) => (de[e] ?? 0) + ((ate[e] ?? 0) - (de[e] ?? 0)) * t + rng.entre(-fora, fora)) as unknown as Vetor;
  });
  return tubo(nos, nos.map((_, i) => (i % 5 ? 0.014 : 0.008)), LUZ, 3);
};
const bobina = (alto: number): Malha => [
  ...torno([[0.15, 0], [0.14, 0.08]], FERRO, { lados: 8 }),
  ...colocar(torno([[0.055, 0], [0.055, alto - 0.16]], ESCURO, { lados: 6 }), { z: 0.08 }),
  ...repetir(6, (i) => colocar(torno([[0.08, 0], [0.12, 0.025], [0.08, 0.055]], COBRE, { lados: 9 }), { z: 0.1 + (i * (alto - 0.24)) / 6 })),
  ...colocar(torno([[0.04, 0], [0.1, 0.06], [0.085, 0.14], [0, 0.18]], LUZ, { lados: 8 }), { z: alto - 0.1 }),
];

export function nucleo(m: Medidas): Malha {
  const { largura, fundo } = m;
  const alto = fundo > 1 ? 0.88 : 0.6;
  const r = Math.min(fundo > 1 ? 0.36 : 0.25, largura * 0.26);
  const y = fundo > 1 ? 0.95 : 0.52;
  return [
    ...oficina(m),
    ...(fundo > 1 ? colocar(engrenagem(Math.min(0.72, largura / 2 - 0.1), COBRE, LATAO), { y: fundo - 0.06, z: alto }) : []),
    ...colocar(degraus(2, Math.min(1.3, largura - 0.16), fundo > 1 ? 1 : 0.76, FERRO, 0.07), { y: fundo > 1 ? 0.4 : 0.12 }),
    ...colocar(torno([[0.24, 0], [0.13, 0.1], [0.1, alto - r - 0.18]], FERRO, { lados: 8 }), { y, z: 0.14 }),
    // O núcleo e os anéis que giram em volta dele.
    ...colocar(torno([[0, 0], [r * 0.7, r * 0.25], [r, r * 0.9], [r * 0.75, r * 1.55], [0, r * 1.9]].map(([a = 0, b = 0]) => [a * 0.78, b * 0.78] as const), LUZ, { lados: 10 }), { y, z: alto - r * 0.74 }),
    ...colocar(anel(r * 1.12, 0.03, LATAO), { y, z: alto }),
    ...colocar(anel(r * 1.02, 0.024, COBRE), { y, z: alto, giro: 1.1 }),
    ...colocar(anel(r * 1.06, 0.024, COBRE), { y, z: alto, tombo: 1.2 }),
    ...(largura >= 2
      ? dosDois((l) => {
          const x = l * (largura / 2 - 0.3);
          return [...colocar(bobina(alto + 0.05), { x, y: y * 0.85 }), ...faisca(m, [x - l * 0.08, y * 0.85, alto + 0.03], [l * r, y, alto]), ...faisca(m, [x - l * 0.06, y * 0.85, alto], [l * r * 0.8, y, alto - 0.1])];
        })
      : [...faisca(m, [0.4, y, 1.1], [r * 0.6, y, alto + 0.1]), ...faisca(m, [-0.4, y, 1.05], [-r * 0.6, y, alto + 0.05])]),
  ];
}

export function maquinas(m: Medidas): Malha {
  const { largura, fundo } = m;
  const y = Math.min(fundo, 1.5) - 0.1;
  const maior = Math.min(0.56, largura / 2 - 0.12);
  return [
    ...oficina(m),
    ...colocar(engrenagem(maior, COBRE, AZUL), { x: largura > 1 ? -largura * 0.16 : 0, y, z: 0.66 }),
    ...(largura >= 2 ? [...colocar(engrenagem(0.34, LATAO), { x: -largura * 0.16 + 0.83, y: y - 0.02, z: 0.98, giro: 0 }), ...colocar(engrenagem(0.26, FERRO, AMBAR), { x: -largura * 0.16 + 0.78, y: y - 0.05, z: 0.36 })] : []),
    ...(largura >= 3 ? colocar(engrenagem(0.42, FERRO), { x: -1.04, y: y - 0.12, z: 0.32 }) : []),
    // Caldeira com mostrador, na ponta.
    ...colocar(
      [
        ...torno([[0.2, 0], [0.22, 0.05], [0.22, 0.6], [0.14, 0.72], [0.05, 0.76]], COBRE, { lados: 10, voltas: 4 }),
        ...repetir(3, (i) => colocar(torno([[0.226, 0], [0.226, 0.03]], FERRO, { lados: 10 }).slice(0, 10), { z: 0.1 + i * 0.22 })),
        ...colocar(disco(0.085, 0.03, LATAO, LUZ, 9), { y: -0.21, z: 0.45 }),
        plaquinha(0.01, 0.44, 0.012, 0.07, -0.248, ESCURO),
        ...colocar(bloco(0.18, 0.05, 0.1, AMBAR), { y: -0.2, z: 0.12 }),
        ...[-0.06, 0, 0.06].flatMap((x) => colocar(bloco(0.014, 0.02, 0.11, FERRO), { x, y: -0.235, z: 0.115 })),
      ],
      { x: largura / 2 - 0.29, y: 0.36, escala: largura > 1 ? 1 : 0.72 },
    ),
    ...cano([[largura / 2 - 0.29, 0.36, largura > 1 ? 0.74 : 0.52], [largura / 2 - 0.29, 0.36, 1.18], [largura / 2 - 0.29, fundo - 0.1, 1.18]]),
    ...cano([[-largura / 2 + 0.12, fundo - 0.1, 0], [-largura / 2 + 0.12, fundo - 0.1, 1.3]], 0.06, ACO),
    ...cano([[-largura / 2 + 0.1, 0.25, 0.09], [-largura / 2 + 0.1, fundo - 0.1, 0.09]], 0.055, COBRE),
  ];
}

export function deposito(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = Math.min(fundo, 1.4) - 0.26;
  const estante = (x: number, largo: number): Malha =>
    colocar(
      [
        ...dosDois((l) => colocar(bloco(0.05, 0.32, 1.25, FERRO, true), { x: (l * largo) / 2 })),
        ...[0.04, 0.46, 0.88].flatMap((z, j) => [
          ...colocar(bloco(largo, 0.34, 0.04, ACO, true), { z }),
          ...repetir(Math.floor(largo / 0.29), (i) => {
            const onde = { x: (i - (Math.floor(largo / 0.29) - 1) / 2) * 0.29, y: 0.02, z: z + 0.04 };
            const qual = rng.inteiro(0, 4);
            if (qual === 0) return [];
            if (qual === 1) return colocar(modelo('grande', 'barril'), { ...onde, escala: 0.62 });
            if (qual === 2) return colocar(engrenagem(0.13, COBRE), { ...onde, z: onde.z + 0.13 });
            if (qual === 3) return repetir(3, (k) => colocar(bloco(0.2, 0.2, 0.05, k % 2 ? COBRE : FERRO, true), { ...onde, z: onde.z + k * 0.055, giro: k * 0.15 }));
            return colocar(bloco(0.22, 0.24, 0.2 + (j % 2) * 0.05, CHAPA), onde);
          }),
        ]),
      ],
      { x, y },
    );
  const lampada = (x: number, ondeY: number): Malha => [
    ...cano([[x, ondeY, 1.6], [x, ondeY, 0.98]], 0.012, ESCURO),
    ...colocar(torno([[0.14, 0], [0.05, 0.09]], FERRO, { lados: 8 }), { x, y: ondeY, z: 0.9 }),
    ...colocar(torno([[0, 0], [0.055, 0.03], [0.05, 0.08]], LUZ, { lados: 7 }), { x, y: ondeY, z: 0.83 }),
  ];
  return [
    ...oficina(m),
    ...(largura === 3 ? [...estante(-0.72, 1.32), ...estante(0.72, 1.32)] : estante(0, largura - 0.2)),
    ...(largura === 3 ? [...lampada(-0.72, 0.42), ...lampada(0.72, 0.42)] : lampada(0, 0.4)),
    ...(fundo > 1 && largura >= 2 ? [...colocar(modelo('grande', 'caixa0', 1), { x: -largura / 2 + 0.36, y: 0.42, escala: 1.1 }), ...colocar(modelo('grande', 'barril'), { x: largura / 2 - 0.32, y: 0.4, escala: 1.15 })] : []),
  ];
}

export function golens(m: Medidas): Malha {
  const { largura, fundo } = m;
  const golem = (inteiro: boolean): Malha => [
    ...dosDois((l) => [...colocar(bloco(0.17, 0.2, 0.08, FERRO, true), { x: l * 0.13, y: -0.03 }), ...colocar(bloco(0.12, 0.13, 0.26, ACO, true), { x: l * 0.13, z: 0.08 })]),
    ...colocar(bloco(0.34, 0.2, 0.09, COBRE, true), { z: 0.33 }),
    ...colocar(bloco(0.5, 0.28, 0.36, CHAPA), { z: 0.42 }),
    ...colocar(disco(0.095, 0.03, LATAO, inteiro ? LUZ : ESCURO, 9), { y: -0.14, z: 0.6 }),
    ...colocar(bloco(0.24, 0.2, 0.18, ACO, true), { z: 0.8 }),
    ...dosDois((l) => [plaquinha(l * 0.055, 0.87, 0.05, 0.04, -0.102, inteiro ? AZUL : ESCURO)]),
    ...LADOS_DO_GOLEM.filter((l) => inteiro || l < 0).flatMap((l) => [
      ...colocar(torno([[0.06, 0], [0.11, 0.06], [0.06, 0.15]], COBRE, { lados: 8 }), { x: l * 0.32, z: 0.63 }),
      ...colocar(bloco(0.12, 0.13, 0.24, ACO, true), { x: l * 0.34, y: -0.02, z: 0.42 }),
      ...colocar(bloco(0.17, 0.2, 0.2, FERRO, true), { x: l * 0.34, y: -0.05, z: 0.23 }),
    ]),
  ];
  // O braço que falta, pendurado do teto por uma corrente.
  const braco = (x: number, y: number): Malha => [
    ...colocar(corrente(1.5, 0.94, FERRO), { x, y }),
    ...colocar(bloco(0.12, 0.13, 0.26, ACO, true), { x, y, z: 0.68, giro: 0.4 }),
    ...colocar(bloco(0.17, 0.2, 0.18, FERRO, true), { x, y, z: 0.5, giro: 0.4 }),
  ];
  const bancada = (x: number): Malha =>
    colocar(
      [
        ...colocar(bloco(0.62, 0.34, 0.05, ACO, true), { z: 0.36 }),
        ...dosDois((l) => colocar(bloco(0.05, 0.3, 0.36, FERRO, true), { x: l * 0.26 })),
        ...colocar(bloco(0.2, 0.18, 0.15, ACO, true), { x: -0.14, z: 0.41, giro: 0.4 }),
        ...colocar(engrenagem(0.1, COBRE), { x: 0.14, y: 0.06, z: 0.52 }),
        ...colocar(bloco(0.22, 0.03, 0.03, FERRO), { x: 0.12, y: -0.1, z: 0.41, giro: 0.5 }),
      ],
      { x, y: 0.32 },
    );
  const [y, z] = fundo > 1 ? [0.75, 1.3] : [0.24, 0.98];
  const so = { ...m, largura: 1 };
  return [
    ...oficina(m),
    ...colocar(encaixar(golem(true), so, { frente: y, alto: z, folga: 0.04 }), { x: largura === 1 ? 0 : largura === 2 ? 0.42 : 0 }),
    ...colocar(disco(0.44, 0.03, CHAPA, AZUL, 12), { x: largura === 2 ? 0.42 : 0, y: fundo - 0.05, z: z * 0.55 }),
    ...(largura === 2 ? [...bancada(-0.6), ...braco(-0.45, Math.min(0.75, fundo - 0.2))] : []),
    ...(largura >= 3 ? [...colocar(encaixar(golem(false), so, { frente: Math.min(y + 0.3, fundo - 0.6), alto: z * 0.9, folga: 0.04 }), { x: 0.98 }), ...bancada(-1.02), ...braco(-0.8, Math.min(0.8, fundo - 0.2))] : []),
    ...cano([[-largura / 2 + 0.09, fundo - 0.12, 0], [-largura / 2 + 0.09, fundo - 0.12, 1.5]], 0.05),
    ...colocar(torno([[0.3, 0], [0.3, 0.02]], GRADE, { lados: 10 }), { x: largura === 2 ? 0.42 : 0, y: fundo > 1 ? 0.95 : 0.55 }),
  ];
}
const LADOS_DO_GOLEM = [-1, 1];
