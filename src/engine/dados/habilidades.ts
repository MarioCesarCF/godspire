import type {
  AtributoModificavel,
  Bonus,
  CriaturaId,
  Efeito,
  EfeitoPassivo,
  Elemento,
  ExtrasDoDano,
  Habilidade,
  Natureza,
  RegraAlvo,
} from '../types';
import { MANA_DO_ATAQUE } from './balanceamento';

const dano = (natureza: Natureza, poder: number, elemento?: Elemento): Efeito => ({
  tipo: 'dano',
  natureza,
  poder,
  ...(elemento && { elemento }),
});
/** Golpe com crítico extra, absorção ou defesa ignorada. */
const golpe = (natureza: Natureza, poder: number, extras: ExtrasDoDano): Efeito => ({
  tipo: 'dano',
  natureza,
  poder,
  ...extras,
});
const cura = (poder: number): Efeito => ({ tipo: 'cura', poder });
const curaVida = (fracao: number): Efeito => ({ tipo: 'cura_vida', fracao });
const mana = (fracao: number): Efeito => ({ tipo: 'mana', fracao });
const invocar = (criatura: CriaturaId): Efeito => ({ tipo: 'invocar', criatura });
const ferida = (corte: number, duracao: number): Efeito => ({ tipo: 'ferida', corte, duracao });

type EfeitoPersistente = Extract<Efeito, { tipo: 'modificador' | 'veneno' }>;
const mod = (atributo: AtributoModificavel, valor: number, duracao: number): EfeitoPersistente => ({
  tipo: 'modificador',
  atributo,
  valor,
  duracao,
});
/** Em quem usa a habilidade. */
const emSi = (atributo: AtributoModificavel, valor: number, duracao: number): Efeito => ({
  tipo: 'modificador',
  atributo,
  valor,
  duracao,
  emSi: true,
});
const veneno = (poder: number, duracao: number, natureza: Natureza = 'fisico'): EfeitoPersistente => ({
  tipo: 'veneno',
  natureza,
  poder,
  duracao,
});

const ativa = (
  id: string,
  nome: string,
  custoPm: number,
  alvo: RegraAlvo,
  ...efeitos: Efeito[]
): Habilidade => ({ tipo: 'ativa', id, nome, custoPm, alvo, efeitos });
const passiva = (id: string, nome: string, efeito: EfeitoPassivo): Habilidade => ({
  tipo: 'passiva',
  id,
  nome,
  efeito,
});
const bonus = (em: Bonus, valor: number): EfeitoPassivo => ({ tipo: 'bonus', em, valor });
const utilitaria = (id: string, nome: string, descricao: string): Habilidade => ({
  tipo: 'utilitaria',
  id,
  nome,
  descricao,
});

