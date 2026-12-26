import { transitavel } from '../engine/exploracao';
import { indiceDe, pontoDe } from '../engine/mapa';
import type { EstadoIncursao, Ponto } from '../engine/types';
import { desenho, variacoes } from './arte';
import { enfeitesDoAndar } from './enfeites';

/** Lado do desenho de cada casa, em pontos. O CSS amplia sem borrar. */
export const PONTOS = 32;
/** Casas de escuridão em volta do mapa: a luz da tocha não chega a passar delas. */
export const BORDA = 10;

/** R, G, B e opacidade (0 a 255). As trevas têm a cor do fundo do mapa (`--trevas`). */
const TREVAS = [5, 7, 11, 255];
/** Já visto, mas fora do alcance da tocha. */
const PENUMBRA = [8, 11, 20, 168];
const SOMBRA = 'rgb(5 7 11 / 0.45)';

/** Sempre a mesma variação na mesma casa, sem um padrão que salte aos olhos. */
export const variacaoDe = ({ x, y }: Ponto): number => (((x * 73856093) ^ (y * 19349663)) >>> 3) % 4;

/** Na memória comum: o desenho pronto não se perde quando o celular recolhe a placa de vídeo. */
function pincel(tela: HTMLCanvasElement): CanvasRenderingContext2D {
  const p = tela.getContext('2d', { willReadFrequently: true });
  if (!p) throw new Error('Sem suporte a canvas');
  return p;
}

const imagens = new Map<string, HTMLImageElement>();

function imagem(endereco: string): HTMLImageElement {
  let img = imagens.get(endereco);
  if (!img) {
    img = new Image();
    img.src = endereco;
    imagens.set(endereco, img);
  }
  return img;
}

/**
 * Desenha o andar inteiro de uma vez; a escuridão por cima esconde o que não foi revelado. Assim,
 * andar por uma parte nova custa o mesmo que por uma já vista. Devolve como desistir.
 */
export function pintarAndar(tela: HTMLCanvasElement, cena: EstadoIncursao, bioma: string): () => void {
  const { lado } = cena.mapa;
  const pisos = variacoes(`cenario/${bioma}/chao`).map(imagem);
  const muros = variacoes(`cenario/${bioma}/parede`).map(imagem);
  const enfeites = enfeitesDoAndar(cena, bioma).map((e) => ({ ...e, img: imagem(desenho(`enfeites/${e.nome}`)) }));
  const pintar = (): void => {
    const p = pincel(tela);
    p.fillStyle = SOMBRA;
    for (let i = 0; i < lado ** 2; i++) {
      const casa = pontoDe(lado, i);
      const piso = transitavel(cena, casa);
      const img = (piso ? pisos : muros)[variacaoDe(casa)];
      if (img) p.drawImage(img, casa.x * PONTOS, casa.y * PONTOS, PONTOS, PONTOS);
      // A parede de cima projeta sombra no chão: dá altura a ela.
      if (piso && !transitavel(cena, { x: casa.x, y: casa.y - 1 })) {
        p.fillRect(casa.x * PONTOS, casa.y * PONTOS, PONTOS, PONTOS / 4);
      }
    }
    for (const { em, img, espelhado, subida } of enfeites) {
      p.save();
      p.translate(em.x * PONTOS + PONTOS / 2, em.y * PONTOS - subida);
      if (espelhado) p.scale(-1, 1);
      p.drawImage(img, -PONTOS / 2, 0, PONTOS, PONTOS);
      p.restore();
    }
  };
  const faltam = [...pisos, ...muros, ...new Set(enfeites.map((e) => e.img))].filter((img) => !img.complete);
  let desistiu = false;
  // Na volta de uma luta já está tudo carregado: pinta antes de a tela aparecer.
  if (faltam.length === 0) pintar();
  else {
    void Promise.allSettled(faltam.map((img) => img.decode())).then(() => {
      if (!desistiu) pintar();
    });
  }
  return () => {
    desistiu = true;
  };
}

/** Um ponto por casa: refazer a cada passo quase não custa. */
export function pintarEscuridao(tela: HTMLCanvasElement, cena: EstadoIncursao, acesas: Ponto[]): void {
  const { lado } = cena.mapa;
  const total = lado + 2 * BORDA;
  const pontos = new ImageData(total, total);
  const naTocha = new Set(acesas.map((p) => indiceDe(lado, p)));
  for (let y = 0; y < total; y++) {
    for (let x = 0; x < total; x++) {
      const casa = { x: x - BORDA, y: y - BORDA };
      const dentro = casa.x >= 0 && casa.y >= 0 && casa.x < lado && casa.y < lado;
      const i = indiceDe(lado, casa);
      if (dentro && cena.reveladas[i]) {
        if (!naTocha.has(i)) pontos.data.set(PENUMBRA, (y * total + x) * 4);
      } else pontos.data.set(TREVAS, (y * total + x) * 4);
    }
  }
  pincel(tela).putImageData(pontos, 0, 0);
}
