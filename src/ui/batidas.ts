import { HABILIDADES } from '../engine/dados/habilidades';
import { formatarEvento } from '../engine/log';
import type { Elemento, EventoCombate, Reacao, ResultadoCombate } from '../engine/types';
import type { Momento } from './reproducao';
import type { NomeEfeito } from './sons';

/** O ritmo da luta, em ms, na velocidade 1×. */
export const TEMPOS = {
  /** Antes da primeira batida. */
  abertura: 600,
  /** Quem age se prepara; depois disso o golpe chega e as barras mudam. */
  preparo: 250,
  impacto: 450,
  /** A mais para cada golpe repetido no mesmo alvo. */
  golpeRepetido: 150,
  queda: 300,
  veneno: 250,
  vezPerdida: 250,
} as const;

/** Um número (ou "Esquivou") sobre o alvo; vários no mesmo alvo aparecem em sequência. */
export interface Golpe {
  efeito: 'dano' | 'cura' | 'esquiva';
  valor: number | null;
  critico: boolean;
  elemento: Elemento | null;
  reacao: Reacao | null;
}

export interface Alvo {
  id: string;
  golpes: Golpe[];
  /** Morto de uma vez, sem número de dano. */
  fulminado: boolean;
  /** Foi atacado: é até ele que vai o projétil ou o corte. */
  atacado: boolean;
  /** Recebeu algo bom que não tem número: mana, vida nova, melhoria. */
  brilho: boolean;
  caiu: boolean;
}

/** O que a tela mostra de uma vez: uma ação com tudo o que ela causou, ou o que acontece fora das ações. */
export interface Batida {
  tipo: 'acao' | 'veneno' | 'vez_perdida' | 'fim';
  linha: string;
  /** Posição do último momento dela: dali saem as barras, os efeitos ativos e o log até aqui. */
  ultimo: number;
  ator: string | null;
  alvos: Alvo[];
  /** Como o golpe chega; nulo quando ninguém é atacado. */
  forma: 'corpo' | 'flecha' | 'magia' | null;
  /** Do projétil; cada golpe tem o seu, porque uma habilidade pode misturar vários. */
  elemento: Elemento | null;
  som: { preparo: NomeEfeito | null; impacto: NomeEfeito[] };
  /** Do começo da batida até o impacto. */
  preparo: number;
  /** Da batida inteira, com o preparo. */
  duracao: number;
}

const TIPO: Partial<Record<EventoCombate['tipo'], Batida['tipo']>> = {
  acao: 'acao',
  dano_veneno: 'veneno',
  perdeu_vez: 'vez_perdida',
  fim: 'fim',
};

/** `momentos` é o de `reproduzir(r)`: um por evento do log. `ehArqueiro` diz de quem os golpes físicos saem como flecha. */
export function agruparEmBatidas(
  r: ResultadoCombate,
  momentos: Momento[],
  ehArqueiro: (id: string) => boolean,
): Batida[] {
  const grupos: { tipo: Batida['tipo']; eventos: EventoCombate[]; momentos: Momento[]; ultimo: number }[] = [];
  r.log.forEach((e, i) => {
    const momento = momentos[i];
    if (!momento) return;
    const tipo = TIPO[e.tipo];
    const anterior = grupos.at(-1);
    // O que as armadilhas deixaram já está no grupo quando a luta abre: não é uma batida.
    if (!anterior && !tipo) return;
    // Os venenos da vítima saem um atrás do outro, antes da vez dela.
    const mesmoVeneno = e.tipo === 'dano_veneno' && anterior?.tipo === 'veneno' && anterior.momentos[0]?.alvo === e.alvo;
    if (anterior && (!tipo || mesmoVeneno)) {
      anterior.eventos.push(e);
      anterior.momentos.push(momento);
      anterior.ultimo = i;
    } else {
      grupos.push({ tipo: tipo ?? 'acao', eventos: [e], momentos: [momento], ultimo: i });
    }
  });

  const nome = (id: string): string => r.combatentes.find((c) => c.id === id)?.nome ?? id;
  return grupos.map(({ tipo, eventos, momentos: ms, ultimo }) => {
    const ator = ms[0]?.ator ?? null;
    const alvos = alvosDe(eventos, ms, ator);
    const preparo = tipo === 'acao' ? TEMPOS.preparo : 0;
    return {
      tipo,
      linha: (tipo === 'veneno' && linhaDoVeneno(eventos, nome)) || (ms[0]?.linha ?? ''),
      ultimo,
      ator,
      alvos,
      ...golpeDe(eventos[0], alvos, ehArqueiro),
      som: sonsDe(tipo, eventos, ms),
      preparo,
      duracao: preparo + depoisDoPreparo(tipo, alvos),
    };
  });
}

