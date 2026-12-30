import { useState } from 'react';
import { mudarPreferencias, tocar, usePreferencias } from './audio';
import { Folha } from './Folha';

/** Abre as opções de música e sons. Vai no cabeçalho das telas. */
export function BotaoSom() {
  const [aberto, setAberto] = useState(false);
  const { musica, efeitos, volumeMusica, volumeEfeitos } = usePreferencias();
  return (
    <>
      <button className="botao-som" aria-label="Música e sons" onClick={() => setAberto(true)}>
        <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true">
          <path d="M1 6h3l4-4v12l-4-4H1z" fill="currentColor" />
          {musica || efeitos ? (
            <path d="M10 5q2 3 0 6M12 3q4 5 0 10" fill="none" stroke="currentColor" strokeWidth="1.4" />
          ) : (
            <path d="M10 6l4 4M14 6l-4 4" stroke="currentColor" strokeWidth="1.4" />
          )}
        </svg>
      </button>
      {aberto && (
        <Folha titulo="Música e sons" aoFechar={() => setAberto(false)}>
          <label className="opcao-som">
            Música
            <input
              type="checkbox"
              role="switch"
              checked={musica}
              onChange={(ev) => mudarPreferencias({ musica: ev.target.checked })}
            />
          </label>
          <Volume nome="Volume da música" valor={volumeMusica} desligado={!musica} aoMudar={(v) => mudarPreferencias({ volumeMusica: v })} />
          <label className="opcao-som">
            Sons
            <input
              type="checkbox"
              role="switch"
              checked={efeitos}
              onChange={(ev) => mudarPreferencias({ efeitos: ev.target.checked })}
            />
          </label>
          <Volume
            nome="Volume dos sons"
            valor={volumeEfeitos}
            desligado={!efeitos}
            aoMudar={(v) => mudarPreferencias({ volumeEfeitos: v })}
            // Sem um exemplo, não dá para saber como ficou.
            aoSoltar={() => tocar('golpe')}
          />
          <button onClick={() => setAberto(false)}>Fechar</button>
        </Folha>
      )}
    </>
  );
}

interface PropsVolume {
  nome: string;
  valor: number;
  desligado: boolean;
  aoMudar: (valor: number) => void;
  aoSoltar?: () => void;
}

function Volume({ nome, valor, desligado, aoMudar, aoSoltar }: PropsVolume) {
  return (
    <label className="volume">
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        aria-label={nome}
        value={valor}
        disabled={desligado}
        onChange={(ev) => aoMudar(Number(ev.target.value))}
        onPointerUp={aoSoltar}
        onKeyUp={aoSoltar}
      />
      <span aria-hidden="true">{valor}%</span>
    </label>
  );
}
