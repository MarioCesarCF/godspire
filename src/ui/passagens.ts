/**
 * A passagem secreta descoberta, na primeira pessoa: em cada parede que se abriu, a pedra do andar com um vão, a moldura do
 * bioma em volta e a folha aberta para dentro. Fica na face da parede, e não no meio da casa: o corredor pode seguir reto
 * ou para o lado. Local: a face é o plano y = 0, o lado de fora é -y e o pé do chão é z = 0.
 */
import { CHAO, PAREDE, indiceDe, mapaDePassos, vizinhos } from '../engine/grade';
import { criarRng, type Rng } from '../engine/rng';
import type { Mapa, Ponto } from '../engine/types';
import { bloco, colocar, cone, DEITADO, ESCURO, face, FERRO, FOLHAGEM, LADO_DO_MATERIAL, LAVA, manchado, MARMORE, OSSO, OSSO_VELHO, pedra, TABUA, torno, tubo, type Malha, type Material, type Vetor } from './malhas';
import { aceso, anel, caveira, cristal, disco, dosDois, engrenagem, espinho, plaquinha, repetir, estragoDeUma, estragosDaPilha } from './nichos/pecas';
import { giroDe } from './olhar';

/** O vão: meia largura, onde o arco começa e quanto ele sobe. */
const VAO = { meia: 0.33, reto: 0.58, arco: 0.26 } as const;
/** Do meio do vão até o meio da moldura, além da beirada. */
const FORA = 0.055;

export function noVaoDaPassagem(x: number, z: number): boolean {
  if (Math.abs(x) >= VAO.meia) return false;
  return z <= VAO.reto || ((z - VAO.reto) / VAO.arco) ** 2 + (x / VAO.meia) ** 2 < 1;
}

export interface Abertura {
  /** 0 norte, 1 leste, 2 sul, 3 oeste: o lado da casa da porta por onde se entra. */
  face: number;
  /** Em que lado, de quem entra, a folha fica encostada: -1 esquerda, 1 direita. Sem parede livre, não há folha. */
  folha?: 1 | -1;
}

/** Por onde se entra na passagem, vindo do andar conhecido: em geral, por um lado só. */
export function aberturasDaPassagem(mapa: Mapa, porta: Ponto): Abertura[] {
  const { passos } = mapaDePassos(mapa.casas.map((linha) => [...linha]), mapa.entrada);
  const casa = (p: Ponto): string => mapa.casas[p.y]?.[p.x] ?? PAREDE;
  let temFolha = false;
  return vizinhos(mapa.lado, porta)
    .filter((p) => casa(p) === CHAO && (passos[indiceDe(mapa.lado, p)] ?? -1) >= 0)
    .map((p) => {
      const [dx, dy] = [p.x - porta.x, p.y - porta.y];
      const face = giroDe({ x: dx, y: dy });
      // O x da face, no andar: a direita de quem olha para ela.
      const folha = temFolha ? undefined : ([1, -1] as const).find((l) => casa({ x: porta.x - dy * l, y: porta.y + dx * l }) === PAREDE);
      temFolha ||= folha !== undefined;
      return { face, ...(folha && { folha }) };
    });
}

/** A própria parede do andar, com o vão recortado. */
export function paredeFurada(textura: Uint8ClampedArray, face_: number): Malha {
  const N = LADO_DO_MATERIAL;
  // As paredes são pintadas no sentido do andar: no sul e no oeste, ao contrário do da face.
  const lado = face_ >= 2 ? -1 : 1;
  return [0, 1].flatMap((qx) =>
    [0, 1].map((qy) => {
      const pontos = new Uint8ClampedArray(N * N * 4);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const [px, py] = [qx * N + x, qy * N + y];
          if (noVaoDaPassagem((px + 0.5) / (2 * N) - 0.5, 1 - (py + 0.5) / (2 * N))) continue;
          const j = (py * 2 * N + px) * 4;
          pontos.set(textura.subarray(j, j + 4), (y * N + x) * 4);
        }
      }
      const [x0, z1] = [(qx / 2 - 0.5) * lado, 1 - qy / 2];
      const x1 = x0 + lado / 2;
      const cantos: Vetor[] = [[x0, 0, z1 - 0.5], [x1, 0, z1 - 0.5], [x1, 0, z1], [x0, 0, z1]];
      const ate = N - 0.01;
      return { ...face(cantos, [[0, ate], [ate, ate], [ate, 0], [0, 0]], { pontos, aceso: false }, [0, 9, 0.5]), doisLados: true, comoParede: true };
    }),
  );
}

