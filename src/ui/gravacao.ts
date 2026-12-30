import { createStore, get, set } from 'idb-keyval';
import { converter, type Conversao } from '../engine/conversao';
import type { EstadoJogo } from '../engine/types';
import { sortearSemente } from './semente';

/** Banco próprio: no GitHub Pages, outros jogos dividem a mesma origem. */
const BANCO = createStore('godspire', 'salvo');
const CHAVE = 'jogo';
const CHAVE_PREFERENCIAS = 'preferencias';

/** Do aparelho, não do jogo: recomeçar não muda. */
export interface Preferencias {
  musica: boolean;
  efeitos: boolean;
  /** De 0 a 100. */
  volumeMusica: number;
  volumeEfeitos: number;
}
export const PREFERENCIAS_PADRAO: Preferencias = { musica: true, efeitos: true, volumeMusica: 100, volumeEfeitos: 100 };

export const lerPreferencias = async (): Promise<Preferencias> => ({
  ...PREFERENCIAS_PADRAO,
  ...(await get<Partial<Preferencias>>(CHAVE_PREFERENCIAS, BANCO)),
});
export const gravarPreferencias = (p: Preferencias): Promise<void> => set(CHAVE_PREFERENCIAS, p, BANCO);

/** `null` = ainda não há jogo. Um salvo com problema continua gravado, como está. */
export async function carregar(): Promise<Conversao | null> {
  const salvo = await get<unknown>(CHAVE, BANCO);
  if (!salvo) return null;
  const resultado = converter(salvo, sortearSemente());
  // Só grava por cima depois de converter o jogo inteiro.
  if ('jogo' in resultado && resultado.jogo !== salvo) await gravar(resultado.jogo);
  return resultado;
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
