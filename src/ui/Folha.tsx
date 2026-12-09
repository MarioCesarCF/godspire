import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  titulo: string;
  /** Ausente: só fecha por um dos botões de dentro. */
  aoFechar?: () => void;
  children: ReactNode;
}

/** Painel que sobe do pé da tela e prende o foco enquanto está aberto. */
export function Folha({ titulo, aoFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="folha"
      aria-label={titulo}
      onCancel={(ev) => {
        ev.preventDefault();
        aoFechar?.();
      }}
      onClick={(ev) => {
        if (ev.target === ref.current) aoFechar?.();
      }}
    >
      <div className="folha-corpo">
        <h2>{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}
