/** Cava as salas e os corredores de um andar, na planta do bioma dele. */
import { MAPA as M, type Planta } from './dados/balanceamento';
import { CHAO, FUNDO, PAREDE, casasDaSala, centro, distancia, escrever, indiceDe, ler, mapaDePassos, mesmoPonto, passosDesde, pontoDe, vizinhos, type Grade } from './grade';
import type { Rng } from './rng';
import type { Ponto, Sala } from './types';

export interface Escavado {
  grade: Grade;
  salas: Sala[];
  entrada: Sala;
  guardiao: Sala;
  acampamento: Sala | undefined;
}
type Medidas = { malha: number; salasMin: number; salasMax: number };

/** O que cada disposição entrega antes dos corredores. */
interface Esboco {
  salas: Sala[];
  /** Pontos que os corredores também ligam, além do meio das salas. */
  nos: Ponto[];
  /** Quanto a mais custa cavar cada casa. */
  caro: Map<number, number>;
  acampamento: Sala | undefined;
  /** Fixos na planta; sem eles, valem os que dão a distância certa. */
  entrada?: Sala;
  guardiao?: Sala;
}

/** Andares cavados até um chegar perto do caminho pedido, e quantos passos já é perto. */
const TENTATIVAS = 4;
const PERTO = 6;
const MARGEM_DO_LAGO = 9;
const RAIO_DO_LAGO = 6.4;
/** Cavar uma ponte por cima da lava custa isto por casa: menos que dar a volta, e sem curvas. */
const CUSTO_DA_PONTE = 4;

/** O andar cujo caminho até o guardião chega mais perto do sorteado. */
export function cavarAndar(planta: Planta, medidas: Medidas, temDescanso: boolean, rng: Rng): Escavado {
  const alvo = rng.inteiro(planta.passos[0], planta.passos[1]);
  let melhor: { andar: Escavado; erro: number } | undefined;
  for (let i = 0; i < TENTATIVAS; i++) {
    const andar = tentar(planta, medidas, temDescanso, alvo, rng);
    if (!andar) continue;
    if (!melhor || andar.erro < melhor.erro) melhor = andar;
    if (melhor.erro <= PERTO) break;
  }
  if (!melhor) throw new Error('Planta sem caminho até o guardião');
  const { andar } = melhor;
  enfeitarComFundo(planta, andar, rng);
  return andar;
}

function tentar(planta: Planta, medidas: Medidas, temDescanso: boolean, alvo: number, rng: Rng): { andar: Escavado; erro: number } | undefined {
  const lado = medidas.malha * M.bloco;
  const grade: Grade = Array.from({ length: lado }, () => Array<string>(lado).fill(PAREDE));
  const esboco = DISPOR[planta.disposicao](grade, planta, medidas, temDescanso, rng);
  const { salas, acampamento } = esboco;
  for (const sala of salas) cavarSala(grade, sala, sala === acampamento ? 'reta' : planta.forma, rng);
  if (planta.disposicao === 'malha') cavarMalha(grade, salas, planta, medidas.malha, rng);
  else ligar(grade, esboco, planta, rng);
  if (planta.disposicao === 'espelho') espelhar(grade);
  desabar(grade, planta.desabadas ?? 0, acampamento, rng);
  abrirAlcovas(grade, planta.alcovas ?? 0, salas, rng);

  // Entre as entradas possíveis, a que deixa o guardião, a sala mais longe dela, à distância pedida.
  const livres = salas.filter((s) => s !== acampamento);
  let melhor: { entrada: Sala; guardiao: Sala; erro: number } | undefined;
  for (const entrada of esboco.entrada ? [esboco.entrada] : livres) {
    const { passos } = mapaDePassos(grade, centro(entrada));
    const longe = (s: Sala): number => passos[indiceDe(lado, centro(s))] ?? -1;
    if (salas.some((s) => longe(s) < 0)) return undefined;
    const guardiao = esboco.guardiao ?? livres.filter((s) => s !== entrada).reduce((a, b) => (longe(b) > longe(a) ? b : a));
    const erro = Math.abs(longe(guardiao) - alvo);
    if (!melhor || erro < melhor.erro) melhor = { entrada, guardiao, erro };
  }
  if (!melhor) return undefined;
  const { entrada, guardiao, erro } = melhor;
  // O que sobrou solto (um canto de sala roída) volta a ser rocha.
  const alcance = passosDesde(grade, centro(entrada));
  for (let i = 0; i < lado ** 2; i++) if (ler(grade, pontoDe(lado, i)) === CHAO && !alcance.has(i)) escrever(grade, pontoDe(lado, i), PAREDE);
  return { andar: { grade, salas, entrada, guardiao, acampamento }, erro };
}