function alvosDe(eventos: EventoCombate[], momentos: Momento[], ator: string | null): Alvo[] {
  const alvos = new Map<string, Alvo>();
  eventos.forEach((e, i) => {
    const m = momentos[i];
    if (!m || e.tipo === 'acao' || e.tipo === 'fim') return;
    const alvo = alvos.get(e.alvo) ?? { id: e.alvo, golpes: [], fulminado: false, atacado: false, brilho: false, caiu: false };
    alvos.set(e.alvo, alvo);
    if (e.tipo === 'fulminou') alvo.fulminado = true;
    if (e.tipo === 'dano' || e.tipo === 'esquiva' || e.tipo === 'veneno' || e.tipo === 'fulminou') alvo.atacado = true;
    if (e.tipo === 'mana' || e.tipo === 'reviveu' || e.tipo === 'invocou' || (e.tipo === 'modificador' && e.valor > 0)) {
      alvo.brilho = true;
    }
    if (e.tipo === 'queda') alvo.caiu = true;
    if (e.tipo !== 'dano' && e.tipo !== 'dano_veneno' && e.tipo !== 'cura' && e.tipo !== 'esquiva') return;
    // Um número só para os venenos da vítima e para a vida que o atacante absorve de cada golpe.
    const soma = e.tipo === 'dano_veneno' || (e.tipo === 'cura' && e.alvo === ator);
    const primeiro = alvo.golpes[0];
    if (soma && primeiro) {
      primeiro.valor = (primeiro.valor ?? 0) + e.valor;
    } else {
      const efeito = e.tipo === 'dano_veneno' ? 'dano' : e.tipo;
      alvo.golpes.push({ efeito, valor: m.valor, critico: m.critico, elemento: m.elemento, reacao: m.reacao });
    }
  });
  return [...alvos.values()];
}

/** Golpes de inimigo que são fogo ou luz só no nome: ganham o desenho, sem o elemento, que mudaria o dano. */
const SO_DESENHO: Partial<Record<string, Elemento>> = {
  labareda: 'fogo',
  sopro_de_fogo: 'fogo',
  chuva_infernal: 'fogo',
  fogo_sagrado: 'fogo',
  chamas_negras: 'fogo',
  chama_profana: 'fogo',
  luz_cortante: 'luz',
};

function golpeDe(
  e: EventoCombate | undefined,
  alvos: Alvo[],
  ehArqueiro: (id: string) => boolean,
): Pick<Batida, 'forma' | 'elemento'> {
  const h = e?.tipo === 'acao' ? HABILIDADES[e.habilidade] : undefined;
  if (e?.tipo !== 'acao' || h?.tipo !== 'ativa' || !alvos.some((a) => a.atacado)) return { forma: null, elemento: null };
  for (const x of h.efeitos) {
    if (x.tipo === 'fulminar') return { forma: 'magia', elemento: 'luz' };
    if (x.tipo !== 'dano' && x.tipo !== 'veneno') continue;
    const forma = x.natureza === 'magico' ? 'magia' : ehArqueiro(e.ator) ? 'flecha' : 'corpo';
    return { forma, elemento: x.tipo === 'veneno' ? 'veneno' : (x.elemento ?? SO_DESENHO[e.habilidade] ?? null) };
  }
  return { forma: null, elemento: null };
}

/** No impacto soa um golpe só, senão a área vira barulho: o crítico antes de todos e a esquiva por último. */
function sonsDe(tipo: Batida['tipo'], eventos: EventoCombate[], momentos: Momento[]): Batida['som'] {
  const preparo = tipo === 'acao' ? (momentos[0]?.som ?? null) : null;
  const sons = momentos.slice(tipo === 'acao' ? 1 : 0).flatMap((m) => m.som ?? []);
  const golpe =
    sons.find((s) => s === 'critico') ?? sons.find((s) => s !== 'esquiva' && s !== 'queda') ?? sons.find((s) => s === 'esquiva');
  return { preparo, impacto: [...(golpe ? [golpe] : []), ...(eventos.some((e) => e.tipo === 'queda') ? (['queda'] as const) : [])] };
}

function depoisDoPreparo(tipo: Batida['tipo'], alvos: Alvo[]): number {
  if (tipo === 'fim') return 0;
  const quedas = TEMPOS.queda * alvos.filter((a) => a.caiu).length;
  if (tipo === 'veneno') return TEMPOS.veneno + quedas;
  if (tipo === 'vez_perdida') return TEMPOS.vezPerdida;
  const golpes = Math.max(1, ...alvos.map((a) => a.golpes.length));
  return TEMPOS.impacto + TEMPOS.golpeRepetido * (golpes - 1) + quedas;
}

function linhaDoVeneno(eventos: EventoCombate[], nome: (id: string) => string): string | null {
  const venenos = eventos.filter((e) => e.tipo === 'dano_veneno');
  const ultimo = venenos.at(-1);
  if (!ultimo) return null;
  return formatarEvento({ ...ultimo, valor: venenos.reduce((soma, e) => soma + e.valor, 0) }, nome);
}
