/** Desenho em primeira pessoa: um raio por coluna, em baixa resolução, com as mesmas texturas do mapa de cima. */
import { indiceDe } from '../engine/mapa';
import { PONTOS } from './cenario';
import { LADO_DO_MATERIAL, type Face, type Malha, type Material, type Vetor } from './malhas';
import { TOPO_DO_CEU, type AlturaDoAndar, type Ceu, type FundoDoAndar } from './alturas';
import type { Brilho, Foco, FocoNoAndar } from './temas';

/** Meia abertura da câmera (tangente): ~77° de lado a lado. */
const ABERTURA = 0.8;
/** A câmera fica atrás do meio da casa: dá para ver as paredes dos dois lados de onde o grupo está. */
const RECUO = 0.4;
/** Mais perto que isto, a figura cobriria a tela. */
const PERTO = 0.6;
/** O que `especieDe` responde para a casa de um alçapão aberto. */
const BURACO = 2;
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
/** Do meio de um objeto do piso até a câmera: mais perto, ele não é desenhado. */
const EM_CIMA = 0.5;
/** Objeto mais perto que isto da câmera é cortado. */
const CORTE = 0.12;
/** Até onde se vê dentro de um alçapão aberto, em casas. */
const FUNDO_DO_BURACO = 2.2;
/** Em quantas partes por casa, de cada lado, se guarda a luz parada do andar. */
const PARTES = 8;
/** Uma luz parada se vê além da tocha, até esta distância. */
const VISTA_LONGE = 14;

export type Textura = Uint8ClampedArray;

export interface Camera {
  x: number;
  y: number;
  /** Em quartos de volta a partir do norte; quebrado durante o giro. */
  giro: number;
  /** A altura dos olhos, em casas: 0,5 de pé. Sempre acima do piso. */
  olho?: number;
  /** Quanto a vista se inclina para baixo, em alturas da tela. */
  inclinacao?: number;
}

export interface Cenario {
  lado: number;
  /** Por casa: `true` onde não dá para pisar. */
  solida: boolean[];
  /** Por casa: a pedra da parede ou do chão. */
  pedra: (Textura | undefined)[];
  /** Por casa. */
  teto: (Textura | undefined)[];
  /** Por casa: a altura do teto, e se é a céu aberto. */
  alturas: AlturaDoAndar;
  ceu?: Ceu;
  /** Por casa: `true` onde não há piso, só o que está abaixo dele. */
  fundo: boolean[];
  oFundo?: FundoDoAndar;
  /** As casas em que o piso se abriu: fundas e escuras, em qualquer bioma. */
  buracos?: ReadonlySet<number>;
  /** Por casa: pintado sobre o chão. */
  sobreposta: (Textura | undefined)[];
  /** Pintado na parede, por `chaveDaFace`. */
  naParede: Map<number, Textura>;
  /**
   * Buracos na parede, por `chaveDaFace`: `true` onde a pedra não é pintada, com a posição a partir do meio da face e a
   * altura. Quem abre o buraco põe em `solidos` tudo o que se vê por ele.
   */
  vaos: Map<number, (x: number, z: number) => boolean>;
  solidos: Solido[];
  /** O que as luzes paradas (fogueira, lava) acrescentam a cada pedaço de chão. */
  luzes?: LuzParada;
}

export interface LuzParada {
  focos: FocoNoAndar[];
  /** Vermelho, verde e azul de cada parte, `PARTES × lado` por linha. */
  mapa: Float32Array;
}

/** Um objeto com volume já no lugar dele no andar. */
export interface Solido {
  x: number;
  y: number;
  /** Do meio até a beirada, em casas. */
  raio: number;
  /** Fica no piso: some quando a câmera chega em cima dele, em vez de tomar a tela. */
  noPiso?: boolean;
  /** Para onde dá a frente dele: de trás, some. A câmera, recuada, pode ficar atrás do que está rente à parede. */
  frente?: readonly [number, number];
  /** Alguma luz parada bate nele: vê-se além da tocha. */
  iluminado: boolean;
  /** Prontas só quando ele aparece pela primeira vez: um andar tem dezenas de milhares, e o grupo vê poucas. */
  readonly faces: (Face & { quente: Vetor })[];
  /** Os contornos da sombra no chão, um dentro do outro: a beirada fica mais clara. */
  sombra: Vetor[][];
}

