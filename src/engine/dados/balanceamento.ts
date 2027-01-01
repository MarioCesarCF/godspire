import type { ArmadilhaId, Atributo, Atributos, BiomaId, Elixir, Elemento, Inventario, Item, ItemDaLoja, Raridade, TipoPeca } from '../types';

/** Números de balanceamento do combate. Ajustar pelo simulador (`npm run simular`). */
export const BALANCEAMENTO = {
  /** Constante da defesa: dano × K / (K + DEF). */
  constanteDefesa: 100,
  variacaoDano: 0.1,
  danoMinimo: 1,

  criticoBase: 0.05,
  criticoPorSorte: 0.005,
  criticoMaximo: 0.5,
  multiplicadorCritico: 1.5,

  multiplicadorFraqueza: 1.5,
  multiplicadorResistencia: 0.5,

  esquivaBase: 0.05,
  esquivaPorAgi: 0.01,
  esquivaMaxima: 0.4,

  /** Um combatente age a cada `tempoPorAcao / AGI`. */
  tempoPorAcao: 1000,
  /** Limite de ações, sem contar as das criaturas; passou disso é empate. */
  limiteAcoes: 500,
} as const;

/** Crescimento e ritmo de aprendizado por raridade (GDD §7). */
export const RARIDADES: Record<Raridade, { multiplicador: number; niveisPorHabilidade: number }> = {
  comum: { multiplicador: 1, niveisPorHabilidade: 5 },
  raro: { multiplicador: 1.05, niveisPorHabilidade: 4 },
  epico: { multiplicador: 1.1, niveisPorHabilidade: 3 },
  lendario: { multiplicador: 1.2, niveisPorHabilidade: 2 },
};

export const ESPACOS = { ativas: 4, passivas: 2 } as const;

/** Quantas sorteáveis cada um aprende, entre as normais e as raras da classe, e o peso das raras no sorteio. */
export const APRENDIZADO = { sorteadas: 8, pesoRara: 1 / 3 } as const;

export const AVANCADA = {
  /** Nível que libera a troca; o crescimento novo conta daí em diante. */
  nivel: 20,
  /** Quando cada habilidade chega, igual para toda raridade. */
  niveis: [20, 35, 50, 65, 80],
  /** Trocar de novo, em andares de ouro. A primeira troca é grátis. */
  preco: 6,
} as const;

export const PROGRESSAO = {
  /** XP para sair do nível N: `xpBase × N ^ xpExpoente`. */
  xpBase: 100,
  xpExpoente: 1.5,
  /** Um personagem para de ganhar XP num andar ao atingir `andar + margemNivelAndar`. */
  margemNivelAndar: 3,
  /** Teto de nível: a torre tem 100 andares, e passar disso não muda nada. */
  nivelMaximo: 100,
  /** Perda na morte: `xp × andar / andarPerdaTotal`. */
  andarPerdaTotal: 100,
} as const;

/**
 * Inimigos por andar: `valor do 1º andar × (1 + taxa × (andar − 1) ^ expoente)`.
 * Acima de 1 porque o grupo também ganha habilidades, não só atributos. Do andar 11 em diante, `BIOMAS` ajusta a força de cada bioma.
 */
export const EXPOENTE_INIMIGO = 1.1;

export const CRESCIMENTO_INIMIGO: Atributos & { xp: number } = {
  pv: 0.104,
  pm: 0.035,
  atq: 0.104,
  def: 0.07,
  atm: 0.07,
  defm: 0.07,
  agi: 0.024,
  per: 0.028,
  sor: 0.028,
  xp: 0.35,
};

export const GRUPO = {
  maximo: 4,
  /** Tamanho para o qual cada faixa de andares é calibrada. */
  esperado: [
    { ate: 4, tamanho: 3 },
    { ate: Infinity, tamanho: 4 },
  ],
  /** Aventureiro garantido, se o grupo estiver abaixo do esperado para o andar seguinte. */
  andaresComReforco: [4, 9],
} as const;

