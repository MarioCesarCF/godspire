import type { Item, ReliquiaId } from '../types';

/** Chance de um andar ter um baú de relíquia, pela soma da Sorte do grupo. Só enquanto o bioma não deu a sua. */
export const CHANCE_DE_RELIQUIA = { base: 0.005, porPontoDeSorte: 0.0002, maxima: 0.06 } as const;

/** O efeito de cada uma, em fração quando não diz outra coisa. */
export const EFEITO_DA_RELIQUIA = {
  ampulheta: { xp: 0.25 },
  /** `porLuta`: fração do ouro médio de um andar. */
  moeda_dragao: { bau: 0.5, porLuta: 0.05 },
  trevo: { sor: 0.25 },
  chave_mestra: { baus: 1 },
  ima: { minimo: 'raro' },
  /** Tempo a menos em cada passo. */
  botas: { passo: 0.3 },
  olho_coruja: { raio: 1 },
  calice: { pv: 0.05, pm: 0.025 },
  pena_fenix: { pv: 0.3 },
  brasa: { pv: 0.4, pm: 0.4 },
  /** Quanto cabe a mais que em `LIMITE_POR_INCURSAO`. */
  mochila: { pocao_vida: 3, pocao_mana: 3, pocao_reviver: 1, pocao_mista: 2 } satisfies Partial<Record<Item, number>>,
  presa: { danoNaFraqueza: 0.25 },
  punhal: { ataque: 0.15 },
} as const satisfies Partial<Record<ReliquiaId, unknown>>;

/** As que gastam o uso único do andar. */
export const UMA_POR_ANDAR: readonly ReliquiaId[] = ['pedra_eco', 'amuleto', 'pena_fenix', 'brasa', 'frasco'];

const E = EFEITO_DA_RELIQUIA;
const pct = (x: number): string => `${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

export const RELIQUIAS: Record<ReliquiaId, { nome: string; descricao: string }> = {
  ampulheta: { nome: 'Ampulheta do Aprendiz', descricao: `As lutas dão ${pct(E.ampulheta.xp)} mais experiência.` },
  moeda_dragao: { nome: 'Moeda do Dragão', descricao: `Os baús dão ${pct(E.moeda_dragao.bau)} mais ouro, e cada luta vencida também dá um pouco.` },
  trevo: { nome: 'Trevo de Prata', descricao: `Todos têm ${pct(E.trevo.sor)} mais Sorte. Também ajuda a achar outras relíquias.` },
  chave_mestra: { nome: 'Chave Mestra', descricao: 'Cada andar tem um baú a mais.' },
  ima: { nome: 'Ímã do Ferreiro', descricao: 'Toda peça achada em baú é Rara ou melhor.' },
  pedra_eco: { nome: 'Pedra do Eco', descricao: 'Uma vez por andar, leva o grupo na hora a um lugar do mapa que ele já viu.' },
  bussola: { nome: 'Bússola do Viajante', descricao: 'Toque num lugar já visto do mapa e o grupo anda até lá sozinho. Ele para se algo aparecer.' },
  botas: { nome: 'Botas do Vento', descricao: `O grupo leva ${pct(E.botas.passo)} menos tempo em cada passo.` },
  olho_coruja: { nome: 'Olho da Coruja', descricao: 'A tocha alcança mais longe, e nenhuma porta secreta iluminada passa despercebida.' },
  mapa_arquiteto: { nome: 'Mapa do Arquiteto', descricao: 'O andar começa com salas e corredores no mapa. O que há neles continua escondido.' },
  amuleto: { nome: 'Amuleto do Caminhante', descricao: 'Uma vez por andar, a armadilha em que o grupo cair não faz efeito. Não vale para o jato de fogo.' },
  calice: { nome: 'Cálice da Vida', descricao: `Cada vitória recupera mais ${pct(E.calice.pv)} da vida e ${pct(E.calice.pm)} da mana.` },
  pena_fenix: { nome: 'Pena da Fênix', descricao: `Uma vez por andar, o primeiro do grupo que cair numa luta levanta na hora com ${pct(E.pena_fenix.pv)} da vida. Quem já estava caído levanta depois da vitória.` },
  brasa: { nome: 'Brasa Eterna', descricao: `Uma vez por andar, fora de luta, quem está de pé recupera ${pct(E.brasa.pv)} da vida e da mana.` },
  frasco: { nome: 'Frasco sem Fundo', descricao: 'Em cada andar, a primeira poção usada não é gasta.' },
  mochila: { nome: 'Mochila Sem Fim', descricao: 'O grupo leva mais poções da cidade para a torre.' },
  ancora: { nome: 'Âncora da Alma', descricao: 'Na derrota, o grupo não perde ouro, itens nem peças. A experiência ainda se perde.' },
  presa: { nome: 'Presa do Caçador', descricao: `Golpes na fraqueza do inimigo causam mais ${pct(E.presa.danoNaFraqueza)} do dano normal.` },
  sino: { nome: 'Sino do Despertar', descricao: 'Nenhuma emboscada pega o grupo de surpresa: os inimigos não agem primeiro.' },
  punhal: { nome: 'Punhal do Regicida', descricao: `${pct(E.punhal.ataque)} mais Ataque e Magia contra guardiões da escada, grandes chefes e caçadores.` },
};
