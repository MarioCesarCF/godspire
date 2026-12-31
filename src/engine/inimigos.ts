/** Inimigos que andam pelo andar: rondam a origem e, do andar 51 em diante, alguns perseguem o grupo. */
import { ARMADILHAS, EXPLORACAO, INVASORES } from './dados/balanceamento';
import { ehLuta, encostam, jatoEm, posicaoDe, ritmoDoJato, temLinhaDeVisao, transitavel } from './exploracao';
import { casasDoEvento, distancia, ehPatrulha, indiceDe, mesmoPonto, patrulhaDe, pontoDe, vizinhos } from './mapa';
import { criarRng, derivarSemente } from './rng';
import type { EstadoIncursao, EventoMapa, InimigoNoMapa, Ponto } from './types';

const I = EXPLORACAO.inimigos;

/** Anda sozinho: o guardião da escada não sai do lugar, e a emboscada espera escondida. */
export function anda(e: EstadoIncursao, ev: EventoMapa): boolean {
  if (!ehLuta(ev) || ev.tipo === 'boss' || e.resolvidos.includes(ev.id)) return false;
  return ev.tipo === 'luta' || ev.tipo === 'invasores' || e.conhecidos.includes(ev.id);
}

/** Vai atrás do grupo quando o vê de perto. Sorteado pela semente, sempre o mesmo para o mesmo andar. */
export function persegue(e: EstadoIncursao, ev: EventoMapa): boolean {
  if (ev.tipo !== 'luta' || e.andar < I.andarPerseguicao) return false;
  if (ehPatrulha(ev)) return true;
  return criarRng(derivarSemente(e.semente, e.andar, ev.id, 'persegue')).chance(I.fracaoPerseguidores);
}

/** Quem ainda não se mexeu está na origem, com o primeiro passo sorteado para não andarem juntos. */
function inimigoDe(e: EstadoIncursao, ev: EventoMapa): InimigoNoMapa {
  const guardado = e.inimigos[ev.id];
  if (guardado) return guardado;
  if (ev.tipo === 'invasores') {
    return { posicao: ev.posicao, espera: INVASORES.esperaInicialMs, perseguindo: true, passos: 0 };
  }
  const rng = criarRng(derivarSemente(e.semente, e.andar, ev.id, 'primeiro passo'));
  return { posicao: ev.posicao, espera: rng.entre(0, I.ritmoRondaMs), perseguindo: false, passos: 0 };
}

/** Quanto falta para o próximo inimigo dar um passo ou para o jato da casa do grupo acender; `undefined` se nada vem. */
export function proximoPasso(e: EstadoIncursao): number | undefined {
  const esperas = e.mapa.eventos.filter((ev) => anda(e, ev)).map((ev) => inimigoDe(e, ev).espera);
  const jato = jatoEm(e, e.posicao);
  if (jato) {
    const { aceso, falta } = ritmoDoJato(jato.posicao, e.relogio);
    esperas.push(falta + (aceso ? ARMADILHAS.jato.apagadoMs : 0));
  }
  return esperas.length > 0 ? Math.max(0, Math.min(...esperas)) : undefined;
}

/**
 * Passa `ms` no relógio dos inimigos, um passo de cada vez na ordem em que acontecem. Para no primeiro que encosta
 * no grupo e o devolve: o resto do tempo fica para depois da luta.
 */
export function avancarTempo(e: EstadoIncursao, ms: number): EventoMapa | undefined {
  const andantes = e.mapa.eventos.filter((ev) => anda(e, ev));
  for (const ev of andantes) e.inimigos[ev.id] = inimigoDe(e, ev);
  let restante = ms;
  for (;;) {
    let primeiro: EventoMapa | undefined;
    for (const ev of andantes) {
      if (!primeiro || (e.inimigos[ev.id]?.espera ?? 0) < (e.inimigos[primeiro.id]?.espera ?? 0)) primeiro = ev;
    }
    const proximo = primeiro && e.inimigos[primeiro.id];
    if (!primeiro || !proximo || proximo.espera > restante) break;
    const passou = proximo.espera;
    restante -= passou;
    for (const ev of andantes) {
      const i = e.inimigos[ev.id];
      if (i) i.espera -= passou;
    }
    darPasso(e, primeiro, proximo);
    if (encostam(proximo.posicao, e.posicao)) return primeiro;
  }
  for (const ev of andantes) {
    const i = e.inimigos[ev.id];
    if (i) i.espera -= restante;
  }
  return undefined;
}

/** Depois de um empate: volta para a origem e demora a andar de novo. */
export function voltarAOrigem(e: EstadoIncursao, ev: EventoMapa): void {
  const i = inimigoDe(e, ev);
  e.inimigos[ev.id] = { posicao: ev.posicao, perseguindo: false, espera: I.esperaAposEmpateMs, passos: i.passos };
}

/**
 * O alarme tocou: quem anda por perto corre até ele. Os invasores já vêm atrás do grupo. Sem ninguém para atender, entra
 * a patrulha dele. Devolve se foi ela que veio.
 */
