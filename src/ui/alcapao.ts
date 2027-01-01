/**
 * O alçapão na primeira pessoa. Percebido, é um buraco no piso; gasto, tem tábuas por cima. Na queda, o piso se parte, a
 * vista se inclina e desce até a beirada, o poço passa pelos lados (`pintarPoco`) e, embaixo, o grupo se levanta.
 */
import { CHAO, mesmoPonto, vizinhos } from '../engine/mapa';
import { criarRng, type Rng } from '../engine/rng';
import type { Mapa, Ponto } from '../engine/types';
import { bloco, colocar, face, LADO_DO_MATERIAL, manchado, pedra, TABUA, type Malha, type Material } from './malhas';
import { repetir } from './nichos/pecas';
import { TEMPOS } from './transicao';

const LAJE = manchado('#6b6663', 0.24);

/** Da casa do alçapão para as de piso ao lado que não são dele. */
const paraOPiso = (mapa: Mapa, em: Ponto, casas: Ponto[]): Ponto[] =>
  vizinhos(mapa.lado, em)
    .filter((p) => mapa.casas[p.y]?.[p.x] === CHAO && !casas.some((c) => mesmoPonto(c, p)))
    .map((p) => ({ x: p.x - em.x, y: p.y - em.y }));

/** Lascas de laje na beirada, do lado de quem chega. */
export function beiradaDoBuraco(mapa: Mapa, em: Ponto, casas: Ponto[]): Malha {
  const rng = criarRng(em.x * 97 + em.y);
  return paraOPiso(mapa, em, casas).flatMap(({ x, y }) =>
    repetir(7, (i) => {
      const [longe, ao] = [0.5 + rng.entre(0, 0.05), (i - 3) * 0.148];
      return colocar(pedra(rng, rng.entre(0.045, 0.08), rng.entre(0.025, 0.05), LAJE), { x: x * longe + y * ao, y: y * longe + x * ao });
    }),
  );
}

/** Três tábuas de um lado ao outro, no sentido em que se atravessa. */
export function tabuasNoBuraco(mapa: Mapa, em: Ponto, casas: Ponto[]): Malha {
  const deLado = paraOPiso(mapa, em, casas).some(({ x }) => x !== 0);
  const tortas = [0.03, -0.02, 0.025];
  return colocar(
    tortas.flatMap((giro, i) => colocar(bloco(0.25, 1.14, 0.03, TABUA), { x: (i - 1) * 0.3, giro })),
    { giro: deLado ? Math.PI / 2 : 0 },
  );
}

/* A queda */

const trecho = (t: number, de: number, ate: number): number => Math.min(1, Math.max(0, (t - de) / (ate - de)));

/** Do piso se partir até a vista entrar no buraco. */
export const DESCIDA_MS = 750;
/** Com o piso já se partindo, a vista ainda fica este tempo parada. */
const SUSTO_MS = 200;

/** A altura dos olhos, em casas, e quanto a vista se inclina para baixo. */
export interface Olhar {
  olho: number;
  inclinacao: number;
}
const DE_PE = 0.5;
/** Perto do piso sem chegar a ele: a conta do chão divide por esta altura. */
const NA_BEIRADA = 0.05;
const DEBRUCADO = 0.5;

export function olharDaDescida(ms: number): Olhar {
  const t = trecho(ms, SUSTO_MS, DESCIDA_MS);
  return { olho: DE_PE + (NA_BEIRADA - DE_PE) * t ** 2, inclinacao: DEBRUCADO * (1 - (1 - t) ** 2) };
}

/** Depois do baque, de `impacto` a `fim`, o grupo se levanta. */
export function olharDeQuemCaiu(ms: number, { impacto, fim }: { impacto: number; fim: number }): Olhar {
  const t = trecho(ms, impacto, fim);
  const suave = t * t * (3 - 2 * t);
  return { olho: 0.12 + (DE_PE - 0.12) * suave, inclinacao: 0.35 * (1 - suave) };
}

