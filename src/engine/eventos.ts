import { sortearAventureiro } from './aventureiros';
import { BAU, DESARME, ELIXIRES, INVASORES, INVENTARIO_VAZIO, EXPLORACAO as X } from './dados/balanceamento';
import { biomaDoAndar, ehAndarDeGrandeChefe } from './dados/biomas';
import { BANDOS_DE_CACA, ENCONTROS } from './dados/encontros';
import { EQUIPAMENTO } from './dados/equipamento';
import { inimigo, xpDoInimigo } from './dados/inimigos';
import { sortearPeca } from './equipamento';
import { origemDosInvasores } from './invasores';
import { atributosFinais, repertorio } from './personagem';
import { criarRng, derivarSemente, sortear, type Rng } from './rng';
import type {
  Atributo,
  Atributos,
  Elixir,
  EstadoIncursao,
  EventoMapa,
  FichaCombatente,
  Inventario,
  MembroIncursao,
  Peca,
  Personagem,
} from './types';

export const vivos = (e: EstadoIncursao): MembroIncursao[] => e.grupo.filter((m) => m.pv > 0);

/** No mapa vale o maior atributo entre quem está de pé (GDD §6). */
export function melhorDoGrupo(e: EstadoIncursao, atributo: Atributo): number {
  return Math.max(0, ...vivos(e).map((m) => atributosFinais(m.personagem)[atributo]));
}

/** Atributos de quem está na torre, já com os elixires bebidos. */
export function atributosNaTorre(e: Pick<EstadoIncursao, 'buffs'>, p: Personagem): Atributos {
  const atributos = atributosFinais(p);
  for (const elixir of e.buffs) {
    const { atributo, valor } = ELIXIRES[elixir];
    atributos[atributo] = Math.round(atributos[atributo] * (1 + valor));
  }
  return atributos;
}

/** Utilitária vale se alguém de pé a conhece. */
export function temUtilitaria(e: EstadoIncursao, id: string): boolean {
  return vivos(e).some((m) => repertorio(m.personagem).includes(id));
}

/** Sorteios deste evento, sempre os mesmos na mesma incursão. */
const rngDoEvento = (e: EstadoIncursao, evento: EventoMapa, uso: string): Rng =>
  criarRng(derivarSemente(e.semente, e.andar, evento.id, uso));

export function raioDaTocha(e: EstadoIncursao): number {
  return (
    (X.raioTocha + (temUtilitaria(e, 'batedor') ? X.raioBatedor : 0)) *
    (temUtilitaria(e, 'olhos_de_lince') ? X.multiplicadorOlhosDeLince : 1)
  );
}

export function chancePercepcao(e: EstadoIncursao, evento: EventoMapa): number {
  if (temUtilitaria(e, 'olhos_de_lince')) return 1;
  const bonus =
    evento.tipo === 'porta_secreta' && temUtilitaria(e, 'luz_arcana') ? X.bonusLuzArcana : 0;
  const chance = X.percepcaoBase + melhorDoGrupo(e, 'per') * X.percepcaoPorPonto + bonus;
  const { desde, maxima } = X.percepcaoDeEmboscada;
  return Math.min(evento.tipo === 'emboscada' && e.andar >= desde ? maxima : X.percepcaoMaxima, chance);
}

export function percebe(e: EstadoIncursao, evento: EventoMapa): boolean {
  return rngDoEvento(e, evento, 'percepcao').chance(chancePercepcao(e, evento));
}

/** Chance de um personagem desarmar uma armadilha neste andar. */
export function chanceDeDesarmar(andar: number, p: Personagem): number {
  const { pesoDaSorte, esperada, base, porForca, ladino, minima, maxima } = DESARME;
  const { agi, sor } = atributosFinais(p);
  const forca = (agi + sor * pesoDaSorte) / (esperada.inicial + esperada.porAndar * (andar - 1));
  const chance = base + porForca * (forca - 1) + (p.classe === 'ladino' ? ladino : 0);
  return Math.min(maxima, Math.max(minima, chance));
}

/** Quem tenta desarmar: o de pé com a maior chance. */
export function quemDesarma(e: EstadoIncursao): { personagem: Personagem; chance: number } | undefined {
  return vivos(e)
    .map(({ personagem }) => ({ personagem, chance: chanceDeDesarmar(e.andar, personagem) }))
    .reduce<{ personagem: Personagem; chance: number } | undefined>((melhor, x) => (melhor && melhor.chance >= x.chance ? melhor : x), undefined);
}

export const conseguiuDesarmar = (e: EstadoIncursao, evento: EventoMapa, chance: number): boolean =>
  rngDoEvento(e, evento, 'desarme').chance(chance);

const ehGrandeChefe = (e: EstadoIncursao, evento: EventoMapa): boolean =>
  evento.tipo === 'boss' && ehAndarDeGrandeChefe(e.andar);

