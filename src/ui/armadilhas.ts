/** O que as duas visões mostram das armadilhas: a marca de cada uma no andar e o golpe de quem pisou. */
import { ARMADILHAS } from '../engine/dados/balanceamento';
import { armadilhasUsadas, eventosVisiveis, ritmoDoJato } from '../engine/exploracao';
import { casasDoEvento, distancia, paredeDaArmadilha } from '../engine/mapa';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Ponto } from '../engine/types';
import { TEMPOS } from './transicao';

export interface MarcaDeArmadilha {
  id: string;
  em: Ponto;
  qual: ArmadilhaId;
  /** Percebida, já pisada ou desarmada. */
  estado: 'ativa' | 'acionada' | 'quebrada';
  /** A casa em que o evento está: numa passagem larga há uma marca em cada casa, todas da mesma armadilha. */
  dona: Ponto;
  /** De onde os espinhos ou o fogo saem; sem ela, os espinhos saem do chão. */
  parede?: Ponto;
  /** De que lado vem a chama do jato: da parede ou, no meio de uma passagem larga, da casa ao lado. */
  chamaDe?: Ponto;
}

const tipoDe = (ev: EventoMapa): ArmadilhaId => ev.armadilha ?? 'espinhos';

/** O desenho pergunta a cada quadro, e a cena só muda quando alguém age. */
const prontas = new WeakMap<EstadoIncursao, MarcaDeArmadilha[]>();

export function marcasDeArmadilha(cena: EstadoIncursao): MarcaDeArmadilha[] {
  const guardadas = prontas.get(cena);
  if (guardadas) return guardadas;
  const marcas = (ev: EventoMapa, estado: MarcaDeArmadilha['estado']): MarcaDeArmadilha[] => {
    const qual = tipoDe(ev);
    const casas = casasDoEvento(ev);
    return casas.map((em) => {
      const parede = qual === 'espinhos' || qual === 'jato' ? paredeDaArmadilha(cena.mapa, em) : undefined;
      const chamaDe = qual === 'jato' ? (parede ?? casas.find((c) => distancia(c, em) === 1)) : undefined;
      return { id: ev.id, em, dona: ev.posicao, qual, estado, ...(parede && { parede }), ...(chamaDe && { chamaDe }) };
    });
  };
  const todas = [
    ...eventosVisiveis(cena).filter((ev) => ev.tipo === 'armadilha').flatMap((ev) => marcas(ev, 'ativa')),
    ...armadilhasUsadas(cena).flatMap(({ evento, desarmada }) => marcas(evento, desarmada ? 'quebrada' : 'acionada')),
  ];
  prontas.set(cena, todas);
  return todas;
}

export const desenhoDoBotao = ({ qual, estado }: MarcaDeArmadilha): string => {
  if (qual === 'alcapao') return `objetos/alcapao_${estado === 'ativa' ? 'aberto' : 'tampado'}`;
  return `objetos/botao_${estado === 'ativa' ? qual : estado === 'acionada' ? 'acionado' : 'quebrado'}`;
};

/** O jato avisa com uma chama pequena na boca, este tempo antes de acender. */
const AVISO_DO_JATO_MS = 500;
/** O tamanho da chama do jato que está em `em` (a `dona` da marca), de 0 a 1, quando o relógio do andar marca `hora`. */
export function chamaDoJato(em: Ponto, hora: number): number {
  const { aceso, falta } = ritmoDoJato(em, hora);
  if (!aceso) return falta < AVISO_DO_JATO_MS ? 0.25 : 0;
  // Cresce e encolhe depressa: enquanto queima, já se vê grande.
  return Math.min(1, 0.6 + (ARMADILHAS.jato.acesoMs - falta) / 200, 0.6 + falta / 200);
}

/** A um passo de uma pedra que ninguém percebeu, cai poeira do teto. */
export function poeiraDoTeto(cena: EstadoIncursao): Ponto | undefined {
  return cena.mapa.eventos
    .filter((ev) => ev.tipo === 'armadilha' && tipoDe(ev) === 'pedra' && !cena.conhecidos.includes(ev.id) && !cena.resolvidos.includes(ev.id))
    .flatMap(casasDoEvento)
    .find((p) => distancia(p, cena.posicao) === 1);
}

/** Em ms, depois da pisada: quando o golpe chega e quando o grupo volta a andar. Antes dele, o grupo já se virou. */
export const GOLPE_DA_ARMADILHA: Record<ArmadilhaId, { impacto: number; fim: number }> = {
  espinhos: { impacto: 340, fim: 1000 },
  veneno: { impacto: 150, fim: 700 },
  gelo: { impacto: 150, fim: 600 },
  pedra: { impacto: 480, fim: 1600 },
  alarme: { impacto: 150, fim: 700 },
  // Curto: dá tempo de sair da casa antes de ele acender de novo.
  jato: { impacto: 60, fim: 450 },
  dreno: { impacto: 150, fim: 700 },
  // O baque no andar de baixo, quando o poço acaba; depois o grupo se levanta.
  alcapao: { impacto: TEMPOS.parada.queda, fim: TEMPOS.parada.queda + 700 },
};

/** Quanto dos espinhos fica fora da parede depois do golpe. */
export const RESTO_DOS_ESPINHOS = 0.35;

const trecho = (t: number, de: number, ate: number): number => Math.min(1, Math.max(0, (t - de) / (ate - de)));

/** Quanto os espinhos saíram, de 0 a 1. */
export function saidaDosEspinhos(ms: number): number {
  const { impacto, fim } = GOLPE_DA_ARMADILHA.espinhos;
  if (ms < impacto) return trecho(ms, impacto - 90, impacto);
  return 1 - (1 - RESTO_DOS_ESPINHOS) * trecho(ms, impacto + 260, fim);
}

/** 0 no teto, 1 no chão: cai acelerando, para e sobe devagar. */
export function quedaDaPedra(ms: number): number {
  const { impacto, fim } = GOLPE_DA_ARMADILHA.pedra;
  if (ms < impacto) return trecho(ms, 180, impacto) ** 2;
  return 1 - trecho(ms, impacto + 350, fim);
}
