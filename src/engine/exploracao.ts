import { ARMADILHAS, EXPLORACAO as X } from './dados/balanceamento';
import { EFEITO_DA_RELIQUIA } from './dados/reliquias';
import { CHAO, FUNDO, PORTA_SECRETA, indiceDe, mesmoPonto, ocupa, pontoDe, vizinhos } from './mapa';
import type { EstadoIncursao, EventoMapa, Ponto, TipoEventoMapa } from './types';

const LUTAS: TipoEventoMapa[] = ['luta', 'emboscada', 'boss', 'invasores'];
const SEGREDOS: TipoEventoMapa[] = ['emboscada', 'armadilha', 'porta_secreta'];

export const ehLuta = (e: EventoMapa): boolean => LUTAS.includes(e.tipo);
/** O jato de fogo nunca se esconde: passa-se na hora certa. */
export const ehSegredo = (e: EventoMapa): boolean => SEGREDOS.includes(e.tipo) && e.armadilha !== 'jato';

/** Eventos que o jogador já vê e ainda não resolveu. */
export function eventosVisiveis(e: EstadoIncursao): EventoMapa[] {
  return e.mapa.eventos.filter(
    (ev) => e.conhecidos.includes(ev.id) && !e.resolvidos.includes(ev.id),
  );
}

/** Armadilhas que já não fazem mal, com a marca que deixaram no chão. */
export function armadilhasUsadas(e: EstadoIncursao): { evento: EventoMapa; desarmada: boolean }[] {
  return e.mapa.eventos
    .filter((ev) => ev.tipo === 'armadilha' && e.resolvidos.includes(ev.id))
    .map((evento) => ({ evento, desarmada: e.desarmadas.includes(evento.id) }));
}

/** A armadilha que o jogador vê nesta casa: fecha o caminho até alguém tentar desarmá-la. O jato não fecha. */
export const armadilhaEm = (e: EstadoIncursao, p: Ponto): EventoMapa | undefined =>
  eventosVisiveis(e).find((ev) => ev.tipo === 'armadilha' && ev.armadilha !== 'jato' && ocupa(ev, p));

/** O jato de fogo desta casa, que o jogador já viu e ninguém desligou. */
export const jatoEm = (e: EstadoIncursao, p: Ponto): EventoMapa | undefined =>
  eventosVisiveis(e).find((ev) => ev.armadilha === 'jato' && ocupa(ev, p));

/** `em` é a `posicao` do evento, a mesma para todas as casas dele. Em que ponto do ritmo o jato está quando o relógio do andar marca `relogio`, e quanto falta para acender ou apagar. */
export function ritmoDoJato(em: Ponto, relogio: number): { aceso: boolean; falta: number } {
  const { acesoMs, apagadoMs } = ARMADILHAS.jato;
  // Cada um no seu tempo: dois no mesmo corredor não acendem juntos.
  const atraso = (em.x * 7 + em.y * 13) * 100;
  const fase = (relogio + atraso) % (acesoMs + apagadoMs);
  return fase < acesoMs ? { aceso: true, falta: acesoMs - fase } : { aceso: false, falta: acesoMs + apagadoMs - fase };
}

/** Lava, água ou vazio: vê-se por cima, e não se pisa. */
export const ehFundo = (e: Pick<EstadoIncursao, 'mapa'>, p: Ponto): boolean => e.mapa.casas[p.y]?.[p.x] === FUNDO;

/** Casa sem parede: a luz passa. Porta secreta só depois de descoberta. */
export function aberta(e: EstadoIncursao, p: Ponto): boolean {
  const casa = e.mapa.casas[p.y]?.[p.x];
  if (casa === CHAO || casa === FUNDO) return true;
  if (casa !== PORTA_SECRETA) return false;
  return e.mapa.eventos.some((ev) => mesmoPonto(ev.posicao, p) && e.conhecidos.includes(ev.id));
}

/** Casa em que dá para pisar. */
export const transitavel = (e: EstadoIncursao, p: Ponto): boolean => aberta(e, p) && !ehFundo(e, p) && !queima(e, p);

