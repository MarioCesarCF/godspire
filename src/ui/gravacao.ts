import { createStore, get, set } from 'idb-keyval';
import { VERSAO_JOGO } from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';

/** Banco próprio: no GitHub Pages, outros jogos dividem a mesma origem. */
const BANCO = createStore('godspire', 'salvo');
const CHAVE = 'jogo';

export interface Carregado {
  jogo: EstadoJogo | null;
  /** Havia um jogo salvo num formato antigo, que não serve mais. */
  incompativel: boolean;
}

export async function carregar(): Promise<Carregado> {
  const salvo = await get<EstadoJogo>(CHAVE, BANCO);
  if (!salvo) return { jogo: null, incompativel: false };
  return salvo.versao === VERSAO_JOGO
    ? { jogo: salvo, incompativel: false }
    : { jogo: null, incompativel: true };
}

let fila: Promise<void> = Promise.resolve();
let pediuParaManter = false;

/** Pede ao navegador que não apague o jogo quando faltar espaço. Ele pode recusar. */
function pedirParaManter(): void {
  if (pediuParaManter) return;
  pediuParaManter = true;
  // Sem HTTPS (rede de casa), `storage` não existe.
  const storage = navigator.storage as StorageManager | undefined;
  storage?.persist().catch(() => undefined);
}

/** Grava em ordem: uma gravação só começa quando a anterior termina. */
export function gravar(jogo: EstadoJogo | null): Promise<void> {
  pedirParaManter();
  const proxima = fila.catch(() => undefined).then(() => set(CHAVE, jogo, BANCO));
  fila = proxima;
  return proxima;
}
