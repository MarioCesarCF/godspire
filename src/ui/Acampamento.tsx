import { useEffect, useState } from 'react';
import { GRUPO, tamanhoEsperado } from '../engine/dados/balanceamento';
import {
  avancarNaLinha,
  entrarNaTorre,
  equipar,
  mandarParaReserva,
  pularEspera,
  trazerDaReserva,
} from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';
import { xpParaProximoNivel } from '../engine/xp';
import { Barra, Carta } from './Carta';
import { Instalar } from './Instalar';
import { Preparacao, temHabilidadeSemUso } from './Preparacao';
import { sortearSemente } from './semente';

interface Props {
  jogo: EstadoJogo;
  aoMudar: (jogo: EstadoJogo) => void;
  aoRecomecar: () => void;
}

/** Milissegundos que faltam; atualiza a cada segundo enquanto houver espera. */
function useEspera(ate: number | null): number {
  const [agora, setAgora] = useState(Date.now);
  const falta = ate === null ? 0 : Math.max(0, ate - agora);
  const esperando = falta > 0;
  useEffect(() => {
    if (!esperando) return;
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(relogio);
  }, [esperando]);
  return falta;
}

const minutos = (ms: number): string => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Acampamento({ jogo, aoMudar, aoRecomecar }: Props) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [andar, setAndar] = useState(jogo.recorde);
  const [confirmando, setConfirmando] = useState(false);
  const falta = useEspera(jogo.esperaAte);

  const escolhido = [...jogo.grupo, ...jogo.reserva].find((p) => p.id === aberto);
  if (escolhido) {
    return (
      <Preparacao
        p={escolhido}
        aoEquipar={(preparo) => aoMudar(equipar(jogo, escolhido.id, preparo))}
        aoFechar={() => setAberto(null)}
      />
    );
  }

  const indicado = tamanhoEsperado(andar);
  return (
    <main className="tela acampamento">
      <header>
        <h1>Acampamento</h1>
        <p className="ouro">{jogo.inventario.ouro} de ouro</p>
      </header>

      <div className="acampamento-corpo">
        <div className="torre-andares" role="radiogroup" aria-label="Andar de entrada">
          <span className="andar-escuro" aria-hidden="true" />
          <span className="andar-escuro" aria-hidden="true" />
          {Array.from({ length: jogo.recorde }, (_, i) => jogo.recorde - i).map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={n === andar}
              aria-label={`Andar ${n}`}
              onClick={() => setAndar(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <div>
          <section>
            <h2>Grupo</h2>
            <p className="suave">Quem está no alto da lista vai na frente e apanha primeiro.</p>
            <ol className="lista">
              {jogo.grupo.map((p, i) => (
                <li key={p.id}>
                  <button className="abrir" onClick={() => setAberto(p.id)} aria-label={`Preparar ${p.nome}`}>
                    <Carta p={p}>
                      <Barra tipo="xp" nome="Experiência" valor={p.xp} maximo={xpParaProximoNivel(p.nivel)} />
                      {temHabilidadeSemUso(p) && <span className="novidade">Habilidade sem uso</span>}
                    </Carta>
                  </button>
                  <span className="acoes">
                    {i > 0 && <button onClick={() => aoMudar(avancarNaLinha(jogo, p.id))}>Avançar</button>}
                    {p.id !== jogo.idPrincipal && (
                      <button onClick={() => aoMudar(mandarParaReserva(jogo, p.id))}>Reserva</button>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {jogo.reserva.length > 0 && (
            <section>
              <h2>Reserva</h2>
              <ul className="lista">
                {jogo.reserva.map((p) => (
                  <li key={p.id}>
                    <button className="abrir" onClick={() => setAberto(p.id)} aria-label={`Preparar ${p.nome}`}>
                      <Carta p={p} />
                    </button>
                    <span className="acoes">
                      <button
                        disabled={jogo.grupo.length >= GRUPO.maximo}
                        onClick={() => aoMudar(trazerDaReserva(jogo, p.id))}
                      >
                        Chamar
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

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

      <footer>
        {falta > 0 ? (
          <>
            <p>
              O grupo se recupera da derrota. A torre reabre em <strong>{minutos(falta)}</strong>.
            </p>
            {import.meta.env.DEV && (
              <button onClick={() => aoMudar(pularEspera(jogo))}>Pular espera (desenvolvimento)</button>
            )}
          </>
        ) : (
          <>
            {jogo.grupo.length < indicado && (
              <p>
                O andar {andar} foi feito para {indicado} aventureiros.
              </p>
            )}
            <button
              className="principal"
              onClick={() => aoMudar(entrarNaTorre(jogo, andar, sortearSemente(), Date.now()).jogo)}
            >
              Entrar no andar {andar}
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