const LADO_DO_PEDACO = 1 / 3;
/** O piso da casa em nove pedaços, que se soltam um depois do outro e caem girando. */
export function pedacosDoPiso(piso: Uint8ClampedArray, ms: number): Malha {
  const N = LADO_DO_MATERIAL;
  const pontos = new Uint8ClampedArray(N * N * 4);
  // A textura do andar tem o dobro do lado da dos objetos.
  for (let i = 0; i < N * N; i++) pontos.set(piso.subarray(((i / N | 0) * 2 * 2 * N + (i % N) * 2) * 4).subarray(0, 4), i * 4);
  const material: Material = { pontos, aceso: false };
  const rng: Rng = criarRng(7);
  return repetir(9, (i) => {
    const [espera, tombo, giro] = [rng.entre(0, SUSTO_MS), rng.entre(-5, 5), rng.entre(-2, 2)];
    const s = Math.max(0, ms - espera) / 1000;
    const [cx, cy] = [(i % 3) - 1, Math.floor(i / 3) - 1];
    const [u, v, m] = [((cx + 1) * N) / 3, ((cy + 1) * N) / 3, LADO_DO_PEDACO / 2];
    const ate = N / 3 - 0.01;
    const laje = {
      ...face([[-m, -m, 0], [m, -m, 0], [m, m, 0], [-m, m, 0]], [[u, v], [u + ate, v], [u + ate, v + ate], [u, v + ate]], material, [0, 0, -1]),
      doisLados: true,
    };
    return colocar([laje], { x: cx * LADO_DO_PEDACO, y: cy * LADO_DO_PEDACO, z: -5 * s * s, tombo: tombo * s, giro: giro * s });
  });
}

/* O poço */

/** Da boca do poço até o piso de baixo, em casas, e a que altura dele a vista para. */
const FUNDO_DO_POCO = 9;
const NO_PISO = 0.3;
const LADO_DA_TEXTURA = 32;

/**
 * Olhando direto para baixo, num poço de uma casa de lado: `t` vai de 0, na boca, a 1, no piso do andar de baixo. Na última
 * casa o poço acaba e se vê a sala em volta.
 */
export function pintarPoco(tela: HTMLCanvasElement, parede: Uint8ClampedArray | undefined, piso: Uint8ClampedArray | undefined, t: number): void {
  const p = tela.getContext('2d');
  const { width: L, height: A } = tela;
  if (!p || L === 0 || A === 0) return;
  const quadro = p.createImageData(L, A);
  const caiu = (FUNDO_DO_POCO - NO_PISO) * t ** 2;
  const falta = FUNDO_DO_POCO - caiu;
  const foco = Math.max(L, A) / 2.2;
  const [c, s] = [Math.cos(0.5 * t), Math.sin(0.5 * t)];
  const fracao = (v: number): number => Math.floor((v - Math.floor(v)) * LADO_DA_TEXTURA);
  for (let y = 0; y < A; y++) {
    for (let x = 0; x < L; x++) {
      const [dx, dy] = [(x + 0.5 - L / 2) / foco, (y + 0.5 - A / 2) / foco];
      const [rx, ry] = [dx * c - dy * s, dx * s + dy * c];
      const naParede = 0.5 / Math.max(Math.abs(rx), Math.abs(ry), 1e-6);
      const i = (y * L + x) * 4;
      quadro.data[i + 3] = 255;
      const noPoco = naParede < falta - 1;
      const textura = noPoco ? parede : piso;
      if (!textura) continue;
      const deLado = Math.abs(rx) > Math.abs(ry);
      const [u, v] = noPoco ? [(deLado ? ry : rx) * naParede + 0.5, caiu + naParede] : [rx * falta + 0.5, ry * falta + 0.5];
      const luz = noPoco
        ? Math.max(0, 1 - naParede / 5) * (deLado ? 0.72 : 1)
        : Math.max(0, 1.1 - falta * 0.07 - Math.hypot(rx, ry) * falta * 0.2);
      const j = (fracao(v) * LADO_DA_TEXTURA + fracao(u)) * 4;
      for (let k = 0; k < 3; k++) quadro.data[i + k] = (textura[j + k] ?? 0) * luz;
    }
  }
  p.putImageData(quadro, 0, 0);
}

/** A cena do poço: do primeiro quadro até o piso, que chega quando ela começa a sumir. */
export const POCO_MS = TEMPOS.entrada + TEMPOS.parada.queda;
