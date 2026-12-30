/**
 * O que se vê no chão de uma armadilha percebida, na primeira pessoa: um objeto de cada bioma, aceso na cor do tipo, e em
 * volta dele um sinal do próprio tipo. Pisado, afunda e se apaga; desarmado, fica partido.
 */
import { criarRng, type Rng } from '../engine/rng';
import type { ArmadilhaId } from '../engine/types';
import type { MarcaDeArmadilha } from './armadilhas';
import { bloco, colocar, cone, DEITADO, ESCURO, face, FERRO, type Malha, manchado, type Material, OSSO, OSSO_VELHO, pedra, TALO, torno, tubo, type Vetor } from './malhas';
import { aceso, caveira, cristal, dosDois, repetir } from './nichos/pecas';

/** As mesmas cores de scripts/montar-arte.py. */
export const COR_DA_ARMADILHA: Record<ArmadilhaId, string> = { espinhos: '#e0503c', veneno: '#5cc04a', gelo: '#6cc4ec', pedra: '#e08a3c', alarme: '#f0cf5a', jato: '#f0702c', dreno: '#a45cf0', alcapao: '#8f9cc8' };
const APAGADO = manchado('#3c3734', 0.2);
const LAJE = manchado('#5e5a58', 0.2);

const FERRUGEM = manchado('#7a5a44', 0.34);
const GELO = manchado('#b8dff0', 0.16, 2);
const RUINA = manchado('#7f8f80', 0.24);
const BASALTO = manchado('#4a4041', 0.3);
const ACO = manchado('#8b95a2', 0.16, 3);
const COBRE = manchado('#b06a3c', 0.22);
const FOLHA_ROXA = manchado('#4d6a5c', 0.24);
const CARNE = manchado('#6b2622', 0.34);
const BRANCO_DO_OLHO = manchado('#d9c4a8', 0.14);
const CHIFRE = manchado('#3f2f33', 0.28);
const OURO = manchado('#d9a53a', 0.3, 4);

/** `fazer` recebe o ângulo de cada cópia em volta do meio. */
const roda = (quantas: number, raio: number, fazer: (i: number) => Malha, inicio = 0): Malha =>
  repetir(quantas, (i) => {
    const a = inicio + (i / quantas) * 2 * Math.PI;
    // O lado -y da peça fica para fora da roda.
    return colocar(fazer(i), { x: Math.cos(a) * raio, y: Math.sin(a) * raio, giro: a + DEITADO });
  });
const chapa = (raio: number, alto: number, mat: Material, lados = 12, tampa = mat): Malha => torno([[raio, 0], [raio * 0.94, alto]], mat, { lados, tampa });
/** Um risco no piso, de um ponto a outro. */
const risco = ([x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number], largura: number, z: number, mat: Material): Malha => {
  const comprido = Math.hypot(x1 - x0, y1 - y0);
  return colocar(bloco(comprido, largura, 0.008, mat, true), { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, giro: Math.atan2(y1 - y0, x1 - x0) });
};

/* Objetos: até 0,24 de raio. `luz` é a cor do tipo ou, já pisado, a pedra apagada. A frente é o lado -y. */

