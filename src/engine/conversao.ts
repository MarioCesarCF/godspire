/** Leva o jogo salvo de versões anteriores ao formato atual. Há salvos que ninguém pode recriar. */
import { TAVERNA_VAZIA, renovarTaverna } from './cidade';
import { NOMES } from './dados/aventureiros';
import { CASA, GRUPO, INVENTARIO_VAZIO } from './dados/balanceamento';
import { ANDAR_DO_TOPO } from './dados/biomas';
import { ROSTOS, type Genero } from './dados/classes';
import { ehLuta } from './exploracao';
import { COMPANHEIROS, VERSAO_JOGO } from './jogo';
import { criarRng, derivarSemente, sortear } from './rng';
import { armaduraDe, nomeDaArmadura } from './equipamento';
import { espacosAtivos } from './personagem';
import type { BiomaId, EstadoIncursao, EstadoJogo, Invasoes, Inventario, MembroIncursao, Peca, Personagem, TipoArma, TipoArmadura } from './types';

export type Conversao =
  | { jogo: EstadoJogo }
  /** `versao_nova`: salvo por um app mais novo que este. */
  | { problema: 'versao_nova' | 'ilegivel' };

/** Na versão 22 não havia relíquias. */
type IncursaoV22 = Omit<EstadoIncursao, 'reliquias' | 'reliquia' | 'reliquiaUsada'>;
type JogoV22 = Omit<EstadoJogo, 'reliquias' | 'reliquia' | 'incursao'> & { incursao: IncursaoV22 | null };
/** Na versão 21 o formato é o da 22, mas nenhuma armadilha ocupava mais de uma casa (`tambemEm`). */
type JogoV21 = JogoV22;
/** Na versão 20 o formato é o da 21, mas nenhum andar tinha casa de lava, água ou vazio (`~`). */
type JogoV20 = JogoV21;
/** Na versão 19 o formato é o da 20, mas dava para jogar com a visão de cima. */
type JogoV19 = JogoV20;
type IncursaoV18 = Omit<IncursaoV22, 'relogio' | 'acima'>;
type JogoV18 = Omit<JogoV19, 'incursao'> & { incursao: IncursaoV18 | null };
/** Na versão 17, os invasores vinham uma vez por bioma e não voltavam. */
type InvasoesV17 = Partial<Record<BiomaId, number | 'vieram'>>;
type IncursaoV17 = Omit<IncursaoV18, 'invasoes'> & { invasoes: InvasoesV17 };
type JogoV17 = Omit<JogoV18, 'invasoes' | 'incursao'> & { invasoes: InvasoesV17; incursao: IncursaoV17 | null };
/** Na versão 16, toda armadilha era igual e não deixava efeito em ninguém. */
type IncursaoV16 = Omit<IncursaoV17, 'desarmadas' | 'gelado' | 'grupo'> & { grupo: Omit<MembroIncursao, 'veneno'>[] };
type JogoV16 = Omit<JogoV17, 'incursao'> & { incursao: IncursaoV16 | null };
/** Na versão 15, todos jogavam em primeira pessoa: não havia `visao`. */
type JogoV15 = Omit<JogoV16, 'visao'>;
/** Na versão 14 o formato é o da 15, mas o grupo podia ter 5. */
type JogoV14 = JogoV15;
// Nos personagens, `arma` e `armadura` só existem da versão 3 em diante, e `avancada`, da 4.
/** Na versão 13, ninguém descia a torre atrás do grupo: não havia `invasoes`. */
type IncursaoV13 = Omit<IncursaoV16, 'invasoes'>;
type JogoV13 = Omit<JogoV15, 'invasoes' | 'incursao'> & { incursao: IncursaoV13 | null };
/** Na versão 12 o formato é o da 13, mas as peças não tinham `encantamento`. */
type JogoV12 = JogoV13;
/** Na versão 11 o formato é o da 12, mas a sequência se fechava ao tirar e podia ter menos de 4. */
type JogoV11 = JogoV12;
/** Na versão 10, os inimigos ainda não andavam: a incursão não tinha `inimigos`. */
type IncursaoV10 = Omit<IncursaoV13, 'inimigos'>;
type JogoV10 = Omit<JogoV13, 'incursao'> & { incursao: IncursaoV10 | null };
/** Na versão 9 o formato é o da 10, mas a armadura tinha um tipo só e servia em todos. */
type JogoV9 = JogoV10;
type PecaV9 = Omit<Peca, 'tipo'> & { tipo: TipoArma | 'armadura' };
type InventarioV8 = Omit<Inventario, 'pocao_mista'>;
type IncursaoV8 = Omit<IncursaoV13, 'inventario' | 'entrada'> & { inventario: InventarioV8; entrada: InventarioV8 };
type JogoV8 = Omit<JogoV13, 'inventario' | 'incursao'> & { inventario: InventarioV8; incursao: IncursaoV8 | null };
type InventarioV6 = Omit<InventarioV8, 'pocao_mana'> & { pergaminho_retorno: number };
type IncursaoV7 = Omit<IncursaoV8, 'entrada'>;
type JogoV7 = Omit<JogoV8, 'incursao'> & { esperaAte: number | null; incursao: IncursaoV7 | null };
type IncursaoV6 = Omit<IncursaoV7, 'inventario'> & { inventario: InventarioV6 };
type JogoV6 = Omit<JogoV7, 'inventario' | 'incursao'> & {
  inventario: InventarioV6;
  incursao: IncursaoV6 | null;
};
type JogoV5 = Omit<JogoV6, 'conquistou'>;
type InventarioV4 = Pick<InventarioV6, 'ouro' | 'pocao_vida' | 'pocao_reviver' | 'pergaminho_retorno'>;
type IncursaoV4 = Omit<IncursaoV13, 'inventario' | 'buffs'> & { inventario: InventarioV4 };
type JogoV4 = Omit<JogoV5, 'inventario' | 'incursao'> & {
  inventario: InventarioV4;
  incursao: IncursaoV4 | null;
};
type IncursaoV2 = Omit<IncursaoV4, 'pecas'>;
type JogoV2 = Omit<JogoV4, 'pecas' | 'incursao'> & { incursao: IncursaoV2 | null };
type IncursaoV1 = Omit<IncursaoV2, 'lutasVencidas'>;
type JogoV1 = Omit<JogoV2, 'lugaresCasa' | 'taverna' | 'incursao'> & { incursao: IncursaoV1 | null };

