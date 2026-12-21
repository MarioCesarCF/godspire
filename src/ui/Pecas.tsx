import { useState, type ReactNode } from 'react';
import { atributosDaPeca, espacoDe, serveEm } from '../engine/equipamento';
import { atributosFinais } from '../engine/personagem';
import type { Atributo, Espaco, Peca, Personagem } from '../engine/types';
import { NOME_ATRIBUTO, NOME_QUALIDADE, descreverEncantamento, listarAtributos, nomeDaPeca, numero } from './descricoes';
import { desenho, nomeDeArquivo } from './arte';
import { Folha } from './Folha';

/** Um desenho por nome: "Cota de malha" → `pecas/cota_de_malha`. */
export const arquivoDaPeca = (peca: Pick<Peca, 'nome'>): string => `pecas/${nomeDeArquivo(peca.nome)}`;

export function IconePeca({ peca }: { peca: Peca }) {
  return <img className="pixel icone-peca" src={desenho(arquivoDaPeca(peca))} alt="" />;
}

/** Ícone, nome, qualidade, nível e o que a peça dá. `children` vem abaixo. */
export function FichaPeca({ peca, children }: { peca: Peca; children?: ReactNode }) {
  return (
    <span className="peca">
      <IconePeca peca={peca} />
      <strong className={`texto-${peca.raridade}`}>{nomeDaPeca(peca)}</strong>
      <span className="suave">
        Qualidade {NOME_QUALIDADE[peca.raridade]}, nível {peca.nivel}
      </span>
      <span>{listarAtributos(atributosDaPeca(peca))}</span>
      {peca.encantamento && (
        <span className="encantamento">Encantada: {descreverEncantamento(peca.encantamento)}</span>
      )}
      {children}
    </span>
  );
}

/** Peças em quadrados, com a borda na cor da qualidade e a melhoria no canto. Um toque escolhe; outro solta. */
export function GradeDePecas({
  pecas,
  escolhida,
  aoEscolher,
}: {
  pecas: Peca[];
  escolhida: string | null;
  aoEscolher: (id: string | null) => void;
}) {
  return (
    <ul className="itens">
      {pecas.map((peca) => (
        <li key={peca.id}>
          <button
            className={`item raridade-${peca.raridade}`}
            aria-pressed={escolhida === peca.id}
            aria-label={`${nomeDaPeca(peca)}, ${NOME_QUALIDADE[peca.raridade]}, nível ${peca.nivel}`}
            onClick={() => aoEscolher(escolhida === peca.id ? null : peca.id)}
          >
            <IconePeca peca={peca} />
            {peca.encantamento && <span className="encantada" aria-hidden>✦</span>}
            {peca.melhoria > 0 && <span className="quantidade">+{peca.melhoria}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

const forca = (peca: Peca): number =>
  Object.values(atributosDaPeca(peca)).reduce((s, x) => s + x, 0);

/** Agrupa por tipo, com as mais fortes primeiro. */
export const ordenarPecas = (pecas: Peca[]): Peca[] =>
  [...pecas].sort((a, b) => a.tipo.localeCompare(b.tipo) || forca(b) - forca(a));

const ESPACOS: { espaco: Espaco; nome: string }[] = [
  { espaco: 'arma', nome: 'Arma' },
  { espaco: 'armadura', nome: 'Armadura' },
];

/** Há um espaço vazio e uma peça guardada que serve nele? */
export const temPecaParaUsar = (p: Personagem, guardadas: Peca[]): boolean =>
  guardadas.some((peca) => p[espacoDe(peca)] === null && serveEm(peca, p));

interface Props {
  p: Personagem;
  guardadas: Peca[];
  aoVestir: (idPeca: string) => void;
  /** Sem ele, a peça só é trocada. */
  aoTirar?: (espaco: Espaco) => void;
  /** No descanso da torre: as opções são as achadas nesta incursão. */
  naMochila?: boolean;
}

export function Equipamento({ p, guardadas, aoVestir, aoTirar, naMochila }: Props) {
  const onde = naMochila ? 'na mochila' : 'guardada';
  const [escolhendo, setEscolhendo] = useState<Espaco | null>(null);
  const opcoesDe = (espaco: Espaco): Peca[] =>
    ordenarPecas(guardadas.filter((x) => espacoDe(x) === espaco && serveEm(x, p)));

  return (
    <section>
      <h2>Equipamento</h2>
      {naMochila && <p className="suave">A peça que sair vai para a mochila: numa derrota, ela fica na torre.</p>}
      <ul className="habilidades">
        {ESPACOS.map(({ espaco, nome }) => {
          const atual = p[espaco];
          const temOpcao = opcoesDe(espaco).length > 0;
          return (
            <li key={espaco}>
              {atual ? (
                <FichaPeca peca={atual} />
              ) : (
                <span>
                  <strong>{nome}</strong>
                  <span className="suave">
                    {temOpcao ? 'Espaço vazio.' : `Nenhuma ${onde} que sirva em ${p.nome}.`}
                  </span>
                </span>
              )}
              {(atual ?? temOpcao) && (
                <button
                  aria-label={`${atual ? 'Trocar' : 'Escolher'} ${nome.toLowerCase()}`}
                  onClick={() => setEscolhendo(espaco)}
                >
                  {atual ? 'Trocar' : 'Escolher'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {escolhendo && (
        <Folha titulo={escolhendo === 'arma' ? 'Escolher arma' : 'Escolher armadura'} aoFechar={() => setEscolhendo(null)}>
          {opcoesDe(escolhendo).length === 0 && <p>Nenhuma outra {onde} que sirva em {p.nome}.</p>}
          <ul className="habilidades">
            {opcoesDe(escolhendo).map((peca) => (
              <li key={peca.id}>
                <FichaPeca peca={peca}>
                  {p[escolhendo] && <Diferenca p={p} peca={peca} />}
                </FichaPeca>
                <button
                  aria-label={`Usar ${nomeDaPeca(peca)}`}
                  onClick={() => {
                    aoVestir(peca.id);
                    setEscolhendo(null);
                  }}
                >
                  Usar
                </button>
              </li>
            ))}
          </ul>
          {aoTirar && p[escolhendo] && (
            <button
              onClick={() => {
                aoTirar(escolhendo);
                setEscolhendo(null);
              }}
            >
              Tirar {nomeDaPeca(p[escolhendo])}
            </button>
          )}
          <button className="texto" onClick={() => setEscolhendo(null)}>
            Deixar como está
          </button>
        </Folha>
      )}
    </section>
  );
}

/** O que muda em cada atributo ao trocar a peça atual por esta. */
function Diferenca({ p, peca }: { p: Personagem; peca: Peca }) {
  const antes = atributosFinais(p);
  const depois = atributosFinais({ ...p, [espacoDe(peca)]: peca });
  const mudancas = (Object.keys(NOME_ATRIBUTO) as Atributo[])
    .map((a) => ({ a, delta: depois[a] - antes[a] }))
    .filter(({ delta }) => Math.abs(delta) >= 0.05);
  if (mudancas.length === 0) return <span className="suave">Igual à atual.</span>;
  return (
    <span className="diferencas">
      {mudancas.map(({ a, delta }) => (
        <span key={a} className={delta > 0 ? 'melhora' : 'piora'}>
          {NOME_ATRIBUTO[a]} {delta > 0 ? '+' : '−'}
          {numero(Math.abs(delta))}
        </span>
      ))}
    </span>
  );
}
