/** Coração do Vulcão: rocha escura, basalto e lava. */
import { bloco, colocar, cone, face, FERRO, ESCURO, LAVA, LAVA_CAINDO, manchado, OSSO, OSSO_VELHO, pedra, torno, tronco, tubo, type Malha, type Material } from '../malhas';
import { vertebra } from '../modelos';
import { BAIXO, beirada, cascata, gruta, piso, type Medidas } from './pecas';

const ROCHA = manchado('#54352d', 0.3);
const ROCHA_ESCURA = manchado('#38231f', 0.3, 5);
const PEDRAS = [ROCHA, ROCHA_ESCURA] as const;
const COLUNA = manchado('#4a3b3b', 0.25);
const COLUNA_CLARA = manchado('#6a5552', 0.22, 3);
const TOPO_DA_COLUNA = manchado('#a08a80', 0.16);
const TIJOLO: Material = manchado('#6e4a40', 0.28, 2);

const colunaDeBasalto = (x: number, y: number, raio: number, alto: number, mat = COLUNA): Malha =>
  colocar(torno([[raio, 0], [raio * 0.97, alto]], mat, { lados: 6, tampa: TOPO_DA_COLUNA }), { x, y, z: BAIXO, giro: Math.PI / 6 });

export function lago(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const alto = 1.75;
  const quedas = Math.max(1, Math.round(largura * 0.8));
  return [
    ...gruta(m, alto, PEDRAS),
    ...piso(largura, fundo, BAIXO, LAVA),
    ...beirada(m, [ROCHA, COLUNA]),
    ...Array.from({ length: quedas }, (_, i) =>
      cascata(rng, ((i + 0.5) / quedas - 0.5) * (largura - 0.3) + rng.entre(-0.08, 0.08), fundo - 0.2, Math.min(largura * 0.36, i % 2 ? rng.entre(0.18, 0.26) : rng.entre(0.4, 0.62)), alto, LAVA_CAINDO),
    ).flat(),
    // Colunas dos dois lados, mais altas junto da parede.
    ...([-1, 1] as const).flatMap((lado) =>
      Array.from({ length: Math.ceil(fundo * 1.6) }, (_, i) =>
        colunaDeBasalto(lado * (largura / 2 - 0.13 - (i % 2) * 0.05), 0.35 + i * 0.5, 0.12, rng.entre(0.35, 1.05)),
      ).flat(),
    ),
    // Uma pedra no meio da lava.
    ...(fundo > 1 ? colocar(pedra(rng, 0.2, 0.2, ROCHA_ESCURA), { x: rng.entre(-0.22, 0.22) * largura, y: fundo * 0.5, z: BAIXO - 0.03 }) : []),
  ];
}

export function colunas(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const [passo, raio] = [0.29, 0.155];
  const alto = 1.75;
  const favos: Malha[] = [];
  // Em degraus, da lava para o alto; na frente fica o rio aceso.
  for (let j = 0; 0.45 + j * passo * 0.87 < fundo - 0.1; j++) {
    for (let x = -largura / 2 + 0.17 + (j % 2) * (passo / 2); x < largura / 2 - 0.16; x += passo) {
      const y = 0.45 + j * passo * 0.87;
      // Falhas entre as colunas: por elas se vê a lava.
      if (rng.chance(0.2)) continue;
      const beira = Math.abs(x) / (largura / 2);
      // No meio, o rio vem da cascata até a beirada.
      if (Math.abs(x) < 0.2 + 0.08 * largura) continue;
      favos.push(colunaDeBasalto(x, y, raio, 0.1 + ((y - 0.45) / fundo) * 0.9 + beira ** 2 * 0.55 + rng.entre(0, 0.3), rng.chance(0.5) ? COLUNA : COLUNA_CLARA));
    }
  }
  return [
    ...gruta(m, alto, PEDRAS),
    ...piso(largura, fundo, BAIXO, LAVA),
    ...beirada(m, [ROCHA, COLUNA]),
    ...favos.flat(),
    ...cascata(rng, 0, fundo - 0.15, 0.45, alto, LAVA_CAINDO),
  ];
}

