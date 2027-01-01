import { useSyncExternalStore } from 'react';

/**
 * Viagens entre telas: uma cena em tela cheia (estrada para a cidade, estrada para a torre, escada entre andares, queda por um alçapão)
 * aparece, a troca de tela acontece por trás dela e a cena some. Quem mostra é `TelaDeViagem`.
 */
export type TipoViagem = 'cidade' | 'torre' | 'andar' | 'queda';

export interface Viagem {
  tipo: TipoViagem;
  legenda: string;
  /** Na queda: de que bioma é a pedra do poço. */
  bioma?: string;
}

/** Aparecendo, parada e sumindo; a troca de tela acontece quando a cena já cobre tudo. */
export const TEMPOS = {
  entrada: 250,
  parada: { cidade: 700, torre: 700, andar: 600, queda: 800 } satisfies Record<TipoViagem, number>,
  saida: 350,
};

let atual: Viagem | null = null;
const ouvintes = new Set<() => void>();

function publicar(viagem: Viagem | null): void {
  atual = viagem;
  for (const ouvir of ouvintes) ouvir();
}

/** Mostra a viagem e troca a tela por trás dela. Um segundo toque durante a viagem não faz nada. */
export function viajar(viagem: Viagem, mudar: () => void): void {
  if (atual) return;
  publicar(viagem);
  setTimeout(mudar, TEMPOS.entrada);
  setTimeout(() => publicar(null), TEMPOS.entrada + TEMPOS.parada[viagem.tipo] + TEMPOS.saida);
}

export function useViagem(): Viagem | null {
  return useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    () => atual,
  );
}
