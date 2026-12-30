import { ARMADILHAS, MAPA as M } from './dados/balanceamento';
import { biomaDoAndar } from './dados/biomas';
import { criarRng, derivarSemente, sortear, type Rng } from './rng';
import type { ArmadilhaId, BiomaId, EventoMapa, Mapa, Ponto, Sala, TipoEventoMapa } from './types';

export const PAREDE = '#';
export const CHAO = '.';
export const PORTA_SECRETA = '+';

const LADO = M.malha * M.bloco;

type Grade = string[][];

export const indiceDe = (lado: number, p: Ponto): number => p.y * lado + p.x;
export const pontoDe = (lado: number, indice: number): Ponto => ({
  x: indice % lado,
  y: Math.floor(indice / lado),
});
export const mesmoPonto = (a: Ponto, b: Ponto): boolean => a.x === b.x && a.y === b.y;
/** Distância em casas contando diagonais. */
export const distancia = (a: Ponto, b: Ponto): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function vizinhos(lado: number, { x, y }: Ponto): Ponto[] {
  return [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ].filter((p) => p.x >= 0 && p.y >= 0 && p.x < lado && p.y < lado);
}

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

/** A parede ao lado da armadilha, de onde os espinhos saem. Um andar antigo pode ter armadilha longe das paredes. */
export function paredeDosEspinhos(mapa: Mapa, armadilha: Ponto): Ponto | undefined {
  const porta = escadaDe(mapa)?.porta;
  return vizinhos(mapa.lado, armadilha).find(
    (p) => mapa.casas[p.y]?.[p.x] === PAREDE && !(porta && mesmoPonto(p, porta)),
  );
}

const podeTerArmadilha = (id: ArmadilhaId, andar: number): boolean => {
  const { desde, foraDe = [] }: { desde: number; foraDe?: readonly BiomaId[] } = ARMADILHAS[id];
  return andar >= desde && !foraDe.includes(biomaDoAndar(andar).id);
};

/** O tipo de cada armadilha do andar. Semente própria: não muda o resto do mapa. */
function tiposDeArmadilha(semente: number, andar: number): ArmadilhaId[] {
  const rng = criarRng(derivarSemente(semente, andar, 'armadilhas'));
  const abertas = (Object.keys(ARMADILHAS) as ArmadilhaId[]).filter((id) => podeTerArmadilha(id, andar));
  const tipos: ArmadilhaId[] = [];
  for (let i = 0; i < M.armadilhas; i++) {
    const pedras = tipos.filter((t) => t === 'pedra').length;
    tipos.push(sortear(rng, abertas.filter((id) => id !== 'pedra' || pedras < ARMADILHAS.pedra.maximoPorAndar)));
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
      ([i, passos]) => passos >= ARMADILHAS.alarme.patrulhaLonge && !eventos.some((ev) => mesmoPonto(ev.posicao, pontoDe(LADO, i))),
    );
    if (perto) eventos.push({ id: `${PREFIXO_PATRULHA}${alarme.id}`, tipo: 'luta', posicao: pontoDe(LADO, perto[0]) });
  }
  return { ...mapa, eventos };
}

/** A que atende este alarme. */
export const patrulhaDe = (mapa: Mapa, alarme: EventoMapa): EventoMapa | undefined =>
  mapa.eventos.find((ev) => ev.id === `${PREFIXO_PATRULHA}${alarme.id}`);

/** Andar completo a partir da semente da incursão e do número do andar. */
export function gerarMapa(semente: number, andar: number, garantirAventureiro = false): Mapa {
  const rng = criarRng(derivarSemente(semente, andar, 'mapa'));
  const grade: Grade = Array.from({ length: LADO }, () => Array<string>(LADO).fill(PAREDE));

  const blocos = rng.embaralhar(Array.from({ length: M.malha ** 2 }, (_, i) => i));
  const quantidade = rng.inteiro(M.salasMin, M.salasMax - 1);
  const temDescanso = andar < M.descansoRaroDesde || andar % M.descansoUmACada === 0;
  // A primeira é a entrada; a segunda, num bloco qualquer, é a do acampamento.
  const salas = blocos
    .slice(0, quantidade)
    .map((bloco, i) => sortearSala(bloco, rng, temDescanso && i === 1 ? M.ladoAcampamento : undefined));
  const acampamento = temDescanso ? salas[1] : undefined;
  for (const sala of salas) cavarSala(grade, sala);
  ligarSalas(grade, salas, rng);

  const salaSecreta = rng.chance(M.chanceSalaSecreta)
    ? criarSalaSecreta(grade, blocos.slice(quantidade), rng)
    : null;

  const primeira = salas[0];
  if (!primeira) throw new Error('Mapa sem salas');
  const entrada = centro(primeira);
  return {
    lado: LADO,
    casas: grade.map((linha) => linha.join('')),
    salas: salaSecreta ? [...salas, salaSecreta.sala] : salas,
    entrada,
    eventos: posicionarEventos(grade, salas, acampamento, salaSecreta, entrada, garantirAventureiro, rng, andar, tiposDeArmadilha(semente, andar)),
  };
}

