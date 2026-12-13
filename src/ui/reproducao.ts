import { HABILIDADES } from '../engine/dados/habilidades';
import { formatarEvento } from '../engine/log';
import type { EventoCombate, Reacao, ResultadoCombate } from '../engine/types';
import { somDoCombate, type NomeEfeito } from './sons';

type Recursos = { pv: number; pm: number };

/** A luta logo depois de um evento do log. */
export interface Momento {
  linha: string;
  /** Consequência da ação anterior, não uma ação nova. */
  consequencia: boolean;
  /** Na ordem de `combatentes`. */
  estado: Recursos[];
  ator: string | null;
  alvo: string | null;
  efeito: 'dano' | 'cura' | 'queda' | null;
  reacao: Reacao | null;
  som: NomeEfeito | null;
}

/** Reconstrói a luta evento a evento a partir do estado inicial e do log. */
export function reproduzir(r: ResultadoCombate): Momento[] {
  const indice = new Map(r.combatentes.map((c, i) => [c.id, i]));
  const nome = (id: string): string => r.combatentes[indice.get(id) ?? -1]?.nome ?? id;
  let estado: Recursos[] = r.inicio;
  let ator: string | null = null;
  let habilidade: string | null = null;

  const mudar = (id: string, muda: (c: Recursos) => Partial<Recursos>): void => {
    const i = indice.get(id);
    estado = estado.map((c, j) => (j === i ? { ...c, ...muda(c) } : c));
  };
  const aplicar = (e: EventoCombate): void => {
    if (e.tipo === 'acao') {
      const h = HABILIDADES[e.habilidade];
      mudar(e.ator, (c) => ({ pm: c.pm - (h?.tipo === 'ativa' ? h.custoPm : 0) }));
      ator = e.ator;
      habilidade = e.habilidade;
    } else if (e.tipo === 'dano' || e.tipo === 'dano_veneno' || e.tipo === 'cura' || e.tipo === 'reviveu') {
      mudar(e.alvo, () => ({ pv: e.pvRestante }));
      if (e.tipo === 'dano_veneno') ator = null;
    } else if (e.tipo === 'mana') {
      mudar(e.alvo, () => ({ pm: e.pmRestante }));
    }
  };
  const efeitoDe = (e: EventoCombate): Momento['efeito'] => {
    if (e.tipo === 'dano' || e.tipo === 'dano_veneno') return 'dano';
    if (e.tipo === 'reviveu' || e.tipo === 'mana') return 'cura';
    return e.tipo === 'cura' || e.tipo === 'queda' ? e.tipo : null;
  };

  return r.log.map((e) => {
    aplicar(e);
    return {
      linha: formatarEvento(e, nome).trim(),
      consequencia: e.tipo !== 'acao' && e.tipo !== 'dano_veneno' && e.tipo !== 'fim',
      estado,
      ator,
      alvo: 'alvo' in e ? e.alvo : null,
      efeito: efeitoDe(e),
      reacao: ('reacao' in e && e.reacao) || null,
      som: somDoCombate(e, habilidade),
    };
  });
}
