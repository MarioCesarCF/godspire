import type { BiomaId, TipoEventoMapa } from '../types';

interface Encontro {
  /** Faixa de andares da torre, inclusive. */
  de: number;
  ate: number;
  /** Chaves de `INIMIGOS`. O primeiro é o primeiro alvo do grupo. */
  inimigos: string[];
}

type TipoLuta = Extract<TipoEventoMapa, 'luta' | 'emboscada' | 'boss'>;

/** Do 2º bioma em diante o grupo esperado não muda: o encontro serve em qualquer andar do bioma. */
const sempre = (...inimigos: string[]): Encontro => ({ de: 10, ate: Infinity, inimigos });
/** Reta final da torre: só entra do andar 80 em diante, onde mais inimigos cortam a cura (`ferida`). */
const reta = (...inimigos: string[]): Encontro => ({ de: 80, ate: Infinity, inimigos });
/** Guardião da escada com um inimigo a mais, do andar 70 em diante: 1 em cada 3 guardiões do bioma. */
const guardiaoReforcado = (...inimigos: string[]): Encontro => ({ de: 70, ate: Infinity, inimigos });

/**
 * O número de inimigos acompanha o grupo esperado: 3 personagens até o andar 4 e 4 a partir do 5. Os
 * goblins do 11 em diante são os que descem a torre. Do andar 31 em diante toda emboscada tem 4 inimigos, com mistura: o tanque apanha de
 * todos antes de agir. Os grandes chefes estão em `BIOMAS`.
 */
