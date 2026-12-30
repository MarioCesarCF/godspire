/** As casas do andar e as contas em cima delas, usadas por quem cava (`plantas.ts`) e por quem lê o mapa. */
import type { Ponto, Sala } from './types';

export const PAREDE = '#';
export const CHAO = '.';
export const PORTA_SECRETA = '+';
/** Lava, água ou vazio: vê-se por cima, e não se pisa. */
export const FUNDO = '~';

export type Grade = string[][];

export const indiceDe = (lado: number, p: Ponto): number => p.y * lado + p.x;
export const pontoDe = (lado: number, indice: number): Ponto => ({
  x: indice % lado,
  y: Math.floor(indice / lado),
});
export const mesmoPonto = (a: Ponto, b: Ponto): boolean => a.x === b.x && a.y === b.y;
/** Distância em casas contando diagonais. */
export const distancia = (a: Ponto, b: Ponto): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function vizinhos(lado: number, { x, y }: Ponto): Ponto[] {
  return [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ].filter((p) => p.x >= 0 && p.y >= 0 && p.x < lado && p.y < lado);
}

export const centro = (s: Sala): Ponto => ({
  x: s.x + Math.floor(s.largura / 2),
  y: s.y + Math.floor(s.altura / 2),
});

/** Casas da sala; `margem` descarta a borda (positiva) ou inclui o entorno (negativa). */
export function casasDaSala(s: Sala, margem = 0): Ponto[] {
  const casas: Ponto[] = [];
  for (let y = s.y + margem; y < s.y + s.altura - margem; y++) {
    for (let x = s.x + margem; x < s.x + s.largura - margem; x++) casas.push({ x, y });
  }
  return casas;
}

export const ler = (grade: Grade, p: Ponto): string => grade[p.y]?.[p.x] ?? PAREDE;
export function escrever(grade: Grade, p: Ponto, casa: string): void {
  const linha = grade[p.y];
  if (linha) linha[p.x] = casa;
}

/** Quantos passos de cada casa até a origem, sem passar por porta secreta; -1 onde não se chega. */
export function mapaDePassos(grade: Grade, origem: Ponto): { passos: Int16Array; ordem: number[] } {
  const lado = grade.length;
  const passos = new Int16Array(lado ** 2).fill(-1);
  const ordem = [indiceDe(lado, origem)];
  passos[ordem[0] ?? 0] = 0;
  // Roda dezenas de vezes por andar: nada de criar um ponto por casa. A borda é sempre parede.
  for (const atual of ordem) {
    const d = (passos[atual] ?? 0) + 1;
    const x = atual % lado;
    const y = (atual - x) / lado;
    const linha = grade[y];
    const visitar = (i: number): void => {
      if (passos[i] !== -1) return;
      passos[i] = d;
      ordem.push(i);
    };
    if (linha?.[x + 1] === CHAO) visitar(atual + 1);
    if (linha?.[x - 1] === CHAO) visitar(atual - 1);
    if (grade[y + 1]?.[x] === CHAO) visitar(atual + lado);
    if (grade[y - 1]?.[x] === CHAO) visitar(atual - lado);
  }
  return { passos, ordem };
}

/** As casas de chão a que se chega da origem, da mais perto para a mais longe, com os passos até cada uma. */
export function passosDesde(grade: Grade, origem: Ponto): Map<number, number> {
  const { passos, ordem } = mapaDePassos(grade, origem);
  return new Map(ordem.map((i) => [i, passos[i] ?? 0]));
}