export function tamanhoEsperado(andar: number): number {
  return GRUPO.esperado.find((f) => andar <= f.ate)?.tamanho ?? GRUPO.maximo;
}

/**
 * Derrota: o grupo volta à cidade sem espera, mas perde o que achou na incursão (peças, poções e elixires além
 * do que levou) e o ouro ganho, mais esta fração do ouro com que entrou.
 */
export const DERROTA = { perdaOuroDaEntrada: 0.1 } as const;

/** O que cabe na mochila ao entrar na torre; o resto fica na cidade. Achados lá dentro não contam. */
export const LIMITE_POR_INCURSAO: Record<Item, number> = {
  pocao_vida: 5,
  pocao_reviver: 2,
  pocao_mana: 5,
  pocao_mista: 3,
  // Um de cada basta: o efeito dura a incursão inteira.
  elixir_forca: 1,
  elixir_pedra: 1,
  elixir_arcano: 1,
  elixir_espirito: 1,
  elixir_vigor: 1,
};

/** O atributo que cada elixir aumenta no grupo todo, em fração. O mesmo elixir não acumula. */
export const ELIXIRES: Record<Elixir, { atributo: Extract<Atributo, 'pv' | 'atq' | 'def' | 'atm' | 'defm'>; valor: number }> = {
  elixir_forca: { atributo: 'atq', valor: 0.1 },
  elixir_pedra: { atributo: 'def', valor: 0.1 },
  elixir_arcano: { atributo: 'atm', valor: 0.1 },
  elixir_espirito: { atributo: 'defm', valor: 0.1 },
  elixir_vigor: { atributo: 'pv', valor: 0.1 },
};

export const INVENTARIO_VAZIO: Inventario = {
  ouro: 0,
  pocao_vida: 0,
  pocao_reviver: 0,
  pocao_mana: 0,
  pocao_mista: 0,
  elixir_forca: 0,
  elixir_pedra: 0,
  elixir_arcano: 0,
  elixir_espirito: 0,
  elixir_vigor: 0,
};

/** Ouro médio de um andar completo; os preços da cidade são múltiplos dele. */
const OURO_POR_ANDAR = { primeiro: 51, aumento: 24 } as const;
export const ouroDoAndar = (andar: number): number =>
  OURO_POR_ANDAR.primeiro + OURO_POR_ANDAR.aumento * (andar - 1);

/** Preços em andares de ouro no recorde do jogador. */
export const TAVERNA = {
  ofertas: 4,
  preco: { comum: 2, raro: 6, epico: 15, lendario: 40 } satisfies Record<Raridade, number>,
  /** Quanto espera quem saiu do grupo e não tem lugar na casa. */
  esperaMs: 24 * 60 * 60 * 1000,
} as const;

/** Subir de categoria, na cidade. Libera depois de toda raridade já ter aprendido as `APRENDIZADO.sorteadas`. */
export const EVOLUCAO = {
  nivel: 75,
  /** Sobre o preço de contratar, na taverna, alguém da categoria de destino. */
  fatorPreco: 1.25,
} as const;

/** Compra e ampliações, em ordem. */
export const CASA = [
  { lugares: 3, preco: 3 },
  { lugares: 5, preco: 5 },
  { lugares: 7, preco: 8 },
  { lugares: 9, preco: 12 },
] as const;

/** Elixires não se compram: só se acham na torre. */
export const LOJA: Record<ItemDaLoja, number> = {
  pocao_vida: 0.2,
  pocao_mana: 0.3,
  pocao_reviver: 0.6,
};

