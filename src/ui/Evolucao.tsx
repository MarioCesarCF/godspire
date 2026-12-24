import { useState } from 'react';
import { precoDaEvolucao } from '../engine/cidade';
import { EVOLUCAO } from '../engine/dados/balanceamento';
import { HABILIDADES } from '../engine/dados/habilidades';
import { habilidadesDaEvolucao } from '../engine/personagem';
import { proximaRaridade } from '../engine/raridade';
import type { Personagem } from '../engine/types';
import { NOME_RARIDADE, descrever } from './descricoes';
import { Folha } from './Folha';

interface Props {
  p: Personagem;
  ouro: number;
  recorde: number;
  aoEvoluir: (habilidade: string) => void;
}

/** Subir de categoria, na cidade. Quem já é Lendário não vê nada. */
export function Evolucao({ p, ouro, recorde, aoEvoluir }: Props) {
  const [aberta, setAberta] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const destino = proximaRaridade(p.raridade);
  const preco = precoDaEvolucao(p, recorde);
  if (destino === null || preco === null) return null;

  const categoria = <span className={`texto-${destino}`}>{NOME_RARIDADE[destino]}</span>;
  if (p.nivel < EVOLUCAO.nivel) {
    return (
      <section>
        <h2>Categoria</h2>
        <p className="suave">
          No nível {EVOLUCAO.nivel}, {p.nome} poderá virar {categoria} e aprender mais uma habilidade.
        </p>
      </section>
    );
  }

  const fechar = () => {
    setAberta(false);
    setEscolhida(null);
  };
  const nova = escolhida && HABILIDADES[escolhida];
  return (
    <section>
      <h2>Categoria</h2>
      <p>
        {p.nome} já pode virar {categoria} por {preco} de ouro: fica mais forte e aprende uma habilidade à sua escolha.
      </p>
      <button onClick={() => setAberta(true)}>Evoluir para {NOME_RARIDADE[destino]}</button>
      {aberta && !nova && (
        <Folha titulo="Escolha a habilidade nova" aoFechar={fechar}>
          {preco > ouro && (
            <p>
              A evolução custa {preco} de ouro. Você tem {ouro}.
            </p>
          )}
          <ul className="habilidades">
            {habilidadesDaEvolucao(p).map((id) => {
              const h = HABILIDADES[id];
              return (
                h && (
                  <li key={id}>
                    <span>
                      <strong>{h.nome}</strong>
                      <span className="custo">
                        {' '}
                        {h.tipo === 'ativa' ? `ativa, ${h.custoPm} de mana` : 'passiva'}
                      </span>
                      <span className="suave">{descrever(h)}</span>
                    </span>
                    <button disabled={preco > ouro} aria-label={`Escolher ${h.nome}`} onClick={() => setEscolhida(id)}>
                      Escolher
                    </button>
                  </li>
                )
              );
            })}
          </ul>
          <button onClick={fechar}>Agora não</button>
        </Folha>
      )}
      {aberta && nova && (
        <Folha titulo={`${p.nome} vira ${NOME_RARIDADE[destino]}?`} aoFechar={() => setEscolhida(null)}>
          <p>
            Custa {preco} de ouro e ensina {nova.nome}. A escolha não pode ser desfeita. Depois, ponha a habilidade
            na preparação para usá-la na luta.
          </p>
          <div className="controles">
            <button onClick={() => setEscolhida(null)}>Ver de novo</button>
            <button
              className="principal"
              onClick={() => {
                fechar();
                aoEvoluir(nova.id);
              }}
            >
              Evoluir por {preco}
            </button>
          </div>
        </Folha>
      )}
    </section>
  );
}
