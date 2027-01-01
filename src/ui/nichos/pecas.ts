/**
 * As peças de que se montam os marcos das salas com tema. Local do nicho: x ao longo da parede, y para dentro da rocha
 * (0 no plano dela) e z para cima. Mede em casas, como os outros modelos.
 */
import { sortear, type Rng } from '../../engine/rng';
import { bloco, colocar, DEITADO, ESCURO, face, liso, manchado, material, cor, grao, vezes, pedra, torno, tubo, type Face, type Malha, type Material, type Vetor } from '../malhas';

/** O piso do que tem lava ou água: a beirada esconde onde ela encosta na parede. */
export const BAIXO = -0.12;

export interface Medidas {
  /** Largura, em casas. */
  largura: number;
  fundo: number;
  rng: Rng;
}

export const LADOS = [-1, 1] as const;
export const dosDois = (fazer: (lado: 1 | -1) => Malha): Malha => LADOS.flatMap(fazer);
export const repetir = (vezes: number, fazer: (i: number) => Malha): Malha => Array.from({ length: vezes }, (_, i) => fazer(i)).flat();

/* Texturas */

/** Pedra lisa que brilha no escuro: cristal, runa, olho. */
export const aceso = (hex: string, forca = 0.12): Material => ({ ...manchado(hex, forca), aceso: true });
/** Fiadas de tijolo ou bloco, de `alto` pontos, desencontradas. */
export const tijolos = (hex: string, alto = 8, comprido = 16, rejunte = 0.45): Material => {
  const base = cor(hex);
  return material((x, y) => {
    const fiada = Math.floor(y / alto);
    const [px, py] = [(x + (fiada % 2) * (comprido / 2)) % comprido, y % alto];
    const pedaco = 0.85 + 0.3 * grao(fiada, Math.floor((x + (fiada % 2) * (comprido / 2)) / comprido), 3);
    return vezes(base, (px === 0 || py === 0 ? rejunte : py === 1 ? 1.2 : 1) * pedaco * (0.88 + 0.24 * grao(x, y)));
  });
};

/* O vão na rocha */

/** A gruta: paredes, teto e fundo de pedra irregular. O teto sobe logo depois da abertura. */
export function gruta({ largura, fundo, rng }: Medidas, alto: number, [clara, escura]: readonly [Material, Material]): Malha {
  const meia = largura / 2 - 0.03;
  const [dosLados, doTeto] = [4, Math.max(3, Math.round(largura * 2.5))];
  const perfil = (teto: number): [number, number][] => [
    ...Array.from({ length: dosLados }, (_, i): [number, number] => [-meia, BAIXO + ((teto - BAIXO) * i) / dosLados]),
    ...Array.from({ length: doTeto + 1 }, (_, i): [number, number] => [-meia + (2 * meia * i) / doTeto, teto]),
    ...Array.from({ length: dosLados }, (_, i): [number, number] => [meia, teto - ((teto - BAIXO) * (i + 1)) / dosLados]),
  ];
  const cortes = Math.max(2, Math.round(fundo * 2.5));
  const aneis = Array.from({ length: cortes + 1 }, (_, k): Vetor[] => {
    const y = ((fundo - 0.04) * k) / cortes;
    return perfil(k === 0 ? 1.02 : alto).map(([x, z], i, todos) => {
      if (k === 0) return [x, y, z];
      const pe = i === 0 || i === todos.length - 1;
      // Só para dentro: para fora entraria na casa vizinha.
      const [dx, dz] = [rng.entre(0, 0.13), pe ? 0 : rng.entre(0, 0.22)];
      return [x - Math.sign(x) * dx, y + (k === cortes ? 0 : rng.entre(-0.07, 0.07)), z - (z > 0.6 ? dz : 0)];
    });
  });
  const rocha = (a: Vetor, b: Vetor, c: Vetor, d: Vetor, i: number): Malha => {
    const mat = i % 3 ? clara : escura;
    // Em dois triângulos: os quatro pontos não ficam no mesmo plano.
    return [[a, b, c], [a, c, d]].map((pontos) => {
      const uv = pontos.map(([x, y, z]) => [(x + y) * 32, (z + y * 0.5) * -32] as const);
      return { ...face(pontos, uv, mat, [0, fundo / 2, -9]), doisLados: true };
    });
  };
  const cano = aneis.slice(1).flatMap((anel, k) =>
    anel.slice(1).flatMap((_, i) => {
      const antes = aneis[k] ?? [];
      return rocha(antes[i]!, antes[i + 1]!, anel[i + 1]!, anel[i]!, i + k);
    }),
  );
  // O fundo passa da beirada: a quina se fecha sozinha.
  const [nx, nz] = [Math.max(2, Math.round(largura * 2)), 4];
  const parede = Array.from({ length: nz + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i): Vetor => [-meia + (2 * meia * i) / nx, fundo - 0.05 - rng.entre(0, 0.12), BAIXO + ((alto - BAIXO) * j) / nz]),
  );
  const fim = parede.slice(1).flatMap((linha, j) => linha.slice(1).flatMap((_, i) => rocha(parede[j]![i]!, parede[j]![i + 1]!, linha[i + 1]!, linha[i]!, i + j)));
  const tampa: Vetor[] = [[-meia, fundo - 0.03, -0.2], [meia, fundo - 0.03, -0.2], [meia, fundo - 0.03, alto + 0.1], [-meia, fundo - 0.03, alto + 0.1]];
  return [...cano, ...fim, face(tampa, [[0, 0], [1, 0], [1, 1], [0, 1]], ESCURO, [0, 9, 0])];
}

