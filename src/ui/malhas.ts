/**
 * As texturas e as formas de que se fazem os modelos da primeira pessoa: malhas de poucas faces com texturas de 16 × 16,
 * na mesma escala de ponto das paredes (32 por casa). A unidade é a casa; `z` aponta para cima.
 */
import type { Rng } from '../engine/rng';

export type Vetor = readonly [number, number, number];

export interface Material {
  pontos: Uint8ClampedArray;
  /** Tem luz própria: não escurece longe da tocha. */
  aceso: boolean;
  /** A textura corre para baixo, em pontos por segundo: lava. */
  corre?: number;
}

export interface Face {
  pontos: Vetor[];
  /** Em pontos da textura, que se repete. */
  uv: (readonly [number, number])[];
  material: Material;
  normal: Vetor;
  /** Folha e pano aparecem pelos dois lados. */
  doisLados?: boolean;
  /** É um pedaço da parede do andar: clareia como ela, e não como objeto. */
  comoParede?: boolean;
}

export type Malha = Face[];

/** Lado das texturas daqui, em pontos. */
export const LADO_DO_MATERIAL = 16;
const N = LADO_DO_MATERIAL;

/* Texturas */

export type Cor = readonly [number, number, number];
export const cor = (hex: string): Cor => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Cor;
export const vezes = ([r, g, b]: Cor, f: number): Cor => [r * f, g * f, b * f];

