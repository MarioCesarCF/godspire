/** Desenho em primeira pessoa: um raio por coluna, em baixa resolução, com as mesmas texturas do mapa de cima. */
import { indiceDe } from '../engine/mapa';
import { PONTOS } from './cenario';
import { LADO_DO_MATERIAL, type Face, type Malha, type Material, type Vetor } from './modelos';

/** Meia abertura da câmera (tangente): ~77° de lado a lado. */
const ABERTURA = 0.8;
/** A câmera fica atrás do meio da casa: dá para ver as paredes dos dois lados de onde o grupo está. */
const RECUO = 0.4;
/** Mais perto que isto, a figura cobriria a tela. */
const PERTO = 0.6;
const TREVAS = [5, 7, 11] as const;
/** Paredes leste e oeste mais escuras: sem isso as quinas somem. */
const LADO_ESCURO = 0.74;
/** Aos pés do grupo a luz para de crescer: o mármore claro estourava no branco. */
const CLARIDADE_MAXIMA = 1.2;
const TETO_ESCURO = 0.6;
/** Quanto do chão a sombra apaga no meio dela, e a altura dela em relação à largura. */
const SOMBRA = 0.6;
const SOMBRA_ACHATADA = 0.22;
/** O que a face de um objeto recebe da tocha mesmo de lado, e quanto ganha de frente para ela. */
const LUZ_DE_LADO = 0.62;
const LUZ_DE_FRENTE = 0.42;
/** Objeto mais perto que isto da câmera é cortado. */
const CORTE = 0.12;
/** O clarão da fogueira: cor, força ao lado dela e até quantas casas chega. */
const COR_DO_FOGO = [1.25, 0.78, 0.4] as const;
const FORCA_DO_FOGO = 0.95;
const RAIO_DO_FOGO = 3.8;

export type Textura = Uint8ClampedArray;

export interface Camera {
  x: number;
  y: number;
  /** Em quartos de volta a partir do norte; quebrado durante o giro. */
  giro: number;
}

export interface Cenario {
  lado: number;
  /** Por casa: `true` onde não dá para pisar. */
  solida: boolean[];
  /** Por casa: a pedra da parede ou do chão. */
  pedra: (Textura | undefined)[];
  /** Por casa. */
  teto: (Textura | undefined)[];
  /** Pintado sobre o chão. */
  sobreposta: Map<number, Textura>;
  /** Pintado na parede, por `chaveDaFace`. */
  naParede: Map<number, Textura>;
  /**
   * Buracos na parede, por `chaveDaFace`: `true` onde a pedra não é pintada, com a posição a partir do meio da face e a
   * altura. Quem abre o buraco põe em `solidos` tudo o que se vê por ele.
   */
  vaos: Map<number, (x: number, z: number) => boolean>;
  solidos: Solido[];
  /** A fogueira e as casas que o clarão dela alcança, sem atravessar parede. */
  fogo?: { x: number; y: number; casas: ReadonlySet<number> };
}

/** Um objeto com volume já no lugar dele no andar. */
export interface Solido {
  x: number;
  y: number;
  faces: (Face & { quente: number })[];
  /** Os contornos da sombra no chão, um dentro do outro: a beirada fica mais clara. */
  sombra: Vetor[][];
}

/** Quanto o clarão da fogueira ilumina a esta distância dela. */
function clarao(longe: number): number {
  const perto = 1 - longe / RAIO_DO_FOGO;
  return perto > 0 ? FORCA_DO_FOGO * perto * perto : 0;
}

/** `malha` já nas coordenadas do andar. A luz da fogueira não muda de lugar: fica calculada em cada face. */
export function assentar(malha: Malha, x: number, y: number, raioDaSombra: number, fogo?: { x: number; y: number }): Solido {
  return {
    x,
    y,
    faces: malha.map((f) => {
      const p = f.pontos[0] ?? [x, y, 0];
      if (!fogo) return { ...f, quente: 0 };
      const [dx, dy, dz] = [fogo.x - p[0], fogo.y - p[1], 0.25 - p[2]];
      const longe = Math.hypot(dx, dy, dz) || 1;
      const deFrente = (f.normal[0] * dx + f.normal[1] * dy + f.normal[2] * dz) / longe;
      return { ...f, quente: clarao(longe) * (0.2 + Math.max(0, f.doisLados ? Math.abs(deFrente) : deFrente)) };
    }),
    // O que não toca o chão não faz sombra nele.
    sombra: (raioDaSombra > 0 ? [1.1, 0.8] : []).map((parte) =>
      Array.from({ length: 10 }, (_, i) => {
        const angulo = (i / 10) * 2 * Math.PI;
        return [x + Math.cos(angulo) * raioDaSombra * parte, y + Math.sin(angulo) * raioDaSombra * parte, 0] as const;
      }),
    ),
  };
}

