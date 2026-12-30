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

/* Fundo d'água e musgo */

const NACAR = material((x, y) => vezes(cor(x % 4 === 0 ? '#a07a6c' : '#e2c4b2'), 0.85 + 0.25 * grao(x, y >> 1)));
const ESTRELA = manchado('#d8703f', 0.2);
/** Leque de abas arredondadas, meio enterrado. */
const concha = (r: number): Malha =>
  torno([[r, 0], [r * 0.86, r * 0.42], [r * 0.45, r * 0.72], [0, r * 0.8]], NACAR, { lados: 10, voltas: 3, raio: (i) => (i % 2 ? 0.86 : 1.06) });
/** Cinco braços, mais alta no meio. */
function estrelaDoMar(r: number): Malha {
  const em = (i: number, longe: number, z: number): Vetor => [Math.cos((i / 10) * 2 * Math.PI) * longe, Math.sin((i / 10) * 2 * Math.PI) * longe, z];
  const borda = (i: number): Vetor => (i % 2 ? em(i, r * 0.36, r * 0.12) : em(i, r, 0.004));
  return Array.from({ length: 10 }, (_, i) => face([[0, 0, r * 0.3], borda(i), borda(i + 1)], [[8, 8], [15, 3], [15, 13]], ESTRELA, [0, 0, -9]));
}
const conchas = (rng: Rng): Malha => [
  ...colocar(concha(0.11), { x: -0.1, y: 0.06, giro: rng.entre(0, 6), tombo: 0.35 }),
  ...colocar(concha(0.075), { x: 0.07, y: 0.12, giro: rng.entre(0, 6), tombo: -0.3 }),
  ...colocar(estrelaDoMar(0.13), { x: 0.09, y: -0.12, giro: rng.entre(0, 6) }),
];

const ALGA = material((x, y) => vezes(cor('#3f8a5a'), (0.75 + 0.4 * grao(x, y >> 1)) * (x === 7 || x === 8 ? 1.35 : 1)));
/** Fitas compridas que sobem ondulando, cada uma virada para um lado. */
const algas = (rng: Rng): Malha =>
  Array.from({ length: 8 }, (_, i) => {
    const [alto, meia, fase] = [i === 0 ? 0.5 : rng.entre(0.2, 0.42), rng.entre(0.022, 0.034), rng.entre(0, 6)];
    const trechos = 4;
    const no = (k: number) => ({ y: Math.sin(fase + k * 1.5) * 0.035 * Math.min(1, k), z: (k / trechos) * alto, meia: meia * (1 - (k / trechos) ** 3 * 0.9) });
    const fita = Array.from({ length: trechos }, (_, k) => {
      const [a, b] = [no(k), no(k + 1)];
      const pontos: Vetor[] = [[-a.meia, a.y, a.z], [a.meia, a.y, a.z], [b.meia, b.y, b.z], [-b.meia, b.y, b.z]];
      return { ...face(pontos, [[4, a.z * 32], [12, a.z * 32], [12, b.z * 32], [4, b.z * 32]], ALGA, [0, -9, 0]), doisLados: true };
    });
    const longe = i === 0 ? 0 : rng.entre(0.05, 0.17);
    return colocar(fita, { x: Math.cos(i * 2.4) * longe, y: Math.sin(i * 2.4) * longe, giro: rng.entre(0, 3) });
  }).flat();

const MUSGO = manchado('#4a6b32', 0.42);
/** Almofadas baixas que se juntam. */
const musgo = (rng: Rng): Malha =>
  monte(rng, 6, 0.14, (i) => {
    const r = i === 0 ? 0.13 : rng.entre(0.06, 0.11);
    return torno([[r, 0], [r * 0.9, r * 0.3], [r * 0.5, r * 0.55], [0, r * 0.62]], MUSGO, { lados: 8 });
  });

/* Na parede: a face dela é o plano y = 0, o lado de fora é -y e o pé do chão é z = 0. */