/* Molduras */

/** Gira no plano da parede, em volta do pé da peça: 0 fica em pé. */
const inclinar = (malha: Malha, angulo: number): Malha => colocar(colocar(colocar(malha, { giro: DEITADO }), { tombo: angulo }), { giro: -DEITADO });

interface NoContorno {
  x: number;
  z: number;
  /** Para onde fica o lado de fora do vão, a partir do x da face. */
  fora: number;
}

const { meia: MEIA, reto: RETO, arco: ARCO } = VAO;
/** `t` de 0, no pé direito, a 1, no pé esquerdo; `longe` é a distância da beirada. */
function noContorno(t: number, longe: number = FORA): NoContorno {
  const volta = Math.PI * ((MEIA + ARCO) / 2);
  const s = t * (2 * RETO + volta);
  if (s <= RETO) return { x: MEIA + longe, z: s, fora: 0 };
  if (s >= RETO + volta) return { x: -MEIA - longe, z: 2 * RETO + volta - s, fora: Math.PI };
  const a = ((s - RETO) / volta) * Math.PI;
  return { x: Math.cos(a) * (MEIA + longe), z: RETO + Math.sin(a) * (ARCO + longe), fora: a };
}
const emVolta = (quantos: number, fazer: (no: NoContorno, i: number) => Malha, longe?: number): Malha => repetir(quantos, (i) => fazer(noContorno((i + 0.5) / quantos, longe), i));

/** Uma fileira de pedras em volta do vão; `saida` é quanto cada uma passa da parede, dos dois lados. */
const pedrasEmVolta = (quantas: number, largura: number, mats: readonly Material[], saida: (i: number) => number): Malha => {
  const comprido = (2 * RETO + Math.PI * ((MEIA + ARCO) / 2)) / quantas;
  return emVolta(quantas, ({ x, z, fora }, i) =>
    colocar(inclinar(colocar(bloco(largura, 2 * saida(i), comprido * 1.2, mats[i % mats.length]!, true), { z: -comprido * 0.6 }), fora), { x, z: Math.max(comprido * 0.6, z) }),
  );
};
/** Um cano que acompanha o vão inteiro; `torto` balança cada ponto. */
const canoEmVolta = (raio: number, mat: Material, longe: number = FORA, y = 0, torto = (_: number): number => 0, nos = 15): Malha => {
  const pontos = Array.from({ length: nos }, (_, i): Vetor => {
    const { x, z, fora } = noContorno(i / (nos - 1), longe + torto(i));
    return [x, y + torto(i + 40), z + (Math.abs(Math.sin(fora)) < 0.01 ? 0 : torto(i + 80))];
  });
  return tubo(pontos, pontos.map(() => raio), mat);
};

const PEDRA_VELHA = [manchado('#8c8a7c', 0.24), manchado('#75746a', 0.24, 3)];
const GELO = [manchado('#b8dff0', 0.16, 2), manchado('#7fa9c4', 0.22)];
const RUINA = [manchado('#7f8f80', 0.24), manchado('#6a7a6c', 0.24, 3)];
const MUSGO = manchado('#557a34', 0.42);
const RAIZ = [manchado('#6b4a2a', 0.32), manchado('#553a22', 0.32, 3)];
const BASALTO = [manchado('#54484a', 0.3), manchado('#423839', 0.3, 3)];
const ACO = [manchado('#8b95a2', 0.16, 3), manchado('#6d7784', 0.16)];
const COBRE = manchado('#b06a3c', 0.22);
const ROXO = manchado('#6a4d8c', 0.2);
const PRATA = manchado('#cdbfe6', 0.12);
const CARNE = [manchado('#6b2622', 0.34), manchado('#4b1a1a', 0.34, 3)];
const CHIFRE = manchado('#3f2f33', 0.28);
const CLARO = manchado('#e2dac4', 0.1);
const OURO = manchado('#d9a53a', 0.3, 4);
const LUA = aceso('#d79bff');
const OLHO = aceso('#ffb03a');

