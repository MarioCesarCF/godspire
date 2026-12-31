/**
 * Joga um andar como um jogador cuidadoso: explora tudo o que dá, enfrenta todas as lutas que vê,
 * descansa quando precisa e deixa o boss por último. Só usa o que está revelado.
 */
import { alcancaveis, armadilhaEm, assentos, caminho, casasIluminadas, ehLuta, eventosVisiveis, jatoEm, noAcampamento, passoDoGrupo, perigosoPara, posicaoDe, revelada, ritmoDoJato } from '../src/engine/exploracao';
import { agir } from '../src/engine/incursao';
import { escadaDe, indiceDe, mesmoPonto, pontoDe, vizinhos } from '../src/engine/mapa';
import { ARMADILHAS, ELIXIRES, EXPLORACAO } from '../src/engine/dados/balanceamento';
import { atributosNaTorre, raioDaTocha } from '../src/engine/eventos';
import type { AcaoIncursao, Acontecimento, Elixir, EstadoIncursao, Ponto } from '../src/engine/types';

const PV_PARA_LUTAR = 0.6;
const PV_PARA_POCAO = 0.4;
const PM_PARA_POCAO = 0.25;
/** Luta que empata tantas vezes seguidas não vai ser vencida: o grupo desiste do andar. */
const EMPATES_PARA_DESISTIR = 3;
const LIMITE_ACOES = 2000;

export interface AndarJogado {
  estado: EstadoIncursao;
  acontecimentos: Acontecimento[];
  acoes: number;
}

/**
 * Joga até ter a chave e estar na escada, ou até a incursão acabar. Bebe todos os elixires que tiver na
 * entrada do andar ou antes do boss; sem `elixires`, guarda (o alvo de dificuldade é medido sem eles).
 */
export function jogarAndar(inicial: EstadoIncursao, elixires: 'entrada' | 'boss' | false = false): AndarJogado {
  let estado = inicial;
  const acontecimentos: Acontecimento[] = [];
  // Com o Mapa do Arquiteto o chão já vem revelado: falta explorar o que a tocha ainda não iluminou.
  const iluminadas = new Map<EstadoIncursao['mapa']['casas'], Set<number>>();
  const iluminar = (e: EstadoIncursao, casas: Ponto[]): Set<number> => {
    const vistas = iluminadas.get(e.mapa.casas) ?? new Set<number>();
    iluminadas.set(e.mapa.casas, vistas);
    for (const posicao of casas) {
      for (const p of casasIluminadas({ ...e, posicao }, raioDaTocha(e))) vistas.add(indiceDe(e.mapa.lado, p));
      vistas.add(indiceDe(e.mapa.lado, posicao));
    }
    return vistas;
  };
  const arquiteto = inicial.reliquia === 'mapa_arquiteto';
  let vistas = arquiteto ? iluminar(inicial, [inicial.posicao]) : null;
  for (let acoes = 0; acoes < LIMITE_ACOES; acoes++) {
    const acao = estado.situacao === 'explorando' ? decidir(estado, elixires, vistas) : null;
    if (!acao) return { estado, acontecimentos, acoes };
    const antes = estado;
    const passo = agir(estado, acao);
    estado = passo.estado;
    acontecimentos.push(...passo.acontecimentos);
    if (arquiteto) vistas = iluminar(estado, [...passo.acontecimentos.flatMap((a) => (a.tipo === 'andou' && estado.mapa.casas === antes.mapa.casas ? a.caminho : [])), estado.posicao]);
  }
  throw new Error(`Jogador automático preso (semente ${inicial.semente}, andar ${inicial.andar})`);
}

const fracaoPv = (e: EstadoIncursao, i: number): number => {
  const m = e.grupo[i];
  return m ? m.pv / atributosNaTorre(e, m.personagem).pv : 0;
};

const mediaDePv = (e: EstadoIncursao): number => e.grupo.reduce((s, _, i) => s + fracaoPv(e, i), 0) / e.grupo.length;

const fracaoPm = (e: EstadoIncursao, i: number): number => {
  const m = e.grupo[i];
  const maximo = m ? atributosNaTorre(e, m.personagem).pm : 0;
  return m && maximo > 0 ? m.pm / maximo : 1;
};