const ELO = manchado('#7d818a', 0.2);
/** Aro de seis lados em pé, de frente para quem olha: a face, a borda de fora e a de dentro. */
function aro(raio: number, grossura: number, fundo: number, mat = ELO): Malha {
  const lados = 8;
  const em = (i: number, r: number, y: number): Vetor => [Math.sin(((i + 0.5) / lados) * 2 * Math.PI) * r, y, -Math.cos(((i + 0.5) / lados) * 2 * Math.PI) * r];
  const [r0, r1, meio] = [raio - grossura, raio, -fundo / 2];
  return Array.from({ length: lados }, (_, i) => {
    const centro = em(i + 0.5, (r0 + r1) / 2, meio);
    const uv: Face['uv'] = [[0, 0], [3, 0], [3, 1], [0, 1]];
    return [
      face([em(i, r0, -fundo), em(i + 1, r0, -fundo), em(i + 1, r1, -fundo), em(i, r1, -fundo)], uv, mat, centro),
      face([em(i, r1, 0), em(i + 1, r1, 0), em(i + 1, r1, -fundo), em(i, r1, -fundo)], uv, mat, centro),
      face([em(i, r0, 0), em(i + 1, r0, 0), em(i + 1, r0, -fundo), em(i, r0, -fundo)], uv, mat, centro),
    ];
  }).flat();
}
/** Duas algemas penduradas de chapas presas na pedra, saindo um pouco dela. */
const correntes = (rng: Rng): Malha =>
  ([[-0.17, 6], [0.16, 3]] as const).flatMap(([x, elos]) => {
    const passo = 0.075;
    const fim = 0.86 - elos * passo;
    return [
      ...colocar(bloco(0.15, 0.035, 0.09, FERRO, true), { x, y: -0.0175, z: 0.86 }),
      // Um elo de frente e um de lado, como numa corrente.
      ...Array.from({ length: elos }, (_, i) => colocar(bloco(i % 2 ? 0.02 : 0.05, i % 2 ? 0.05 : 0.02, passo * 0.94, ELO, true), { x, y: -0.035, z: 0.86 - (i + 1) * passo })).flat(),
      ...colocar(aro(0.1, 0.032, 0.05), { x, y: -0.015, z: fim - 0.09, giro: rng.entre(-0.12, 0.12) }),
      // A sombra delas na pedra, um pouco para baixo: destaca o ferro da parede cinza.
      ...colocar(aro(0.118, 0.062, 0.004, ESCURO), { x: x + 0.012, z: fim - 0.105 }),
      ...colocar(bloco(0.075, 0.008, elos * passo, ESCURO, true), { x: x + 0.012, z: fim - 0.01 }),
    ];
  });

/** O pano em ondas, pendurado de uma vara com dois suportes: o olho no meio e a barra rasgada. */
const estandarte = (pano: string) => (): Malha => {
  const [largo, alto, topo] = [14, 21, 0.86];
  const RASGO = [6, 3, 5, 2, 0, 1, 4, 6, 5, 3, 4, 1, 2, 5];
  const pinta = (x: number, y: number): Cor | null => {
    if (x >= largo || y >= alto - (RASGO[x] ?? 0)) return null;
    const [ex, ey] = [(x - 6.5) / 4, (y - 7.5) / 3];
    if (ex * ex + ey * ey <= 1) return x === 6 || x === 7 ? cor('#1d1510') : cor('#c9a14a');
    return vezes(cor(pano), (0.9 + 0.18 * grao(x, y)) * (x === 0 || x === largo - 1 ? 0.7 : 1));
  };
  // A textura tem 16 pontos de lado: o pano vai em duas partes.
  const partes = [0, 1].map((k) => material((x, y) => pinta(x, y + k * 11)));
  const onda = (i: number, z: number): number => -0.045 - (i % 2 ? 0.035 : 0) * (topo - z + 0.25);
  const colunas = 4;
  return [
    ...colocar(torno([[0.016, 0], [0.016, 0.56]], TABUA, { lados: 6 }), { x: -0.28, y: -0.05, z: topo + 0.01, giro: DEITADO * 3, tombo: -DEITADO }),
    ...[-0.24, 0.24].flatMap((x) => colocar(bloco(0.035, 0.06, 0.045, FERRO, true), { x, y: -0.03, z: topo - 0.012 })),
    ...partes.flatMap((mat, k) =>
      Array.from({ length: colunas }, (_, i) => {
        const [y0, y1] = k === 0 ? [0, 11] : [11, alto];
        const [x0, x1] = [(i / colunas) * largo, ((i + 1) / colunas) * largo];
        const [z0, z1] = [topo - y0 / 32, topo - y1 / 32];
        const em = (n: number, px: number, z: number): Vetor => [(px - largo / 2) / 32, onda(n, z), z];
        const pontos = [em(i, x0, z1), em(i + 1, x1, z1), em(i + 1, x1, z0), em(i, x0, z0)];
        const v = y1 - y0 - 0.01;
        return { ...face(pontos, [[x0, v], [x1 - 0.01, v], [x1 - 0.01, 0], [x0, 0]], mat, [0, 9, z0]), doisLados: true };
      }),
    ),
  ];
};