/** Sala dentro do bloco, sempre com uma parede de folga em volta. */
function sortearSala(bloco: number, rng: Rng, lado?: number): Sala {
  const largura = lado ?? rng.inteiro(M.ladoSalaMin, M.ladoSalaMax);
  const altura = lado ?? rng.inteiro(M.ladoSalaMin, M.ladoSalaMax);
  return {
    x: (bloco % M.malha) * M.bloco + rng.inteiro(1, M.bloco - 1 - largura),
    y: Math.floor(bloco / M.malha) * M.bloco + rng.inteiro(1, M.bloco - 1 - altura),
    largura,
    altura,
  };
}

const centro = (s: Sala): Ponto => ({
  x: s.x + Math.floor(s.largura / 2),
  y: s.y + Math.floor(s.altura / 2),
});

/** Casas da sala; `margem` descarta a borda (positiva) ou inclui o entorno (negativa). */
function casasDaSala(s: Sala, margem = 0): Ponto[] {
  const casas: Ponto[] = [];
  for (let y = s.y + margem; y < s.y + s.altura - margem; y++) {
    for (let x = s.x + margem; x < s.x + s.largura - margem; x++) casas.push({ x, y });
  }
  return casas;
}

const ler = (grade: Grade, p: Ponto): string => grade[p.y]?.[p.x] ?? PAREDE;
function escrever(grade: Grade, p: Ponto, casa: string): void {
  const linha = grade[p.y];
  if (linha) linha[p.x] = casa;
}

function cavarSala(grade: Grade, sala: Sala): void {
  for (const p of casasDaSala(sala)) escrever(grade, p, CHAO);
}

/** Liga cada sala à mais próxima já ligada e soma alguns corredores extras. */
function ligarSalas(grade: Grade, salas: Sala[], rng: Rng): void {
  const [primeira, ...restantes] = salas;
  if (!primeira) return;
  const rocha = sortearRocha(rng);
  const ligadas = [primeira];
  const passos = (a: Sala, b: Sala): number => {
    const [p, q] = [centro(a), centro(b)];
    return Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  };
  while (restantes.length > 0) {
    let melhor = { i: 0, de: primeira, passos: Infinity };
    restantes.forEach((sala, i) => {
      for (const de of ligadas) {
        const d = passos(de, sala);
        if (d < melhor.passos) melhor = { i, de, passos: d };
      }
    });
    const [sala] = restantes.splice(melhor.i, 1);
    if (!sala) break;
    cavarCorredor(grade, rocha, centro(melhor.de), centro(sala), M.corredor.chaoAoLigar);
    ligadas.push(sala);
  }
  for (let i = 0; i < M.corredoresExtras; i++) {
    const [a, b] = maiorVolta(grade, salas);
    cavarCorredor(grade, rocha, centro(a), centro(b), M.corredor.chaoAoDarVolta);
  }
}

/** As duas salas que mais ganham com um atalho: perto em linha reta, longe a pé. */
function maiorVolta(grade: Grade, salas: Sala[]): [Sala, Sala] {
  let melhor: { par: [Sala, Sala]; ganho: number } | undefined;
  for (const [i, a] of salas.entries()) {
    const p = centro(a);
    const passos = passosDesde(grade, p);
    for (const b of salas.slice(i + 1)) {
      const q = centro(b);
      const ganho = (passos.get(indiceDe(LADO, q)) ?? 0) - Math.abs(p.x - q.x) - Math.abs(p.y - q.y);
      if (!melhor || ganho > melhor.ganho) melhor = { par: [a, b], ganho };
    }
  }
  if (!melhor) throw new Error('Mapa sem salas para ligar');
  return melhor.par;
}