function decidir(e: EstadoIncursao, elixires: 'entrada' | 'boss' | false, iluminadas: Set<number> | null): AcaoIncursao | null {
  // Recusa aventureiros para o grupo continuar do tamanho que está sendo medido.
  if (e.convite) return { tipo: 'responder_convite', aceitar: false };
  // A Brasa é de graça: vem antes das poções.
  if (e.reliquia === 'brasa' && !e.reliquiaUsada && mediaDePv(e) < PV_PARA_LUTAR) return { tipo: 'usar_reliquia' };
  const pocao = decidirPocao(e);
  if (pocao) return pocao;
  const elixir = (Object.keys(ELIXIRES) as Elixir[]).find((x) => e.inventario[x] > 0 && !e.buffs.includes(x));
  if (elixires === 'entrada' && elixir) return { tipo: 'usar_elixir', item: elixir };

  // Para antes de cada jato de fogo e passa quando ele estiver apagado.
  const ir = (destino: Ponto): AcaoIncursao => {
    const rota = caminho(e, destino) ?? [];
    const i = rota.findIndex((p) => jatoEm(e, p));
    const [casa, antes] = [rota[i], rota[i - 1]];
    const jato = casa && jatoEm(e, casa);
    if (!jato || !casa) return { tipo: 'mover', destino };
    if (antes) return { tipo: 'mover', destino: antes };
    const passo = passoDoGrupo(e);
    return ritmoDoJato(jato.posicao, e.relogio + passo).aceso ? { tipo: 'esperar', ms: passo } : { tipo: 'mover', destino: casa };
  };
  const { lado } = e.mapa;
  if (Object.values(e.empates).some((n) => n >= EMPATES_PARA_DESISTIR)) return null;
  const seguras = alcancaveis(e, perigosoPara(e));
  const todas = new Set(alcancaveis(e).keys());
  // O inimigo anda: vale onde ele está agora, não a casa em que nasceu.
  const visiveis = eventosVisiveis(e).filter((ev) => todas.has(indiceDe(lado, posicaoDe(e, ev))));
  const fogo = eventosVisiveis(e).find((ev) => ev.tipo === 'descanso');
  const pedra = fogo && assentos(e, fogo).find((p) => todas.has(indiceDe(lado, p)));
  const descanso = pedra && (noAcampamento(e) ? ({ tipo: 'descansar' } as const) : ir(pedra));

  const premio = visiveis.find(
    (ev) =>
      (ev.tipo === 'bau' || ev.tipo === 'reliquia' || ev.tipo === 'aventureiro') && seguras.has(indiceDe(lado, ev.posicao)),
  );
  if (premio) return ir(premio.posicao);

  // Caiu por um alçapão: assim que vê a escada, volta ao andar que está sendo medido.
  const saida = e.acima && escadaDe(e.mapa)?.pe;
  if (saida && revelada(e, saida) && todas.has(indiceDe(lado, saida))) return mesmoPonto(saida, e.posicao) ? { tipo: 'subir' } : ir(saida);

  const fronteira = beiraDoDesconhecido(e, seguras.keys(), iluminadas);
  if (fronteira) return ir(fronteira);

  if (mediaDePv(e) < PV_PARA_LUTAR && descanso) return descanso;

  const luta = visiveis.find((ev) => ehLuta(ev) && ev.tipo !== 'boss');
  if (luta) return ir(posicaoDe(e, luta));
  if (descanso) return descanso;

  const boss = visiveis.find((ev) => ev.tipo === 'boss');
  // Guarda os elixires para o boss, e bebe todos antes dele.
  if (boss && !e.temChave && elixires === 'boss' && elixir) return { tipo: 'usar_elixir', item: elixir };
  if (boss) return ir(posicaoDe(e, boss));

  if (e.temChave) {
    const escada = escadaDe(e.mapa);
    return escada && !mesmoPonto(escada.pe, e.posicao) ? ir(escada.pe) : null;
  }
  const alemDoPerigo = beiraDoDesconhecido(e, todas, iluminadas);
  if (alemDoPerigo) return ir(alemDoPerigo);
  // Só sobra chão além de uma armadilha conhecida: chega ao lado dela e tenta desarmar.
  for (const i of todas) {
    const p = pontoDe(lado, i);
    const armadilha = vizinhos(lado, p).map((v) => armadilhaEm(e, v)).find((ev) => ev !== undefined);
    if (armadilha) return mesmoPonto(p, e.posicao) ? { tipo: 'desarmar', evento: armadilha.id } : ir(p);
  }
  // O inimigo que falta saiu da parte já vista: espera ele voltar.
  if (eventosVisiveis(e).some(ehLuta)) return { tipo: 'esperar', ms: EXPLORACAO.passoGrupoMs };
  throw new Error(`Sem ação possível (semente ${e.semente}, andar ${e.andar})`);
}

/** Casa mais próxima que encosta em algo ainda não revelado; com `iluminadas`, a que a tocha ainda não alcançou. */
function beiraDoDesconhecido(e: EstadoIncursao, casas: Iterable<number>, iluminadas: Set<number> | null): Ponto | null {
  for (const i of casas) {
    const p = pontoDe(e.mapa.lado, i);
    if (iluminadas?.has(i) === false || vizinhos(e.mapa.lado, p).some((v) => !revelada(e, v))) return p;
  }
  return null;
}

function decidirPocao(e: EstadoIncursao): AcaoIncursao | null {
  const caido = e.grupo.find((m) => m.pv === 0);
  if (caido && e.inventario.pocao_reviver > 0) {
    return { tipo: 'usar_pocao', item: 'pocao_reviver', alvo: caido.personagem.id };
  }
  // O envenenado ainda vai perder o resto do veneno: bebe antes.
  const ferido = e.grupo.find((m, i) => m.pv > 0 && fracaoPv(e, i) < PV_PARA_POCAO + m.veneno * ARMADILHAS.veneno.dano);
  if (ferido && e.inventario.pocao_vida > 0) {
    return { tipo: 'usar_pocao', item: 'pocao_vida', alvo: ferido.personagem.id };
  }
  const semMana = e.grupo.find((m, i) => m.pv > 0 && fracaoPm(e, i) < PM_PARA_POCAO);
  if (semMana && e.inventario.pocao_mana > 0) {
    return { tipo: 'usar_pocao', item: 'pocao_mana', alvo: semMana.personagem.id };
  }
  return null;
}