export const GATILHOS: Record<string, (luz: Material, rng: Rng) => Malha> = {
  // Boca de ferro armada, com a isca no meio.
  goblins: (luz) => [
    ...chapa(0.1, 0.035, luz),
    ...roda(16, 0.19, () => [...colocar(bloco(0.085, 0.03, 0.03, FERRUGEM), {}), ...colocar(cone(0.026, 0.1, FERRO), { z: 0.025, tombo: 0.35 })]),
    ...dosDois((l) => colocar(bloco(0.07, 0.05, 0.03, FERRUGEM), { x: l * 0.215 })),
    ...risco([-0.2, 0], [0.2, 0], 0.03, 0, FERRUGEM),
  ],
  catacumbas: (luz, rng) => [
    ...colocar(caveira(OSSO), { z: -0.03, escala: 1.6 }),
    ...dosDois((l) => colocar(bloco(0.05, 0.02, 0.05, luz), { x: l * 0.046, y: -0.128, z: 0.056 })),
    // Pela moleira e pela nuca também sai luz.
    ...colocar(bloco(0.03, 0.12, 0.012, luz), { z: 0.188 }),
    ...roda(7, 0.17, (i) => colocar(tubo([[-0.05, 0, 0.018], [0.05, 0, 0.018]], [0.02, 0.018], i % 2 ? OSSO : OSSO_VELHO, 5), { giro: rng.entre(-0.4, 0.4) }), 0.3),
  ],
  gelo: (luz, rng) => [
    ...torno([[0.2, 0], [0.15, 0.03], [0, 0.04]], GELO, { lados: 9, raio: (i) => (i % 2 ? 0.8 : 1.05) }),
    ...colocar(cristal(0.05, 0.19, luz), { z: 0.01 }),
    ...roda(6, 0.075, (i) => colocar(cristal(0.034, rng.entre(0.1, 0.15), i % 2 ? GELO : luz), { tombo: 0.5 })),
  ],
  // Laje com uma runa entalhada.
  ruinas: (luz) => [
    ...chapa(0.23, 0.04, RUINA, 8),
    ...[[[0, -0.15], [0, 0.15]], [[0, 0.15], [0.1, 0.05]], [[0, 0.03], [0.1, -0.07]], [[0, 0.03], [-0.1, 0.12]], [[-0.1, -0.12], [0, -0.03]]].flatMap(([a, b]) => risco(a as [number, number], b as [number, number], 0.032, 0.04, luz)),
    ...roda(8, 0.2, () => bloco(0.03, 0.03, 0.052, luz), Math.PI / 8),
  ],
  bosque: (luz, rng) => [
    ...roda(8, 0.18, () => {
      const [alto, r] = [rng.entre(0.06, 0.11), rng.entre(0.045, 0.065)];
      return [...torno([[0.02, 0], [0.015, alto]], TALO, { lados: 5 }), ...colocar(torno([[r, 0], [r * 0.8, r * 0.5], [0, r * 0.85]], luz, { lados: 7 }), { z: alto })];
    }),
    ...colocar(torno([[0.06, 0], [0.05, 0.03], [0, 0.05]], luz, { lados: 7 }), { z: 0.02 }),
    ...chapa(0.05, 0.03, TALO, 6),
  ],
  // Crosta partida sobre o que arde embaixo.
  vulcao: (luz, rng) => [
    ...chapa(0.21, 0.02, luz),
    ...roda(6, 0.135, () => torno([[0.072, 0], [0.066, rng.entre(0.05, 0.075)]], BASALTO, { lados: 5, raio: (i) => (i % 2 ? 0.9 : 1.06) })),
    ...torno([[0.05, 0], [0.045, 0.06]], BASALTO, { lados: 5 }),
  ],
  cidadela: (luz) => [
    ...torno([[0.22, 0], [0.22, 0.035]], ACO, { lados: 32, voltas: 6, raio: (i) => (i % 4 < 2 ? 1 : 0.84) }),
    ...colocar(chapa(0.145, 0.02, COBRE), { z: 0.035 }),
    ...colocar(torno([[0.125, 0], [0.1, 0.05], [0, 0.08]], luz, { lados: 10 }), { z: 0.052 }),
    ...colocar(roda(6, 0.168, () => bloco(0.022, 0.025, 0.015, COBRE)), { z: 0.035 }),
  ],
  elfos: (luz, rng) => {
    const petala = (comprida: number, sobe: number, mat: Material): Malha => {
      const [meio, ponta]: [number, number] = [-comprida * 0.55, -comprida];
      const cantos: Vetor[] = [[0, 0, 0.02], [0.05, meio, 0.02 + sobe * 0.45], [0, ponta, 0.02 + sobe], [-0.05, meio, 0.02 + sobe * 0.45]];
      return [{ ...face(cantos, [[8, 16], [14, 8], [8, 0], [2, 8]], mat, [0, 0, -9]), doisLados: true }];
    };
    return [
      ...roda(5, 0.02, () => petala(0.22, 0.01, FOLHA_ROXA), 0.3),
      ...roda(7, 0.02, () => petala(0.19, 0.08, luz)),
      ...roda(5, 0.015, () => petala(0.12, 0.13, luz), 0.4),
      ...repetir(4, (i) => colocar(cone(0.012, rng.entre(0.08, 0.12), OURO), { x: (i - 1.5) * 0.018, z: 0.02 })),
    ];
  },
  // Meio enterrado, virado para quem chega.
  abismo: (luz) => [
    ...torno([[0.22, 0], [0.19, 0.05], [0.14, 0.06]], CARNE, { lados: 12, tampa: ESCURO }),
    ...colocar(torno([[0.15, 0], [0.13, 0.07], [0.08, 0.12], [0, 0.14]], BRANCO_DO_OLHO, { lados: 10 }), { z: 0.03 }),
    ...colocar([...torno([[0.112, 0], [0.095, 0.022]], luz, { lados: 10 }), ...colocar(bloco(0.022, 0.13, 0.006, ESCURO), { z: 0.022 })], { y: -0.075, z: 0.115, tombo: 0.85 }),
    ...roda(9, 0.2, () => colocar(cone(0.022, 0.09, CHIFRE), { z: 0.03, tombo: 0.5 }), 0.2),
  ],
  deuses: (luz) => [
    ...chapa(0.17, 0.03, OURO, 16),
    ...roda(12, 0.165, (i) => {
      const ponta = i % 2 ? 0.05 : 0.085;
      return [{ ...face([[-0.035, 0, 0.012], [0.035, 0, 0.012], [0, -ponta, 0.012]], [[0, 0], [4, 0], [2, 4]], OURO, [0, 0, -9]), doisLados: true }];
    }),
    ...colocar(chapa(0.11, 0.012, luz, 12, OURO), { z: 0.03 }),
    ...colocar(torno([[0.06, 0], [0.075, 0.025], [0.04, 0.06], [0, 0.07]], luz, { lados: 6 }), { z: 0.04 }),
  ],
};