/** Não altera o que recebe. `semente` só é usada no que a versão antiga não tinha. */
export function converter(salvo: unknown, semente: number): Conversao {
  const versao = (salvo as { versao?: unknown } | null)?.versao;
  if (typeof versao !== 'number') return { problema: 'ilegivel' };
  if (versao > VERSAO_JOGO) return { problema: 'versao_nova' };
  if (versao === VERSAO_JOGO) return { jogo: salvo as EstadoJogo };
  try {
    if (versao === 22) return { jogo: daVersao22(salvo as JogoV22) };
    if (versao === 21) return { jogo: daVersao22(daVersao21(salvo as JogoV21)) };
    if (versao === 20) return { jogo: daVersao22(daVersao21(daVersao20(salvo as JogoV20))) };
    if (versao === 19) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(salvo as JogoV19)))) };
    if (versao === 18) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(salvo as JogoV18))))) };
    if (versao === 17) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(salvo as JogoV17)))))) };
    if (versao === 16) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(salvo as JogoV16))))))) };
    if (versao === 15) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(salvo as JogoV15)))))))) };
    if (versao === 14) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(salvo as JogoV14))))))))) };
    if (versao === 13) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(daVersao13(salvo as JogoV13)))))))))) };
    if (versao === 12) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(daVersao13(daVersao12(salvo as JogoV12))))))))))) };
    if (versao === 11) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(daVersao13(daVersao12(daVersao11(salvo as JogoV11)))))))))))) };
    if (versao === 10) return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(daVersao13(daVersao12(daVersao11(daVersao10(salvo as JogoV10))))))))))))) };
    const v9 = (): JogoV9 => {
      if (versao === 9) return salvo as JogoV9;
      if (versao === 8) return daVersao8(salvo as JogoV8);
      if (versao === 7) return daVersao8(daVersao7(salvo as JogoV7));
      if (versao === 6) return daVersao8(daVersao7(daVersao6(salvo as JogoV6)));
      if (versao === 5) return daVersao8(daVersao7(daVersao6(daVersao5(salvo as JogoV5))));
      if (versao === 4) return daVersao8(daVersao7(daVersao6(daVersao5(daVersao4(salvo as JogoV4)))));
      if (versao === 3) return daVersao8(daVersao7(daVersao6(daVersao5(daVersao4(daVersao3(salvo as JogoV4))))));
      const v2 = versao === 1 ? daVersao1(salvo as JogoV1, semente) : (salvo as JogoV2);
      return daVersao8(daVersao7(daVersao6(daVersao5(daVersao4(daVersao3(daVersao2(v2)))))));
    };
    return { jogo: daVersao22(daVersao21(daVersao20(daVersao19(daVersao18(daVersao17(daVersao16(daVersao15(daVersao14(daVersao13(daVersao12(daVersao11(daVersao10(daVersao9(v9())))))))))))))) };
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
function daVersao2(antigo: JogoV2): JogoV4 {
  const { incursao } = antigo;
  return mudarTodos(
    { ...antigo, versao: 3, pecas: [], incursao: incursao && { ...incursao, pecas: [] } },
    (p) => ({ ...p, arma: null, armadura: null }),
  );
}