/* Onde ficam as salas */

type Dispor = (grade: Grade, planta: Planta, medidas: Medidas, temDescanso: boolean, rng: Rng) => Esboco;

const quantasSalas = (planta: Planta, medidas: Medidas, rng: Rng): number =>
  planta.salas ? rng.inteiro(...planta.salas) : rng.inteiro(medidas.salasMin, medidas.salasMax - 1);

/** Sala dentro do bloco, sempre com uma parede de folga em volta. */
export function salaNoBloco(bloco: number, malha: number, [min, max]: readonly [number, number], rng: Rng): Sala {
  const [largura, altura] = [rng.inteiro(min, max), rng.inteiro(min, max)];
  return {
    x: (bloco % malha) * M.bloco + rng.inteiro(1, M.bloco - 1 - largura),
    y: Math.floor(bloco / malha) * M.bloco + rng.inteiro(1, M.bloco - 1 - altura),
    largura,
    altura,
  };
}

const ACAMPAMENTO = [M.ladoAcampamento, M.ladoAcampamento] as const;
/** A segunda sala, num bloco qualquer, é a do acampamento. */
const noAcampamento = (temDescanso: boolean, i: number): boolean => temDescanso && i === 1;

const solta: Dispor = (_, planta, medidas, temDescanso, rng) => {
  const salas = rng
    .embaralhar(Array.from({ length: medidas.malha ** 2 }, (_, i) => i))
    .slice(0, quantasSalas(planta, medidas, rng))
    .map((bloco, i) => salaNoBloco(bloco, medidas.malha, noAcampamento(temDescanso, i) ? ACAMPAMENTO : planta.lado, rng));
  return { salas, nos: [], caro: new Map(), acampamento: temDescanso ? salas[1] : undefined };
};

/** Salas alinhadas em fileiras, com a mesma altura em cada uma. */
const fileiras: Dispor = (grade, planta, medidas, temDescanso, rng) => {
  const esboco = solta(grade, planta, medidas, temDescanso, rng);
  const meios = Array.from({ length: medidas.malha }, () => rng.inteiro(2, M.bloco - 4));
  for (const s of esboco.salas) {
    const fileira = Math.floor(s.y / M.bloco);
    const altura = s === esboco.acampamento ? s.altura : M.ladoSalaMax;
    Object.assign(s, { altura, y: fileira * M.bloco + (meios[fileira] ?? 2), x: Math.floor(s.x / M.bloco) * M.bloco + 2 });
  }
  return esboco;
};

/** Todas iguais, no mesmo ponto do bloco: os corredores entre elas são retos. */
const malha: Dispor = (grade, planta, medidas, temDescanso, rng) => {
  const esboco = solta(grade, planta, medidas, temDescanso, rng);
  for (const s of esboco.salas) Object.assign(s, { x: Math.floor(s.x / M.bloco) * M.bloco + 2, y: Math.floor(s.y / M.bloco) * M.bloco + 2 });
  return esboco;
};