/** O mesmo vão, talhado: paredes retas, do piso ao teto. */
export function salao({ largura, fundo }: Medidas, alto: number, parede: Material, teto = parede, doFundo = parede, chao = BAIXO): Malha {
  const [meia, longe] = [largura / 2 - 0.02, fundo - 0.03];
  /** Em partes de meia casa: a luz é uma por face. */
  const plano = (canto: Vetor, u: Vetor, v: Vetor, mat: Material, dentro: Vetor): Malha => {
    const [w, h] = [Math.hypot(...u), Math.hypot(...v)];
    const [nu, nv] = [Math.ceil(w * 2), Math.ceil(h * 2)];
    const em = (a: number, b: number): Vetor => [canto[0] + u[0] * a + v[0] * b, canto[1] + u[1] * a + v[1] * b, canto[2] + u[2] * a + v[2] * b];
    return repetir(nu * nv, (i) => {
      const [a, b] = [i % nu, Math.floor(i / nu)];
      const cantos = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([p = 0, q = 0]) => [p / nu, q / nv] as const);
      return [face(cantos.map(([p, q]) => em(p, q)), cantos.map(([p, q]) => [p * w * 32, q * h * -32] as const), mat, dentro)];
    });
  };
  const altura = alto - chao;
  return [
    ...plano([-meia, longe, chao], [2 * meia, 0, 0], [0, 0, altura], doFundo, [0, 99, 0]),
    ...dosDois((l) => plano([l * meia, 0, chao], [0, longe, 0], [0, 0, altura], parede, [l * 99, 0, 0])),
    ...plano([-meia, 0, alto], [2 * meia, 0, 0], [0, longe, 0], teto, [0, 0, 99]),
  ];
}

export const piso = (largura: number, fundo: number, z: number, mat: Material): Malha => {
  const meia = largura / 2;
  return [face([[-meia, 0, z], [meia, 0, z], [meia, fundo, z], [-meia, fundo, z]], [[0, 0], [largura * 32, 0], [largura * 32, fundo * 32], [0, fundo * 32]], mat, [0, 0, -9])];
};

