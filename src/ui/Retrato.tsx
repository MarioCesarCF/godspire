import type { Personagem } from '../engine/types';
import { desenho } from './arte';

type Aparencia = Pick<Personagem, 'classe' | 'retrato'> & Partial<Pick<Personagem, 'avancada'>>;

export const desenhoDoHeroi = (p: Aparencia): string =>
  desenho(`herois/${p.avancada ?? p.classe}${p.retrato}`);

export const desenhoDoInimigo = (chave: string): string => desenho(`inimigos/${chave}`);

export function Retrato({ p }: { p: Aparencia }) {
  return <img className="retrato pixel" src={desenhoDoHeroi(p)} alt="" draggable={false} />;
}

export function RetratoInimigo({ chave }: { chave: string }) {
  return <img className="retrato pixel" src={desenhoDoInimigo(chave)} alt="" draggable={false} />;
}