/** Um lago no meio do andar e as salas em volta dele. */
const lago: Dispor = (grade, planta, medidas, temDescanso, rng) => {
  const n = medidas.malha;
  const meio = (n * M.bloco - 1) / 2;
  const naBeira = Array.from({ length: n ** 2 }, (_, i) => i).filter((i) => [i % n, Math.floor(i / n)].some((c) => c === 0 || c === n - 1));
  const salas = rng
    .embaralhar(naBeira)
    .slice(0, quantasSalas(planta, medidas, rng))
    .map((bloco, i) => salaNoBloco(bloco, n, noAcampamento(temDescanso, i) ? ACAMPAMENTO : planta.lado, rng));
  const [ex, ey] = [rng.entre(0.88, 1.12), rng.entre(0.88, 1.12)];
  for (let y = MARGEM_DO_LAGO; y < grade.length - MARGEM_DO_LAGO; y++) {
    for (let x = MARGEM_DO_LAGO; x < grade.length - MARGEM_DO_LAGO; x++) {
      if (Math.hypot((x - meio) * ex, (y - meio) * ey) < RAIO_DO_LAGO + rng.entre(-0.6, 0.6)) escrever(grade, { x, y }, FUNDO);
    }
  }
  // As pontes: as beiras ligadas pelo meio, uma de cada lado, sempre.
  const [a, b] = [Math.floor(meio) + rng.inteiro(-2, 2), Math.floor(meio) + rng.inteiro(-2, 2)];
  const [de, ate] = [MARGEM_DO_LAGO - 1, grade.length - MARGEM_DO_LAGO];
  for (let i = de; i <= ate; i++) {
    escrever(grade, { x: a, y: i }, CHAO);
    escrever(grade, { x: i, y: b }, CHAO);
  }
  return { salas, nos: [{ x: a, y: de }, { x: a, y: ate }, { x: de, y: b }, { x: ate, y: b }], caro: new Map(), acampamento: temDescanso ? salas[1] : undefined };
};

const refletida = (lado: number, s: Sala): Sala => ({ ...s, x: lado - s.x - s.largura });

/** Metade do andar, com um salão no meio; `espelhar` faz a outra. */
const espelho: Dispor = (grade, planta, medidas, temDescanso, rng) => {
  const n = medidas.malha;
  const lado = grade.length;
  const fileira = rng.inteiro(1, n - 2);
  const salao: Sala = { x: lado / 2 - 2, y: fileira * M.bloco + 2, largura: 4, altura: 4 };
  const blocos = Array.from({ length: n ** 2 }, (_, i) => i).filter((i) => i % n < n / 2 - 1 || (i % n === n / 2 - 1 && Math.floor(i / n) !== fileira));
  const metade = rng
    .embaralhar(blocos)
    .slice(0, Math.floor(quantasSalas(planta, medidas, rng) / 2))
    .map((bloco, i) => {
      const s = salaNoBloco(bloco, n, noAcampamento(temDescanso, i) ? ACAMPAMENTO : planta.lado, rng);
      // Encostadas no eixo, as duas metades virariam uma sala só.
      return { ...s, x: Math.min(s.x, lado / 2 - 2 - s.largura) };
    });
  return { salas: [...metade, salao, ...metade.map((s) => refletida(lado, s))], nos: [], caro: new Map(), acampamento: temDescanso ? metade[1] : undefined };
};