/* A porta da escada: fica na parede como os de cima, com o vão entrando nela (y positivo). */

/** O vão: meia largura, onde o arco começa e quanto ele sobe. */
const VAO = { meia: 0.265, reto: 0.56, arco: 0.26 } as const;
/** Largura das pedras do batente, quanto elas saem da parede e a que profundidade fica a porta. */
const BATENTE = { largura: 0.115, saida: 0.09, recuo: 0.2 } as const;
/** Até onde a passagem entra, com a porta aberta. */
const FIM_DA_PASSAGEM = 0.92;
const LUZ_DA_ESCADA = '#ffdf9a';

/** A parede não é pintada aqui: por este buraco se vê o vão. As pedras do batente cobrem a beirada. */
export function noVaoDaPorta(x: number, z: number): boolean {
  const [meia, arco] = [VAO.meia + 0.04, VAO.arco + 0.04];
  if (Math.abs(x) >= meia) return false;
  return z <= VAO.reto || ((z - VAO.reto) / arco) ** 2 + (x / meia) ** 2 < 1;
}

/** Pedra do batente, madeira da folha e metal das ferragens, a combinar com a parede de cada bioma. */
const CORES_DA_PORTA: Record<string, { pedra: string; folha: string; metal: string }> = {
  goblins: { pedra: '#94897a', folha: '#8c5a2e', metal: '#7d818c' },
  catacumbas: { pedra: '#949284', folha: '#66503c', metal: '#74736c' },
  gelo: { pedra: '#a9cfdf', folha: '#5f8098', metal: '#dcebf2' },
  ruinas: { pedra: '#869686', folha: '#55705a', metal: '#b08a4c' },
  bosque: { pedra: '#7c6240', folha: '#86642f', metal: '#6c8a42' },
  vulcao: { pedra: '#6a5754', folha: '#4a3c38', metal: '#c8662e' },
  cidadela: { pedra: '#888e96', folha: '#5c636e', metal: '#aeb5bf' },
  elfos: { pedra: '#796492', folha: '#4a3666', metal: '#b793d6' },
  abismo: { pedra: '#7c3f39', folha: '#4a2422', metal: '#c09a50' },
  deuses: { pedra: '#e0d6bc', folha: '#b8954c', metal: '#f4e2a0' },
};

/** O contorno do vão, afastado `folga` para fora: o pé, a ombreira em pedaços iguais, o arco e a outra ombreira. */
function contornoDoVao(folga: number): [number, number][] {
  const ombreira = Array.from({ length: 4 }, (_, i): [number, number] => [VAO.meia + folga, (i / 4) * VAO.reto]);
  const arco = Array.from({ length: 8 }, (_, i): [number, number] => {
    const angulo = (i / 7) * Math.PI;
    return [Math.cos(angulo) * (VAO.meia + folga), VAO.reto + Math.sin(angulo) * (VAO.arco + folga)];
  });
  return [...ombreira, ...arco, ...ombreira.map(([x, z]): [number, number] => [-x, z]).reverse()];
}