const MOLDURAS: Record<string, (rng: Rng) => Malha> = {
  // Escora de mina, pregada torta.
  goblins: (rng) => [
    ...dosDois((l) => colocar(inclinar(bloco(0.12, 0.17, 0.9, TABUA), l * 0.02), { x: l * 0.4 })),
    ...colocar(inclinar(bloco(0.14, 0.2, 0.98, TABUA), DEITADO + rng.entre(-0.03, 0.03)), { x: 0.49, z: 0.9 }),
    ...dosDois((l) => tubo([[l * 0.38, 0, 0.5], [l * 0.08, 0, 0.88]], [0.045, 0.045], TABUA, 4)),
    ...dosDois((l) => [0.88, 0.92].flatMap((z) => dosDois((f) => colocar(bloco(0.03, 0.02, 0.03, FERRO), { x: l * (0.38 + (z - 0.88)), y: f * 0.105, z })))),
  ],
  // Ossuário: caveiras empilhadas, com fêmures por trás.
  catacumbas: (rng) => {
    const estragos = estragosDaPilha(rng, 26);
    return [
      ...pedrasEmVolta(11, 0.12, PEDRA_VELHA, (i) => (i % 2 ? 0.05 : 0.065)),
      ...emVolta(13, ({ x, z }, i) => dosDois((f) => colocar(caveira(i % 3 ? OSSO : OSSO_VELHO, estragos[i * 2 + (f > 0 ? 1 : 0)]), { x, y: f * 0.05, z: z - 0.06, giro: (f > 0 ? Math.PI : 0) + rng.entre(-0.35, 0.35), escala: 0.9 }))),
      ...dosDois((l) => tubo([[l * 0.12, -0.08, 0.86], [l * -0.12, -0.08, 0.97]], [0.022, 0.022], OSSO, 5)),
    ];
  },
  gelo: (rng) => [
    ...canoEmVolta(0.07, GELO[1]!),
    ...emVolta(19, ({ x, z, fora }, i) =>
      colocar(inclinar(cristal(rng.entre(0.035, 0.055), rng.entre(0.13, 0.22), GELO[i % 2]!), fora - DEITADO + rng.entre(-0.5, 0.5)), { x, y: rng.entre(-0.07, 0.07), z }), 0.03),
    ...repetir(5, (i) => colocar(cone(0.025, rng.entre(0.09, 0.17), GELO[0]!), { x: (i - 2) * 0.09, z: 0.86 - Math.abs(i - 2) * 0.03, tombo: Math.PI })),
  ],
  // Blocos soltos, tomados pelo musgo.
  ruinas: (rng) => [
    ...pedrasEmVolta(11, 0.14, RUINA, (i) => [0.09, 0.06, 0.075][i % 3]!),
    ...repetir(7, () => {
      const { x, z } = noContorno(rng.entre(0.1, 0.9));
      return colocar(pedra(rng, rng.entre(0.05, 0.08), 0.05, MUSGO), { x, y: rng.entre(-0.07, 0.07), z });
    }),
    ...[-0.24, -0.1, 0.19].flatMap((x) => {
      const pe = rng.entre(0.66, 0.74);
      return [...tubo([[x, -0.07, 0.9], [x + 0.02, -0.08, (0.9 + pe) / 2], [x, -0.07, pe]], [0.012, 0.01, 0.004], MUSGO, 4), ...colocar(pedra(rng, 0.035, 0.05, FOLHAGEM), { x, y: -0.08, z: pe })];
    }),
  ],
  bosque: (rng) => [
    ...[0, 1, 2].flatMap((k) => {
      const [fase, y] = [k * 2.1, [-0.05, 0.04, 0][k]!];
      return canoEmVolta([0.055, 0.05, 0.035][k]!, RAIZ[k % 2]!, FORA + 0.01, y, (i) => Math.sin(i * 0.9 + fase) * 0.035);
    }),
    ...dosDois((l) => tubo([[l * 0.38, 0, 0.12], [l * 0.44, -0.1, 0.03], [l * 0.36, -0.2, 0]], [0.055, 0.04, 0.012], RAIZ[0]!)),
    ...emVolta(9, ({ x, z }) => colocar(pedra(rng, rng.entre(0.05, 0.09), rng.entre(0.05, 0.09), FOLHAGEM), { x, y: rng.entre(-0.08, 0.08), z: z + 0.02 }), 0.08).filter((f) => f.pontos.every((p) => p[2] > 0.35)),
  ],
  // As juntas entre os blocos ainda ardem.
  vulcao: (rng) => [
    ...canoEmVolta(0.066, LAVA),
    ...emVolta(12, ({ x, z, fora }, i) => {
      const alto = rng.entre(0.1, 0.125);
      return colocar(inclinar(colocar(bloco(rng.entre(0.12, 0.15), rng.entre(0.15, 0.2), alto, BASALTO[i % 2]!, true), { z: -alto / 2 }), fora + rng.entre(-0.08, 0.08)), { x, z: Math.max(alto / 2, z) });
    }),
  ],
  cidadela: () => [
    ...pedrasEmVolta(9, 0.14, ACO, (i) => (i % 2 ? 0.055 : 0.075)),
    ...emVolta(18, ({ x, z }) => dosDois((f) => colocar(bloco(0.025, 0.03, 0.025, COBRE), { x, y: f * 0.08, z }))),
    ...canoEmVolta(0.02, COBRE, 0.13, -0.05),
    ...dosDois((f) => colocar(engrenagem(0.085, COBRE, aceso('#cfeaff')), { y: f * 0.07, z: 0.9, giro: f > 0 ? Math.PI : 0 })),
  ],
  elfos: () => [
    ...canoEmVolta(0.05, ROXO),
    ...[-0.05, 0.05].flatMap((y) => canoEmVolta(0.016, PRATA, 0.015, y)),
    ...canoEmVolta(0.016, PRATA, 0.11, 0),
    ...dosDois((l) => torno([[0.085, 0], [0.085, 0.04], [0.055, 0.08]], PRATA, { lados: 8 }).map((f) => ({ ...f, pontos: f.pontos.map(([x, y, z]) => [x + l * 0.39, y, z] as const) }))),
    ...colocar(cristal(0.05, 0.16, LUA), { z: 0.84 }),
    ...dosDois((l) => colocar(inclinar(cristal(0.03, 0.11, LUA), -l * 0.8), { x: l * 0.07, z: 0.86 })),
  ],
  // Uma boca de carne e chifre.
  abismo: (rng) => [
    ...canoEmVolta(0.075, CARNE[0]!, FORA + 0.01, 0, (i) => Math.sin(i * 1.7) * 0.014),
    ...canoEmVolta(0.04, CARNE[1]!, 0.02, -0.05, (i) => Math.cos(i * 1.3) * 0.012),
    // As presas apontam para dentro do vão, sem tomar o caminho.
    ...emVolta(9, ({ x, z, fora }) => colocar(inclinar(cone(0.03, rng.entre(0.09, 0.13), CHIFRE), fora + DEITADO), { x, z }), 0).filter((f) => f.pontos.every((p) => p[2] > 0.45)),
    ...dosDois((l) => colocar(espinho(0.3, CHIFRE), { x: l * 0.38, y: -0.05, z: 0.7 })),
    ...dosDois((f) => [...colocar(disco(0.06, 0.03, CARNE[1]!, OLHO, 10), { y: f * 0.07, z: 0.9, giro: f > 0 ? Math.PI : 0 }), plaquinha(0, 0.86, 0.018, 0.08, f * 0.105, ESCURO)].map((g) => ({ ...g, doisLados: true }))),
  ],
  deuses: () => [
    ...dosDois((l) => [
      ...colocar(bloco(0.16, 0.2, 0.06, CLARO, true), { x: l * 0.41 }),
      ...colocar(torno([[0.065, 0], [0.055, 0.5]], MARMORE, { lados: 10, voltas: 3 }), { x: l * 0.41, z: 0.06 }),
      ...colocar(bloco(0.16, 0.2, 0.05, OURO, true), { x: l * 0.41, z: 0.56 }),
    ]),
    ...pedrasEmVolta(13, 0.12, [CLARO, manchado('#cfc6ac', 0.12)], () => 0.07).filter((f) => f.pontos.every((p) => p[2] > 0.55)),
    ...dosDois((f) => [
      ...colocar(disco(0.065, 0.03, OURO, aceso('#ffe9a0'), 12), { y: f * 0.07, z: 0.9, giro: f > 0 ? Math.PI : 0 }),
      ...colocar(anel(0.085, 0.014, OURO), { y: f * 0.08, z: 0.9 }),
    ]),
  ],
};

