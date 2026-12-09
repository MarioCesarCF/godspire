import { aplicarPassivasDeAtributo } from './combate';
import { ATAQUE_BASICO, ESPACOS, RARIDADES } from './dados/balanceamento';
import { CLASSES, RETRATOS_POR_CLASSE } from './dados/classes';
import { HABILIDADES, habilidade } from './dados/habilidades';
import { criarRng } from './rng';
import type { Atributo, Atributos, ClasseId, FichaCombatente, Personagem, Raridade } from './types';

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
    raridade: novo.raridade,
    retrato: novo.retrato ?? novo.semente % RETRATOS_POR_CLASSE,
    nivel: novo.nivel ?? 1,
    xp: 0,
    ordemHabilidades: criarRng(novo.semente).embaralhar(classe.habilidadesSorteaveis),
    sequencia: [...classe.habilidadesIniciais],
    passivas: [],
  };
}

/** Atributos por classe, raridade e nível, sem passivas. Arredonda só no fim. */
export function atributosNoNivel(classeId: ClasseId, raridade: Raridade, nivel: number): Atributos {
  const { iniciais, crescimento } = CLASSES[classeId];
  const { multiplicador } = RARIDADES[raridade];
  const atributos = { ...iniciais };
  for (const a of Object.keys(atributos) as Atributo[]) {
    atributos[a] = Math.round(iniciais[a] + crescimento[a] * multiplicador * (nivel - 1));
  }
  return atributos;
}

/** Atributos já com as passivas equipadas. */
export function atributosFinais(p: Personagem): Atributos {
  return aplicarPassivasDeAtributo(
    atributosNoNivel(p.classe, p.raridade, p.nivel),
    p.passivas.map((id) => habilidade(id, 'passiva')),
  );
}

/** Equipa as primeiras ativas e passivas aprendidas, para quem chega sem preparação. */
export function prepararPadrao(p: Personagem): Personagem {
  const doTipo = (tipo: string): string[] =>
    repertorio(p).filter((id) => HABILIDADES[id]?.tipo === tipo);
  return {
    ...p,
    sequencia: doTipo('ativa').slice(0, ESPACOS.ativas),
    passivas: doTipo('passiva').slice(0, ESPACOS.passivas),
  };
}

/** Ids de todas as habilidades que o personagem já conhece. */
export function repertorio(p: Personagem): string[] {
  const aprendidas = Math.floor(p.nivel / RARIDADES[p.raridade].niveisPorHabilidade);
  return [...CLASSES[p.classe].habilidadesIniciais, ...p.ordemHabilidades.slice(0, aprendidas)];
}

/** Ficha para o combate. Falha se a preparação não respeitar os espaços ou o repertório. */
export function fichaDeCombate(p: Personagem): FichaCombatente {
  validarPreparacao(p);
  return {
    id: p.id,
    nome: p.nome,
    atributos: atributosNoNivel(p.classe, p.raridade, p.nivel),
    sequencia: [...p.sequencia],
    passivas: [...p.passivas],
  };
}

function validarPreparacao(p: Personagem): void {
  if (p.sequencia.length > ESPACOS.ativas) {
    throw new Error(`${p.nome}: no máximo ${ESPACOS.ativas} habilidades ativas`);
  }
  if (p.passivas.length > ESPACOS.passivas) {
    throw new Error(`${p.nome}: no máximo ${ESPACOS.passivas} passivas`);
  }
  if (new Set(p.passivas).size !== p.passivas.length) {
    throw new Error(`${p.nome}: passiva repetida`);
  }
  const conhecidas = new Set([ATAQUE_BASICO, ...repertorio(p)]);
  for (const id of [...p.sequencia, ...p.passivas]) {
    if (!conhecidas.has(id)) throw new Error(`${p.nome} não conhece a habilidade ${id}`);
  }
  for (const id of p.sequencia) habilidade(id, 'ativa');
  for (const id of p.passivas) habilidade(id, 'passiva');
}
