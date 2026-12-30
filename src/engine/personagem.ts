import { aplicarPassivasDeAtributo } from './combate';
import { AVANCADAS } from './dados/avancadas';
import { APRENDIZADO, ATAQUE_BASICO, AVANCADA, ESPACOS, RARIDADES } from './dados/balanceamento';
import { CLASSES, RETRATOS_POR_CLASSE } from './dados/classes';
import { HABILIDADES, habilidade } from './dados/habilidades';
import { armaDe, atributosDaPeca, serveEm, umaCasa } from './equipamento';
import { criarRng, type Rng } from './rng';
import type {
  Atributo,
  Atributos,
  AvancadaId,
  ClasseId,
  FichaCombatente,
  Personagem,
  Raridade,
} from './types';

export interface NovoPersonagem {
  id: string;
  nome: string;
  classe: ClasseId;
  raridade: Raridade;
  /** Define a ordem em que as habilidades são aprendidas. */
  semente: number;
  nivel?: number;
  /** Ausente: sai da semente. */
  retrato?: number;
}

export function criarPersonagem(novo: NovoPersonagem): Personagem {
  const classe = CLASSES[novo.classe];
  return {
    id: novo.id,
    nome: novo.nome,
    classe: novo.classe,
    avancada: null,
    raridade: novo.raridade,
    retrato: novo.retrato ?? novo.semente % RETRATOS_POR_CLASSE,
    nivel: novo.nivel ?? 1,
    xp: 0,
    ordemHabilidades: ordemDeAprendizado(criarRng(novo.semente), novo.classe),
    sequencia: espacosAtivos(classe.habilidadesIniciais),
    passivas: [],
    arma: null,
    armadura: null,
  };
}

/** Sorteio sem repetição, com as raras pesando menos: dois da mesma classe aprendem coisas diferentes. */
function ordemDeAprendizado(rng: Rng, classeId: ClasseId): string[] {
  const { habilidadesSorteaveis, habilidadesRaras } = CLASSES[classeId];
  const restantes = [
    ...habilidadesSorteaveis.map((id) => ({ id, peso: 1 })),
    ...habilidadesRaras.map((id) => ({ id, peso: APRENDIZADO.pesoRara })),
  ];
  const ordem: string[] = [];
  while (ordem.length < APRENDIZADO.sorteadas && restantes.length > 0) {
    let ponto = rng.entre(0, restantes.reduce((soma, h) => soma + h.peso, 0));
    const achado = restantes.findIndex((h) => (ponto -= h.peso) < 0);
    const i = achado < 0 ? restantes.length - 1 : achado;
    ordem.push(...restantes.splice(i, 1).map((h) => h.id));
  }
  return ordem;
}

/** Atributos por classe, raridade e nível, sem peças nem passivas. Arredonda só no fim. */
export function atributosNoNivel(
  classeId: ClasseId,
  raridade: Raridade,
  nivel: number,
  avancadaId: AvancadaId | null = null,
): Atributos {
  const { iniciais, crescimento } = CLASSES[classeId];
  const { multiplicador } = RARIDADES[raridade];
  const avancada = avancadaId && AVANCADAS[avancadaId];
  // Conta sempre do nível da troca: promover mais tarde não deixa ninguém para trás.
  const niveisDaBase = (avancada ? Math.min(nivel, AVANCADA.nivel) : nivel) - 1;
  const atributos = { ...iniciais };
  for (const a of Object.keys(atributos) as Atributo[]) {
    const daBase = avancada?.bateComMagia && a === 'atq' ? 'atm' : a;
    const extra = avancada ? avancada.crescimento[a] * multiplicador * (nivel - 1 - niveisDaBase) : 0;
    atributos[a] = Math.round(iniciais[daBase] + crescimento[daBase] * multiplicador * niveisDaBase + extra);
  }
  return atributos;
}

/** Atributos com a arma e a armadura, sem passivas. A luta e o mapa partem daqui. */
function atributosComPecas(p: Personagem): Atributos {
  const atributos = atributosNoNivel(p.classe, p.raridade, p.nivel, p.avancada);
  for (const peca of [p.arma, p.armadura]) {
    if (!peca) continue;
    const soma = atributosDaPeca(peca);
    for (const a of Object.keys(soma) as Atributo[]) {
      atributos[a] = umaCasa(atributos[a] + (soma[a] ?? 0));
    }
  }
  return atributos;
}