function portaDaEscada(bioma: string, aberta: boolean): Malha {
  const cores = CORES_DA_PORTA[bioma];
  if (!cores) throw new Error(`Bioma sem porta: ${bioma}`);
  const tom = (hex: string, f: number): string =>
    `#${cor(hex).map((c) => Math.min(255, Math.round(c * f)).toString(16).padStart(2, '0')).join('')}`;
  const pedras = [manchado(cores.pedra, 0.2), manchado(tom(cores.pedra, 0.84), 0.2, 3)];
  const lateral = manchado(tom(cores.pedra, 0.6), 0.2);
  const [dentro, fora, sombra] = [contornoDoVao(0), contornoDoVao(BATENTE.largura), contornoDoVao(BATENTE.largura + 0.025)];
  /** Uma faixa que acompanha o contorno, de `y0` a `y1`; `sinal` 1 mostra o lado de fora do arco e -1, o de dentro. */
  const faixa = (linha: [number, number][], i: number, y0: number, y1: number, mat: Material, sinal: 1 | -1): Face => {
    const [[x0, z0], [x1, z1]] = [linha[i] ?? [0, 0], linha[i + 1] ?? [0, 0]];
    const comprido = Math.hypot(x1 - x0, z1 - z0) * 32;
    const meio: Vetor = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    // Do eixo do vão para fora, ou o contrário.
    const eixo: Vetor = [meio[0] * (1 - sinal * 0.5), meio[1], VAO.reto / 2 + (meio[2] - VAO.reto / 2) * (1 - sinal * 0.5)];
    return face([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], [[0, 0], [comprido, 0], [comprido, (y1 - y0) * 32], [0, (y1 - y0) * 32]], mat, eixo);
  };
  const frente = (a: [number, number][], b: [number, number][], i: number, y: number, mat: Material): Face => {
    const pontos = [a[i], a[i + 1], b[i + 1], b[i]].map(([x, z] = [0, 0]): Vetor => [x, y, z]);
    return face(pontos, pontos.map(([x, , z]) => [x * 32, -z * 32] as const), mat, [0, 9, 0.5]);
  };

  const ultimo = dentro.length - 1;
  const batente = Array.from({ length: ultimo }, (_, i) => {
    // Uma pedra mais saltada que a outra; a do meio do arco, a chave, mais que todas.
    const chave = i === (ultimo - 1) / 2;
    const saida = -(chave ? BATENTE.saida + 0.035 : i % 2 ? BATENTE.saida : BATENTE.saida - 0.02);
    const mat = pedras[chave ? 0 : i % 2] ?? lateral;
    const ate = aberta ? FIM_DA_PASSAGEM : BATENTE.recuo;
    return [
      frente(dentro, fora, i, saida, mat),
      faixa(fora, i, saida, 0, mat, 1),
      faixa(dentro, i, saida, 0, mat, -1),
      // Vão adentro, a pedra escurece.
      faixa(dentro, i, 0, BATENTE.recuo, lateral, -1),
      ...(aberta ? [faixa(dentro, i, BATENTE.recuo, ate, manchado(tom(cores.pedra, 0.42), 0.2), -1)] : []),
      frente(dentro, sombra, i, -0.003, ESCURO),
      // O topo de cada pedra que passa da vizinha.
      ...(i > 0 ? [junta(dentro[i], fora[i], saida, mat), junta(dentro[i], fora[i], -(BATENTE.saida - 0.02), mat)] : []),
    ];
  }).flat();
  /** O lado entre duas pedras vizinhas, visto de qualquer lado. */
  function junta(a: [number, number] | undefined, b: [number, number] | undefined, y: number, mat: Material): Face {
    const [[xa, za], [xb, zb]] = [a ?? [0, 0], b ?? [0, 0]];
    return { ...face([[xa, y, za], [xb, y, zb], [xb, 0, zb], [xa, 0, za]], [[0, 0], [4, 0], [4, 3], [0, 3]], mat, [0, 0, -9]), doisLados: true };
  }
  const chao = (y0: number, y1: number, z: number, mat: Material): Face =>
    face([[-VAO.meia, y0, z], [VAO.meia, y0, z], [VAO.meia, y1, z], [-VAO.meia, y1, z]], [[0, 0], [17, 0], [17, (y1 - y0) * 32], [0, (y1 - y0) * 32]], mat, [0, y0, -9]);
  const base = [
    ...batente,
    ...colocar(bloco(0.84, 0.17, 0.035, pedras[1] ?? lateral, true), { y: -0.085 }),
    chao(0, BATENTE.recuo, 0.035, lateral),
  ];

  const metal = manchado(cores.metal, 0.16);
  const madeira = (f: number): Material => material((x, y) => vezes(cor(cores.folha), f * (0.84 + 0.3 * grao(x, y >> 2))));
  const alturaDoArco = (x: number): number => VAO.reto + VAO.arco * Math.sqrt(Math.max(0, 1 - (x / VAO.meia) ** 2));

  if (aberta) {
    const degraus = 5;
    const [y0, y1] = [BATENTE.recuo + 0.1, FIM_DA_PASSAGEM - 0.1];
    const [fundo, alto] = [(y1 - y0) / degraus, 0.082];
    // Cada degrau mais claro que o de baixo: a luz vem de cima.
    const escada = Array.from({ length: degraus }, (_, i) => {
      const claro = 0.55 + i * 0.16;
      const [y, z] = [y0 + i * fundo, 0.035 + i * alto];
      const espelho = manchado(tom(cores.pedra, claro * 0.72), 0.14);
      return [
        face([[-VAO.meia, y, z], [VAO.meia, y, z], [VAO.meia, y, z + alto], [-VAO.meia, y, z + alto]], [[0, 2.6], [17, 2.6], [17, 0], [0, 0]], espelho, [0, 9, z]),
        chao(y, i === degraus - 1 ? FIM_DA_PASSAGEM : y + fundo, z + alto, manchado(tom(cores.pedra, claro * 1.1), 0.14)),
      ];
    }).flat();
    const clarao = material((x, y) => vezes(cor(LUZ_DA_ESCADA), 1 - 0.035 * y - 0.02 * Math.abs(x - 7.5)), true);
    const luz = face(
      [[-VAO.meia, FIM_DA_PASSAGEM, 0], [VAO.meia, FIM_DA_PASSAGEM, 0], [VAO.meia, FIM_DA_PASSAGEM, 1], [-VAO.meia, FIM_DA_PASSAGEM, 1]],
      INTEIRA.map(([u, v]) => [u * 0.99, v * 0.99] as const), clarao, [0, 9, 0.5],
    );
    // As folhas abertas para dentro, com a espessura à vista, quase encostadas nos lados.
    const folha = (lado: 1 | -1): Malha => {
      const [grossura, abertura] = [0.045, 0.24];
      const em = (longe: number, espessura: number, z: number): Vetor => [
        lado * (VAO.meia - 0.01 - longe * Math.sin(abertura) - espessura * Math.cos(abertura)),
        BATENTE.recuo + 0.02 + longe * Math.cos(abertura) - espessura * Math.sin(abertura),
        z,
      ];
      const [largo, meio] = [VAO.meia * 0.96, VAO.meia * 0.5];
      const topo = (longe: number): number => alturaDoArco(VAO.meia - longe) - 0.02;
      const centro = em(meio, grossura / 2, 0.3);
      const pano = (de: number, ate: number, f: number): Face =>
        face([em(de, grossura, 0.04), em(ate, grossura, 0.04), em(ate, grossura, topo(ate)), em(de, grossura, topo(de))], [[de * 32, 20], [ate * 32, 20], [ate * 32, 0], [de * 32, 0]], madeira(f), centro);
      const cinta = (z: number): Face =>
        face([em(0, grossura + 0.012, z), em(largo, grossura + 0.012, z), em(largo, grossura + 0.012, z + 0.05), em(0, grossura + 0.012, z + 0.05)], [[0, 1.6], [8, 1.6], [8, 0], [0, 0]], metal, centro);
      return [
        pano(0, meio, 0.8),
        pano(meio, largo, 0.95),
        face([em(largo, 0, 0.04), em(largo, grossura, 0.04), em(largo, grossura, topo(largo)), em(largo, 0, topo(largo))], [[0, 20], [1.5, 20], [1.5, 0], [0, 0]], madeira(1.2), centro),
        face([em(0, 0, 0.04), em(0, grossura, 0.04), em(0, grossura, topo(0)), em(0, 0, topo(0))], [[0, 20], [1.5, 20], [1.5, 0], [0, 0]], madeira(0.6), centro),
        cinta(0.16),
        cinta(0.46),
      ];
    };
    return [...base, chao(BATENTE.recuo, y0, 0.035, lateral), ...escada, luz, ...folha(1), ...folha(-1)];
  }

  // Seis tábuas, uma mais funda que a outra; mais escuras em cima e nos cantos, na sombra do batente.
  const tabuas = 6;
  const alturas = [0.03, 0.42, 0.58, 0.7, 1];
  const largura = (2 * VAO.meia) / tabuas;
  const folha = Array.from({ length: tabuas }, (_, i) => {
    const [x0, x1, y] = [-VAO.meia + i * largura, -VAO.meia + (i + 1) * largura, BATENTE.recuo - (i % 2 ? 0.014 : 0)];
    const canto = i === 0 || i === tabuas - 1 ? 0.72 : 1;
    const topo = (x: number, z: number): number => Math.min(z, alturaDoArco(x) + 0.05);
    return alturas.slice(1).map((z1, k) => {
      const z0 = alturas[k] ?? 0;
      const pontos: Vetor[] = [[x0, y, topo(x0, z0)], [x1, y, topo(x1, z0)], [x1, y, topo(x1, z1)], [x0, y, topo(x0, z1)]];
      return face(pontos, pontos.map(([x, , z]) => [(x - x0) * 32 + i * 5, -z * 32] as const), madeira(canto * ([1.08, 0.92, 0.7, 0.5][k] ?? 1) * (i % 2 ? 1.08 : 0.95)), [0, 9, 0.4]);
    });
  }).flat();
  const y = BATENTE.recuo;
  const cravo = (x: number, z: number): Malha => colocar(bloco(0.03, 0.02, 0.03, metal, true), { x, y: y - 0.045, z });
  return [
    ...base,
    ...folha,
    // A fresta entre as duas folhas.
    ...colocar(bloco(0.014, 0.018, 0.8, ESCURO, true), { y: y - 0.008, z: 0.03 }),
    ...[0.15, 0.5].flatMap((z) => [
      ...colocar(bloco(2 * VAO.meia, 0.03, 0.055, metal, true), { y: y - 0.022, z }),
      ...[-0.2, -0.1, 0.1, 0.2].flatMap((x) => cravo(x, z + 0.0125)),
    ]),
    // A fechadura: é dela que o guardião tem a chave.
    ...colocar(bloco(0.15, 0.05, 0.13, FECHADURA, true), { y: y - 0.035, z: 0.29 }),
    ...colocar(bloco(0.028, 0.012, 0.06, ESCURO), { y: y - 0.062, z: 0.32 }),
  ];
}
const FECHADURA = manchado('#f0cf7a', 0.12);

