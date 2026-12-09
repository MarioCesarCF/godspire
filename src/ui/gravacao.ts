import { get, set } from 'idb-keyval';
import { VERSAO_JOGO } from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';

const CHAVE = 'jogo';

export interface Carregado {
  jogo: EstadoJogo | null;
  /** Havia um jogo salvo num formato antigo, que não serve mais. */
  incompativel: boolean;
}

export async function carregar(): Promise<Carregado> {
  const salvo = await get<EstadoJogo>(CHAVE);
  if (!salvo) return { jogo: null, incompativel: false };
  return salvo.versao === VERSAO_JOGO
    ? { jogo: salvo, incompativel: false }
    : { jogo: null, incompativel: true };
}

let fila: Promise<void> = Promise.resolve();

/** Grava em ordem: uma gravação só começa quando a anterior termina. */
export function gravar(jogo: EstadoJogo | null): Promise<void> {
  const proxima = fila.catch(() => undefined).then(() => set(CHAVE, jogo));
  fila = proxima;
  return proxima;
}
