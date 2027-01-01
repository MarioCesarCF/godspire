import { ARMADILHAS, MAPA as M, PLANTAS, type Planta } from './dados/balanceamento';
import { biomaDoAndar } from './dados/biomas';
import { CHAO, FUNDO, PAREDE, PORTA_SECRETA, casasDaSala, centro, distancia, escrever, indiceDe, ler, mesmoPonto, passosDesde, pontoDe, vizinhos, type Grade } from './grade';
import { cavarAndar, salaNoBloco, type Escavado } from './plantas';
import { criarRng, derivarSemente, sortear, type Rng } from './rng';
import type { ArmadilhaId, BiomaId, EventoMapa, Mapa, Ponto, Sala, TipoEventoMapa } from './types';

/** As medidas do andar: as do topo são maiores. */
const medidasDe = (andar: number) => (andar >= M.topo.desde ? { ...M, ...M.topo } : M);
export type Medidas = ReturnType<typeof medidasDe>;

export { CHAO, FUNDO, PAREDE, PORTA_SECRETA, distancia, indiceDe, mesmoPonto, pontoDe, vizinhos } from './grade';

/** A porta da escada e a casa em frente a ela, de onde se sobe. */
export interface Escada {
  porta: Ponto;
  pe: Ponto;
}

/**
 * A porta fica numa parede da sala do guardião, de preferência a que se vê de mais longe e fora da casa dele. Sai só do
 * mapa: vale também para os andares já salvos.
 */
export function escadaDe({ lado, casas, salas, eventos }: Mapa): Escada | undefined {
  const guardiao = eventos.find((ev) => ev.tipo === 'boss')?.posicao;
  if (!guardiao) return undefined;
  const casa = (p: Ponto): string | undefined => casas[p.y]?.[p.x];
  const sala = salas.find((s) => casasDaSala(s).some((p) => mesmoPonto(p, guardiao)));
  // Sem parede livre, a escada fica onde o guardião estava.
  let melhor: Escada & { nota: number } = { porta: guardiao, pe: guardiao, nota: -1 };
  for (const pe of sala ? casasDaSala(sala) : [guardiao]) {
    if (casa(pe) !== CHAO) continue;
    for (const porta of vizinhos(lado, pe)) {
      if (casa(porta) !== PAREDE) continue;
      const [dx, dy] = [pe.x - porta.x, pe.y - porta.y];
      let vista = 0;
      while (casa({ x: pe.x + dx * (vista + 1), y: pe.y + dy * (vista + 1) }) === CHAO) vista++;
      // Com parede dos dois lados, a porta não fica espremida numa quina.
      const inteira = [-1, 1].every((l) => casa({ x: porta.x + dy * l, y: porta.y + dx * l }) === PAREDE);
      const nota = (mesmoPonto(pe, guardiao) ? 0 : 100) + (inteira ? 50 : 0) + vista;
      if (nota > melhor.nota) melhor = { porta, pe, nota };
    }
  }
  return { porta: melhor.porta, pe: melhor.pe };
}

/** A parede ao lado da armadilha, de onde saem os espinhos ou o fogo. Um andar antigo pode ter armadilha longe das paredes. */
export function paredeDaArmadilha(mapa: Mapa, armadilha: Ponto): Ponto | undefined {
  const porta = escadaDe(mapa)?.porta;
  return vizinhos(mapa.lado, armadilha).find(
    (p) => mapa.casas[p.y]?.[p.x] === PAREDE && !(porta && mesmoPonto(p, porta)),
  );
}

/** Todas as casas do evento: só a armadilha de passagem larga tem mais de uma. */
export const casasDoEvento = (ev: EventoMapa): Ponto[] => [ev.posicao, ...(ev.tambemEm ?? [])];
export const ocupa = (ev: EventoMapa, p: Ponto): boolean => casasDoEvento(ev).some((c) => mesmoPonto(c, p));

type RegraDeArmadilha = { desde: number; bioma?: BiomaId; maximoPorAndar?: number; foraDe?: readonly BiomaId[] };

/** O tipo de cada armadilha do andar. Semente própria: não muda o resto do mapa. */
function tiposDeArmadilha(semente: number, andar: number): ArmadilhaId[] {
  const rng = criarRng(derivarSemente(semente, andar, 'armadilhas'));
  const bioma = biomaDoAndar(andar).id;
  const regras = Object.entries(ARMADILHAS) as [ArmadilhaId, RegraDeArmadilha][];
  const abertas = regras.filter(([, r]) => andar >= r.desde && !r.foraDe?.includes(bioma));
  const daqui = abertas.find(([, r]) => r.bioma === bioma)?.[0];
  const tipos: ArmadilhaId[] = daqui && rng.chance(M.chanceArmadilhaDoBioma) ? [daqui] : [];
  while (tipos.length < medidasDe(andar).armadilhas) {
    const cabem = abertas.filter(([id, r]) => tipos.filter((t) => t === id).length < (r.maximoPorAndar ?? Infinity));
    tipos.push(sortear(rng, cabem.map(([id]) => id)));
  }
  return tipos;
}

