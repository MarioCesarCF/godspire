import type { ReactNode } from 'react';
import { AVANCADAS } from '../engine/dados/avancadas';
import { CLASSES } from '../engine/dados/classes';
import type { Personagem } from '../engine/types';
import { NOME_RARIDADE } from './descricoes';
import { Retrato } from './Retrato';

interface PropsBarra {
  tipo: 'pv' | 'pm' | 'xp';
  nome: string;
  valor: number;
  maximo: number;
}

export function Barra({ tipo, nome, valor, maximo }: PropsBarra) {
  return (
    <span
      className={`barra barra-${tipo}`}
      role="meter"
      aria-label={nome}
      aria-valuenow={valor}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuetext={`${valor} de ${maximo}`}
    >
      <span style={{ transform: `scaleX(${maximo > 0 ? Math.min(1, valor / maximo) : 0})` }} />
    </span>
  );
}

export function Moldura({ raridade, children }: { raridade?: string; children: ReactNode }) {
  return <span className={`moldura ${raridade ? `raridade-${raridade}` : ''}`}>{children}</span>;
}

/** Retrato, nome, classe, raridade e nível. `children` vem abaixo do texto. */
export function Carta({ p, children }: { p: Personagem; children?: ReactNode }) {
  return (
    <span className="carta">
      <Moldura raridade={p.raridade}>
        <Retrato p={p} />
      </Moldura>
      <span className="carta-texto">
        <strong className="nome">{p.nome}</strong>
        <span className="suave">
          {(p.avancada ? AVANCADAS[p.avancada] : CLASSES[p.classe]).nome}{' '}
          <span className={`texto-${p.raridade}`}>{NOME_RARIDADE[p.raridade]}</span>, nível{' '}
          {p.nivel}
        </span>
        {children}
      </span>
    </span>
  );
}