const LISTA: Habilidade[] = [
  // O dos inimigos e das criaturas. Quem é do grupo guarda este id na sequência e luta com um dos dois de baixo.
  ativa('ataque', 'Ataque', 0, 'primeiro_inimigo', dano('fisico', 1)),
  ativa('ataque_fisico', 'Ataque', 0, 'primeiro_inimigo', golpe('fisico', 1, { mana: MANA_DO_ATAQUE })),
  ativa('ataque_magico', 'Ataque', 0, 'primeiro_inimigo', golpe('magico', 1, { mana: MANA_DO_ATAQUE })),

  // Guerreiro
  ativa('golpe_pesado', 'Golpe Pesado', 5, 'primeiro_inimigo', dano('fisico', 1.6)),
  ativa('postura_defensiva', 'Postura Defensiva', 4, 'proprio', mod('def', 0.8, 2), mod('defm', 0.4, 2)),
  ativa('grito_de_guerra', 'Grito de Guerra', 8, 'todos_aliados', mod('atq', 0.3, 3), mod('atm', 0.3, 3)),
  ativa('corte_giratorio', 'Corte Giratório', 7, 'todos_inimigos', dano('fisico', 0.8)),
  ativa('quebra_armadura', 'Quebra-Armadura', 6, 'primeiro_inimigo', dano('fisico', 1.3), mod('def', -0.3, 3)),
  ativa('investida', 'Investida', 6, 'primeiro_inimigo', dano('fisico', 1.3), mod('agi', -0.2, 2)),
  ativa('golpe_devastador', 'Golpe Devastador', 11, 'primeiro_inimigo', dano('fisico', 2.3)),
  passiva('vigor', 'Vigor', { tipo: 'atributo', atributo: 'pv', valor: 0.15 }),
  passiva('lamina_encantada', 'Lâmina Encantada', { tipo: 'converte_dano', para: 'magico' }),
  utilitaria('ferreiro', 'Ferreiro', 'Depois do descanso, o grupo luta a próxima batalha com mais defesa.'),
  ativa('golpe_esmagador', 'Golpe Esmagador', 7, 'primeiro_inimigo', dano('fisico', 1.2), mod('defm', -0.25, 3)),
  passiva('pele_grossa', 'Pele Grossa', bonus('dano_recebido', -0.06)),
  ativa('furia_ancestral', 'Fúria Ancestral', 8, 'primeiro_inimigo', emSi('atq', 0.45, 3), emSi('def', -0.15, 3), dano('fisico', 1)),
  // Era Lâmina Sedenta, igual à Sede de Sangue do Berserker. O id fica: está nos jogos salvos.
  passiva('lamina_sedenta', 'Lâmina Quebra-Encanto', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('defm', -0.2, 2) }),

  // Ladino
  ativa('ataque_furtivo', 'Ataque Furtivo', 4, 'primeiro_inimigo', dano('fisico', 1.5)),
  ativa('lamina_envenenada', 'Lâmina Envenenada', 5, 'primeiro_inimigo', dano('fisico', 0.8), veneno(0.35, 3)),
  ativa('golpe_duplo', 'Golpe Duplo', 7, 'primeiro_inimigo', dano('fisico', 0.95), dano('fisico', 0.95)),
  ativa('nuvem_toxica', 'Nuvem Tóxica', 8, 'todos_inimigos', veneno(0.35, 3)),
  ativa('cortina_de_fumaca', 'Cortina de Fumaça', 6, 'todos_aliados', mod('agi', 0.2, 3)),
  ativa('finta', 'Finta', 5, 'primeiro_inimigo', dano('fisico', 0.9), mod('def', -0.2, 3)),
  ativa('golpe_baixo', 'Golpe Baixo', 5, 'primeiro_inimigo', dano('fisico', 1), mod('atq', -0.2, 3)),
  passiva('laminas_sujas', 'Lâminas Sujas', { tipo: 'ao_acertar', chance: 0.25, efeito: veneno(0.25, 3) }),
  passiva('olho_clinico', 'Olho Clínico', { tipo: 'atributo', atributo: 'sor', valor: 0.3 }),
  utilitaria('desarmar_armadilhas', 'Desarmar Armadilhas', 'Anula as armadilhas que o grupo percebe.'),
  ativa('punhal_arremessado', 'Punhal Arremessado', 5, 'inimigo_menor_pv', dano('fisico', 1.35)),
  passiva('reflexos', 'Reflexos', { tipo: 'atributo', atributo: 'agi', valor: 0.12 }),
  ativa('golpe_nas_costas', 'Golpe nas Costas', 8, 'primeiro_inimigo', golpe('fisico', 1.7, { critico: 0.2 })),
  passiva('veneno_paralisante', 'Veneno Paralisante', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('agi', -0.2, 2) }),

  // Arqueiro
  ativa('tiro_certeiro', 'Tiro Certeiro', 5, 'primeiro_inimigo', dano('fisico', 1.6)),
  ativa('chuva_de_flechas', 'Chuva de Flechas', 7, 'todos_inimigos', dano('fisico', 0.75)),
  ativa('flecha_envenenada', 'Flecha Envenenada', 6, 'primeiro_inimigo', dano('fisico', 0.9), veneno(0.35, 3)),
  ativa('tiro_perfurante', 'Tiro Perfurante', 6, 'primeiro_inimigo', dano('fisico', 1.1), mod('def', -0.2, 3)),
  ativa('flecha_paralisante', 'Flecha Paralisante', 6, 'primeiro_inimigo', dano('fisico', 0.9), mod('agi', -0.3, 2)),
  ativa('mira_apurada', 'Mira Apurada', 5, 'primeiro_inimigo', emSi('atq', 0.35, 3), dano('fisico', 1)),
  ativa('rajada', 'Rajada', 9, 'primeiro_inimigo', dano('fisico', 0.7), dano('fisico', 0.7), dano('fisico', 0.7)),
  passiva('passos_leves', 'Passos Leves', { tipo: 'atributo', atributo: 'agi', valor: 0.12 }),
  passiva('flechas_farpadas', 'Flechas Farpadas', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('def', -0.15, 2) }),
  utilitaria('batedor', 'Batedor', 'A tocha ilumina uma casa a mais em cada direção.'),
  ativa('tiro_duplo', 'Tiro Duplo', 7, 'primeiro_inimigo', dano('fisico', 0.9), dano('fisico', 0.9)),
  passiva('olhos_de_aguia', 'Olhos de Águia', bonus('dano_critico', 0.25)),
  ativa('flecha_incendiaria', 'Flecha Incendiária', 6, 'primeiro_inimigo', dano('fisico', 1.45, 'fogo')),
  ativa('flecha_sagrada', 'Flecha Sagrada', 6, 'primeiro_inimigo', dano('fisico', 1.45, 'luz')),

  // Mago
  ativa('seta_magica', 'Seta Mágica', 3, 'primeiro_inimigo', dano('magico', 1.3)),
  ativa('bola_de_fogo', 'Bola de Fogo', 8, 'todos_inimigos', dano('magico', 0.9, 'fogo')),
  ativa('maldicao_fraqueza', 'Maldição da Fraqueza', 5, 'primeiro_inimigo', dano('magico', 1), mod('def', -0.3, 3)),
  ativa('nevasca', 'Nevasca', 11, 'todos_inimigos', dano('magico', 0.75, 'gelo'), mod('agi', -0.15, 2)),
  ativa('raio', 'Raio', 10, 'primeiro_inimigo', dano('magico', 2.1, 'raio')),
  ativa('escudo_arcano', 'Escudo Arcano', 11, 'todos_aliados', mod('def', 0.35, 3), mod('defm', 0.35, 3)),
  ativa('ruptura_magica', 'Ruptura Mágica', 6, 'primeiro_inimigo', dano('magico', 1), mod('defm', -0.25, 3)),
  passiva('mente_brilhante', 'Mente Brilhante', { tipo: 'atributo', atributo: 'atm', valor: 0.12 }),
  passiva('reserva_arcana', 'Reserva Arcana', { tipo: 'atributo', atributo: 'pm', valor: 0.3 }),
  utilitaria('luz_arcana', 'Luz Arcana', 'Aumenta a chance de achar portas secretas.'),
  ativa('estilhaco_de_gelo', 'Estilhaço de Gelo', 7, 'primeiro_inimigo', dano('magico', 1.7, 'gelo')),
  passiva('sabedoria', 'Sabedoria', { tipo: 'atributo', atributo: 'defm', valor: 0.2 }),
  ativa('chuva_acida', 'Chuva Ácida', 10, 'todos_inimigos', dano('magico', 0.75, 'veneno'), mod('defm', -0.15, 3)),
  ativa('luz_cegante', 'Luz Cegante', 10, 'todos_inimigos', dano('magico', 0.7, 'luz'), mod('atq', -0.15, 2)),

  // Clérigo
  ativa('curar', 'Curar', 6, 'aliado_menor_pv', cura(1.2)),
  ativa('luz_sagrada', 'Luz Sagrada', 4, 'primeiro_inimigo', dano('magico', 1.3, 'luz')),
  ativa('cura_em_grupo', 'Cura em Grupo', 10, 'todos_aliados', cura(0.72)),
  ativa('bencao', 'Bênção', 7, 'todos_aliados', mod('atq', 0.15, 3), mod('atm', 0.15, 3)),
  ativa('protecao_divina', 'Proteção Divina', 7, 'todos_aliados', mod('def', 0.2, 3), mod('defm', 0.2, 3)),
  ativa('martelo_sagrado', 'Martelo Sagrado', 7, 'primeiro_inimigo', dano('magico', 1.4, 'luz'), mod('atq', -0.15, 2)),
  ativa('oracao_restauradora', 'Oração Restauradora', 11, 'aliado_menor_pv', cura(2.08)),
  passiva('fe_inabalavel', 'Fé Inabalável', { tipo: 'atributo', atributo: 'defm', valor: 0.2 }),
  passiva('toque_debilitante', 'Toque Debilitante', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('atq', -0.15, 2) }),
  utilitaria('cozinhar', 'Cozinhar', 'O grupo recupera mais vida e mana depois de cada vitória.'),
  ativa('julgamento', 'Julgamento', 8, 'todos_inimigos', mod('atq', -0.15, 3), mod('atm', -0.2, 3)),
  ativa('aura_de_coragem', 'Aura de Coragem', 8, 'todos_aliados', mod('atq', 0.15, 3), mod('agi', 0.15, 3)),
  ativa('santuario', 'Santuário', 14, 'todos_aliados', cura(0.48), mod('def', 0.2, 3), mod('defm', 0.2, 3)),
  passiva('devocao', 'Devoção', bonus('cura', 0.15)),
];

