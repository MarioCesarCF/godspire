/** Desenho em primeira pessoa: um raio por coluna, em baixa resolução, com as mesmas texturas do mapa de cima. */
import { indiceDe } from '../engine/mapa';
import { PONTOS } from './cenario';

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
}

export interface Luz {
  /** Em casas: além disto, tudo é escuridão. */
  alcance: number;
  /** 1 = a tocha firme; oscila em volta disso. */
  forca: number;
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
  const { lado, solida, pedra, sobreposta, naParede, teto } = cenario;

  const angulo = (camera.giro * Math.PI) / 2;
  const [fx, fy] = [Math.sin(angulo), -Math.cos(angulo)];
  const [dx, dy] = [-fy, fx];
  const [cx, cy] = [camera.x - fx * RECUO, camera.y - fy * RECUO];
  const foco = L / 2 / ABERTURA;
  const meio = A / 2;

  const claridade = (z: number): number => Math.min(CLARIDADE_MAXIMA, Math.max(0, 1 - z / luz.alcance) ** 1.1 * 1.75) * luz.forca;
  const pintar = (i: number, t: Textura, j: number, brilho: number): void => {
    for (let c = 0; c < 3; c++) {
      saida[i + c] = (t[j + c] ?? 0) * brilho * (luz.cor[c] ?? 1) + (TREVAS[c] ?? 0) * Math.max(0, 1 - brilho);
    }
  };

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
    while (z < luz.alcance) {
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
    fundo[x] = casa < 0 ? luz.alcance : z;

    const altura = foco / Math.max(z, 0.01);
    const topo = casa < 0 ? meio : Math.max(0, Math.ceil(meio - altura / 2));
    const pe = casa < 0 ? meio : Math.min(A, Math.floor(meio + altura / 2));

    const muro = pedra[casa];
    if (casa >= 0 && muro) {
      const lugar = vertical ? cy + ry * z : cx + rx * z;
      const u = ponto(lugar - Math.floor(lugar));
      const face = vertical ? (passoX < 0 ? 1 : 3) : passoY < 0 ? 2 : 0;
      const enfeite = naParede.get(chaveDaFace(casa, face));
      const brilho = claridade(z) * (vertical ? LADO_ESCURO : 1);
      for (let y = topo; y < pe; y++) {
        const j = (ponto((y + 0.5 - meio) / altura + 0.5) * PONTOS + u) * 4;
        pintar((y * L + x) * 4, enfeite && (enfeite[j + 3] ?? 0) > 127 ? enfeite : muro, j, brilho);
      }
    }

    for (let y = 0; y < A; y++) {
      if (y >= topo && y < pe) {
        y = pe - 1;
        continue;
      }
      const linha = linhas[y];
      if (!linha || linha.brilho <= 0) continue;
      const [wx, wy] = [cx + rx * linha.z, cy + ry * linha.z];
      const [qx, qy] = [Math.floor(wx), Math.floor(wy)];
      if (qx < 0 || qy < 0 || qx >= lado || qy >= lado) continue;
      const i = indiceDe(lado, { x: qx, y: qy });
      const j = (ponto(wy - qy) * PONTOS + ponto(wx - qx)) * 4;
      if (y < meio) {
        const cima = teto[i];
        if (cima) pintar((y * L + x) * 4, cima, j, linha.brilho * TETO_ESCURO);
        continue;
      }
      const enfeite = sobreposta.get(i);
      const piso = enfeite && (enfeite[j + 3] ?? 0) > 127 ? enfeite : pedra[i];
      if (piso) pintar((y * L + x) * 4, piso, j, linha.brilho);
    }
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
      if (z >= (fundo[x] ?? 0)) continue;
      const u = ponto((x - esquerda) / tamanho);
      for (let y = Math.max(0, Math.ceil(pe - tamanho)); y < Math.min(A, pe); y++) {
        const j = (ponto((y - pe + tamanho) / tamanho) * PONTOS + u) * 4;
        if ((placa.textura[j + 3] ?? 0) > 127) pintar((y * L + x) * 4, placa.textura, j, brilho);
      }
    }
  }
  p.putImageData(quadro, 0, 0);
}
