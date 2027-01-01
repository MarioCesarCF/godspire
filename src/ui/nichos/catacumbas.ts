/** Catacumbas: pedra talhada, ossos e fogo verde. */
import { bloco, colocar, DEITADO, ESCURO, FERRO, manchado, liso, OSSO, OSSO_VELHO, tronco, tubo, type Malha } from '../malhas';
import { aceso, caveira, chama, degraus, dosDois, encaixar, encapuzado, pira, piso, plaquinha, repetir, salao, tijolos, vela, velas, type Medidas, estragoDeUma, estragosDaPilha } from './pecas';

const PAREDE = tijolos('#59604f', 8, 16);
const TETO = manchado('#3a4038', 0.25);
const LAJE = tijolos('#5b5e58', 16, 16);
const PEDRA = manchado('#7b8274', 0.2);
const PEDRA_ESCURA = manchado('#4c5249', 0.22, 3);
const ESPECTRO = aceso('#57e08c', 0.25);
const FOGO_VERDE = (tamanho: number): Malha => chama(tamanho, aceso('#3fc873', 0.25), liso('#d8ffd0', true));

const sala = (m: Medidas): Malha => [...salao(m, m.fundo > 1 ? 1.55 : 1.3, PAREDE, TETO), ...piso(m.largura, m.fundo, 0, LAJE)];
const pilar = (x: number, y: number, alto: number): Malha => [
  ...colocar(bloco(0.22, 0.22, 0.1, PEDRA, true), { x, y }),
  ...colocar(bloco(0.15, 0.15, alto - 0.2, PEDRA_ESCURA, true), { x, y, z: 0.1 }),
  ...colocar(bloco(0.22, 0.22, 0.1, PEDRA, true), { x, y, z: alto - 0.1 }),
];

export function ceifador(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const estatua: Malha = [
    ...encapuzado(PEDRA, ESCURO, ESPECTRO),
    // A foice: o cabo do lado e a lâmina por cima do capuz.
    ...tubo([[0.3, -0.12, 0], [0.26, -0.14, 1.28]], [0.022, 0.018], PEDRA_ESCURA, 5),
    ...tubo([[0.28, -0.14, 1.25], [0.02, -0.14, 1.33], [-0.24, -0.14, 1.24], [-0.4, -0.14, 1.04]], [0.045, 0.05, 0.035, 0.004], FERRO, 4),
  ];
  return [
    ...sala(m),
    ...colocar(degraus(fundo > 1 ? 2 : 1, Math.min(1.5, largura - 0.14), fundo > 1 ? 1 : 0.8, PEDRA_ESCURA), { y: fundo > 1 ? 0.5 : 0.12 }),
    ...encaixar(estatua, m, { frente: fundo > 1 ? 0.78 : 0.24, alto: fundo > 1 ? 1.2 : 0.97, z: fundo > 1 ? 0.18 : 0.09, folga: 0.14 }),
    ...(largura >= 2 ? dosDois((l) => [...colocar(pira(0.42, FERRO, FOGO_VERDE(0.36)), { x: l * (largura / 2 - 0.3), y: 0.34 }), ...pilar(l * (largura / 2 - 0.16), fundo - 0.18, 1.5)]) : []),
    ...(largura >= 3 ? dosDois((l) => estragosDaPilha(rng, 3).flatMap((estrago, i) => colocar(caveira(i % 2 ? OSSO : OSSO_VELHO, estrago), { x: l * (0.86 + (i % 2) * 0.13), y: 0.62 + i * 0.05, z: i === 2 ? 0.12 : 0, giro: i * 0.4 - 0.3 }))) : []),
  ];
}

export function cripta(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const sarcofago = (aberto: boolean): Malha => [
    ...bloco(0.92, 0.42, 0.06, PEDRA_ESCURA, true),
    ...colocar(bloco(0.84, 0.36, 0.28, PEDRA, true), { z: 0.06 }),
    ...[-0.27, 0, 0.27].flatMap((x) => [plaquinha(x, 0.1, 0.19, 0.2, -0.183, PEDRA_ESCURA), plaquinha(x, 0.17, 0.03, 0.1, -0.186, PEDRA), plaquinha(x, 0.21, 0.09, 0.03, -0.187, PEDRA)]),
    // A tampa: fechada, com a figura de quem dorme; ou corrida para trás, com a luz saindo.
    ...(aberto
      ? [
          ...colocar(bloco(0.78, 0.3, 0.012, ESPECTRO), { z: 0.335 }),
          ...colocar(bloco(0.94, 0.42, 0.07, PEDRA_ESCURA, true), { x: 0.1, y: 0.2, z: 0.35, giro: 0.16 }),
          ...tubo([[-0.3, -0.05, 0.3], [-0.27, -0.19, 0.42], [-0.26, -0.25, 0.3]], [0.024, 0.024, 0.018], OSSO, 5),
        ]
      : [
          ...colocar(bloco(0.94, 0.44, 0.07, PEDRA_ESCURA, true), { z: 0.34 }),
          ...colocar(tronco([0.16, 0.07], [0.24, 0.1], 0.5, PEDRA), { x: 0.3, z: 0.41, giro: DEITADO }),
          ...colocar(bloco(0.13, 0.13, 0.1, PEDRA), { x: 0.36, z: 0.41 }),
        ]),
  ];
  const lugares = largura === 1 ? [0] : largura === 2 ? [0] : [-0.8, 0.8];
  const aberto = rng.inteiro(0, lugares.length - 1);
  const escala = largura === 1 ? 0.8 : largura === 2 ? 1.35 : 1.18;
  return [
    ...sala(m),
    ...lugares.flatMap((x, i) => colocar(sarcofago(i === aberto), { x: x - (i === aberto ? 0.05 : 0), y: fundo > 1 ? 0.62 : 0.36, escala })),
    ...(fundo > 1 ? colocar(encapuzado(PEDRA_ESCURA), { y: fundo - 0.34, escala: 1.25 }) : []),
    ...(largura >= 2 ? dosDois((l) => [...pilar(l * (largura / 2 - 0.15), fundo - 0.16, 1.3), ...colocar(velas(rng, 3, 0.2), { x: l * (largura / 2 - 0.24), y: 0.2 })]) : []),
  ];
}