const PREFIXO_PATRULHA = 'patrulha-';
export const ehPatrulha = (ev: EventoMapa): boolean => ev.id.startsWith(PREFIXO_PATRULHA);

/** Uma para cada alarme do andar, na casa livre mais perto dele que não esteja à vista. Só entra em cena se ele tocar. */
export function comPatrulhas(mapa: Mapa): Mapa {
  const eventos = [...mapa.eventos];
  const grade = mapa.casas.map((linha) => [...linha]);
  for (const alarme of mapa.eventos.filter((ev) => ev.armadilha === 'alarme')) {
    const perto = [...passosDesde(grade, alarme.posicao)].find(
      ([i, passos]) => passos >= ARMADILHAS.alarme.patrulhaLonge && !eventos.some((ev) => ocupa(ev, pontoDe(mapa.lado, i))),
    );
    if (perto) eventos.push({ id: `${PREFIXO_PATRULHA}${alarme.id}`, tipo: 'luta', posicao: pontoDe(mapa.lado, perto[0]) });
  }
  return { ...mapa, eventos };
}

/** A que atende este alarme. */
export const patrulhaDe = (mapa: Mapa, alarme: EventoMapa): EventoMapa | undefined =>
  mapa.eventos.find((ev) => ev.id === `${PREFIXO_PATRULHA}${alarme.id}`);

/** Onde cai quem vem de `de`, no andar de cima: a casa mais perto dali, longe dos inimigos. */
export function casaDaQueda(mapa: Mapa, de: Ponto): Ponto {
  const grade = mapa.casas.map((linha) => [...linha]);
  const longe = (a: Ponto, b: Ponto): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const casas = [...passosDesde(grade, mapa.entrada).keys()]
    .map((i) => pontoDe(mapa.lado, i))
    .filter((p) => mapa.eventos.every((ev) => casasDoEvento(ev).every((c) => distancia(c, p) >= ARMADILHAS.alcapao.longeDeInimigo)));
  return casas.reduce((melhor, p) => (longe(p, de) < longe(melhor, de) ? p : melhor), casas[0] ?? mapa.entrada);
}

/** Andar completo a partir da semente da incursão e do número do andar. A planta é a do bioma. */
export function gerarMapa(semente: number, andar: number, garantirAventureiro = false): Mapa {
  const rng = criarRng(derivarSemente(semente, andar, 'mapa'));
  const medidas = medidasDe(andar);
  const planta = PLANTAS[biomaDoAndar(andar).id];
  const temDescanso = andar < M.descansoRaroDesde || andar % M.descansoUmACada === 0;
  const { grade, salas, entrada, guardiao, acampamento } = cavarAndar(planta, medidas, temDescanso, rng);
  const lado = grade.length;

  const salaSecreta = rng.chance(M.chanceSalaSecreta) ? criarSalaSecreta(grade, medidas, rng) : null;
  return {
    lado,
    casas: grade.map((linha) => linha.join('')),
    salas: salaSecreta ? [...salas, salaSecreta.sala] : salas,
    entrada: centro(entrada),
    eventos: posicionarEventos(grade, { salas, entrada, guardiao, acampamento }, salaSecreta, garantirAventureiro, rng, andar, medidas, tiposDeArmadilha(semente, andar), planta),
  };
}

interface SalaSecreta {
  sala: Sala;
  porta: Ponto;
}

/**
 * Sala num bloco em que ela caiba, ligada ao resto só por uma porta secreta. O corredor dela fica atrás da
 * porta e nunca encosta em outro chão. Devolve `null` se nenhum bloco servir.
 */
