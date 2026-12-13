import { useState } from 'react';
import { precoDaTroca } from '../engine/cidade';
import { AVANCADAS, avancadasDe } from '../engine/dados/avancadas';
import { AVANCADA } from '../engine/dados/balanceamento';
import { HABILIDADES } from '../engine/dados/habilidades';
import { serveEm } from '../engine/equipamento';
import type { AvancadaId, Personagem } from '../engine/types';
import { Moldura } from './Carta';
import { RESUMO_AVANCADA, descrever, nomeDaPeca } from './descricoes';
import { Folha } from './Folha';
import { Retrato } from './Retrato';

export const podeEscolherClasse = (p: Personagem): boolean => !p.avancada && p.nivel >= AVANCADA.nivel;

interface Props {
  p: Personagem;
  ouro: number;
  recorde: number;
  aoTrocar: (avancada: AvancadaId) => void;
}

const OU = new Intl.ListFormat('pt-BR', { type: 'disjunction' });
/** "Cavaleiro, Berserker ou Paladino." */
const listar = (ids: AvancadaId[]): string => OU.format(ids.map((id) => AVANCADAS[id].nome));

export function ClasseAvancada({ p, ouro, recorde, aoTrocar }: Props) {
  const [aberta, setAberta] = useState(false);
  const opcoes = avancadasDe(p.classe);

  if (p.nivel < AVANCADA.nivel) {
    return (
      <section>
        <h2>Classe</h2>
        <p className="suave">
          No nível {AVANCADA.nivel}, {p.nome} poderá virar {listar(opcoes)}.
        </p>
      </section>
    );
  }
  // Aponta para depois da última quando já aprendeu todas.
  const conhecidas = AVANCADA.niveis.filter((n) => n <= p.nivel).length;
  const proxima = p.avancada && HABILIDADES[AVANCADAS[p.avancada].habilidades[conhecidas] ?? ''];
  // Com os espaços cheios, o que chegou agora não entra sozinho na luta.
  const paradas = (p.avancada ? AVANCADAS[p.avancada].habilidades.slice(0, conhecidas) : []).filter(
    (id) => HABILIDADES[id]?.tipo !== 'utilitaria' && ![...p.sequencia, ...p.passivas].includes(id),
  );
  return (
    <section>
      <h2>Classe</h2>
      {p.avancada ? (
        <p className="suave">
          {RESUMO_AVANCADA[p.avancada]}
          {proxima && ` No nível ${AVANCADA.niveis[conhecidas]}, aprende ${proxima.nome}.`}
        </p>
      ) : (
        <p>
          {p.nome} já pode virar {listar(opcoes)}. A primeira troca é grátis.
        </p>
      )}
      {paradas.length > 0 && (
        <p className="novidade">Fora da luta: {paradas.map((id) => HABILIDADES[id]?.nome).join(', ')}.</p>
      )}
      <button className={p.avancada ? undefined : 'principal'} onClick={() => setAberta(true)}>
        {p.avancada ? 'Trocar de classe' : 'Escolher a classe'}
      </button>
      {aberta && (
        <Escolha
          p={p}
          opcoes={opcoes.filter((id) => id !== p.avancada)}
          ouro={ouro}
          recorde={recorde}
          aoTrocar={(id) => {
            setAberta(false);
            aoTrocar(id);
          }}
          aoFechar={() => setAberta(false)}
        />
      )}
    </section>
  );
}

interface PropsEscolha extends Props {
  opcoes: AvancadaId[];
  aoFechar: () => void;
}

function Escolha({ p, opcoes, ouro, recorde, aoTrocar, aoFechar }: PropsEscolha) {
  const [escolhida, setEscolhida] = useState<AvancadaId | null>(null);
  const preco = precoDaTroca(p, recorde);
  const depois = precoDaTroca({ ...p, avancada: opcoes[0] ?? null }, recorde);

  if (escolhida) {
    const { nome } = AVANCADAS[escolhida];
    const armaVolta = p.arma && !serveEm(p.arma, { ...p, avancada: escolhida });
    return (
      <Folha titulo={`${p.nome} vira ${nome}?`} aoFechar={() => setEscolhida(null)}>
        <p>
          {p.avancada
            ? `Custa ${preco} de ouro, e as habilidades de ${AVANCADAS[p.avancada].nome} saem da preparação.`
            : `É grátis. Mudar de ideia depois custa ${depois} de ouro, e o preço sobe com o seu recorde.`}
        </p>
        {armaVolta && p.arma && (
          <p>
            {nome} não usa {nomeDaPeca(p.arma)}: ela volta para as peças guardadas.
          </p>
        )}
        <div className="controles">
          <button onClick={() => setEscolhida(null)}>Ver de novo</button>
          <button className="principal" onClick={() => aoTrocar(escolhida)}>
            {preco > 0 ? `Trocar por ${preco}` : `Virar ${nome}`}
          </button>
        </div>
      </Folha>
    );
  }
  return (
    <Folha titulo={p.avancada ? 'Trocar de classe' : 'Escolha a classe'} aoFechar={aoFechar}>
      {preco > ouro && <p>A troca custa {preco} de ouro. Você tem {ouro}.</p>}
      <ul className="lista">
        {opcoes.map((id) => {
          const { nome, habilidades } = AVANCADAS[id];
          return (
            <li key={id}>
              <span className="carta">
                <Moldura raridade={p.raridade}>
                  <Retrato p={{ ...p, avancada: id }} />
                </Moldura>
                <span className="carta-texto">
                  <strong className="nome">{nome}</strong>
                  <span className="suave">{RESUMO_AVANCADA[id]}</span>
                </span>
              </span>
              <ul className="habilidades" aria-label={`Habilidades de ${nome}`}>
                {habilidades.map((h, i) => {
                  const habilidade = HABILIDADES[h];
                  return (
                    habilidade && (
                      <li key={h}>
                        <span>
                          <strong>{habilidade.nome}</strong>
                          <span className="custo"> nível {AVANCADA.niveis[i]}</span>
                          <span className="suave">{descrever(habilidade)}</span>
                        </span>
                      </li>
                    )
                  );
                })}
              </ul>
              <button className="principal" disabled={preco > ouro} onClick={() => setEscolhida(id)}>
                Escolher {nome}
              </button>
            </li>
          );
        })}
      </ul>
      <button onClick={aoFechar}>Agora não</button>
    </Folha>
  );
}