/** Pedras ao longo da abertura, entre o piso e a lava ou a água, sem fechar a vista. */
export function beirada({ largura, rng }: Medidas, [clara, escura]: readonly [Material, Material]): Malha {
  const quantas = Math.round(largura * 5);
  const meia = largura / 2 - 0.15;
  return Array.from({ length: quantas }, (_, i) =>
    colocar(pedra(rng, rng.entre(0.07, 0.12), rng.entre(0.12, 0.2), i % 2 ? clara : escura), { x: -meia + (2 * meia * i) / (quantas - 1), y: rng.entre(0.07, 0.12), z: -0.11 }),
  ).flat();
}

/** Desce do alto da gruta até a lava ou a água, com a dobra de quem bate numa pedra. */
export function cascata(rng: Rng, x: number, y: number, largura: number, alto: number, mat: Material): Malha {
  const linhas = [[alto, 0, 0.55], [alto * 0.62, -0.05, 0.7], [alto * 0.55, -0.1, 0.95], [0.08, -0.15, 0.9], [BAIXO - 0.02, -0.22, 1.35]] as const;
  const torto = rng.entre(-0.05, 0.05);
  return linhas.slice(1).map(([z, dy, f], i) => {
    const [z0, dy0, f0] = linhas[i]!;
    const borda = (lado: number, qz: number, qy: number, qf: number): Vetor => [x + (lado * largura * qf) / 2 + torto * (alto - qz), y + qy, qz];
    const pontos = [borda(-1, z0, dy0, f0), borda(1, z0, dy0, f0), borda(1, z, dy, f), borda(-1, z, dy, f)];
    return face(pontos, pontos.map(([px, , pz]) => [(px - x) * 32 + 8, -pz * 32] as const), mat, [x, 99, 0]);
  });
}

/** Aumenta ou diminui a peça para caber no nicho, e a centra. `frente` é onde ela começa. */
export function encaixar(malha: Malha, { largura, fundo }: Medidas, { frente = 0.2, alto = fundo > 1 ? 1.3 : 0.94, folga = 0.12, z = 0, maior = 1.6 } = {}): Malha {
  const pontos = malha.flatMap((f) => f.pontos);
  const [xs, ys, zs] = [0, 1, 2].map((eixo) => {
    const valores = pontos.map((p) => p[eixo as 0 | 1 | 2]);
    return [Math.min(...valores), Math.max(...valores)] as const;
  }) as [readonly [number, number], readonly [number, number], readonly [number, number]];
  const escala = Math.min(maior, (largura - 2 * folga) / (xs[1] - xs[0]), (fundo - frente - 0.06) / (ys[1] - ys[0]), (alto - z) / zs[1]);
  return colocar(malha, { x: (-(xs[0] + xs[1]) / 2) * escala, y: frente - ys[0] * escala, z, escala });
}

/* Peças */

/** Disco em pé, de frente para a sala, com o meio em `z`. */
export const disco = (raio: number, grossura: number, mat: Material, frente = mat, lados = 14): Malha =>
  colocar(torno([[raio, 0], [raio, grossura]], mat, { lados, tampa: frente, voltas: 4 }), { tombo: DEITADO });
/** Anel em pé, de frente para a sala. */
export const anel = (raio: number, grossura: number, mat: Material, lados = 14): Malha =>
  tubo(Array.from({ length: lados + 1 }, (_, i): Vetor => [Math.cos((i / lados) * 2 * Math.PI) * raio, 0, Math.sin((i / lados) * 2 * Math.PI) * raio]), Array.from({ length: lados + 1 }, () => grossura), mat, 4);
/** Roda dentada em pé. */
export const engrenagem = (raio: number, mat: Material, miolo: Material = ESCURO): Malha => [
  ...colocar(torno([[raio, 0], [raio, 0.09]], mat, { lados: 32, voltas: 6, raio: (i) => (i % 4 < 2 ? 1 : 0.83) }), { tombo: DEITADO }),
  ...colocar(disco(raio * 0.45, 0.04, mat, miolo, 10), { y: -0.09 }),
  ...colocar(disco(raio * 0.16, 0.05, mat, mat, 8), { y: -0.12 }),
];

