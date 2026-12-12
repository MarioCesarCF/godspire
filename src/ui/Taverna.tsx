import { useState } from 'react';
import {
  chamarDaTaverna,
  contratar,
  desfazerReserva,
  dispensarDaTaverna,
  reservar,
  vagaPara,
} from '../engine/cidade';
import { HABILIDADES } from '../engine/dados/habilidades';
import { repertorio } from '../engine/personagem';
import type { EstadoJogo, Oferta } from '../engine/types';
import { Carta } from './Carta';
import type { PropsAba } from './Cidade';
import { horas } from './descricoes';
import { ConfirmarDispensa } from './Grupo';

const chegada = (jogo: EstadoJogo, nome: string): string =>
  vagaPara(jogo) === 'grupo' ? `${nome} entrou no grupo.` : `O grupo está cheio. ${nome} foi para a casa.`;

export function Taverna({ jogo, aoMudar, agora }: PropsAba & { agora: number }) {
  const { lista, reservada, esperando } = jogo.taverna;
  const semVaga = vagaPara(jogo) === null;
  const [dispensando, setDispensando] = useState<string | null>(null);

  const oferta = ({ personagem: p, preco }: Oferta, guardada: boolean) => (
    <li key={p.id}>
      <Carta p={p}>
        <span className="suave">{repertorio(p).map((id) => HABILIDADES[id]?.nome).join(', ')}</span>
      </Carta>
      <span className="acoes">
        <button
          className="comprar"
          disabled={semVaga || jogo.inventario.ouro < preco}
          aria-label={`Contratar ${p.nome} por ${preco} de ouro`}
          onClick={() => aoMudar(contratar(jogo, p.id), chegada(jogo, p.nome))}
        >
          Contratar por {preco}
        </button>
        {guardada ? (
          <button onClick={() => aoMudar(desfazerReserva(jogo))}>Desfazer</button>
        ) : (
          !reservada && (
            <button aria-label={`Reservar ${p.nome}`} onClick={() => aoMudar(reservar(jogo, p.id))}>
              Reservar
            </button>
          )
        )}
      </span>
    </li>
  );

  return (
    <>
      {semVaga && (
        <p className="novidade">
          {jogo.lugaresCasa === 0
            ? 'O grupo está cheio. Compre a casa para receber mais alguém.'
            : 'O grupo e a casa estão cheios. Libere um lugar para receber mais alguém.'}
        </p>
      )}
      {esperando.length > 0 && (
        <section>
          <h2>À sua espera</h2>
          <p className="suave">Saíram do grupo e não têm lugar na casa. Voltam de graça até o prazo acabar.</p>
          <ul className="lista">
            {esperando.map(({ personagem: p, ate }) => (
              <li key={p.id}>
                <Carta p={p}>
                  <span className="novidade">Vai embora em {horas(ate - agora)}</span>
                </Carta>
                <span className="acoes">
                  <button
                    disabled={semVaga}
                    aria-label={`Chamar ${p.nome} de volta`}
                    onClick={() => aoMudar(chamarDaTaverna(jogo, p.id, agora), chegada(jogo, p.nome))}
                  >
                    Chamar de volta
                  </button>
                  <button className="texto" onClick={() => setDispensando(p.id)}>
                    Dispensar agora
                  </button>
                </span>
                {dispensando === p.id && (
                  <ConfirmarDispensa
                    nome={p.nome}
                    aoConfirmar={() => {
                      setDispensando(null);
                      aoMudar(dispensarDaTaverna(jogo, p.id), `${p.nome} foi embora.`);
                    }}
                    aoCancelar={() => setDispensando(null)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {reservada && (
        <section>
          <h2>Reservado para você</h2>
          <p className="suave">Não vai embora quando a lista muda, e o preço continua o mesmo.</p>
          <ul className="lista">{oferta(reservada, true)}</ul>
        </section>
      )}
      <section>
        <h2>Procurando trabalho</h2>
        <p className="suave">
          A lista muda quando o grupo volta da torre com pelo menos uma vitória.
          {!reservada && ' Dá para reservar uma pessoa.'}
        </p>
        {lista.length > 0 ? (
          <ul className="lista">{lista.map((o) => oferta(o, false))}</ul>
        ) : (
          <p>Ninguém por enquanto.</p>
        )}
      </section>
    </>
  );
}
