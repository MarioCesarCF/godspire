import { HABILIDADES } from './dados/habilidades';
import type { AtributoModificavel, EventoCombate, Reacao, ResultadoCombate } from './types';

export const NOME_ATRIBUTO: Record<AtributoModificavel, string> = {
  atq: 'ATQ',
  def: 'DEF',
  atm: 'ATM',
  defm: 'DEFM',
  agi: 'AGI',
  per: 'PER',
  sor: 'SOR',
};

const reacao = (e: { reacao?: Reacao }): string =>
  e.reacao ? (e.reacao === 'fraco' ? ', ponto fraco' : ', resistiu') : '';

/** Converte o log estruturado em linhas de texto para leitura. */
export function formatarLog(resultado: ResultadoCombate): string[] {
  const nomes = new Map(resultado.combatentes.map((c) => [c.id, c.nome]));
  const nome = (id: string): string => nomes.get(id) ?? id;
  return resultado.log.map((e) => formatarEvento(e, nome));
}

/** Uma linha do log; o recuo indica consequência da ação acima. */
export function formatarEvento(e: EventoCombate, nome: (id: string) => string): string {
  switch (e.tipo) {
    case 'acao': {
      const habilidade = HABILIDADES[e.habilidade]?.nome ?? e.habilidade;
      return `${nome(e.ator)} usa ${habilidade}${e.semPm ? ' (sem PM)' : ''}`;
    }
    case 'dano':
      return `  ${nome(e.alvo)} sofre ${e.valor}${e.critico ? ' CRÍTICO' : ''}${reacao(e)} (PV ${e.pvRestante})`;
    case 'esquiva':
      return `  ${nome(e.alvo)} esquiva`;
    case 'cura':
      return `  ${nome(e.alvo)} recupera ${e.valor} (PV ${e.pvRestante})`;
    case 'mana':
      return `  ${nome(e.alvo)} recupera ${e.valor} de mana (PM ${e.pmRestante})`;
    case 'modificador': {
      const sinal = e.valor >= 0 ? '+' : '';
      return `  ${nome(e.alvo)}: ${NOME_ATRIBUTO[e.atributo]} ${sinal}${Math.round(e.valor * 100)}% por ${e.duracao} turnos`;
    }
    case 'veneno':
      return `  ${nome(e.alvo)} envenenado: ${e.dano} por turno, ${e.duracao} turnos${reacao(e)}`;
    case 'ferida':
      return `  ${nome(e.alvo)} ferido: cura −${Math.round(e.corte * 100)}% por ${e.duracao} turnos`;
    case 'dano_veneno':
      return `${nome(e.alvo)} sofre ${e.valor} de veneno (PV ${e.pvRestante})`;
    case 'fulminou':
      return `  ${nome(e.alvo)} é fulminado`;
    case 'queda':
      return `  ${nome(e.alvo)} caiu!`;
    case 'reviveu':
      return `  ${e.pena ? 'Pena da Fênix: ' : ''}${nome(e.alvo)} se levanta! (PV ${e.pvRestante})`;
    case 'preso':
      return `  ${nome(e.alvo)} ${e.resistiu ? 'resiste e se solta' : 'fica preso'}`;
    case 'perdeu_vez':
      return `${nome(e.alvo)} está preso e perde a vez`;
    case 'invocou':
      return `  ${nome(e.alvo)} entra na luta (PV ${e.pv})`;
    case 'fim':
      return e.vencedor === 'empate' ? 'Empate.' : e.vencedor === 'aliado' ? 'Vitória!' : 'Derrota.';
  }
}