export const ENCONTROS: Record<BiomaId, Record<TipoLuta, Encontro[]>> = {
  goblins: {
    luta: [
      { de: 1, ate: 4, inimigos: ['slime', 'slime', 'slime'] },
      { de: 1, ate: 4, inimigos: ['goblin', 'slime'] },
      { de: 1, ate: 4, inimigos: ['goblin', 'goblin'] },
      { de: 2, ate: 4, inimigos: ['lobo', 'lobo'] },
      { de: 3, ate: 4, inimigos: ['esqueleto', 'slime'] },

      { de: 5, ate: 10, inimigos: ['goblin', 'goblin', 'goblin_xama'] },
      { de: 5, ate: 10, inimigos: ['esqueleto', 'esqueleto'] },
      { de: 5, ate: 10, inimigos: ['lobo', 'lobo', 'lobo'] },
      { de: 5, ate: 10, inimigos: ['esqueleto', 'goblin', 'slime'] },

      { de: 11, ate: Infinity, inimigos: ['esqueleto', 'esqueleto', 'goblin_xama'] },
      { de: 11, ate: Infinity, inimigos: ['goblin', 'goblin', 'goblin_xama', 'slime'] },
      { de: 11, ate: Infinity, inimigos: ['lobo', 'lobo', 'lobo', 'lobo'] },
      { de: 11, ate: Infinity, inimigos: ['esqueleto', 'goblin', 'lobo', 'slime'] },
    ],
    emboscada: [
      { de: 1, ate: 4, inimigos: ['lobo', 'lobo'] },
      { de: 1, ate: 4, inimigos: ['goblin', 'slime'] },
      { de: 5, ate: 10, inimigos: ['lobo', 'lobo', 'lobo'] },
      { de: 5, ate: 10, inimigos: ['goblin', 'goblin', 'slime'] },
      { de: 11, ate: Infinity, inimigos: ['lobo', 'lobo', 'lobo', 'lobo'] },
      { de: 11, ate: Infinity, inimigos: ['goblin', 'goblin', 'lobo', 'lobo'] },
    ],
    boss: [
      { de: 1, ate: 4, inimigos: ['rei_goblin', 'goblin'] },
      { de: 5, ate: 10, inimigos: ['rei_goblin', 'goblin', 'goblin_xama'] },
      { de: 11, ate: Infinity, inimigos: ['rei_goblin', 'esqueleto', 'goblin', 'goblin_xama'] },
    ],
  },
  catacumbas: {
    luta: [
      sempre('zumbi', 'zumbi', 'cultista'),
      sempre('zumbi', 'fantasma', 'fantasma'),
      sempre('rato_gigante', 'rato_gigante', 'rato_gigante', 'rato_gigante'),
      sempre('zumbi', 'rato_gigante', 'rato_gigante', 'cultista'),
    ],
    emboscada: [
      sempre('rato_gigante', 'rato_gigante', 'fantasma', 'fantasma'),
      sempre('zumbi', 'zumbi', 'rato_gigante'),
    ],
    boss: [sempre('cavaleiro_morto', 'zumbi', 'cultista'), sempre('cavaleiro_morto', 'fantasma', 'fantasma')],
  },
  gelo: {
    luta: [
      sempre('troll_da_neve', 'elemental_de_gelo'),
      sempre('lobo_branco', 'lobo_branco', 'lobo_branco', 'lobo_branco'),
      sempre('elemental_de_gelo', 'lobo_branco', 'lobo_branco'),
      sempre('troll_da_neve', 'morcego', 'morcego'),
    ],
    emboscada: [
      sempre('morcego', 'morcego', 'morcego', 'morcego'),
      sempre('lobo_branco', 'lobo_branco', 'morcego', 'morcego'),
    ],
    boss: [sempre('yeti', 'lobo_branco', 'lobo_branco'), sempre('yeti', 'elemental_de_gelo', 'morcego')],
  },
  ruinas: {
    luta: [
      sempre('homem_peixe', 'homem_peixe', 'sereia'),
      sempre('caranguejo', 'agua_viva', 'agua_viva'),
      sempre('caranguejo', 'homem_peixe', 'sereia'),
      sempre('homem_peixe', 'homem_peixe', 'agua_viva'),
    ],
    emboscada: [
      sempre('agua_viva', 'agua_viva', 'agua_viva', 'agua_viva'),
      sempre('homem_peixe', 'homem_peixe', 'agua_viva', 'agua_viva'),
      sempre('caranguejo', 'homem_peixe', 'sereia', 'agua_viva'),
    ],
    boss: [sempre('tritao', 'homem_peixe', 'sereia'), sempre('tritao', 'caranguejo', 'agua_viva')],
  },
  bosque: {
    luta: [
      sempre('urso', 'aranha', 'driade'),
      sempre('aranha', 'aranha', 'aranha'),
      sempre('urso', 'vespa', 'vespa'),
      sempre('urso', 'urso'),
    ],
    emboscada: [
      sempre('vespa', 'vespa', 'vespa', 'vespa'),
      sempre('aranha', 'aranha', 'vespa', 'vespa'),
      sempre('aranha', 'driade', 'vespa', 'vespa'),
    ],
    boss: [sempre('espinheiro', 'aranha', 'driade'), sempre('espinheiro', 'urso', 'vespa')],
  },
  vulcao: {
    luta: [
      sempre('salamandra', 'salamandra', 'morcego_de_fogo'),
      sempre('cao_infernal', 'cao_infernal', 'cao_infernal', 'cao_infernal'),
      sempre('salamandra', 'elemental_de_fogo', 'morcego_de_fogo'),
      sempre('elemental_de_fogo', 'cao_infernal', 'cao_infernal'),
    ],
    emboscada: [
      sempre('morcego_de_fogo', 'morcego_de_fogo', 'morcego_de_fogo', 'morcego_de_fogo'),
      sempre('cao_infernal', 'cao_infernal', 'morcego_de_fogo', 'morcego_de_fogo'),
      sempre('salamandra', 'salamandra', 'cao_infernal', 'morcego_de_fogo'),
    ],
    boss: [sempre('gigante_de_fogo', 'cao_infernal', 'cao_infernal'), sempre('gigante_de_fogo', 'salamandra', 'morcego_de_fogo')],
  },
  cidadela: {
    luta: [
      sempre('golem_de_ferro', 'armadura_viva', 'guardiao_de_cristal'),
      sempre('armadura_viva', 'armadura_viva', 'diabrete_de_ferro'),
      sempre('golem_de_ferro', 'diabrete_de_ferro', 'diabrete_de_ferro'),
      sempre('armadura_viva', 'guardiao_de_cristal', 'diabrete_de_ferro', 'diabrete_de_ferro'),
    ],
    emboscada: [
      sempre('diabrete_de_ferro', 'diabrete_de_ferro', 'diabrete_de_ferro', 'diabrete_de_ferro'),
      sempre('armadura_viva', 'armadura_viva', 'diabrete_de_ferro', 'diabrete_de_ferro'),
      sempre('guardiao_de_cristal', 'armadura_viva', 'diabrete_de_ferro', 'diabrete_de_ferro'),
    ],
    boss: [sempre('golem_eletrico', 'armadura_viva', 'guardiao_de_cristal'), sempre('golem_eletrico', 'diabrete_de_ferro', 'diabrete_de_ferro')],
  },
  elfos: {
    luta: [
      sempre('guerreiro_elfo', 'guerreiro_elfo', 'sacerdotisa_elfa'),
      sempre('guerreiro_elfo', 'arqueiro_elfo', 'maga_elfa'),
      sempre('arqueiro_elfo', 'arqueiro_elfo', 'arqueiro_elfo'),
      sempre('guerreiro_elfo', 'maga_elfa', 'sacerdotisa_elfa'),
    ],
    emboscada: [
      sempre('arqueiro_elfo', 'arqueiro_elfo', 'arqueiro_elfo', 'arqueiro_elfo'),
      sempre('guerreiro_elfo', 'arqueiro_elfo', 'arqueiro_elfo', 'sacerdotisa_elfa'),
      sempre('guerreiro_elfo', 'arqueiro_elfo', 'maga_elfa', 'arqueiro_elfo'),
    ],
    boss: [
      sempre('mestre_das_laminas', 'guerreiro_elfo', 'sacerdotisa_elfa'),
      sempre('mestre_das_laminas', 'arqueiro_elfo', 'maga_elfa'),
      guardiaoReforcado('mestre_das_laminas', 'guerreiro_elfo', 'arqueiro_elfo', 'sacerdotisa_elfa'),
    ],
  },
  abismo: {
    luta: [
      sempre('diabo_vermelho', 'diabo_vermelho', 'diabrete_rubro'),
      sempre('carrasco', 'cavaleiro_infernal', 'diabrete_rubro'),
      sempre('cavaleiro_infernal', 'diabo_vermelho', 'diabrete_rubro', 'diabrete_rubro'),
      sempre('carrasco', 'diabo_vermelho', 'cavaleiro_infernal'),
      reta('cavaleiro_infernal', 'cavaleiro_infernal', 'diabo_vermelho'),
      reta('carrasco', 'cavaleiro_infernal', 'cavaleiro_infernal', 'diabrete_rubro'),
    ],
    emboscada: [
      sempre('diabrete_rubro', 'diabrete_rubro', 'diabrete_rubro', 'diabrete_rubro'),
      sempre('carrasco', 'diabrete_rubro', 'diabrete_rubro', 'diabrete_rubro'),
      sempre('diabo_vermelho', 'diabo_vermelho', 'diabrete_rubro', 'diabrete_rubro'),
      reta('cavaleiro_infernal', 'cavaleiro_infernal', 'diabrete_rubro', 'diabrete_rubro'),
    ],
    boss: [
      sempre('demonio_das_chamas', 'diabo_vermelho', 'diabrete_rubro'),
      sempre('demonio_das_chamas', 'cavaleiro_infernal', 'carrasco'),
      guardiaoReforcado('demonio_das_chamas', 'cavaleiro_infernal', 'cavaleiro_infernal', 'diabo_vermelho'),
    ],
  },
  deuses: {
    luta: [
      sempre('sentinela', 'touro_sagrado', 'anjo'),
      sempre('anjo', 'anjo', 'querubim'),
      sempre('touro_sagrado', 'querubim', 'querubim'),
      sempre('sentinela', 'sentinela', 'querubim', 'anjo'),
      reta('sentinela', 'sentinela', 'anjo'),
      reta('sentinela', 'sentinela', 'sentinela', 'querubim'),
    ],
    emboscada: [
      sempre('querubim', 'querubim', 'querubim', 'querubim'),
      sempre('touro_sagrado', 'touro_sagrado', 'querubim', 'querubim'),
      sempre('sentinela', 'anjo', 'querubim', 'querubim'),
      reta('sentinela', 'sentinela', 'querubim', 'querubim'),
    ],
    boss: [
      sempre('serafim', 'sentinela', 'anjo'),
      sempre('serafim', 'touro_sagrado', 'querubim'),
      guardiaoReforcado('serafim', 'sentinela', 'sentinela', 'anjo'),
    ],
  },
};

