import { useCallback, useEffect, useState } from 'react';
import { novoJogo } from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';
import { Cidade } from './Cidade';
import { CriarHeroi } from './CriarHeroi';
import { carregar, gravar } from './gravacao';
import { SalvoComProblema, type Problema } from './SalvoComProblema';
import { sortearSemente } from './semente';
import { TelaDeViagem } from './TelaDeViagem';
import { Torre } from './Torre';

export function App() {
  const [jogo, setJogo] = useState<EstadoJogo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    carregar()
      .then((salvo) => {
        if (!salvo) return;
        if ('jogo' in salvo) setJogo(salvo.jogo);
        else setProblema(salvo.problema);
      })
      .catch(() => setProblema('sem_leitura'))
      .finally(() => setCarregando(false));
  }, []);

  const aplicar = useCallback((novo: EstadoJogo | null): void => {
    setJogo(novo);
    setAviso('');
    gravar(novo).catch(() =>
      setAviso('Não deu para salvar. Libere espaço no aparelho e continue jogando.'),
    );
  }, []);

  if (carregando) return <main className="tela" aria-busy="true" />;
  if (problema) {
    return <SalvoComProblema problema={problema} aoDesistir={() => setProblema(null)} />;
  }
  return (
    <>
      {aviso && (
        <p className="aviso-geral" role="alert">
          {aviso}
        </p>
      )}
      {!jogo ? (
        <CriarHeroi aoCriar={(heroi, visao) => aplicar(novoJogo(heroi, sortearSemente(), visao))} />
      ) : jogo.incursao ? (
        <Torre jogo={jogo} aoMudar={aplicar} />
      ) : (
        <Cidade jogo={jogo} aoMudar={aplicar} aoRecomecar={() => aplicar(null)} />
      )}
      <TelaDeViagem />
    </>
  );
}