/** O lado da parede que se vê: 0 norte, 1 leste, 2 sul, 3 oeste. */
export const chaveDaFace = (casa: number, face: number): number => casa * 4 + face;

/** Figura plana, sempre de frente para a câmera. */
export interface Placa {
  x: number;
  y: number;
  textura: Textura;
  /** 1 = da altura da parede. */
  altura: number;
  /** Quanto o pé fica acima do chão. */
  base: number;
  /** Os vivos nunca somem de todo no escuro. */
  brilhoMinimo: number;
  /** Mancha escura no chão, embaixo da figura: sem ela, quem está em pé parece flutuar. */
  sombra?: boolean;
  /** É a própria chama: o clarão da fogueira não a ilumina. */
  acesa?: boolean;
}

export interface Luz {
  /** Em casas: além disto, tudo é escuridão. */
  alcance: number;
  /** 1 = a tocha firme; oscila em volta disso. */
  forca: number;
  /** O mesmo para a fogueira. */
  forcaDoFogo: number;
  cor: readonly [number, number, number];
}

const texturas = new Map<string, Textura | null>();

/** Camadas empilhadas numa textura só. `undefined` enquanto carrega. */
export function textura(camadas: string[], filtro = 'none'): Textura | undefined {
  const chave = `${filtro}|${camadas.join('|')}`;
  const pronta = texturas.get(chave);
  if (pronta !== undefined) return pronta ?? undefined;
  texturas.set(chave, null);
  const imagens = camadas.map((endereco) => Object.assign(new Image(), { src: endereco }));
  Promise.all(imagens.map((img) => img.decode()))
    .then(() => {
      const tela = document.createElement('canvas');
      tela.width = tela.height = PONTOS;
      const p = tela.getContext('2d', { willReadFrequently: true });
      if (!p) return;
      p.filter = filtro;
      for (const img of imagens) p.drawImage(img, 0, 0, PONTOS, PONTOS);
      texturas.set(chave, p.getImageData(0, 0, PONTOS, PONTOS).data);
    })
    // Falhou (rede, memória): tenta de novo no próximo quadro que precisar dela.
    .catch(() => texturas.delete(chave));
  return undefined;
}

const ponto = (fracao: number): number => Math.min(PONTOS - 1, Math.floor(fracao * PONTOS));

