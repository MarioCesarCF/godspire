/** Abismo Demoníaco: carne, ferro e luz vermelha. */
import { bloco, colocar, ESCURO, FERRO, liquido, manchado, OSSO, OSSO_VELHO, pedra, torno, tubo, type Malha, type Vetor } from '../malhas';
import { modelo } from '../modelos';
import { aceso, anel, BAIXO, beirada, caveira, corrente, degraus, dosDois, encaixar, espinho, galho, gruta, pedregulhos, pira, piso, plaquinha, repetir, vela, type Medidas, estragoDeUma } from './pecas';

const CARNE = manchado('#6a2a2c', 0.32);
const CARNE_ESCURA = manchado('#3f181d', 0.32, 5);
const PEDRAS = [CARNE, CARNE_ESCURA] as const;
const CHAO = manchado('#4a2426', 0.32, 2);
const PELE = manchado('#9a3a34', 0.22);
const CHIFRE = manchado('#4a3a3c', 0.25);
const PONTA = manchado('#8a7a78', 0.2);
const NEGRA = manchado('#3a3034', 0.22, 3);
const TONS = ['#4a0a10', '#7a1218', '#b01c20', '#e23a30', '#ff9a7a'] as const;
const SANGUE = liquido(TONS, 1, 0.8);
const JORRO = liquido(TONS, 0.5, -10);
const BRASA = aceso('#ff5a34', 0.25);
const CLARO = aceso('#ffc9a0', 0.15);

const antro = (m: Medidas): Malha => [...gruta(m, m.fundo > 1 ? 1.75 : 1.4, PEDRAS), ...piso(m.largura, m.fundo, 0, CHAO)];
const garra = (x: number, y: number, alto: number, giro: number): Malha => colocar(espinho(alto, CHIFRE), { x, y, giro });

export function boca_demonio(m: Medidas): Malha {
  const { largura, fundo } = m;
  const cabeca: Malha = [
    ...torno([[0.44, 0], [0.5, 0.2], [0.5, 0.5], [0.42, 0.74], [0.25, 0.9], [0, 0.95]], PELE, { lados: 12, voltas: 5, raio: (i) => (i % 2 ? 0.97 : 1.03) }),
    // A boca aberta, acesa por dentro, com dentes em cima e embaixo.
    ...colocar(bloco(0.52, 0.06, 0.36, BRASA), { y: -0.46, z: 0.04 }),
    ...colocar(bloco(0.3, 0.02, 0.2, CLARO), { y: -0.5, z: 0.08 }),
    ...repetir(6, (i) => [
      ...colocar(torno([[0.045, 0], [0, i === 0 || i === 5 ? 0.2 : 0.12]], OSSO, { lados: 4, voltas: 1 }), { x: (i - 2.5) * 0.094, y: -0.52, z: 0.41, tombo: Math.PI }),
      ...colocar(torno([[0.045, 0], [0, i === 1 || i === 4 ? 0.19 : 0.1]], OSSO, { lados: 4, voltas: 1 }), { x: (i - 2.5) * 0.094, y: -0.53, z: 0.03 }),
    ]),
    ...colocar(bloco(0.6, 0.14, 0.07, PELE, true), { y: -0.46, z: 0.4 }),
    ...colocar(bloco(0.62, 0.14, 0.05, PELE, true), { y: -0.48 }),
    ...colocar(bloco(0.16, 0.1, 0.09, PELE, true), { y: -0.5, z: 0.46 }),
    ...dosDois((l) => [
      plaquinha(l * 0.04, 0.48, 0.035, 0.035, -0.552, ESCURO),
      // Os olhos caem para o meio, debaixo da sobrancelha.
      ...tubo([[l * 0.07, -0.47, 0.6], [l * 0.26, -0.42, 0.68]], [0.035, 0.028], CLARO, 5),
      ...tubo([[l * 0.03, -0.49, 0.64], [l * 0.18, -0.48, 0.71], [l * 0.36, -0.36, 0.79]], [0.05, 0.05, 0.02], PELE, 5),
      ...tubo([[l * 0.33, -0.05, 0.75], [l * 0.6, -0.08, 0.86], [l * 0.74, -0.12, 1.08], [l * 0.66, -0.16, 1.36]], [0.12, 0.1, 0.065, 0.004], CHIFRE, 7),
      ...tubo([[l * 0.5, 0, 0.36], [l * 0.66, 0.02, 0.44], [l * 0.74, 0, 0.6]], [0.09, 0.05, 0.004], PELE, 5),
    ]),
  ];
  return [
    ...antro(m),
    ...encaixar(cabeca, m, { frente: fundo > 1 ? 0.35 : 0.08, alto: fundo > 1 ? 1.62 : 1.2, folga: 0.06 }),
    ...(largura >= 2 ? dosDois((l) => [...garra(l * (largura / 2 - 0.22), 0.3, 0.7, l * 1.2), ...garra(l * (largura / 2 - 0.4), 0.22, 0.4, l * 1.4)]) : []),
    ...(largura >= 3 ? dosDois((l) => colocar(pira(0.4, FERRO), { x: l * 1.02, y: Math.min(0.7, fundo - 0.25) })) : []),
  ];
}

