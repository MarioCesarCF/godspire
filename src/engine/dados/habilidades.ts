import type {
  AtributoModificavel,
  Efeito,
  EfeitoPassivo,
  Elemento,
  Habilidade,
  Natureza,
  RegraAlvo,
} from '../types';

const dano = (natureza: Natureza, poder: number, elemento?: Elemento): Efeito => ({
  tipo: 'dano',
  natureza,
  poder,
  ...(elemento && { elemento }),
});
const cura = (poder: number): Efeito => ({ tipo: 'cura', poder });

type EfeitoPersistente = Extract<Efeito, { tipo: 'modificador' | 'veneno' }>;
const mod = (atributo: AtributoModificavel, valor: number, duracao: number): EfeitoPersistente => ({
  tipo: 'modificador',
  atributo,
  valor,
  duracao,
});
const veneno = (poder: number, duracao: number): EfeitoPersistente => ({
  tipo: 'veneno',
  natureza: 'fisico',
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
const utilitaria = (id: string, nome: string, descricao: string): Habilidade => ({
  tipo: 'utilitaria',
  id,
  nome,
  descricao,
});

const LISTA: Habilidade[] = [
  ativa('ataque', 'Ataque', 0, 'primeiro_inimigo', dano('fisico', 1)),

  // Guerreiro
  ativa('golpe_pesado', 'Golpe Pesado', 5, 'primeiro_inimigo', dano('fisico', 1.6)),
  ativa('postura_defensiva', 'Postura Defensiva', 4, 'proprio', mod('def', 0.5, 2)),
  ativa('grito_de_guerra', 'Grito de Guerra', 6, 'todos_aliados', mod('atq', 0.2, 3)),
  ativa('corte_giratorio', 'Corte Giratório', 7, 'todos_inimigos', dano('fisico', 0.8)),
  ativa('quebra_armadura', 'Quebra-Armadura', 6, 'primeiro_inimigo', dano('fisico', 1), mod('def', -0.25, 3)),
  ativa('investida', 'Investida', 6, 'primeiro_inimigo', dano('fisico', 1.3), mod('agi', -0.2, 2)),
  ativa('golpe_devastador', 'Golpe Devastador', 11, 'primeiro_inimigo', dano('fisico', 2.3)),
  passiva('vigor', 'Vigor', { tipo: 'atributo', atributo: 'pv', valor: 0.15 }),
  passiva('lamina_encantada', 'Lâmina Encantada', { tipo: 'converte_dano', para: 'magico' }),
  utilitaria('ferreiro', 'Ferreiro', 'Depois do descanso, o grupo luta a próxima batalha com mais defesa.'),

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

  // Arqueiro
  ativa('tiro_certeiro', 'Tiro Certeiro', 5, 'primeiro_inimigo', dano('fisico', 1.6)),
  ativa('chuva_de_flechas', 'Chuva de Flechas', 7, 'todos_inimigos', dano('fisico', 0.75)),
  ativa('flecha_envenenada', 'Flecha Envenenada', 6, 'primeiro_inimigo', dano('fisico', 0.9), veneno(0.35, 3)),
  ativa('tiro_perfurante', 'Tiro Perfurante', 6, 'primeiro_inimigo', dano('fisico', 1.1), mod('def', -0.2, 3)),
  ativa('flecha_paralisante', 'Flecha Paralisante', 6, 'primeiro_inimigo', dano('fisico', 0.9), mod('agi', -0.3, 2)),
  ativa('mira_apurada', 'Mira Apurada', 4, 'proprio', mod('atq', 0.35, 3)),
  ativa('rajada', 'Rajada', 9, 'primeiro_inimigo', dano('fisico', 0.7), dano('fisico', 0.7), dano('fisico', 0.7)),
  passiva('passos_leves', 'Passos Leves', { tipo: 'atributo', atributo: 'agi', valor: 0.12 }),
  passiva('flechas_farpadas', 'Flechas Farpadas', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('def', -0.15, 2) }),
  utilitaria('batedor', 'Batedor', 'A tocha ilumina mais longe.'),

  // Mago
  ativa('seta_magica', 'Seta Mágica', 3, 'primeiro_inimigo', dano('magico', 1.3)),
  ativa('bola_de_fogo', 'Bola de Fogo', 8, 'todos_inimigos', dano('magico', 0.9, 'fogo')),
  ativa('maldicao_fraqueza', 'Maldição da Fraqueza', 5, 'primeiro_inimigo', mod('def', -0.3, 3)),
  ativa('nevasca', 'Nevasca', 11, 'todos_inimigos', dano('magico', 0.75, 'gelo'), mod('agi', -0.15, 2)),
  ativa('raio', 'Raio', 10, 'primeiro_inimigo', dano('magico', 2.1, 'raio')),
  ativa('escudo_arcano', 'Escudo Arcano', 7, 'todos_aliados', mod('def', 0.25, 3)),
  ativa('ruptura_magica', 'Ruptura Mágica', 6, 'primeiro_inimigo', dano('magico', 1), mod('defm', -0.25, 3)),
  passiva('mente_brilhante', 'Mente Brilhante', { tipo: 'atributo', atributo: 'atm', valor: 0.12 }),
  passiva('reserva_arcana', 'Reserva Arcana', { tipo: 'atributo', atributo: 'pm', valor: 0.3 }),
  utilitaria('luz_arcana', 'Luz Arcana', 'Aumenta a chance de achar portas secretas.'),

  // Clérigo
  ativa('curar', 'Curar', 6, 'aliado_menor_pv', cura(1.2)),
  ativa('luz_sagrada', 'Luz Sagrada', 4, 'primeiro_inimigo', dano('magico', 1.1, 'luz')),
  ativa('cura_em_grupo', 'Cura em Grupo', 10, 'todos_aliados', cura(0.7)),
  ativa('bencao', 'Bênção', 7, 'todos_aliados', mod('atq', 0.15, 3), mod('atm', 0.15, 3)),
  ativa('protecao_divina', 'Proteção Divina', 7, 'todos_aliados', mod('def', 0.2, 3), mod('defm', 0.2, 3)),
  ativa('martelo_sagrado', 'Martelo Sagrado', 7, 'primeiro_inimigo', dano('magico', 1.4, 'luz'), mod('atq', -0.15, 2)),
  ativa('oracao_restauradora', 'Oração Restauradora', 11, 'aliado_menor_pv', cura(2.1)),
  passiva('fe_inabalavel', 'Fé Inabalável', { tipo: 'atributo', atributo: 'defm', valor: 0.2 }),
  passiva('toque_debilitante', 'Toque Debilitante', { tipo: 'ao_acertar', chance: 0.3, efeito: mod('atq', -0.15, 2) }),
  utilitaria('cozinhar', 'Cozinhar', 'O grupo recupera mais vida e mana depois de cada vitória.'),
];

/** Só de inimigos; ninguém do grupo aprende. Sem elemento: o grupo não tem fraquezas. */
const DE_INIMIGOS: Habilidade[] = [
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
];
export const IDS_DE_INIMIGOS = DE_INIMIGOS.map((h) => h.id);

export const HABILIDADES: Record<string, Habilidade> = Object.fromEntries(
  [...LISTA, ...DE_INIMIGOS].map((h) => [h.id, h]),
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