/* Folhas */

const ALTO_DA_FOLHA = 0.84;
/** Onde ela gira, a partir do meio do vão, e quanto abre: um pouco menos que um quarto de volta, para se ver de fora. */
const DOBRADICA = 0.4;
const ABERTA = (80 / 180) * Math.PI;
/** A folha de cada bioma: de que é feita e o que tem na frente, o lado -y dela. */
const FOLHAS: Record<string, { mat: Material; enfeite: (rng: Rng) => Malha }> = {
  goblins: { mat: TABUA, enfeite: () => [...[0.16, 0.62].flatMap((z) => colocar(bloco(0.56, 0.03, 0.08, TABUA), { y: -0.04, z })), ...colocar(anel(0.05, 0.012, FERRO, 8), { x: -0.2, y: -0.05, z: 0.44 })] },
  catacumbas: { mat: PEDRA_VELHA[1]!, enfeite: (rng) => [...colocar(caveira(OSSO, estragoDeUma(rng)), { y: -0.06, z: 0.46, escala: 1.4 }), ...dosDois((l) => tubo([[l * 0.16, -0.045, 0.3], [-l * 0.16, -0.045, 0.44]], [0.022, 0.022], OSSO_VELHO, 5))] },
  gelo: { mat: GELO[1]!, enfeite: (rng) => repetir(6, (i) => colocar(inclinar(cristal(0.04, rng.entre(0.14, 0.26), GELO[0]!), (i - 2.5) * 0.5), { y: -0.03, z: 0.3 })) },
  ruinas: { mat: RUINA[1]!, enfeite: (rng) => [...colocar(anel(0.14, 0.02, RUINA[0]!, 10), { y: -0.035, z: 0.48 }), ...colocar(disco(0.05, 0.02, RUINA[0]!), { y: -0.03, z: 0.48 }), ...repetir(4, () => colocar(pedra(rng, 0.06, 0.05, MUSGO), { x: rng.entre(-0.22, 0.22), y: -0.03, z: rng.entre(0, 0.2) }))] },
  bosque: { mat: RAIZ[1]!, enfeite: (rng) => [...repetir(4, (i) => tubo([[(i - 1.5) * 0.15, -0.04, 0], [(i - 1.5) * 0.12 + 0.04, -0.05, 0.42], [(i - 1.5) * 0.15, -0.04, 0.82]], [0.03, 0.024, 0.014], RAIZ[0]!)), ...repetir(6, () => colocar(pedra(rng, 0.055, 0.05, FOLHAGEM), { x: rng.entre(-0.24, 0.24), y: -0.05, z: rng.entre(0.2, 0.74) }))] },
  vulcao: { mat: BASALTO[1]!, enfeite: () => [tubo([[-0.12, -0.03, 0.8], [0.02, -0.03, 0.56], [-0.06, -0.03, 0.34], [0.08, -0.03, 0.06]], [0.008, 0.016, 0.018, 0.006], LAVA, 4), tubo([[0.02, -0.03, 0.56], [0.2, -0.03, 0.42]], [0.012, 0.004], LAVA, 4)].flat() },
  cidadela: { mat: ACO[1]!, enfeite: () => [...colocar(engrenagem(0.15, ACO[0]!, COBRE), { y: -0.03, z: 0.46 }), ...dosDois((l) => [0.06, 0.76].flatMap((z) => colocar(bloco(0.04, 0.03, 0.04, COBRE), { x: l * 0.24, y: -0.04, z })))] },
  elfos: { mat: ROXO, enfeite: () => [...tubo(Array.from({ length: 9 }, (_, i): Vetor => [Math.cos(0.9 + i * 0.56) * 0.13, -0.035, 0.5 + Math.sin(0.9 + i * 0.56) * 0.13]), [0.004, 0.014, 0.024, 0.03, 0.032, 0.03, 0.024, 0.014, 0.004], PRATA), ...colocar(cristal(0.025, 0.09, LUA), { x: 0.04, y: -0.04, z: 0.46 })] },
  abismo: { mat: CARNE[1]!, enfeite: () => [...colocar(disco(0.1, 0.03, CARNE[0]!, OLHO, 10), { y: -0.03, z: 0.5 }), plaquinha(0, 0.42, 0.03, 0.16, -0.065, ESCURO), ...dosDois((l) => tubo([[l * 0.24, -0.03, 0.1], [l * 0.16, -0.05, 0.3], [l * 0.22, -0.03, 0.74]], [0.03, 0.035, 0.012], CARNE[0]!))] },
  deuses: { mat: CLARO, enfeite: () => [...colocar(disco(0.1, 0.03, OURO, OURO, 12), { y: -0.03, z: 0.5 }), ...repetir(8, (i) => { const [c, s] = [Math.cos(i * 0.785), Math.sin(i * 0.785)]; return tubo([[c * 0.12, -0.04, 0.5 + s * 0.12], [c * 0.2, -0.04, 0.5 + s * 0.2]], [0.018, 0.004], OURO, 4); }), ...[0.02, 0.77].flatMap((z) => colocar(bloco(0.56, 0.02, 0.04, OURO, true), { y: -0.035, z }))] },
};

