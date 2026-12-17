import type { Ponto } from '../engine/types';

/** Tempo em cada casa. */
export const PASSO_MS = 170;
/** Quanto o dedo anda, em px, até deixar de ser um toque. */
export const FOLGA = 12;
/** Distância máxima entre o dedo e o ponto de apoio: inverter a direção responde logo. */
export const ALCANCE = 40;
/** O eixo menor só conta se tiver esta parte do maior; abaixo disso é tremor do dedo. */
const PARTE_MINIMA = 0.4;

/** Passos que o gesto pede, o preferido primeiro. O segundo serve quando há parede no primeiro. */
export function passosDoGesto(apoio: Ponto, dedo: Ponto): Ponto[] {
  const dx = dedo.x - apoio.x;
  const dy = dedo.y - apoio.y;
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
  if (Math.max(ax, ay) < FOLGA) return [];
  const horizontal = { x: Math.sign(dx), y: 0 };
  const vertical = { x: 0, y: Math.sign(dy) };
  const passos = ax >= ay ? [horizontal, vertical] : [vertical, horizontal];
  return Math.min(ax, ay) >= PARTE_MINIMA * Math.max(ax, ay) ? passos : passos.slice(0, 1);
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
