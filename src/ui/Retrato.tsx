import type { CriaturaId, Personagem } from '../engine/types';
import { desenho, nomeDeArquivo } from './arte';

type Aparencia = Pick<Personagem, 'classe' | 'retrato'> & Partial<Pick<Personagem, 'avancada' | 'arma'>>;

/**
 * Do fundo para a frente. Sem arma equipada, o boneco com a arma da classe; com ela, o boneco sem arma e a arma
 * equipada na mão.
 */
export function desenhosDoHeroi(p: Aparencia): string[] {
  const boneco = `${p.avancada ?? p.classe}${p.retrato}`;
  return p.arma
    ? [desenho(`herois/sem_arma/${boneco}`), desenho(`armas/${nomeDeArquivo(p.arma.nome)}`)]
    : [desenho(`herois/${boneco}`)];
}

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

/** Com arma equipada, o boneco vai no fundo da imagem e a arma por cima. */
export function Retrato({ p }: { p: Aparencia }) {
  const [fundo, frente] = desenhosDoHeroi(p);
  return (
    <img
      className="retrato pixel"
      src={frente ?? fundo}
      style={frente ? { backgroundImage: `url(${fundo})` } : undefined}
      alt=""
      draggable={false}
    />
  );
}

export function RetratoInimigo({ chave }: { chave: string }) {
  return <img className="retrato pixel" src={desenhoDoInimigo(chave)} alt="" draggable={false} />;
}

export function RetratoCriatura({ id }: { id: CriaturaId }) {
  return <img className="retrato pixel" src={desenhoDaCriatura(id)} alt="" draggable={false} />;
}