/** A avenida até o trono, interrompida pelo vazio: vê-se o guardião de longe, mas o caminho é pelos salões dos lados. */
const avenida: Dispor = (grade, planta, medidas, temDescanso, rng) => {
  const n = medidas.malha;
  const lado = grade.length;
  const eixo = Math.floor(lado / 2) - 1;
  const trono: Sala = { x: eixo - 2, y: 2, largura: 5, altura: 4 };
  const portico: Sala = { x: eixo - 1, y: lado - 5, largura: 3, altura: 3 };
  const cortes = [rng.inteiro(10, 13), rng.inteiro(23, 26)];
  for (let y = trono.y + trono.altura; y < portico.y; y++) {
    for (let x = eixo - 1; x <= eixo + 1; x++) escrever(grade, { x, y }, cortes.some((c) => y >= c && y < c + 4) ? FUNDO : CHAO);
  }
  const doMeio = Math.floor(n / 2);
  const blocos = rng.embaralhar(Array.from({ length: n ** 2 }, (_, i) => i).filter((i) => i % n !== doMeio));
  const salas = blocos.slice(0, quantasSalas(planta, medidas, rng) - 2).map((bloco, i) => salaNoBloco(bloco, n, noAcampamento(temDescanso, i) ? ACAMPAMENTO : planta.lado, rng));
  // Rente ao vazio não se dá a volta: só bem longe dele.
  const caro = new Map<number, number>();
  for (const c of cortes) {
    for (let y = c - 1; y <= c + 4; y++) for (let x = eixo - 7; x <= eixo + 7; x++) caro.set(indiceDe(lado, { x, y }), 60);
  }
  const [c0 = 0, c1 = 0] = cortes;
  return {
    salas: [portico, ...salas, trono],
    nos: [{ x: eixo, y: Math.floor((c0 + 4 + c1) / 2) }],
    caro,
    acampamento: temDescanso ? salas[1] : undefined,
    entrada: portico,
    guardiao: trono,
  };
};

const DISPOR: Record<Planta['disposicao'], Dispor> = { solta, fileiras, malha, lago, espelho, avenida };

/* As salas */

function cavarSala(grade: Grade, sala: Sala, forma: Planta['forma'], rng: Rng): void {
  const { x, y, largura, altura } = sala;
  const meio = centro(sala);
  for (const p of casasDaSala(sala)) {
    const [dx, dy] = [Math.min(p.x - x, x + largura - 1 - p.x), Math.min(p.y - y, y + altura - 1 - p.y)];
    const canto = dx === 0 && dy === 0;
    const beira = dx === 0 || dy === 0;
    const rocha =
      (forma === 'redonda' && canto) ||
      (forma === 'roida' && largura * altura > 6 && (canto ? rng.chance(0.55) : beira && Math.max(largura, altura) > 4 && rng.chance(0.14))) ||
      // Um pilar a cada canto de dentro das salas grandes; nas outras, nada.
      (forma === 'colunas' && dx === 1 && dy === 1 && largura >= 5 && altura >= 4);
    if (!rocha || mesmoPonto(p, meio)) escrever(grade, p, CHAO);
  }
}

/* Os corredores */

/** Liga cada sala à mais próxima já ligada e soma alguns corredores extras. */
function ligar(grade: Grade, { salas, nos, caro }: Esboco, planta: Planta, rng: Rng): void {
  const lado = grade.length;
  const naMetade = planta.disposicao === 'espelho';
  const pontos = [...salas.map(centro), ...nos].filter((p) => !naMetade || p.x <= lado / 2);
  const [primeiro, ...restantes] = pontos;
  if (!primeiro) return;
  const rocha = Array.from({ length: lado ** 2 }, (_, i) => rng.inteiro(1, planta.corredor.variacao) + (caro.get(i) ?? 0));
  const cavar = (a: Ponto, b: Ponto, custoChao: number): void =>
    cavarCorredor(grade, rocha, a, b, { ...planta.corredor, custoChao, limite: naMetade ? lado / 2 : lado - 2 });
  const ligados = [primeiro];
  const emLinha = (a: Ponto, b: Ponto): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  while (restantes.length > 0) {
    let melhor = { i: 0, de: primeiro, passos: Infinity };
    restantes.forEach((p, i) => {
      for (const de of ligados) if (emLinha(de, p) < melhor.passos) melhor = { i, de, passos: emLinha(de, p) };
    });
    const [ponto] = restantes.splice(melhor.i, 1);
    if (!ponto) break;
    cavar(melhor.de, ponto, M.corredor.chaoAoLigar);
    ligados.push(ponto);
  }
  for (let i = 0; i < planta.corredoresExtras; i++) {
    const [a, b] = maiorVolta(grade, pontos);
    cavar(a, b, M.corredor.chaoAoDarVolta);
  }
}

