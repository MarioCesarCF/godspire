/** Um item raro que vale para o grupo todo: no máximo um por bioma, num baú próprio, e só um equipado por vez. */
import { biomaDoAndar } from './dados/biomas';
import { CHANCE_DE_RELIQUIA as C, EFEITO_DA_RELIQUIA, RELIQUIAS } from './dados/reliquias';
import { CHAO, casasDaSala, indiceDe, passosDesde, pontoDe } from './grade';
import { ocupa } from './mapa';
import { criarRng, derivarSemente, sortear } from './rng';
import type { EventoMapa, Mapa, Ponto, ReliquiaId, Reliquias } from './types';

export const chanceDeReliquia = (somaDaSorte: number): number =>
  Math.min(C.maxima, C.base + C.porPontoDeSorte * somaDaSorte);

/** Põe o baú de relíquia no andar pronto, se o bioma ainda não deu a sua. Semente própria: o resto do mapa não muda. */
export function esconderReliquia(semente: number, andar: number, reliquias: Reliquias, somaDaSorte: number, mapa: Mapa): Mapa {
  if (reliquias[biomaDoAndar(andar).id]) return mapa;
  const rng = criarRng(derivarSemente(semente, andar, 'reliquia'));
  if (!rng.chance(chanceDeReliquia(somaDaSorte))) return mapa;
  const livres = casasLivres(mapa);
  if (livres.length === 0) return mapa;
  const evento: EventoMapa = { id: 'reliquia-1', tipo: 'reliquia', posicao: sortear(rng, livres) };
  return { ...mapa, eventos: [...mapa.eventos, evento] };
}

/** Casas de sala a que se chega sem porta secreta, fora da entrada, da sala do guardião e do acampamento. */
function casasLivres({ lado, casas, salas, entrada, eventos }: Mapa): Ponto[] {
  const alcancadas = passosDesde(casas.map((linha) => [...linha]), entrada);
  const reservadas = [entrada, ...eventos.filter((ev) => ev.tipo === 'boss' || ev.tipo === 'descanso').map((ev) => ev.posicao)];
  return salas
    .map((sala) => casasDaSala(sala))
    .filter((daSala) => !daSala.some((p) => reservadas.some((r) => r.x === p.x && r.y === p.y)))
    .flat()
    .filter((p) => casas[p.y]?.[p.x] === CHAO && alcancadas.has(indiceDe(lado, p)) && !eventos.some((ev) => ocupa(ev, p)));
}

/** Os baús a mais da Chave Mestra, no andar pronto e com semente própria. */
export function porBausExtras(semente: number, andar: number, mapa: Mapa): Mapa {
  const casas = criarRng(derivarSemente(semente, andar, 'bau_extra')).embaralhar(casasLivres(mapa));
  const baus = casas.slice(0, EFEITO_DA_RELIQUIA.chave_mestra.baus).map((posicao, i): EventoMapa => ({ id: `bau_extra-${i + 1}`, tipo: 'bau', posicao }));
  return { ...mapa, eventos: [...mapa.eventos, ...baus] };
}

/** O que o Mapa do Arquiteto mostra: o chão a que se chega sem porta secreta e o que o cerca. O outro lado da porta não. */
export function plantaDoAndar({ lado, casas, entrada }: Mapa): boolean[] {
  const alcancadas = passosDesde(casas.map((linha) => [...linha]), entrada);
  const reveladas = Array<boolean>(lado ** 2).fill(false);
  for (const i of alcancadas.keys()) {
    const { x, y } = pontoDe(lado, i);
    for (let py = Math.max(0, y - 1); py <= Math.min(lado - 1, y + 1); py++) {
      for (let px = Math.max(0, x - 1); px <= Math.min(lado - 1, x + 1); px++) {
        const p = indiceDe(lado, { x: px, y: py });
        if (alcancadas.has(p) || casas[py]?.[px] !== CHAO) reveladas[p] = true;
      }
    }
  }
  return reveladas;
}

/** Qual sai do baú: qualquer uma que o jogador ainda não tem. */
export function sortearReliquia(semente: number, andar: number, idDoEvento: string, reliquias: Reliquias): ReliquiaId {
  const tidas = Object.values(reliquias);
  const faltam = (Object.keys(RELIQUIAS) as ReliquiaId[]).filter((id) => !tidas.includes(id));
  return sortear(criarRng(derivarSemente(semente, andar, idDoEvento, 'qual')), faltam);
}