export function prisao(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = fundo > 1 ? 0.95 : 0.6;
  const preso: Malha = [
    // Sentado contra o fundo, de braços presos no alto.
    ...tubo([[0, 0, 0.08], [0, 0.03, 0.26], [0, 0, 0.46]], [0.045, 0.035, 0.04], OSSO_VELHO, 5),
    ...[0.24, 0.31, 0.38].flatMap((z, i) => colocar(anel(0.1 - i * 0.008, 0.013, OSSO, 8), { z, y: -0.02, tombo: 1.35 })),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { y: -0.05, z: 0.47, giro: 0.3, escala: 1.05 }),
    ...dosDois((l) => [
      ...tubo([[l * 0.05, 0, 0.42], [l * 0.18, -0.03, 0.54], [l * 0.2, 0, 0.74]], [0.02, 0.018, 0.016], OSSO, 4),
      ...tubo([[l * 0.05, 0, 0.08], [l * 0.12, -0.24, 0.2], [l * 0.14, -0.4, 0.02]], [0.024, 0.022, 0.02], OSSO, 4),
      ...colocar(corrente(1.3, 0.76, FERRO), { x: l * 0.2 }),
    ]),
  ];
  const gaiola = (x: number, ondeY: number): Malha =>
    colocar(
      [
        ...colocar(corrente(0.96, 0.62, FERRO), {}),
        ...repetir(8, (i) => {
          const [c, s] = [Math.cos(i * 0.785), Math.sin(i * 0.785)];
          return tubo([[c * 0.18, s * 0.18, 0], [c * 0.19, s * 0.19, 0.36], [0, 0, 0.62]], [0.013, 0.013, 0.013], FERRO, 3);
        }),
        ...torno([[0.2, 0], [0.2, 0.035]], FERRO, { lados: 8 }),
        ...colocar(caveira(OSSO_VELHO, estragoDeUma(rng)), { z: 0.04, giro: 0.5 }),
      ],
      { x, y: ondeY, z: 0.62 },
    );
  return [
    ...antro(m),
    ...colocar(preso, { x: largura >= 2 ? -largura * 0.18 : 0, y: y + (fundo > 1 ? 0.25 : 0.08), escala: 1.15 }),
    ...(largura >= 2 ? gaiola(largura * 0.24, Math.min(y, fundo - 0.3)) : []),
    // As grades, com uma barra arrancada.
    ...repetir(Math.round(largura / 0.17) - 1, (i) => {
      const x = -largura / 2 + 0.17 + i * 0.17;
      if (i === Math.round(largura * 3)) return tubo([[x, 0.12, 0], [x + 0.03, 0.09, 0.22], [x + 0.09, 0.06, 0.32]], [0.02, 0.02, 0.018], FERRO, 5);
      return tubo([[x, 0.12, -0.02], [x, 0.12, 1.2]], [0.02, 0.02], FERRO, 5);
    }),
    ...[0.1, 0.86].flatMap((z) => colocar(bloco(largura - 0.08, 0.05, 0.045, FERRO, true), { y: 0.12, z })),
    // A brasa de uma fenda no chão, atrás dele.
    ...repetir(largura * 2, (i) => colocar(pedra(rng, 0.11, 0.09, i % 2 ? BRASA : CARNE_ESCURA), { x: (i - largura + 0.5) * 0.44, y: fundo - 0.22 })),
    ...(largura >= 3 ? colocar(modelo('pequeno', 'ossos1', 1), { x: 0.1, y: 0.5 }) : []),
  ];
}

