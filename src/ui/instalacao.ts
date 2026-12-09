import { useSyncExternalStore } from 'react';

/** Convite do Android para instalar; ainda não faz parte dos tipos do DOM. */
interface ConviteDoNavegador extends Event {
  prompt: () => Promise<unknown>;
}

/** O que dá para oferecer a quem ainda não instalou o jogo. */
export type Instalacao = 'botao' | 'instrucao_iphone' | null;

let convite: ConviteDoNavegador | null = null;
const ouvintes = new Set<() => void>();

function trocarConvite(novo: ConviteDoNavegador | null): void {
  convite = novo;
  for (const avisar of ouvintes) avisar();
}

/** O convite pode chegar antes da primeira tela: chamar antes de montar o app. */
export function ouvirConvite(): void {
  addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    trocarConvite(ev as ConviteDoNavegador);
  });
  addEventListener('appinstalled', () => trocarConvite(null));
}

function situacao(): Instalacao {
  if (matchMedia('(display-mode: standalone)').matches) return null;
  if (convite) return 'botao';
  // `standalone` só existe no iPhone e no iPad, que se apresenta como Mac.
  return 'standalone' in navigator && navigator.maxTouchPoints > 0 ? 'instrucao_iphone' : null;
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}

export const useInstalacao = (): Instalacao => useSyncExternalStore(assinar, situacao);

/** Abre a instalação do Android. Cada convite só serve uma vez. */
export function instalar(): void {
  void convite?.prompt();
  trocarConvite(null);
}
