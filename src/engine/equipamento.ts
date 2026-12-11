import { RARIDADES, ouroDoAndar } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import { AVANCADAS } from './dados/avancadas';
import { ATRIBUTOS_PECA, EQUIPAMENTO as Q, NOMES_PECA, PESO_TIPO_PECA } from './dados/equipamento';
import { sortearRaridade } from './raridade';
import { criarRng, sortear, sortearPorPeso } from './rng';
import type { Atributo, Espaco, Peca, Personagem, Raridade, TipoArma } from './types';

export function sortearPeca(semente: number, nivel: number, minimo?: Raridade): Peca {
  const rng = criarRng(semente);
  const tipo = sortearPorPeso(rng, PESO_TIPO_PECA);
  return {
    id: `peca-${semente}`,
    tipo,
    nome: sortear(rng, NOMES_PECA[tipo]),
    nivel,
    raridade: sortearRaridade(rng, minimo),
    melhoria: 0,
  };
}

export const espacoDe = (peca: Peca): Espaco => (peca.tipo === 'armadura' ? 'armadura' : 'arma');

type Classes = Pick<Personagem, 'classe' | 'avancada'>;

export const armaDe = ({ classe, avancada }: Classes): TipoArma =>
  (avancada && AVANCADAS[avancada].arma) ?? CLASSES[classe].arma;

export const serveEm = (peca: Peca, p: Classes): boolean =>
  peca.tipo === 'armadura' || peca.tipo === armaDe(p);

/** O que a peça soma aos atributos, com uma casa decimal. PV é sempre inteiro. */
export function atributosDaPeca(peca: Peca): Partial<Record<Atributo, number>> {
  const fator = fatorDaPeca(peca) * (1 + Q.crescimento * (peca.nivel - 1));
  const { pv, ...outros } = ATRIBUTOS_PECA[peca.tipo];
  const total: Partial<Record<Atributo, number>> = {};
  for (const a of Object.keys(outros) as (keyof typeof outros)[]) {
    total[a] = umaCasa((outros[a] ?? 0) * fator);
  }
  return pv === undefined ? total : { pv: Math.round(pv * fator), ...total };
}

export const umaCasa = (x: number): number => Math.round(x * 10) / 10;

/** A última melhoria iguala a raridade seguinte; a Lendária anda no passo da Épica. */
function fatorDaPeca({ raridade, melhoria }: Peca): number {
  const fatores = (Object.keys(RARIDADES) as Raridade[]).map((r) => Q.fatorRaridade[r]);
  const atual = Q.fatorRaridade[raridade];
  const i = Math.min(fatores.indexOf(atual), fatores.length - 2);
  const passo = ((fatores[i + 1] ?? 0) - (fatores[i] ?? 0)) / Q.melhorias.length;
  return atual + passo * melhoria;
}

/** `null` quando a peça já está no máximo. */
export function precoDaMelhoria(peca: Peca): number | null {
  const andares = Q.melhorias[peca.melhoria];
  return andares === undefined ? null : Math.round(andares * ouroDoAndar(peca.nivel));
}

export const precoDeVenda = (peca: Peca): number =>
  Math.round(Q.venda[peca.raridade] * ouroDoAndar(peca.nivel));