/** A fogueira do acampamento, que o jogador já achou: continua acesa depois do descanso. */
export const fogueira = (e: EstadoIncursao): EventoMapa | undefined =>
  e.mapa.eventos.find((ev) => ev.tipo === 'descanso' && e.conhecidos.includes(ev.id));

/** As pedras em volta da fogueira: uma de cada lado, onde há chão. */
export const assentos = (e: EstadoIncursao, fogo: EventoMapa): Ponto[] =>
  vizinhos(e.mapa.lado, fogo.posicao).filter((p) => aberta(e, p) && !ehFundo(e, p));

/**
 * O grupo está no acampamento: numa das pedras. Em cima da fogueira também vale, porque andares salvos antes das
 * pedras deixavam parar nela.
 */
export function noAcampamento(e: EstadoIncursao): EventoMapa | undefined {
  const fogo = fogueira(e);
  return fogo && [fogo.posicao, ...assentos(e, fogo)].some((p) => mesmoPonto(p, e.posicao)) ? fogo : undefined;
}

/**
 * Ninguém pisa na fogueira se dá para dar a volta nela. Num andar salvo de sala menor não dá, e bloquear fecharia
 * o caminho.
 */
function queima(e: EstadoIncursao, p: Ponto): boolean {
  if (!e.mapa.eventos.some((ev) => ev.tipo === 'descanso' && mesmoPonto(ev.posicao, p))) return false;
  return [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => e.mapa.casas[p.y + dy]?.[p.x + dx] === CHAO));
}

export const revelada = (e: EstadoIncursao, p: Ponto): boolean =>
  e.reveladas[indiceDe(e.mapa.lado, p)] === true;

/** Onde o evento está agora: o inimigo anda; o resto fica na casa do evento. */
export function posicaoDe(e: EstadoIncursao, evento: EventoMapa): Ponto {
  return (ehLuta(evento) && e.inimigos[evento.id]?.posicao) || evento.posicao;
}

/** Grupo e inimigo se encontram: dentro do alcance (hoje, a mesma casa). */
export const encostam = (a: Ponto, b: Ponto): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= X.alcanceInimigo;

/** O evento dispara com o grupo nesta casa? Encostar no inimigo já começa a luta. */
export function alcanca(e: EstadoIncursao, evento: EventoMapa, p: Ponto): boolean {
  return ehLuta(evento) ? encostam(posicaoDe(e, evento), p) : ocupa(evento, p);
}

/** Casas que a tocha ilumina: dentro do raio e sem parede no caminho. */
export function casasIluminadas(e: EstadoIncursao, raio: number): Ponto[] {
  const { x: cx, y: cy } = e.posicao;
  const casas: Ponto[] = [];
  for (let y = Math.max(0, cy - raio); y <= Math.min(e.mapa.lado - 1, cy + raio); y++) {
    for (let x = Math.max(0, cx - raio); x <= Math.min(e.mapa.lado - 1, cx + raio); x++) {
      if (temLinhaDeVisao(e, e.posicao, { x, y })) casas.push({ x, y });
    }
  }
  return casas;
}

/**
 * Linha de Bresenham; só as casas intermediárias bloqueiam, então a parede em si é vista. Entre duas paredes que só se
 * tocam na quina não se vê: mostraria o corredor de uma sala secreta ainda não achada.
 */
export function temLinhaDeVisao(e: EstadoIncursao, de: Ponto, ate: Ponto): boolean {
  const dx = Math.abs(ate.x - de.x);
  const dy = -Math.abs(ate.y - de.y);
  const p = { ...de };
  let erro = dx + dy;
  while (!mesmoPonto(p, ate)) {
    if (!mesmoPonto(p, de) && !aberta(e, p)) return false;
    const antes = { ...p };
    const dobro = 2 * erro;
    if (dobro >= dy) {
      erro += dy;
      p.x += Math.sign(ate.x - de.x);
    }
    if (dobro <= dx) {
      erro += dx;
      p.y += Math.sign(ate.y - de.y);
    }
    const naDiagonal = p.x !== antes.x && p.y !== antes.y;
    if (naDiagonal && aberta(e, p) && !aberta(e, { x: p.x, y: antes.y }) && !aberta(e, { x: antes.x, y: p.y })) return false;
  }
  return true;
}