/** Os dois pontos que mais ganham com um atalho: perto em linha reta, longe a pé. */
function maiorVolta(grade: Grade, pontos: Ponto[]): [Ponto, Ponto] {
  const lado = grade.length;
  let melhor: { par: [Ponto, Ponto]; ganho: number } | undefined;
  for (const [i, p] of pontos.entries()) {
    const { passos } = mapaDePassos(grade, p);
    for (const q of pontos.slice(i + 1)) {
      const ganho = Math.max(0, passos[indiceDe(lado, q)] ?? 0) - Math.abs(p.x - q.x) - Math.abs(p.y - q.y);
      if (!melhor || ganho > melhor.ganho) melhor = { par: [p, q], ganho };
    }
  }
  if (!melhor) throw new Error('Mapa sem salas para ligar');
  return melhor.par;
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

interface Cavada {
  largura: 1 | 2;
  curva: number;
  /** Baixo aproveita o que já está cavado; alto abre um caminho novo, que dá a volta. */
  custoChao: number;
  /** A última coluna em que se cava. */
  limite: number;
}

/** Caminho mais barato entre duas casas (Dijkstra por casa e direção de chegada). */
function cavarCorredor(grade: Grade, rocha: number[], a: Ponto, b: Ponto, { largura, curva, custoChao, limite }: Cavada): void {
  const lado = grade.length;
  /** Leste, sul, oeste e norte, como diferença de índice na grade. */
  const passos = [1, lado, -1, -lado];
  const custos = rocha.map((custo, i) => {
    const p = pontoDe(lado, i);
    if (p.x < 1 || p.y < 1 || p.x > Math.min(limite, lado - 1 - largura) || p.y > lado - 1 - largura) return 0;
    if (ler(grade, p) === CHAO) return custoChao;
    if (ler(grade, p) === FUNDO) return CUSTO_DA_PONTE + (custo > 60 ? custo : 0);
    return custo + (largura === 1 && alargaria(grade, p) ? M.corredor.alargar : 0);
  });
  const [inicio, fim] = [indiceDe(lado, a), indiceDe(lado, b)];
  const total = new Int32Array(lado ** 2 * 4).fill(-1);
  const anterior = new Int32Array(lado ** 2 * 4).fill(-1);
  // Uma fila por custo, que é sempre inteiro.
  const filas: number[][] = [passos.map((_, d) => inicio * 4 + d)];
  for (const estado of filas[0] ?? []) total[estado] = 0;
  for (let custo = 0; custo < filas.length; custo++) {
    for (const estado of filas[custo] ?? []) {
      if (total[estado] !== custo) continue;
      const casa = estado >> 2;
      if (casa === fim) {
        for (let e = estado; e >= 0; e = anterior[e] ?? -1) {
          const { x, y } = pontoDe(lado, e >> 2);
          for (let dy = 0; dy < largura; dy++) for (let dx = 0; dx < largura; dx++) escrever(grade, { x: x + dx, y: y + dy }, CHAO);
        }
        return;
      }
      for (let d = 0; d < 4; d++) {
        const vizinha = casa + (passos[d] ?? 0);
        const daCasa = custos[vizinha] ?? 0;
        // Zero é a borda do mapa.
        if (daCasa === 0) continue;
        const novo = custo + daCasa + (d === (estado & 3) || casa === inicio ? 0 : curva);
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

/** Linhas retas entre blocos vizinhos: as que ligam tudo e algumas a mais. Cruzamento sem sala não vira beco. */
function cavarMalha(grade: Grade, salas: Sala[], planta: Planta, n: number, rng: Rng): void {
  const no = (bloco: number): Ponto => ({ x: (bloco % n) * M.bloco + 3, y: Math.floor(bloco / n) * M.bloco + 3 });
  const comSala = new Set(salas.map((s) => Math.floor(s.y / M.bloco) * n + Math.floor(s.x / M.bloco)));
  const todas = Array.from({ length: n ** 2 }, (_, i) => i).flatMap((i) => [...(i % n < n - 1 ? [[i, i + 1] as const] : []), ...(i < n * (n - 1) ? [[i, i + n] as const] : [])]);
  // A volta do poço do meio existe sempre: é por ela que ele se vê.
  const doMeio = (i: number): boolean => [i % n, Math.floor(i / n)].every((c) => c === n / 2 - 1 || c === n / 2);
  const grupo = Array.from({ length: n ** 2 }, (_, i) => i);
  const linhas: (readonly [number, number])[] = [];
  const sobras: (readonly [number, number])[] = [];
  for (const [a, b] of [...todas.filter((l) => l.every(doMeio)), ...rng.embaralhar(todas.filter((l) => !l.every(doMeio)))]) {
    const [ga, gb] = [grupo[a], grupo[b]];
    if (ga === gb && ![a, b].every(doMeio)) sobras.push([a, b]);
    else linhas.push([a, b]);
    grupo.forEach((g, i) => { if (g === gb) grupo[i] = ga ?? i; });
  }
  linhas.push(...sobras.slice(0, planta.corredoresExtras));
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (let bloco = 0; bloco < n ** 2; bloco++) {
      const daqui = linhas.filter((l) => l.includes(bloco));
      const [unica] = daqui;
      if (comSala.has(bloco) || daqui.length !== 1 || !unica) continue;
      linhas.splice(linhas.indexOf(unica), 1);
      mudou = true;
    }
  }
  for (const [a, b] of linhas) {
    const [p, q] = [no(a), no(b)];
    for (let y = p.y; y <= q.y; y++) for (let x = p.x; x <= q.x; x++) escrever(grade, { x, y }, CHAO);
  }
  const [de, ate] = [no((n / 2 - 1) * (n + 1)).x + 1, no((n / 2) * (n + 1)).x - 1];
  for (let y = de; y <= ate; y++) {
    for (let x = de; x <= ate; x++) if (ler(grade, { x, y }) === PAREDE && !pertoDeSala(salas, { x, y }, 1)) escrever(grade, { x, y }, FUNDO);
  }
}

/** A metade da esquerda copiada na da direita, e o eixo aberto dos dois lados. */
function espelhar(grade: Grade): void {
  const lado = grade.length;
  for (const linha of grade) {
    for (let x = 0; x < lado / 2; x++) if (linha[lado - 1 - x] === CHAO || linha[x] === CHAO) linha[x] = linha[lado - 1 - x] = CHAO;
  }
}

/* Os detalhes */

const pertoDeSala = (salas: Sala[], p: Ponto, folga: number): boolean =>
  salas.some((s) => p.x >= s.x - folga && p.y >= s.y - folga && p.x < s.x + s.largura + folga && p.y < s.y + s.altura + folga);

/** Paredes de uma casa com chão dos dois lados caem, onde isso não alarga um corredor. */
function desabar(grade: Grade, quantas: number, acampamento: Sala | undefined, rng: Rng): void {
  const lado = grade.length;
  const finas = Array.from({ length: lado ** 2 }, (_, i) => pontoDe(lado, i)).filter(({ x, y }) => {
    if (ler(grade, { x, y }) !== PAREDE || (acampamento && pertoDeSala([acampamento], { x, y }, 1))) return false;
    const chao = (dx: number, dy: number): boolean => ler(grade, { x: x + dx, y: y + dy }) === CHAO;
    return (chao(-1, 0) && chao(1, 0) && !chao(0, -1) && !chao(0, 1)) || (chao(0, -1) && chao(0, 1) && !chao(-1, 0) && !chao(1, 0));
  });
  for (const p of rng.embaralhar(finas).slice(0, quantas)) escrever(grade, p, CHAO);
}

/** Nichos aos pares, um de cada lado do corredor, com rocha inteira atrás. */
function abrirAlcovas(grade: Grade, pares: number, salas: Sala[], rng: Rng): void {
  const lado = grade.length;
  let faltam = pares;
  for (const i of rng.embaralhar(Array.from({ length: lado ** 2 }, (_, i) => i))) {
    if (faltam === 0) return;
    const p = pontoDe(lado, i);
    if (ler(grade, p) !== CHAO || pertoDeSala(salas, p, 2)) continue;
    const deitado = ler(grade, { x: p.x - 1, y: p.y }) === CHAO && ler(grade, { x: p.x + 1, y: p.y }) === CHAO;
    const [ex, ey] = deitado ? [0, 1] : [1, 0];
    const cabe = [-1, 1].every((s) => {
      const c = { x: p.x + ex * s, y: p.y + ey * s };
      const inteira = [-1, 0, 1].every((a) => [0, 1].every((b) => ler(grade, { x: c.x + ey * a + ex * s * b, y: c.y + ex * a + ey * s * b }) === PAREDE));
      return inteira && c.x > 1 && c.y > 1 && c.x < lado - 2 && c.y < lado - 2;
    });
    if (!cabe) continue;
    for (const s of [-1, 1]) escrever(grade, { x: p.x + ex * s, y: p.y + ey * s }, CHAO);
    faltam--;
  }
}

/** Lagos, bacias e vazio: mudam o que se vê, nunca por onde se anda. A sala do guardião guarda as paredes, para a porta. */
function enfeitarComFundo(planta: Planta, { grade, salas, guardiao, acampamento }: Escavado, rng: Rng): void {
  const lado = grade.length;
  const dentro = (p: Ponto): boolean => p.x > 0 && p.y > 0 && p.x < lado - 1 && p.y < lado - 1;
  if (planta.lagoNaSala) {
    for (const sala of salas.filter((s) => s !== acampamento)) inundarSala(grade, sala, rng);
  }
  if (planta.vazio) {
    const { vazio } = planta;
    const corredor = [...passosDesde(grade, centro(guardiao)).keys()].map((i) => pontoDe(lado, i)).filter((p) => !pertoDeSala(salas, p, 0));
    for (let i = 0; i < lado ** 2; i++) {
      const p = pontoDe(lado, i);
      if (dentro(p) && ler(grade, p) === PAREDE && !pertoDeSala(salas, p, 1) && corredor.some((c) => distancia(c, p) <= vazio)) escrever(grade, p, FUNDO);
    }
  }
  let faltam = planta.bacias ?? 0;
  for (const i of rng.embaralhar(Array.from({ length: lado ** 2 }, (_, i) => i))) {
    if (faltam === 0) return;
    const { x, y } = pontoDe(lado, i);
    const bacia = casasDaSala({ x, y, largura: rng.inteiro(2, 3), altura: rng.inteiro(2, 3) });
    const naRocha = bacia.every((p) => dentro(p) && ler(grade, p) === PAREDE && !pertoDeSala([guardiao, ...(acampamento ? [acampamento] : [])], p, 1));
    if (!naRocha || !bacia.some((p) => vizinhos(lado, p).some((v) => ler(grade, v) === CHAO))) continue;
    for (const p of bacia) escrever(grade, p, FUNDO);
    faltam--;
  }
}

/** Um lago no meio da sala grande, fora da casa do meio e sem cortar a passagem. */
function inundarSala(grade: Grade, sala: Sala, rng: Rng): void {
  const antes = passosDesde(grade, centro(sala)).size;
  const meio = centro(sala);
  const miolo = casasDaSala(sala, 1).filter((p) => ler(grade, p) === CHAO && !mesmoPonto(p, meio));
  if (miolo.length < 5) return;
  const inicio = rng.embaralhar(miolo)[0] ?? meio;
  const lago = miolo.filter((p) => distancia(p, inicio) <= 1);
  for (const p of lago) escrever(grade, p, FUNDO);
  if (passosDesde(grade, meio).size !== antes - lago.length) for (const p of lago) escrever(grade, p, CHAO);
}
