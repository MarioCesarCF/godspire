import { ampliarCasa, chamarDaCasa, proximaObra } from '../engine/cidade';
import { GRUPO } from '../engine/dados/balanceamento';
import { Carta } from './Carta';
import type { PropsAba } from './Cidade';
import { podeEscolherClasse } from './ClasseAvancada';

export function Casa({ jogo, aoMudar, aoAbrir }: PropsAba) {
  const { reserva, lugaresCasa } = jogo;
  const obra = proximaObra(jogo);
  const cheio = jogo.grupo.length >= GRUPO.maximo;
  return (
    <>
      <section>
        <p>
          {lugaresCasa === 0
            ? 'Você ainda não tem casa. Nela moram os aventureiros que não estão no grupo, sem prazo para ir embora.'
            : `${reserva.length} de ${lugaresCasa} lugares ocupados.`}
        </p>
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
          {cheio && <p className="suave">O grupo está cheio. Tire alguém dele para chamar um morador.</p>}
          <ul className="lista">
            {reserva.map((p) => (
              <li key={p.id}>
                <button className="abrir" onClick={() => aoAbrir(p.id)} aria-label={`Preparar ${p.nome}`}>
                  <Carta p={p}>
                    {podeEscolherClasse(p) && <span className="novidade">Pode escolher a classe avançada</span>}
                  </Carta>
                </button>
                <span className="acoes">
                  <button
                    disabled={cheio}
                    aria-label={`Chamar ${p.nome} para o grupo`}
                    onClick={() => aoMudar(chamarDaCasa(jogo, p.id), `${p.nome} entrou no grupo.`)}
                  >
                    Chamar para o grupo
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
