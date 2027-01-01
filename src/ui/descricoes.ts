import { ELIXIRES, EXPLORACAO } from '../engine/dados/balanceamento';
import { biomaDoAndar } from '../engine/dados/biomas';
import { CRIATURAS } from '../engine/dados/criaturas';
import type {
  Atributo,
  AvancadaId,
  Bioma,
  Bonus,
  ClasseId,
  Efeito,
  Elemento,
  Elixir,
  Encantamento,
  Habilidade,
  Item,
  Peca,
  Pocao,
  Raridade,
  RegraAlvo,
} from '../engine/types';

export const NOME_ATRIBUTO: Record<Atributo, string> = {
  pv: 'Vida',
  pm: 'Mana',
  atq: 'Ataque',
  def: 'Defesa',
  atm: 'Magia',
  defm: 'Defesa mágica',
  agi: 'Agilidade',
  per: 'Percepção',
  sor: 'Sorte',
};

export const NOME_RARIDADE: Record<Raridade, string> = {
  comum: 'comum',
  raro: 'raro',
  epico: 'épico',
  lendario: 'lendário',
};

/** Para peças, que são femininas. */
export const NOME_QUALIDADE: Record<Raridade, string> = {
  comum: 'comum',
  raro: 'rara',
  epico: 'épica',
  lendario: 'lendária',
};

export const nomeDaPeca = (p: Peca): string =>
  `${p.nome}${p.melhoria > 0 ? ` +${p.melhoria}` : ''}${p.encantamento ? ' ✦' : ''}`;

export const NOME_ELEMENTO: Record<Elemento, string> = {
  fogo: 'fogo',
  gelo: 'gelo',
  raio: 'raio',
  luz: 'luz',
  veneno: 'veneno',
};

/** "+2,4 de Agilidade" ou "+20% do dano em fogo". */
export const descreverEncantamento = (e: Encantamento): string =>
  e.tipo === 'atributo'
    ? `+${numero(e.valor)} de ${NOME_ATRIBUTO[e.atributo]}`
    : `+${Math.round(e.fracao * 100)}% do dano em ${NOME_ELEMENTO[e.elemento]}`;

export const numero = (x: number): string => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** "+3 de Vida, +0,3 de Defesa". */
export const listarAtributos = (soma: Partial<Record<Atributo, number>>): string =>
  (Object.keys(soma) as Atributo[]).map((a) => `+${numero(soma[a] ?? 0)} de ${NOME_ATRIBUTO[a]}`).join(', ');

export const NOME_ITEM: Record<Item, string> = {
  pocao_vida: 'Poção de vida',
  pocao_reviver: 'Poção de reviver',
  pocao_mana: 'Poção de mana',
  pocao_mista: 'Poção mista',
  elixir_forca: 'Elixir de força',
  elixir_pedra: 'Elixir de pedra',
  elixir_arcano: 'Elixir arcano',
  elixir_espirito: 'Elixir do espírito',
  elixir_vigor: 'Elixir de vigor',
};

/** "+25% de Ataque para o grupo todo, até sair da torre." */
export const efeitoDoElixir = (elixir: Elixir): string => {
  const { atributo, valor } = ELIXIRES[elixir];
  return `+${Math.round(valor * 100)}% de ${NOME_ATRIBUTO[atributo]} para o grupo todo, até sair da torre.`;
};

export const RESUMO_CLASSE: Record<ClasseId, string> = {
  guerreiro: 'Aguenta muito dano e protege quem vem atrás.',
  ladino: 'Rápido e venenoso. Percebe armadilhas e acha mais nos baús.',
  arqueiro: 'Ataca forte, sozinho ou contra o bando inteiro.',
  mago: 'O maior dano do grupo, com a menor vida.',
  clerigo: 'Cura, protege e fortalece os companheiros.',
};

