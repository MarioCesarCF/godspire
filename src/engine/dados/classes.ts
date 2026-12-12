import type { Classe, ClasseId } from '../types';

/** Variações de retrato de cada classe. */
export const RETRATOS_POR_CLASSE = 6;

export type Genero = 'feminino' | 'masculino';

/** Quais variações combinam com cada nome. Barba só nos masculinos. */
export const ROSTOS: Record<Genero, number[]> = { feminino: [1, 4, 5], masculino: [0, 2, 3] };

export const CLASSES: Record<ClasseId, Classe> = {
  guerreiro: {
    nome: 'Guerreiro',
    arma: 'arma_fisica',
    iniciais: { pv: 120, pm: 20, atq: 16, def: 14, atm: 4, defm: 6, agi: 9, per: 5, sor: 5 },
    crescimento: { pv: 12, pm: 1.5, atq: 1.6, def: 1.4, atm: 0.3, defm: 0.6, agi: 0.3, per: 0.2, sor: 0.2 },
    habilidadesIniciais: ['golpe_pesado', 'postura_defensiva'],
    habilidadesSorteaveis: [
      'grito_de_guerra',
      'corte_giratorio',
      'quebra_armadura',
      'investida',
      'golpe_devastador',
      'vigor',
      'lamina_encantada',
      'ferreiro',
      'golpe_esmagador', 'pele_grossa',
    ],
    habilidadesRaras: ['furia_ancestral', 'lamina_sedenta'],
  },
  ladino: {
    nome: 'Ladino',
    arma: 'arma_fisica',
    iniciais: { pv: 85, pm: 30, atq: 14, def: 8, atm: 5, defm: 7, agi: 14, per: 10, sor: 10 },
    crescimento: { pv: 8.5, pm: 2, atq: 1.4, def: 0.8, atm: 0.4, defm: 0.7, agi: 0.5, per: 0.8, sor: 0.7 },
    habilidadesIniciais: ['ataque_furtivo', 'lamina_envenenada'],
    habilidadesSorteaveis: [
      'golpe_duplo',
      'nuvem_toxica',
      'cortina_de_fumaca',
      'finta',
      'golpe_baixo',
      'laminas_sujas',
      'olho_clinico',
      'desarmar_armadilhas',
      'punhal_arremessado', 'reflexos',
    ],
    habilidadesRaras: ['golpe_nas_costas', 'veneno_paralisante'],
  },
  arqueiro: {
    nome: 'Arqueiro',
    arma: 'arma_fisica',
    iniciais: { pv: 80, pm: 30, atq: 16, def: 7, atm: 6, defm: 7, agi: 12, per: 8, sor: 7 },
    crescimento: { pv: 8, pm: 2, atq: 1.6, def: 0.7, atm: 0.5, defm: 0.7, agi: 0.4, per: 0.5, sor: 0.4 },
    habilidadesIniciais: ['tiro_certeiro', 'chuva_de_flechas'],
    habilidadesSorteaveis: [
      'flecha_envenenada',
      'tiro_perfurante',
      'flecha_paralisante',
      'mira_apurada',
      'rajada',
      'passos_leves',
      'flechas_farpadas',
      'batedor',
      'tiro_duplo', 'olhos_de_aguia',
    ],
    habilidadesRaras: ['flecha_incendiaria', 'flecha_sagrada'],
  },
  mago: {
    nome: 'Mago',
    arma: 'arma_magica',
    iniciais: { pv: 70, pm: 50, atq: 5, def: 6, atm: 18, defm: 12, agi: 10, per: 6, sor: 6 },
    crescimento: { pv: 7, pm: 4, atq: 0.3, def: 0.6, atm: 1.8, defm: 1.2, agi: 0.35, per: 0.3, sor: 0.3 },
    habilidadesIniciais: ['seta_magica', 'bola_de_fogo'],
    habilidadesSorteaveis: [
      'maldicao_fraqueza',
      'nevasca',
      'raio',
      'escudo_arcano',
      'ruptura_magica',
      'mente_brilhante',
      'reserva_arcana',
      'luz_arcana',
      'estilhaco_de_gelo', 'sabedoria',
    ],
    habilidadesRaras: ['chuva_acida', 'luz_cegante'],
  },
  clerigo: {
    nome: 'Clérigo',
    arma: 'arma_magica',
    iniciais: { pv: 85, pm: 45, atq: 8, def: 9, atm: 14, defm: 12, agi: 8, per: 5, sor: 7 },
    crescimento: { pv: 8.5, pm: 3.5, atq: 0.7, def: 0.9, atm: 1.4, defm: 1.2, agi: 0.3, per: 0.3, sor: 0.3 },
    habilidadesIniciais: ['curar', 'luz_sagrada'],
    habilidadesSorteaveis: [
      'cura_em_grupo',
      'bencao',
      'protecao_divina',
      'martelo_sagrado',
      'oracao_restauradora',
      'fe_inabalavel',
      'toque_debilitante',
      'cozinhar',
      'julgamento', 'aura_de_coragem',
    ],
    habilidadesRaras: ['santuario', 'devocao'],
  },
};