export function pintarVisao(tela: HTMLCanvasElement, camera: Camera, cenario: Cenario, placas: Placa[], luz: Luz): void {
  const p = tela.getContext('2d');
  const { width: L, height: A } = tela;
  if (!p || L === 0 || A === 0) return;
  const quadro = p.createImageData(L, A);
  const saida = quadro.data;
  const { lado, solida, pedra, sobreposta, naParede, vaos, teto, solidos, fogo } = cenario;

  const angulo = (camera.giro * Math.PI) / 2;
  const [fx, fy] = [Math.sin(angulo), -Math.cos(angulo)];
  const [dx, dy] = [-fy, fx];
  const [cx, cy] = [camera.x - fx * RECUO, camera.y - fy * RECUO];
  const foco = L / 2 / ABERTURA;
  const meio = A / 2;

  const claridade = (z: number): number => Math.min(CLARIDADE_MAXIMA, Math.max(0, 1 - z / luz.alcance) ** 1.1 * 1.75) * luz.forca;
  const pintar = (i: number, t: Textura, j: number, brilho: number, quente = 0): void => {
    const escuro = Math.max(0, 1 - brilho - quente);
    for (let c = 0; c < 3; c++) {
      saida[i + c] = (t[j + c] ?? 0) * (brilho * (luz.cor[c] ?? 1) + quente * (COR_DO_FOGO[c] ?? 1)) + (TREVAS[c] ?? 0) * escuro;
    }
  };
  /** O clarão da fogueira neste ponto, se a casa está na luz dela. */
  const aoFogo = (casa: number, x: number, y: number): number =>
    fogo?.casas.has(casa) ? clarao(Math.hypot(x - fogo.x, y - fogo.y)) * luz.forcaDoFogo : 0;
  // A fogueira se vê de longe, além do alcance da tocha.
  const vista = fogo ? Math.max(luz.alcance, Math.hypot(fogo.x - cx, fogo.y - cy) + RAIO_DO_FOGO) : luz.alcance;

  for (let i = 0; i < saida.length; i += 4) {
    saida[i] = TREVAS[0];
    saida[i + 1] = TREVAS[1];
    saida[i + 2] = TREVAS[2];
    saida[i + 3] = 255;
  }

  // Chão e teto: a distância só depende da linha.
  const linhas = Array.from({ length: A }, (_, y) => {
    const z = (0.5 * foco) / Math.abs(y + 0.5 - meio);
    return { z, brilho: claridade(z) };
  });
  const fundo = new Float32Array(L);
  /** Pontos da tela em que se vê além da parede. */
  const furados: number[] = [];

  for (let x = 0; x < L; x++) {
    const desvio = ((2 * (x + 0.5)) / L - 1) * ABERTURA;
    const [rx, ry] = [fx + dx * desvio, fy + dy * desvio];

    // De casa em casa até a primeira parede.
    let [mx, my] = [Math.floor(cx), Math.floor(cy)];
    const [passoX, passoY] = [rx < 0 ? -1 : 1, ry < 0 ? -1 : 1];
    const [saltoX, saltoY] = [Math.abs(1 / rx), Math.abs(1 / ry)];
    let proximoX = (rx < 0 ? cx - mx : mx + 1 - cx) * saltoX;
    let proximoY = (ry < 0 ? cy - my : my + 1 - cy) * saltoY;
    let z = 0;
    let vertical = false;
    let casa = -1;
    while (z < vista) {
      vertical = proximoX < proximoY;
      if (vertical) {
        z = proximoX;
        proximoX += saltoX;
        mx += passoX;
      } else {
        z = proximoY;
        proximoY += saltoY;
        my += passoY;
      }
      if (mx < 0 || my < 0 || mx >= lado || my >= lado) break;
      const i = indiceDe(lado, { x: mx, y: my });
      if (solida[i]) {
        casa = i;
        break;
      }
    }
    fundo[x] = casa < 0 ? vista : z;

    const altura = foco / Math.max(z, 0.01);
    const topo = casa < 0 ? meio : Math.max(0, Math.ceil(meio - altura / 2));
    const pe = casa < 0 ? meio : Math.min(A, Math.floor(meio + altura / 2));

    const muro = pedra[casa];
    if (casa >= 0 && muro) {
      const lugar = vertical ? cy + ry * z : cx + rx * z;
      const u = ponto(lugar - Math.floor(lugar));
      const face = vertical ? (passoX < 0 ? 1 : 3) : passoY < 0 ? 2 : 0;
      const enfeite = naParede.get(chaveDaFace(casa, face));
      const vao = vaos.get(chaveDaFace(casa, face));
      const brilho = claridade(z) * (vertical ? LADO_ESCURO : 1);
      const diante = indiceDe(lado, vertical ? { x: mx - passoX, y: my } : { x: mx, y: my - passoY });
      const quente = aoFogo(diante, cx + rx * z, cy + ry * z);
      for (let y = topo; y < pe; y++) {
        if (vao?.(lugar - Math.floor(lugar) - 0.5, 0.5 - (y + 0.5 - meio) / altura)) {
          furados.push(y * L + x);
          continue;
        }
        const j = (ponto((y + 0.5 - meio) / altura + 0.5) * PONTOS + u) * 4;
        pintar((y * L + x) * 4, enfeite && (enfeite[j + 3] ?? 0) > 127 ? enfeite : muro, j, brilho, quente);
      }
    }

    for (let y = 0; y < A; y++) {
      if (y >= topo && y < pe) {
        y = pe - 1;
        continue;
      }
      const linha = linhas[y];
      if (!linha || linha.z > vista) continue;
      const [wx, wy] = [cx + rx * linha.z, cy + ry * linha.z];
      const [qx, qy] = [Math.floor(wx), Math.floor(wy)];
      if (qx < 0 || qy < 0 || qx >= lado || qy >= lado) continue;
      const i = indiceDe(lado, { x: qx, y: qy });
      const quente = aoFogo(i, wx, wy);
      if (linha.brilho <= 0 && quente <= 0) continue;
      const j = (ponto(wy - qy) * PONTOS + ponto(wx - qx)) * 4;
      if (y < meio) {
        const cima = teto[i];
        if (cima) pintar((y * L + x) * 4, cima, j, linha.brilho * TETO_ESCURO, quente * TETO_ESCURO);
        continue;
      }
      const enfeite = sobreposta.get(i);
      const piso = enfeite && (enfeite[j + 3] ?? 0) > 127 ? enfeite : pedra[i];
      if (piso) pintar((y * L + x) * 4, piso, j, linha.brilho, quente);
    }
  }

  /** O que já está pintado em cada ponto, para um objeto cobrir o outro. */
  const profundidade = new Float32Array(L * A);
  for (let y = 0; y < A; y++) profundidade.set(fundo, y * L);
  for (const i of furados) profundidade[i] = Infinity;

  /** Na tela: posição e, sobre `z`, os valores que variam em linha reta. */
  interface NaTela {
    sx: number;
    sy: number;
    iz: number;
    uz: number;
    vz: number;
  }
  /** `pontos` no andar → polígono na tela, cortado no que fica atrás da câmera. */
  const projetar = (pontos: readonly Vetor[], uv?: Face['uv']): NaTela[] => {
    const daCamera = pontos.map(([px, py, pz], i) => {
      const [ox, oy] = [px - cx, py - cy];
      return { z: ox * fx + oy * fy, d: ox * dx + oy * dy, h: pz, u: uv?.[i]?.[0] ?? 0, v: uv?.[i]?.[1] ?? 0 };
    });
    const naTela: NaTela[] = [];
    const incluir = (q: { z: number; d: number; h: number; u: number; v: number }): void => {
      naTela.push({ sx: L / 2 + (q.d / q.z) * foco, sy: meio + ((0.5 - q.h) * foco) / q.z, iz: 1 / q.z, uz: q.u / q.z, vz: q.v / q.z });
    };
    daCamera.forEach((a, i) => {
      const b = daCamera[(i + 1) % daCamera.length] ?? a;
      if (a.z >= CORTE) incluir(a);
      if (a.z >= CORTE === b.z >= CORTE) return;
      const t = (CORTE - a.z) / (b.z - a.z);
      const entre = (p1: number, p2: number): number => p1 + (p2 - p1) * t;
      incluir({ z: CORTE, d: entre(a.d, b.d), h: entre(a.h, b.h), u: entre(a.u, b.u), v: entre(a.v, b.v) });
    });
    return naTela;
  };
  /** Chama `por` em cada ponto à vista que o polígono cobre, com a distância e o lugar na textura. */
  const preencher = (poligono: NaTela[], por: (i: number, z: number, u: number, v: number) => void): void => {
    const [a] = poligono;
    for (let k = 1; k < poligono.length - 1; k++) {
      const [b, c] = [poligono[k], poligono[k + 1]];
      if (!a || !b || !c) return;
      const area = (b.sx - a.sx) * (c.sy - a.sy) - (c.sx - a.sx) * (b.sy - a.sy);
      if (Math.abs(area) < 1e-6) continue;
      const [y0, y1] = [Math.max(0, Math.ceil(Math.min(a.sy, b.sy, c.sy) - 0.5)), Math.min(A - 1, Math.floor(Math.max(a.sy, b.sy, c.sy) - 0.5))];
      const [x0, x1] = [Math.max(0, Math.ceil(Math.min(a.sx, b.sx, c.sx) - 0.5)), Math.min(L - 1, Math.floor(Math.max(a.sx, b.sx, c.sx) - 0.5))];
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const [qx, qy] = [x + 0.5, y + 0.5];
          const pb = ((qx - a.sx) * (c.sy - a.sy) - (c.sx - a.sx) * (qy - a.sy)) / area;
          const pc = ((b.sx - a.sx) * (qy - a.sy) - (qx - a.sx) * (b.sy - a.sy)) / area;
          const pa = 1 - pb - pc;
          if (pa < -1e-6 || pb < -1e-6 || pc < -1e-6) continue;
          const z = 1 / (pa * a.iz + pb * b.iz + pc * c.iz);
          const i = y * L + x;
          if (z >= (profundidade[i] ?? 0)) continue;
          por(i, z, (pa * a.uz + pb * b.uz + pc * c.uz) * z, (pa * a.vz + pb * b.vz + pc * c.vz) * z);
        }
      }
    }
  };

  const aVista = solidos.filter((s) => {
    const [ox, oy] = [s.x - cx, s.y - cy];
    const [z, longe] = [ox * fx + oy * fy, Math.abs(ox * dx + oy * dy)];
    if (z < -0.5 || longe > z * ABERTURA + 1) return false;
    // Longe da tocha e fora do clarão do fogo não se vê nada.
    if (z > luz.alcance + 0.5 && !s.faces.some((f) => f.quente > 0)) return false;
    if (z < 1) return true;
    // Atrás de parede em toda a largura dele.
    const [meioX, meiaLargura] = [L / 2 + ((ox * dx + oy * dy) / z) * foco, (0.6 * foco) / (z - 0.6)];
    const fim = Math.min(L - 1, Math.ceil(meioX + meiaLargura));
    for (let x = Math.max(0, Math.floor(meioX - meiaLargura)); x <= fim; x++) if ((fundo[x] ?? 0) > z - 0.6) return true;
    return false;
  });
  // As sombras antes de tudo o que está em pé.
  for (const contorno of aVista.flatMap((s) => s.sombra)) {
    preencher(projetar(contorno), (i) => {
      for (let c = i * 4; c < i * 4 + 3; c++) saida[c] = (saida[c] ?? 0) * (1 - SOMBRA / 2);
    });
  }
  for (const { faces } of aVista) {
    for (const { pontos, uv, material, normal, doisLados, quente } of faces) {
      const [p] = pontos;
      if (!p) continue;
      const [ox, oy, oz] = [cx - p[0], cy - p[1], 0.5 - p[2]];
      const deFrente = (normal[0] * ox + normal[1] * oy + normal[2] * oz) / (Math.hypot(ox, oy, oz) || 1);
      if (deFrente <= 0 && !doisLados) continue;
      const luzDaFace = LUZ_DE_LADO + LUZ_DE_FRENTE * Math.abs(deFrente);
      pintarFace(projetar(pontos, uv), material, luzDaFace, quente * luz.forcaDoFogo);
    }
  }
  function pintarFace(poligono: NaTela[], { pontos, aceso }: Material, luzDaFace: number, quente: number): void {
    const N = LADO_DO_MATERIAL;
    preencher(poligono, (i, z, u, v) => {
      const j = ((((Math.floor(v) % N) + N) % N) * N + (((Math.floor(u) % N) + N) % N)) * 4;
      if ((pontos[j + 3] ?? 0) < 128) return;
      profundidade[i] = z;
      if (aceso) pintar(i * 4, pontos, j, 1);
      else pintar(i * 4, pontos, j, claridade(z) * luzDaFace, quente);
    });
  }

  // As figuras, da mais longe para a mais perto, atrás das paredes que as cobrem.
  const naFrente = placas
    .map((placa) => {
      const [ox, oy] = [placa.x - cx, placa.y - cy];
      return { placa, z: ox * fx + oy * fy, desvio: ox * dx + oy * dy };
    })
    .filter(({ z }) => z > PERTO)
    .sort((a, b) => b.z - a.z);
  for (const { placa, z, desvio } of naFrente) {
    const tamanho = (placa.altura * foco) / z;
    const pe = meio + ((0.5 - placa.base) * foco) / z;
    const esquerda = L / 2 + (desvio / z) * foco - tamanho / 2;
    const brilho = Math.max(placa.brilhoMinimo, claridade(z));
    const quente = aoFogo(indiceDe(lado, { x: Math.floor(placa.x), y: Math.floor(placa.y) }), placa.x, placa.y) * 0.7;
    if (placa.sombra) {
      const chao = meio + (0.5 * foco) / z;
      const [meiaLargura, meiaAltura] = [tamanho * 0.4, tamanho * 0.4 * SOMBRA_ACHATADA];
      const centro = esquerda + tamanho / 2;
      for (let x = Math.max(0, Math.ceil(centro - meiaLargura)); x < Math.min(L, centro + meiaLargura); x++) {
        if (z >= (fundo[x] ?? 0)) continue;
        for (let y = Math.max(0, Math.ceil(chao - meiaAltura)); y < Math.min(A, chao + meiaAltura); y++) {
          const longe = ((x - centro) / meiaLargura) ** 2 + ((y - chao) / meiaAltura) ** 2;
          const resta = 1 - SOMBRA * Math.max(0, 1 - longe);
          const i = (y * L + x) * 4;
          for (let c = i; c < i + 3; c++) saida[c] = (saida[c] ?? 0) * resta;
        }
      }
    }
    for (let x = Math.max(0, Math.ceil(esquerda)); x < Math.min(L, esquerda + tamanho); x++) {
      const u = ponto((x - esquerda) / tamanho);
      for (let y = Math.max(0, Math.ceil(pe - tamanho)); y < Math.min(A, pe); y++) {
        if (z >= (profundidade[y * L + x] ?? 0)) continue;
        const j = (ponto((y - pe + tamanho) / tamanho) * PONTOS + u) * 4;
        if ((placa.textura[j + 3] ?? 0) > 127) pintar((y * L + x) * 4, placa.textura, j, brilho, placa.acesa ? 0 : quente);
      }
    }
  }
  p.putImageData(quadro, 0, 0);
}
