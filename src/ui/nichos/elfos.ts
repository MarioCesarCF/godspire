/** Cidadela dos Elfos Negros: pedra roxa talhada, cristal e lua. */
import { bloco, colocar, cor, ESCURO, grao, liquido, manchado, material, torno, tubo, vezes, type Malha } from '../malhas';
import { aceso, anel, cristais, cristal, degraus, disco, dosDois, encapuzado, encaixar, piso, plaquinha, repetir, salao, tijolos, vela, type Medidas } from './pecas';

/** Painéis de pedra com um losango talhado. */
const PAINEL = material((x, y) => {
  const borda = Math.min(x, y, 15 - x, 15 - y);
  const losango = Math.abs(Math.abs(x - 7.5) + Math.abs(y - 7.5) - 5) < 0.8;
  return vezes(cor('#4a3a66'), (borda === 0 ? 0.5 : losango ? 1.45 : 0.92) * (0.88 + 0.24 * grao(x, y)));
});
const TETO = manchado('#2c2140', 0.25);
const LAJE = tijolos('#54486e', 16, 16);
const PEDRA = manchado('#7c6c98', 0.2);
const PEDRA_ESCURA = manchado('#493c62', 0.22, 3);
const PRATA = manchado('#a8a6c4', 0.16, 2);
const LUA = aceso('#d9d0ff', 0.12);
const ROXO = aceso('#a767f0', 0.22);
const ROSA = aceso('#e39bff', 0.18);
const TONS = ['#46288a', '#6238b4', '#8b5ae0', '#bd92ff', '#f3e6ff'] as const;
const AGUA = liquido(TONS, 1, 1);
const QUEDA = liquido(TONS, 0.5, -16);

const sala = (m: Medidas): Malha => [...salao(m, m.fundo > 1 ? 1.65 : 1.35, PAINEL, TETO), ...piso(m.largura, m.fundo, 0, LAJE)];
/** Pilar fino, de quinas vivas. */
const pilar = (alto: number): Malha => [
  ...bloco(0.24, 0.24, 0.12, PEDRA_ESCURA, true),
  ...colocar(torno([[0.09, 0], [0.065, 0.1], [0.065, alto - 0.34], [0.12, alto - 0.18]], PEDRA, { lados: 4, voltas: 1 }), { z: 0.12, giro: Math.PI / 4 }),
];

export function altar_lua(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const r = Math.min(fundo > 1 ? 0.5 : 0.36, largura / 2 - 0.12);
  const z = fundo > 1 ? 0.98 : 0.62;
  return [
    ...sala(m),
    // A lua de pedra: um disco aceso atrás da rosácea.
    ...colocar(disco(r, 0.03, PRATA, LUA, 18), { y: fundo - 0.04, z }),
    ...colocar(anel(r, 0.045, PRATA, 18), { y: fundo - 0.09, z }),
    ...colocar(anel(r * 0.55, 0.026, PEDRA_ESCURA, 12), { y: fundo - 0.09, z }),
    ...repetir(6, (i) => {
      const [c, s] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)];
      return tubo([[c * r * 0.55, fundo - 0.09, z + s * r * 0.55], [c * r, fundo - 0.09, z + s * r]], [0.018, 0.018], PEDRA_ESCURA, 4);
    }),
    ...colocar(degraus(fundo > 1 ? 3 : 1, Math.min(1.7, largura - 0.14), fundo > 1 ? 1.1 : 0.74, PEDRA_ESCURA, 0.07), { y: fundo > 1 ? 0.35 : 0.12 }),
    ...(fundo > 1
      ? colocar([...bloco(0.5, 0.24, 0.2, PEDRA, true), ...colocar(bloco(0.62, 0.32, 0.04, PRATA, true), { z: 0.2 }), ...[-0.2, 0.2].flatMap((x) => colocar(vela(0.14), { x, z: 0.24 }))], { y: 0.98, z: 0.21 })
      : []),
    ...(largura >= 2 ? dosDois((l) => [...colocar(cristais(rng, 6, 0.62, [ROSA, ROXO]), { x: l * (largura / 2 - 0.3), y: 0.36 }), ...colocar(pilar(1.6), { x: l * (largura / 2 - 0.16), y: fundo - 0.18 })]) : []),
    ...(largura >= 3 ? dosDois((l) => colocar(encapuzado(PEDRA_ESCURA, ESCURO, ROSA), { x: l * 0.86, y: Math.min(0.95, fundo - 0.35), escala: 1 })) : []),
  ];
}

export function salao_cristais(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = fundo > 1 ? 0.95 : 0.52;
  const maior = fundo > 1 ? 1.2 : 0.85;
  const mats = [ROSA, ROXO, PEDRA_ESCURA];
  return [
    ...sala(m),
    ...colocar(cristais(rng, 7, maior, mats), { y, z: -0.03, escala: largura > 1 ? 1 : 0.8 }),
    ...(largura >= 2 ? dosDois((l) => colocar(cristais(rng, 6, maior * 0.6, mats), { x: l * largura * 0.3, y: Math.min(y * 0.8, fundo - 0.4), z: -0.02 })) : []),
    ...(largura >= 3 ? dosDois((l) => colocar(cristais(rng, 5, maior * 0.8, mats), { x: l * 0.98, y: Math.min(1.3, fundo - 0.42), z: -0.02 })) : []),
    // Outros pendem do teto, de ponta para baixo.
    ...repetir(largura * 3, (i) => colocar(cristal(rng.entre(0.05, 0.09), rng.entre(0.3, 0.6), mats[i % 2]!), { x: ((i + 0.5) / (largura * 3) - 0.5) * (largura - 0.4), y: rng.entre(0.3, fundo - 0.2), z: fundo > 1 ? 1.66 : 1.36, tombo: Math.PI })),
    ...repetir(largura * 3, () => colocar(cristais(rng, 3, rng.entre(0.12, 0.22), mats), { x: rng.entre(-1, 1) * (largura / 2 - 0.22), y: rng.entre(0.16, 0.3) })),
  ];
}

