import { transitavel } from '../engine/exploracao';
import type { EstadoIncursao, Ponto } from '../engine/types';

/** Norte, leste, sul e oeste: o passo à frente de quem olha para cada lado. */
const FRENTES: readonly Ponto[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/** O giro soma quartos de volta sem voltar a zero, para a câmera girar sempre pelo lado mais curto. */
/** O giro de quem dá este passo. */
export const giroDe = (passo: Ponto): number => FRENTES.findIndex((f) => f.x === passo.x && f.y === passo.y);

export const frenteDe = (giro: number): Ponto => FRENTES[((giro % 4) + 4) % 4] ?? { x: 0, y: -1 };

/** Ao chegar num andar, o grupo olha para o lado com mais chão livre, e não para uma parede. */
export function giroInicial(cena: EstadoIncursao): number {
  const livre = FRENTES.map((f) => {
    let casas = 0;
    const p = { ...cena.posicao };
    while (transitavel(cena, { x: p.x + f.x, y: p.y + f.y })) {
      p.x += f.x;
      p.y += f.y;
      casas++;
    }
    return casas;
  });
  return livre.indexOf(Math.max(...livre));
}

export type Lado = 'esquerda' | 'direita' | 'tras';

/** De que lado está quem o grupo não vê por não estar olhando; `null` se está à frente. */
export function ladoForaDaVista(de: Ponto, giro: number, alvo: Ponto): Lado | null {
  const f = frenteDe(giro);
  const [dx, dy] = [alvo.x - de.x, alvo.y - de.y];
  const frente = dx * f.x + dy * f.y;
  const direita = dy * f.x - dx * f.y;
  if (frente > 0 && Math.abs(direita) <= frente) return null;
  if (frente <= 0 && Math.abs(direita) <= -frente) return 'tras';
  return direita > 0 ? 'direita' : 'esquerda';
}
