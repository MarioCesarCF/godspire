/**
 * Os objetos com volume da primeira pessoa: malhas de poucas faces com texturas de 16 × 16, na mesma escala de ponto
 * das paredes (32 por casa). Tudo é feito por código, sem arquivo de desenho. A unidade é a casa; `z` aponta para cima.
 */
import { criarRng, type Rng } from '../engine/rng';
import type { ArmadilhaId } from '../engine/types';

export type Vetor = readonly [number, number, number];

export interface Material {
  pontos: Uint8ClampedArray;
  /** Tem luz própria: não escurece longe da tocha. */
  aceso: boolean;
}

export interface Face {
  pontos: Vetor[];
  /** Em pontos da textura, que se repete. */
  uv: (readonly [number, number])[];
  material: Material;
  normal: Vetor;
  /** Folha e pano aparecem pelos dois lados. */
  doisLados?: boolean;
}

export type Malha = Face[];

/** Lado das texturas daqui, em pontos. */
export const LADO_DO_MATERIAL = 16;
const N = LADO_DO_MATERIAL;

/* Texturas */

type Cor = readonly [number, number, number];
const cor = (hex: string): Cor => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Cor;
const vezes = ([r, g, b]: Cor, f: number): Cor => [r * f, g * f, b * f];

/** De 0 a 1, sempre o mesmo para o mesmo ponto. */
function grao(x: number, y: number, semente = 0): number {
  let h = Math.imul(x + 17, 374761393) ^ Math.imul(y + 31, 668265263) ^ Math.imul(semente + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function material(pinta: (x: number, y: number) => Cor | null, aceso = false): Material {
  const pontos = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = pinta(x, y);
      if (c) pontos.set([...c, 255], (y * N + x) * 4);
    }
  }
  return { pontos, aceso };
}

/** Manchas de dois pontos com um grão fino por cima: pedra, barro, folhagem. */
const manchado = (hex: string, forca = 0.3, semente = 0): Material => {
  const base = cor(hex);
  return material((x, y) => vezes(base, 1 + (0.6 * grao(x >> 1, y >> 1, semente) + 0.4 * grao(x, y, semente) - 0.5) * 2 * forca));
};
const liso = (hex: string, aceso = false): Material => material(() => cor(hex), aceso);

/** Tábuas em pé com a moldura, os pregos e a trava na diagonal. */
const CAIXOTE = material((x, y) => {
  const borda = Math.min(x, y, 15 - x, 15 - y);
  const veio = 0.88 + 0.24 * grao(x, y >> 2);
  if (borda < 3) {
    const prego = (x === 1 || x === 14) && (y === 1 || y === 14);
    return prego ? cor('#3a3230') : vezes(cor('#a8743c'), veio * (borda === 2 ? 0.55 : 1));
  }
  if (Math.abs(x - y) < 2) return vezes(cor('#a06c36'), veio * (x - y === -1 ? 0.75 : 1));
  return vezes(cor('#7a4f27'), veio * (x % 4 === 2 ? 0.55 : 1));
});
const TABUA = material((x, y) => vezes(cor('#8a5c30'), (0.8 + 0.35 * grao(x >> 2, y)) * (y === 0 ? 0.6 : 1)));
const ADUELA = material((x, y) => vezes(cor('#8a5528'), (0.85 + 0.3 * grao(x, y >> 2)) * (x % 4 === 0 ? 0.5 : 1)));
const FERRO = material((x, y) => vezes(cor('#6c7078'), (0.8 + 0.35 * grao(x, y)) * (y % 8 === 0 ? 0.7 : 1)));
const ESCURO = liso('#17110d');
const CASCA = material((x, y) => vezes(cor('#5f4128'), (0.7 + 0.5 * grao(x, y >> 2)) * (x % 5 === 0 ? 0.6 : 1)));
const ANEIS = material((x, y) => {
  const r = Math.hypot(x - 7.5, y - 7.5);
  return vezes(cor('#c09058'), Math.floor(r) % 2 ? 1 : 0.76);
});
const BARRO = manchado('#b06a3e', 0.18);
const FAIXA = material((x, y) => vezes(cor(x % 4 < 2 ? '#e2c08a' : '#7c3a22'), 0.9 + 0.2 * grao(x, y)));
const CERA = manchado('#eadfbe', 0.1);
const CHAMA = liso('#ffd06a', true);
const MARMORE = material((x, y) => vezes(cor('#b9b1a2'), (0.85 + 0.25 * grao(x >> 1, y >> 1)) * (x % 4 === 0 ? 0.68 : 1)));
const BLOCO = manchado('#aaa294', 0.16);
const CHAPEU = material((x, y) => (grao(Math.floor(x / 3), Math.floor(y / 3), 4) > 0.86 ? cor('#f3e3c2') : vezes(cor('#b8402c'), 0.88 + 0.24 * grao(x, y))));
const TALO = manchado('#dccdac', 0.12);
const FOLHAGEM = material((x, y) => vezes(cor('#4f7a34'), [0.5, 0.8, 1.05, 1.35][Math.floor(grao(x, y, 2) * 4)] ?? 1));
/** Folíolos dos dois lados da haste, mais curtos perto da ponta. */
const FRONDE = material((x, y) => {
  const longe = Math.abs(x - 7.5);
  if (longe < 1) return cor('#3c5a26');
  if (longe > 7 * (1 - y / 17) || y % 3 === 2) return null;
  return vezes(cor('#5f9038'), 0.75 + 0.5 * grao(x, y));
});
const PANO = material((x, y) => vezes(cor('#a58a5c'), (0.88 + 0.2 * grao(x >> 1, y)) * (x === 0 ? 0.65 : 1)));
const COBERTOR = material((x, y) => vezes(cor(y % 8 < 2 ? '#d8b25a' : '#8a3a2c'), 0.85 + 0.25 * grao(x, y)));
const BRASA = material((x, y) => (grao(x >> 1, y >> 1, 9) > 0.45 ? cor('#ff9a3c') : cor('#a8331a')), true);