export const RESUMO_AVANCADA: Record<AvancadaId, string> = {
  cavaleiro: 'Aguenta mais do que ninguém e protege o grupo inteiro.',
  berserker: 'Bate muito forte e recupera vida com o dano que causa.',
  assassino: 'Acerta críticos e acaba primeiro com o inimigo mais fraco.',
  explorador: 'Acha mais ouro, itens e segredos. Na luta, rende menos que o Assassino.',
  atirador: 'O maior dano contra um inimigo só.',
  arqueiro_arcano: 'Flechas de fogo, gelo e raio: sempre há uma para o ponto fraco.',
  feiticeiro: 'Fogo, gelo e raio em todos os inimigos de uma vez.',
  bruxo: 'Envenena, enfraquece e suga a vida dos inimigos.',
  sacerdote: 'As curas mais fortes, e levanta quem caiu no meio da luta.',
  monge: 'Põe a magia nos punhos: bate de perto, ainda cura um pouco e fortalece o grupo. Usa arma física.',
  paladino: 'Tanque que cura: a cura vem da vida de quem recebe, não da magia.',
  bardo: 'Canta para o grupo: fortalece, enfraquece os inimigos e devolve mana.',
  domador: 'Luta ao lado de uma fera, que vai na frente e apanha no lugar do grupo.',
  necromante: 'Levanta mortos para proteger o grupo e suga a vida dos inimigos.',
  druida: 'Cura o grupo e prende os inimigos com raízes. O espírito do bosque se sacrifica para levantar quem caiu, uma vez por luta.',
};

/** "Andar 21, Cavernas de Gelo." */
export const nomeDoAndar = (andar: number): string => `Andar ${andar}, ${biomaDoAndar(andar).nome}.`;

/** Para preparar o grupo antes de entrar. */
export function avisoDoBioma({ fraqueza, resistencia }: Bioma): string {
  if (!resistencia) return 'Os inimigos não têm ponto fraco.';
  if (!fraqueza) return `Cada um tem o próprio ponto fraco, e todos resistem a ${resistencia}.`;
  return `A maioria é fraca a ${fraqueza} e resiste a ${resistencia}.`;
}

const ALVO: Record<RegraAlvo, string> = {
  primeiro_inimigo: 'no inimigo da frente',
  todos_inimigos: 'em todos os inimigos',
  inimigo_menor_pv: 'no inimigo com menos vida',
  inimigo_qualquer: 'em qualquer inimigo',
  aliado_menor_pv: 'no aliado mais ferido',
  aliado_menor_pm: 'no aliado com menos mana',
  aliado_caido: 'em quem caiu na luta ou, sem ninguém caído, no aliado mais ferido',
  proprio: 'em si',
  todos_aliados: 'no grupo inteiro',
};

/** "3 h 20 min"; abaixo de uma hora, só os minutos. */
export function horas(ms: number): string {
  const total = Math.max(1, Math.round(ms / 60_000));
  const [h, min] = [Math.floor(total / 60), total % 60];
  return [h > 0 && `${h} h`, min > 0 && `${min} min`].filter(Boolean).join(' ');
}

const pct = (x: number): string => `${Math.round(Math.abs(x) * 100)}%`;
const LISTA = new Intl.ListFormat('pt-BR');
const turnos = (n: number): string => `${n} ${n === 1 ? 'turno' : 'turnos'}`;

const EFEITO_POCAO: Record<Pocao, string> = {
  pocao_vida: `Devolve ${pct(EXPLORACAO.pocaoVida)} da vida de alguém de pé.`,
  pocao_reviver: `Levanta quem caiu, com ${pct(EXPLORACAO.pocaoReviver)} da vida.`,
  pocao_mana: `Devolve ${pct(EXPLORACAO.pocaoMana)} da mana de alguém de pé.`,
  pocao_mista: `Devolve ${pct(EXPLORACAO.pocaoVida)} da vida e ${pct(EXPLORACAO.pocaoMana)} da mana de alguém de pé.`,
};

export const ehElixir = (item: Item): item is Elixir => item in ELIXIRES;

export const efeitoDoItem = (item: Item): string => (ehElixir(item) ? efeitoDoElixir(item) : EFEITO_POCAO[item]);