/** A versão 4 trouxe as classes avançadas. */
const daVersao3 = (antigo: JogoV4): JogoV4 =>
  mudarTodos({ ...antigo, versao: 4 }, (p) => ({ ...p, avancada: null }));

/** A versão 5 trouxe os elixires. */
function daVersao4(antigo: JogoV4): JogoV5 {
  const comElixires = (i: InventarioV4): InventarioV6 => {
    const { pocao_mana: _, pocao_mista: __, ...vazio } = INVENTARIO_VAZIO;
    return { ...vazio, ...i };
  };
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 5,
    inventario: comElixires(antigo.inventario),
    incursao: incursao && { ...incursao, inventario: comElixires(incursao.inventario), buffs: [] },
  };
}

/**
 * A versão 6 trouxe o fim da torre. Antes dela, vencer o andar 100 abria o 101: quem passou do topo já
 * conquistou a torre e volta ao 100.
 */
const daVersao5 = (antigo: JogoV5): JogoV6 => ({
  ...antigo,
  versao: 6,
  recorde: Math.min(antigo.recorde, ANDAR_DO_TOPO),
  conquistou: antigo.recorde > ANDAR_DO_TOPO,
  // Quem está acima do topo termina o andar; subir dali encerra a torre.
  incursao: antigo.incursao && { ...antigo.incursao, recorde: Math.min(antigo.incursao.recorde, ANDAR_DO_TOPO) },
});

/** A versão 7 trocou o pergaminho de retorno, agora um cristal grátis, pela poção de mana: um por uma. */
function daVersao6(antigo: JogoV6): JogoV7 {
  const semPergaminho = ({ pergaminho_retorno, ...resto }: InventarioV6): InventarioV8 => ({
    ...resto,
    pocao_mana: pergaminho_retorno,
  });
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 7,
    inventario: semPergaminho(antigo.inventario),
    incursao: incursao && { ...incursao, inventario: semPergaminho(incursao.inventario) },
  };
}

/**
 * A versão 8 tirou a espera depois da derrota, que agora custa o que se achou na incursão. Quem está no meio
 * de uma conta o que já carrega como trazido da cidade: a primeira derrota depois da troca não tira nada além
 * da parte do ouro.
 */
function daVersao7({ esperaAte: _, ...antigo }: JogoV7): JogoV8 {
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 8,
    incursao: incursao && { ...incursao, entrada: { ...incursao.inventario } },
  };
}

/** A versão 9 trouxe a poção mista, que só se acha nos baús: começa zerada. */
function daVersao8(antigo: JogoV8): JogoV9 {
  const comMista = (i: InventarioV8): Inventario => ({ ...i, pocao_mista: 0 });
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 9,
    inventario: comMista(antigo.inventario),
    incursao: incursao && {
      ...incursao,
      inventario: comMista(incursao.inventario),
      entrada: comMista(incursao.entrada),
    },
  };
}

/**
 * A versão 10 separou a armadura em física e mágica, com o nome pela faixa de andar. A vestida fica do tipo de
 * quem a veste, e ninguém perde a sua; a guardada vai pelo nome: o manto vira mágica, as outras, físicas.
 */