const prontas = new Map<string, Malha>();
function guardar(chave: string, fazer: (rng: Rng) => Malha): Malha {
  const malha = prontas.get(chave) ?? fazer(criarRng(chave.length * 31 + 7));
  prontas.set(chave, malha);
  return malha;
}

export function molduraDaPassagem(bioma: string): Malha {
  const fazer = MOLDURAS[bioma];
  if (!fazer) throw new Error(`Bioma sem passagem: ${bioma}`);
  return guardar(`moldura/${bioma}`, fazer);
}

/** A folha, com o pé no meio dela e a frente para o lado -y. */
export function folhaDaPassagem(bioma: string): Malha {
  const folha = FOLHAS[bioma];
  if (!folha) throw new Error(`Bioma sem passagem: ${bioma}`);
  return guardar(`folha/${bioma}`, (rng) => [...bloco(0.58, 0.06, ALTO_DA_FOLHA, folha.mat, true), ...folha.enfeite(rng)]);
}

/** Onde fica a folha aberta para dentro, a partir da face: a frente dela dá para o meio da passagem. */
export const lugarDaFolha = (lado: 1 | -1): { x: number; y: number; giro: number } => ({
  x: lado * (DOBRADICA - 0.29 * Math.cos(ABERTA)),
  y: 0.06 + 0.29 * Math.sin(ABERTA),
  giro: -lado * ABERTA,
});
