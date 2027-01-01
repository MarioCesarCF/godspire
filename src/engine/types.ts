export type Atributo = 'pv' | 'pm' | 'atq' | 'def' | 'atm' | 'defm' | 'agi' | 'per' | 'sor';

export type Atributos = Record<Atributo, number>;

/** Atributos que buffs/debuffs podem alterar (PV e PM são recursos, não entram). */
export type AtributoModificavel = Exclude<Atributo, 'pv' | 'pm'>;

export type ClasseId = 'guerreiro' | 'ladino' | 'arqueiro' | 'mago' | 'clerigo';

export type AvancadaId =
  | 'cavaleiro'
  | 'berserker'
  | 'assassino'
  | 'explorador'
  | 'atirador'
  | 'arqueiro_arcano'
  | 'feiticeiro'
  | 'bruxo'
  | 'sacerdote'
  | 'monge'
  | 'paladino'
  | 'bardo'
  | 'domador'
  | 'necromante'
  | 'druida';

export type Raridade = 'comum' | 'raro' | 'epico' | 'lendario';

export type Natureza = 'fisico' | 'magico';

/** O golpe físico comum não tem elemento. */
export type Elemento = 'fogo' | 'gelo' | 'raio' | 'luz' | 'veneno';

/** Como o alvo recebeu o elemento do golpe. */
export type Reacao = 'fraco' | 'resistiu';

export type Lado = 'aliado' | 'inimigo';

export type RegraAlvo =
  | 'primeiro_inimigo'
  | 'inimigo_menor_pv'
  /** Sorteado entre todos de pé, criaturas inclusas. */
  | 'inimigo_qualquer'
  | 'todos_inimigos'
  | 'aliado_menor_pv'
  /** Quem tem a menor fração de PM; criaturas não têm PM e ficam de fora. */
  | 'aliado_menor_pm'
  /** Sem ninguém caído, vale o mais ferido. */
  | 'aliado_caido'
  | 'proprio'
  | 'todos_aliados';

export interface ExtrasDoDano {
  /** Somado à chance de crítico. */
  critico?: number;
  /** Fração do dano que volta como PV. */
  absorve?: number;
  /** Fração da defesa do alvo que não conta. */
  ignoraDefesa?: number;
  /** Fração do PM máximo que volta para quem acerta. */
  mana?: number;
}

export type Efeito =
  | ({ tipo: 'dano'; natureza: Natureza; poder: number; elemento?: Elemento } & ExtrasDoDano)
  | { tipo: 'cura'; poder: number }
  /** Cura uma fração da vida máxima de quem recebe, sem depender da Magia de quem cura. */
  | { tipo: 'cura_vida'; fracao: number }
  /** Devolve uma fração do PM máximo de quem recebe. */
  | { tipo: 'mana'; fracao: number }
  /**
   * Levanta quem caiu nesta luta, com essa fração do PV máximo. Em quem está de pé, não faz nada.
   * `sacrifica`: quem levanta cai no lugar, e não levanta mais ninguém nesta luta, mesmo chamado de novo.
   */
  | { tipo: 'reviver'; fracao: number; sacrifica?: true }
  /** Com essa chance, o alvo perde a próxima vez. Chefes resistem. */
  | { tipo: 'prender'; chance: number }
  /** `emSi`: vale para quem usa, mesmo que a habilidade mire outro. */
  | { tipo: 'modificador'; atributo: AtributoModificavel; valor: number; duracao: number; emSi?: true }
  /** Dano por turno da vítima: fixado ao aplicar (ATQ ou ATM × poder), ignora defesa. */
  | { tipo: 'veneno'; natureza: Natureza; poder: number; duracao: number }
  /** Chama a criatura para o lado de quem invoca; com uma dele de pé, ela recupera a vida toda. */
  | { tipo: 'invocar'; criatura: CriaturaId }
  /** Corta essa fração de toda cura que o alvo recebe, por `duracao` turnos dele. Reaplicar renova. */
  | { tipo: 'ferida'; corte: number; duracao: number }
  /** Derruba na hora: não há defesa, esquiva nem vida que segure. */
  | { tipo: 'fulminar' };

export type CriaturaId = 'lobo' | 'urso' | 'esqueleto' | 'cavaleiro_morto' | 'espirito_do_bosque';