/* Sinais: rentes ao piso, entre 0,24 e 0,46 do meio. */

const LODO = manchado('#3f7a34', 0.3);
const GEADA = manchado('#cfe8f4', 0.16);
const POEIRA = manchado('#7a7068', 0.3);
const VAZIO = manchado('#12100f', 0.1);

/** O jato não tem gatilho: o dele é o chão queimado. */
export const SINAIS: Record<Exclude<ArmadilhaId, 'jato'>, (luz: Material, rng: Rng) => Malha> = {
  // Os furos de onde as pontas já aparecem.
  espinhos: () => roda(10, 0.34, () => [...chapa(0.04, 0.006, VAZIO, 7), ...cone(0.022, 0.075, FERRO)]),
  veneno: (luz, rng) => {
    const lado = Array.from({ length: 13 }, () => rng.entre(0.82, 1.06));
    return [
      ...torno([[0.42, 0], [0.4, 0.004]], LODO, { lados: 13, raio: (i) => lado[i] ?? 1 }),
      ...roda(8, 0.32, () => torno([[rng.entre(0.02, 0.038), 0], [0.018, 0.02], [0, 0.028]], luz, { lados: 6 }), rng.entre(0, 1)),
    ];
  },
  gelo: () => [
    ...torno([[0.36, 0], [0.34, 0.004]], GEADA, { lados: 12, raio: (i) => (i % 2 ? 0.72 : 1) }),
    ...roda(6, 0, () => [...risco([0, -0.2], [0, -0.45], 0.022, 0, GEADA), ...dosDois((l) => risco([0, -0.34], [l * 0.07, -0.41], 0.018, 0, GEADA))], Math.PI / 12),
  ],
  // O que já se soltou do teto.
  pedra: (_, rng) => [
    ...torno([[0.38, 0], [0.34, 0.003]], POEIRA, { lados: 9, raio: (i) => (i % 2 ? 0.86 : 1.05) }),
    ...roda(11, 0.35, () => pedra(rng, rng.entre(0.025, 0.055), rng.entre(0.025, 0.06), LAJE), rng.entre(0, 1)),
  ],
  // Um fio esticado em volta, com sinos.
  alarme: (luz) => [
    ...roda(8, 0.34, () => tubo([[-0.141, 0.0, 0.05], [0.141, 0, 0.05]], [0.006, 0.006], OSSO, 3)),
    ...roda(8, 0.368, (i) => (i % 2 ? torno([[0.012, 0], [0.01, 0.07]], FERRO, { lados: 4 }) : torno([[0.042, 0.005], [0.03, 0.03], [0.022, 0.055], [0, 0.065]], luz, { lados: 7 })), Math.PI / 8),
  ],
  dreno: (luz) => [
    ...[0.29, 0.42].flatMap((r) => roda(20, r, () => bloco((r * 2 * Math.PI) / 20, 0.014, 0.006, luz))),
    ...roda(6, 0.355, (i) => (i % 2 ? [...risco([-0.03, -0.035], [0.03, 0.035], 0.016, 0, luz), ...risco([0.03, -0.035], [-0.03, 0.035], 0.016, 0, luz)] : risco([0, -0.045], [0, 0.045], 0.018, 0, luz))),
  ],
  // As frestas da tampa e as dobradiças.
  alcapao: () => {
    const m = 0.42;
    return [
      ...([[[-m, -m], [m, -m]], [[m, -m], [m, m]], [[m, m], [-m, m]], [[-m, m], [-m, -m]], [[-m, 0], [m, 0]]] as const).flatMap(([a, b]) => risco(a, b, 0.032, 0, VAZIO)),
      ...dosDois((l) => dosDois((k) => colocar(bloco(0.07, 0.1, 0.014, FERRO), { x: l * 0.28, y: k * m }))),
    ];
  },
};

