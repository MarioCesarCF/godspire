import type { CriaturaId, Personagem } from '../engine/types';
import { desenho } from './arte';

type Aparencia = Pick<Personagem, 'classe' | 'retrato'> & Partial<Pick<Personagem, 'avancada'>>;

export const desenhoDoHeroi = (p: Aparencia): string =>
  desenho(`herois/${p.avancada ?? p.classe}${p.retrato}`);

export const desenhoDoInimigo = (chave: string): string => desenho(`inimigos/${chave}`);

/** As criaturas usam os desenhos dos inimigos parecidos. */
const DESENHO_CRIATURA: Record<CriaturaId, string> = {
  lobo: 'lobo',
  urso: 'urso',
  esqueleto: 'esqueleto',
  cavaleiro_morto: 'cavaleiro_morto',
  espirito_do_bosque: 'driade',
};
export const desenhoDaCriatura = (id: CriaturaId): string => desenhoDoInimigo(DESENHO_CRIATURA[id]);

export function Retrato({ p }: { p: Aparencia }) {
  return <img className="retrato pixel" src={desenhoDoHeroi(p)} alt="" draggable={false} />;
}

export function RetratoInimigo({ chave }: { chave: string }) {
  return <img className="retrato pixel" src={desenhoDoInimigo(chave)} alt="" draggable={false} />;
}

export function RetratoCriatura({ id }: { id: CriaturaId }) {
  return <img className="retrato pixel" src={desenhoDaCriatura(id)} alt="" draggable={false} />;
}