/* No teto: descem de z = 1. */

/** Cones irregulares de ponta para baixo, um maior no meio. */
const pontas = (hex: string, raio = 0.24) => (rng: Rng): Malha => {
  const base = cor(hex);
  const mat = material((x, y) => vezes(base, (x % 5 === 0 ? 1.25 : 0.85) + 0.3 * grao(x, y >> 2)));
  return monte(rng, 6, 0.17, (i) => {
    const alto = i === 0 ? rng.entre(0.36, 0.46) : rng.entre(0.13, 0.28);
    const r = alto * raio;
    const fatores = Array.from({ length: 6 }, () => rng.entre(0.8, 1.2));
    return colocar(torno([[0, 0], [r * 0.45, alto * 0.45], [r, alto]], mat, { lados: 6, voltas: 1, raio: (k) => fatores[k] ?? 1 }), { z: 1 - alto });
  });
};
const CIPO = material((x, y) => vezes(cor('#3d5a26'), 0.7 + 0.5 * grao(x, y >> 1)));
const FOLHA = material((x, y) => (Math.abs(x - 7.5) > 7.5 - Math.abs(y - 6) * 0.8 ? null : vezes(cor('#8fb548'), (0.8 + 0.35 * grao(x, y)) * (x === 7 ? 0.7 : 1))));
/** Hastes finas com folhas dos dois lados, alternadas. */
const cipos = (rng: Rng): Malha =>
  monte(rng, 5, 0.18, (i) => {
    const alto = i === 0 ? rng.entre(0.4, 0.48) : rng.entre(0.18, 0.38);
    const folha = (k: number): Face => {
      const [z, lado] = [1 - alto + k * 0.075, k % 2 ? 1 : -1];
      const pontos: Vetor[] = [[0, -0.03, z + 0.03], [0, 0.03, z + 0.03], [lado * 0.085, 0.03, z], [lado * 0.085, -0.03, z]];
      return { ...face(pontos, [[0, 0], [15.9, 0], [15.9, 12], [0, 12]], FOLHA, [0, 0, -9]), doisLados: true };
    };
    return [
      ...colocar(torno([[0.008, 0], [0.013, alto]], CIPO, { lados: 4, voltas: 1 }), { z: 1 - alto }),
      ...Array.from({ length: Math.floor(alto / 0.075) }, (_, k) => folha(k)),
    ];
  });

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
const COR_DO_BOTAO: Record<ArmadilhaId, string> = { espinhos: '#e0503c', veneno: '#5cc04a', gelo: '#6cc4ec', pedra: '#e08a3c', alarme: '#f0cf5a', jato: '#f0702c', dreno: '#a45cf0', alcapao: '#8f9cc8' };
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