/** Combatente aliado que entra no meio da luta e sai ao cair ou quando ela acaba. */
export interface Criatura {
  nome: string;
  /**
   * Fração de cada atributo de quem invoca. ATQ e ATM partem do maior entre o ATQ e o ATM dele:
   * a fera do Arqueiro e o esqueleto do Mago batem com a força de quem os chamou.
   */
  fracao: Atributos;
  /** Na frente, é o primeiro alvo dos inimigos; atrás, fica depois do grupo. */
  frente: boolean;
  /** Sem custo de PM; repetida em loop. */
  sequencia: string[];
}

/** `invocacao` fortalece os atributos das criaturas de quem tem a passiva. */
export type Bonus = 'dano_recebido' | 'absorcao' | 'dano_critico' | 'dano_na_fraqueza' | 'cura' | 'invocacao';

export type EfeitoPassivo =
  /** Aumento percentual de um atributo, inclusive PV e PM máximos. */
  | { tipo: 'atributo'; atributo: Atributo; valor: number }
  /** Muda a defesa usada e a esquiva; o atributo de ataque continua o da habilidade. */
  | { tipo: 'converte_dano'; para: Natureza }
  /** Soma à conta indicada; negativo em `dano_recebido` protege. */
  | { tipo: 'bonus'; em: Bonus; valor: number }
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

/** Fora do combate; o efeito está em `eventos.ts` e `incursao.ts`. */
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
  /** Cada personagem aprende `APRENDIZADO.sorteadas` delas, em ordem sorteada pela semente dele. */
  habilidadesSorteaveis: string[];
  /** Também sorteáveis, mas saem menos (`APRENDIZADO.pesoRara`). */
  habilidadesRaras: string[];
  arma: TipoArma;
}

/** Vale do nível da troca em diante, por cima do que a classe base deu até ali. */
export interface ClasseAvancada {
  nome: string;
  base: ClasseId;
  /** Ganho por nível, antes do multiplicador da raridade. */
  crescimento: Atributos;
  /** Uma para cada nível de `AVANCADA.niveis`. */
  habilidades: string[];
  /** Ausente: a da classe base. */
  arma?: TipoArma;
  /** O ATQ que vem da classe base passa a ser igual ao ATM dela. */
  bateComMagia?: true;
}

/** A arma física serve a quem bate com Ataque; a mágica, a quem usa Magia. */
export type TipoArma = 'arma_fisica' | 'arma_magica';
/** Segue a arma: quem usa a física veste a física. */
export type TipoArmadura = 'armadura_fisica' | 'armadura_magica';
export type TipoPeca = TipoArma | TipoArmadura;
export type Espaco = 'arma' | 'armadura';

export interface Peca {
  id: string;
  tipo: TipoPeca;
  nome: string;
  /** Andar em que foi achada. */
  nivel: number;
  raridade: Raridade;
  /** Quantas vezes foi melhorada na Forja. */
  melhoria: number;
  /** Um só, sorteado na Forja; encantar de novo substitui. */
  encantamento: Encantamento | null;
}

/** `rolagens`: quantas vezes a peça já foi encantada; entra na semente do próximo sorteio. */
export type Encantamento =
  | { tipo: 'atributo'; atributo: Atributo; valor: number; rolagens: number }
  /** `fracao`: quanto do dano de cada golpe vem a mais, no elemento. Só nas armas. */
  | { tipo: 'elemental'; elemento: Elemento; fracao: number; rolagens: number };

export interface Personagem {
  id: string;
  nome: string;
  classe: ClasseId;
  /** `null` até a primeira troca, na cidade. */
  avancada: AvancadaId | null;
  raridade: Raridade;
  /** Variação do desenho da classe, de 0 a `RETRATOS_POR_CLASSE` − 1. */
  retrato: number;
  nivel: number;
  /** XP acumulado dentro do nível atual. */
  xp: number;
  /** Sorteada na criação e gravada: mudar o catálogo não altera quem já existe. */
  ordemHabilidades: string[];
  /** Os 4 espaços de ativa, na ordem de uso; `null` = vazio, que luta com Ataque. */
  sequencia: (string | null)[];
  /** Passivas equipadas. */
  passivas: string[];
  arma: Peca | null;
  armadura: Peca | null;
}