export function biblioteca(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const MADEIRA = manchado('#4a2f3a', 0.25);
  const PAGINA = manchado('#e4d8be', 0.1);
  const CAPAS = ['#8a3550', '#3f5aa0', '#4a8068', '#b08a42', '#6b4aa8', '#5a5470'].map((c) => manchado(c, 0.18));
  const y = Math.min(fundo, 1.4) - 0.24;
  const [largo, alto] = [largura - 0.08, 1.24];
  return [
    ...sala(m),
    ...colocar(bloco(largo, 0.04, alto, ESCURO), { y: y + 0.12 }),
    ...[0.02, 0.32, 0.62, 0.92, 1.2].flatMap((z) => colocar(bloco(largo, 0.26, 0.04, MADEIRA, true), { y, z })),
    ...repetir(Math.round(largura) + 1, (i) => colocar(bloco(0.06, 0.28, alto, MADEIRA, true), { x: (i / Math.round(largura) - 0.5) * (largo - 0.06), y })),
    // Só as lombadas: os livros ficam colados uns nos outros.
    ...[0.06, 0.36, 0.66, 0.96].flatMap((z) => {
      const livros: Malha = [];
      for (let x = -largo / 2 + 0.07; x < largo / 2 - 0.13; ) {
        const w = rng.entre(0.04, 0.075);
        if (rng.chance(0.9)) livros.push(plaquinha(x + w / 2, z, w * 0.94, rng.entre(0.16, 0.235), y - 0.09 + rng.entre(0, 0.03), CAPAS[rng.inteiro(0, CAPAS.length - 1)]!));
        x += w;
      }
      return livros;
    }),
    // A estante de leitura, com o livro aberto que brilha.
    ...colocar(
      [
        ...torno([[0.13, 0], [0.04, 0.07], [0.035, 0.44]], PEDRA, { lados: 7 }),
        ...colocar([...bloco(0.34, 0.24, 0.03, MADEIRA, true), ...dosDois((l) => colocar(bloco(0.14, 0.19, 0.02, PAGINA), { x: l * 0.075, z: 0.03 })), ...colocar(bloco(0.016, 0.19, 0.03, LUA), { z: 0.032 })], { z: 0.44, tombo: 0.5 }),
      ],
      { x: largura > 1 ? -largura * 0.16 : 0, y: Math.min(0.42, y - 0.3), escala: 0.95 },
    ),
    ...(largura >= 2
      ? [
          ...repetir(5, (i) => colocar(bloco(0.2, 0.15, 0.045, CAPAS[i]!), { x: largura / 2 - 0.36, y: 0.4, z: i * 0.046, giro: rng.entre(-0.4, 0.4) })),
          ...colocar(cristais(rng, 4, 0.2, [ROSA, ROXO]), { x: largura / 2 - 0.36, y: 0.4, z: 0.23 }),
        ]
      : []),
    ...dosDois((l) => colocar(cristal(0.05, 0.26, l > 0 ? ROSA : ROXO), { x: l * (largura / 2 - 0.16), y: 0.2 })),
  ];
}

export function fonte_elfica(m: Medidas): Malha {
  const { largura, fundo } = m;
  const fonte: Malha = [
    ...torno([[0.56, 0], [0.6, 0.06], [0.58, 0.2], [0.52, 0.2]], PEDRA, { lados: 12, voltas: 6, tampa: AGUA }),
    ...torno([[0.14, 0.18], [0.08, 0.3], [0.09, 0.48], [0.32, 0.6], [0.3, 0.64]], PEDRA, { lados: 10, voltas: 4, tampa: AGUA }),
    ...torno([[0.07, 0.62], [0.05, 0.76], [0.17, 0.84], [0.16, 0.87]], PEDRA, { lados: 9, voltas: 3, tampa: AGUA }),
    ...colocar(cristal(0.06, 0.3, LUA), { z: 0.86 }),
    // Os fios que caem de uma bacia na outra.
    ...repetir(6, (i) => {
      const [c, s] = [Math.cos(i * 1.047 + 0.52), Math.sin(i * 1.047 + 0.52)];
      return [...tubo([[c * 0.31, s * 0.31, 0.62], [c * 0.39, s * 0.39, 0.46], [c * 0.42, s * 0.42, 0.19]], [0.016, 0.024, 0.036], QUEDA, 4), ...tubo([[c * 0.16, s * 0.16, 0.85], [c * 0.21, s * 0.21, 0.76], [c * 0.22, s * 0.22, 0.64]], [0.012, 0.016, 0.022], QUEDA, 4)];
    }),
  ];
  return [
    ...sala(m),
    ...encaixar(fonte, m, { frente: fundo > 1 ? 0.32 : 0.1, alto: fundo > 1 ? 1.35 : 0.98, folga: 0.08, maior: 1.3 }),
    ...(largura >= 2 ? dosDois((l) => colocar(fundo > 1 || largura > 2 ? encapuzado(PRATA, ESCURO, ROSA) : pilar(1.3), { x: l * (largura / 2 - 0.3), y: Math.min(0.7, fundo - 0.35), escala: largura > 2 ? 1.1 : 0.8 })) : []),
    ...(fundo > 1 ? [...colocar(anel(0.36, 0.03, PRATA, 16), { y: fundo - 0.09, z: 1.1 }), ...colocar(disco(0.34, 0.02, LUA, LUA, 16), { y: fundo - 0.05, z: 1.1 })] : []),
  ];
}
