import { useState } from 'react';
import { dispensar, tirarDoGrupo, trocarComCasa } from '../engine/cidade';
import { TAVERNA } from '../engine/dados/balanceamento';
import { avancarNaLinha } from '../engine/jogo';
import { xpParaProximoNivel } from '../engine/xp';
import { Barra, Carta } from './Carta';
import type { PropsAba } from './Cidade';
import { podeEscolherClasse } from './ClasseAvancada';
import { horas } from './descricoes';
import { Instalar } from './Instalar';
import { temPecaParaUsar } from './Pecas';
import { temHabilidadeSemUso } from './Preparacao';
import { EspacoDaReliquia } from './Reliquia';

interface Props extends PropsAba {
  andar: number;
  aoEscolherAndar: (andar: number) => void;
  aoRecomecar: () => void;
}

export function Grupo({ jogo, aoMudar, aoAbrir, andar, aoEscolherAndar, aoRecomecar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  /** Quem está com a troca ou a dispensa aberta. */
  const [aberto, setAberto] = useState<{ id: string; acao: 'trocar' | 'dispensar' } | null>(null);
  const cabeNaCasa = jogo.reserva.length < jogo.lugaresCasa;
  const destino = cabeNaCasa ? 'Mandar para casa' : 'Deixar na taverna';

  return (
    <div className="grupo">
      <div className="torre-andares" role="radiogroup" aria-label="Andar de entrada">
        <span className="andar-escuro" aria-hidden="true" />
        <span className="andar-escuro" aria-hidden="true" />
        {Array.from({ length: jogo.recorde }, (_, i) => jogo.recorde - i).map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={n === andar}
            aria-label={`Andar ${n}`}
            onClick={() => aoEscolherAndar(n)}
          >
            {n}
          </button>
        ))}
      </div>

      <div>
        <EspacoDaReliquia jogo={jogo} aoMudar={aoMudar} />
        <section aria-label="Quem vai para a torre">
          <p className="suave">
            Quem está no alto da lista vai na frente e apanha primeiro.
            {!cabeNaCasa &&
              ` Sem lugar na casa, quem sai do grupo espera ${horas(TAVERNA.esperaMs)} na taverna e depois vai embora. As peças ficam com você.`}
          </p>
          <ol className="lista">
            {jogo.grupo.map((p, i) => (
              <li key={p.id}>
                <button className="abrir" onClick={() => aoAbrir(p.id)} aria-label={`Preparar ${p.nome}`}>
                  <Carta p={p}>
                    <Barra tipo="xp" nome="Experiência" valor={p.xp} maximo={xpParaProximoNivel(p.nivel)} />
                    {podeEscolherClasse(p) && <span className="novidade">Pode escolher a classe avançada</span>}
                    {temHabilidadeSemUso(p) && <span className="novidade">Habilidade sem uso</span>}
                    {temPecaParaUsar(p, jogo.pecas) && <span className="novidade">Há peça para usar</span>}
                  </Carta>
                </button>
                <span className="acoes">
                  {i > 0 && <button onClick={() => aoMudar(avancarNaLinha(jogo, p.id))}>Avançar</button>}
                  {p.id !== jogo.idPrincipal && (
                    <>
                      <button
                        onClick={() =>
                          aoMudar(
                            tirarDoGrupo(jogo, p.id, Date.now()),
                            cabeNaCasa ? `${p.nome} foi para a casa.` : `${p.nome} espera por você na taverna.`,
                          )
                        }
                      >
                        {destino}
                      </button>
                      {jogo.reserva.length > 0 && (
                        <button
                          aria-expanded={aberto?.id === p.id && aberto.acao === 'trocar'}
                          onClick={() => setAberto({ id: p.id, acao: 'trocar' })}
                        >
                          Trocar com morador
                        </button>
                      )}
                      <button className="texto" onClick={() => setAberto({ id: p.id, acao: 'dispensar' })}>
                        Dispensar
                      </button>
                    </>
                  )}
                </span>
                {aberto?.id === p.id && aberto.acao === 'trocar' && (
                  <div className="controles">
                    {jogo.reserva.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setAberto(null);
                          aoMudar(trocarComCasa(jogo, p.id, r.id), `${r.nome} entrou no lugar de ${p.nome}.`);
                        }}
                      >
                        {r.nome}
                      </button>
                    ))}
                    <button className="texto" onClick={() => setAberto(null)}>
                      Cancelar
                    </button>
                  </div>
                )}
                {aberto?.id === p.id && aberto.acao === 'dispensar' && (
                  <ConfirmarDispensa
                    nome={p.nome}
                    aoConfirmar={() => {
                      setAberto(null);
                      aoMudar(dispensar(jogo, p.id), `${p.nome} foi embora.`);
                    }}
                    aoCancelar={() => setAberto(null)}
                  />
                )}
              </li>
            ))}
          </ol>
        </section>

        <Instalar />

        <section className="recomecar">
          {confirmando ? (
            <>
              <p>Apagar este jogo? O herói, o grupo e o recorde somem para sempre.</p>
              <button className="perigo" onClick={aoRecomecar}>
                Apagar e recomeçar
              </button>
              <button onClick={() => setConfirmando(false)}>Manter o jogo</button>
            </>
          ) : (
            <button className="texto" onClick={() => setConfirmando(true)}>
              Recomeçar do zero
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

/** Dispensar não tem volta: pede confirmação. */
export function ConfirmarDispensa({
  nome,
  aoConfirmar,
  aoCancelar,
}: {
  nome: string;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}) {
  return (
    <div className="controles">
      <p>{nome} vai embora para sempre. As peças ficam guardadas na cidade.</p>
      <button className="perigo" onClick={aoConfirmar}>
        Dispensar {nome}
      </button>
      <button onClick={aoCancelar}>Manter</button>
    </div>
  );
}
