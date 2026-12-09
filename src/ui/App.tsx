import { useEffect, useState } from 'react';
import { novoJogo } from '../engine/jogo';
import type { EstadoJogo } from '../engine/types';
import { Acampamento } from './Acampamento';
import { CriarHeroi } from './CriarHeroi';
import { carregar, gravar } from './gravacao';
import { sortearSemente } from './semente';
import { Torre } from './Torre';

export function App() {
  const [jogo, setJogo] = useState<EstadoJogo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    carregar()
      .then((salvo) => {
        setJogo(salvo.jogo);
        if (salvo.incompativel) {
          setAviso('O jogo salvo é de uma versão antiga e não funciona mais. Comece um novo.');
        }
      })
      .catch(() => setAviso('Não deu para ler o jogo salvo neste aparelho.'))
      .finally(() => setCarregando(false));
  }, []);

  const aplicar = (novo: EstadoJogo | null): void => {
    setJogo(novo);
    setAviso('');
    gravar(novo).catch(() =>
      setAviso('Não deu para salvar. Libere espaço no aparelho e continue jogando.'),
    );
  };

  if (carregando) return <main className="tela" aria-busy="true" />;
  return (
    <>
      {aviso && (
        <p className="aviso-geral" role="alert">
          {aviso}
        </p>
      )}
      {!jogo ? (
        <CriarHeroi aoCriar={(heroi) => aplicar(novoJogo(heroi, sortearSemente()))} />
      ) : jogo.incursao ? (
        <Torre jogo={jogo} aoMudar={aplicar} />
      ) : (
        <Acampamento jogo={jogo} aoMudar={aplicar} aoRecomecar={() => aplicar(null)} />
      )}
    </>
  );
}