function criarSalaSecreta(grade: Grade, medidas: Medidas, rng: Rng): SalaSecreta | null {
  const lado = grade.length;
  const encostaNoChao = (p: Ponto): boolean =>
    vizinhos(lado, p).some((v) => ler(grade, v) === CHAO);

  for (const bloco of rng.embaralhar(Array.from({ length: medidas.malha ** 2 }, (_, i) => i))) {
    const sala = salaNoBloco(bloco, medidas.malha, [M.ladoSalaMin, M.ladoSalaMax], rng);
    if (casasDaSala(sala, -1).some((p) => ler(grade, p) !== PAREDE)) continue;

    // Busca em largura a partir da sala, por dentro da parede, até encostar num chão existente.
    const daSala = new Set(casasDaSala(sala).map((p) => indiceDe(lado, p)));
    const anterior = new Map<number, number>([...daSala].map((i) => [i, -1]));
    for (const atual of anterior.keys()) {
      for (const v of vizinhos(lado, pontoDe(lado, atual))) {
        const i = indiceDe(lado, v);
        const naBorda = v.x === 0 || v.y === 0 || v.x === lado - 1 || v.y === lado - 1;
        // Pela lava ou pelo vazio se veria o corredor escondido.
        if (anterior.has(i) || naBorda || ler(grade, v) !== PAREDE || vizinhos(lado, v).some((f) => ler(grade, f) === FUNDO)) continue;
        anterior.set(i, atual);
        if (!encostaNoChao(v)) continue;
        for (let c = atual; !daSala.has(c); c = anterior.get(c) ?? -1) {
          escrever(grade, pontoDe(lado, c), CHAO);
        }
        for (const p of casasDaSala(sala)) escrever(grade, p, CHAO);
        escrever(grade, v, PORTA_SECRETA);
        return { sala, porta: v };
      }
    }
  }
  return null;
}

function posicionarEventos(
  grade: Grade,
  { salas, entrada: salaDaEntrada, guardiao: salaBoss, acampamento }: Omit<Escavado, 'grade'>,
  secreta: SalaSecreta | null,
  garantirAventureiro: boolean,
  rng: Rng,
  andar: number,
  { lutas }: Medidas,
  armadilhas: ArmadilhaId[],
  planta: Planta,
): EventoMapa[] {
  const lado = grade.length;
  const entrada = centro(salaDaEntrada);
  const eventos: EventoMapa[] = [];
  const ocupadas = new Set([indiceDe(lado, entrada)]);
  const contagem = new Map<string, number>();
  const por = (tipo: TipoEventoMapa, candidatas: Ponto[], prefixo: string = tipo): void => {
    const serve = (p: Ponto): boolean => ler(grade, p) === (tipo === 'porta_secreta' ? PORTA_SECRETA : CHAO);
    const posicao = rng.embaralhar(candidatas).find((p) => !ocupadas.has(indiceDe(lado, p)) && serve(p));
    if (!posicao) return;
    const n = (contagem.get(prefixo) ?? 0) + 1;
    contagem.set(prefixo, n);
    ocupadas.add(indiceDe(lado, posicao));
    eventos.push({ id: `${prefixo}-${n}`, tipo, posicao });
  };

  const passos = passosDesde(grade, entrada);
  const outras = salas.filter((s) => s !== salaDaEntrada && s !== salaBoss && s !== acampamento);
  por('boss', [centro(salaBoss)]);

  // O acampamento é uma sala à parte das lutas: nunca fica guardado. As pedras em volta do fogo ficam livres.
  if (acampamento) {
    por('descanso', [centro(acampamento)]);
    for (const pedra of vizinhos(lado, centro(acampamento))) ocupadas.add(indiceDe(lado, pedra));
  }
  for (const sala of rng.embaralhar(outras).slice(0, lutas)) por('luta', casasDaSala(sala));

  const comuns = [...outras, ...(acampamento ? [acampamento] : [])].flatMap((s) => casasDaSala(s));
  for (let i = 0; i < M.baus; i++) por('bau', comuns);
  if (rng.chance(M.chanceAventureiro) || garantirAventureiro) por('aventureiro', comuns);
  if (secreta) {
    por('porta_secreta', [secreta.porta]);
    por('bau', casasDaSala(secreta.sala), 'bau_secreto');
  }

  const deSala = new Set(salas.flatMap((s) => casasDaSala(s)).map((p) => indiceDe(lado, p)));
  const corredores = [...passos.keys()]
    .filter((i) => !deSala.has(i))
    .map((i) => pontoDe(lado, i))
    .filter((p) => distancia(p, entrada) > M.folgaDaEntrada);
  const emboscadas = M.emboscadas + (andar >= M.emboscadaExtraDesde ? 1 : 0);
  for (let i = 0; i < emboscadas; i++) por('emboscada', corredores);
  const faixas = rng.embaralhar(faixasDoCorredor(grade, corredores));
  const postas: Ponto[] = [];
  const encosta = (p: Ponto): boolean => vizinhos(lado, p).some((v) => ler(grade, v) === PAREDE);
  const trono = centro(salaBoss);
  /** O fogo sai da parede, e a pedra pende do teto. Os espinhos, sem parede, saem do chão. */
  const combina = (armadilha: ArmadilhaId, faixa: Ponto[]): boolean =>
    armadilha === 'jato' ? faixa.some(encosta) : armadilha !== 'pedra' || !faixa.some((p) => sobTetoAlto(grade, planta, entrada, trono, p));
  const faixaPara = (armadilha: ArmadilhaId, folga: number): Ponto[] | undefined =>
    faixas.find((casas) => casas.every((p) => !ocupadas.has(indiceDe(lado, p)) && postas.every((q) => distancia(p, q) >= folga)) && combina(armadilha, casas));
  armadilhas.forEach((sorteada, n) => {
    // Sem lugar para a sorteada, os espinhos, que cabem em todos. Num andar apertado, duas ficam perto uma da outra.
    for (const [armadilha, folga] of [[sorteada, M.armadilhaLarga.folga], ['espinhos', M.armadilhaLarga.folga], ['espinhos', 1]] as const) {
      const faixa = faixaPara(armadilha, folga);
      const posicao = faixa && (faixa.find(encosta) ?? faixa[0]);
      if (!posicao) continue;
      postas.push(...faixa);
      for (const p of faixa) ocupadas.add(indiceDe(lado, p));
      const tambemEm = faixa.filter((p) => p !== posicao);
      eventos.push({ id: `armadilha-${n + 1}`, tipo: 'armadilha', posicao, armadilha, ...(tambemEm.length > 0 && { tambemEm }) });
      return;
    }
  });
  return eventos;
}