/** Quanto uma luz parada ilumina a esta distância dela. */
function clarao({ forca, raio }: Brilho, longe: number): number {
  const perto = 1 - longe / raio;
  return perto > 0 ? forca * perto * perto : 0;
}

export function acender(focos: FocoNoAndar[], lado: number): LuzParada | undefined {
  if (focos.length === 0) return undefined;
  const largura = lado * PARTES;
  const mapa = new Float32Array(largura ** 2 * 3);
  for (const foco of focos) {
    for (const casa of foco.casas) {
      const [cx, cy] = [casa % lado, Math.floor(casa / lado)];
      for (let j = 0; j < PARTES ** 2; j++) {
        const [px, py] = [cx * PARTES + (j % PARTES), cy * PARTES + Math.floor(j / PARTES)];
        const f = clarao(foco, Math.hypot((px + 0.5) / PARTES - foco.x, (py + 0.5) / PARTES - foco.y));
        if (f === 0) continue;
        const i = (py * largura + px) * 3;
        for (let c = 0; c < 3; c++) mapa[i + c] = (mapa[i + c] ?? 0) + f * (foco.cor[c] ?? 0);
      }
    }
  }
  return { focos, mapa };
}

/** `malha` já nas coordenadas do andar. As luzes paradas não mudam de lugar: ficam calculadas em cada face. */
export function assentar(malha: Malha | (() => Malha), x: number, y: number, raioDaSombra: number, focos: Foco[] = [], raio = 0.6): Solido {
  let faces: Solido['faces'] | undefined;
  const iluminar = (f: Face): Solido['faces'][number] => {
    const quente: [number, number, number] = [0, 0, 0];
    const p = f.pontos[0] ?? [x, y, 0];
    for (const foco of focos) {
      const [dx, dy, dz] = [foco.x - p[0], foco.y - p[1], foco.z - p[2]];
      const longe = Math.hypot(dx, dy, dz) || 1;
      const deFrente = (f.normal[0] * dx + f.normal[1] * dy + f.normal[2] * dz) / longe;
      const forca = clarao(foco, longe) * (0.2 + Math.max(0, f.doisLados ? Math.abs(deFrente) : deFrente));
      for (const c of [0, 1, 2] as const) quente[c] += forca * foco.cor[c];
    }
    return { ...f, quente };
  };
  return {
    x,
    y,
    raio,
    iluminado: focos.length > 0,
    get faces() {
      return (faces ??= (typeof malha === 'function' ? malha() : malha).map(iluminar));
    },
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
  /** É a própria chama: o clarão das luzes paradas não a ilumina. */
  acesa?: boolean;
}

export interface Luz {
  /** Em casas: além disto, tudo é escuridão. */
  alcance: number;
  /** 1 = a tocha firme; oscila em volta disso. */
  forca: number;
  /** O mesmo para as luzes paradas. */
  forcaDoFogo: number;
  /** Em segundos: a lava corre. */
  tempo: number;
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

let guardado: ImageData | undefined;

export function pintarVisao(tela: HTMLCanvasElement, camera: Camera, cenario: Cenario, placas: Placa[], luz: Luz): void {
  const p = tela.getContext('2d');
  const { width: L, height: A } = tela;
  if (!p || L === 0 || A === 0) return;
  // Um quadro novo por vez deixaria muito lixo para recolher: enquanto a tela tem o mesmo tamanho, usa-se o mesmo.
  const quadro = guardado?.width === L && guardado.height === A ? guardado : p.createImageData(L, A);
  guardado = quadro;
  const saida = quadro.data;
  const { lado, solida, pedra, sobreposta, naParede, vaos, teto, solidos, luzes, alturas, ceu, fundo: semPiso, oFundo, buracos } = cenario;
  const { olho = 0.5, inclinacao = 0 } = camera;

  const angulo = (camera.giro * Math.PI) / 2;
  const [fx, fy] = [Math.sin(angulo), -Math.cos(angulo)];
  const [dx, dy] = [-fy, fx];
  const [cx, cy] = [camera.x - fx * RECUO, camera.y - fy * RECUO];
  const foco = L / 2 / ABERTURA;
  const meio = A * (0.5 - inclinacao);

  const claridade = (z: number): number => Math.min(CLARIDADE_MAXIMA, Math.max(0, 1 - z / luz.alcance) ** 1.1 * 1.75) * luz.forca;
  /** `qr`, `qg` e `qb`: o que as luzes paradas somam à da tocha. */
  const pintar = (i: number, t: Textura, j: number, brilho: number, qr = 0, qg = 0, qb = 0): void => {
    const soma = brilho + (qr + qg + qb) / 2.4;
    // Junto da tocha a lava quase não acrescenta: as duas somadas apagariam o desenho da pedra.
    if (qr > 0 && soma > CLARIDADE_MAXIMA) {
      const cabe = CLARIDADE_MAXIMA / soma;
      brilho *= cabe;
      qr *= cabe;
      qg *= cabe;
      qb *= cabe;
    }
    const escuro = Math.max(0, 1 - soma);
    saida[i] = (t[j] ?? 0) * (brilho * luz.cor[0] + qr) + TREVAS[0] * escuro;
    saida[i + 1] = (t[j + 1] ?? 0) * (brilho * luz.cor[1] + qg) + TREVAS[1] * escuro;
    saida[i + 2] = (t[j + 2] ?? 0) * (brilho * luz.cor[2] + qb) + TREVAS[2] * escuro;
  };
  /** Onde ler, em `luzes.mapa`, a luz deste ponto do andar. */
  const parte = (x: number, y: number): number => (Math.floor(y * PARTES) * lado * PARTES + Math.floor(x * PARTES)) * 3;
  const acesas = luzes?.mapa;
  const quenteEm = (k: number, c: number): number => (acesas ? (acesas[k + c] ?? 0) * luz.forcaDoFogo : 0);
  // A lava e a fogueira se veem de longe, além do alcance da tocha.
  const vista = Math.max(luz.alcance, ...(luzes?.focos ?? []).map((f) => Math.min(VISTA_LONGE, Math.hypot(f.x - cx, f.y - cy) + f.raio)));

  for (let i = 0; i < saida.length; i += 4) {
    saida[i] = TREVAS[0];
    saida[i + 1] = TREVAS[1];
    saida[i + 2] = TREVAS[2];
    saida[i + 3] = 255;
  }

  // Chão e teto: a distância só depende da linha e da altura do teto. São poucas alturas por andar.
  const linhasA = (acima: number): { z: Float32Array; brilho: Float32Array } => {
    const z = Float32Array.from({ length: A }, (_, y) => (acima * foco) / Math.abs(y + 0.5 - meio));
    return { z, brilho: z.map(claridade) };
  };
  const doChao = linhasA(olho);
  const doTeto = new Map<number, typeof doChao>();
  const linhasDoTeto = (h: number): typeof doChao => {
    const prontas = doTeto.get(h) ?? linhasA(h - olho);
    doTeto.set(h, prontas);
    return prontas;
  };
  const fundo = new Float32Array(L);
  /** O que já está pintado em cada ponto, para um objeto cobrir o outro. */
  const profundidade = new Float32Array(L * A);
  /** A casa sem piso do último ponto da coluna, e a beirada do outro lado dela. */
  let casaDoFundo = -1;
  let zDaBeira = 0;
  let beira: { pedra: Textura | undefined; deLado: boolean; claridade: number } = { pedra: undefined, deLado: false, claridade: 0 };
  /** Pontos da tela em que se vê além da parede. */
  const furados: number[] = [];

  for (let x = 0; x < L; x++) {
    const desvio = ((2 * (x + 0.5)) / L - 1) * ABERTURA;
    const [rx, ry] = [fx + dx * desvio, fy + dy * desvio];
    /** Onde `altura` fica na tela, a esta distância. */
    const naTela = (altura: number, z: number): number => meio - ((altura - olho) * foco) / Math.max(z, 0.01);
    const colunaDoCeu = ceu ? Math.floor((((Math.atan2(rx, -ry) / (2 * Math.PI)) % 1) + 1) * ceu.largura) % ceu.largura : 0;
    const esticado = Math.hypot(rx, ry);

    // De casa em casa até a primeira parede. O teto é pintado no caminho, de cima para baixo: `livre` é a primeira linha
    // ainda vazia. Só quando a altura muda se fecha o trecho de trás.
    let [mx, my] = [Math.floor(cx), Math.floor(cy)];
    const [passoX, passoY] = [rx < 0 ? -1 : 1, ry < 0 ? -1 : 1];
    const [saltoX, saltoY] = [Math.abs(1 / rx), Math.abs(1 / ry)];
    let proximoX = (rx < 0 ? cx - mx : mx + 1 - cx) * saltoX;
    let proximoY = (ry < 0 ? cy - my : my + 1 - cy) * saltoY;
    let z = 0;
    let vertical = false;
    let casa = -1;
    const primeira = indiceDe(lado, { x: mx, y: my });
    let h = alturas.teto[primeira] ?? 1;
    let noCeu = alturas.aberto[primeira] === 1;
    let livre = 0;

    const fecharTeto = (ate: number): void => {
      const fim = Math.min(Math.ceil(meio), Math.max(0, Math.ceil(naTela(h, ate) - 0.5)));
      if (noCeu && ceu) {
        for (let y = livre; y < fim; y++) {
          const v = Math.min(ceu.altura - 1, Math.floor(((meio - y - 0.5) / foco / esticado / TOPO_DO_CEU) * ceu.altura));
          const [i, j] = [(y * L + x) * 4, (v * ceu.largura + colunaDoCeu) * 4];
          for (let c = 0; c < 3; c++) saida[i + c] = ceu.pontos[j + c] ?? 0;
          profundidade[y * L + x] = ate;
        }
      } else {
        const linhas = linhasDoTeto(h);
        for (let y = livre; y < fim; y++) {
          const zt = linhas.z[y] ?? 0;
          // Um pouco além: o que encosta no teto não some nele.
          profundidade[y * L + x] = zt + 0.03;
          if (zt > vista) continue;
          const wx = cx + rx * zt;
          const wy = cy + ry * zt;
          const qx = Math.floor(wx);
          const qy = Math.floor(wy);
          if (qx < 0 || qy < 0 || qx >= lado || qy >= lado) continue;
          const cima = teto[qy * lado + qx];
          if (!cima) continue;
          const k = parte(wx, wy);
          const qr = quenteEm(k, 0) * TETO_ESCURO;
          const qg = quenteEm(k, 1) * TETO_ESCURO;
          const qb = quenteEm(k, 2) * TETO_ESCURO;
          const brilho = linhas.brilho[y] ?? 0;
          if (brilho <= 0 && qr <= 0) continue;
          pintar((y * L + x) * 4, cima, (ponto(wy - qy) * PONTOS + ponto(wx - qx)) * 4, brilho * TETO_ESCURO, qr, qg, qb);
        }
      }
      livre = Math.max(livre, fim);
    };
    /** Um trecho em pé da parede desta casa, da linha `de` até `ate`: a parede inteira ou o que sobra acima de uma passagem. */
    const pintarMuro = (i: number, de: number, ate: number, vazado: boolean): void => {
      const muro = pedra[i];
      const altura = foco / Math.max(z, 0.01);
      if (!muro) return;
      const lugar = vertical ? cy + ry * z : cx + rx * z;
      const fracao = lugar - Math.floor(lugar);
      const u = ponto(fracao);
      const face = vertical ? (passoX < 0 ? 1 : 3) : passoY < 0 ? 2 : 0;
      const enfeite = vazado ? naParede.get(chaveDaFace(i, face)) : undefined;
      const vao = vazado ? vaos.get(chaveDaFace(i, face)) : undefined;
      const brilho = claridade(z) * (vertical ? LADO_ESCURO : 1);
      // A luz que vale é a do chão logo em frente à face.
      const k = vertical ? parte(mx + (passoX > 0 ? -0.05 : 1.05), cy + ry * z) : parte(cx + rx * z, my + (passoY > 0 ? -0.05 : 1.05));
      const [qr, qg, qb] = [quenteEm(k, 0), quenteEm(k, 1), quenteEm(k, 2)];
      for (let y = de; y < ate; y++) {
        const nivel = olho - (y + 0.5 - meio) / altura;
        if (vao && nivel < 1 && vao(fracao - 0.5, nivel)) {
          furados.push(y * L + x);
          continue;
        }
        const j = (ponto(Math.ceil(nivel) - nivel) * PONTOS + u) * 4;
        pintar((y * L + x) * 4, enfeite && nivel < 1 && (enfeite[j + 3] ?? 0) > 127 ? enfeite : muro, j, brilho, qr, qg, qb);
      }
    };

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
      const i = my * lado + mx;
      if (solida[i]) {
        casa = i;
        break;
      }
      const [h2, ceu2] = [alturas.teto[i] ?? 1, alturas.aberto[i] === 1];
      if (h2 === h && ceu2 === noCeu) continue;
      fecharTeto(z);
      if (h2 < h) {
        // Do teto alto para o baixo: a parede por cima da passagem.
        const ate = Math.min(Math.ceil(meio), Math.max(0, Math.ceil(naTela(h2, z) - 0.5)));
        pintarMuro(i, livre, ate, false);
        for (let y = livre; y < ate; y++) profundidade[y * L + x] = z;
        livre = Math.max(livre, ate);
      }
      [h, noCeu] = [h2, ceu2];
    }
    fecharTeto(z);
    fundo[x] = casa < 0 ? vista : z;
    for (let y = livre; y < A; y++) profundidade[y * L + x] = fundo[x] ?? 0;
    const pe = casa < 0 ? Math.floor(meio) : Math.min(A, Math.floor(naTela(0, z)));
    if (casa >= 0) pintarMuro(casa, livre, pe, true);

    casaDoFundo = -1;
    for (let y = Math.max(0, pe, Math.ceil(meio)); y < A; y++) {
      const zc = doChao.z[y] ?? 0;
      if (zc > vista) continue;
      const wx = cx + rx * zc;
      const wy = cy + ry * zc;
      const qx = Math.floor(wx);
      const qy = Math.floor(wy);
      if (qx < 0 || qy < 0 || qx >= lado || qy >= lado) continue;
      const i = qy * lado + qx;
      const especie = especieDe(i);
      if (especie > 0) {
        if (i !== casaDoFundo) acharBeira(rx, ry, qx, qy);
        pintarFundo((y * L + x) * 4, zc, rx, ry, doChao.brilho[y] ?? 0, especie === BURACO);
        continue;
      }
      const k = parte(wx, wy);
      const qr = quenteEm(k, 0);
      const qg = quenteEm(k, 1);
      const qb = quenteEm(k, 2);
      const brilho = doChao.brilho[y] ?? 0;
      if (brilho <= 0 && qr <= 0) continue;
      const j = (ponto(wy - qy) * PONTOS + ponto(wx - qx)) * 4;
      const enfeite = sobreposta[i];
      const piso = enfeite && (enfeite[j + 3] ?? 0) > 127 ? enfeite : pedra[i];
      if (piso) pintar((y * L + x) * 4, piso, j, brilho, qr, qg, qb);
    }
  }

  /** 0 com piso; sobre o fundo do andar e sobre um buraco, cada um com a sua beirada. */
  function especieDe(casa: number): number {
    return buracos?.has(casa) ? BURACO : semPiso[casa] && oFundo ? 1 : 0;
  }

  /**
   * Do outro lado das casas sem piso, a beirada que este raio encontra. Os pontos de uma coluna vão de longe para perto: a
   * beirada só muda de um vão para outro, e procurá-la em cada ponto pesava nos andares com muito vazio.
   */
  function acharBeira(rx: number, ry: number, gx: number, gy: number): void {
    const primeira = gy * lado + gx;
    const especie = especieDe(primeira);
    for (;;) {
      const tx = ((rx > 0 ? gx + 1 : gx) - cx) / rx;
      const ty = ((ry > 0 ? gy + 1 : gy) - cy) / ry;
      const deLado = tx < ty;
      if (deLado) gx += rx > 0 ? 1 : -1;
      else gy += ry > 0 ? 1 : -1;
      const casa = gy * lado + gx;
      if (especieDe(casa) === especie) {
        // Entrou na casa do ponto anterior: dali em diante o caminho é o mesmo.
        if (casa === casaDoFundo) break;
        continue;
      }
      zDaBeira = deLado ? tx : ty;
      beira = { pedra: pedra[casa], deLado, claridade: claridade(zDaBeira) };
      break;
    }
    casaDoFundo = primeira;
  }

  /** O raio passou do piso em `z0`, numa casa sem piso: segue até a superfície lá embaixo ou até a beirada do outro lado. */
  function pintarFundo(i: number, z0: number, rx: number, ry: number, daTocha: number, buraco: boolean): void {
    const nivel = buraco ? FUNDO_DO_BURACO : (oFundo?.nivel ?? 0);
    const zFundo = z0 * (1 + nivel / olho);
    if (zDaBeira < zFundo) {
      const { deLado } = beira;
      if (!beira.pedra) return;
      const wx = cx + rx * zDaBeira;
      const wy = cy + ry * zDaBeira;
      const abaixo = olho * (zDaBeira / z0 - 1);
      const lugar = deLado ? wy : wx;
      const k = parte(wx - rx * 0.05, wy - ry * 0.05);
      // Quanto mais fundo, menos a tocha alcança e mais a lava, ou o que houver lá, clareia.
      const sobe = buraco || !oFundo ? 0 : (oFundo.brilho * 0.55 * abaixo) / nivel;
      const deBaixo = oFundo?.luz.cor ?? [0, 0, 0];
      const sombra = (deLado ? LADO_ESCURO : 1) * (buraco ? 0.8 * Math.exp(-3.2 * abaixo) : Math.max(0.25, 1 - abaixo * 0.6));
      const j = (ponto(abaixo - Math.floor(abaixo)) * PONTOS + ponto(lugar - Math.floor(lugar))) * 4;
      pintar(i, beira.pedra, j, beira.claridade * sombra, quenteEm(k, 0) * sombra + deBaixo[0] * sobe, quenteEm(k, 1) * sombra + deBaixo[1] * sobe, quenteEm(k, 2) * sombra + deBaixo[2] * sobe);
      return;
    }
    // No buraco, lá embaixo só há escuridão.
    if (buraco || !oFundo) return;
    const { material, brilho } = oFundo;
    const N = LADO_DO_MATERIAL;
    // Lá embaixo o desenho é maior: de perto se veria a textura repetida.
    const escala = nivel > 0.5 ? 12 : 24;
    const u = Math.floor((cx + rx * zFundo) * escala);
    const v = Math.floor((cy + ry * zFundo) * escala + (material.corre ?? 0) * luz.tempo);
    pintar(i, material.pontos, ((((v % N) + N) % N) * N + (((u % N) + N) % N)) * 4, Math.min(1, brilho + daTocha * 0.6));
  }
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
      naTela.push({ sx: L / 2 + (q.d / q.z) * foco, sy: meio + ((olho - q.h) * foco) / q.z, iz: 1 / q.z, uz: q.u / q.z, vz: q.v / q.z });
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
      // Em cada linha, os pesos dos três cantos mudam sempre no mesmo passo: dá para saber onde o triângulo começa e acaba.
      const [passoB, passoC] = [(c.sy - a.sy) / area, -(b.sy - a.sy) / area];
      const passoA = -passoB - passoC;
      for (let y = y0; y <= y1; y++) {
        const qy = y + 0.5;
        const b0 = ((0.5 - a.sx) * (c.sy - a.sy) - (c.sx - a.sx) * (qy - a.sy)) / area;
        const c0 = ((b.sx - a.sx) * (qy - a.sy) - (0.5 - a.sx) * (b.sy - a.sy)) / area;
        let [de, ate] = [x0, x1];
        for (const [peso, passo] of [[1 - b0 - c0, passoA], [b0, passoB], [c0, passoC]] as const) {
          const zero = (-1e-6 - peso) / passo;
          if (passo > 0) de = Math.max(de, Math.ceil(zero));
          else if (passo < 0) ate = Math.min(ate, Math.floor(zero));
          else if (peso < -1e-6) ate = -1;
        }
        for (let x = de; x <= ate; x++) {
          const pb = b0 + passoB * x;
          const pc = c0 + passoC * x;
          const pa = 1 - pb - pc;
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
    if (s.noPiso && z < EM_CIMA) return false;
    if (s.frente && ox * s.frente[0] + oy * s.frente[1] > 0) return false;
    if (z < 0.1 - s.raio || longe > z * ABERTURA + s.raio + 0.4) return false;
    // Longe da tocha e fora das luzes paradas não se vê nada.
    if (z > (s.iluminado ? vista : luz.alcance + 0.5)) return false;
    if (z < s.raio + 0.4) return true;
    // Atrás de parede em toda a largura dele.
    const [meioX, meiaLargura] = [L / 2 + ((ox * dx + oy * dy) / z) * foco, (s.raio * foco) / (z - s.raio)];
    const fim = Math.min(L - 1, Math.ceil(meioX + meiaLargura));
    for (let x = Math.max(0, Math.floor(meioX - meiaLargura)); x <= fim; x++) if ((fundo[x] ?? 0) > z - s.raio) return true;
    return false;
  });
  // As sombras antes de tudo o que está em pé.
  for (const contorno of aVista.flatMap((s) => s.sombra)) {
    preencher(projetar(contorno), (i) => {
      for (let c = i * 4; c < i * 4 + 3; c++) saida[c] = (saida[c] ?? 0) * (1 - SOMBRA / 2);
    });
  }
  for (const { faces } of aVista) {
    for (const { pontos, uv, material, normal, doisLados, comoParede, quente } of faces) {
      const [p] = pontos;
      if (!p) continue;
      const [ox, oy, oz] = [cx - p[0], cy - p[1], olho - p[2]];
      const deFrente = (normal[0] * ox + normal[1] * oy + normal[2] * oz) / (Math.hypot(ox, oy, oz) || 1);
      if (deFrente <= 0 && !doisLados) continue;
      const luzDaFace = !comoParede ? LUZ_DE_LADO + LUZ_DE_FRENTE * Math.abs(deFrente) : Math.abs(normal[0]) > 0.5 ? LADO_ESCURO : 1;
      pintarFace(projetar(pontos, uv), material, luzDaFace, quente);
    }
  }
  function pintarFace(poligono: NaTela[], { pontos, aceso, corre = 0 }: Material, luzDaFace: number, quente: Vetor): void {
    const N = LADO_DO_MATERIAL;
    const [qr, qg, qb] = [quente[0] * luz.forcaDoFogo, quente[1] * luz.forcaDoFogo, quente[2] * luz.forcaDoFogo];
    const andou = Math.floor(corre * luz.tempo);
    preencher(poligono, (i, z, u, v) => {
      const j = ((((Math.floor(v) + andou) % N) + N) % N * N + (((Math.floor(u) % N) + N) % N)) * 4;
      if ((pontos[j + 3] ?? 0) < 128) return;
      profundidade[i] = z;
      if (aceso) pintar(i * 4, pontos, j, 1);
      else pintar(i * 4, pontos, j, claridade(z) * luzDaFace, qr, qg, qb);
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
    const pe = meio + ((olho - placa.base) * foco) / z;
    const esquerda = L / 2 + (desvio / z) * foco - tamanho / 2;
    const brilho = Math.max(placa.brilhoMinimo, claridade(z));
    const k = parte(placa.x, placa.y);
    const [qr, qg, qb] = placa.acesa ? [0, 0, 0] : [quenteEm(k, 0) * 0.7, quenteEm(k, 1) * 0.7, quenteEm(k, 2) * 0.7];
    if (placa.sombra) {
      const chao = meio + (olho * foco) / z;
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
        if ((placa.textura[j + 3] ?? 0) > 127) pintar((y * L + x) * 4, placa.textura, j, brilho, qr, qg, qb);
      }
    }
  }
  p.putImageData(quadro, 0, 0);
}
