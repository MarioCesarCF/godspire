import type { BiomaId, EstadoIncursao, EventoMapa } from '../engine/types';
import { desenho } from './arte';

export const LUGARES_DA_LUTA = ['sala', 'corredor', 'guardiao'] as const;
type LugarDaLuta = (typeof LUGARES_DA_LUTA)[number];

/** O guardião da escada tem o cenário dele; os outros, o do lugar em que o grupo os encontrou. */
export function lugarDaLuta({ mapa, posicao: { x, y } }: Pick<EstadoIncursao, 'mapa' | 'posicao'>, { tipo }: Pick<EventoMapa, 'tipo'>): LugarDaLuta {
  if (tipo === 'boss') return 'guardiao';
  return mapa.salas.some((s) => x >= s.x && x < s.x + s.largura && y >= s.y && y < s.y + s.altura) ? 'sala' : 'corredor';
}

export const desenhoDoCenario = (bioma: BiomaId, lugar: LugarDaLuta): string => desenho(`lutas/${bioma}-${lugar}`);

/** Desenhos de scripts/cenarios. */
export function CenarioDaLuta({ bioma, lugar }: { bioma: BiomaId; lugar: LugarDaLuta }) {
  return (
    <div className="mapa cenario-da-luta" aria-hidden="true">
      <img className="pixel" src={desenhoDoCenario(bioma, lugar)} alt="" draggable={false} />
    </div>
  );
}