export const MAPA = {
  /** Salas ocupam blocos de uma malha `malha × malha`; o lado do mapa é `malha × bloco`. */
  malha: 4,
  bloco: 8,
  salasMin: 8,
  /** Máximo já contando a sala secreta. */
  salasMax: 12,
  /** Salas pequenas: em primeira pessoa, numa grande não se vê parede. */
  ladoSalaMin: 2,
  ladoSalaMax: 3,
  /** A sala do acampamento é sempre quadrada, deste lado: cabe a fogueira no meio e dá para dar a volta nela. */
  ladoAcampamento: 3,
  /** Custos de cavar, em inteiros: o corredor segue o caminho mais barato. O resto é de cada planta. */
  corredor: {
    /** Abrir um vão de 2 × 2: caro, para o corredor ficar com uma casa de largura. */
    alargar: 80,
    /** Passar pelo que já está cavado: barato ao ligar as salas, caro nos corredores extras, que dão a volta. */
    chaoAoLigar: 1,
    chaoAoDarVolta: 10,
  },
  /** Emboscadas e armadilhas ficam a mais que isto da entrada. */
  folgaDaEntrada: 6,
  chanceSalaSecreta: 0.5,
  lutas: 4,
  emboscadas: 1,
  /** Deste andar em diante há uma emboscada a mais. */
  emboscadaExtraDesde: 51,
  armadilhas: 2,
  baus: 2,
  chanceAventureiro: 0.2,
  /**
   * Cada armadilha fecha a passagem de beirada a beirada, em até `ate` casas. Quem dá a volta nela anda pelo menos `volta`
   * passos, e duas nunca ficam mais perto que `folga`.
   */
  armadilhaLarga: { ate: 4, volta: 10, folga: 8 },
  /** Chance de a primeira armadilha do andar ser a do bioma (`bioma` em `ARMADILHAS`). */
  chanceArmadilhaDoBioma: 0.6,
  /** O último bioma: andar maior, com mais salas, lutas e armadilhas. Troca as medidas de cima. */
  topo: { desde: 91, malha: 5, salasMin: 12, salasMax: 17, lutas: 5, armadilhas: 4 },
  /** Do andar `descansoRaroDesde` em diante só tem sala de descanso em 1 andar a cada `descansoUmACada`. */
  descansoRaroDesde: 70,
  descansoUmACada: 3,
} as const;

/** Como as salas se espalham pelo andar. */
export type Disposicao = 'solta' | 'fileiras' | 'malha' | 'lago' | 'espelho' | 'avenida';

export interface Planta {
  disposicao: Disposicao;
  /** Salas, sem contar a secreta. Sem isto, vale o de `MAPA`. */
  salas?: readonly [number, number];
  /** Lado das salas, em casas. A do acampamento é sempre a de `MAPA`. */
  lado: readonly [number, number];
  forma: 'reta' | 'roida' | 'redonda' | 'colunas';
  corredor: {
    largura: 1 | 2;
    /** Cada casa de rocha custa de 1 a isto: quanto maior, mais o corredor serpenteia. */
    variacao: number;
    curva: number;
  };
  corredoresExtras: number;
  /** Da entrada até o guardião: sorteia-se quanto, e escolhe-se a entrada que chega mais perto disso. */
  passos: readonly [number, number];
  /** Paredes finas que caíram e abriram passagem. */
  desabadas?: number;
  /** Pares de reentrâncias de uma casa nos corredores. */
  alcovas?: number;
  /** Bacias de água na rocha ao lado do caminho, e dentro das salas grandes. */
  bacias?: number;
  lagoNaSala?: boolean;
  /** Quantas casas de rocha dos lados dos corredores viram vazio. */
  vazio?: number;
}

