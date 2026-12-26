import { useState } from 'react';
import { ampliarCasa, chamarDaCasa, dispensar, proximaObra, trocarComCasa } from '../engine/cidade';
import { GRUPO } from '../engine/dados/balanceamento';
import { Carta } from './Carta';
import type { PropsAba } from './Cidade';
import { podeEscolherClasse } from './ClasseAvancada';
import { ConfirmarDispensa } from './Grupo';

export function Casa({ jogo, aoMudar, aoAbrir }: PropsAba) {
  const { reserva, lugaresCasa } = jogo;
  const obra = proximaObra(jogo);
  const cheio = jogo.grupo.length >= GRUPO.maximo;
  const [aberto, setAberto] = useState<{ id: string; acao: 'trocar' | 'dispensar' } | null>(null);
  const trocaveis = jogo.grupo.filter((g) => g.id !== jogo.idPrincipal);
  return (
    <>
      <section>
        <p>
          {lugaresCasa === 0
            ? 'Você ainda não tem casa. Nela moram os aventureiros que não estão no grupo, sem prazo para ir embora.'
            : `${reserva.length} de ${lugaresCasa} lugares ocupados.`}
        </p>
        {reserva.length > lugaresCasa && (
          <p className="suave">
            O grupo agora é de até {GRUPO.maximo}. Quem passava do limite mora aqui mesmo sem lugar, com as suas peças.
          </p>
        )}
        {obra && (
          <button
            className="comprar"
            disabled={jogo.inventario.ouro < obra.preco}
            onClick={() => aoMudar(ampliarCasa(jogo))}
          >
            {lugaresCasa === 0
              ? `Comprar a casa, com ${obra.lugares} lugares, por ${obra.preco}`
              : `Ampliar para ${obra.lugares} lugares por ${obra.preco}`}
          </button>
        )}
      </section>
      {reserva.length > 0 && (
        <section>
          <h2>Moradores</h2>
          {cheio && <p className="suave">O grupo está cheio. Troque um morador por alguém do grupo.</p>}
          <ul className="lista">
            {reserva.map((p) => (
              <li key={p.id}>
                <button className="abrir" onClick={() => aoAbrir(p.id)} aria-label={`Preparar ${p.nome}`}>
                  <Carta p={p}>
                    {podeEscolherClasse(p) && <span className="novidade">Pode escolher a classe avançada</span>}
                  </Carta>
                </button>
                <span className="acoes">
                  {cheio ? (
                    <button
                      aria-expanded={aberto?.id === p.id && aberto.acao === 'trocar'}
                      onClick={() => setAberto({ id: p.id, acao: 'trocar' })}
                    >
                      Trocar com alguém do grupo
                    </button>
                  ) : (
                    <button
                      aria-label={`Chamar ${p.nome} para o grupo`}
                      onClick={() => aoMudar(chamarDaCasa(jogo, p.id), `${p.nome} entrou no grupo.`)}
                    >
                      Chamar para o grupo
                    </button>
                  )}
                  <button className="texto" onClick={() => setAberto({ id: p.id, acao: 'dispensar' })}>
                    Dispensar
                  </button>
                </span>
                {aberto?.id === p.id && aberto.acao === 'trocar' && (
                  <div className="controles">
                    {trocaveis.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => {
                          setAberto(null);
                          aoMudar(trocarComCasa(jogo, g.id, p.id), `${p.nome} entrou no lugar de ${g.nome}.`);
                        }}
                      >
                        No lugar de {g.nome}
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
          </ul>
        </section>
      )}
    </>
  );
}