/** Quanto custa cavar cada casa: diferenças pequenas fazem o corredor serpentear. */
function sortearRocha(rng: Rng): number[] {
  return Array.from({ length: LADO ** 2 }, () => rng.inteiro(1, M.corredor.variacao));
}

/** Cavar aqui abriria um vão de 2 × 2, e o corredor deixaria de ser estreito. */
function alargaria(grade: Grade, { x, y }: Ponto): boolean {
  const [acima, aqui, abaixo] = [grade[y - 1], grade[y], grade[y + 1]];
  for (const lado of [x - 1, x + 1]) {
    if (aqui?.[lado] !== CHAO) continue;
    if (acima?.[x] === CHAO && acima[lado] === CHAO) return true;
    if (abaixo?.[x] === CHAO && abaixo[lado] === CHAO) return true;
  }
  return false;
}

/** Leste, sul, oeste e norte, como diferença de índice na grade. */
const PASSOS = [1, LADO, -1, -LADO];

/**
 * Caminho mais barato entre duas casas (Dijkstra por casa e direção de chegada), com uma casa de largura.
 * `custoChao` baixo aproveita o que já está cavado; alto abre um caminho novo, que dá a volta.
 */
function cavarCorredor(grade: Grade, rocha: number[], a: Ponto, b: Ponto, custoChao: number): void {
  const custos = rocha.map((custo, i) => {
    const p = pontoDe(LADO, i);
    if (p.x < 1 || p.y < 1 || p.x > LADO - 2 || p.y > LADO - 2) return 0;
    if (ler(grade, p) === CHAO) return custoChao;
    return custo + (alargaria(grade, p) ? M.corredor.alargar : 0);
  });
  const [inicio, fim] = [indiceDe(LADO, a), indiceDe(LADO, b)];
  const total = new Int32Array(LADO ** 2 * 4).fill(-1);
  const anterior = new Int32Array(LADO ** 2 * 4).fill(-1);
  // Uma fila por custo, que é sempre inteiro.
  const filas: number[][] = [PASSOS.map((_, d) => inicio * 4 + d)];
  for (const estado of filas[0] ?? []) total[estado] = 0;
  for (let custo = 0; custo < filas.length; custo++) {
    for (const estado of filas[custo] ?? []) {
      if (total[estado] !== custo) continue;
      const casa = estado >> 2;
      if (casa === fim) {
        for (let e = estado; e >= 0; e = anterior[e] ?? -1) escrever(grade, pontoDe(LADO, e >> 2), CHAO);
        return;
      }
      for (let d = 0; d < 4; d++) {
        const vizinha = casa + (PASSOS[d] ?? 0);
        const daCasa = custos[vizinha] ?? 0;
        // Zero é a borda do mapa.
        if (daCasa === 0) continue;
        const novo = custo + daCasa + (d === (estado & 3) || casa === inicio ? 0 : M.corredor.curva);
        const chegada = vizinha * 4 + d;
        const antes = total[chegada] ?? -1;
        if (antes >= 0 && antes <= novo) continue;
        total[chegada] = novo;
        anterior[chegada] = estado;
        (filas[novo] ??= []).push(chegada);
      }
    }
  }
}

interface SalaSecreta {
  sala: Sala;
  porta: Ponto;
}

/**
 * Sala num bloco livre, ligada ao resto só por uma porta secreta. O corredor dela fica atrás da
 * porta e nunca encosta em outro chão. Devolve `null` se nenhum bloco servir.
 */
function criarSalaSecreta(grade: Grade, blocosLivres: number[], rng: Rng): SalaSecreta | null {
  const encostaNoChao = (p: Ponto): boolean =>
    vizinhos(LADO, p).some((v) => ler(grade, v) === CHAO);

  for (const bloco of blocosLivres) {
    const sala = sortearSala(bloco, rng);
    if (casasDaSala(sala, -1).some((p) => ler(grade, p) !== PAREDE)) continue;

    // Busca em largura a partir da sala, por dentro da parede, até encostar num chão existente.
    const daSala = new Set(casasDaSala(sala).map((p) => indiceDe(LADO, p)));
    const anterior = new Map<number, number>([...daSala].map((i) => [i, -1]));
    for (const atual of anterior.keys()) {
      for (const v of vizinhos(LADO, pontoDe(LADO, atual))) {
        const i = indiceDe(LADO, v);
        const naBorda = v.x === 0 || v.y === 0 || v.x === LADO - 1 || v.y === LADO - 1;
        if (anterior.has(i) || naBorda) continue;
        anterior.set(i, atual);
        if (!encostaNoChao(v)) continue;
        for (let c = atual; !daSala.has(c); c = anterior.get(c) ?? -1) {
          escrever(grade, pontoDe(LADO, c), CHAO);
        }
        cavarSala(grade, sala);
        escrever(grade, v, PORTA_SECRETA);
        return { sala, porta: v };
      }
    }
  }
  return null;
}