/** Das classes avançadas, na ordem em que chegam (`AVANCADA.niveis`). */
const DE_AVANCADAS: Habilidade[] = [
  // Cavaleiro
  ativa('muralha', 'Muralha', 7, 'todos_aliados', mod('def', 0.25, 3)),
  passiva('couraca', 'Couraça', bonus('dano_recebido', -0.08)),
  ativa('golpe_de_escudo', 'Golpe de Escudo', 7, 'primeiro_inimigo', dano('fisico', 1.3), mod('atq', -0.2, 3)),
  ativa('juramento', 'Juramento', 8, 'proprio', mod('def', 0.6, 3), mod('defm', 0.6, 3)),
  ativa('bastiao', 'Bastião', 14, 'todos_aliados', mod('def', 0.4, 3), mod('defm', 0.4, 3)),

  // Berserker
  ativa('golpe_sedento', 'Golpe Sedento', 7, 'primeiro_inimigo', golpe('fisico', 1.5, { absorve: 0.25 })),
  passiva('furia', 'Fúria', { tipo: 'atributo', atributo: 'atq', valor: 0.15 }),
  ativa('redemoinho', 'Redemoinho', 11, 'todos_inimigos', dano('fisico', 1.25)),
  passiva('sede_de_sangue', 'Sede de Sangue', bonus('absorcao', 0.1)),
  ativa('massacre', 'Massacre', 18, 'primeiro_inimigo', dano('fisico', 1.2), dano('fisico', 1.2), dano('fisico', 1.2)),

  // Assassino
  ativa('execucao', 'Execução', 7, 'inimigo_menor_pv', golpe('fisico', 1.8, { critico: 0.25 })),
  passiva('ponto_vital', 'Ponto Vital', bonus('dano_critico', 0.3)),
  ativa('laminas_gemeas', 'Lâminas Gêmeas', 11, 'primeiro_inimigo', golpe('fisico', 1.1, { critico: 0.15 }), golpe('fisico', 1.1, { critico: 0.15 })),
  ativa('passo_sombrio', 'Passo Sombrio', 6, 'proprio', mod('agi', 0.35, 3), mod('sor', 0.5, 3)),
  ativa('golpe_fatal', 'Golpe Fatal', 17, 'inimigo_menor_pv', golpe('fisico', 3.2, { critico: 0.3 })),

  // Explorador
  utilitaria('faro_de_tesouro', 'Faro de Tesouro', 'Os baús têm mais ouro e mais itens.'),
  ativa('golpe_oportuno', 'Golpe Oportuno', 7, 'primeiro_inimigo', dano('fisico', 1.4), mod('def', -0.25, 3)),
  utilitaria('olhos_de_lince', 'Olhos de Lince', 'A tocha ilumina o dobro, e nenhuma armadilha ou porta secreta escapa.'),
  ativa('armadilha_montada', 'Armadilha Montada', 11, 'todos_inimigos', dano('fisico', 0.9), mod('agi', -0.25, 2)),
  ativa('truque_final', 'Truque Final', 16, 'todos_inimigos', dano('fisico', 1.5)),

  // Atirador
  ativa('tiro_na_cabeca', 'Tiro na Cabeça', 8, 'primeiro_inimigo', golpe('fisico', 1.8, { critico: 0.2 })),
  passiva('concentracao', 'Concentração', { tipo: 'atributo', atributo: 'atq', valor: 0.1 }),
  ativa('flecha_atravessa_aco', 'Flecha Atravessa-Aço', 10, 'primeiro_inimigo', golpe('fisico', 1.8, { ignoraDefesa: 0.5 })),
  ativa('alvo_marcado', 'Alvo Marcado', 7, 'primeiro_inimigo', dano('fisico', 1), mod('def', -0.35, 3)),
  ativa('disparo_perfeito', 'Disparo Perfeito', 19, 'primeiro_inimigo', dano('fisico', 3.6)),

  // Arqueiro Arcano
  ativa('flecha_de_fogo', 'Flecha de Fogo', 6, 'primeiro_inimigo', dano('fisico', 1.5, 'fogo')),
  ativa('flecha_de_gelo', 'Flecha de Gelo', 7, 'primeiro_inimigo', dano('fisico', 1.3, 'gelo'), mod('agi', -0.2, 2)),
  ativa('flecha_de_raio', 'Flecha de Raio', 8, 'primeiro_inimigo', dano('fisico', 1.7, 'raio')),
  passiva('sintonia_elemental', 'Sintonia Elemental', bonus('dano_na_fraqueza', 0.25)),
  ativa('chuva_elemental', 'Chuva Elemental', 18, 'todos_inimigos', dano('fisico', 0.6, 'fogo'), dano('fisico', 0.6, 'gelo'), dano('fisico', 0.6, 'raio')),

  // Feiticeiro
  ativa('explosao_flamejante', 'Explosão Flamejante', 11, 'todos_inimigos', dano('magico', 1, 'fogo')),
  passiva('dominio_elemental', 'Domínio Elemental', bonus('dano_na_fraqueza', 0.15)),
  ativa('tempestade_de_gelo', 'Tempestade de Gelo', 13, 'todos_inimigos', dano('magico', 0.85, 'gelo'), mod('agi', -0.15, 2)),
  ativa('corrente_de_raios', 'Corrente de Raios', 15, 'todos_inimigos', dano('magico', 1.2, 'raio')),
  ativa('cataclismo', 'Cataclismo', 26, 'todos_inimigos', dano('magico', 1.6)),

  // Bruxo
  ativa('praga', 'Praga', 10, 'todos_inimigos', veneno(0.4, 3, 'magico')),
  ativa('maldicao_profunda', 'Maldição Profunda', 12, 'todos_inimigos', dano('magico', 0.8), mod('def', -0.3, 3), mod('defm', -0.3, 3)),
  ativa('drenar_vida', 'Drenar Vida', 12, 'primeiro_inimigo', golpe('magico', 3.2, { absorve: 0.5 })),
  passiva('miasma', 'Miasma', { tipo: 'ao_acertar', chance: 0.35, efeito: veneno(0.35, 3, 'magico') }),
  ativa('ruina', 'Ruína', 20, 'todos_inimigos', dano('magico', 1.1), mod('atq', -0.25, 3), mod('atm', -0.25, 3)),

  // Sacerdote
  ativa('cura_maior', 'Cura Maior', 13, 'todos_aliados', cura(0.84)),
  passiva('graca', 'Graça', bonus('cura', 0.1)),
  ativa('ressurreicao', 'Ressurreição', 20, 'aliado_caido', { tipo: 'reviver', fracao: 0.2 }, cura(1.2)),
  ativa('escudo_sagrado', 'Escudo Sagrado', 10, 'todos_aliados', mod('def', 0.35, 3), mod('defm', 0.35, 3)),
  ativa('milagre', 'Milagre', 26, 'todos_aliados', cura(1.68)),

  // Monge
  ativa('punho_sagrado', 'Punho Sagrado', 5, 'primeiro_inimigo', dano('fisico', 1.8, 'luz')),
  passiva('corpo_de_ferro', 'Corpo de Ferro', { tipo: 'atributo', atributo: 'pv', valor: 0.2 }),
  ativa('mantra', 'Mantra', 10, 'todos_aliados', cura(0.6), mod('atq', 0.2, 3), mod('atm', 0.2, 3), mod('agi', 0.15, 3)),
  ativa('palma_vital', 'Palma Vital', 9, 'primeiro_inimigo', golpe('fisico', 1.5, { absorve: 0.4 })),
  ativa('cem_punhos', 'Cem Punhos', 17, 'primeiro_inimigo', ...Array.from({ length: 5 }, () => dano('fisico', 0.75))),

  // Paladino
  ativa('imposicao_de_maos', 'Imposição de Mãos', 8, 'aliado_menor_pv', curaVida(0.25)),
  passiva('fe_blindada', 'Fé Blindada', { tipo: 'atributo', atributo: 'defm', valor: 0.25 }),
  ativa('castigo_divino', 'Castigo Divino', 8, 'primeiro_inimigo', dano('fisico', 1.7, 'luz')),
  ativa('luz_restauradora', 'Luz Restauradora', 14, 'todos_aliados', curaVida(0.14)),
  ativa('egide_divina', 'Égide Divina', 22, 'todos_aliados', curaVida(0.15), mod('def', 0.2, 3), mod('defm', 0.2, 3)),

  // Bardo
  ativa('cancao_de_coragem', 'Canção de Coragem', 7, 'todos_aliados', mod('atq', 0.3, 3), mod('atm', 0.3, 3)),
  ativa('balada_serena', 'Balada Serena', 4, 'aliado_menor_pm', mana(0.15)),
  ativa('dissonancia', 'Dissonância', 9, 'todos_inimigos', mod('atq', -0.12, 3), mod('agi', -0.1, 3)),
  passiva('compasso', 'Compasso', { tipo: 'atributo', atributo: 'agi', valor: 0.2 }),
  ativa('hino_heroico', 'Hino Heroico', 20, 'todos_aliados', mana(0.03), mod('atq', 0.2, 3), mod('def', 0.2, 3), mod('defm', 0.2, 3)),

  // Domador
  ativa('chamar_fera', 'Chamar Fera', 12, 'proprio', invocar('lobo')),
  passiva('vinculo_selvagem', 'Vínculo Selvagem', bonus('invocacao', 0.2)),
  ativa('marcar_presa', 'Marcar a Presa', 8, 'primeiro_inimigo', dano('fisico', 1), mod('def', -0.25, 3)),
  ativa('tiro_de_caca', 'Tiro de Caça', 9, 'inimigo_menor_pv', golpe('fisico', 1.8, { critico: 0.15 })),
  ativa('chamar_urso', 'Chamar Urso', 28, 'proprio', invocar('urso')),

  // Necromante
  ativa('erguer_esqueleto', 'Erguer Esqueleto', 10, 'proprio', invocar('esqueleto')),
  ativa('toque_sepulcral', 'Toque Sepulcral', 10, 'primeiro_inimigo', golpe('magico', 2.2, { absorve: 0.4 })),
  ativa('maldicao_da_carne', 'Maldição da Carne', 10, 'todos_inimigos', dano('magico', 0.6), mod('def', -0.15, 3), mod('atq', -0.1, 3)),
  passiva('pacto_sombrio', 'Pacto Sombrio', bonus('invocacao', 0.3)),
  ativa('erguer_cavaleiro', 'Erguer Cavaleiro', 22, 'proprio', invocar('cavaleiro_morto')),

  // Druida
  ativa('chamar_espirito', 'Espírito do Bosque', 10, 'proprio', invocar('espirito_do_bosque')),
  ativa('rejuvenescer', 'Rejuvenescer', 12, 'todos_aliados', cura(0.8)),
  passiva('raizes_profundas', 'Raízes Profundas', bonus('invocacao', 0.3)),
  ativa('raizes_constritoras', 'Raízes Constritoras', 11, 'todos_inimigos', dano('magico', 0.5), { tipo: 'prender', chance: 0.35 }),
  ativa('despertar_da_floresta', 'Despertar da Floresta', 22, 'todos_aliados', cura(1.6), mod('atq', 0.15, 3), mod('atm', 0.15, 3)),
];