/** Ficha de quem entra no combate: atributos já calculados (nível/raridade/classe ficam fora). */
export interface FichaCombatente {
  id: string;
  nome: string;
  atributos: Atributos;
  /** Ids de habilidades ativas, repetidos em loop. */
  sequencia: string[];
  /** Golpe fora da sequência: sai em `vezes` turnos sorteados entre os `turnos` primeiros, nunca dois seguidos. */
  sorteado?: { habilidade: string; vezes: number; turnos: number };
  /** O golpe de quando falta PM; ausente, o Ataque comum. */
  basico?: string;
  /** Ids das passivas equipadas. */
  passivas?: string[];
  /** De fora do personagem, como a relíquia do grupo: não ocupam espaço. */
  passivasExtras?: HabilidadePassiva[];
  /** Encantamento elemental da arma: cada golpe causa um extra neste elemento. */
  elementoArma?: { elemento: Elemento; fracao: number };
  /** Só os inimigos têm. */
  fraqueza?: Elemento;
  resistencia?: Elemento;
  /** PV e PM com que entra na luta; ausentes = cheios. */
  pvAtual?: number;
  pmAtual?: number;
  /** O que já age sobre ele ao entrar na luta. */
  venenos?: Veneno[];
  modificadores?: Modificador[];
  /** O inimigo principal do encontro de chefe: não pode ser preso. */
  chefe?: true;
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
  /** Os turnos próprios, contados de 0, em que sai o golpe sorteado. */
  sorteado?: { habilidade: string; em: number[] };
  turno: number;
  basico: string;
  proximaAcao: number;
  modificadores: Modificador[];
  venenos: Veneno[];
  passivas: HabilidadePassiva[];
  elementoArma?: { elemento: Elemento; fracao: number };
  fraqueza?: Elemento;
  resistencia?: Elemento;
  /** Só das criaturas: id de quem invocou. */
  invocador?: string;
  /** Só das criaturas: qual é (diz o desenho e o lugar na linha). */
  criatura?: CriaturaId;
  chefe?: true;
  /** Perde a próxima vez. */
  preso?: true;
  /** Já se deu para levantar alguém nesta luta. */
  sacrificado?: true;
  /** Cura recebida cortada; conta como os modificadores. */
  ferida?: { corte: number; turnosRestantes: number };
}

export type EventoCombate =
  | { tipo: 'acao'; tempo: number; ator: string; habilidade: string; semPm: boolean }
  | {
      tipo: 'dano';
      alvo: string;
      valor: number;
      critico: boolean;
      pvRestante: number;
      elemento?: Elemento;
      reacao?: Reacao;
    }
  | { tipo: 'esquiva'; alvo: string }
  | { tipo: 'cura'; alvo: string; valor: number; pvRestante: number }
  | { tipo: 'mana'; alvo: string; valor: number; pmRestante: number }
  /** `origem`: a habilidade ou passiva que o causou; de novo a mesma renova em vez de somar. */
  | { tipo: 'modificador'; alvo: string; atributo: AtributoModificavel; valor: number; duracao: number; origem: string }
  | { tipo: 'veneno'; alvo: string; dano: number; duracao: number; origem: string; reacao?: Reacao }
  | { tipo: 'dano_veneno'; alvo: string; valor: number; pvRestante: number }
  | { tipo: 'ferida'; alvo: string; corte: number; duracao: number }
  | { tipo: 'fulminou'; alvo: string }
  | { tipo: 'queda'; alvo: string }
  /** `pena`: foi a Pena da Fênix, não alguém da luta. */
  | { tipo: 'reviveu'; alvo: string; pvRestante: number; pena?: true }
  /** Preso: perde a próxima vez; o chefe resiste. */
  | { tipo: 'preso'; alvo: string; resistiu: boolean }
  | { tipo: 'perdeu_vez'; alvo: string }
  /** A criatura entra (ou volta) na luta com esses PV e PM. */
  | { tipo: 'invocou'; alvo: string; pv: number; pm: number }
  | { tipo: 'fim'; vencedor: Lado | 'empate' };

export interface ResultadoCombate {
  vencedor: Lado | 'empate';
  acoes: number;
  /**
   * PV e PM na entrada, na ordem de `combatentes`; com o log, dá para reproduzir a luta. As criaturas
   * vêm depois, em `combatentes`, e só entram no estado com o evento `invocou`.
   */
  inicio: { pv: number; pm: number }[];
  log: EventoCombate[];
  /** Estado final de cada combatente (PV/PM), na ordem de entrada; as criaturas no fim. */
  combatentes: Combatente[];
}

export type BiomaId =
  | 'goblins'
  | 'catacumbas'
  | 'gelo'
  | 'ruinas'
  | 'bosque'
  | 'vulcao'
  | 'cidadela'
  | 'elfos'
  | 'abismo'
  | 'deuses';

