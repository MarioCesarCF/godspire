import { ATAQUE_BASICO, ESPACOS } from '../engine/dados/balanceamento';
import { HABILIDADES, habilidade } from '../engine/dados/habilidades';
import { ataqueBasicoDe, atributosFinais, repertorio } from '../engine/personagem';
import type { Atributo, AvancadaId, Espaco, Habilidade, Peca, Personagem } from '../engine/types';
import { xpParaProximoNivel } from '../engine/xp';
import { Barra, Carta } from './Carta';
import { ClasseAvancada } from './ClasseAvancada';
import { Evolucao } from './Evolucao';
import { NOME_ATRIBUTO, descrever, numero } from './descricoes';
import { Equipamento } from './Pecas';

interface Props {
  p: Personagem;
  /** Peças guardadas na cidade, ou as achadas nesta incursão no descanso da torre. */
  guardadas: Peca[];
  /** Só na cidade: trocar de classe e evoluir custam ouro. */
  classe?: {
    ouro: number;
    recorde: number;
    aoTrocar: (avancada: AvancadaId) => void;
    aoEvoluir: (habilidade: string) => void;
  };
  aoVestir: (idPeca: string) => void;
  /** Só na cidade; na torre a peça só é trocada. */
  aoTirar?: (espaco: Espaco) => void;
  aoEquipar: (preparo: Pick<Personagem, 'sequencia' | 'passivas'>) => void;
  aoFechar: () => void;
}

const porTipo = (ids: string[], tipo: Habilidade['tipo']): Habilidade[] =>
  ids.flatMap((id) => {
    const h = HABILIDADES[id];
    return h?.tipo === tipo ? [h] : [];
  });

export function Preparacao({ p, guardadas, classe, aoVestir, aoTirar, aoEquipar, aoFechar }: Props) {
  const conhecidas = [...repertorio(p), ATAQUE_BASICO];
  const atributos = atributosFinais(p);
  const { sequencia, passivas } = p;
  const vazio = sequencia.indexOf(null);
  const naPosicao = (i: number, id: string | null) =>
    aoEquipar({ sequencia: sequencia.map((s, j) => (j === i ? id : s)), passivas });
  const utilitarias = porTipo(conhecidas, 'utilitaria');
  const listaPassivas = porTipo(conhecidas, 'passiva');

  return (
    <main className="tela preparo">
      <button className="texto" onClick={aoFechar}>
        Voltar
      </button>
      <Carta p={p}>
        <Barra tipo="xp" nome="Experiência" valor={p.xp} maximo={xpParaProximoNivel(p.nivel)} />
        <span className="suave">
          {p.xp} de {xpParaProximoNivel(p.nivel)} de experiência
        </span>
      </Carta>
      <dl className="atributos">
        {(Object.keys(NOME_ATRIBUTO) as Atributo[]).map((a) => (
          <div key={a}>
            <dt>{NOME_ATRIBUTO[a]}</dt>
            <dd>{numero(atributos[a])}</dd>
          </div>
        ))}
      </dl>

      {classe && <ClasseAvancada p={p} ouro={classe.ouro} recorde={classe.recorde} aoTrocar={classe.aoTrocar} />}
      {classe && <Evolucao p={p} ouro={classe.ouro} recorde={classe.recorde} aoEvoluir={classe.aoEvoluir} />}

      <Equipamento p={p} guardadas={guardadas} aoVestir={aoVestir} aoTirar={aoTirar} naMochila={!classe} />

      <section>
        <h2>Ordem de ataque</h2>
        <p className="suave">
          Na luta, {p.nome} repete esta ordem até o fim. Toque numa habilidade para tirá-la; o espaço fica
          vazio e, até receber outra, ataca com {HABILIDADES[ATAQUE_BASICO]?.nome}, que não gasta mana e ainda recupera um
          pouco. Sem mana para uma habilidade, o golpe também é esse.
        </p>
        <ol className="sequencia">
          {sequencia.map((id, i) => (
            <li key={i}>
              {id ? (
                <button onClick={() => naPosicao(i, null)} aria-label={`Tirar ${HABILIDADES[id]?.nome} da posição ${i + 1}`}>
                  {HABILIDADES[id]?.nome}
                </button>
              ) : (
                <span className="vazio" aria-label={`Posição ${i + 1} vazia: ataca com ${HABILIDADES[ATAQUE_BASICO]?.nome}`}>
                  {HABILIDADES[ATAQUE_BASICO]?.nome}
                  <small>vazio</small>
                </span>
              )}
            </li>
          ))}
        </ol>
        <ul className="habilidades">
          {porTipo(conhecidas, 'ativa').map((h) => (
            <li key={h.id}>
              <span>
                <strong>{h.nome}</strong>
                {h.tipo === 'ativa' && h.custoPm > 0 && <span className="custo"> {h.custoPm} de mana</span>}
                <span className="suave">{descrever(h.id === ATAQUE_BASICO ? habilidade(ataqueBasicoDe(p), 'ativa') : h)}</span>
              </span>
              <button
                disabled={vazio < 0}
                aria-label={`Adicionar ${h.nome}`}
                onClick={() => naPosicao(vazio, h.id)}
              >
                Adicionar
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Passivas</h2>
        <p className="suave">
          {listaPassivas.length > 0
            ? `Sempre ligadas. Até ${ESPACOS.passivas} ao mesmo tempo.`
            : 'Nenhuma aprendida ainda. Elas vêm ao subir de nível.'}
        </p>
        <ul className="habilidades">
          {listaPassivas.map((h) => {
            const ligada = passivas.includes(h.id);
            return (
              <li key={h.id}>
                <span>
                  <strong>{h.nome}</strong>
                  <span className="suave">{descrever(h)}</span>
                </span>
                <button
                  aria-pressed={ligada}
                  disabled={!ligada && passivas.length >= ESPACOS.passivas}
                  aria-label={`${ligada ? 'Desligar' : 'Ligar'} ${h.nome}`}
                  onClick={() =>
                    aoEquipar({
                      sequencia,
                      passivas: ligada ? passivas.filter((id) => id !== h.id) : [...passivas, h.id],
                    })
                  }
                >
                  {ligada ? 'Desligar' : 'Ligar'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {utilitarias.length > 0 && (
        <section>
          <h2>Na exploração</h2>
          <ul className="habilidades">
            {utilitarias.map((h) => (
              <li key={h.id}>
                <span>
                  <strong>{h.nome}</strong>
                  <span className="suave">{descrever(h)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

/** Há espaço livre e habilidade aprendida que não está em uso? */
export function temHabilidadeSemUso(p: Personagem): boolean {
  const ids = repertorio(p);
  const livre = (tipo: 'ativa' | 'passiva', usadas: string[], espacos: number): boolean =>
    usadas.length < espacos && porTipo(ids, tipo).some((h) => !usadas.includes(h.id));
  const ativas = p.sequencia.filter((id) => id !== null);
  return livre('ativa', ativas, ESPACOS.ativas) || livre('passiva', p.passivas, ESPACOS.passivas);
}
