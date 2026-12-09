export type Atributo = 'pv' | 'pm' | 'atq' | 'def' | 'atm' | 'defm' | 'agi' | 'per' | 'sor';

export type Atributos = Record<Atributo, number>;

/** Atributos que buffs/debuffs podem alterar (PV e PM são recursos, não entram). */
export type AtributoModificavel = Exclude<Atributo, 'pv' | 'pm'>;

export type Lado = 'aliado' | 'inimigo';

export type RegraAlvo =
  | 'primeiro_inimigo'
  | 'todos_inimigos'
  | 'aliado_menor_pv'
  | 'proprio'
  | 'todos_aliados';

export type Efeito =
  | { tipo: 'dano'; natureza: 'fisico' | 'magico'; poder: number }
  | { tipo: 'cura'; poder: number }
  | { tipo: 'modificador'; atributo: AtributoModificavel; valor: number; duracao: number };

export interface Habilidade {
  id: string;
  nome: string;
  custoPm: number;
  alvo: RegraAlvo;
  efeitos: Efeito[];
}

/** Ficha de quem entra no combate: atributos já calculados (nível/raridade/classe ficam fora). */
export interface FichaCombatente {
  id: string;
  nome: string;
  atributos: Atributos;
  /** Ids de habilidades ativas, repetidos em loop. */
  sequencia: string[];
}

export interface Modificador {
  atributo: AtributoModificavel;
  valor: number;
  turnosRestantes: number;
  /** Id da habilidade que aplicou; reaplicar a mesma renova em vez de acumular. */
  origem: string;
}

export interface Combatente {
  id: string;
  nome: string;
  lado: Lado;
  base: Atributos;
  pv: number;
  pm: number;
  sequencia: string[];
  posicaoSequencia: number;
  proximaAcao: number;
  modificadores: Modificador[];
}

export type EventoCombate =
  | { tipo: 'acao'; tempo: number; ator: string; habilidade: string; semPm: boolean }
  | { tipo: 'dano'; alvo: string; valor: number; critico: boolean; pvRestante: number }
  | { tipo: 'esquiva'; alvo: string }
  | { tipo: 'cura'; alvo: string; valor: number; pvRestante: number }
  | { tipo: 'modificador'; alvo: string; atributo: AtributoModificavel; valor: number; duracao: number }
  | { tipo: 'queda'; alvo: string }
  | { tipo: 'fim'; vencedor: Lado | 'empate' };

export interface ResultadoCombate {
  vencedor: Lado | 'empate';
  acoes: number;
  log: EventoCombate[];
  /** Estado final de cada combatente (PV/PM), na ordem de entrada. */
  combatentes: Combatente[];
}
