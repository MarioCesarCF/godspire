import type { CSSProperties } from 'react';
import { desenho } from './arte';
import { TEMPOS, useViagem, type TipoViagem } from './transicao';

/** Cena de cada viagem. */
export const CENA: Record<TipoViagem, string> = {
  cidade: 'viagens/estrada_cidade',
  torre: 'viagens/estrada_torre',
  andar: 'viagens/escada',
  queda: 'viagens/queda',
};

export function TelaDeViagem() {
  const viagem = useViagem();
  if (!viagem) return null;
  const cena = CENA[viagem.tipo];
  const tempo = {
    '--entrada': `${TEMPOS.entrada}ms`,
    '--saida': `${TEMPOS.saida}ms`,
    '--total': `${TEMPOS.entrada + TEMPOS.parada[viagem.tipo] + TEMPOS.saida}ms`,
  } as CSSProperties;
  return (
    <div className={`viagem viagem-${viagem.tipo}`} style={tempo} role="status">
      <img className="pixel" src={desenho(cena)} alt="" />
      <p>{viagem.legenda}</p>
    </div>
  );
}