export interface Bioma {
  id: BiomaId;
  nome: string;
  /** As da maioria dos inimigos, para avisar na cidade; cada inimigo tem as suas. */
  fraqueza?: Elemento;
  resistencia?: Elemento;
  /** Inimigos do último andar. */
  grandeChefe: string[];
  /** Multiplica vida e ataques sobre a curva dos andares. */
  forca: number;
  /** Multiplica o XP sobre a curva dos andares. */
  xp: number;
}

export interface Ponto {
  x: number;
  y: number;
}

export interface Sala extends Ponto {
  largura: number;
  altura: number;
}

export type TipoEventoMapa =
  | 'luta'
  | 'emboscada'
  | 'boss'
  | 'armadilha'
  | 'bau'
  | 'descanso'
  | 'aventureiro'
  | 'porta_secreta'
  /** Baú próprio, com uma relíquia dentro (`reliquias.ts`). */
  | 'reliquia'
  /** Vêm de um bioma acima caçar o grupo, ou são o Reflexo dele (`invasores.ts`). */
  | 'invasores';

export type ArmadilhaId = 'espinhos' | 'veneno' | 'gelo' | 'pedra' | 'alarme' | 'jato' | 'dreno' | 'alcapao';

export interface EventoMapa {
  id: string;
  tipo: TipoEventoMapa;
  posicao: Ponto;
  /** Só nas armadilhas. */
  armadilha?: ArmadilhaId;
  /** As outras casas que a armadilha ocupa, numa passagem larga: vale como uma só, e fecha a largura toda. */
  tambemEm?: Ponto[];
}

/**
 * Por bioma: em quantos andares o grupo pisou sem os invasores virem ou, depois que vieram, quantos guardiões de lá
 * venceu desde então (`INVASORES.andaresParaVoltar`).
 */
export type Invasoes = Partial<Record<BiomaId, number | { vencidos: number }>>;

export type ReliquiaId =
  | 'ampulheta'
  | 'moeda_dragao'
  | 'trevo'
  | 'chave_mestra'
  | 'ima'
  | 'pedra_eco'
  | 'bussola'
  | 'botas'
  | 'olho_coruja'
  | 'mapa_arquiteto'
  | 'amuleto'
  | 'calice'
  | 'pena_fenix'
  | 'brasa'
  | 'frasco'
  | 'mochila'
  | 'ancora'
  | 'presa'
  | 'sino'
  | 'punhal';

/** As que o jogador tem, pelo bioma em que achou cada uma: cada bioma dá no máximo uma. */
export type Reliquias = Partial<Record<BiomaId, ReliquiaId>>;

/** Não muda durante a incursão; o que o jogador fez fica em `EstadoIncursao`. */
export interface Mapa {
  lado: number;
  /** Uma linha por posição y: `#` parede, `.` chão, `+` porta secreta. */
  casas: string[];
  salas: Sala[];
  entrada: Ponto;
  eventos: EventoMapa[];
}

/** O que a loja vende. */
export type ItemDaLoja = 'pocao_vida' | 'pocao_mana' | 'pocao_reviver';

/** A mista não se vende: só se acha nos baús. */
export type Pocao = ItemDaLoja | 'pocao_mista';

/** Só se acha nos baús da torre; o efeito vale para o grupo todo até ele sair dela. */
export type Elixir = 'elixir_forca' | 'elixir_pedra' | 'elixir_arcano' | 'elixir_espirito' | 'elixir_vigor';

export type Item = Pocao | Elixir;

export type Inventario = Record<Item, number> & { ouro: number };

export interface MembroIncursao {
  personagem: Personagem;
  /** 0 = caído. */
  pv: number;
  pm: number;
  /** A perda de XP desta queda já foi cobrada; zera ao ser revivido. */
  perdaCobrada: boolean;
  /** Quantas vezes o veneno de armadilha ainda vai ferir, por passo ou turno de luta. */
  veneno: number;
}

export type MotivoSaida = 'caido' | 'retirado';

/** O andar de onde o grupo caiu por um alçapão, como ficou. */
export type AndarDeCima = Pick<
  EstadoIncursao,
  'andar' | 'mapa' | 'reveladas' | 'conhecidos' | 'testados' | 'resolvidos' | 'desarmadas' | 'empates' | 'temChave' | 'relogio'
>;