/** A planta de cada bioma. Os passos até o guardião ficam na média de quando todos usavam a mesma: 38, e 53 no último. */
export const PLANTAS: Record<BiomaId, Planta> = {
  goblins: { disposicao: 'solta', lado: [3, 4], forma: 'roida', corredor: { largura: 1, variacao: 22, curva: 0 }, corredoresExtras: 4, passos: [26, 50] },
  catacumbas: { disposicao: 'fileiras', lado: [2, 3], forma: 'reta', corredor: { largura: 1, variacao: 1, curva: 12 }, corredoresExtras: 4, passos: [26, 50], alcovas: 9 },
  gelo: { disposicao: 'solta', salas: [7, 8], lado: [4, 6], forma: 'roida', corredor: { largura: 1, variacao: 12, curva: 2 }, corredoresExtras: 4, passos: [24, 46], lagoNaSala: true, bacias: 2 },
  ruinas: { disposicao: 'solta', salas: [8, 10], lado: [3, 5], forma: 'colunas', corredor: { largura: 1, variacao: 4, curva: 4 }, corredoresExtras: 3, passos: [26, 50], desabadas: 4, bacias: 6 },
  bosque: { disposicao: 'solta', salas: [8, 10], lado: [4, 5], forma: 'redonda', corredor: { largura: 2, variacao: 12, curva: 1 }, corredoresExtras: 3, passos: [26, 50], bacias: 4 },
  vulcao: { disposicao: 'lago', salas: [8, 10], lado: [3, 4], forma: 'roida', corredor: { largura: 1, variacao: 10, curva: 4 }, corredoresExtras: 4, passos: [26, 50] },
  cidadela: { disposicao: 'malha', salas: [9, 11], lado: [3, 3], forma: 'reta', corredor: { largura: 1, variacao: 1, curva: 0 }, corredoresExtras: 4, passos: [26, 50] },
  elfos: { disposicao: 'espelho', salas: [9, 9], lado: [3, 4], forma: 'reta', corredor: { largura: 2, variacao: 1, curva: 10 }, corredoresExtras: 1, passos: [26, 50] },
  abismo: { disposicao: 'solta', lado: [3, 4], forma: 'roida', corredor: { largura: 1, variacao: 8, curva: 4 }, corredoresExtras: 4, passos: [26, 50], vazio: 2 },
  deuses: { disposicao: 'avenida', lado: [3, 4], forma: 'reta', corredor: { largura: 1, variacao: 2, curva: 8 }, corredoresExtras: 5, passos: [38, 68] },
};

export const EXPLORACAO = {
  /** Casas iluminadas em cada direção: raio 2 é um quadrado de 5 × 5 em volta do grupo. */
  raioTocha: 2,
  raioBatedor: 1,
  /** Olhos de Lince multiplica o raio, já com o Batedor. */
  multiplicadorOlhosDeLince: 2,
  /** A luta começa quando grupo e inimigo se encontram na mesma casa (0): vizinho não é contato, parece distância. */
  alcanceInimigo: 0,
  /** Quanto o grupo leva para andar uma casa; os inimigos andam no mesmo relógio. */
  passoGrupoMs: 250,

  /** Inimigos andam sozinhos, em tempo real. O guardião da escada fica parado; a emboscada, até ser achada. */
  inimigos: {
    /** Rondando: uma casa a cada `ritmoRondaMs × [variacaoMin, variacaoMax)`, às vezes parando no lugar. */
    ritmoRondaMs: 700,
    variacaoMin: 0.7,
    variacaoMax: 1.3,
    chancePausa: 0.3,
    /** Casas que se afasta da origem rondando, contando diagonal. */
    raioRonda: 2,
    /** Perseguindo, mais lento que o grupo: dá para fugir. */
    ritmoPerseguicaoMs: 350,
    /** A partir deste andar, `fracaoPerseguidores` das lutas comuns perseguem. */
    andarPerseguicao: 51,
    fracaoPerseguidores: 1 / 3,
    /** Começa a perseguir com o grupo à vista até esta distância, contando diagonal. */
    distanciaPerceber: 2,
    /** Desiste quando o grupo passa desta distância e volta para a origem. */
    distanciaLargar: 4,
    /** Depois de um empate, volta para a origem e espera antes de andar de novo. */
    esperaAposEmpateMs: 2000,
  },

  /** Chance de notar um segredo: `base + PER × porPonto`, até o máximo. */
  percepcaoBase: 0.25,
  percepcaoPorPonto: 0.02,
  percepcaoMaxima: 0.95,
  /** Teto só para notar emboscadas, do andar `desde` em diante: sem ele, quem tem Arqueiro ou Ladino nunca é surpreendido. */
  percepcaoDeEmboscada: { desde: 51, maxima: 0.75 },
  bonusLuzArcana: 0.25,

  /** Depois de vencer uma luta; a mana volta menos, para as poções de mana pesarem. */
  recuperacaoAposLuta: { pv: 0.1, pm: 0.05 },
  recuperacaoCozinhar: { pv: 0.2, pm: 0.1 },
  /** Quem sobe de nível, além do que o máximo cresceu; o dobro do após a luta. Não revive. */
  recuperacaoAoSubirNivel: { pv: 0.2, pm: 0.1 },
  bonusDefFerreiro: 0.1,
  pocaoVida: 0.5,
  pocaoMana: 0.5,
  pocaoReviver: 0.5,
} as const;

