import { NOMES, PESO_RARIDADE } from './dados/aventureiros';
import { BAU, EXPLORACAO as X } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import { ANDARES_POR_BIOMA, ENCONTROS, GRANDE_CHEFE } from './dados/encontros';
import { inimigo, xpDoInimigo } from './dados/inimigos';
import { atributosFinais, criarPersonagem, prepararPadrao, repertorio } from './personagem';
import { criarRng, derivarSemente, type Rng } from './rng';
import type {
  Atributo,
  ClasseId,
  EstadoIncursao,
  EventoMapa,
  FichaCombatente,
  Inventario,
  MembroIncursao,
  Personagem,
  Raridade,
} from './types';

export const vivos = (e: EstadoIncursao): MembroIncursao[] => e.grupo.filter((m) => m.pv > 0);

/** No mapa vale o maior atributo entre quem está de pé (GDD §6). */
export function melhorDoGrupo(e: EstadoIncursao, atributo: Atributo): number {
  return Math.max(0, ...vivos(e).map((m) => atributosFinais(m.personagem)[atributo]));
}

/** Utilitária vale se alguém de pé a conhece. */
export function temUtilitaria(e: EstadoIncursao, id: string): boolean {
  return vivos(e).some((m) => repertorio(m.personagem).includes(id));
}

/** Sorteios deste evento, sempre os mesmos na mesma incursão. */
const rngDoEvento = (e: EstadoIncursao, evento: EventoMapa, uso: string): Rng =>
  criarRng(derivarSemente(e.semente, e.andar, evento.id, uso));

export function raioDaTocha(e: EstadoIncursao): number {
  return X.raioTocha + (temUtilitaria(e, 'batedor') ? X.raioBatedor : 0);
}

export function chancePercepcao(e: EstadoIncursao, evento: EventoMapa): number {
  const bonus =
    evento.tipo === 'porta_secreta' && temUtilitaria(e, 'luz_arcana') ? X.bonusLuzArcana : 0;
  const chance = X.percepcaoBase + melhorDoGrupo(e, 'per') * X.percepcaoPorPonto + bonus;
  return Math.min(X.percepcaoMaxima, chance);
}

export function percebe(e: EstadoIncursao, evento: EventoMapa): boolean {
  return rngDoEvento(e, evento, 'percepcao').chance(chancePercepcao(e, evento));
}

/** Chaves dos inimigos do evento. */
export function inimigosDoEvento(e: EstadoIncursao, evento: EventoMapa): string[] {
  if (evento.tipo === 'boss' && e.andar % ANDARES_POR_BIOMA === 0) return GRANDE_CHEFE;
  if (evento.tipo !== 'luta' && evento.tipo !== 'emboscada' && evento.tipo !== 'boss') return [];
  const opcoes = ENCONTROS[evento.tipo].filter((o) => e.andar >= o.de && e.andar <= o.ate);
  const escolhido = rngDoEvento(e, evento, 'encontro').embaralhar(opcoes)[0];
  if (!escolhido) throw new Error(`Sem encontro de ${evento.tipo} para o andar ${e.andar}`);
  return escolhido.inimigos;
}

/** Fichas para o combate, numerando os repetidos. */
export function fichasDosInimigos(chaves: string[], andar: number): FichaCombatente[] {
  const usados = new Map<string, number>();
  return chaves.map((chave) => {
    const n = (usados.get(chave) ?? 0) + 1;
    usados.set(chave, n);
    const repetido = chaves.filter((c) => c === chave).length > 1;
    return inimigo(chave, repetido ? String(n) : '', andar);
  });
}

export const xpDoEncontro = (chaves: string[], andar: number): number =>
  chaves.reduce((total, chave) => total + xpDoInimigo(chave, andar), 0);

export function conteudoDoBau(e: EstadoIncursao, evento: EventoMapa): Inventario {
  const rng = rngDoEvento(e, evento, 'bau');
  const secreto = evento.id.startsWith('bau_secreto');
  const fator =
    (1 + melhorDoGrupo(e, 'sor') * BAU.bonusPorSorte) * (secreto ? BAU.multiplicadorSecreto : 1);
  const item = (chance: number): number =>
    rng.chance(Math.min(BAU.chanceMaxima, chance * fator)) ? 1 : 0;
  const ouro = BAU.ouroBase + BAU.ouroPorAndar * (e.andar - 1);
  return {
    ouro: Math.round(ouro * fator * rng.entre(1 - BAU.ouroVariacao, 1 + BAU.ouroVariacao)),
    pocao_vida: item(BAU.chances.pocao_vida),
    pocao_reviver: item(BAU.chances.pocao_reviver),
    pergaminho_retorno: item(BAU.chances.pergaminho_retorno),
  };
}

export function aventureiroDoEvento(e: EstadoIncursao, evento: EventoMapa): Personagem {
  const rng = rngDoEvento(e, evento, 'aventureiro');
  const [classe] = rng.embaralhar(Object.keys(CLASSES) as ClasseId[]);
  const [nome] = rng.embaralhar(NOMES);
  if (!classe || !nome) throw new Error('Catálogo de aventureiros vazio');
  const semente = derivarSemente(e.semente, e.andar, evento.id);
  return prepararPadrao(
    criarPersonagem({
      id: `aventureiro-${semente}`,
      nome,
      classe,
      raridade: sortearRaridade(rng),
      nivel: e.andar,
      semente,
    }),
  );
}

function sortearRaridade(rng: Rng): Raridade {
  const opcoes = Object.entries(PESO_RARIDADE) as [Raridade, number][];
  let ponto = rng.entre(0, opcoes.reduce((s, [, peso]) => s + peso, 0));
  for (const [raridade, peso] of opcoes) {
    ponto -= peso;
    if (ponto < 0) return raridade;
  }
  return 'comum';
}