/** Só das criaturas; ninguém do grupo aprende. Sem custo: as criaturas não têm mana. */
const DE_CRIATURAS: Habilidade[] = [
  ativa('mordida', 'Mordida', 0, 'primeiro_inimigo', dano('fisico', 1)),
  ativa('dilacerar', 'Dilacerar', 0, 'primeiro_inimigo', dano('fisico', 0.8), veneno(0.3, 3)),
  ativa('patada', 'Patada', 0, 'primeiro_inimigo', dano('fisico', 1.2)),
  ativa('rugido', 'Rugido', 0, 'proprio', mod('def', 0.3, 3), mod('defm', 0.3, 3)),
  ativa('lamina_tumular', 'Lâmina Tumular', 0, 'primeiro_inimigo', dano('fisico', 1.4), mod('atq', -0.15, 2)),
  // Sem ninguém caído, cura o mais ferido; com alguém caído, o espírito se dá para levantá-lo, uma vez por luta.
  ativa('seiva', 'Seiva', 0, 'aliado_caido', { tipo: 'reviver', fracao: 0.3, sacrifica: true }, cura(0.6)),
];
export const IDS_DE_CRIATURAS = DE_CRIATURAS.map((h) => h.id);

/** Só de inimigos; ninguém do grupo aprende. Sem elemento: o grupo não tem fraquezas. */
const DE_INIMIGOS: Habilidade[] = [
  // A cura do Clérigo cresceu; a dos inimigos continua a de antes.
  ativa('curar_inimigo', 'Curar', 6, 'aliado_menor_pv', cura(1.2)),
  // O mesmo com as que o grupo usa mais fortes desde 30/12.
  ativa('grito_inimigo', 'Grito de Guerra', 6, 'todos_aliados', mod('atq', 0.2, 3)),
  ativa('quebra_armadura_inimigo', 'Quebra-Armadura', 6, 'primeiro_inimigo', dano('fisico', 1), mod('def', -0.25, 3)),
  ativa('maldicao_fraqueza_inimigo', 'Maldição da Fraqueza', 5, 'primeiro_inimigo', mod('def', -0.3, 3)),
  ativa('mordida_pestilenta', 'Mordida Pestilenta', 4, 'primeiro_inimigo', dano('fisico', 0.8), veneno(0.3, 3)),
  ativa('toque_espectral', 'Toque Espectral', 4, 'primeiro_inimigo', dano('magico', 1.1), mod('atq', -0.15, 2)),
  ativa('seta_sombria', 'Seta Sombria', 5, 'primeiro_inimigo', dano('magico', 1.6)),
  ativa('onda_necrotica', 'Onda Necrótica', 8, 'todos_inimigos', dano('magico', 0.8)),
  ativa('lanca_de_gelo', 'Lança de Gelo', 5, 'primeiro_inimigo', dano('magico', 1.5)),
  ativa('sopro_gelado', 'Sopro Gelado', 8, 'todos_inimigos', dano('magico', 0.7), mod('agi', -0.15, 2)),
  ativa('descarga', 'Descarga', 4, 'primeiro_inimigo', dano('magico', 1.2)),
  ativa('canto_da_sereia', 'Canto da Sereia', 6, 'todos_inimigos', mod('atq', -0.15, 2), mod('atm', -0.15, 2)),
  ativa('onda_gigante', 'Onda Gigante', 8, 'todos_inimigos', dano('magico', 0.8)),
  ativa('muitas_cabecas', 'Muitas Cabeças', 8, 'primeiro_inimigo', dano('fisico', 0.7), dano('fisico', 0.7), dano('fisico', 0.7)),
  ativa('raizes', 'Raízes Prendentes', 6, 'todos_inimigos', dano('magico', 0.4), mod('agi', -0.15, 2)),
  ativa('chicote_de_espinhos', 'Chicote de Espinhos', 8, 'todos_inimigos', dano('fisico', 0.6), veneno(0.2, 2)),
  ativa('pisao', 'Pisão', 8, 'todos_inimigos', dano('fisico', 0.85)),
  ativa('mordida_em_brasa', 'Mordida em Brasa', 4, 'primeiro_inimigo', dano('fisico', 1.4)),
  ativa('cuspe_de_fogo', 'Cuspe de Fogo', 4, 'primeiro_inimigo', dano('magico', 1.2)),
  ativa('labareda', 'Labareda', 7, 'todos_inimigos', dano('magico', 0.7)),
  ativa('sopro_de_fogo', 'Sopro de Fogo', 9, 'todos_inimigos', dano('magico', 0.95)),
  ativa('prisma', 'Prisma', 7, 'todos_inimigos', dano('magico', 0.7)),
  ativa('barreira_de_cristal', 'Barreira de Cristal', 8, 'todos_aliados', mod('def', 0.2, 3), mod('defm', 0.2, 3)),
  ativa('descarga_em_cadeia', 'Descarga em Cadeia', 9, 'todos_inimigos', dano('magico', 0.85)),
  ativa('terremoto', 'Terremoto', 10, 'todos_inimigos', dano('fisico', 0.9), mod('agi', -0.15, 2)),
  ativa('chamas_negras', 'Chamas Negras', 8, 'todos_inimigos', dano('magico', 0.8)),
  ativa('maldicao_sombria', 'Maldição Sombria', 7, 'todos_inimigos', mod('atq', -0.15, 2), mod('def', -0.15, 2)),
  ativa('danca_das_laminas', 'Dança das Lâminas', 9, 'todos_inimigos', dano('fisico', 0.9)),
  ativa('cura_sombria', 'Cura Sombria', 12, 'todos_aliados', cura(0.6)),
  // Do fim da torre: alguns miram quem tem menos vida, outros cortam a cura (GDD §9, 18/12).
  ativa('decapitar', 'Decapitar', 6, 'inimigo_menor_pv', dano('fisico', 1.2)),
  ativa('lamina_infernal', 'Lâmina Infernal', 5, 'primeiro_inimigo', dano('magico', 1.3), mod('def', -0.15, 2), ferida(0.5, 2)),
  ativa('flecha_cacadora', 'Flecha Caçadora', 5, 'inimigo_menor_pv', dano('fisico', 1.3)),
  ativa('lanca_celeste', 'Lança Celeste', 5, 'inimigo_menor_pv', dano('magico', 1.6)),
  ativa('golpe_dilacerante', 'Golpe Dilacerante', 5, 'primeiro_inimigo', dano('fisico', 1.6), ferida(0.5, 2)),
  ativa('chicote_de_fogo', 'Chicote de Fogo', 8, 'todos_inimigos', dano('fisico', 0.8)),
  ativa('chuva_infernal', 'Chuva Infernal', 10, 'todos_inimigos', dano('magico', 0.95)),
  // Ferem todos e cortam a cura de todos: curar só a frente não segura mais a luta (GDD §9, 01/01).
  ativa('chama_profana', 'Chama Profana', 7, 'todos_inimigos', dano('magico', 0.6), ferida(0.5, 2)),
  ativa('luz_cortante', 'Luz Cortante', 7, 'todos_inimigos', dano('magico', 0.6), ferida(0.5, 2)),
  ativa('varredura', 'Varredura', 7, 'todos_inimigos', dano('fisico', 0.7)),
  ativa('espada_de_luz', 'Espada de Luz', 5, 'primeiro_inimigo', dano('magico', 1.3)),
  ativa('canto_celeste', 'Canto Celeste', 7, 'todos_aliados', mod('atq', 0.15, 3), mod('atm', 0.15, 3)),
  ativa('fogo_sagrado', 'Fogo Sagrado', 9, 'todos_inimigos', dano('magico', 0.9)),
  ativa('juizo_final', 'Juízo Final', 11, 'todos_inimigos', dano('magico', 1.0), mod('def', -0.1, 2)),
  // Mata qualquer um, criatura inclusa. A mana do Avatar paga duas por luta: é ela que limita o golpe (GDD §9, 01/01).
  ativa('sentenca_divina', 'Sentença Divina', 450, 'inimigo_qualquer', { tipo: 'fulminar' }),
  ativa('graca_divina', 'Graça Divina', 12, 'todos_aliados', cura(0.6)),
];
export const IDS_DE_INIMIGOS = DE_INIMIGOS.map((h) => h.id);

export const HABILIDADES: Record<string, Habilidade> = Object.fromEntries(
  [...LISTA, ...DE_AVANCADAS, ...DE_CRIATURAS, ...DE_INIMIGOS].map((h) => [h.id, h]),
);

/** Busca no catálogo exigindo o tipo; falha se o id não existir ou for de outro tipo. */
export function habilidade<T extends Habilidade['tipo']>(
  id: string,
  tipo: T,
): Extract<Habilidade, { tipo: T }> {
  const h = HABILIDADES[id];
  if (!h) throw new Error(`Habilidade desconhecida: ${id}`);
  if (h.tipo !== tipo) throw new Error(`Habilidade ${id} não é ${tipo}`);
  return h as Extract<Habilidade, { tipo: T }>;
}
