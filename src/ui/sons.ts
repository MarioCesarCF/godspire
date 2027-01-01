import { HABILIDADES } from '../engine/dados/habilidades';
import { ehPerigo } from '../engine/exploracao';
import type { Acontecimento, ArmadilhaId, Efeito, EventoCombate, RegraAlvo } from '../engine/types';

/** Cada efeito com seus arquivos em `som/efeitos`; com mais de um, eles se revezam. */
export const EFEITOS = {
  toque: ['toque'],
  moedas: ['moedas'],
  equipar: ['equipar'],
  passos: ['passos'],
  passo: ['passo0', 'passo1', 'passo2', 'passo3'],
  esbarrao: ['esbarrao'],
  rosnado: ['rosnado'],
  alerta: ['alerta'],
  porta_secreta: ['porta_secreta'],
  bau: ['bau'],
  peca: ['peca'],
  armadilha: ['armadilha'],
  desarme: ['desarme'],
  pocao: ['pocao'],
  descanso: ['descanso'],
  pergaminho: ['pergaminho'],
  chave: ['chave'],
  nivel: ['nivel'],
  ataque: ['ataque0', 'ataque1'],
  golpe: ['golpe0', 'golpe1', 'golpe2'],
  critico: ['critico'],
  esquiva: ['esquiva'],
  magia: ['magia'],
  bencao: ['bencao'],
  impacto: ['impacto'],
  fogo: ['fogo'],
  cura: ['cura'],
  veneno: ['veneno'],
  queda: ['queda'],
  vitoria: ['vitoria'],
  derrota: ['derrota'],
} as const;
export type NomeEfeito = keyof typeof EFEITOS;

/** Cada música com suas faixas em `som/musicas`; com mais de uma, elas se revezam. */
export const MUSICAS = {
  cidade: ['cidade0', 'cidade1', 'cidade2', 'cidade3', 'cidade4'],
  torre: ['torre'],
  luta: ['luta'],
  chefe: ['chefe'],
  cacada: ['cacada'],
} as const;
export type NomeMusica = keyof typeof MUSICAS;

/** Quanto toca cada faixa antes de passar à próxima. */
export const FAIXA_MS = 5 * 60_000;

/** Pelo relógio: quem abre o jogo por pouco tempo também ouve faixas diferentes. */
export function faixaDaVez(nome: NomeMusica, agora: number): string {
  const faixas = MUSICAS[nome];
  return faixas[Math.floor(agora / FAIXA_MS) % faixas.length] ?? faixas[0];
}

/** Quando o golpe chega; na pisada, todas fazem o mesmo estalo. */
export const SOM_DO_GOLPE: Record<ArmadilhaId, NomeEfeito> = {
  espinhos: 'golpe',
  veneno: 'veneno',
  gelo: 'magia',
  pedra: 'queda',
  alarme: 'alerta',
  jato: 'fogo',
  dreno: 'magia',
  alcapao: 'queda',
};

function somDoAcontecimento(a: Acontecimento): NomeEfeito | null {
  switch (a.tipo) {
    case 'revelou':
      if (a.evento.tipo === 'porta_secreta') return 'porta_secreta';
      return ehPerigo(a.evento) ? 'alerta' : null;
    case 'invasao':
      return 'alerta';
    // `subiu_nivel` não soa aqui: o som do nível toca com o aviso, no fim da luta.
    case 'recuperou':
      return a.pv === 1 ? 'descanso' : null;
    case 'armadilha':
      return 'armadilha';
    case 'armadilha_desarmada':
      return 'desarme';
    case 'bau':
      return 'bau';
    case 'achou_reliquia':
      return 'nivel';
    case 'achou_peca':
      return 'peca';
    case 'usou_pocao':
    case 'usou_elixir':
      return 'pocao';
    case 'teletransportou':
      return 'pergaminho';
    case 'chave':
      return 'chave';
    case 'subiu_andar':
      return 'passos';
    // A derrota já tocou no fim da luta.
    case 'fim':
      return { saiu: 'pergaminho', venceu: 'vitoria', derrotado: null }[a.situacao] as NomeEfeito | null;
    default:
      return null;
  }
}

/** Na ordem em que aconteceram, sem repetir: três que sobem de nível tocam uma vez. */
export function sonsDosAcontecimentos(as: Acontecimento[]): NomeEfeito[] {
  const sons = new Set(as.flatMap((a) => somDoAcontecimento(a) ?? []));
  // Só se desarma o que se acabou de achar: o alerta sobra.
  if (sons.has('desarme')) sons.delete('alerta');
  return [...sons];
}

/** O som deles vem com o efeito: um a mais na abertura tocaria duas vezes. */
const CURAM: Efeito['tipo'][] = ['cura', 'cura_vida', 'mana'];
const DO_PROPRIO_LADO: RegraAlvo[] = ['proprio', 'todos_aliados', 'aliado_menor_pv', 'aliado_menor_pm', 'aliado_caido'];

/** `habilidade` é a da última ação: diz com o que o alvo foi atingido. */
export function somDoCombate(e: EventoCombate, habilidade: string | null): NomeEfeito | null {
  const h = habilidade ? HABILIDADES[habilidade] : undefined;
  const golpe = h?.tipo === 'ativa' ? h.efeitos.find((x) => x.tipo === 'dano') : undefined;
  switch (e.tipo) {
    case 'acao':
      // Quem só ajuda o próprio lado não abre com o som de um ataque.
      if (h?.tipo === 'ativa' && DO_PROPRIO_LADO.includes(h.alvo)) return CURAM.some((c) => h.efeitos.some((x) => x.tipo === c)) ? null : 'bencao';
      return golpe?.natureza === 'fisico' ? 'ataque' : 'magia';
    case 'dano':
      if (e.critico) return 'critico';
      if (golpe?.natureza !== 'magico') return 'golpe';
      return golpe.elemento === 'fogo' ? 'fogo' : 'impacto';
    case 'fulminou':
      return 'critico';
    case 'esquiva':
    case 'cura':
    case 'veneno':
    case 'queda':
      return e.tipo;
    case 'reviveu':
    case 'invocou':
      return 'pocao';
    case 'mana':
      // A mana que volta com um golpe não abafa o golpe.
      return golpe ? null : 'cura';
    case 'dano_veneno':
      return 'veneno';
    case 'modificador':
    case 'ferida':
    case 'preso':
    case 'perdeu_vez':
      return null;
    case 'fim':
      return { aliado: 'vitoria', inimigo: 'derrota', empate: null }[e.vencedor] as NomeEfeito | null;
  }
}