/** De 0 a 1, sempre o mesmo para o mesmo ponto. */
export function grao(x: number, y: number, semente = 0): number {
  let h = Math.imul(x + 17, 374761393) ^ Math.imul(y + 31, 668265263) ^ Math.imul(semente + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function material(pinta: (x: number, y: number) => Cor | null, aceso = false): Material {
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
export const manchado = (hex: string, forca = 0.3, semente = 0): Material => {
  const base = cor(hex);
  return material((x, y) => vezes(base, 1 + (0.6 * grao(x >> 1, y >> 1, semente) + 0.4 * grao(x, y, semente) - 0.5) * 2 * forca));
};
export const liso = (hex: string, aceso = false): Material => material(() => cor(hex), aceso);

/** Tábuas em pé com a moldura, os pregos e a trava na diagonal. */
export const CAIXOTE = material((x, y) => {
  const borda = Math.min(x, y, 15 - x, 15 - y);
  const veio = 0.88 + 0.24 * grao(x, y >> 2);
  if (borda < 3) {
    const prego = (x === 1 || x === 14) && (y === 1 || y === 14);
    return prego ? cor('#3a3230') : vezes(cor('#a8743c'), veio * (borda === 2 ? 0.55 : 1));
  }
  if (Math.abs(x - y) < 2) return vezes(cor('#a06c36'), veio * (x - y === -1 ? 0.75 : 1));
  return vezes(cor('#7a4f27'), veio * (x % 4 === 2 ? 0.55 : 1));
});
export const TABUA = material((x, y) => vezes(cor('#8a5c30'), (0.8 + 0.35 * grao(x >> 2, y)) * (y === 0 ? 0.6 : 1)));
export const ADUELA = material((x, y) => vezes(cor('#8a5528'), (0.85 + 0.3 * grao(x, y >> 2)) * (x % 4 === 0 ? 0.5 : 1)));
export const FERRO = material((x, y) => vezes(cor('#6c7078'), (0.8 + 0.35 * grao(x, y)) * (y % 8 === 0 ? 0.7 : 1)));
export const ESCURO = liso('#17110d');
export const CASCA = material((x, y) => vezes(cor('#5f4128'), (0.7 + 0.5 * grao(x, y >> 2)) * (x % 5 === 0 ? 0.6 : 1)));
export const ANEIS = material((x, y) => {
  const r = Math.hypot(x - 7.5, y - 7.5);
  return vezes(cor('#c09058'), Math.floor(r) % 2 ? 1 : 0.76);
});
export const BARRO = manchado('#b06a3e', 0.18);
export const FAIXA = material((x, y) => vezes(cor(x % 4 < 2 ? '#e2c08a' : '#7c3a22'), 0.9 + 0.2 * grao(x, y)));
export const CERA = manchado('#eadfbe', 0.1);
export const CHAMA = liso('#ffd06a', true);
export const MARMORE = material((x, y) => vezes(cor('#b9b1a2'), (0.85 + 0.25 * grao(x >> 1, y >> 1)) * (x % 4 === 0 ? 0.68 : 1)));
export const BLOCO = manchado('#aaa294', 0.16);
export const CHAPEU = material((x, y) => (grao(Math.floor(x / 3), Math.floor(y / 3), 4) > 0.86 ? cor('#f3e3c2') : vezes(cor('#b8402c'), 0.88 + 0.24 * grao(x, y))));
export const TALO = manchado('#dccdac', 0.12);
export const FOLHAGEM = material((x, y) => vezes(cor('#4f7a34'), [0.5, 0.8, 1.05, 1.35][Math.floor(grao(x, y, 2) * 4)] ?? 1));
/** Folíolos dos dois lados da haste, mais curtos perto da ponta. */
export const FRONDE = material((x, y) => {
  const longe = Math.abs(x - 7.5);
  if (longe < 1) return cor('#3c5a26');
  if (longe > 7 * (1 - y / 17) || y % 3 === 2) return null;
  return vezes(cor('#5f9038'), 0.75 + 0.5 * grao(x, y));
});
export const PANO = material((x, y) => vezes(cor('#a58a5c'), (0.88 + 0.2 * grao(x >> 1, y)) * (x === 0 ? 0.65 : 1)));
export const COBERTOR = material((x, y) => vezes(cor(y % 8 < 2 ? '#d8b25a' : '#8a3a2c'), 0.85 + 0.25 * grao(x, y)));
export const BRASA = material((x, y) => (grao(x >> 1, y >> 1, 9) > 0.45 ? cor('#ff9a3c') : cor('#a8331a')), true);

export const OSSO = manchado('#b5aa8a', 0.18);
export const OSSO_VELHO = manchado('#978b6c', 0.18);

/** Do fundo escuro ao veio mais claro, cinco cores; `corre` em pontos por segundo. As ondas cabem num número inteiro de voltas, para a textura emendar. */
export const liquido = (cores: readonly [string, string, string, string, string], esticar: number, corre: number): Material => ({
  ...material((x, y) => {
    const [a, b] = [(x / N) * 2 * Math.PI, (y / N) * 2 * Math.PI];
    const v = Math.sin(a + 1.3 * Math.sin(b)) + Math.sin(2 * b * esticar + a + 1.1 * Math.sin(2 * a)) * 0.7 + (grao(x, y, 11) - 0.5) * 0.7;
    return cor(cores[v > 1.15 ? 0 : v > 0.6 ? 1 : v > -0.1 ? 2 : v > -0.9 ? 3 : 4]);
  }, true),
  corre,
});
const CORES_DA_LAVA = ['#8a2410', '#c9431a', '#f0761c', '#ffa62e', '#ffe07a'] as const;
export const LAVA = liquido(CORES_DA_LAVA, 1, 1.5);
export const LAVA_CAINDO = liquido(CORES_DA_LAVA, 0.5, -14);

/* Formas */

export const menos = (a: Vetor, b: Vetor): Vetor => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const escalar = (a: Vetor, b: Vetor): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A normal sempre aponta para longe de `dentro`: as formas daqui são convexas. */
export function face(pontos: Vetor[], uv: Face['uv'], mat: Material, dentro: Vetor): Face {
  const [a, b, c] = pontos;
  if (!a || !b || !c) throw new Error('Face sem três pontos');
  const [u, v] = [menos(b, a), menos(c, a)];
  const n: Vetor = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const tamanho = (Math.hypot(...n) || 1) * (escalar(n, menos(a, dentro)) < 0 ? -1 : 1);
  return { pontos, uv, material: mat, normal: [n[0] / tamanho, n[1] / tamanho, n[2] / tamanho] };
}

export const INTEIRA: Face['uv'] = [[0, 16], [16, 16], [16, 0], [0, 0]];

/** Caixa com o pé em z = 0. Sem `esticar`, cada lado mostra a textura inteira. */
export function bloco(largura: number, fundo: number, alto: number, mat: Material, esticar = false): Malha {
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
export function torno(perfil: (readonly [number, number])[], mat: Material, t: Torneado = {}): Malha {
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

export const DEITADO = Math.PI / 2;

export function pedra(rng: Rng, raio: number, alto: number, mat: Material): Malha {
  const fatores = Array.from({ length: 7 }, () => rng.entre(0.78, 1.18));
  return torno([[raio * 0.85, 0], [raio, alto * 0.35], [raio * 0.8, alto * 0.78], [raio * 0.4, alto]], mat, {
    lados: 7,
    raio: (i) => fatores[i] ?? 1,
  });
}

export const cone = (raio: number, alto: number, mat: Material): Malha => torno([[raio, 0], [raio * 0.7, alto * 0.5], [0, alto]], mat, { lados: 5, voltas: 1 });

/** Bloco que muda de largura e altura (`[largura, altura]`) ao longo de `comprido`, a partir de y = 0. */
export function tronco([l0, a0]: readonly [number, number], [l1, a1]: readonly [number, number], comprido: number, mat: Material): Malha {
  const quina = (fim: boolean, lado: number, cima: boolean): Vetor => [(lado * (fim ? l1 : l0)) / 2, fim ? comprido : 0, cima ? (fim ? a1 : a0) : 0];
  const meio: Vetor = [0, comprido / 2, Math.min(a0, a1) / 2];
  const lado = (pontos: Vetor[], w: number, h: number): Face => face(pontos, [[0, h * 32], [w * 32, h * 32], [w * 32, 0], [0, 0]], mat, meio);
  return [
    lado([quina(false, -1, false), quina(false, 1, false), quina(false, 1, true), quina(false, -1, true)], l0, a0),
    lado([quina(true, -1, false), quina(true, 1, false), quina(true, 1, true), quina(true, -1, true)], l1, a1),
    ...[-1, 1].map((l) => lado([quina(false, l, false), quina(true, l, false), quina(true, l, true), quina(false, l, true)], comprido, a1)),
    ...[false, true].map((c) => lado([quina(false, -1, c), quina(false, 1, c), quina(true, 1, c), quina(true, -1, c)], l1, comprido)),
  ];
}

/** Cano que passa pelos `pontos`, com um raio em cada um: chifre, costela. */
export function tubo(pontos: Vetor[], raios: number[], mat: Material, lados = 6): Malha {
  const aneis = pontos.map((p, i) => {
    const [a, b] = [pontos[Math.max(0, i - 1)] ?? p, pontos[Math.min(pontos.length - 1, i + 1)] ?? p];
    const t = menos(b, a);
    const comprido = Math.hypot(...t) || 1;
    const rumo: Vetor = [t[0] / comprido, t[1] / comprido, t[2] / comprido];
    const apoio: Vetor = Math.abs(rumo[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
    const vezesVetor = (u: Vetor, v: Vetor): Vetor => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const e1 = vezesVetor(rumo, apoio);
    const tamanho = Math.hypot(...e1) || 1;
    const u: Vetor = [e1[0] / tamanho, e1[1] / tamanho, e1[2] / tamanho];
    const v = vezesVetor(rumo, u);
    const r = raios[i] ?? 0;
    return Array.from({ length: lados }, (_, k): Vetor => {
      const [c, s] = [Math.cos((k / lados) * 2 * Math.PI) * r, Math.sin((k / lados) * 2 * Math.PI) * r];
      return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
    });
  });
  return aneis.slice(1).flatMap((anel, i) => {
    const antes = aneis[i] ?? [];
    const zero: Vetor = [0, 0, 0];
    const [p, q] = [pontos[i] ?? zero, pontos[i + 1] ?? zero];
    const comprido = Math.hypot(...menos(q, p)) * 32;
    const meio: Vetor = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    return anel.map((_, k) => {
      const l = (k + 1) % lados;
      return face([antes[k] ?? p, antes[l] ?? p, anel[l] ?? q, anel[k] ?? q], [[k * 2, 0], [k * 2 + 2, 0], [k * 2 + 2, comprido], [k * 2, comprido]], mat, meio);
    });
  });
}

/** Várias cópias em volta do meio, cada uma com seu tamanho. */
export function monte(rng: Rng, quantas: number, raio: number, fazer: (i: number) => Malha): Malha {
  const inicio = rng.entre(0, 6);
  return Array.from({ length: quantas }, (_, i) => {
    const angulo = inicio + (i / quantas) * 2 * Math.PI + rng.entre(-0.4, 0.4);
    const longe = i === 0 ? 0 : raio * rng.entre(0.75, 1.1);
    return colocar(fazer(i), { x: Math.cos(angulo) * longe, y: Math.sin(angulo) * longe, giro: rng.entre(0, 6) });
  }).flat();
}
