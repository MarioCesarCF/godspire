import { useState } from 'react';
import { ELIXIRES, TAVERNA } from '../engine/dados/balanceamento';
import { atributosNaTorre } from '../engine/eventos';
import type { AcaoIncursao, Elixir, EstadoIncursao, Item, MembroIncursao, Pocao as TipoPocao } from '../engine/types';
import { desenho } from './arte';
import { Carta } from './Carta';
import { NOME_ITEM, efeitoDoItem, ehElixir, horas } from './descricoes';
import { Folha } from './Folha';
import { FichaPeca, GradeDePecas, ordenarPecas } from './Pecas';
import { Preparacao } from './Preparacao';
import { ReliquiaNaMochila } from './Reliquia';

interface Props {
  cena: EstadoIncursao;
  aoAgir: (acao: AcaoIncursao) => void;
}

/** Ordem dos itens na grade. */
const ITENS: Item[] = ['pocao_vida', 'pocao_mana', 'pocao_mista', 'pocao_reviver', ...(Object.keys(ELIXIRES) as Elixir[])];

export function Mochila({ cena, aoAgir, aoFechar }: Props & { aoFechar: () => void }) {
  const { grupo } = cena;
  const [saindo, setSaindo] = useState(false);
  const [escolhido, setEscolhido] = useState<Item | null>(null);
  const [pecaEscolhida, setPecaEscolhida] = useState<string | null>(null);
  const peca = cena.pecas.find((x) => x.id === pecaEscolhida);
  // O elixir bebido segue na grade, marcado, enquanto vale.
  const visiveis = ITENS.filter((i) => cena.inventario[i] > 0 || (ehElixir(i) && cena.buffs.includes(i)));
  const aberto = escolhido && visiveis.includes(escolhido) ? escolhido : null;
  return (
    <Folha titulo="Mochila" aoFechar={aoFechar}>
      {visiveis.length === 0 ? (
        <p className="suave">Nenhuma poção nem elixir.</p>
      ) : (
        <ul className="itens">
          {visiveis.map((item) => {
            const valendo = ehElixir(item) && cena.buffs.includes(item);
            return (
              <li key={item}>
                <button
                  className={valendo ? 'item valendo' : 'item'}
                  aria-pressed={aberto === item}
                  aria-label={`${NOME_ITEM[item]}: ${cena.inventario[item]}${valendo ? ', valendo' : ''}`}
                  onClick={() => setEscolhido(aberto === item ? null : item)}
                >
                  <img className="pixel" src={desenho(`itens/${item}`)} alt="" />
                  {cena.inventario[item] > 0 && <span className="quantidade">{cena.inventario[item]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {aberto && <DetalheDoItem item={aberto} cena={cena} aoAgir={aoAgir} />}
      <ReliquiaNaMochila cena={cena} aoAgir={aoAgir} />
      {cena.pecas.length > 0 && (
        <section>
          <h3>Peças achadas</h3>
          <p className="suave">Dá para usar depois de voltar à cidade.</p>
          <GradeDePecas pecas={ordenarPecas(cena.pecas)} escolhida={pecaEscolhida} aoEscolher={setPecaEscolhida} />
          {peca && (
            <div className="detalhe-item">
              <FichaPeca peca={peca} />
            </div>
          )}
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
  pocao_vida: {
    alvo: (m, maximo) => m.pv > 0 && (m.pv < maximo.pv || m.veneno > 0),
    verbo: 'Curar',
    ninguem: 'Ninguém está ferido nem envenenado.',
  },
  pocao_mana: { alvo: (m, maximo) => m.pv > 0 && m.pm < maximo.pm, verbo: 'Dar mana a', ninguem: 'Todos estão com a mana cheia.' },
  pocao_mista: {
    alvo: (m, maximo) => m.pv > 0 && (m.pv < maximo.pv || m.pm < maximo.pm || m.veneno > 0),
    verbo: 'Dar a',
    ninguem: 'Todos estão com vida e mana cheias.',
  },
  pocao_reviver: { alvo: (m) => m.pv === 0, verbo: 'Reviver', ninguem: 'Ninguém está caído.' },
};

/** O que o item faz e, embaixo, em quem usar: a poção pede o alvo; o elixir vale para o grupo todo. */
function DetalheDoItem({ item, cena, aoAgir }: Props & { item: Item }) {
  return (
    <section className="detalhe-item" aria-live="polite">
      <h3>
        {NOME_ITEM[item]} <span className="suave">({cena.inventario[item]})</span>
      </h3>
      <p className="suave">{efeitoDoItem(item)}</p>
      {ehElixir(item) ? (
        cena.buffs.includes(item) ? (
          <p className="novidade">Valendo até sair da torre.</p>
        ) : (
          <button className="principal" onClick={() => aoAgir({ tipo: 'usar_elixir', item })}>
            Beber
          </button>
        )
      ) : (
        <Alvos item={item} cena={cena} aoAgir={aoAgir} />
      )}
    </section>
  );
}

function Alvos({ item, cena, aoAgir }: Props & { item: TipoPocao }) {
  const uso = USO[item];
  const alvos = cena.grupo.filter((m) => uso.alvo(m, atributosNaTorre(cena, m.personagem)));
  if (alvos.length === 0) return <p className="suave">{uso.ninguem}</p>;
  return (
    <div className="alvos">
      {alvos.map(({ personagem: p }) => (
        <button key={p.id} onClick={() => aoAgir({ tipo: 'usar_pocao', item, alvo: p.id })}>
          {uso.verbo} {p.nome}
        </button>
      ))}
    </div>
  );
}

/** Com o grupo cheio: escolher quem sai não cabe na faixa das setas, que cuida do convite com lugar. */
export function Convite({ cena, podeResponder, aoAgir }: Props & { podeResponder: boolean }) {
  const { convite, grupo, idPrincipal } = cena;
  if (!convite) return null;
  return (
    <Folha titulo="Um aventureiro perdido">
      <Carta p={convite} />
      <p>{convite.nome} quer se juntar ao grupo.</p>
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
              disabled={!podeResponder}
              onClick={() => aoAgir({ tipo: 'responder_convite', aceitar: true, substituir: p.id })}
            >
              Trocar por {p.nome}
            </button>
          ))}
      </div>
      <button className="texto" disabled={!podeResponder} onClick={() => aoAgir({ tipo: 'responder_convite', aceitar: false })}>
        Seguir sem {convite.nome}
      </button>
    </Folha>
  );
}

/**
 * No descanso já usado: a linha do grupo, com "Avançar", e a preparação de quem for tocado (sem a classe avançada,
 * que é da cidade). As peças à escolha são as achadas nesta incursão.
 */
export function PrepararGrupo({ cena, aoAgir, aoFechar }: Props & { aoFechar: () => void }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const escolhido = cena.grupo.find((m) => m.personagem.id === aberto)?.personagem;
  if (escolhido) {
    return (
      <Preparacao
        p={escolhido}
        guardadas={cena.pecas}
        aoVestir={(idPeca) => aoAgir({ tipo: 'vestir', id: escolhido.id, idPeca })}
        aoEquipar={(preparo) => aoAgir({ tipo: 'preparar', id: escolhido.id, preparo })}
        aoFechar={() => setAberto(null)}
      />
    );
  }
  return (
    <main className="tela preparo">
      <button className="texto" onClick={aoFechar}>
        Voltar ao mapa
      </button>
      <h1>Preparar o grupo</h1>
      <p className="suave">Quem está no alto da lista vai na frente e apanha primeiro. Toque em alguém para mudar
        habilidades e peças.</p>
      <ol className="lista">
        {cena.grupo.map((m, i) => (
          <li key={m.personagem.id}>
            <button className="abrir" onClick={() => setAberto(m.personagem.id)} aria-label={`Preparar ${m.personagem.nome}`}>
              <Carta p={m.personagem} />
            </button>
            <span className="acoes">
              {i > 0 && <button onClick={() => aoAgir({ tipo: 'avancar_na_linha', id: m.personagem.id })}>Avançar</button>}
            </span>
          </li>
        ))}
      </ol>
    </main>
  );
}