const OSSO = manchado('#b5aa8a', 0.18);
const OSSO_VELHO = manchado('#978b6c', 0.18);

/* Formas */

const menos = (a: Vetor, b: Vetor): Vetor => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const escalar = (a: Vetor, b: Vetor): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A normal sempre aponta para longe de `dentro`: as formas daqui são convexas. */
function face(pontos: Vetor[], uv: Face['uv'], mat: Material, dentro: Vetor): Face {
  const [a, b, c] = pontos;
  if (!a || !b || !c) throw new Error('Face sem três pontos');
  const [u, v] = [menos(b, a), menos(c, a)];
  const n: Vetor = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const tamanho = (Math.hypot(...n) || 1) * (escalar(n, menos(a, dentro)) < 0 ? -1 : 1);
  return { pontos, uv, material: mat, normal: [n[0] / tamanho, n[1] / tamanho, n[2] / tamanho] };
}

const INTEIRA: Face['uv'] = [[0, 16], [16, 16], [16, 0], [0, 0]];

/** Caixa com o pé em z = 0. Sem `esticar`, cada lado mostra a textura inteira. */
function bloco(largura: number, fundo: number, alto: number, mat: Material, esticar = false): Malha {
  const [x, y] = [largura / 2, fundo / 2];
  const lado = (pontos: Vetor[], w: number, h: number): Face =>
    face(pontos, esticar ? [[0, h * 32], [w * 32, h * 32], [w * 32, 0], [0, 0]] : INTEIRA, mat, [0, 0, alto / 2]);
  return [
    lado([[-x, -y, 0], [x, -y, 0], [x, -y, alto], [-x, -y, alto]], largura, alto),
    lado([[-x, y, 0], [x, y, 0], [x, y, alto], [-x, y, alto]], largura, alto),
    lado([[-x, -y, 0], [-x, y, 0], [-x, y, alto], [-x, -y, alto]], fundo, alto),
    lado([[x, -y, 0], [x, y, 0], [x, y, alto], [x, -y, alto]], fundo, alto),
    lado([[-x, -y, alto], [x, -y, alto], [x, y, alto], [-x, y, alto]], largura, fundo),
    lado([[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], largura, fundo),
  ];
}

interface Torneado {
  lados?: number;
  /** Quantas vezes a textura dá a volta. */
  voltas?: number;
  /** Aumenta ou diminui o raio de cada lado: pedra irregular, dente de engrenagem. */
  raio?: (lado: number) => number;
  /** Sobe ou desce a borda de cima em cada lado: coluna quebrada. */
  borda?: (lado: number) => number;
  tampa?: Material;
}

/** Gira o perfil (raio, altura), de baixo para cima, em volta do eixo. */
function torno(perfil: (readonly [number, number])[], mat: Material, t: Torneado = {}): Malha {
  const { lados = 8, voltas = 2, raio = () => 1, borda = () => 0, tampa = mat } = t;
  const ultimo = perfil.length - 1;
  const ponto = (anel: number, lado: number): Vetor => {
    const [r, z] = perfil[anel] ?? [0, 0];
    const angulo = (lado / lados) * 2 * Math.PI;
    const longe = r * raio(lado % lados);
    return [Math.cos(angulo) * longe, Math.sin(angulo) * longe, z + (anel === ultimo ? borda(lado % lados) : 0)];
  };
  const malha: Malha = [];
  let v = 0;
  for (let anel = 0; anel < ultimo; anel++) {
    const [[r0, z0], [r1, z1]] = [perfil[anel] ?? [0, 0], perfil[anel + 1] ?? [0, 0]];
    const [v0, v1] = [v, v + Math.hypot(r1 - r0, z1 - z0) * 32];
    v = v1;
    for (let i = 0; i < lados; i++) {
      const [u0, u1] = [(i / lados) * voltas * N, ((i + 1) / lados) * voltas * N];
      // Onde o perfil fecha, a face olha para cima; onde abre, para baixo.
      const dentro: Vetor = [0, 0, (z0 + z1) / 2 + (r1 - r0) * 2];
      const pontos: Vetor[] = [ponto(anel, i), ponto(anel, i + 1), ponto(anel + 1, i + 1), ponto(anel + 1, i)];
      const uv: Face['uv'] = [[u0, -v0], [u1, -v0], [u1, -v1], [u0, -v1]];
      if (r1 === 0) malha.push(face(pontos.slice(0, 3), uv.slice(0, 3), mat, dentro));
      else if (r0 === 0) malha.push(face([pontos[0]!, pontos[2]!, pontos[3]!], [uv[0]!, uv[2]!, uv[3]!], mat, dentro));
      else malha.push(face(pontos, uv, mat, dentro));
    }
  }
  const [r, z] = perfil[ultimo] ?? [0, 0];
  if (r > 0) {
    const anel = Array.from({ length: lados }, (_, i) => ponto(ultimo, i));
    const naTampa = ([x, y]: Vetor): readonly [number, number] => [8 + (x / r) * 7.4, 8 + (y / r) * 7.4];
    anel.forEach((p, i) => {
      const q = anel[(i + 1) % lados] ?? p;
      malha.push(face([p, q, [0, 0, z]], [naTampa(p), naTampa(q), [8, 8]], tampa, [0, 0, z - 9]));
    });
  }
  return malha;
}

interface Colocacao {
  x?: number;
  y?: number;
  z?: number;
  /** Em volta do eixo vertical, em radianos. */
  giro?: number;
  /** Tomba para a frente antes de girar; meia volta de π deita o que estava em pé. */
  tombo?: number;
  escala?: number;
}

export function colocar(malha: Malha, { x = 0, y = 0, z = 0, giro = 0, tombo = 0, escala = 1 }: Colocacao): Malha {
  const [cg, sg, ct, st] = [Math.cos(giro), Math.sin(giro), Math.cos(tombo), Math.sin(tombo)];
  const virar = ([a, b, c]: Vetor): Vetor => {
    const [b2, c2] = [b * ct - c * st, b * st + c * ct];
    return [a * cg - b2 * sg, a * sg + b2 * cg, c2];
  };
  return malha.map((f) => ({
    ...f,
    normal: virar(f.normal),
    pontos: f.pontos.map((p) => {
      const [a, b, c] = virar(p);
      return [a * escala + x, b * escala + y, c * escala + z] as const;
    }),
  }));
}

const DEITADO = Math.PI / 2;

function pedra(rng: Rng, raio: number, alto: number, mat: Material): Malha {
  const fatores = Array.from({ length: 7 }, () => rng.entre(0.78, 1.18));
  return torno([[raio * 0.85, 0], [raio, alto * 0.35], [raio * 0.8, alto * 0.78], [raio * 0.4, alto]], mat, {
    lados: 7,
    raio: (i) => fatores[i] ?? 1,
  });
}

/** Várias cópias em volta do meio, cada uma com seu tamanho. */
function monte(rng: Rng, quantas: number, raio: number, fazer: (i: number) => Malha): Malha {
  const inicio = rng.entre(0, 6);
  return Array.from({ length: quantas }, (_, i) => {
    const angulo = inicio + (i / quantas) * 2 * Math.PI + rng.entre(-0.4, 0.4);
    const longe = i === 0 ? 0 : raio * rng.entre(0.75, 1.1);
    return colocar(fazer(i), { x: Math.cos(angulo) * longe, y: Math.sin(angulo) * longe, giro: rng.entre(0, 6) });
  }).flat();
}

const pedras = (hex: string) => (rng: Rng): Malha => {
  const mat = manchado(hex, 0.28);
  return monte(rng, 4, 0.17, (i) => pedra(rng, i === 0 ? 0.14 : rng.entre(0.05, 0.09), i === 0 ? 0.2 : rng.entre(0.05, 0.11), mat));
};

function cogumelo(altura: number): Malha {
  const r = altura * 0.55;
  return [
    ...torno([[altura * 0.13, 0], [altura * 0.1, altura * 0.75]], TALO, { lados: 6, voltas: 1 }),
    // Por baixo do chapéu, as lâminas claras.
    ...torno([[altura * 0.1, altura * 0.72], [r, altura * 0.66]], TALO, { lados: 9, tampa: TALO }),
    ...colocar(torno([[r, 0], [r * 0.88, r * 0.38], [r * 0.5, r * 0.66], [0, r * 0.76]], CHAPEU, { lados: 9 }), { z: altura * 0.66 }),
  ];
}
const cogumelos = (rng: Rng): Malha =>
  monte(rng, 4, 0.17, (i) => colocar(cogumelo(i === 0 ? 0.34 : rng.entre(0.13, 0.22)), { tombo: rng.entre(-0.15, 0.15) }));

const caixote = (lado: number): Malha => bloco(lado, lado, lado, CAIXOTE);
const caixotes = (rng: Rng): Malha => [
  ...caixote(0.4),
  ...colocar(caixote(0.27), { x: 0.02, y: -0.03, z: 0.4, giro: rng.entre(0.25, 0.7) }),
];

/** Sem tampa e com um lado arrancado; a tampa ficou encostada nele. */
function caixoteAberto(): Malha {
  const painel = (): Malha => bloco(0.4, 0.035, 0.34, CAIXOTE);
  return [
    ...bloco(0.4, 0.4, 0.03, TABUA, true),
    ...colocar(painel(), { y: 0.185 }),
    ...colocar(painel(), { x: 0.185, giro: DEITADO }),
    ...colocar(painel(), { x: -0.185, giro: DEITADO }),
    ...colocar(bloco(0.4, 0.035, 0.12, TABUA, true), { y: -0.185 }),
    ...colocar(bloco(0.38, 0.03, 0.38, CAIXOTE), { x: 0.05, y: -0.33, giro: 0.2, tombo: -0.42 }),
  ];
}

function barril(): Malha {
  const perfil: [number, number][] = [[0.15, 0], [0.185, 0.12], [0.195, 0.22], [0.185, 0.32], [0.15, 0.44]];
  const aro = (z: number, r0: number, r1: number): Malha =>
    torno([[r0, z], [r1, z + 0.045]], FERRO, { lados: 12, voltas: 3 }).slice(0, 12);
  return [
    ...torno(perfil.slice(), ADUELA, { lados: 12, voltas: 3, tampa: ANEIS }),
    ...aro(0.03, 0.166, 0.18),
    ...aro(0.13, 0.194, 0.2),
    ...aro(0.27, 0.2, 0.194),
    ...aro(0.365, 0.18, 0.166),
  ];
}

const VASO: [number, number][] = [[0.07, 0], [0.13, 0.08], [0.15, 0.16], [0.14, 0.2]];
const vaso = (): Malha => [
  ...torno(VASO, BARRO, { lados: 10 }),
  ...torno([[0.142, 0.2], [0.12, 0.25]], FAIXA, { lados: 10 }),
  ...torno([[0.12, 0.25], [0.065, 0.3], [0.06, 0.33], [0.09, 0.37]], BARRO, { lados: 10, tampa: ESCURO }),
];
function vasoQuebrado(rng: Rng): Malha {
  const dentes = Array.from({ length: 10 }, () => rng.entre(-0.07, 0.06));
  const caco = (i: number): Malha => {
    const angulo = 1 + i * 1.9;
    return colocar(torno([[0.055, 0], [0.05, 0.015]], BARRO, { lados: 3 }), { x: Math.cos(angulo) * 0.22, y: Math.sin(angulo) * 0.2, giro: angulo * 2 });
  };
  return [...torno(VASO, BARRO, { lados: 10, borda: (i) => dentes[i] ?? 0, tampa: ESCURO }), ...[0, 1, 2].flatMap(caco)];
}

const velas = (rng: Rng): Malha =>
  [...torno([[0.15, 0], [0.12, 0.02]], CERA, { lados: 9 }), ...monte(rng, 5, 0.09, (i) => {
    const alto = i === 0 ? 0.24 : rng.entre(0.07, 0.18);
    return [
      ...torno([[0.028, 0], [0.025, alto]], CERA, { lados: 6, voltas: 1 }),
      ...colocar(torno([[0.006, 0], [0.014, 0.018], [0, 0.055]], CHAMA, { lados: 5 }), { z: alto + 0.005 }),
    ];
  })];

function coluna(rng: Rng, alto: number): Malha {
  const dentes = Array.from({ length: 12 }, () => rng.entre(-0.09, 0.05));
  return [
    ...bloco(0.36, 0.36, 0.07, BLOCO, true),
    ...colocar(torno([[0.16, 0], [0.16, 0.03], [0.13, 0.05], [0.125, alto]], MARMORE, { lados: 12, voltas: 3, borda: (i) => dentes[i] ?? 0, tampa: BLOCO }), { z: 0.07 }),
  ];
}
/** O pé da coluna e o pedaço que caiu dela. */
const colunaCaida = (rng: Rng): Malha => [
  ...colocar(coluna(rng, 0.2), { x: 0.06 }),
  ...colocar(torno([[0.12, 0], [0.12, 0.26]], MARMORE, { lados: 12, voltas: 3, tampa: BLOCO }), { x: -0.2, y: -0.1, z: 0.12, giro: 0.5, tombo: DEITADO }),
];

const toco = (rng: Rng): Malha => [
  ...torno([[0.22, 0], [0.17, 0.07], [0.155, 0.25]], CASCA, { lados: 10, voltas: 3, raio: (i) => (i % 3 ? 0.95 : 1.08), tampa: ANEIS }),
  ...colocar(cogumelo(0.12), { x: 0.22, y: -0.08 }),
  ...colocar(cogumelo(0.08), { x: 0.2, y: -0.17, giro: rng.entre(0, 3) }),
];

const arbusto = (rng: Rng): Malha =>
  monte(rng, 5, 0.13, (i) => colocar(pedra(rng, i === 0 ? 0.17 : rng.entre(0.09, 0.13), i === 0 ? 0.36 : rng.entre(0.16, 0.26), FOLHAGEM), {}));

/** Folhas em arco: cada uma sobe do meio e cai na ponta. */
function samambaia(rng: Rng): Malha {
  const folha = (): Malha => {
    const [meia, alto] = [0.06, rng.entre(0.13, 0.27)];
    const arco: [number, number][] = [[0.01, 0], [0.13, alto], [0.25, alto * 0.95], [0.36, alto * 0.4]];
    return arco.slice(1).map(([d, z], i) => {
      const [d0, z0] = arco[i] ?? [0, 0];
      const [v0, v1] = [(i / 3) * 16, ((i + 1) / 3) * 15.9];
      return {
        ...face([[-meia, d0, z0], [meia, d0, z0], [meia, d, z], [-meia, d, z]], [[0, v0], [15.9, v0], [15.9, v1], [0, v1]], FRONDE, [0, 0, -9]),
        doisLados: true,
      };
    });
  };
  return Array.from({ length: 9 }, (_, i) => colocar(folha(), { giro: (i / 9) * 2 * Math.PI + rng.entre(-0.2, 0.2), escala: rng.entre(0.8, 1.05) })).flat();
}

/** Garras que saem do chão e se curvam para o meio. */
const raizes = (rng: Rng): Malha =>
  Array.from({ length: 6 }, (_, i) => {
    const giro = (i / 6) * 2 * Math.PI + rng.entre(-0.3, 0.3);
    const [baixo, escala] = [0.5, rng.entre(0.7, 1.1)];
    const pe = torno([[0.045, 0], [0.032, 0.2]], CASCA, { lados: 6 });
    const ponta = torno([[0.032, 0], [0, 0.2]], CASCA, { lados: 6 });
    return colocar(
      [...colocar(pe, { tombo: baixo }), ...colocar(ponta, { y: -Math.sin(baixo) * 0.19, z: Math.cos(baixo) * 0.19, tombo: -0.5 })],
      { x: Math.cos(giro) * 0.14, y: Math.sin(giro) * 0.14, giro: giro - DEITADO, escala },
    );
  }).flat();

const cristais = (hex: string) => (rng: Rng): Malha => {
  const base = cor(hex);
  // Mais claro na ponta e numa aresta por face: parece vidro.
  const vidro = material((x, y) => vezes(base, (x % 6 === 0 ? 1.35 : 0.85) + 0.2 * grao(x >> 1, y >> 2)));
  return Array.from({ length: 6 }, (_, i) => {
    const giro = (i / 5) * 2 * Math.PI + rng.entre(-0.3, 0.3);
    const [alto, fora] = i === 5 ? [0.46, 0] : [rng.entre(0.16, 0.3), 0.1];
    const r = alto * 0.17;
    return colocar(torno([[r * 0.8, 0], [r, alto * 0.68], [0, alto]], vidro, { lados: 5 }), {
      x: Math.cos(giro) * fora,
      y: Math.sin(giro) * fora,
      giro: giro + DEITADO,
      tombo: i === 5 ? 0.08 : rng.entre(0.3, 0.6),
    });
  }).flat();
};

/** Colunas de seis lados, juntas como favos. */
const basalto = (rng: Rng): Malha => {
  const [lateral, topo] = [manchado('#4a4041', 0.25), manchado('#776a67', 0.18)];
  const passo = 0.165;
  return ([[0, 0, 0.46], [1, 0, 0.3], [-1, 0, 0.22], [0.5, 0.87, 0.36], [-0.5, 0.87, 0.52], [0.5, -0.87, 0.14], [-0.5, -0.87, 0.2]] as const).flatMap(
    ([x, y, alto]) =>
      colocar(torno([[0.095, 0], [0.092, alto * rng.entre(0.85, 1.15)]], lateral, { lados: 6, tampa: topo }), { x: x * passo, y: y * passo, giro: Math.PI / 6 }),
  );
};

const roda = (raio: number): Malha => [
  ...torno([[raio, 0], [raio, 0.05]], FERRO, { lados: 20, voltas: 4, raio: (i) => (i % 4 < 2 ? 1 : 0.8) }),
  ...torno([[raio * 0.3, 0.05], [raio * 0.25, 0.08]], FERRO, { lados: 8, tampa: ESCURO }),
];
const engrenagem = (): Malha => [
  ...colocar(roda(0.19), { x: 0.02 }),
  ...colocar(roda(0.12), { x: -0.05, y: 0.02, z: 0.05, giro: 1, tombo: 0.35 }),
];
const sucata = (rng: Rng): Malha => [
  ...monte(rng, 4, 0.12, () => colocar(bloco(rng.entre(0.08, 0.2), rng.entre(0.05, 0.1), rng.entre(0.03, 0.09), FERRO, true), {})),
  ...colocar(roda(0.09), { x: 0.04, y: 0.02, z: 0.08, tombo: 0.6 }),
];
const tabuas = (rng: Rng): Malha => [
  ...colocar(bloco(0.5, 0.09, 0.03, TABUA, true), { giro: rng.entre(-0.2, 0.2) }),
  ...colocar(bloco(0.42, 0.09, 0.03, TABUA, true), { y: 0.06, z: 0.03, giro: rng.entre(0.5, 0.9) }),
  ...colocar(bloco(0.34, 0.08, 0.03, TABUA, true), { x: -0.05, y: -0.12, giro: rng.entre(-0.9, -0.5) }),
];

/** Deitado no chão, com as duas cabeças. */
function osso(comprimento: number): Malha {
  const r = 0.017;
  const cabeca = (x: number, y: number): Malha => colocar(torno([[r, 0], [r * 1.7, r * 1.2], [r, r * 2.4]], OSSO, { lados: 6 }), { x, y });
  const meio = comprimento / 2;
  return [
    ...colocar(torno([[r, 0], [r * 0.8, meio], [r, comprimento]], OSSO, { lados: 6 }), { y: meio, z: r * 1.2, tombo: DEITADO }),
    ...[-meio, meio].flatMap((y) => [...cabeca(-r, y), ...cabeca(r, y)]),
  ];
}
/** Meio enterrado e tombado para o lado, com as órbitas para a frente (-y). */
function cranio(): Malha {
  const orbita = (x: number): Malha => colocar(bloco(0.03, 0.012, 0.028, ESCURO), { x, y: -0.071, z: 0.03 });
  return colocar(
    [
      ...torno([[0.055, 0], [0.075, 0.03], [0.072, 0.065], [0.045, 0.098], [0, 0.11]], OSSO, { lados: 9 }),
      ...colocar(bloco(0.07, 0.05, 0.03, OSSO_VELHO), { y: -0.055 }),
      ...orbita(-0.026),
      ...orbita(0.026),
    ],
    { giro: 0.3 },
  );
}
/** A espinha no chão e as costelas em arco baixo, dos dois lados. */
function costelas(rng: Rng): Malha {
  const costela = (lado: 1 | -1, y: number, tamanho: number): Malha => {
    const arco: [number, number][] = [[0.015, 0.03], [0.07 * tamanho, 0.075], [0.13 * tamanho, 0.055], [0.15 * tamanho, 0]];
    return arco.slice(1).map(([x, z], i) => {
      const [x0, z0] = arco[i] ?? [0, 0];
      const pontos: Vetor[] = [[lado * x0, y - 0.011, z0], [lado * x0, y + 0.011, z0], [lado * x, y + 0.011, z], [lado * x, y - 0.011, z]];
      return { ...face(pontos, [[0, 0], [2, 0], [2, 4], [0, 4]], OSSO_VELHO, [0, y, -9]), doisLados: true };
    });
  };
  return [
    ...osso(0.36),
    ...[-0.12, -0.05, 0.02, 0.09].flatMap((y, i) => ([-1, 1] as const).filter(() => rng.chance(0.85)).flatMap((lado) => costela(lado, y, 1 - i * 0.1))),
  ];
}
/** Baixinhos, espalhados no piso. */
const ossos = (restos: (rng: Rng) => Malha) => (rng: Rng): Malha => [
  ...restos(rng),
  ...colocar(osso(rng.entre(0.16, 0.22)), { x: -0.17, y: rng.entre(-0.12, 0), giro: rng.entre(0.4, 1.2) }),
  ...colocar(osso(rng.entre(0.13, 0.18)), { x: 0.16, y: rng.entre(-0.16, -0.06), giro: rng.entre(1.6, 2.6) }),
];

/* Acampamento */

const TORA = (comprimento: number, raio: number): Malha => torno([[raio, 0], [raio, comprimento]], CASCA, { lados: 7, tampa: ANEIS });

/** A lenha em cone sobre a brasa, com um anel de pedras. As labaredas vêm de `labareda`. */
function fogueira(rng: Rng): Malha {
  const cinza = manchado('#77716a', 0.3);
  const anel = Array.from({ length: 9 }, (_, i) => {
    const angulo = (i / 9) * 2 * Math.PI;
    return colocar(pedra(rng, rng.entre(0.055, 0.07), rng.entre(0.07, 0.1), cinza), { x: Math.cos(angulo) * 0.27, y: Math.sin(angulo) * 0.27, giro: angulo });
  });
  const lenha = Array.from({ length: 6 }, (_, i) => {
    const angulo = (i / 6) * 2 * Math.PI + 0.3;
    // Sai da borda e se inclina para o meio.
    return colocar(TORA(0.3, 0.026), { x: Math.cos(angulo) * 0.18, y: Math.sin(angulo) * 0.18, giro: angulo - DEITADO, tombo: 0.72 });
  });
  return [...torno([[0.21, 0], [0.12, 0.035]], BRASA, { lados: 9 }), ...anel.flat(), ...lenha.flat()];
}

/** Pedra baixa de topo chato, boa de sentar. */
function assento(rng: Rng): Malha {
  const fatores = Array.from({ length: 9 }, () => rng.entre(0.86, 1.12));
  return torno([[0.2, 0], [0.225, 0.08], [0.21, 0.16], [0.18, 0.185]], manchado('#746d64', 0.26), {
    lados: 9,
    raio: (i) => fatores[i] ?? 1,
    tampa: manchado('#8d8579', 0.2),
  });
}

const lenha = (): Malha =>
  ([[-0.1, 0], [0, 0], [0.1, 0], [-0.05, 0.085], [0.05, 0.085], [0, 0.17]] as const).flatMap(([x, z]) =>
    colocar(TORA(0.42, 0.049), { x, y: 0.21, z: z + 0.049, tombo: DEITADO }),
  );

/** Uma lona sobre dois paus, aberta na frente. */
function tenda(): Malha {
  const [largo, fundo, alto] = [0.27, 0.27, 0.46];
  const agua = (lado: 1 | -1): Face => ({
    ...face([[lado * largo, -fundo, 0], [lado * largo, fundo, 0], [0, fundo, alto], [0, -fundo, alto]], [[0, 16], [17, 16], [17, 0], [0, 0]], PANO, [0, 0, 0]),
    doisLados: true,
  });
  const costas: Face = { ...face([[-largo, fundo, 0], [largo, fundo, 0], [0, fundo, alto]], [[1, 16], [17, 16], [9, 0]], PANO, [0, 0, 0]), doisLados: true };
  return [
    agua(1),
    agua(-1),
    costas,
    ...colocar(TORA(alto + 0.05, 0.014), { y: -fundo + 0.01 }),
    ...colocar(bloco(0.3, 0.46, 0.035, COBERTOR, true), {}),
  ];
}

const cama = (): Malha => [
  ...bloco(0.24, 0.56, 0.035, COBERTOR, true),
  ...colocar(torno([[0.055, 0], [0.055, 0.24]], PANO, { lados: 8 }), { x: 0.12, y: 0.24, z: 0.085, giro: DEITADO, tombo: DEITADO }),
];

/* Armadilhas */

/** As mesmas cores de scripts/montar-arte.py. */
const COR_DO_BOTAO: Record<ArmadilhaId, string> = { espinhos: '#e0503c', veneno: '#5cc04a', gelo: '#6cc4ec', pedra: '#e08a3c', alarme: '#f0cf5a' };
const LAJE = manchado('#5e5a58', 0.2);
const APAGADO = manchado('#3c3734', 0.2);

/** A placa no piso, com o que resta do botão em cima. */
const placaDoBotao = (resto: Malha): Malha => [
  ...bloco(0.42, 0.42, 0.025, LAJE, true),
  ...colocar(torno([[0.155, 0], [0.15, 0.006]], ESCURO, { lados: 12 }), { z: 0.025 }),
  ...colocar(resto, { z: 0.031 }),
];
/** Inteiro, brilha: vê-se de longe, também no escuro. */
const botao = (qual: ArmadilhaId): Malha =>
  placaDoBotao(torno([[0.13, 0], [0.13, 0.03], [0.1, 0.05]], manchado(COR_DO_BOTAO[qual], 0.12), { lados: 12, tampa: liso(COR_DO_BOTAO[qual], true) }));
const botaoAcionado = (): Malha => placaDoBotao(torno([[0.125, 0], [0.12, 0.004]], APAGADO, { lados: 12 }));
const botaoQuebrado = (rng: Rng): Malha => {
  const caco = (raio: number): Malha => torno([[raio, 0], [raio * 0.8, 0.02]], LAJE, { lados: 3 });
  const solto = (x: number, y: number): Malha => colocar(caco(0.035), { x, y, giro: rng.entre(0, 6) });
  return [
    ...placaDoBotao([
      ...colocar(caco(0.075), { x: -0.05, y: 0.03, giro: 0.4, tombo: 0.25 }),
      ...colocar(caco(0.06), { x: 0.06, y: -0.02, giro: 2, tombo: -0.3 }),
    ]),
    ...solto(-0.27, 0.05),
    ...solto(0.25, 0.16),
    ...solto(0.12, -0.27),
  ];
};

const ACO = material((x, y) => vezes(cor('#8d95a3'), (0.85 + 0.25 * grao(x, y)) * (x % 6 < 2 ? 1.35 : 1)));
/** Até onde a ponta chega, em casas: da parede até o peito de quem está no meio da casa. */
const ALCANCE_DOS_ESPINHOS = 0.52;

/** Três fileiras em volta do meio, apontadas para cima; `saida` diz quanto já saíram, de 0 a 1. */
export function espinhos(saida: number): Malha {
  if (saida <= 0) return [];
  return [-0.24, 0, 0.24].flatMap((y, fileira) =>
    (fileira === 1 ? [-0.3, -0.1, 0.1, 0.3] : [-0.2, 0, 0.2]).flatMap((x, i) => {
      const comprimento = ALCANCE_DOS_ESPINHOS * saida * ((i + fileira) % 2 ? 0.86 : 1);
      return colocar(torno([[0.04, 0], [0, comprimento]], ACO, { lados: 6 }), { x, y });
    }),
  );
}

/** O pé da pedra parada no teto e o vão que ela deixa no chão ao cair. */
const PEDRA = { noTeto: 0.72, noChao: 0.02, alto: 0.24 } as const;

/** A pedra na corrente; `queda` vai de 0, no teto, a 1, no chão. */
export function pedraNaCorrente(queda: number): Malha {
  const pe = PEDRA.noTeto + (PEDRA.noChao - PEDRA.noTeto) * queda;
  const topo = pe + PEDRA.alto;
  return [
    ...colocar(modelo('grande', 'pedra_do_teto'), { z: pe }),
    ...(topo < 0.98 ? colocar(bloco(0.035, 0.035, 1 - topo, FERRO, true), { z: topo, giro: 0.6 }) : []),
  ];
}
const pedraDoTeto = (rng: Rng): Malha => {
  const fatores = Array.from({ length: 9 }, () => rng.entre(0.88, 1.12));
  return torno([[0.13, 0], [0.21, 0.05], [0.22, 0.16], [0.15, PEDRA.alto]], manchado('#625c5a', 0.34), { lados: 9, raio: (i) => fatores[i] ?? 1 });
};

/** Objetos que se encostam na parede de uma sala. */
const GRANDES: Record<string, (rng: Rng) => Malha> = {
  caixa0: caixotes,
  caixa1: caixoteAberto,
  barril,
  vaso0: vaso,
  vaso1: vasoQuebrado,
  velas,
  coluna0: (rng) => coluna(rng, 0.5),
  coluna1: colunaCaida,
  toco,
  arbusto,
  samambaia,
  raizes,
  cristal0: cristais('#9fd6ee'),
  cristal1: cristais('#7fb4e6'),
  cristal_sombrio0: cristais('#9a5cd0'),
  cristal_sombrio1: cristais('#6f4bb8'),
  basalto0: basalto,
  basalto1: basalto,
  pedras_rubras0: basalto,
  pedras_rubras1: pedras('#7c3b30'),
  fogueira,
  assento,
  lenha,
  tenda,
  cama,
  ...Object.fromEntries((Object.keys(COR_DO_BOTAO) as ArmadilhaId[]).map((qual) => [`botao_${qual}`, () => botao(qual)])),
  botao_acionado: botaoAcionado,
  botao_quebrado: botaoQuebrado,
  pedra_do_teto: pedraDoTeto,
};

/** Os que ficam no chão, ao pé da parede, inclusive nos corredores. */
const PEQUENOS: Record<string, (rng: Rng) => Malha> = {
  cogumelos,
  pedras0: pedras('#8d8882'),
  pedras1: pedras('#7d766c'),
  neve0: pedras('#d8eaf4'),
  neve1: pedras('#c4dcea'),
  basalto0: pedras('#5a4d4d'),
  basalto1: pedras('#4b4040'),
  pedras_sombrias0: pedras('#5c4c70'),
  pedras_sombrias1: pedras('#4c3f60'),
  pedras_rubras0: pedras('#7c3b30'),
  pedras_rubras1: pedras('#6a3029'),
  pedras_douradas0: pedras('#dccb92'),
  pedras_douradas1: pedras('#cbb87e'),
  sucata0: sucata,
  sucata1: sucata,
  engrenagem,
  tabuas,
  ossos0: ossos((rng) => [...colocar(cranio(), { x: 0.02, y: 0.03 }), ...colocar(osso(0.2), { y: -0.14, giro: rng.entre(1, 2) })]),
  ossos1: ossos(costelas),
  ossos2: ossos(() => colocar(cranio(), { x: 0.03 })),
};

export type Porte = 'grande' | 'pequeno';
const DO_PORTE = { grande: GRANDES, pequeno: PEQUENOS };

export const temModelo = (porte: Porte, nome: string): boolean => nome in DO_PORTE[porte];

/** Formas diferentes de um mesmo objeto. */
export const VARIACOES_DO_MODELO = 3;
const prontos = new Map<string, Malha>();

export function modelo(porte: Porte, nome: string, variacao = 0): Malha {
  const chave = `${porte}/${nome}/${variacao}`;
  const pronto = prontos.get(chave);
  if (pronto) return pronto;
  const fazer = DO_PORTE[porte][nome];
  if (!fazer) throw new Error(`Objeto sem modelo: ${chave}`);
  const malha = fazer(criarRng(variacao * 7919 + nome.length * 31 + 1));
  prontos.set(chave, malha);
  return malha;
}

/* Poeira */

export const QUADROS_DA_POEIRA = 8;

/** Grãos que caem do teto até o chão, em 32 × 32. */
export function poeira(quadro: number): Uint8ClampedArray {
  const pontos = new Uint8ClampedArray(32 * 32 * 4);
  for (let i = 0; i < 26; i++) {
    const x = 9 + Math.floor(grao(i, 1) * 14);
    const y = Math.floor((grao(i, 2) + quadro / QUADROS_DA_POEIRA) * 32) % 32;
    // Um fio fino em cima, que se espalha embaixo.
    const longe = Math.round((x - 16) * (0.3 + y / 32)) + 16;
    pontos.set([...vezes(cor('#d8c8a8'), 0.7 + 0.4 * grao(i, 3)), 255], (y * 32 + longe) * 4);
  }
  return pontos;
}

/* Labaredas */

export const QUADROS_DO_FOGO = 6;
const LABAREDA: [number, Cor][] = [[0.3, cor('#fff3b8')], [0.55, cor('#ffc540')], [0.8, cor('#ee7a1e')], [1, cor('#b8321a')]];

/** Um quadro da chama, em 32 × 32 com pontos dobrados, para ficar do tamanho dos pontos da pedra. */
export function labareda(quadro: number): Uint8ClampedArray {
  const t = (quadro / QUADROS_DO_FOGO) * 2 * Math.PI;
  const pontos = new Uint8ClampedArray(32 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const [px, subida] = [(x >> 1) - 7.5, (15 - (y >> 1)) / 15];
      // Três línguas: a do meio mais alta, cada uma balançando no seu tempo.
      const forca = Math.min(
        ...[[0, 1, 0], [-3.2, 0.66, 2], [3.2, 0.6, 4]].map(([meio = 0, alto = 1, fase = 0]) => {
          const topo = alto * (0.88 + 0.12 * Math.sin(t + fase));
          if (subida > topo) return 9;
          const h = subida / topo;
          const largura = 3.6 * alto * Math.sqrt(1 - h) * (0.65 + 0.7 * Math.min(1, h * 3));
          const balanco = Math.sin(t + fase + h * 3) * 1.3 * h;
          return Math.abs(px - meio - balanco) / largura + h * 0.35;
        }),
      );
      // Uma fagulha por quadro, subindo.
      const fagulha = (x >> 1) === 4 + ((quadro * 3) % 8) && (y >> 1) === (quadro * 5) % 7;
      const tom = LABAREDA.find(([ate]) => forca <= ate)?.[1] ?? (fagulha ? cor('#ffc540') : undefined);
      if (tom) pontos.set([...tom, 255], (y * 32 + x) * 4);
    }
  }
  return pontos;
}
