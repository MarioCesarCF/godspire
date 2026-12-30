/** O que as duas visões mostram das armadilhas: a marca de cada uma no andar e o golpe de quem pisou. */
import { ARMADILHAS } from '../engine/dados/balanceamento';
import { armadilhasUsadas, eventosVisiveis, ritmoDoJato } from '../engine/exploracao';
import { distancia, paredeDaArmadilha } from '../engine/mapa';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Ponto } from '../engine/types';

export interface MarcaDeArmadilha {
  id: string;
  em: Ponto;
  qual: ArmadilhaId;
  /** Percebida, já pisada ou desarmada. */
  estado: 'ativa' | 'acionada' | 'quebrada';
  /** De onde os espinhos ou o fogo saem; sem ela, os espinhos saem do chão. */
  parede?: Ponto;
}

const tipoDe = (ev: EventoMapa): ArmadilhaId => ev.armadilha ?? 'espinhos';

export function marcasDeArmadilha(cena: EstadoIncursao): MarcaDeArmadilha[] {
  const marca = (ev: EventoMapa, estado: MarcaDeArmadilha['estado']): MarcaDeArmadilha => {
    const daParede = tipoDe(ev) === 'espinhos' || tipoDe(ev) === 'jato';
    const parede = daParede ? paredeDaArmadilha(cena.mapa, ev.posicao) : undefined;
    return { id: ev.id, em: ev.posicao, qual: tipoDe(ev), estado, ...(parede && { parede }) };
  };
  return [
    ...eventosVisiveis(cena).filter((ev) => ev.tipo === 'armadilha').map((ev) => marca(ev, 'ativa')),
    ...armadilhasUsadas(cena).map(({ evento, desarmada }) => marca(evento, desarmada ? 'quebrada' : 'acionada')),
  ];
}

export const desenhoDoBotao = ({ qual, estado }: MarcaDeArmadilha): string => {
  if (qual === 'alcapao' && estado === 'acionada') return 'objetos/alcapao_aberto';
  return `objetos/botao_${estado === 'ativa' ? qual : estado === 'acionada' ? 'acionado' : 'quebrado'}`;
};

/** O jato avisa com uma chama pequena na boca, este tempo antes de acender. */
const AVISO_DO_JATO_MS = 500;
/** O tamanho da chama do jato desta casa, de 0 a 1, quando o relógio do andar marca `hora`. */
export function chamaDoJato(em: Ponto, hora: number): number {
  const { aceso, falta } = ritmoDoJato(em, hora);
  if (!aceso) return falta < AVISO_DO_JATO_MS ? 0.25 : 0;
  // Cresce e encolhe depressa: enquanto queima, já se vê grande.
  return Math.min(1, 0.6 + (ARMADILHAS.jato.acesoMs - falta) / 200, 0.6 + falta / 200);
}

/** A um passo de uma pedra que ninguém percebeu, cai poeira do teto. */
export function poeiraDoTeto(cena: EstadoIncursao): Ponto | undefined {
  return cena.mapa.eventos.find(
    (ev) =>
      ev.tipo === 'armadilha' &&
      tipoDe(ev) === 'pedra' &&
      !cena.conhecidos.includes(ev.id) &&
      !cena.resolvidos.includes(ev.id) &&
      distancia(ev.posicao, cena.posicao) === 1,
  )?.posicao;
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
  alcapao: { impacto: 150, fim: 800 },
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
