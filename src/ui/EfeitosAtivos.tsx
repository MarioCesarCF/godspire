import { NOME_ATRIBUTO as SIGLA } from '../engine/log';
import type { AtributoModificavel } from '../engine/types';
import { desenho } from './arte';
import type { Efeitos } from './reproducao';

/** Quantos cabem na carta; o resto vira "+N". */
const MAXIMO = 4;

interface Icone {
  nome: 'sobe' | 'desce' | 'ferida' | 'preso' | 'veneno' | 'gelo';
  sigla?: string;
}

/** Os que mudam mais a luta primeiro; cada atributo aparece uma vez, na direção da soma. */
export function iconesDe({ modificadores, venenos, ferida, preso }: Efeitos): Icone[] {
  const somas = new Map<AtributoModificavel, number>();
  const daRuna = new Set(modificadores.filter((m) => m.origem === 'armadilha_gelo').map((m) => m.atributo));
  for (const m of modificadores) somas.set(m.atributo, (somas.get(m.atributo) ?? 0) + m.valor);
  return [
    ...(preso ? [{ nome: 'preso' } as const] : []),
    ...(ferida ? [{ nome: 'ferida' } as const] : []),
    ...(venenos.length > 0 ? [{ nome: 'veneno' } as const] : []),
    // Somas de frações: +15% e −15% podem não dar zero exato.
    ...[...somas].flatMap(([atributo, soma]): Icone[] =>
      Math.abs(soma) < 1e-6 ? [] : [{ nome: soma > 0 ? 'sobe' : daRuna.has(atributo) ? 'gelo' : 'desce', sigla: SIGLA[atributo] }],
    ),
  ];
}

/** Só visual: o log diz cada efeito por extenso. */
export function EfeitosAtivos({ efeitos }: { efeitos: Efeitos }) {
  const icones = iconesDe(efeitos);
  if (icones.length === 0) return null;
  return (
    <span className="efeitos" aria-hidden="true">
      {icones.slice(0, MAXIMO).map(({ nome, sigla }) => (
        <span key={sigla ?? nome} className={`efeito efeito-${nome}`}>
          <img className="pixel" src={desenho(`efeitos/${nome}`)} alt="" />
          {sigla && <span className="sigla">{sigla}</span>}
        </span>
      ))}
      {icones.length > MAXIMO && <span className="efeito">+{icones.length - MAXIMO}</span>}
    </span>
  );
}
