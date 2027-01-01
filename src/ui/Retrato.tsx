import type { CriaturaId, Personagem } from '../engine/types';
import { desenho, nomeDeArquivo } from './arte';
import PARTES from './arte/herois/partes.json';

type Aparencia = Pick<Personagem, 'classe' | 'retrato'> & Partial<Pick<Personagem, 'avancada' | 'arma' | 'armadura'>>;

/** A roupa e a arma que cada boneco usa sem peça equipada, gravadas por scripts/montar-arte.py. */
const PARTES_DO_BONECO: Record<string, { roupa: string; arma: string | null } | undefined> = PARTES;

/**
 * Do fundo para a frente. Sem peça equipada, o boneco inteiro. Com alguma, ele em partes: o que fica atrás da roupa,
 * a roupa (a armadura equipada ou a da classe), o que fica na frente (cabelo, elmo, escudo) e a arma na mão direita.
 */
export function desenhosDoHeroi(p: Aparencia): string[] {
  const boneco = `${p.avancada ?? p.classe}${p.retrato}`;
  if (!p.arma && !p.armadura) return [desenho(`herois/${boneco}`)];
  const partes = PARTES_DO_BONECO[boneco];
  if (!partes) throw new Error(`Boneco sem partes: ${boneco}`);
  const arma = p.arma ? `armas/${nomeDeArquivo(p.arma.nome)}` : partes.arma && `herois/partes/${partes.arma}`;
  return [
    `herois/atras/${boneco}`,
    p.armadura ? `armaduras/${nomeDeArquivo(p.armadura.nome)}` : `herois/partes/${partes.roupa}`,
    `herois/frente/${boneco}`,
    ...(arma ? [arma] : []),
  ].map(desenho);
}

export const desenhoDoInimigo = (chave: string): string => desenho(`inimigos/${chave}`);

/** Os que voam ou nadam: ficam acima do chão, subindo e descendo. Em scripts/montar-arte.py são os `NO_AR`. */
const FLUTUAM = new Set([
  'agua_viva',
  'fantasma',
  'morcego',
  'morcego_de_fogo',
  'vespa',
  'diabrete_rubro',
  'elemental_de_fogo',
  'elemental_de_gelo',
]);
export const flutua = (chave: string): boolean => FLUTUAM.has(chave);

/** Quem também é inimigo tem desenho próprio, para não se confundir com ele; os do Necromante são os mesmos mortos. */
const DESENHO_CRIATURA: Record<CriaturaId, string> = {
  lobo: 'criaturas/lobo',
  urso: 'criaturas/urso',
  esqueleto: 'inimigos/esqueleto',
  cavaleiro_morto: 'inimigos/cavaleiro_morto',
  espirito_do_bosque: 'criaturas/espirito_do_bosque',
};
export const desenhoDaCriatura = (id: CriaturaId): string => desenho(DESENHO_CRIATURA[id]);

/** Em partes, a de cima é a imagem e as outras, o fundo dela (no CSS, o primeiro fundo fica por cima). */
export function Retrato({ p }: { p: Aparencia }) {
  const camadas = desenhosDoHeroi(p);
  const fundos = camadas.slice(0, -1).reverse();
  return (
    <img
      className="retrato pixel"
      src={camadas.at(-1)}
      style={fundos.length > 0 ? { backgroundImage: fundos.map((u) => `url(${u})`).join(', ') } : undefined}
      alt=""
      draggable={false}
    />
  );
}

export function RetratoInimigo({ chave }: { chave: string }) {
  return <img className={`retrato pixel ${flutua(chave) ? 'no-ar' : ''}`} src={desenhoDoInimigo(chave)} alt="" draggable={false} />;
}

export function RetratoCriatura({ id }: { id: CriaturaId }) {
  return <img className="retrato pixel" src={desenhoDaCriatura(id)} alt="" draggable={false} />;
}
