import type { Conversao } from '../engine/conversao';

export type Problema = Extract<Conversao, { problema: unknown }>['problema'] | 'sem_leitura';

const TEXTO: Record<Problema, string> = {
  versao_nova:
    'Este jogo foi salvo por uma versão mais nova do Godspire. Feche e abra o aplicativo com internet para atualizar.',
  ilegivel: 'O jogo salvo está danificado e não abre.',
  sem_leitura: 'O navegador não deixou ler o jogo salvo.',
};

interface Props {
  problema: Problema;
  aoDesistir: () => void;
}

/** O salvo continua no aparelho até o jogador criar outro herói. */
export function SalvoComProblema({ problema, aoDesistir }: Props) {
  return (
    <main className="tela">
      <h1>O jogo salvo não abriu</h1>
      <p>{TEXTO[problema]}</p>
      <p>Ele continua guardado neste aparelho. Só some se você criar um herói novo.</p>
      <div className="controles">
        <button onClick={aoDesistir}>Criar herói novo</button>
        <button className="principal" onClick={() => location.reload()}>
          Tentar de novo
        </button>
      </div>
    </main>
  );
}
