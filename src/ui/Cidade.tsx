import { useEffect, useState } from 'react';
import { cobrarPrazo, tirarPeca, trocarClasse, vestirPeca } from '../engine/cidade';
import { tamanhoEsperado } from '../engine/dados/balanceamento';
import { biomaDoAndar } from '../engine/dados/biomas';
import { entrarNaTorre, equipar, pularEspera } from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';
import { tocar, useMusica } from './audio';
import { BotaoSom } from './BotaoSom';
import { Casa } from './Casa';
import { avisoDoBioma } from './descricoes';
import { Forja } from './Forja';
import { Grupo } from './Grupo';
import { Loja } from './Loja';
import { Preparacao } from './Preparacao';
import { sortearSemente } from './semente';
import { Taverna } from './Taverna';

export interface PropsAba {
  jogo: EstadoJogo;
  /** `recado` conta ao jogador o que não dá para ver nesta aba. */
  aoMudar: (jogo: EstadoJogo, recado?: string) => void;
  /** Abre a preparação de alguém do grupo ou da casa. */
  aoAbrir: (id: string) => void;
}

interface Props {
  jogo: EstadoJogo;
  aoMudar: (jogo: EstadoJogo) => void;
  aoRecomecar: () => void;
}

const ABAS = ['Grupo', 'Taverna', 'Loja', 'Forja', 'Casa'] as const;
type Aba = (typeof ABAS)[number];

function useAgora(): number {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(relogio);
  }, []);
  return agora;
}

const minutos = (ms: number): string => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Cidade({ jogo, aoMudar, aoRecomecar }: Props) {
  const [aba, setAba] = useState<Aba>('Grupo');
  const [aberto, setAberto] = useState<string | null>(null);
  const [andar, setAndar] = useState(jogo.recorde);
  const [recado, setRecado] = useState('');
  const agora = useAgora();
  useMusica('cidade');
  const falta = Math.max(0, (jogo.esperaAte ?? 0) - agora);

  useEffect(() => {
    const emDia = cobrarPrazo(jogo, agora);
    if (emDia === jogo) return;
    const foram = jogo.taverna.esperando.filter((e) => !emDia.taverna.esperando.includes(e));
    setRecado(`Cansou de esperar e foi embora: ${foram.map((e) => e.personagem.nome).join(', ')}.`);
    aoMudar(emDia);
  }, [jogo, agora, aoMudar]);

  const escolhido = [...jogo.grupo, ...jogo.reserva].find((p) => p.id === aberto);
  if (escolhido) {
    return (
      <Preparacao
        p={escolhido}
        guardadas={jogo.pecas}
        ouro={jogo.inventario.ouro}
        recorde={jogo.recorde}
        aoTrocarClasse={(avancada) => {
          tocar('nivel');
          aoMudar(trocarClasse(jogo, escolhido.id, avancada));
        }}
        aoVestir={(idPeca) => {
          tocar('equipar');
          aoMudar(vestirPeca(jogo, escolhido.id, idPeca));
        }}
        aoTirar={(espaco) => aoMudar(tirarPeca(jogo, escolhido.id, espaco))}
        aoEquipar={(preparo) => aoMudar(equipar(jogo, escolhido.id, preparo))}
        aoFechar={() => setAberto(null)}
      />
    );
  }

  const daAba: PropsAba = {
    jogo,
    aoMudar: (novo, texto = '') => {
      setRecado(texto);
      if (novo.inventario.ouro !== jogo.inventario.ouro) tocar('moedas');
      aoMudar(novo);
    },
    aoAbrir: setAberto,
  };
  const bioma = biomaDoAndar(andar);
  const indicado = tamanhoEsperado(andar);
  const esperando = jogo.taverna.esperando.length;

  return (
    <main className="tela cidade">
      <header>
        <h1>{aba}</h1>
        {jogo.conquistou && <p className="selo">Torre conquistada</p>}
        <p className="ouro">{jogo.inventario.ouro} de ouro</p>
        <BotaoSom />
      </header>
      <p className="recado" role="status">
        {recado}
      </p>

      <div className="cidade-corpo">
        {aba === 'Grupo' && (
          <Grupo {...daAba} andar={andar} aoEscolherAndar={setAndar} aoRecomecar={aoRecomecar} />
        )}
        {aba === 'Taverna' && <Taverna {...daAba} agora={agora} />}
        {aba === 'Loja' && <Loja {...daAba} />}
        {aba === 'Forja' && <Forja {...daAba} />}
        {aba === 'Casa' && <Casa {...daAba} />}
      </div>

      <footer>
        {aba === 'Grupo' && (
          <p className="bioma" role="status">
            <strong>{bioma.nome}.</strong> {avisoDoBioma(bioma)}
          </p>
        )}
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
              onClick={() => {
                tocar('passos');
                aoMudar(entrarNaTorre(jogo, andar, sortearSemente(), Date.now()).jogo);
              }}
            >
              Entrar no andar {andar}
            </button>
          </>
        )}
        <nav className="abas" aria-label="Lugares da cidade">
          {ABAS.map((nome) => (
            <button
              key={nome}
              aria-current={nome === aba ? 'page' : undefined}
              onClick={() => {
                setAba(nome);
                setRecado('');
                scrollTo(0, 0);
              }}
            >
              {nome}
              {nome === 'Taverna' && esperando > 0 && (
                <span className="contagem" aria-label={`, ${esperando} à sua espera`}>
                  {esperando}
                </span>
              )}
            </button>
          ))}
        </nav>
      </footer>
    </main>
  );
}
