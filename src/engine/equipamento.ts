import { ENCANTAMENTO, RARIDADES, ouroDoAndar } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import { AVANCADAS } from './dados/avancadas';
import { ATRIBUTOS_PECA, EQUIPAMENTO as Q, FAIXAS_ARMADURA, NOMES_PECA, PESO_TIPO_PECA } from './dados/equipamento';
import { sortearRaridade } from './raridade';
import { criarRng, derivarSemente, sortear, sortearPorPeso } from './rng';
import type { Atributo, Encantamento, Espaco, Peca, Personagem, Raridade, TipoArma, TipoArmadura, TipoPeca } from './types';

export function sortearPeca(semente: number, nivel: number, minimo?: Raridade): Peca {
  const rng = criarRng(semente);
  const tipo = sortearPorPeso(rng, PESO_TIPO_PECA);
  return {
    id: `peca-${semente}`,
    tipo,
    nome: ehArmadura(tipo) ? nomeDaArmadura(tipo, nivel) : sortear(rng, NOMES_PECA[tipo]),
    nivel,
    raridade: sortearRaridade(rng, minimo),
    melhoria: 0,
    encantamento: null,
  };
}

export const ehArmadura = (tipo: TipoPeca): tipo is TipoArmadura =>
  tipo === 'armadura_fisica' || tipo === 'armadura_magica';

/** Pelo andar em que foi achada. */
export const nomeDaArmadura = (tipo: TipoArmadura, nivel: number): string =>
  NOMES_PECA[tipo][FAIXAS_ARMADURA.filter((ate) => nivel > ate).length] ?? '';

export const espacoDe = (peca: Peca): Espaco => (ehArmadura(peca.tipo) ? 'armadura' : 'arma');

type Classes = Pick<Personagem, 'classe' | 'avancada'>;

export const armaDe = ({ classe, avancada }: Classes): TipoArma =>
  (avancada && AVANCADAS[avancada].arma) ?? CLASSES[classe].arma;

export const armaduraDe = (p: Classes): TipoArmadura =>
  armaDe(p) === 'arma_fisica' ? 'armadura_fisica' : 'armadura_magica';

export const serveEm = (peca: Peca, p: Classes): boolean =>
  peca.tipo === (ehArmadura(peca.tipo) ? armaduraDe(p) : armaDe(p));

/** O que a peça soma aos atributos, com uma casa decimal. PV é sempre inteiro. */
export function atributosDaPeca(peca: Peca): Partial<Record<Atributo, number>> {
  const fator = fatorDaPeca(peca) * (1 + Q.crescimento * (peca.nivel - 1));
  const { pv, ...outros } = ATRIBUTOS_PECA[peca.tipo];
  const total: Partial<Record<Atributo, number>> = {};
  for (const a of Object.keys(outros) as (keyof typeof outros)[]) {
    total[a] = umaCasa((outros[a] ?? 0) * fator);
  }
  const base = pv === undefined ? total : { pv: Math.round(pv * fator), ...total };
  const { encantamento } = peca;
  if (encantamento?.tipo !== 'atributo') return base;
  const { atributo, valor } = encantamento;
  const soma = (base[atributo] ?? 0) + valor;
  return { ...base, [atributo]: atributo === 'pv' ? Math.round(soma) : umaCasa(soma) };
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

// Encantamento

/** A peça é encantável a partir deste recorde. */
export const encantamentoLiberado = (recorde: number): boolean => recorde >= ENCANTAMENTO.andarMinimo;

/** Refazer sai mais caro que o primeiro. */
export function precoDeEncantar(peca: Peca): number {
  const fator = peca.encantamento ? ENCANTAMENTO.fatorRefazer : 1;
  return Math.round(ENCANTAMENTO.preco[peca.raridade] * fator * ouroDoAndar(peca.nivel));
}

/**
 * O próximo encantamento da peça: sempre o mesmo para a mesma peça e o mesmo número de tentativas, e outro a cada
 * vez que ela é encantada de novo.
 */
export function sortearEncantamento(peca: Peca): Encantamento {
  const rolagens = (peca.encantamento?.rolagens ?? 0) + 1;
  const rng = criarRng(derivarSemente(peca.id, 'encantamento', rolagens));
  if (!ehArmadura(peca.tipo) && rng.chance(ENCANTAMENTO.chanceElemental)) {
    const [min, max] = ENCANTAMENTO.fracaoElemental[peca.raridade];
    const fracao = Math.round(rng.entre(min, max) * 100) / 100;
    return { tipo: 'elemental', elemento: sortear(rng, ENCANTAMENTO.elementos), fracao, rolagens };
  }
  const atributo = sortear(rng, ENCANTAMENTO.atributos[peca.tipo]);
  const [menos, mais] = ENCANTAMENTO.faixaDeSorte;
  const cru =
    ENCANTAMENTO.base[atributo] *
    (1 + Q.crescimento * (peca.nivel - 1)) *
    Q.fatorRaridade[peca.raridade] *
    rng.entre(menos, mais);
  return { tipo: 'atributo', atributo, valor: atributo === 'pv' ? Math.max(1, Math.round(cru)) : Math.max(0.1, umaCasa(cru)), rolagens };
}