export function atenderAlarme(e: EstadoIncursao, alarme: EventoMapa): boolean {
  if (chamarAte(e, alarme.posicao)) return false;
  const patrulha = patrulhaDe(e.mapa, alarme);
  if (!patrulha) return false;
  // Até aqui ela constava como resolvida: ninguém a via nem a encontrava.
  e.resolvidos = e.resolvidos.filter((id) => id !== patrulha.id);
  return chamarAte(e, alarme.posicao);
}

function chamarAte(e: EstadoIncursao, ponto: Ponto): boolean {
  const { alcance, passos } = ARMADILHAS.alarme;
  let vem = false;
  for (const ev of e.mapa.eventos) {
    if (!anda(e, ev) || ev.tipo === 'invasores' || distancia(posicaoDe(e, ev), ponto) > alcance) continue;
    const i = inimigoDe(e, ev);
    e.inimigos[ev.id] = { ...i, espera: Math.min(i.espera, I.ritmoPerseguicaoMs), alarme: { ponto, passos } };
    vem = true;
  }
  return vem;
}

function darPasso(e: EstadoIncursao, ev: EventoMapa, i: InimigoNoMapa): void {
  if (ev.tipo === 'invasores') {
    // Passam por tudo o que há no caminho: uma armadilha no corredor não os segura.
    i.passos++;
    i.posicao = rumo(e, i.posicao, e.posicao, (p) => transitavel(e, p)) ?? i.posicao;
    i.espera = INVASORES.ritmoMs;
    return;
  }
  const rng = criarRng(derivarSemente(e.semente, e.andar, ev.id, 'passo', i.passos));
  i.passos++;
  const livre = casaLivre(e, ev);
  if (persegue(e, ev)) {
    const longe = distancia(i.posicao, e.posicao);
    if (i.perseguindo && longe > I.distanciaLargar) i.perseguindo = false;
    else if (!i.perseguindo && longe <= I.distanciaPerceber && temLinhaDeVisao(e, i.posicao, e.posicao)) {
      i.perseguindo = true;
    }
  }
  if (i.perseguindo) {
    // Viu o grupo: o alarme não importa mais.
    delete i.alarme;
    i.posicao = rumo(e, i.posicao, e.posicao, livre) ?? i.posicao;
    i.espera = I.ritmoPerseguicaoMs;
    return;
  }
  if (i.alarme) {
    // Sem passagem (outro inimigo no corredor), espera; os passos contam mesmo assim, para ninguém ficar preso.
    i.posicao = rumo(e, i.posicao, i.alarme.ponto, livre) ?? i.posicao;
    i.espera = I.ritmoPerseguicaoMs;
    i.alarme.passos--;
    if (i.alarme.passos <= 0 || distancia(i.posicao, i.alarme.ponto) === 0) delete i.alarme;
    return;
  }
  i.espera = I.ritmoRondaMs * rng.entre(I.variacaoMin, I.variacaoMax);
  if (distancia(i.posicao, ev.posicao) > I.raioRonda) {
    i.posicao = rumo(e, i.posicao, ev.posicao, livre) ?? i.posicao;
    return;
  }
  if (rng.chance(I.chancePausa)) return;
  const [para] = rng.embaralhar(
    vizinhos(e.mapa.lado, i.posicao).filter((p) => livre(p) && distancia(p, ev.posicao) <= I.raioRonda),
  );
  if (para) i.posicao = para;
}

/** Chão sem outro inimigo e sem outro evento em aberto, fora o jato, que não os segura; a casa do grupo vale: entrar nela é o contato. */
function casaLivre(e: EstadoIncursao, quem: EventoMapa): (p: Ponto) => boolean {
  const ocupadas = e.mapa.eventos
    .filter((ev) => ev.id !== quem.id && ev.armadilha !== 'jato' && !e.resolvidos.includes(ev.id))
    .flatMap((ev) => (ehLuta(ev) ? [posicaoDe(e, ev)] : casasDoEvento(ev)));
  return (p) => transitavel(e, p) && !ocupadas.some((o) => mesmoPonto(o, p));
}

/** Primeira casa do caminho mais curto até `alvo` (que pode estar ocupado); `undefined` se não há caminho. */
function rumo(e: EstadoIncursao, de: Ponto, alvo: Ponto, livre: (p: Ponto) => boolean): Ponto | undefined {
  if (mesmoPonto(de, alvo)) return undefined;
  const { lado } = e.mapa;
  const fim = indiceDe(lado, alvo);
  const anterior = new Map([[indiceDe(lado, de), -1]]);
  for (const atual of anterior.keys()) {
    if (atual === fim) break;
    for (const v of vizinhos(lado, pontoDe(lado, atual))) {
      const i = indiceDe(lado, v);
      if (!anterior.has(i) && (i === fim || livre(v))) anterior.set(i, atual);
    }
  }
  if (!anterior.has(fim)) return undefined;
  let passo = fim;
  while ((anterior.get(passo) ?? -1) !== indiceDe(lado, de)) passo = anterior.get(passo) ?? -1;
  return passo === fim && !livre(alvo) ? undefined : pontoDe(lado, passo);
}