export function forja(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const y = 0.28;
  const pilar = (x: number): Malha => colocar(bloco(0.2, 0.5, 0.42, TIJOLO, true), { x, y: y + 0.25 });
  const fornalha: Malha = [
    ...pilar(-0.33),
    ...pilar(0.33),
    ...colocar(bloco(0.9, 0.54, 0.14, TIJOLO, true), { y: y + 0.25, z: 0.42 }),
    ...colocar(bloco(0.96, 0.6, 0.05, FERRO, true), { y: y + 0.25, z: 0.56 }),
    ...colocar(bloco(0.5, 0.5, 0.08, TIJOLO, true), { y: y + 0.27 }),
    // O fogo lá dentro, atrás da grade.
    face([[-0.24, y + 0.42, 0.05], [0.24, y + 0.42, 0.05], [0.24, y + 0.42, 0.42], [-0.24, y + 0.42, 0.42]], [[0, 12], [15, 12], [15, 0], [0, 0]], LAVA_CAINDO, [0, 99, 0]),
    ...colocar(torno([[0.2, 0], [0.13, 0.09], [0.04, 0.14]], LAVA, { lados: 9 }), { y: y + 0.2, z: 0.08 }),
    ...[-0.15, -0.05, 0.05, 0.15].flatMap((x) => colocar(bloco(0.018, 0.018, 0.36, FERRO), { x, y: y + 0.02, z: 0.07 })),
    // A chaminé afunila e some no alto da gruta.
    ...colocar(torno([[0.58, 0], [0.24, 0.42], [0.22, 1]], TIJOLO, { lados: 4 }), { y: y + 0.3, z: 0.61, giro: Math.PI / 4 }),
  ];
  const caldeirao = (x: number): Malha =>
    colocar(
      [
        ...torno([[0.09, 0.05], [0.15, 0.12], [0.165, 0.22], [0.15, 0.29]], FERRO, { lados: 10, tampa: LAVA }),
        ...[0, 1, 2].flatMap((i) => colocar(bloco(0.03, 0.03, 0.12, FERRO), { x: Math.cos(i * 2.1 + 0.5) * 0.1, y: Math.sin(i * 2.1 + 0.5) * 0.1 })),
      ],
      { x, y: 0.42 },
    );
  const lingotes = (x: number): Malha =>
    [[-0.07, 0], [0.07, 0], [0, 0.07]].flatMap(([dx = 0, z = 0]) => colocar(bloco(0.12, 0.26, 0.065, FERRO, true), { x: x + dx, y: 0.4, z, giro: rng.entre(-0.08, 0.08) }));
  const largo = largura >= 2;
  return [
    ...gruta(m, 1.4, PEDRAS),
    ...piso(largura, fundo, 0, ROCHA_ESCURA),
    ...fornalha,
    ...(largo ? [...caldeirao(-0.78), ...lingotes(0.76)] : []),
    ...(largura >= 3 ? [...lingotes(-1.2), ...caldeirao(1.2)] : []),
  ];
}