export const degraus = (quantos: number, largura: number, fundo: number, mat: Material, alto = 0.09): Malha =>
  repetir(quantos, (i) => colocar(bloco(largura - i * 0.22, fundo - i * 0.16, alto, mat, true), { y: fundo / 2 + i * 0.08, z: i * alto }));

const [FOGO_FORA, FOGO_DENTRO] = [aceso('#f0761c', 0.25), liso('#ffe07a', true)];
export const chama = (tamanho: number, fora = FOGO_FORA, dentro = FOGO_DENTRO): Malha => [
  ...torno([[tamanho * 0.16, 0], [tamanho * 0.28, tamanho * 0.28], [tamanho * 0.16, tamanho * 0.62], [0, tamanho]], fora, { lados: 6 }),
  // Um pouco à frente: é o miolo claro visto por cima das labaredas.
  ...colocar(torno([[tamanho * 0.1, 0], [tamanho * 0.17, tamanho * 0.2], [0, tamanho * 0.6]], dentro, { lados: 5 }), { y: -tamanho * 0.16, z: tamanho * 0.03 }),
];
/** Bacia de fogo sobre um pé. */
export const pira = (alto: number, mat: Material, fogo = chama(0.34)): Malha => [
  ...torno([[0.12, 0], [0.05, 0.06], [0.04, alto * 0.6], [0.08, alto * 0.72], [0.17, alto]], mat, { lados: 8, tampa: ESCURO }),
  ...colocar(fogo, { z: alto - 0.02 }),
];

/** Estátua de manto e capuz, com as mãos juntas. Cerca de 1 de altura. */
export const encapuzado = (manto: Material, rosto: Material = ESCURO, olhos?: Material): Malha => [
  ...torno([[0.24, 0], [0.2, 0.2], [0.15, 0.5], [0.19, 0.68], [0.12, 0.78]], manto, { lados: 10, voltas: 3, raio: (i) => (i % 2 ? 0.93 : 1.04) }),
  ...colocar(torno([[0.1, 0], [0.13, 0.08], [0.11, 0.19], [0, 0.27]], manto, { lados: 9 }), { z: 0.74 }),
  ...colocar(disco(0.078, 0.03, rosto, rosto, 8), { y: -0.105, z: 0.85 }),
  ...(olhos ? dosDois((l) => colocar(bloco(0.025, 0.012, 0.018, olhos), { x: l * 0.03, y: -0.142, z: 0.85 })) : []),
  ...dosDois((l) => tubo([[l * 0.17, 0, 0.66], [l * 0.22, -0.1, 0.52], [l * 0.05, -0.21, 0.5]], [0.06, 0.065, 0.045], manto)),
];


const [CERA, PAVIO] = [manchado('#eadfbe', 0.1), liso('#ffd06a', true)];
/** Vela sozinha, acesa. */
export const vela = (alto: number, raio = 0.028): Malha => [
  ...torno([[raio, 0], [raio * 0.9, alto]], CERA, { lados: 5, voltas: 1 }),
  ...colocar(torno([[0.008, 0], [0.018, 0.022], [0, 0.07]], PAVIO, { lados: 4 }), { z: alto }),
];
/** Só um maço delas, de alturas diferentes. */
export const velas = (rng: Rng, quantas: number, espalha: number, maior = 0.22): Malha =>
  repetir(quantas, (i) => colocar(vela(rng.entre(0.3, 1) * maior), { x: ((i + 0.5) / quantas - 0.5) * espalha + rng.entre(-0.02, 0.02), y: rng.entre(-0.05, 0.05) }));

