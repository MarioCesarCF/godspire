import { EXPLORACAO } from '../engine/dados/balanceamento';
import type { Ponto } from '../engine/types';

/** Tempo em cada casa: os inimigos andam no mesmo relógio. */
export const PASSO_MS = EXPLORACAO.passoGrupoMs;
/** Quanto o dedo anda, em px, até deixar de ser um toque. */
export const FOLGA = 12;
/** Distância máxima entre o dedo e o ponto de apoio: inverter a direção responde logo. */
export const ALCANCE = 40;
/** O eixo menor só conta se tiver esta parte do maior; abaixo disso é tremor do dedo. */
const PARTE_MINIMA = 0.4;
/** Andando num eixo, o outro só toma a frente quando passa dele nesta proporção: na diagonal, segue reto. */
const TROCA_DE_EIXO = 1.5;

/**
 * Passos que o gesto pede, o preferido primeiro. O segundo serve quando há parede no primeiro. `anterior` é o
 * passo preferido da última leitura do mesmo gesto.
 */
export function passosDoGesto(apoio: Ponto, dedo: Ponto, anterior?: Ponto): Ponto[] {
  const dx = dedo.x - apoio.x;
  const dy = dedo.y - apoio.y;
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
  if (Math.max(ax, ay) < FOLGA) return [];
  const horizontal = { x: Math.sign(dx), y: 0 };
  const vertical = { x: 0, y: Math.sign(dy) };
  const horizontalPrimeiro = anterior?.x ? ay < TROCA_DE_EIXO * ax : anterior?.y ? ax > TROCA_DE_EIXO * ay : ax >= ay;
  const passos = horizontalPrimeiro ? [horizontal, vertical] : [vertical, horizontal];
  return Math.min(ax, ay) >= PARTE_MINIMA * Math.max(ax, ay) ? passos : passos.slice(0, 1);
}

/**
 * Casa para onde o gesto leva, entre as `livre`s. Com o dedo na diagonal, andando rente a uma parede, entra na
 * primeira abertura dela em vez de passar reto: a casa ao lado está livre e a de onde o grupo veio dava na parede.
 * Numa sala aberta as duas estão livres e o grupo segue reto.
 */
export function destinoDoGesto(posicao: Ponto, passos: Ponto[], livre: (p: Ponto) => boolean): Ponto | undefined {
  const somar = (a: Ponto, b: Ponto): Ponto => ({ x: a.x + b.x, y: a.y + b.y });
  const [frente, lado] = passos;
  if (frente && lado) {
    const abertura = somar(posicao, lado);
    const veioDe = { x: posicao.x - frente.x, y: posicao.y - frente.y };
    if (livre(abertura) && !livre(somar(veioDe, lado))) return abertura;
  }
  return passos.map((p) => somar(posicao, p)).find(livre);
}

/** O ponto de apoio é arrastado pelo dedo quando ele se afasta demais. */
export function seguirDedo(apoio: Ponto, dedo: Ponto): Ponto {
  const dx = dedo.x - apoio.x;
  const dy = dedo.y - apoio.y;
  const distancia = Math.hypot(dx, dy);
  if (distancia <= ALCANCE) return apoio;
  const sobra = 1 - ALCANCE / distancia;
  return { x: apoio.x + dx * sobra, y: apoio.y + dy * sobra };
}