/** O jato não tem botão: só o chão queimado embaixo dele. */
const chaoQueimado = (): Malha => torno([[0.34, 0], [0.3, 0.004]], manchado('#2b211c', 0.3), { lados: 11, tampa: manchado('#1c1512', 0.3) });
/** O buraco que fica depois da queda, com a borda de laje. */
const alcapaoAberto = (): Malha => [
  ...bloco(0.9, 0.9, 0.012, LAJE, true),
  ...colocar(bloco(0.78, 0.78, 0.004, ESCURO, true), { z: 0.012 }),
];

const ACO = material((x, y) => vezes(cor('#8d95a3'), (0.85 + 0.25 * grao(x, y)) * (x % 6 < 2 ? 1.35 : 1)));
/** Até onde a ponta chega, em casas: da parede até o peito de quem está no meio da casa. */
const ALCANCE_DOS_ESPINHOS = 0.52;

/** De onde sai o fogo: apontada para cima, com a base na parede. */
export const bocaDoJato = (): Malha =>
  torno([[0.13, 0], [0.13, 0.035], [0.09, 0.07], [0.06, 0.07]], ACO, { lados: 10, tampa: ESCURO });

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
  botao_jato: chaoQueimado,
  alcapao_aberto: alcapaoAberto,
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
  conchas,
  algas,
  musgo0: musgo,
  musgo1: musgo,
  ossos0: ossos((rng) => [...colocar(cranio(), { x: 0.02, y: 0.03 }), ...colocar(osso(0.2), { y: -0.14, giro: rng.entre(1, 2) })]),
  ossos1: ossos(costelas),
  ossos2: ossos(() => colocar(cranio(), { x: 0.03 })),
};

