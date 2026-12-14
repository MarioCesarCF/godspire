import type { AvancadaId, ClasseAvancada, ClasseId } from '../types';

export const AVANCADAS: Record<AvancadaId, ClasseAvancada> = {
  cavaleiro: {
    nome: 'Cavaleiro',
    base: 'guerreiro',
    crescimento: { pv: 13.5, pm: 1.6, atq: 1.6, def: 1.6, atm: 0.3, defm: 0.85, agi: 0.3, per: 0.2, sor: 0.2 },
    habilidades: ['muralha', 'couraca', 'golpe_de_escudo', 'juramento', 'bastiao'],
  },
  berserker: {
    nome: 'Berserker',
    base: 'guerreiro',
    crescimento: { pv: 13, pm: 1.6, atq: 2, def: 1.55, atm: 0.3, defm: 0.7, agi: 0.35, per: 0.2, sor: 0.3 },
    habilidades: ['golpe_sedento', 'furia', 'redemoinho', 'sede_de_sangue', 'massacre'],
  },
  assassino: {
    nome: 'Assassino',
    base: 'ladino',
    crescimento: { pv: 8.8, pm: 2.1, atq: 1.6, def: 0.8, atm: 0.4, defm: 0.75, agi: 0.55, per: 0.8, sor: 0.9 },
    habilidades: ['execucao', 'ponto_vital', 'laminas_gemeas', 'passo_sombrio', 'golpe_fatal'],
  },
  explorador: {
    nome: 'Explorador',
    base: 'ladino',
    crescimento: { pv: 9.8, pm: 2.1, atq: 1.55, def: 1, atm: 0.4, defm: 0.8, agi: 0.55, per: 1.2, sor: 0.9 },
    habilidades: ['faro_de_tesouro', 'golpe_oportuno', 'olhos_de_lince', 'armadilha_montada', 'truque_final'],
  },
  atirador: {
    nome: 'Atirador',
    base: 'arqueiro',
    crescimento: { pv: 8.2, pm: 2.1, atq: 1.8, def: 0.7, atm: 0.5, defm: 0.75, agi: 0.4, per: 0.5, sor: 0.5 },
    habilidades: ['tiro_na_cabeca', 'concentracao', 'flecha_atravessa_aco', 'alvo_marcado', 'disparo_perfeito'],
  },
  arqueiro_arcano: {
    nome: 'Arqueiro Arcano',
    base: 'arqueiro',
    crescimento: { pv: 8.5, pm: 2.6, atq: 1.7, def: 0.8, atm: 0.6, defm: 0.9, agi: 0.4, per: 0.5, sor: 0.4 },
    habilidades: ['flecha_de_fogo', 'flecha_de_gelo', 'flecha_de_raio', 'sintonia_elemental', 'chuva_elemental'],
  },
  feiticeiro: {
    nome: 'Feiticeiro',
    base: 'mago',
    crescimento: { pv: 7.2, pm: 4.6, atq: 0.3, def: 0.6, atm: 1.85, defm: 1.2, agi: 0.35, per: 0.3, sor: 0.3 },
    habilidades: ['explosao_flamejante', 'dominio_elemental', 'tempestade_de_gelo', 'corrente_de_raios', 'cataclismo'],
  },
  bruxo: {
    nome: 'Bruxo',
    base: 'mago',
    crescimento: { pv: 9.5, pm: 4.4, atq: 0.3, def: 0.85, atm: 2.15, defm: 1.3, agi: 0.35, per: 0.3, sor: 0.3 },
    habilidades: ['praga', 'maldicao_profunda', 'drenar_vida', 'miasma', 'ruina'],
  },
  sacerdote: {
    nome: 'Sacerdote',
    base: 'clerigo',
    crescimento: { pv: 9, pm: 4.2, atq: 0.7, def: 0.95, atm: 1.55, defm: 1.3, agi: 0.3, per: 0.3, sor: 0.3 },
    habilidades: ['cura_maior', 'graca', 'ressurreicao', 'escudo_sagrado', 'milagre'],
  },
  monge: {
    nome: 'Monge',
    base: 'clerigo',
    crescimento: { pv: 11.5, pm: 3.4, atq: 1.85, def: 1.2, atm: 1.1, defm: 1.2, agi: 0.45, per: 0.3, sor: 0.4 },
    habilidades: ['punho_sagrado', 'corpo_de_ferro', 'mantra', 'palma_vital', 'cem_punhos'],
    arma: 'arma_fisica',
    bateComMagia: true,
  },
  // Segunda leva (13/12). A cura do Paladino vem da vida máxima de quem recebe, não da Magia.
  paladino: {
    nome: 'Paladino',
    base: 'guerreiro',
    crescimento: { pv: 12.5, pm: 2.2, atq: 1.4, def: 1.4, atm: 0.5, defm: 1.1, agi: 0.3, per: 0.2, sor: 0.2 },
    habilidades: ['imposicao_de_maos', 'fe_blindada', 'castigo_divino', 'luz_restauradora', 'egide_divina'],
  },
  bardo: {
    nome: 'Bardo',
    base: 'ladino',
    crescimento: { pv: 9, pm: 3, atq: 1.3, def: 0.9, atm: 0.8, defm: 1, agi: 0.5, per: 0.6, sor: 0.9 },
    habilidades: ['cancao_de_coragem', 'balada_serena', 'dissonancia', 'compasso', 'hino_heroico'],
  },
  // Segunda leva, parte 2: invocadores. A criatura cresce com quem a chama (`dados/criaturas.ts`).
  domador: {
    nome: 'Domador',
    base: 'arqueiro',
    crescimento: { pv: 8.6, pm: 2.4, atq: 1.6, def: 0.8, atm: 0.5, defm: 0.8, agi: 0.4, per: 0.5, sor: 0.4 },
    habilidades: ['chamar_fera', 'vinculo_selvagem', 'marcar_presa', 'tiro_de_caca', 'chamar_urso'],
  },
  necromante: {
    nome: 'Necromante',
    base: 'mago',
    crescimento: { pv: 8, pm: 4.4, atq: 0.3, def: 0.7, atm: 1.9, defm: 1.2, agi: 0.35, per: 0.3, sor: 0.3 },
    habilidades: ['erguer_esqueleto', 'toque_sepulcral', 'maldicao_da_carne', 'pacto_sombrio', 'erguer_cavaleiro'],
  },
  druida: {
    nome: 'Druida',
    base: 'clerigo',
    crescimento: { pv: 9.5, pm: 4, atq: 0.7, def: 1, atm: 1.55, defm: 1.3, agi: 0.3, per: 0.3, sor: 0.3 },
    habilidades: ['chamar_espirito', 'rejuvenescer', 'raizes_profundas', 'raizes_constritoras', 'despertar_da_floresta'],
  },
};

export const avancadasDe = (classe: ClasseId): AvancadaId[] =>
  (Object.keys(AVANCADAS) as AvancadaId[]).filter((id) => AVANCADAS[id].base === classe);