/** De boca aberta para -y, com os chifres para trás. Cerca de 1,3 de comprimento por 0,6 de largura. */
function cranioDeDragao(): Malha {
  const par = (fazer: (lado: 1 | -1) => Malha): Malha => ([-1, 1] as const).flatMap(fazer);
  const presa = (x: number, y: number, z: number, alto: number, paraBaixo: boolean): Malha =>
    colocar(cone(alto * 0.26, alto, OSSO), { x, y, z, tombo: paraBaixo ? Math.PI : 0 });
  // O focinho sobe em direção à testa; a mandíbula desce para a frente.
  const deCima: Malha = [
    ...colocar(tronco([0.15, 0.1], [0.23, 0.15], 0.34, OSSO), { z: 0.0 }),
    ...colocar(tronco([0.23, 0.15], [0.4, 0.27], 0.26, OSSO), { y: 0.34 }),
    ...colocar(tronco([0.42, 0.27], [0.3, 0.2], 0.26, OSSO), { y: 0.6 }),
    // A crista do meio do focinho.
    ...colocar(tronco([0.04, 0.03], [0.07, 0.05], 0.55, OSSO_VELHO), { y: 0.05, z: 0.1, tombo: 0.18 }),
    ...par((l) => [
      ...colocar(bloco(0.05, 0.07, 0.04, ESCURO), { x: l * 0.055, y: 0.06, z: 0.075 }),
      // A órbita, funda, sob a sobrancelha que desce para o focinho.
      ...colocar(bloco(0.06, 0.17, 0.11, ESCURO), { x: l * 0.176, y: 0.51, z: 0.1, giro: -l * 0.3 }),
      ...colocar(bloco(0.03, 0.055, 0.04, LAVA), { x: l * 0.2, y: 0.5, z: 0.13, giro: -l * 0.3 }),
      ...tubo([[l * 0.1, 0.32, 0.17], [l * 0.19, 0.47, 0.25], [l * 0.23, 0.64, 0.3]], [0.02, 0.04, 0.045], OSSO_VELHO, 5),
      // Buraco da face, atrás do olho.
      ...colocar(bloco(0.03, 0.1, 0.08, ESCURO), { x: l * 0.205, y: 0.68, z: 0.05, giro: l * 0.2 }),
      ...[0.03, 0.12, 0.2, 0.28, 0.36].flatMap((y, i) => presa(l * (0.062 + y * 0.12), y, 0.01, i === 1 ? 0.15 : 0.09, true)),
      // Três chifres varridos para trás, do maior ao menor.
      ...tubo([[l * 0.13, 0.76, 0.22], [l * 0.19, 0.95, 0.36], [l * 0.25, 1.15, 0.43], [l * 0.28, 1.36, 0.4]], [0.06, 0.05, 0.03, 0.005], OSSO_VELHO),
      ...tubo([[l * 0.18, 0.76, 0.12], [l * 0.28, 0.92, 0.17], [l * 0.35, 1.08, 0.16]], [0.045, 0.032, 0.005], OSSO_VELHO),
      ...tubo([[l * 0.18, 0.74, 0.03], [l * 0.28, 0.85, 0.02], [l * 0.33, 0.96, -0.02]], [0.034, 0.024, 0.004], OSSO_VELHO),
    ]),
  ];
  const deBaixo: Malha = [
    ...colocar(tronco([0.12, 0.05], [0.16, 0.06], 0.14, OSSO_VELHO), {}),
    ...par((l) => [
      ...colocar(tronco([0.05, 0.05], [0.06, 0.12], 0.62, OSSO_VELHO), { x: l * 0.055, y: 0.1, giro: -l * 0.16 }),
      ...[0.03, 0.13, 0.23, 0.33].flatMap((y, i) => presa(l * (0.05 + y * 0.16), y, 0.05, i === 0 ? 0.11 : 0.07, false)),
    ]),
  ];
  return [...colocar(deCima, { z: 0.27 }), ...colocar(deBaixo, { y: 0.05, z: 0.02 })];
}

export function ossada(m: Medidas): Malha {
  const { largura, fundo, rng } = m;
  const alto = 1.75;
  // De três quartos: de frente, os chifres lembram um boi. Numa abertura estreita, menor e mais de lado.
  const [escala, giro] = largura >= 3 && fundo > 2 ? [1.45, 0.75] : largura >= 2 && fundo > 1 ? [1.15, 0.75] : largura >= 2 ? [0.95, 1.1] : fundo > 1 ? [0.8, 0.35] : [0.55, 0.75];
  const cy = fundo > 1 ? 0.5 : 0.16;
  const cranio = colocar(cranioDeDragao(), { giro, escala });
  const xs = cranio.flatMap((f) => f.pontos.map((p) => p[0]));
  const meio = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [
    ...gruta(m, alto, PEDRAS),
    ...piso(largura, fundo, BAIXO, LAVA),
    ...beirada(m, [ROCHA, COLUNA]),
    // O crânio repousa numa laje no meio da lava.
    ...colocar(torno([[0.52 * escala, 0], [0.46 * escala, 0.12]], ROCHA_ESCURA, { lados: 9 }), { y: Math.max(cy + 0.32 * escala, 0.5 * escala), z: BAIXO - 0.02 }),
    ...colocar(cranio, { x: -meio, y: cy, z: -0.03 }),
    ...(largura >= 2 && fundo > 1 ? colocar(vertebra(0.2), { x: -largura * 0.3, y: fundo * 0.75, z: -0.1, giro: 0.5 }) : []),
    ...(largura >= 2 ? ([-1, 1] as const).flatMap((l) => cascata(rng, l * (largura / 2 - 0.32), fundo - 0.18, 0.3, alto, LAVA_CAINDO)) : []),
  ];
}