/** Presos numa face de parede. A fenda é parte da pedra: fica pintada nela. */
const DE_PAREDE: Record<string, (rng: Rng) => Malha> = {
  correntes,
  estandarte: estandarte('#8a2f27'),
  estandarte_elfo: estandarte('#4d2c6b'),
  estandarte_rubro: estandarte('#6c1a1a'),
  estandarte_celeste: estandarte('#d9d2bd'),
  ...Object.fromEntries(
    Object.keys(CORES_DA_PORTA).flatMap((bioma) => [
      [`porta_fechada_${bioma}`, () => portaDaEscada(bioma, false)],
      [`porta_aberta_${bioma}`, () => portaDaEscada(bioma, true)],
    ]),
  ),
};

/** Pendurados do teto. */
const DE_TETO: Record<string, (rng: Rng) => Malha> = {
  estalactites0: pontas('#7d7468'),
  estalactites1: pontas('#7d7468'),
  pingentes0: pontas('#b4dcf0', 0.17),
  pingentes1: pontas('#b4dcf0', 0.17),
  pontas_basalto0: pontas('#5c4644'),
  pontas_basalto1: pontas('#5c4644'),
  pontas_marmore0: pontas('#e0d7be', 0.19),
  pontas_marmore1: pontas('#e0d7be', 0.19),
  cipos0: cipos,
  cipos1: cipos,
};

export type Porte = 'grande' | 'pequeno' | 'parede' | 'teto';
const DO_PORTE = { grande: GRANDES, pequeno: PEQUENOS, parede: DE_PAREDE, teto: DE_TETO };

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