/** Só dados: pode ser gravado em JSON a cada ação e retomado. */
export interface EstadoIncursao {
  semente: number;
  andar: number;
  /** Andar mais alto já pisado. */
  recorde: number;
  mapa: Mapa;
  posicao: Ponto;
  /** Por índice `y × lado + x`. */
  reveladas: boolean[];
  /** Ids de eventos que o jogador já vê. */
  conhecidos: string[];
  /** Ids de segredos que já passaram pelo teste de PER. */
  testados: string[];
  resolvidos: string[];
  /** Ids das armadilhas desarmadas; as outras resolvidas foram acionadas. */
  desarmadas: string[];
  /** Lutas empatadas por evento, para a próxima tentativa ter outra semente. */
  empates: Record<string, number>;
  grupo: MembroIncursao[];
  idPrincipal: string;
  inventario: Inventario;
  /** O que o grupo trouxe da cidade; na derrota, é o máximo que volta. */
  entrada: Inventario;
  /** Achadas nesta incursão; dá para vestir no descanso da torre ou na cidade. */
  pecas: Peca[];
  temChave: boolean;
  /** Quanto tempo passou neste andar, em ms: é o ritmo dos jatos de fogo. */
  relogio: number;
  /** Depois de cair por um alçapão: subir leva de volta a este andar. */
  acima: AndarDeCima | null;
  /** Bônus do Ferreiro: vale para a próxima luta. */
  descansado: boolean;
  /** Pisou na runa de gelo: anda devagar e começa a próxima luta mais lento. */
  gelado: boolean;
  /** Elixires bebidos nesta incursão; acabam quando o grupo sai da torre. */
  buffs: Elixir[];
  /** Aventureiro esperando resposta. */
  convite: Personagem | null;
  /** Inimigos que já se mexeram neste andar, por id do evento; quem não está aqui segue na origem. */
  inimigos: Record<string, InimigoNoMapa>;
  invasoes: Invasoes;
  /** Já com as achadas nesta incursão. */
  reliquias: Reliquias;
  /** A equipada ao entrar na torre: vale até o grupo sair. */
  reliquia: ReliquiaId | null;
  /** O uso único da relíquia neste andar já foi gasto. */
  reliquiaUsada: boolean;
  /** Na incursão inteira; a taverna só renova se houve alguma. */
  lutasVencidas: number;
  /** Quem deixou o grupo e espera na cidade. */
  naCidade: { personagem: Personagem; motivo: MotivoSaida }[];
  situacao: 'explorando' | Desfecho;
}

/** Um inimigo que anda pelo andar. A origem é a casa do evento. */
export interface InimigoNoMapa {
  posicao: Ponto;
  /** Quanto falta, em ms, para o próximo passo. */
  espera: number;
  perseguindo: boolean;
  /** Ouviu o alarme: corre até `ponto`, e desiste depois de `passos`. */
  alarme?: { ponto: Ponto; passos: number };
  /** Passos já dados: cada um tem sua semente. */
  passos: number;
}

/** Como a incursão terminou. `venceu`: derrotou o boss do topo e subiu. */
export type Desfecho = 'saiu' | 'derrotado' | 'venceu';

export type AcaoIncursao =
  | { tipo: 'mover'; destino: Ponto }
  /** O tempo passa com o grupo parado: os inimigos andam. */
  | { tipo: 'esperar'; ms: number }
  /** Tenta desarmar a armadilha à vista ao lado do grupo e pisa na casa dela. */
  | { tipo: 'desarmar'; evento: string }
  | { tipo: 'usar_pocao'; item: Pocao; alvo: string }
  | { tipo: 'usar_elixir'; item: Elixir }
  | { tipo: 'descansar' }
  /** A Brasa Eterna, em qualquer lugar, uma vez por andar. */
  | { tipo: 'usar_reliquia' }
  /** Com a Pedra do Eco, uma vez por andar, para uma casa já vista. */
  | { tipo: 'teletransportar'; destino: Ponto }
  /** As três abaixo só numa pedra do acampamento, depois de descansar. */
  | { tipo: 'preparar'; id: string; preparo: Pick<Personagem, 'sequencia' | 'passivas'> }
  /** Veste uma peça achada nesta incursão; a que estava vai para a mochila. */
  | { tipo: 'vestir'; id: string; idPeca: string }
  | { tipo: 'avancar_na_linha'; id: string }
  | { tipo: 'responder_convite'; aceitar: boolean; substituir?: string }
  | { tipo: 'subir' }
  | { tipo: 'retornar' };

