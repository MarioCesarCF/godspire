import { HABILIDADES } from '../engine/dados/habilidades';
import { formatarEvento } from '../engine/log';
import type { Combatente, Elemento, EventoCombate, Reacao, ResultadoCombate } from '../engine/types';
import { somDoCombate, type NomeEfeito } from './sons';

type Recursos = { pv: number; pm: number };
/** O que está agindo sobre alguém, como o motor guarda. */
export type Efeitos = Pick<Combatente, 'modificadores' | 'venenos' | 'ferida' | 'preso'>;

const SEM_EFEITOS: Efeitos = { modificadores: [], venenos: [] };

/** A luta logo depois de um evento do log. */
export interface Momento {
  linha: string;
  /** Consequência da ação anterior, não uma ação nova. */
  consequencia: boolean;
  /** Na ordem de `combatentes`; a criatura que ainda não entrou fica sem posição. */
  estado: Recursos[];
  /** Na mesma ordem de `estado`. */
  efeitos: Efeitos[];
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

/** O último evento do log que é de antes da luta, o que as armadilhas deixaram no grupo; -1 se não há nenhum. */
export const ultimoTrazido = (log: EventoCombate[]): number =>
  log.findIndex((e) => e.tipo !== 'veneno' && e.tipo !== 'modificador') - 1;

/** Reconstrói a luta evento a evento a partir do estado inicial e do log. */
export function reproduzir(r: ResultadoCombate): Momento[] {
  const indice = new Map(r.combatentes.map((c, i) => [c.id, i]));
  const nome = (id: string): string => r.combatentes[indice.get(id) ?? -1]?.nome ?? id;
  let estado: Recursos[] = r.inicio;
  let efeitos: Efeitos[] = r.inicio.map(() => SEM_EFEITOS);
  let ator: string | null = null;
  let habilidade: string | null = null;

  const mudar = (id: string, muda: (c: Recursos) => Partial<Recursos>): void => {
    const i = indice.get(id);
    estado = estado.map((c, j) => (j === i ? { ...c, ...muda(c) } : c));
  };
  const mudarEfeitos = (id: string, muda: (c: Efeitos) => Efeitos): void => {
    const i = indice.get(id);
    efeitos = efeitos.map((c, j) => (j === i ? muda(c) : c));
  };
  /** Todo turno que não acaba em queda passa por `acao` ou `perdeu_vez`: é aí que as durações do dono andam. */
  const passarTurno = (id: string): void =>
    mudarEfeitos(id, ({ modificadores, venenos, ferida }) => {
      const andar = <T extends { turnosRestantes: number }>(x: T): T => ({ ...x, turnosRestantes: x.turnosRestantes - 1 });
      const dura = (x: { turnosRestantes: number }): boolean => x.turnosRestantes > 0;
      const resto = ferida && andar(ferida);
      return {
        modificadores: modificadores.map(andar).filter(dura),
        venenos: venenos.map(andar).filter(dura),
        ...(resto && dura(resto) && { ferida: resto }),
      };
    });
  // As mesmas durações de `aplicarEfeito`, no motor: o +1 compensa o desconto no turno em que vence.
  const aplicarEfeitos = (e: EventoCombate): void => {
    if (e.tipo === 'acao') {
      passarTurno(e.ator);
    } else if (e.tipo === 'perdeu_vez') {
      passarTurno(e.alvo);
    } else if (e.tipo === 'modificador') {
      const { atributo, valor, origem } = e;
      mudarEfeitos(e.alvo, (c) => ({
        ...c,
        modificadores: [
          ...c.modificadores.filter((m) => !(m.origem === origem && m.atributo === atributo)),
          { atributo, valor, turnosRestantes: e.duracao + 1, origem },
        ],
      }));
    } else if (e.tipo === 'veneno') {
      const { dano, origem } = e;
      mudarEfeitos(e.alvo, (c) => ({
        ...c,
        venenos: [...c.venenos.filter((v) => v.origem !== origem), { dano, turnosRestantes: e.duracao, origem }],
      }));
    } else if (e.tipo === 'ferida') {
      mudarEfeitos(e.alvo, (c) => ({ ...c, ferida: { corte: e.corte, turnosRestantes: e.duracao + 1 } }));
    } else if (e.tipo === 'preso') {
      if (!e.resistiu) mudarEfeitos(e.alvo, (c) => ({ ...c, preso: true }));
    } else if (e.tipo === 'queda') {
      mudarEfeitos(e.alvo, () => SEM_EFEITOS);
    } else if (e.tipo === 'invocou') {
      efeitos = [...efeitos];
      efeitos[indice.get(e.alvo) ?? efeitos.length] = SEM_EFEITOS;
    }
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
    } else if (e.tipo === 'queda' || e.tipo === 'fulminou') {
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
    if (e.tipo === 'dano' || e.tipo === 'dano_veneno' || e.tipo === 'fulminou') return 'dano';
    if (e.tipo === 'reviveu' || e.tipo === 'mana' || e.tipo === 'invocou') return 'cura';
    return e.tipo === 'cura' || e.tipo === 'queda' || e.tipo === 'esquiva' ? e.tipo : null;
  };
  const elementoDe = (e: EventoCombate): Elemento | null =>
    e.tipo === 'dano_veneno' ? 'veneno' : (e.tipo === 'dano' && e.elemento) || null;

  return r.log.map((e) => {
    aplicar(e);
    aplicarEfeitos(e);
    return {
      linha: formatarEvento(e, nome).trim(),
      consequencia: e.tipo !== 'acao' && e.tipo !== 'dano_veneno' && e.tipo !== 'perdeu_vez' && e.tipo !== 'fim',
      estado,
      efeitos,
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
