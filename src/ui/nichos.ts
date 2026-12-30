/** O marco de cada sala com tema, dentro do nicho aberto na parede. As medidas estão em `nichos/pecas.ts`. */
import { criarRng } from '../engine/rng';
import type { Malha } from './malhas';
import * as abismo from './nichos/abismo';
import * as bosque from './nichos/bosque';
import * as catacumbas from './nichos/catacumbas';
import * as cidadela from './nichos/cidadela';
import * as deuses from './nichos/deuses';
import * as elfos from './nichos/elfos';
import * as gelo from './nichos/gelo';
import * as goblins from './nichos/goblins';
import * as ruinas from './nichos/ruinas';
import * as vulcao from './nichos/vulcao';
import type { Medidas } from './nichos/pecas';
import type { TemaId } from './temas';

const FAZER: Record<TemaId, (m: Medidas) => Malha> = {
  ...abismo,
  ...bosque,
  ...catacumbas,
  ...cidadela,
  ...deuses,
  ...elfos,
  ...gelo,
  ...goblins,
  ...ruinas,
  ...vulcao,
};
const VARIACOES = 3;
const prontos = new Map<string, Malha>();

export function nicho(tema: TemaId, largura: number, fundo: number, variacao: number): Malha {
  const v = variacao % VARIACOES;
  const chave = `${tema}/${largura}/${fundo}/${v}`;
  let malha = prontos.get(chave);
  if (!malha) {
    const feita = FAZER[tema]({ largura, fundo, rng: criarRng(v * 7919 + largura * 31 + fundo) });
    // A ponta que passa um pouco da rocha fica rente a ela, para não aparecer na sala vizinha.
    const dentro = (x: number): number => Math.max(-largura / 2, Math.min(largura / 2, x));
    malha = feita.map((f) => ({ ...f, pontos: f.pontos.map(([x, y, z]) => [dentro(x), Math.min(fundo, y), z] as const) }));
    prontos.set(chave, malha);
  }
  return malha;
}
