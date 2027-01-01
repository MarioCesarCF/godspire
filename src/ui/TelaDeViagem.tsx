import type { CSSProperties } from 'react';
import { desenho } from './arte';
import { Poco } from './Poco';
import { TEMPOS, useViagem, type TipoViagem } from './transicao';

/** Cena de cada viagem; a da queda é o poço, desenhado na hora. */
export const CENA: Record<Exclude<TipoViagem, 'queda'>, string> = {
  cidade: 'viagens/estrada_cidade',
  torre: 'viagens/estrada_torre',
  andar: 'viagens/escada',
};

export function TelaDeViagem() {
  const viagem = useViagem();
  if (!viagem) return null;
  const tempo = {
    '--entrada': `${TEMPOS.entrada}ms`,
    '--saida': `${TEMPOS.saida}ms`,
    '--total': `${TEMPOS.entrada + TEMPOS.parada[viagem.tipo] + TEMPOS.saida}ms`,
  } as CSSProperties;
  return (
    <div className={`viagem viagem-${viagem.tipo}`} style={tempo} role="status">
      {viagem.tipo === 'queda' ? <Poco bioma={viagem.bioma ?? 'abismo'} /> : <img className="pixel" src={desenho(CENA[viagem.tipo])} alt="" />}
      <p>{viagem.legenda}</p>
    </div>
  );
}
