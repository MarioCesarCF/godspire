import { biomaDoAndar } from '../engine/dados/biomas';
import type { Atributo, Bioma, ClasseId, Efeito, Habilidade, Item, Peca, Raridade, RegraAlvo } from '../engine/types';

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

export const nomeDaPeca = (p: Peca): string => (p.melhoria > 0 ? `${p.nome} +${p.melhoria}` : p.nome);

export const numero = (x: number): string => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** "+3 de Vida, +0,3 de Defesa". */
export const listarAtributos = (soma: Partial<Record<Atributo, number>>): string =>
  (Object.keys(soma) as Atributo[]).map((a) => `+${numero(soma[a] ?? 0)} de ${NOME_ATRIBUTO[a]}`).join(', ');

export const NOME_ITEM: Record<Item, string> = {
  pocao_vida: 'Poção de vida',
  pocao_reviver: 'Poção de reviver',
  pergaminho_retorno: 'Pergaminho de retorno',
};

export const RESUMO_CLASSE: Record<ClasseId, string> = {
  guerreiro: 'Aguenta muito dano e protege quem vem atrás.',
  ladino: 'Rápido e venenoso. Percebe armadilhas e acha mais nos baús.',
  arqueiro: 'Ataca forte, sozinho ou contra o bando inteiro.',
  mago: 'O maior dano do grupo, com a menor vida.',
  clerigo: 'Cura, protege e fortalece os companheiros.',
};

/** "Andar 21, Cavernas de Gelo." */
export const nomeDoAndar = (andar: number): string => `Andar ${andar}, ${biomaDoAndar(andar).nome}.`;

/** Para preparar o grupo antes de entrar. */
export function avisoDoBioma({ fraqueza, resistencia }: Bioma): string {
  if (!fraqueza || !resistencia) return 'Os inimigos não têm ponto fraco.';
  return `A maioria é fraca a ${fraqueza} e resiste a ${resistencia}.`;
}

const ALVO: Record<RegraAlvo, string> = {
  primeiro_inimigo: 'no inimigo da frente',
  todos_inimigos: 'em todos os inimigos',
  aliado_menor_pv: 'no aliado mais ferido',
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
const turnos = (n: number): string => `${n} ${n === 1 ? 'turno' : 'turnos'}`;

function descreverEfeito(efeito: Efeito): string {
  switch (efeito.tipo) {
    case 'dano':
      return `${pct(efeito.poder)} de dano ${efeito.natureza === 'fisico' ? 'físico' : 'mágico'}${efeito.elemento ? ` de ${efeito.elemento}` : ''}`;
    case 'cura':
      return `cura de ${pct(efeito.poder)} da Magia`;
    case 'modificador':
      return `${efeito.valor >= 0 ? '+' : '−'}${pct(efeito.valor)} de ${NOME_ATRIBUTO[efeito.atributo]} por ${turnos(efeito.duracao)}`;
    case 'veneno':
      return `veneno de ${pct(efeito.poder)} do Ataque por ${turnos(efeito.duracao)}`;
  }
}

/** Texto do efeito, gerado dos dados: mudar o balanceamento muda a descrição. */
export function descrever(h: Habilidade): string {
  if (h.tipo === 'utilitaria') return h.descricao;
  if (h.tipo === 'ativa') {
    const textos = h.efeitos.map(descreverEfeito);
    const unicos = [...new Set(textos)].map((t) => {
      const vezes = textos.filter((x) => x === t).length;
      return vezes > 1 ? `${vezes} golpes de ${t}` : t;
    });
    const frase = `${unicos.join(' e ')} ${ALVO[h.alvo]}.`;
    return frase.charAt(0).toUpperCase() + frase.slice(1);
  }
  switch (h.efeito.tipo) {
    case 'atributo':
      return `+${pct(h.efeito.valor)} de ${NOME_ATRIBUTO[h.efeito.atributo]}.`;
    case 'converte_dano':
      return h.efeito.para === 'magico'
        ? 'Seus golpes viram mágicos: não são esquivados e enfrentam a Defesa mágica.'
        : 'Suas magias viram golpes físicos: enfrentam a Defesa comum.';
    case 'ao_acertar':
      return `${pct(h.efeito.chance)} de chance, ao acertar, de ${descreverEfeito(h.efeito.efeito)}.`;
  }
}