/** Quantos passos de cada casa de chão até a origem, sem passar por porta secreta. */
function passosDesde(grade: Grade, origem: Ponto): Map<number, number> {
  const passos = new Map([[indiceDe(LADO, origem), 0]]);
  for (const [atual, d] of passos) {
    for (const v of vizinhos(LADO, pontoDe(LADO, atual))) {
      const i = indiceDe(LADO, v);
      if (ler(grade, v) === CHAO && !passos.has(i)) passos.set(i, d + 1);
    }
  }
  return passos;
}

function posicionarEventos(
  grade: Grade,
  salas: Sala[],
  acampamento: Sala | undefined,
  secreta: SalaSecreta | null,
  entrada: Ponto,
  garantirAventureiro: boolean,
  rng: Rng,
  andar: number,
  armadilhas: ArmadilhaId[],
): EventoMapa[] {
  const eventos: EventoMapa[] = [];
  const ocupadas = new Set([indiceDe(LADO, entrada)]);
  const contagem = new Map<string, number>();
  const por = (tipo: TipoEventoMapa, candidatas: Ponto[], prefixo: string = tipo, armadilha?: ArmadilhaId): void => {
    // Os espinhos precisam de uma parede ao lado.
    const serve = (p: Ponto): boolean => armadilha !== 'espinhos' || vizinhos(LADO, p).some((v) => ler(grade, v) === PAREDE);
    const posicao = rng.embaralhar(candidatas).find((p) => !ocupadas.has(indiceDe(LADO, p)) && serve(p));
    if (!posicao) return;
    const n = (contagem.get(prefixo) ?? 0) + 1;
    contagem.set(prefixo, n);
    ocupadas.add(indiceDe(LADO, posicao));
    eventos.push({ id: `${prefixo}-${n}`, tipo, posicao, ...(armadilha && { armadilha }) });
  };

  const passos = passosDesde(grade, entrada);
  const longe = (s: Sala): number => passos.get(indiceDe(LADO, centro(s))) ?? 0;
  const [salaBoss, ...outras] = salas
    .slice(1)
    .filter((s) => s !== acampamento)
    .sort((a, b) => longe(b) - longe(a));
  if (!salaBoss) throw new Error('Mapa sem sala para o boss');
  por('boss', [centro(salaBoss)]);

  // O acampamento é uma sala à parte das lutas: nunca fica guardado. As pedras em volta do fogo ficam livres.
  if (acampamento) {
    por('descanso', [centro(acampamento)]);
    for (const pedra of vizinhos(LADO, centro(acampamento))) ocupadas.add(indiceDe(LADO, pedra));
  }
  for (const sala of rng.embaralhar(outras).slice(0, M.lutas)) por('luta', casasDaSala(sala));

  const comuns = [...outras, ...(acampamento ? [acampamento] : [])].flatMap((s) => casasDaSala(s));
  for (let i = 0; i < M.baus; i++) por('bau', comuns);
  if (rng.chance(M.chanceAventureiro) || garantirAventureiro) por('aventureiro', comuns);
  if (secreta) {
    por('porta_secreta', [secreta.porta]);
    por('bau', casasDaSala(secreta.sala), 'bau_secreto');
  }

  const deSala = new Set(salas.flatMap((s) => casasDaSala(s)).map((p) => indiceDe(LADO, p)));
  const corredores = [...passos.keys()]
    .filter((i) => !deSala.has(i))
    .map((i) => pontoDe(LADO, i))
    .filter((p) => distancia(p, entrada) > M.folgaDaEntrada);
  const emboscadas = M.emboscadas + (andar >= M.emboscadaExtraDesde ? 1 : 0);
  for (let i = 0; i < emboscadas; i++) por('emboscada', corredores);
  for (const armadilha of armadilhas) por('armadilha', corredores, 'armadilha', armadilha);
  return eventos;
}
