import { useState } from 'react';
import { equiparReliquia } from '../engine/cidade';
import { BIOMAS } from '../engine/dados/biomas';
import { RELIQUIAS, UMA_POR_ANDAR } from '../engine/dados/reliquias';
import { atributosNaTorre } from '../engine/eventos';
import type { AcaoIncursao, EstadoIncursao, EstadoJogo, ReliquiaId } from '../engine/types';
import { desenho } from './arte';
import type { PropsAba } from './Cidade';
import { Folha } from './Folha';

/** Uma relíquia com desenho, nome e efeito. */
function Dados({ id, nota }: { id: ReliquiaId; nota?: string }) {
  const { nome, descricao } = RELIQUIAS[id];
  return (
    <>
      <img className="pixel" src={desenho(`reliquias/${id}`)} alt="" width={64} height={64} />
      <span className="reliquia-texto">
        <strong>{nome}</strong>
        <span className="suave">{descricao}</span>
        {nota && <span className="reliquia-origem">{nota}</span>}
      </span>
    </>
  );
}

/** O espaço da relíquia no alto do grupo; o toque explica como funciona e deixa trocar. */
export function EspacoDaReliquia({ jogo, aoMudar }: Pick<PropsAba, 'jogo' | 'aoMudar'>) {
  const [aberta, setAberta] = useState(false);
  const { reliquia } = jogo;
  const tem = Object.keys(jogo.reliquias).length > 0;
  return (
    <>
      <button className={reliquia ? 'reliquia' : 'reliquia vazia'} aria-haspopup="dialog" onClick={() => setAberta(true)}>
        {reliquia ? (
          <Dados id={reliquia} />
        ) : (
          <>
            <span className="lugar-da-reliquia" aria-hidden="true" />
            <span className="reliquia-texto">
              <strong>Sem relíquia</strong>
              {tem ? <span className="novidade">Há relíquia para usar</span> : <span className="suave">Toque para saber como funciona.</span>}
            </span>
          </>
        )}
      </button>
      {aberta && <Escolher jogo={jogo} aoMudar={aoMudar} aoFechar={() => setAberta(false)} />}
    </>
  );
}

function Escolher({ jogo, aoMudar, aoFechar }: { jogo: EstadoJogo; aoMudar: PropsAba['aoMudar']; aoFechar: () => void }) {
  const achadas = BIOMAS.flatMap(({ id, nome }) => {
    const reliquia = jogo.reliquias[id];
    return reliquia ? [{ reliquia, bioma: nome }] : [];
  });
  return (
    <Folha titulo="Relíquia" aoFechar={aoFechar}>
      <p>
        Relíquias são raras e ficam em baús próprios, escondidos na torre. A sorte somada do grupo ajuda a encontrá-las.
      </p>
      <p>Só uma pode ficar equipada, e ela vale para o grupo todo. A troca é feita aqui na cidade.</p>
      {achadas.length === 0 ? (
        <p className="suave">Você ainda não achou nenhuma.</p>
      ) : (
        <ul className="reliquias">
          {achadas.map(({ reliquia, bioma }) => (
            <li key={reliquia}>
              <button
                className="reliquia"
                aria-pressed={jogo.reliquia === reliquia}
                onClick={() => aoMudar(equiparReliquia(jogo, reliquia))}
              >
                <Dados id={reliquia} nota={jogo.reliquia === reliquia ? `Equipada · ${bioma}` : bioma} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {jogo.reliquia && <button onClick={() => aoMudar(equiparReliquia(jogo, null))}>Ficar sem relíquia</button>}
      <button className="texto" onClick={aoFechar}>
        Fechar
      </button>
    </Folha>
  );
}

/** Na Mochila da torre: só mostra a equipada, e acende a Brasa Eterna. */
export function ReliquiaNaMochila({ cena, aoAgir }: { cena: EstadoIncursao; aoAgir: (acao: AcaoIncursao) => void }) {
  const { reliquia, reliquiaUsada } = cena;
  if (!reliquia) return null;
  const cheios = cena.grupo.every((m) => {
    const maximo = atributosNaTorre(cena, m.personagem);
    return m.pv === 0 || (m.pv >= maximo.pv && m.pm >= maximo.pm);
  });
  return (
    <section>
      <h3>Relíquia</h3>
      <div className="reliquia">
        <Dados id={reliquia} />
      </div>
      {UMA_POR_ANDAR.includes(reliquia) && (
        <p className={reliquiaUsada ? 'suave' : 'novidade'}>{reliquiaUsada ? 'Já usada neste andar.' : 'Ainda não usada neste andar.'}</p>
      )}
      {(reliquia === 'bussola' || (reliquia === 'pedra_eco' && !reliquiaUsada)) && (
        <p className="suave">Para usar, feche a mochila e toque no minimapa.</p>
      )}
      {reliquia === 'brasa' && !reliquiaUsada && (
        <>
          {cheios && <p className="suave">Quem está de pé já tem vida e mana cheias.</p>}
          <button className="principal" disabled={cheios} onClick={() => aoAgir({ tipo: 'usar_reliquia' })}>
            Acender a Brasa
          </button>
        </>
      )}
    </section>
  );
}

/** Trava a tela até fechar: é raro demais para passar numa linha do log. */
export function AchouReliquia({ reliquia, aoFechar }: { reliquia: ReliquiaId; aoFechar: () => void }) {
  return (
    <Folha titulo="Uma relíquia!">
      <div className="reliquia achada">
        <Dados id={reliquia} />
      </div>
      <p>Ela já é sua, mesmo que o grupo caia. Equipe na cidade, na aba Grupo.</p>
      <p className="suave">Este bioma já entregou a sua relíquia.</p>
      <button className="principal" autoFocus onClick={aoFechar}>
        Continuar
      </button>
    </Folha>
  );
}
