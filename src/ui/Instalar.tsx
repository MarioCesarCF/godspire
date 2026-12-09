import { instalar, useInstalacao } from './instalacao';

/** Só aparece para quem joga pelo navegador e pode instalar. */
export function Instalar() {
  const opcao = useInstalacao();
  if (!opcao) return null;
  return (
    <section>
      <h2>Jogar como aplicativo</h2>
      {opcao === 'botao' ? (
        <>
          <p className="suave">Abre em tela cheia e funciona sem internet.</p>
          <button onClick={instalar}>Instalar o Godspire</button>
        </>
      ) : (
        <p className="suave">
          Para abrir em tela cheia e sem internet, toque em Compartilhar e depois em “Adicionar à Tela
          de Início”. O aplicativo não leva o jogo salvo no navegador: começa um novo.
        </p>
      )}
    </section>
  );
}