/** O andar que dá o nível dos inimigos do evento: o dos invasores é o de onde eles vieram. */
export const andarDosInimigos = (e: EstadoIncursao, evento: EventoMapa): number =>
  (evento.tipo === 'invasores' && origemDosInvasores(e.andar)) || e.andar;

export const ehReflexo = (e: EstadoIncursao, evento: EventoMapa): boolean =>
  evento.tipo === 'invasores' && origemDosInvasores(e.andar) === null;

/** Chaves dos inimigos do evento; o Reflexo não tem, porque sai do próprio grupo. */
export function inimigosDoEvento(e: EstadoIncursao, evento: EventoMapa): string[] {
  if (ehReflexo(e, evento)) return [];
  const andar = andarDosInimigos(e, evento);
  const bioma = biomaDoAndar(andar);
  if (ehGrandeChefe(e, evento)) return bioma.grandeChefe;
  if (evento.tipo === 'invasores') return sortear(rngDoEvento(e, evento, 'encontro'), BANDOS_DE_CACA[bioma.id] ?? []);
  if (evento.tipo !== 'luta' && evento.tipo !== 'emboscada' && evento.tipo !== 'boss') return [];
  const opcoes = ENCONTROS[bioma.id][evento.tipo].filter((o) => andar >= o.de && andar <= o.ate);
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

/** O Reflexo vale o que vale o guardião da escada. */
export function xpDosInimigos(e: EstadoIncursao, evento: EventoMapa): number {
  const andar = andarDosInimigos(e, evento);
  const chaves = ehReflexo(e, evento)
    ? (ENCONTROS[biomaDoAndar(andar).id].boss[0]?.inimigos ?? [])
    : inimigosDoEvento(e, evento);
  return xpDoEncontro(chaves, andar);
}

/** O que os invasores deixam: peça do nível de onde vieram. */
export const pecaDosInvasores = (e: EstadoIncursao, evento: EventoMapa): Peca =>
  sortearPeca(derivarSemente(e.semente, e.andar, evento.id, 'peca'), andarDosInimigos(e, evento), INVASORES.minimoPeca);

const ehBauSecreto = (evento: EventoMapa): boolean => evento.id.startsWith('bau_secreto');

export function conteudoDoBau(e: EstadoIncursao, evento: EventoMapa): Inventario {
  const rng = rngDoEvento(e, evento, 'bau');
  const fator =
    (1 + melhorDoGrupo(e, 'sor') * BAU.bonusPorSorte) *
    (ehBauSecreto(evento) ? BAU.multiplicadorSecreto : 1) *
    (temUtilitaria(e, 'faro_de_tesouro') ? BAU.multiplicadorFaro : 1);
  const item = (chance: number): number =>
    rng.chance(Math.min(BAU.chanceMaxima, chance * fator)) ? 1 : 0;
  const ouro = BAU.ouroBase + BAU.ouroPorAndar * (e.andar - 1);
  const conteudo: Inventario = {
    ...INVENTARIO_VAZIO,
    ouro: Math.round(ouro * fator * rng.entre(1 - BAU.ouroVariacao, 1 + BAU.ouroVariacao)),
    pocao_vida: item(BAU.chances.pocao_vida),
    pocao_reviver: item(BAU.chances.pocao_reviver),
    pocao_mana: item(BAU.chances.pocao_mana),
    pocao_mista: item(BAU.chances.pocao_mista),
  };
  if (item(BAU.chanceElixir)) conteudo[sortear(rng, Object.keys(ELIXIRES) as Elixir[])] += 1;
  return conteudo;
}

/** Peça do baú, com sorteio próprio: o resto do conteúdo não depende dela. */
export function pecaDoBau(e: EstadoIncursao, evento: EventoMapa): Peca | null {
  const chance = EQUIPAMENTO.chanceBau * (ehBauSecreto(evento) ? BAU.multiplicadorSecreto : 1);
  if (!rngDoEvento(e, evento, 'tem_peca').chance(chance)) return null;
  return sortearPeca(derivarSemente(e.semente, e.andar, evento.id, 'peca'), e.andar);
}

/** O grande chefe do bioma sempre deixa uma peça boa. */
export const pecaDoBoss = (e: EstadoIncursao, evento: EventoMapa): Peca | null =>
  ehGrandeChefe(e, evento)
    ? sortearPeca(
        derivarSemente(e.semente, e.andar, evento.id, 'peca'),
        e.andar,
        EQUIPAMENTO.minimoGrandeChefe,
      )
    : null;

export const aventureiroDoEvento = (e: EstadoIncursao, evento: EventoMapa): Personagem =>
  sortearAventureiro(
    derivarSemente(e.semente, e.andar, evento.id),
    e.andar,
    e.grupo.map((m) => m.personagem.nome),
  );