/** `desde`: o primeiro andar de cada tipo; os de antes continuam aparecendo. Frações da vida máxima. */
export const ARMADILHAS = {
  /** Da parede, em um só. */
  espinhos: { desde: 1, dano: 0.3 },
  /** Em todos: tira `dano` a cada passo ou turno de luta, `vezes` ao todo. */
  veneno: { desde: 11, dano: 0.01, vezes: 25 },
  /** Em todos: o grupo anda mais devagar (`passoMs`) até a próxima luta, que começa mais lento, ou até descansar. */
  gelo: { desde: 21, agi: -0.25, turnos: 3, passoMs: 340, foraDe: ['vulcao', 'abismo'] },
  /** Derruba um; `dano` é para quem está sozinho de pé, que ela não derruba. */
  // No Abismo quase todo corredor tem o vazio ao lado e o teto alto: ela não teria de onde pender.
  pedra: { desde: 51, dano: 0.3, maximoPorAndar: 1, foraDe: ['abismo'] },
  /**
   * Chama as lutas a até `alcance` casas; `passos` é quantos dão até desistir de chegar. Sem ninguém para atender, vem
   * uma patrulha que não estava no andar, de pelo menos `patrulhaLonge` casas de caminho.
   */
  alarme: { desde: 61, alcance: 18, passos: 40, patrulhaLonge: 8 },
  /**
   * Da parede, em todos. Sempre à vista e sem desarme: acende por `acesoMs`, apaga por `apagadoMs`, e só queima quem
   * está na casa aceso. Não se gasta.
   */
  jato: { desde: 51, bioma: 'vulcao', dano: 0.15, acesoMs: 1200, apagadoMs: 1700, foraDe: ['elfos'] },
  /** Em todos: tira esta fração da mana máxima. */
  dreno: { desde: 71, bioma: 'elfos', pm: 0.35 },
  /** O grupo cai no andar de baixo, a pelo menos `longeDeInimigo` casas de quem estiver lá. */
  alcapao: { desde: 81, bioma: 'abismo', dano: 0.1, maximoPorAndar: 1, longeDeInimigo: 4 },
} as const satisfies Record<ArmadilhaId, { desde: number; bioma?: BiomaId; maximoPorAndar?: number; foraDe?: readonly BiomaId[]; [regra: string]: unknown }>;

/**
 * Chance de desarmar uma armadilha à vista: `base + porForca × (força ÷ esperada no andar − 1) + ladino`, entre os dois
 * limites. A força é AGI + `pesoDaSorte` × SOR. A esperada cresce como a de quem não é de Agilidade (Guerreiro, Mago e
 * Clérigo) no nível do andar: subir a torre não deixa as armadilhas mais fáceis.
 */
export const DESARME = {
  pesoDaSorte: 0.25,
  esperada: { inicial: 10.5, porAndar: 0.4 },
  base: 0.3,
  porForca: 0.45,
  ladino: 0.2,
  minima: 0.1,
  maxima: 0.95,
} as const;