/** Atributos já com as peças e as passivas equipadas. */
export function atributosFinais(p: Personagem): Atributos {
  return aplicarPassivasDeAtributo(
    atributosComPecas(p),
    p.passivas.map((id) => habilidade(id, 'passiva')),
  );
}

/** Os espaços de ativa com estas habilidades no começo e o resto vazio. */
export function espacosAtivos(ids: readonly string[]): (string | null)[] {
  return Array.from({ length: ESPACOS.ativas }, (_, i) => ids[i] ?? null);
}

/** Equipa as primeiras ativas e passivas aprendidas, para quem chega sem preparação. */
export function prepararPadrao(p: Personagem): Personagem {
  const doTipo = (tipo: string): string[] =>
    repertorio(p).filter((id) => HABILIDADES[id]?.tipo === tipo);
  return {
    ...p,
    sequencia: espacosAtivos(doTipo('ativa').slice(0, ESPACOS.ativas)),
    passivas: doTipo('passiva').slice(0, ESPACOS.passivas),
  };
}

/** Ids de todas as habilidades que o personagem já conhece. */
export function repertorio(p: Personagem): string[] {
  const aprendidas = Math.floor(p.nivel / RARIDADES[p.raridade].niveisPorHabilidade);
  const daAvancada = p.avancada
    ? AVANCADAS[p.avancada].habilidades.filter((_, i) => p.nivel >= (AVANCADA.niveis[i] ?? Infinity))
    : [];
  return [
    ...CLASSES[p.classe].habilidadesIniciais,
    ...p.ordemHabilidades.slice(0, aprendidas),
    ...daAvancada,
  ];
}

/** O que uma evolução pode ensinar: as ativas e passivas da classe base que ele não aprendeu. */
export function habilidadesDaEvolucao(p: Personagem): string[] {
  const { habilidadesSorteaveis, habilidadesRaras } = CLASSES[p.classe];
  return [...habilidadesSorteaveis, ...habilidadesRaras].filter(
    (id) => !p.ordemHabilidades.includes(id) && HABILIDADES[id]?.tipo !== 'utilitaria',
  );
}

/** O Ataque de cada um sai do atributo da arma dele: Magia para quem usa a mágica. */
export const ataqueBasicoDe = (p: Personagem): string => (armaDe(p) === 'arma_magica' ? 'ataque_magico' : 'ataque_fisico');

/** Ficha para o combate. Falha se a preparação não respeitar os espaços ou o repertório. */
export function fichaDeCombate(p: Personagem): FichaCombatente {
  validarPreparacao(p);
  const basico = ataqueBasicoDe(p);
  return {
    id: p.id,
    nome: p.nome,
    atributos: atributosComPecas(p),
    sequencia: p.sequencia.map((id) => (id === null || id === ATAQUE_BASICO ? basico : id)),
    basico,
    passivas: [...p.passivas],
    ...(p.arma?.encantamento?.tipo === 'elemental' && {
      elementoArma: { elemento: p.arma.encantamento.elemento, fracao: p.arma.encantamento.fracao },
    }),
  };
}

function validarPreparacao(p: Personagem): void {
  if (p.sequencia.length !== ESPACOS.ativas) {
    throw new Error(`${p.nome}: a sequência tem ${ESPACOS.ativas} espaços`);
  }
  if (p.passivas.length > ESPACOS.passivas) {
    throw new Error(`${p.nome}: no máximo ${ESPACOS.passivas} passivas`);
  }
  if (new Set(p.passivas).size !== p.passivas.length) {
    throw new Error(`${p.nome}: passiva repetida`);
  }
  const conhecidas = new Set([ATAQUE_BASICO, ...repertorio(p)]);
  const ativas = p.sequencia.filter((id) => id !== null);
  for (const id of [...ativas, ...p.passivas]) {
    if (!conhecidas.has(id)) throw new Error(`${p.nome} não conhece a habilidade ${id}`);
  }
  for (const peca of [p.arma, p.armadura]) {
    if (peca && !serveEm(peca, p)) throw new Error(`${peca.nome} não serve em ${p.nome}`);
  }
  for (const id of ativas) habilidade(id, 'ativa');
  for (const id of p.passivas) habilidade(id, 'passiva');
}
