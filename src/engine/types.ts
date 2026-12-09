export type Atributo = 'pv' | 'pm' | 'atq' | 'def' | 'atm' | 'defm' | 'agi' | 'per' | 'sor';

export type Atributos = Record<Atributo, number>;

/** Atributos que buffs/debuffs podem alterar (PV e PM são recursos, não entram). */
export type AtributoModificavel = Exclude<Atributo, 'pv' | 'pm'>;

export type ClasseId = 'guerreiro' | 'ladino' | 'arqueiro' | 'mago' | 'clerigo';

export type Raridade = 'comum' | 'raro' | 'epico' | 'lendario';

export type Natureza = 'fisico' | 'magico';

export type Lado = 'aliado' | 'inimigo';

export type RegraAlvo =
  | 'primeiro_inimigo'
  | 'todos_inimigos'
  | 'aliado_menor_pv'
  | 'proprio'
  | 'todos_aliados';

export type Efeito =
  | { tipo: 'dano'; natureza: Natureza; poder: number }
  | { tipo: 'cura'; poder: number }
  | { tipo: 'modificador'; atributo: AtributoModificavel; valor: number; duracao: number }
  /** Dano por turno da vítima: fixado ao aplicar (ATQ ou ATM × poder), ignora defesa. */
  | { tipo: 'veneno'; natureza: Natureza; poder: number; duracao: number };

export type EfeitoPassivo =
  /** Aumento percentual de um atributo, inclusive PV e PM máximos. */
  | { tipo: 'atributo'; atributo: Atributo; valor: number }
  /** Muda a defesa usada e a esquiva; o atributo de ataque continua o da habilidade. */
  | { tipo: 'converte_dano'; para: Natureza }
  | { tipo: 'ao_acertar'; chance: number; efeito: Extract<Efeito, { tipo: 'modificador' | 'veneno' }> };

interface HabilidadeBase {
  id: string;
  nome: string;
}

export interface HabilidadeAtiva extends HabilidadeBase {
  tipo: 'ativa';
  custoPm: number;
  alvo: RegraAlvo;
  efeitos: Efeito[];
}

export interface HabilidadePassiva extends HabilidadeBase {
  tipo: 'passiva';
  efeito: EfeitoPassivo;
}

/** Fora do combate; o efeito entra com a exploração (Fase 3). */
export interface HabilidadeUtilitaria extends HabilidadeBase {
  tipo: 'utilitaria';
  descricao: string;
}

export type Habilidade = HabilidadeAtiva | HabilidadePassiva | HabilidadeUtilitaria;

export interface Classe {
  nome: string;
  /** Atributos no nível 1, iguais para todas as raridades. */
  iniciais: Atributos;
  /** Ganho por nível, antes do multiplicador da raridade. */
  crescimento: Atributos;
  habilidadesIniciais: string[];
  /** Aprendidas em ordem sorteada pela semente do personagem. */
  habilidadesSorteaveis: string[];
}

export interface Personagem {
  id: string;
  nome: string;
  classe: ClasseId;
  raridade: Raridade;
  nivel: number;
  /** XP acumulado dentro do nível atual. */
  xp: number;
  /** Sorteada na criação e gravada: mudar o catálogo não altera quem já existe. */
  ordemHabilidades: string[];
  /** Ativas equipadas, na ordem de uso. */
  sequencia: string[];
  /** Passivas equipadas. */
  passivas: string[];
}

/** Ficha de quem entra no combate: atributos já calculados (nível/raridade/classe ficam fora). */
export interface FichaCombatente {
  id: string;
  nome: string;
  atributos: Atributos;
  /** Ids de habilidades ativas, repetidos em loop. */
  sequencia: string[];
  /** Ids das passivas equipadas. */
  passivas?: string[];
}

export interface Modificador {
  atributo: AtributoModificavel;
  valor: number;
  turnosRestantes: number;
  /** Id da habilidade que aplicou; reaplicar a mesma renova em vez de acumular. */
  origem: string;
}

export interface Veneno {
  dano: number;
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
  venenos: Veneno[];
  passivas: HabilidadePassiva[];
}

export type EventoCombate =
  | { tipo: 'acao'; tempo: number; ator: string; habilidade: string; semPm: boolean }
  | { tipo: 'dano'; alvo: string; valor: number; critico: boolean; pvRestante: number }
  | { tipo: 'esquiva'; alvo: string }
  | { tipo: 'cura'; alvo: string; valor: number; pvRestante: number }
  | { tipo: 'modificador'; alvo: string; atributo: AtributoModificavel; valor: number; duracao: number }
  | { tipo: 'veneno'; alvo: string; dano: number; duracao: number }
  | { tipo: 'dano_veneno'; alvo: string; valor: number; pvRestante: number }
  | { tipo: 'queda'; alvo: string }
  | { tipo: 'fim'; vencedor: Lado | 'empate' };

export interface ResultadoCombate {
  vencedor: Lado | 'empate';
  acoes: number;
  log: EventoCombate[];
  /** Estado final de cada combatente (PV/PM), na ordem de entrada. */
  combatentes: Combatente[];
}