/** Cristal de cinco lados. */
export const cristal = (raio: number, alto: number, mat: Material): Malha => torno([[raio * 0.75, 0], [raio, alto * 0.65], [0, alto]], mat, { lados: 5 });
/** Um maço deles, aberto em leque; o maior fica no meio. */
export const cristais = (rng: Rng, quantos: number, alto: number, mats: Material[]): Malha =>
  repetir(quantos, (i) => {
    const giro = (i / Math.max(1, quantos - 1)) * 2 * Math.PI + rng.entre(-0.3, 0.3);
    const h = i === 0 ? alto : alto * rng.entre(0.35, 0.72);
    const longe = i === 0 ? 0 : alto * 0.14;
    return colocar(cristal(h * rng.entre(0.13, 0.18), h, mats[i % mats.length]!), {
      x: Math.cos(giro) * longe, y: Math.sin(giro) * longe, giro: giro + DEITADO, tombo: i === 0 ? rng.entre(-0.08, 0.08) : rng.entre(0.25, 0.55),
    });
  });

/* Caveiras */

const DENTE = manchado('#d8cda8', 0.08);
/** Um dente a cada quatro pontos, com o vão escuro entre eles. */
const DENTES = material((x, y) => (x % 4 === 3 ? cor('#17110d') : vezes(cor('#d8cda8'), 0.94 + 0.12 * grao(x >> 2, y))));
const CHIFRE = manchado('#4a3a3c', 0.25);
const BRASA_DO_OLHO = aceso('#ff5a34', 0.2);
type Contorno = readonly (readonly [number, number])[];
/** O buraco de um olho, em volta do centro dele; o `x` cresce para fora. */
const ORBITA: Contorno = [[-0.017, 0.002], [-0.008, -0.013], [0.01, -0.014], [0.018, -0.002], [0.016, 0.011], [-0.012, 0.013]];
const ORBITA_BRAVA: Contorno = [[-0.017, 0.002], [-0.008, -0.013], [0.01, -0.014], [0.018, -0.002], [0.016, 0.018], [-0.012, 0.004]];

/** Contorno chato de frente para a sala, como a `plaquinha`, mas de qualquer forma. */
const recorte = (contorno: Contorno, y: number, mat: Material): Face =>
  face(contorno.map(([x, z]) => [x, y, z]), contorno.map(([x, z]) => [x * 32, z * 32]), mat, [0, y + 9, 0]);
const orbitas = (contorno: Contorno, mat: Material, y: number): Malha => dosDois((l) => [recorte(contorno.map(([x, z]) => [l * (0.029 + x), 0.086 + z]), y, mat)]);
/** Anéis de oito cantos, de baixo para cima, tampados no alto: altura, meia largura, frente e costas. */
const casco = (aneis: readonly (readonly [z: number, meia: number, frente: number, costas: number])[], mat: Material): Malha => {
  const cantos = aneis.map(([z, meia, frente, costas]): Vetor[] => {
    const canto = (costas - frente) * 0.3;
    const lado = (l: number): Vetor[] => [[l * meia * 0.6, frente, z], [l * meia, frente + canto, z], [l * meia, costas - canto, z], [l * meia * 0.6, costas, z]];
    return [...lado(1), ...lado(-1).reverse()];
  });
  const emVolta = aneis.slice(1).flatMap((cima, k) => {
    const baixo = aneis[k]!;
    // O que afina olha para cima; o que alarga, para baixo.
    const dentro: Vetor = [0, (baixo[2] + baixo[3]) / 2, (baixo[0] + cima[0]) / 2 - (baixo[1] - cima[1]) * 2];
    return repetir(8, (i) => {
      const j = (i + 1) % 8;
      const uv = [[i * 2, baixo[0] * 90], [i * 2 + 2, baixo[0] * 90], [i * 2 + 2, cima[0] * 90], [i * 2, cima[0] * 90]] as const;
      return [face([cantos[k]![i]!, cantos[k]![j]!, cantos[k + 1]![j]!, cantos[k + 1]![i]!], [...uv], mat, dentro)];
    });
  });
  const alto = cantos.at(-1)!;
  return [...emVolta, face(alto, alto.map(([x, y]) => [x * 90, y * 90] as const), mat, [0, 0, -9])];
};
/** Uma fileira de seis dentes, dobrada no meio para acompanhar o arco da boca. */
const fileira = (z: number, alto: number, meia: number, y: number): Malha =>
  dosDois((l) => [face([[0, y, z], [l * meia, y + 0.009, z], [l * meia, y + 0.009, z + alto], [0, y, z + alto]], [[0, 4], [11.9, 4], [11.9, 0], [0, 0]], DENTES, [0, 9, z])]);