/**
 * Quem desce a torre para caçar o grupo, pelo bioma de onde vem. São à parte das emboscadas: um bando de um tipo só era
 * fácil demais ou, com 4 arqueiros elfos, impossível.
 */
export const BANDOS_DE_CACA: Partial<Record<BiomaId, string[][]>> = {
  cidadela: [
    ['diabrete_de_ferro', 'diabrete_de_ferro', 'diabrete_de_ferro', 'diabrete_de_ferro'],
    ['armadura_viva', 'armadura_viva', 'diabrete_de_ferro', 'diabrete_de_ferro'],
    ['guardiao_de_cristal', 'armadura_viva', 'diabrete_de_ferro', 'diabrete_de_ferro'],
  ],
  // Um arqueiro por bando: cada um a mais derruba a mesma pessoa, a de menos vida, antes de ela agir.
  elfos: [
    ['guerreiro_elfo', 'arqueiro_elfo', 'maga_elfa', 'sacerdotisa_elfa'],
    ['guerreiro_elfo', 'guerreiro_elfo', 'arqueiro_elfo', 'sacerdotisa_elfa'],
  ],
  // O Carrasco vai em quem tem menos vida, e o Demônio das Chamas acerta todos: a frente não segura a luta sozinha.
  abismo: [
    ['cavaleiro_infernal', 'carrasco', 'diabo_vermelho', 'diabrete_rubro'],
    ['demonio_das_chamas', 'carrasco', 'diabrete_rubro'],
  ],
  // O mesmo com o Anjo e o Serafim.
  deuses: [
    ['sentinela', 'anjo', 'querubim', 'querubim'],
    ['serafim', 'querubim', 'querubim'],
  ],
};