/** Monstros de biomas acima que descem a torre atrás do grupo. */
export const INVASORES = {
  /** `chancePorAndar` se soma a cada andar do bioma pisado sem eles. */
  porBioma: {
    vulcao: { chancePorAndar: 0.02, biomasAcima: 1, reforco: 0.93 },
    cidadela: { chancePorAndar: 0.03, biomasAcima: 1, reforco: 1.1 },
    // Abaixo de 1: o Abismo e o Salão ficaram mais fortes para os andares deles, não para quem desce de lá.
    elfos: { chancePorAndar: 0.04, biomasAcima: 1, reforco: 0.65 },
    abismo: { chancePorAndar: 0.05, biomasAcima: 1, reforco: 0.7 },
    // Acima não há ninguém: vem o Reflexo, a cópia do próprio grupo.
    deuses: { chancePorAndar: 0.06, biomasAcima: 0, reforco: 1 },
  } as Partial<Record<BiomaId, { chancePorAndar: number; biomasAcima: number; reforco: number }>>,
  /**
   * O Reflexo bate mais forte que o grupo que copia, mas aguenta menos: com mais vida e defesa em vez de ataque, a luta
   * de quem se cura empata. Poucos pontos mudam muito a vitória: meça antes de mexer.
   */
  reflexo: { pv: 0.8, ataque: 1.2, defesa: 0.85 },
  /** Tempo para o grupo se preparar antes de eles saírem da escada. */
  esperaInicialMs: 8000,
  /** Uma casa a cada tanto: mais lentos que o grupo, mas nunca desistem. */
  ritmoMs: 350,
  minimoPeca: 'epico',
  /** Depois de virem, só voltam ao bioma quando o grupo vencer tantos guardiões nele. */
  andaresParaVoltar: 30,
} as const;

export const BAU = {
  ouroBase: 20,
  ouroPorAndar: 6,
  ouroVariacao: 0.3,
  /** Aumento do ouro e das chances de item por ponto de SOR. */
  bonusPorSorte: 0.02,
  /** A mista cura o que a de vida e a de mana curam juntas: aparece menos. */
  chances: { pocao_vida: 0.3, pocao_reviver: 0.09, pocao_mana: 0.3, pocao_mista: 0.05 },
  /** Um elixir, de tipo sorteado. */
  chanceElixir: 0.35,
  chanceMaxima: 0.95,
  /** Multiplica ouro e chances no baú da sala secreta. */
  multiplicadorSecreto: 2,
  /** Multiplica ouro e chances com Faro de Tesouro. */
  multiplicadorFaro: 1.5,
} as const;

export const ATAQUE_BASICO = 'ataque';
/** O Ataque de quem é do grupo devolve esta fração da mana máxima ao acertar. */
export const MANA_DO_ATAQUE = 0.05;

/** Encantamento de peças na Forja (GDD §10): um sorteio, que se pode refazer pagando. */
export const ENCANTAMENTO = {
  /** Recorde mínimo do jogador. */
  andarMinimo: 50,
  /** Em andares de ouro no nível da peça. */
  preco: { comum: 0.5, raro: 0.8, epico: 1.2, lendario: 2 } satisfies Record<Raridade, number>,
  /** Refazer custa o preço vezes isto. */
  fatorRefazer: 1.5,
  /** Só das armas: o resto é bônus de atributo. */
  chanceElemental: 0.3,
  elementos: ['fogo', 'gelo', 'raio', 'luz', 'veneno'] satisfies Elemento[],
  /** Quais atributos cada peça pode ganhar. */
  atributos: {
    arma_fisica: ['atq', 'agi', 'sor', 'per'],
    arma_magica: ['atm', 'pm', 'agi', 'sor', 'per'],
    armadura_fisica: ['pv', 'def', 'defm', 'agi', 'per'],
    armadura_magica: ['pv', 'def', 'defm', 'agi', 'per'],
  } satisfies Record<TipoPeca, Atributo[]>,
  /** O que um encantamento Comum de nível 1 dá, antes da sorte. */
  base: { pv: 3, pm: 2, atq: 1, atm: 1, def: 1, defm: 1, agi: 1, per: 1, sor: 1 } satisfies Record<Atributo, number>,
  /** O valor sai da base vezes um número sorteado nesta faixa. */
  faixaDeSorte: [0.8, 1.2],
  /** Fração do dano do golpe somada no elemento, sorteada na faixa da raridade. */
  fracaoElemental: {
    comum: [0.1, 0.15],
    raro: [0.12, 0.2],
    epico: [0.15, 0.25],
    lendario: [0.2, 0.3],
  } satisfies Record<Raridade, [number, number]>,
} as const;