/* Estados */

/** Partido no meio, com as metades afastadas e caídas para fora, e uns cacos soltos. */
function partir(malha: Malha, rng: Rng): Malha {
  const doLado = (l: 1 | -1): Malha =>
    malha.filter((f) => (f.pontos.reduce((soma, p) => soma + p[0], 0) >= 0 ? 1 : -1) === l).map((f) => ({ ...f, doisLados: true, pontos: f.pontos.map(([x, y, z]) => [x, y, z * 0.55] as const) }));
  return [
    ...dosDois((l) => colocar(doLado(l), { x: l * 0.05, y: l * 0.025, giro: l * 0.22 })),
    ...roda(4, 0.31, () => torno([[rng.entre(0.02, 0.035), 0], [0.018, 0.02]], APAGADO, { lados: 3 }), rng.entre(0, 1)),
  ];
}

const prontos = new Map<string, Malha>();

/** O gatilho deste bioma e, enquanto a armadilha vale, o sinal do tipo dela. Para o jato, que não tem, use o chão queimado. */
export function gatilho(bioma: string, qual: Exclude<ArmadilhaId, 'jato'>, estado: MarcaDeArmadilha['estado']): { objeto: Malha; sinal: Malha } {
  const guardar = (chave: string, fazer: () => Malha): Malha => {
    const malha = prontos.get(chave) ?? fazer();
    prontos.set(chave, malha);
    return malha;
  };
  const fazer = GATILHOS[bioma];
  if (!fazer) throw new Error(`Bioma sem gatilho: ${bioma}`);
  const rng = (): Rng => criarRng(bioma.length * 31 + 5);
  const luz = aceso(COR_DA_ARMADILHA[qual], 0.14);
  if (estado === 'ativa') {
    return { objeto: guardar(`${bioma}/${qual}`, () => fazer(luz, rng())), sinal: guardar(`sinal/${qual}`, () => SINAIS[qual](luz, rng())) };
  }
  const objeto = guardar(`${bioma}/${estado}`, () => {
    const apagado = fazer(APAGADO, rng());
    if (estado === 'quebrada') return partir(apagado, rng());
    return apagado.map((f) => ({ ...f, pontos: f.pontos.map(([x, y, z]) => [x, y, z * 0.45] as const) }));
  });
  return { objeto, sinal: [] };
}