function daVersao9(antigo: JogoV9): JogoV10 {
  const armadura = (peca: Peca, tipo: (velha: PecaV9) => TipoArmadura): Peca => {
    const velha = peca as unknown as PecaV9;
    if (velha.tipo !== 'armadura') return peca;
    const nova = tipo(velha);
    return { ...peca, tipo: nova, nome: nomeDaArmadura(nova, peca.nivel) };
  };
  const guardada = (peca: Peca): Peca =>
    armadura(peca, (velha) => (velha.nome === 'Manto reforçado' ? 'armadura_magica' : 'armadura_fisica'));
  const comPecas = mudarTodos(antigo, (p) => ({
    ...p,
    armadura: p.armadura && armadura(p.armadura, () => armaduraDe(p)),
  }));
  const { incursao } = comPecas;
  return {
    ...comPecas,
    versao: 10,
    pecas: comPecas.pecas.map(guardada),
    incursao: incursao && { ...incursao, pecas: incursao.pecas.map(guardada) },
  };
}

/** A versão 11 trouxe os inimigos que andam: no meio do andar, todos começam na origem. */
function daVersao10(antigo: JogoV10): JogoV11 {
  const { incursao } = antigo;
  return { ...antigo, versao: 11, incursao: incursao && { ...incursao, inimigos: {} } };
}

/** A versão 12 fixou os 4 espaços de ativa: o que faltava vira vazio, que luta com Ataque. */
function daVersao11(antigo: JogoV11): JogoV12 {
  return {
    ...mudarTodos(antigo, (p) => ({ ...p, sequencia: espacosAtivos(p.sequencia.filter((id) => id !== null)) })),
    versao: 12,
  };
}

/** A versão 13 trouxe o encantamento das peças: todas as que existem chegam sem ele. */
function daVersao12(antigo: JogoV12): JogoV13 {
  const sem = (peca: Peca): Peca => ({ ...peca, encantamento: null });
  const comPecas = mudarTodos(antigo, (p) => ({
    ...p,
    arma: p.arma && sem(p.arma),
    armadura: p.armadura && sem(p.armadura),
  }));
  const { incursao } = comPecas;
  return {
    ...comPecas,
    versao: 13,
    pecas: comPecas.pecas.map(sem),
    incursao: incursao && { ...incursao, pecas: incursao.pecas.map(sem) },
  };
}

/** A versão 14 trouxe os invasores: a contagem começa agora, e no andar em curso eles não vêm. */
function daVersao13(antigo: JogoV13): JogoV14 {
  const { incursao } = antigo;
  return { ...antigo, versao: 14, invasoes: {}, incursao: incursao && { ...incursao, invasoes: {} } };
}

/**
 * A versão 15 baixou o limite do grupo de 5 para 4. Quem passa dele vai morar na casa com as suas peças, mesmo sem
 * lugar: a taverna só guarda por um dia, e ninguém pode se perder na troca.
 */
function daVersao14(antigo: JogoV14): JogoV15 {
  const { incursao, idPrincipal } = antigo;
  /** O último da linha; se for o principal, o de antes dele. */
  const sobra = (grupo: Personagem[]): Personagem[] =>
    grupo.filter((p) => p.id !== idPrincipal).slice(GRUPO.maximo - 1);
  if (!incursao) {
    const saem = sobra(antigo.grupo);
    return {
      ...antigo,
      versao: 15,
      grupo: antigo.grupo.filter((p) => !saem.includes(p)),
      reserva: [...antigo.reserva, ...saem],
    };
  }
  // Quem caiu e ficou para trás voltaria ao grupo no fim da incursão: também conta no limite.
  const saemDaTorre = sobra(incursao.grupo.map((m) => m.personagem));
  const grupo = incursao.grupo.filter((m) => !saemDaTorre.includes(m.personagem));
  const semVaga = incursao.naCidade.filter((c) => c.motivo === 'caido').slice(GRUPO.maximo - grupo.length);
  const saem = [...saemDaTorre, ...semVaga.map((c) => c.personagem)];
  return {
    ...antigo,
    versao: 15,
    grupo: antigo.grupo.filter((p) => !saem.some((s) => s.id === p.id)),
    reserva: [...antigo.reserva, ...saem],
    incursao: { ...incursao, grupo, naCidade: incursao.naCidade.filter((c) => !semVaga.includes(c)) },
  };
}