export function ossuario(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = Math.min(fundo, 1.4) - 0.28;
  const [colunas, passo] = [Math.floor((largura - 0.2) / 0.27), 0.27];
  return [
    ...sala(m),
    // As prateleiras de pedra, uma caveira em cada vão. Falta uma ou outra.
    ...[0, 0.27, 0.54, 0.81, 1.08].flatMap((z, j) => [
      ...colocar(bloco(largura - 0.08, 0.26, 0.05, PEDRA_ESCURA, true), { y: y + 0.12, z }),
      ...estragosDaPilha(rng, z < 1 ? colunas : 0).flatMap((estrago, i) =>
        rng.chance(0.12) ? [] : colocar(caveira((i + j) % 3 ? OSSO : OSSO_VELHO, estrago), { x: (i - (colunas - 1) / 2) * passo, y: y + 0.08, z: z + 0.05, giro: rng.entre(-0.35, 0.35), escala: rng.entre(1.05, 1.25) }),
      ),
    ]),
    // Uma delas olha de volta.
    ...((): Malha => {
      const x = (Math.floor(colunas / 2) - (colunas - 1) / 2) * passo;
      return colocar([...caveira(OSSO), ...dosDois((l) => [plaquinha(l * 0.03, 0.074, 0.022, 0.022, -0.082, ESPECTRO)])], { x, y: y - 0.02, z: 0.59, escala: 1.3 });
    })(),
    ...repetir(Math.round(largura * 3), () =>
      colocar(tubo([[-0.13, 0, 0.03], [0.13, 0, 0.03]], [0.026, 0.026], OSSO_VELHO, 5), { x: rng.entre(-1, 1) * (largura / 2 - 0.25), y: rng.entre(0.2, Math.max(0.25, y - 0.25)), giro: rng.entre(0, 3) }),
    ),
    ...dosDois((l) => colocar(velas(rng, 2, 0.12, 0.26), { x: l * (largura / 2 - 0.2), y: 0.18 })),
  ];
}

export function capela(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const largo = Math.min(1.5, largura - 0.24);
  const y = fundo > 1 ? 0.85 : 0.5;
  const LUZ = aceso('#ffd98a', 0.2);
  return [
    ...sala(m),
    ...colocar(degraus(fundo > 1 ? 2 : 1, largura - 0.16, fundo > 1 ? 1 : 0.76, PEDRA_ESCURA, 0.07), { y: fundo > 1 ? 0.42 : 0.18 }),
    ...colocar(
      [
        ...bloco(largo * 0.8, 0.26, 0.3, PEDRA, true),
        ...colocar(bloco(largo, 0.36, 0.06, PEDRA_ESCURA, true), { z: 0.3 }),
        ...colocar(velas(rng, Math.round(largo * 9), largo * 0.9, 0.26), { z: 0.36 }),
        ...colocar(caveira(OSSO, estragoDeUma(rng)), { y: -0.05, z: 0.36, escala: 1.15 }),
        ...repetir(4, (i) => colocar(vela(0.06 + i * 0.03), { x: (i - 1.5) * largo * 0.22, y: -0.24, z: 0 })),
      ],
      { y, z: 0.07 },
    ),
    // A janela em arco, no fundo, com a luz de velas por trás.
    ...[-1, 0, 1].flatMap((i) => [plaquinha(i * 0.17, 0.62, 0.13, i ? 0.36 : 0.5, fundo - 0.06, LUZ)]),
    ...[-0.255, -0.085, 0.085, 0.255].flatMap((x) => colocar(bloco(0.04, 0.05, 0.62, PEDRA, true), { x, y: fundo - 0.08, z: 0.55 })),
    ...colocar(bloco(0.62, 0.08, 0.05, PEDRA, true), { y: fundo - 0.09, z: 0.55 }),
    ...(largura >= 2 ? dosDois((l) => [...pilar(l * (largura / 2 - 0.15), Math.min(0.35, fundo - 0.2), 1.25), ...colocar(velas(rng, 4, 0.26, 0.3), { x: l * (largura / 2 - 0.42), y: 0.24 })]) : []),
  ];
}