/** O que falta numa caveira. O buraco na testa aparece de frente; a metade perdida mostra o escuro de dentro. */
export type Estrago = 'inteira' | 'sem_mandibula' | 'furada' | 'rachada' | 'sem_topo' | 'meia';
/** Os que se repetem na lista saem mais. */
const QUEBRADAS: Estrago[] = ['sem_mandibula', 'sem_mandibula', 'furada', 'furada', 'rachada', 'sem_topo', 'meia'];
/** De uma caveira sozinha: metade das vezes, inteira. */
export const estragoDeUma = (rng: Rng): Estrago => (rng.chance(0.5) ? 'inteira' : sortear(rng, QUEBRADAS));
/** A metade de caveira só faz sentido pousada sozinha no chão: empilhada, parece um erro. */
const NA_PILHA = QUEBRADAS.filter((e) => e !== 'meia');
/** De várias juntas: metade sempre quebrada, cada uma de um jeito, para a pilha nunca sair toda igual. */
export function estragosDaPilha(rng: Rng, quantas: number): Estrago[] {
  const quebradas = rng.embaralhar(NA_PILHA);
  return rng.embaralhar(Array.from({ length: quantas }, (_, i) => (i % 2 ? 'inteira' : quebradas[(i / 2) % quebradas.length]!)));
}

const ANEIS_DO_CRANIO = [[0.046, 0.04, -0.07, 0.01], [0.06, 0.048, -0.074, 0.04], [0.072, 0.066, -0.071, 0.06], [0.094, 0.063, -0.07, 0.075], [0.104, 0.071, -0.08, 0.08], [0.128, 0.068, -0.066, 0.078], [0.146, 0.05, -0.042, 0.06], [0.155, 0.024, -0.014, 0.03]] as const;
/** Logo acima dos olhos: dali para cima é a tampa que cai. */
const ANEIS_SEM_TOPO = 5;
/** A testa dobra nesta altura: o que se desenha nela vem em duas partes, uma de cada lado da dobra. */
const DOBRA = 0.128;
const BURACO: Contorno[] = [
  [[-0.008, 0.113], [0.004, 0.106], [0.022, 0.109], [0.039, 0.106], [0.04, DOBRA], [-0.014, DOBRA]],
  [[-0.014, DOBRA], [0.039, DOBRA], [0.031, 0.137], [0.02, 0.135], [0.012, 0.143], [-0.002, 0.136]],
];
/** Do alto da cabeça até o olho. */
const TRINCA: Contorno[] = [
  [[-0.021, DOBRA], [-0.012, DOBRA], [-0.018, 0.12], [-0.01, 0.113], [-0.022, 0.105], [-0.026, 0.105], [-0.019, 0.113], [-0.028, 0.12]],
  [[-0.021, DOBRA], [-0.012, DOBRA], [-0.001, 0.137], [-0.006, 0.145], [-0.01, 0.137]],
];
const frenteDaTesta = (z: number): number => -0.0815 + (Math.min(z, DOBRA) - 0.104) * 0.583 + Math.max(0, z - DOBRA) * 1.333;
const naTesta = (partes: Contorno[]): Malha =>
  partes.map((contorno) => ({ ...recorte(contorno, -0.08, ESCURO), pontos: contorno.map(([x, z]): Vetor => [x, frenteDaTesta(z), z]) }));

