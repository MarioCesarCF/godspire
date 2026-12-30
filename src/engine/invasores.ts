/** Monstros de um bioma acima que descem a torre atrás do grupo; no último bioma, o Reflexo: a cópia do próprio grupo. */
import { INVASORES } from './dados/balanceamento';
import { ANDARES_POR_BIOMA, biomaDoAndar } from './dados/biomas';
import { CHAO, distancia, mesmoPonto } from './mapa';
import { criarRng, derivarSemente } from './rng';
import type { BiomaId, EventoMapa, FichaCombatente, Invasoes, Mapa } from './types';

const regraDo = (andar: number) => INVASORES.porBioma[biomaDoAndar(andar).id];

/** De que andar eles vêm, ou `null` quando é o Reflexo. */
export function origemDosInvasores(andar: number): number | null {
  const acima = regraDo(andar)?.biomasAcima ?? 0;
  return acima > 0 ? andar + acima * ANDARES_POR_BIOMA : null;
}

/** O bioma de onde eles vêm, ou `null` quando é o Reflexo. */
export function biomaDosInvasores(andar: number): BiomaId | null {
  const origem = origemDosInvasores(andar);
  return origem === null ? null : biomaDoAndar(origem).id;
}

/** Mais vida e ataque que os do bioma de origem, onde só o nível não bastaria. */
export function reforcar(ficha: FichaCombatente, andar: number): FichaCombatente {
  const fator = regraDo(andar)?.reforco ?? 1;
  const { pv, atq, atm } = ficha.atributos;
  const forte = { pv: Math.round(pv * fator), atq: Math.round(atq * fator), atm: Math.round(atm * fator) };
  return { ...ficha, atributos: { ...ficha.atributos, ...forte } };
}

export const PREFIXO_REFLEXO = 'reflexo:';

/** O mesmo personagem do outro lado, um pouco mais fraco, com a fração de vida e a mana deste momento. */
export function reflexoDe(ficha: FichaCombatente): FichaCombatente {
  const { pv, ataque, defesa } = INVASORES.reflexo;
  const a = ficha.atributos;
  return {
    ...ficha,
    id: `${PREFIXO_REFLEXO}${ficha.id}`,
    nome: `Reflexo de ${ficha.nome}`,
    atributos: {
      ...a,
      pv: Math.round(a.pv * pv),
      atq: Math.round(a.atq * ataque),
      atm: Math.round(a.atm * ataque),
      def: Math.round(a.def * defesa),
      defm: Math.round(a.defm * defesa),
    },
    ...(ficha.pvAtual !== undefined && { pvAtual: Math.max(1, Math.round(ficha.pvAtual * pv)) }),
  };
}

/**
 * Ao pisar num andar, sorteia se eles vêm. A chance cresce a cada andar do bioma em que não vieram; depois que
 * vierem, com qualquer fim, só voltam ali quando o grupo vencer `andaresParaVoltar` guardiões. Descem pela escada, ao
 * lado do guardião.
 */
export function chamarInvasores(
  semente: number,
  andar: number,
  invasoes: Invasoes,
  mapa: Mapa,
): { mapa: Mapa; invasoes: Invasoes } {
  const bioma = biomaDoAndar(andar).id;
  const regra = INVASORES.porBioma[bioma];
  const antes = invasoes[bioma] ?? 0;
  if (!regra || typeof antes === 'object') return { mapa, invasoes };
  const pisados = antes + 1;
  const vem = criarRng(derivarSemente(semente, andar, 'invasores')).chance(regra.chancePorAndar * pisados);
  const posicao = vem ? aoLadoDaEscada(mapa) : undefined;
  if (!posicao) return { mapa, invasoes: { ...invasoes, [bioma]: pisados } };
  const evento: EventoMapa = { id: 'invasores-1', tipo: 'invasores', posicao };
  return {
    mapa: { ...mapa, eventos: [...mapa.eventos, evento] },
    invasoes: { ...invasoes, [bioma]: { vencidos: 0 } },
  };
}

/** Guardião vencido num bioma aonde eles já foram: no último da conta, a chance volta a crescer do zero. */
export function contarGuardiao(andar: number, invasoes: Invasoes): Invasoes {
  const bioma = biomaDoAndar(andar).id;
  const antes = invasoes[bioma];
  if (typeof antes !== 'object') return invasoes;
  const vencidos = antes.vencidos + 1;
  return { ...invasoes, [bioma]: vencidos >= INVASORES.andaresParaVoltar ? 0 : { vencidos } };
}

function aoLadoDaEscada({ casas, eventos }: Mapa) {
  const escada = eventos.find((ev) => ev.tipo === 'boss')?.posicao;
  if (!escada) return undefined;
  return casas
    .flatMap((linha, y) => [...linha].map((casa, x) => ({ casa, x, y })))
    .filter((p) => p.casa === CHAO && !eventos.some((ev) => mesmoPonto(ev.posicao, p)))
    .sort((a, b) => distancia(a, escada) - distancia(b, escada))
    .map(({ x, y }) => ({ x, y }))[0];
}
