import { aberta, ehFundo } from '../engine/exploracao';
import { indiceDe, pontoDe } from '../engine/mapa';
import type { EstadoIncursao, Ponto } from '../engine/types';
import { desenho, temDesenho, variacoes } from './arte';
import { enfeitesDoAndar } from './enfeites';
import { TEMAS, focosDosNichos, focosDasParedes, temasDoAndar } from './temas';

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
  // A visão de cima está guardada: o que é novo só tem modelo, e aqui fica de fora.
  const enfeites = enfeitesDoAndar(cena, bioma).filter((e) => temDesenho(`enfeites/${e.nome}`)).map((e) => ({ ...e, img: imagem(desenho(`enfeites/${e.nome}`)) }));
  const temas = temasDoAndar(cena, bioma).filter(({ tema }) => TEMAS[tema].deCima);
  const marcos = temas.flatMap(({ tema, nicho }) => (nicho ? [{ nicho, ...TEMAS[tema].deCima }] : [])).map(({ nicho, marco, lava }) => ({
    nicho,
    comLava: lava,
    lavas: variacoes('enfeites/lava').map(imagem),
    img: marco && imagem(desenho(`enfeites/${marco}`)),
  }));
  const naParede = enfeites.map(({ em, nome }) => ({ em, nome, face: 2 }));
  const focos = [...focosDosNichos(cena, temas), ...focosDasParedes(cena, naParede)];
  const pintar = (): void => {
    const p = pincel(tela);
    p.fillStyle = SOMBRA;
    for (let i = 0; i < lado ** 2; i++) {
      const casa = pontoDe(lado, i);
      const piso = aberta(cena, casa) && !ehFundo(cena, casa);
      const img = (piso ? pisos : muros)[variacaoDe(casa)];
      if (img) p.drawImage(img, casa.x * PONTOS, casa.y * PONTOS, PONTOS, PONTOS);
      // A parede de cima projeta sombra no chão: dá altura a ela.
      if (piso && !aberta(cena, { x: casa.x, y: casa.y - 1 })) {
        p.fillRect(casa.x * PONTOS, casa.y * PONTOS, PONTOS, PONTOS / 4);
      }
    }
    // A luz da lava, só nas casas em que ela bate.
    for (const { x, y, raio, forca, cor, casas } of focos) {
      const luz = p.createRadialGradient(x * PONTOS, y * PONTOS, 0, x * PONTOS, y * PONTOS, raio * PONTOS);
      const tom = cor.map((c) => Math.round(Math.min(1, c / 1.3) * 255)).join(' ');
      luz.addColorStop(0, `rgb(${tom} / ${forca * 0.55})`);
      luz.addColorStop(1, `rgb(${tom} / 0)`);
      p.save();
      p.globalCompositeOperation = 'overlay';
      p.fillStyle = luz;
      for (const i of casas) p.fillRect((i % lado) * PONTOS, Math.floor(i / lado) * PONTOS, PONTOS, PONTOS);
      p.restore();
    }
    for (const { nicho, comLava, lavas, img } of marcos) {
      for (const casa of nicho.casas) {
        const lava = lavas[variacaoDe(casa)];
        if (lava && comLava) p.drawImage(lava, casa.x * PONTOS, casa.y * PONTOS, PONTOS, PONTOS);
      }
      const [de, ate] = [nicho.casas[0], nicho.casas.at(-1)];
      if (!de || !ate) continue;
      if (comLava) {
        // A beirada de pedra: sem ela, a lava parece mais um piso.
        p.strokeStyle = '#1d1210';
        p.lineWidth = 4;
        p.strokeRect(de.x * PONTOS + 2, de.y * PONTOS + 2, (ate.x - de.x + 1) * PONTOS - 4, (ate.y - de.y + 1) * PONTOS - 4);
      }
      if (img) p.drawImage(img, ((de.x + ate.x) / 2) * PONTOS, ((de.y + ate.y) / 2) * PONTOS, PONTOS, PONTOS);
    }
    for (const { em, img, espelhado, subida } of enfeites) {
      p.save();
      p.translate(em.x * PONTOS + PONTOS / 2, em.y * PONTOS - subida);
      if (espelhado) p.scale(-1, 1);
      p.drawImage(img, -PONTOS / 2, 0, PONTOS, PONTOS);
      p.restore();
    }
  };
  const faltam = [...pisos, ...muros, ...marcos.flatMap(({ lavas, img }) => (img ? [...lavas, img] : lavas)), ...new Set(enfeites.map((e) => e.img))].filter((img) => !img.complete);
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