/**
 * Casas reveladas alcançáveis, da mais perto para a mais longe, com a casa anterior de cada uma.
 * Não entra nas `evitadas` nem em armadilha à vista.
 */
export function alcancaveis(
  e: EstadoIncursao,
  evitadas: (p: Ponto) => boolean = () => false,
): Map<number, number> {
  const { lado } = e.mapa;
  const armadilhas = eventosVisiveis(e).filter((ev) => ev.tipo === 'armadilha' && ev.armadilha !== 'jato');
  const anterior = new Map([[indiceDe(lado, e.posicao), -1]]);
  for (const atual of anterior.keys()) {
    for (const v of vizinhos(lado, pontoDe(lado, atual))) {
      const i = indiceDe(lado, v);
      if (!anterior.has(i) && revelada(e, v) && transitavel(e, v) && !evitadas(v) && !armadilhas.some((ev) => ocupa(ev, v))) {
        anterior.set(i, atual);
      }
    }
  }
  return anterior;
}

/** Onde a Pedra do Eco deixa chegar: qualquer chão já visto, sem inimigo nem armadilha à vista. */
export function destinosDoTeletransporte(e: EstadoIncursao): Ponto[] {
  if (e.reliquia !== 'pedra_eco' || e.reliquiaUsada) return [];
  const perigosa = perigosoPara(e);
  return e.reveladas.flatMap((vista, i) => {
    const p = pontoDe(e.mapa.lado, i);
    return vista && !mesmoPonto(p, e.posicao) && transitavel(e, p) && !perigosa(p) ? [p] : [];
  });
}

/** Aonde a Bússola do Viajante leva: o que já foi visto e a que se chega sem passar por perigo à vista. */
export function destinosDaBussola(e: EstadoIncursao): Ponto[] {
  if (e.reliquia !== 'bussola') return [];
  return [...alcancaveis(e, perigosoPara(e)).keys()].map((i) => pontoDe(e.mapa.lado, i)).filter((p) => !mesmoPonto(p, e.posicao));
}

/** Quanto o grupo leva para andar uma casa: mais com a runa de gelo, menos com as Botas do Vento. */
export const passoDoGrupo = (e: Pick<EstadoIncursao, 'gelado' | 'reliquia'>): number =>
  Math.round((e.gelado ? ARMADILHAS.gelo.passoMs : X.passoGrupoMs) * (e.reliquia === 'botas' ? 1 - EFEITO_DA_RELIQUIA.botas.passo : 1));

/** Faz mal ao grupo se ele passar perto. */
export const ehPerigo = (ev: EventoMapa): boolean => ehLuta(ev) || ev.tipo === 'armadilha';

/** Casas onde um inimigo ou armadilha que o jogador já vê dispararia. */
export function perigosoPara(e: EstadoIncursao, destino?: Ponto): (p: Ponto) => boolean {
  const perigos = eventosVisiveis(e).filter(
    (ev) => ehPerigo(ev) && !(destino !== undefined && alcanca(e, ev, destino)),
  );
  return (p) => perigos.some((ev) => alcanca(e, ev, p));
}

/**
 * Caminho por casas reveladas, sem a casa atual. Desvia dos perigos visíveis quando há outro
 * caminho; `null` se o destino não é alcançável ou se só dá para chegar por uma armadilha à vista.
 */
export function caminho(e: EstadoIncursao, destino: Ponto): Ponto[] | null {
  const { lado } = e.mapa;
  const fim = indiceDe(lado, destino);
  const seguro = alcancaveis(e, perigosoPara(e, destino));
  const anterior = seguro.has(fim) ? seguro : alcancaveis(e);
  if (!anterior.has(fim)) return null;
  const rota: Ponto[] = [];
  for (let i = fim; anterior.get(i) !== -1; i = anterior.get(i) ?? -1) rota.unshift(pontoDe(lado, i));
  return rota;
}
