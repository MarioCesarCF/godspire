import { useState } from 'react';
import { ELIXIRES, GRUPO, TAVERNA } from '../engine/dados/balanceamento';
import { atributosNaTorre } from '../engine/eventos';
import type { AcaoIncursao, Elixir, EstadoIncursao, MembroIncursao, Pocao as TipoPocao } from '../engine/types';
import { Carta } from './Carta';
import { NOME_ITEM, efeitoDoElixir, horas } from './descricoes';
import { Folha } from './Folha';
import { FichaPeca } from './Pecas';

interface Props {
  cena: EstadoIncursao;
  aoAgir: (acao: AcaoIncursao) => void;
}

export function Mochila({ cena, aoAgir, aoFechar }: Props & { aoFechar: () => void }) {
  const { grupo } = cena;
  const [saindo, setSaindo] = useState(false);
  return (
    <Folha titulo="Mochila" aoFechar={aoFechar}>
      <Pocao item="pocao_vida" cena={cena} aoAgir={aoAgir} />
      <Pocao item="pocao_mana" cena={cena} aoAgir={aoAgir} />
      <Pocao item="pocao_reviver" cena={cena} aoAgir={aoAgir} />
      <Elixires cena={cena} aoAgir={aoAgir} />
      {cena.pecas.length > 0 && (
        <section>
          <h3>Peças achadas</h3>
          <p className="suave">Dá para usar depois de voltar à cidade.</p>
          <ul className="lista">
            {cena.pecas.map((peca) => (
              <li key={peca.id}>
                <FichaPeca peca={peca} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3>Cristal de retorno</h3>
        {saindo ? (
          <>
            <p>
              O grupo sai da torre agora.
              {grupo.some((m) => m.pv === 0) && ' Quem está caído perde experiência.'}
            </p>
            <div className="controles">
              <button onClick={() => setSaindo(false)}>Continuar na torre</button>
              <button className="principal" onClick={() => aoAgir({ tipo: 'retornar' })}>
                Sair da torre
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="suave">Leva o grupo de volta à cidade sem custo, quantas vezes quiser.</p>
            <button onClick={() => setSaindo(true)}>Voltar à cidade</button>
          </>
        )}
      </section>
      <button className="texto" onClick={aoFechar}>
        Fechar a mochila
      </button>
    </Folha>
  );
}

const USO: Record<TipoPocao, { alvo: (m: MembroIncursao, maximo: { pv: number; pm: number }) => boolean; verbo: string; ninguem: string }> = {
  pocao_vida: { alvo: (m, maximo) => m.pv > 0 && m.pv < maximo.pv, verbo: 'Curar', ninguem: 'Ninguém está ferido.' },
  pocao_mana: { alvo: (m, maximo) => m.pv > 0 && m.pm < maximo.pm, verbo: 'Dar mana a', ninguem: 'Todos estão com a mana cheia.' },
  pocao_reviver: { alvo: (m) => m.pv === 0, verbo: 'Reviver', ninguem: 'Ninguém está caído.' },
};

function Pocao({ item, cena, aoAgir }: Props & { item: TipoPocao }) {
  const quantidade = cena.inventario[item];
  const uso = USO[item];
  const alvos = cena.grupo.filter((m) => uso.alvo(m, atributosNaTorre(cena, m.personagem)));
  return (
    <section>
      <h3>
        {NOME_ITEM[item]} <span className="suave">({quantidade})</span>
      </h3>
      {quantidade > 0 && alvos.length === 0 && (
        <p className="suave">{uso.ninguem}</p>
      )}
      {quantidade > 0 && alvos.length > 0 && (
        <div className="controles">
          {alvos.map(({ personagem: p }) => (
            <button key={p.id} onClick={() => aoAgir({ tipo: 'usar_pocao', item, alvo: p.id })}>
              {uso.verbo} {p.nome}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** Os que estão na mochila ou já valendo. Beber vale para o grupo todo até sair da torre. */
function Elixires({ cena, aoAgir }: Props) {
  const visiveis = (Object.keys(ELIXIRES) as Elixir[]).filter(
    (e) => cena.inventario[e] > 0 || cena.buffs.includes(e),
  );
  if (visiveis.length === 0) return null;
  return (
    <section>
      <h3>Elixires</h3>
      <ul className="lista">
        {visiveis.map((elixir) => {
          const valendo = cena.buffs.includes(elixir);
          return (
            <li key={elixir}>
              <span>
                <strong>{NOME_ITEM[elixir]}</strong> <span className="suave">({cena.inventario[elixir]})</span>
                <br />
                <span className="suave">{efeitoDoElixir(elixir)}</span>
              </span>
              {valendo ? (
                <span className="novidade">Valendo</span>
              ) : (
                <button onClick={() => aoAgir({ tipo: 'usar_elixir', item: elixir })}>Beber</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Convite({ cena, aoAgir }: Props) {
  const { convite, grupo, idPrincipal } = cena;
  if (!convite) return null;
  return (
    <Folha titulo="Um aventureiro perdido">
      <Carta p={convite} />
      <p>{convite.nome} quer se juntar ao grupo.</p>
      {grupo.length < GRUPO.maximo ? (
        <button className="principal" onClick={() => aoAgir({ tipo: 'responder_convite', aceitar: true })}>
          Aceitar no grupo
        </button>
      ) : (
        <>
          <p>
            O grupo está cheio. Escolha quem sai: vai para a casa, se houver lugar, ou espera{' '}
            {horas(TAVERNA.esperaMs)} na taverna a partir da sua volta.
          </p>
          <div className="controles">
            {grupo
              .filter((m) => m.personagem.id !== idPrincipal)
              .map(({ personagem: p }) => (
                <button
                  key={p.id}
                  onClick={() => aoAgir({ tipo: 'responder_convite', aceitar: true, substituir: p.id })}
                >
                  Trocar por {p.nome}
                </button>
              ))}
          </div>
        </>
      )}
      <button className="texto" onClick={() => aoAgir({ tipo: 'responder_convite', aceitar: false })}>
        Seguir sem {convite.nome}
      </button>
    </Folha>
  );
}