export type Acontecimento =
  /** `inimigos`: como ficaram depois de cada casa do caminho, para animar junto. */
  | { tipo: 'andou'; caminho: Ponto[]; inimigos: Record<string, InimigoNoMapa>[] }
  | { tipo: 'revelou'; evento: EventoMapa }
  | { tipo: 'luta'; evento: EventoMapa; surpresa: boolean; resultado: ResultadoCombate }
  | { tipo: 'ganhou_xp'; quantidade: number }
  | { tipo: 'subiu_nivel'; id: string; nivel: number }
  | { tipo: 'perdeu_xp'; id: string; quantidade: number }
  /** Frações do máximo; 1 e 1 é o descanso. */
  | { tipo: 'recuperou'; pv: number; pm: number }
  /** Derrota: o que fica na torre. */
  | { tipo: 'perdeu_espolio'; perdido: Inventario; pecas: Peca[] }
  /** `danos` e `mana`: só de quem perdeu na hora. `patrulha`: o alarme trouxe uma. `caiu`: quem a pedra derrubou. `falhou`: quem tentou desarmar. */
  | { tipo: 'armadilha'; evento: EventoMapa; qual: ArmadilhaId; danos: Record<string, number>; mana?: Record<string, number>; patrulha?: boolean; caiu?: string; falhou?: string }
  /** `por`: quem tentou; ausente quando foi a habilidade Desarmar Armadilhas. */
  | { tipo: 'armadilha_desarmada'; evento: EventoMapa; por?: string }
  | { tipo: 'bau'; conteudo: Inventario }
  | { tipo: 'achou_peca'; peca: Peca }
  | { tipo: 'achou_reliquia'; reliquia: ReliquiaId; bioma: BiomaId }
  | { tipo: 'teletransportou' }
  /** A equipada fez efeito na hora. `alvo`: quem ela levantou. `ouro`: quanto ela deu. */
  | { tipo: 'reliquia_agiu'; reliquia: ReliquiaId; alvo?: string; ouro?: number }
  | { tipo: 'usou_pocao'; item: Pocao; alvo: string; pv: number; pm: number }
  | { tipo: 'usou_elixir'; item: Elixir }
  | { tipo: 'convite'; personagem: Personagem }
  | { tipo: 'entrou_no_grupo'; id: string }
  | { tipo: 'saiu_do_grupo'; id: string; motivo: MotivoSaida }
  | { tipo: 'chave' }
  | { tipo: 'subiu_andar'; andar: number }
  /** Por um alçapão. */
  | { tipo: 'caiu_andar'; andar: number }
  /** Os invasores entraram no andar; `origem` nula é o Reflexo. */
  | { tipo: 'invasao'; origem: BiomaId | null }
  | { tipo: 'fim'; situacao: Desfecho };

/** Alguém à venda na taverna. O preço não muda depois que a pessoa aparece. */
export interface Oferta {
  personagem: Personagem;
  preco: number;
}

export interface Taverna {
  lista: Oferta[];
  /** Não sai na renovação. */
  reservada: Oferta | null;
  /** Saíram do grupo sem lugar na casa; voltam de graça até `ate` (ms) e depois somem. */
  esperando: { personagem: Personagem; ate: number }[];
}

/** Como se vê a exploração da torre. Nenhuma regra depende disso. */
export type Visao = 'primeira_pessoa' | 'de_cima';

/** O jogo salvo inteiro. Só dados. */
export interface EstadoJogo {
  versao: number;
  /** Escolhida ao criar o jogo. */
  visao: Visao;
  grupo: Personagem[];
  idPrincipal: string;
  /** Quem mora na casa. */
  reserva: Personagem[];
  /** 0 = ainda não comprou a casa. */
  lugaresCasa: number;
  taverna: Taverna;
  /** Andar mais alto já pisado. */
  recorde: number;
  /** Já venceu o boss do topo e subiu. A tela de vitória só aparece na primeira vez. */
  conquistou: boolean;
  /** Com o grupo na torre, é só o que ficou na cidade; os dois se somam na volta. */
  inventario: Inventario;
  /** Guardadas na cidade, sem dono. */
  pecas: Peca[];
  /** Com o grupo na torre, acompanha o da incursão. */
  invasoes: Invasoes;
  /** Com o grupo na torre, acompanha as da incursão: a derrota não as tira. */
  reliquias: Reliquias;
  /** A equipada, que vale para o grupo todo. Só se troca na cidade. */
  reliquia: ReliquiaId | null;
  /** Continua aqui depois de terminar, até o jogador voltar à cidade. */
  incursao: EstadoIncursao | null;
}