/** A versão 16 trouxe a escolha da visão, feita ao criar o jogo: quem já jogava segue como estava. */
function daVersao15(antigo: JogoV15): JogoV16 {
  return { ...antigo, versao: 16, visao: 'primeira_pessoa' };
}

/** A versão 17 trouxe os tipos de armadilha: as do andar em curso viram espinhos, e as já resolvidas, acionadas. */
function daVersao16(antigo: JogoV16): JogoV17 {
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 17,
    incursao: incursao && {
      ...incursao,
      mapa: {
        ...incursao.mapa,
        eventos: incursao.mapa.eventos.map((ev) => (ev.tipo === 'armadilha' ? { ...ev, armadilha: 'espinhos' } : ev)),
      },
      desarmadas: [],
      gelado: false,
      grupo: incursao.grupo.map((m) => ({ ...m, veneno: 0 })),
    },
  };
}

/** A versão 18 trouxe a volta dos invasores: onde já vieram, a conta dos guardiões começa agora. */
function daVersao17(antigo: JogoV17): JogoV18 {
  const converterInvasoes = (antes: InvasoesV17): Invasoes =>
    Object.fromEntries(Object.entries(antes).map(([bioma, x]) => [bioma, x === 'vieram' ? { vencidos: 0 } : x]));
  const { incursao } = antigo;
  return {
    ...antigo,
    versao: 18,
    invasoes: converterInvasoes(antigo.invasoes),
    incursao: incursao && { ...incursao, invasoes: converterInvasoes(incursao.invasoes) },
  };
}

/** A versão 19 trouxe o jato de fogo, que segue o relógio do andar, e o alçapão, que guarda o andar de cima. */
function daVersao18(antigo: JogoV18): JogoV19 {
  const { incursao } = antigo;
  return { ...antigo, versao: 19, incursao: incursao && { ...incursao, relogio: 0, acima: null } };
}

/** Na versão 20 só se joga em primeira pessoa: quem via de cima passa para ela, no mesmo ponto do jogo. */
function daVersao19(antigo: JogoV19): JogoV20 {
  return { ...antigo, versao: 20, visao: 'primeira_pessoa' };
}

/** O andar em que o grupo está fica com a planta que tinha: as novas valem do próximo em diante. */
function daVersao20(antigo: JogoV20): JogoV21 {
  return { ...antigo, versao: 21 };
}

/** O andar em que o grupo está fica com as armadilhas que tinha: as de passagem larga valem do próximo em diante. */
function daVersao21(antigo: JogoV21): JogoV22 {
  return { ...antigo, versao: 22 };
}

/** A versão 23 trouxe as relíquias. O andar em curso fica sem baú de relíquia: ele pode aparecer do próximo em diante. */
function daVersao22(antigo: JogoV22): EstadoJogo {
  const nenhuma = { reliquias: {}, reliquia: null };
  const { incursao } = antigo;
  return { ...antigo, ...nenhuma, versao: 23, incursao: incursao && { ...incursao, ...nenhuma, reliquiaUsada: false } };
}

type ComPersonagens = Pick<JogoV4, 'grupo' | 'reserva' | 'taverna'> & {
  incursao: Pick<IncursaoV2, 'grupo' | 'naCidade' | 'convite'> | null;
};

/** Aplica a mudança em quem está no grupo, na casa, na taverna e na torre. */
function mudarTodos<J extends ComPersonagens>(jogo: J, mudar: (p: Personagem) => Personagem): J {
  const comPersonagem = <T extends { personagem: Personagem }>(x: T): T => ({
    ...x,
    personagem: mudar(x.personagem),
  });
  const { incursao, taverna } = jogo;
  return {
    ...jogo,
    grupo: jogo.grupo.map(mudar),
    reserva: jogo.reserva.map(mudar),
    taverna: {
      lista: taverna.lista.map(comPersonagem),
      reservada: taverna.reservada && comPersonagem(taverna.reservada),
      esperando: taverna.esperando.map(comPersonagem),
    },
    incursao: incursao && {
      ...incursao,
      grupo: incursao.grupo.map(comPersonagem),
      naCidade: incursao.naCidade.map(comPersonagem),
      convite: incursao.convite && mudar(incursao.convite),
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