function descreverEfeito(efeito: Efeito): string {
  switch (efeito.tipo) {
    case 'dano': {
      const { critico, absorve, ignoraDefesa, mana } = efeito;
      const extras = [
        critico && `+${pct(critico)} de chance de crítico`,
        absorve && `${pct(absorve)} do dano volta como vida`,
        ignoraDefesa && `ignora ${pct(ignoraDefesa)} da Defesa`,
        mana && `recupera ${pct(mana)} da mana de quem ataca`,
      ].filter(Boolean);
      const golpe = `${pct(efeito.poder)} de dano ${efeito.natureza === 'fisico' ? 'físico' : 'mágico'}${efeito.elemento ? ` de ${efeito.elemento}` : ''}`;
      return extras.length > 0 ? `${golpe} (${extras.join(', ')})` : golpe;
    }
    case 'reviver':
      return `levanta com ${pct(efeito.fracao)} da vida${efeito.sacrifica ? ', caindo no lugar' : ''}`;
    case 'prender':
      return `${pct(efeito.chance)} de chance de prender, e o preso perde a próxima vez (chefes resistem)`;
    case 'cura':
      return `cura de ${pct(efeito.poder)} da Magia`;
    case 'cura_vida':
      return `cura ${pct(efeito.fracao)} da vida`;
    case 'mana':
      return `devolve ${pct(efeito.fracao)} da mana`;
    case 'modificador':
      return `${efeito.valor >= 0 ? '+' : '−'}${pct(efeito.valor)} de ${NOME_ATRIBUTO[efeito.atributo]}${efeito.emSi ? ' em si' : ''} por ${turnos(efeito.duracao)}`;
    case 'veneno':
      return `veneno de ${pct(efeito.poder)} ${efeito.natureza === 'fisico' ? 'do Ataque' : 'da Magia'} por ${turnos(efeito.duracao)}`;
    case 'ferida':
      return `fere: a cura recebida cai ${pct(efeito.corte)} por ${turnos(efeito.duracao)}`;
    case 'fulminar':
      return 'mata na hora';
    case 'invocar': {
      const { nome, frente } = CRIATURAS[efeito.criatura];
      return `chama ${nome}, que luta ${frente ? 'na frente do grupo' : 'atrás do grupo'} e cresce com quem a chama; com ela de pé, recupera a vida dela`;
    }
  }
}

const BONUS: Record<Bonus, (valor: string) => string> = {
  dano_recebido: (v) => `Recebe ${v} menos dano.`,
  absorcao: (v) => `${v} de todo dano que causa volta como vida.`,
  dano_critico: (v) => `Acertos críticos causam mais ${v} de dano.`,
  dano_na_fraqueza: (v) => `Acertar o ponto fraco causa mais ${v} de dano.`,
  cura: (v) => `Suas curas são ${v} mais fortes.`,
  invocacao: (v) => `Suas criaturas ficam ${v} mais fortes.`,
};

/** Texto do efeito, gerado dos dados: mudar o balanceamento muda a descrição. */
export function descrever(h: Habilidade): string {
  if (h.tipo === 'utilitaria') return h.descricao;
  if (h.tipo === 'ativa') {
    const textos = h.efeitos.map(descreverEfeito);
    const unicos = [...new Set(textos)].map((t) => {
      const vezes = textos.filter((x) => x === t).length;
      return vezes > 1 ? `${vezes} golpes de ${t}` : t;
    });
    const frase = `${LISTA.format(unicos)} ${ALVO[h.alvo]}.`;
    return frase.charAt(0).toUpperCase() + frase.slice(1);
  }
  switch (h.efeito.tipo) {
    case 'atributo':
      return `+${pct(h.efeito.valor)} de ${NOME_ATRIBUTO[h.efeito.atributo]}.`;
    case 'bonus':
      return BONUS[h.efeito.em](pct(h.efeito.valor));
    case 'converte_dano':
      return h.efeito.para === 'magico'
        ? 'Seus golpes viram mágicos: não são esquivados e enfrentam a Defesa mágica.'
        : 'Suas magias viram golpes físicos: enfrentam a Defesa comum.';
    case 'ao_acertar':
      return `${pct(h.efeito.chance)} de chance, ao acertar, de ${descreverEfeito(h.efeito.efeito)}.`;
  }
}