/**
 * Fora das salas, onde o teto sobe ou se abre para o céu: em volta da lava, da água e do vazio, até a largura do corredor,
 * e na avenida até o trono. Quem desenha as alturas (`ui/alturas.ts`) usa esta mesma conta.
 */
export function sobTetoAlto(casas: readonly (string | readonly string[])[], planta: Planta, entrada: Ponto, trono: Ponto | undefined, p: Ponto): boolean {
  if (planta.disposicao === 'avenida' && trono?.x === entrada.x && Math.abs(p.x - trono.x) <= 1 && p.y > trono.y && p.y < entrada.y) return true;
  const { largura } = planta.corredor;
  for (let y = p.y - largura; y <= p.y + largura; y++) {
    for (let x = p.x - largura; x <= p.x + largura; x++) if (casas[y]?.[x] === FUNDO) return true;
  }
  return false;
}

/**
 * Os lugares em que uma armadilha fecha a passagem: de uma beirada à outra de um trecho reto de corredor, em até
 * `armadilhaLarga.ate` casas, onde quem quisesse passar por outro lado teria de dar uma volta grande.
 */
function faixasDoCorredor(grade: Grade, corredores: Ponto[]): Ponto[][] {
  const maxima = M.armadilhaLarga.ate;
  const lado = grade.length;
  const doCorredor = new Set(corredores.map((p) => indiceDe(lado, p)));
  const chao = (p: Ponto): boolean => ler(grade, p) === CHAO;
  const fechada = (p: Ponto): boolean => [PAREDE, FUNDO].includes(ler(grade, p));
  return corredores.flatMap((inicio) =>
    [{ x: 1, y: 0 }, { x: 0, y: 1 }].flatMap(({ x, y }) => {
      if (!fechada({ x: inicio.x - x, y: inicio.y - y })) return [];
      const casas: Ponto[] = [];
      let p = inicio;
      for (; chao(p) && casas.length <= maxima; p = { x: p.x + x, y: p.y + y }) casas.push(p);
      if (casas.length > maxima || !fechada(p) || !casas.every((c) => doCorredor.has(indiceDe(lado, c)))) return [];
      // Atravessa-se na outra direção: `y` e `x` trocados.
      const [antes, depois] = [-1, 1].map((s) => casas.map((c) => ({ x: c.x + s * y, y: c.y + s * x }))) as [Ponto[], Ponto[]];
      if (![...antes, ...depois].every(chao)) return [];
      return daVolta(grade, casas, antes, depois) >= M.armadilhaLarga.volta ? [casas] : [];
    }),
  );
}

/** Quantos passos de um lado ao outro da faixa sem passar por ela; para de contar em `armadilhaLarga.volta`. */
function daVolta(grade: Grade, faixa: Ponto[], antes: Ponto[], depois: Ponto[]): number {
  const lado = grade.length;
  const vistas = new Set([...faixa, ...antes].map((p) => indiceDe(lado, p)));
  const fim = new Set(depois.map((p) => indiceDe(lado, p)));
  let beira = antes;
  for (let passos = 1; passos < M.armadilhaLarga.volta && beira.length > 0; passos++) {
    beira = beira.flatMap((p) => vizinhos(lado, p)).filter((v) => {
      const i = indiceDe(lado, v);
      if (vistas.has(i) || ler(grade, v) !== CHAO) return false;
      vistas.add(i);
      return true;
    });
    if (beira.some((p) => fim.has(indiceDe(lado, p)))) return passos;
  }
  return M.armadilhaLarga.volta;
}