/** Tira o que passa de `limite` no eixo x, cortando as faces na linha. */
const cortar = (malha: Malha, limite: number): Malha =>
  malha.flatMap((f): Malha => {
    const [pontos, uv]: [Vetor[], (readonly [number, number])[]] = [[], []];
    f.pontos.forEach((p, i) => {
      const j = (i + 1) % f.pontos.length;
      const [q, a, b] = [f.pontos[j]!, f.uv[i]!, f.uv[j]!];
      if (p[0] <= limite) { pontos.push(p); uv.push(a); }
      if (p[0] <= limite !== q[0] <= limite) {
        const t = (limite - p[0]) / (q[0] - p[0]);
        pontos.push([limite, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
        uv.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    });
    return pontos.length < 3 ? [] : [{ ...f, pontos, uv }];
  });

/** Testa larga, maçãs do rosto, nariz, dentes e a mandíbula separada, com o que o `estrago` tirou. */
const montar = (osso: Material, olhos: Malha, estrago: Estrago): Malha => {
  const aneis = estrago === 'sem_topo' ? ANEIS_DO_CRANIO.slice(0, ANEIS_SEM_TOPO) : ANEIS_DO_CRANIO;
  const cranio = [
    ...casco(aneis, osso),
    ...olhos,
    recorte([[-0.009, 0.056], [0, 0.06], [0.009, 0.056], [0.003, 0.074], [-0.003, 0.074]], -0.079, ESCURO),
    ...fileira(0.034, 0.014, 0.034, -0.0755),
  ];
  const mandibula = [
    // O escuro de dentro da boca.
    ...colocar(bloco(0.07, 0.05, 0.034, ESCURO), { y: -0.036, z: 0.018 }),
    ...casco([[0, 0.028, -0.066, -0.02], [0.012, 0.042, -0.072, 0], [0.022, 0.044, -0.068, 0.01]], osso),
    ...dosDois((l) => colocar(bloco(0.012, 0.03, 0.05, osso), { x: l * 0.046, z: 0.014 })),
    ...fileira(0.019, 0.012, 0.032, -0.0735),
  ];
  if (estrago === 'sem_mandibula') return colocar(cranio, { z: -0.034 });
  if (estrago === 'furada') return [...cranio, ...mandibula, ...naTesta(BURACO)];
  if (estrago === 'rachada') return [...cranio, ...mandibula, ...naTesta(TRINCA)];
  if (estrago === 'sem_topo') {
    const [z, meia, frente, costas] = ANEIS_DO_CRANIO[ANEIS_SEM_TOPO - 1]!;
    return [
      ...cranio,
      ...mandibula,
      // O oco, e as pontas do osso que sobraram em volta dele.
      ...casco([[z, meia * 0.8, frente * 0.8, costas * 0.8], [z + 0.001, meia * 0.8, frente * 0.8, costas * 0.8]], ESCURO),
      ...([[-0.045, -0.05, 0.022], [0.02, -0.066, 0.012], [0.058, 0.01, 0.026], [-0.05, 0.04, 0.016], [0.015, 0.068, 0.024]] as const)
        .flatMap(([x, y, alto]) => colocar(torno([[0.017, 0], [0, alto]], osso, { lados: 4 }), { x, y, z: z - 0.002 })),
    ];
  }
  if (estrago === 'meia') {
    // Só um lado da cabeça, sem a mandíbula: o corte mostra o oco.
    const contorno: Vetor[] = [
      ...ANEIS_DO_CRANIO.map(([z, , frente]): Vetor => [0.012, frente + 0.002, z]),
      ...[...ANEIS_DO_CRANIO].reverse().map(([z, , , costas]): Vetor => [0.012, costas - 0.002, z]),
    ];
    return colocar([...cortar(cranio, 0.012), face(contorno, contorno.map(([, y, z]) => [y * 32, z * 32] as const), ESCURO, [-9, 0, 0.1])], { z: -0.034 });
  }
  return [...cranio, ...mandibula];
};
/** Caveira de poucas faces, para as paredes cheias delas. Olha para a sala (-y). */
export const caveira = (osso: Material, estrago: Estrago = 'inteira'): Malha => montar(osso, orbitas(ORBITA, ESCURO, -0.0785), estrago);
/** A caveira das paredes do Abismo: chifres, presas, olhar bravo e brasa nas órbitas. */
export const caveiraDemoniaca = (osso: Material, estrago: Estrago = 'inteira'): Malha => {
  // Partida ao meio, perderia o olhar: fica sem a mandíbula e com um chifre quebrado.
  const chifreQuebrado = estrago !== 'inteira' && estrago !== 'furada';
  return [
    ...montar(osso, [
      ...orbitas(ORBITA_BRAVA, ESCURO, -0.0785),
      ...orbitas(ORBITA_BRAVA.map(([x, z]) => [x * 0.42, z * 0.42] as const), BRASA_DO_OLHO, -0.081),
    ], estrago === 'meia' ? 'sem_mandibula' : estrago),
    ...colocar(dosDois((l) => [
      recorte([[l * 0.019, 0.048], [l * 0.033, 0.048], [l * 0.026, 0.022]], -0.077, DENTE),
      ...(estrago === 'sem_topo' ? [] : l === 1 && chifreQuebrado
        ? tubo([[l * 0.05, -0.02, 0.125], [l * 0.072, -0.027, 0.134]], [0.017, 0.013], CHIFRE, 4)
        : tubo([[l * 0.05, -0.02, 0.125], [l * 0.078, -0.03, 0.138], [l * 0.09, -0.045, 0.158], [l * 0.086, -0.058, 0.18]], [0.017, 0.014, 0.009, 0.002], CHIFRE, 4)),
    ]), { z: estrago === 'sem_mandibula' || estrago === 'meia' ? -0.034 : 0 }),
  ];
};
/** Uma face só, de frente para a sala: olho, runa, lombada. */
export const plaquinha = (x: number, z: number, largura: number, alto: number, y: number, mat: Material): Face =>
  face([[x - largura / 2, y, z], [x + largura / 2, y, z], [x + largura / 2, y, z + alto], [x - largura / 2, y, z + alto]], [[0, alto * 32], [largura * 32, alto * 32], [largura * 32, 0], [0, 0]], mat, [x, y + 9, z]);

/** Raiz, galho ou tentáculo: sai de `de` e afina até `ate`, com uma barriga no meio do caminho. */
export const galho = (rng: Rng, de: Vetor, ate: Vetor, raio: number, mat: Material, torto = 0.12): Malha => {
  const no = (t: number): Vetor => [0, 1, 2].map((e) => (de[e] ?? 0) + ((ate[e] ?? 0) - (de[e] ?? 0)) * t + (t > 0 && t < 1 ? rng.entre(-torto, torto) : 0)) as unknown as Vetor;
  return tubo([no(0), no(0.35), no(0.7), no(1)], [raio, raio * 0.75, raio * 0.45, 0.006], mat, 6);
};
export const espinho = (alto: number, mat: Material, curva = 0.25): Malha =>
  tubo([[0, 0, 0], [0, alto * curva * 0.3, alto * 0.4], [0, alto * curva, alto * 0.75], [0, alto * curva * 2, alto]], [alto * 0.13, alto * 0.1, alto * 0.055, 0.004], mat);
export const pedregulhos = (rng: Rng, m: Medidas, quantos: number, mat: Material, y = 0.3): Malha =>
  repetir(quantos, () => colocar(pedra(rng, rng.entre(0.05, 0.11), rng.entre(0.05, 0.13), mat), { x: rng.entre(-1, 1) * (m.largura / 2 - 0.2), y: rng.entre(0.16, Math.max(0.2, Math.min(m.fundo - 0.2, y))) }));
/** Corrente que desce do teto. */
export const corrente = (de: number, ate: number, mat: Material): Malha =>
  repetir(Math.round((de - ate) / 0.09), (i) => colocar(bloco(i % 2 ? 0.02 : 0.05, i % 2 ? 0.05 : 0.02, 0.085, mat), { z: de - (i + 1) * 0.09 }));
