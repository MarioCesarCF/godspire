import { HABILIDADES } from '../engine/dados/habilidades';
import { formatarEvento } from '../engine/log';
import type { Elemento, EventoCombate, Reacao, ResultadoCombate } from '../engine/types';
import { somDoCombate, type NomeEfeito } from './sons';

type Recursos = { pv: number; pm: number };

/** A luta logo depois de um evento do log. */
export interface Momento {
  linha: string;
  /** Consequência da ação anterior, não uma ação nova. */
  consequencia: boolean;
  /** Na ordem de `combatentes`; a criatura que ainda não entrou fica sem posição. */
  estado: Recursos[];
  ator: string | null;
  alvo: string | null;
  efeito: 'dano' | 'cura' | 'queda' | 'esquiva' | null;
  /** Quanto o golpe tirou ou a cura devolveu; nulo quando o log não diz. */
  valor: number | null;
  critico: boolean;
  /** Do golpe; o veneno por turno é de veneno. */
  elemento: Elemento | null;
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
    } else if (e.tipo === 'queda') {
      // Quem se sacrifica cai sem levar dano.
      mudar(e.alvo, () => ({ pv: 0 }));
    } else if (e.tipo === 'perdeu_vez') {
      ator = e.alvo;
    } else if (e.tipo === 'mana') {
      mudar(e.alvo, () => ({ pm: e.pmRestante }));
    } else if (e.tipo === 'invocou') {
      // A criatura não está em `inicio`: entra no estado aqui, na posição dela em `combatentes`.
      const i = indice.get(e.alvo) ?? estado.length;
      estado = [...estado];
      estado[i] = { pv: e.pv, pm: e.pm };
    }
  };
  const efeitoDe = (e: EventoCombate): Momento['efeito'] => {
    if (e.tipo === 'dano' || e.tipo === 'dano_veneno') return 'dano';
    if (e.tipo === 'reviveu' || e.tipo === 'mana' || e.tipo === 'invocou') return 'cura';
    return e.tipo === 'cura' || e.tipo === 'queda' || e.tipo === 'esquiva' ? e.tipo : null;
  };
  const elementoDe = (e: EventoCombate): Elemento | null =>
    e.tipo === 'dano_veneno' ? 'veneno' : (e.tipo === 'dano' && e.elemento) || null;

  return r.log.map((e) => {
    aplicar(e);
    return {
      linha: formatarEvento(e, nome).trim(),
      consequencia: e.tipo !== 'acao' && e.tipo !== 'dano_veneno' && e.tipo !== 'perdeu_vez' && e.tipo !== 'fim',
      estado,
      ator,
      alvo: 'alvo' in e ? e.alvo : null,
      efeito: efeitoDe(e),
      valor: e.tipo === 'dano' || e.tipo === 'dano_veneno' || e.tipo === 'cura' ? e.valor : null,
      critico: e.tipo === 'dano' && e.critico,
      elemento: elementoDe(e),
      reacao: ('reacao' in e && e.reacao) || null,
      som: somDoCombate(e, habilidade),
    };
  });
}