export function altar_sangue(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const altar: Malha = [
    ...degraus(2, 1.35, 0.85, NEGRA, 0.08),
    ...colocar(bloco(0.72, 0.3, 0.3, CHIFRE, true), { y: 0.48, z: 0.16 }),
    ...colocar(bloco(0.92, 0.42, 0.07, NEGRA, true), { y: 0.48, z: 0.46 }),
    ...colocar(bloco(0.7, 0.28, 0.012, SANGUE), { y: 0.48, z: 0.53 }),
    // O que escorre pela frente, até o piso.
    ...[-0.2, 0.05, 0.24].map((x, i) => plaquinha(x, i === 1 ? 0.16 : 0.26, 0.09 - i * 0.012, i === 1 ? 0.37 : 0.27, 0.262, JORRO)),
    plaquinha(0.05, 0.0, 0.1, 0.17, -0.006, JORRO),
    ...colocar(caveira(OSSO, estragoDeUma(rng)), { x: -0.26, y: 0.42, z: 0.53, giro: -0.3, escala: 1.1 }),
    ...colocar([...bloco(0.04, 0.014, 0.34, FERRO, true), ...colocar(bloco(0.13, 0.03, 0.03, CHIFRE), { z: 0.34 }), ...colocar(bloco(0.03, 0.03, 0.1, CHIFRE), { z: 0.37 })], { x: 0.12, y: 0.5, z: 0.5, tombo: 0.12 }),
    ...dosDois((l) => [...colocar(vela(0.2, 0.036), { x: l * 0.38, y: 0.48, z: 0.53 }), ...colocar(vela(0.12, 0.034), { x: l * 0.5, y: 0.2, z: 0.08 })]),
  ];
  return [
    ...antro(m),
    ...encaixar(altar, m, { frente: fundo > 1 ? 0.4 : 0.1, alto: fundo > 1 ? 1.02 : 0.9, folga: largura > 1 ? 0.3 : 0.08 }),
    // O círculo aceso na parede do fundo.
    ...((): Malha => {
      const [r, z] = [Math.min(0.42, largura / 2 - 0.16), fundo > 1 ? 0.92 : 0.66];
      const no = (i: number): Vetor => [Math.sin(i * 2.513) * r, fundo - 0.2, z + Math.cos(i * 2.513) * r];
      return [...colocar(anel(r, 0.018, BRASA, 18), { y: fundo - 0.2, z }), ...repetir(5, (i) => tubo([no(i), no(i + 1)], [0.013, 0.013], BRASA, 3))];
    })(),
    ...(largura >= 2 ? dosDois((l) => repetir(3, (i) => garra(l * (largura / 2 - 0.2), 0.24 + i * Math.min(0.32, (fundo - 0.45) / 3), 0.85 - i * 0.18, l * 1.3))) : []),
  ];
}

export function fenda(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = fundo - 0.26;
  const alto = fundo > 1 ? 1.45 : 1.15;
  // Um rasgo na pedra: claro no meio, vermelho na borda.
  const rasgo = (largo: number, mat: typeof BRASA, frente: number): Malha => {
    const nos = [[0, 0.02], [0.13, 0.55], [0.06, 0.8], [0.2, 1], [0.12, 0.72], [0.02, 0]].map(([x = 0, l = 0], i) => [x - 0.1, (i / 5) * alto, l * largo] as const);
    return nos.slice(1).flatMap(([x, z, l], i) => {
      const [x0, z0, l0] = nos[i]!;
      const quina = (px: number, pz: number): Vetor => [px, y - frente, pz];
      return [{ pontos: [quina(x0 - l0, z0), quina(x0 + l0, z0), quina(x + l, z), quina(x - l, z)], uv: [[0, 0], [l0 * 64, 0], [l * 64, 16], [0, 16]] as const, material: mat, normal: [0, -1, 0] as const, doisLados: true }].map((f) => ({ ...f, uv: [...f.uv] }));
    });
  };
  const largo = Math.min(0.6, largura * 0.26);
  return [
    ...gruta(m, 1.75, PEDRAS),
    ...piso(largura, fundo, BAIXO + 0.02, SANGUE),
    ...beirada(m, [CARNE, NEGRA]),
    ...rasgo(largo, BRASA, 0),
    ...rasgo(largo * 0.55, CLARO, 0.02),
    // O que tenta sair: braços compridos que se agarram na pedra em volta.
    ...dosDois((l) => repetir(largura > 1 ? 3 : 2, (i) => galho(rng, [l * largo * 0.5, y - 0.03, 0.35 + i * 0.3], [l * Math.min(largura / 2 - 0.2, 0.5 + i * 0.28), Math.max(0.3, y - 0.35 - i * 0.2), 0.12 + i * 0.42], 0.06, CHIFRE, 0.07))),
    // Pedras que boiam em volta dela.
    ...repetir(largura * 3, () => colocar(pedra(rng, rng.entre(0.05, 0.1), rng.entre(0.07, 0.15), NEGRA), { x: rng.entre(-1, 1) * (largura / 2 - 0.25), y: rng.entre(0.35, Math.max(0.4, y - 0.2)), z: rng.entre(0.3, 1.2) })),
    ...dosDois((l) => repetir(Math.ceil(fundo), (i) => colocar(espinho(rng.entre(0.4, 0.75), i % 2 ? PONTA : CHIFRE), { x: l * (largura / 2 - 0.18), y: 0.25 + i * 0.45, z: BAIXO, giro: l * 1.35 }))),
    ...pedregulhos(rng, m, largura, NEGRA, 0.5),
  ];
}
