/** Leva o jogo salvo de versões anteriores ao formato atual. Há salvos que ninguém pode recriar. */
import { TAVERNA_VAZIA, renovarTaverna } from './cidade';
import { NOMES } from './dados/aventureiros';
import { CASA } from './dados/balanceamento';
import { ROSTOS, type Genero } from './dados/classes';
import { ehLuta } from './exploracao';
import { COMPANHEIROS, VERSAO_JOGO } from './jogo';
import { criarRng, derivarSemente, sortear } from './rng';
import type { EstadoIncursao, EstadoJogo, Personagem } from './types';

export type Conversao =
  | { jogo: EstadoJogo }
  /** `versao_nova`: salvo por um app mais novo que este. */
  | { problema: 'versao_nova' | 'ilegivel' };

// Os personagens das versões 1 e 2 ainda não têm `arma` nem `armadura`: só `daVersao2` os completa.
type IncursaoV2 = Omit<EstadoIncursao, 'pecas'>;
type JogoV2 = Omit<EstadoJogo, 'pecas' | 'incursao'> & { incursao: IncursaoV2 | null };
type IncursaoV1 = Omit<IncursaoV2, 'lutasVencidas'>;
type JogoV1 = Omit<JogoV2, 'lugaresCasa' | 'taverna' | 'incursao'> & { incursao: IncursaoV1 | null };

/** Não altera o que recebe. `semente` só é usada no que a versão antiga não tinha. */
export function converter(salvo: unknown, semente: number): Conversao {
  const versao = (salvo as { versao?: unknown } | null)?.versao;
  if (typeof versao !== 'number') return { problema: 'ilegivel' };
  if (versao > VERSAO_JOGO) return { problema: 'versao_nova' };
  if (versao === VERSAO_JOGO) return { jogo: salvo as EstadoJogo };
  try {
    const v2 = versao === 1 ? daVersao1(salvo as JogoV1, semente) : (salvo as JogoV2);
    return { jogo: daVersao2(v2) };
  } catch {
    return { problema: 'ilegivel' };
  }
}

/** A versão 2 trouxe a taverna, a casa e a mochila com limite. */
function daVersao1(antigo: JogoV1, semente: number): JogoV2 {
  const comRosto = (p: Personagem): Personagem =>
    p.id === antigo.idPrincipal ? p : combinarRosto(p);
  const { incursao } = antigo;
  const moradores = antigo.reserva.length;
  return renovarTaverna(
    {
      ...antigo,
      versao: 2,
      grupo: antigo.grupo.map(comRosto),
      reserva: antigo.reserva.map(comRosto),
      // A reserva era grátis e sem limite: quem já usava ganha a casa com lugar para todos.
      lugaresCasa:
        moradores === 0 ? 0 : (CASA.find((o) => o.lugares >= moradores)?.lugares ?? moradores),
      taverna: TAVERNA_VAZIA,
      // Na versão 1, com o grupo na torre, isto era uma cópia do que ele levou.
      inventario: incursao
        ? { ouro: 0, pocao_vida: 0, pocao_reviver: 0, pergaminho_retorno: 0 }
        : antigo.inventario,
      incursao: incursao && {
        ...incursao,
        lutasVencidas: incursao.mapa.eventos.filter(
          (ev) => ehLuta(ev) && incursao.resolvidos.includes(ev.id),
        ).length,
        grupo: incursao.grupo.map((m) => ({ ...m, personagem: comRosto(m.personagem) })),
        naCidade: incursao.naCidade.map((c) => ({ ...c, personagem: comRosto(c.personagem) })),
        convite: incursao.convite && comRosto(incursao.convite),
      },
    },
    semente,
  );
}

/** A versão 3 trouxe o equipamento. */
function daVersao2(antigo: JogoV2): EstadoJogo {
  const semPecas = (p: Personagem): Personagem => ({ ...p, arma: null, armadura: null });
  const comPersonagem = <T extends { personagem: Personagem }>(x: T): T => ({
    ...x,
    personagem: semPecas(x.personagem),
  });
  const { incursao, taverna } = antigo;
  return {
    ...antigo,
    versao: 3,
    grupo: antigo.grupo.map(semPecas),
    reserva: antigo.reserva.map(semPecas),
    taverna: {
      lista: taverna.lista.map(comPersonagem),
      reservada: taverna.reservada && comPersonagem(taverna.reservada),
      esperando: taverna.esperando.map(comPersonagem),
    },
    pecas: [],
    incursao: incursao && {
      ...incursao,
      pecas: [],
      grupo: incursao.grupo.map(comPersonagem),
      naCidade: incursao.naCidade.map(comPersonagem),
      convite: incursao.convite && semPecas(incursao.convite),
    },
  };
}

function combinarRosto(p: Personagem): Personagem {
  const genero =
    COMPANHEIROS.find((c) => c.nome === p.nome)?.genero ??
    (Object.keys(NOMES) as Genero[]).find((g) => NOMES[g].includes(p.nome));
  if (!genero || ROSTOS[genero].includes(p.retrato)) return p;
  return { ...p, retrato: sortear(criarRng(derivarSemente(p.id, p.nome)), ROSTOS[genero]) };
}
