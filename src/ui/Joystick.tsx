import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import type { Ponto } from '../engine/types';
import { ALCANCE, passosDoGesto, seguirDedo } from './gesto';

/**
 * Põe o anel do joystick no centro e a bolinha (o primeiro filho) no dedo, em relação a `base`. Direto no DOM:
 * o dedo manda dezenas de eventos por segundo e o mapa não deve redesenhar a cada um.
 */
export function posicionarControle(anel: HTMLElement, base: Element, centro: Ponto, dedo: Ponto): void {
  const r = base.getBoundingClientRect();
  anel.style.translate = `${centro.x - r.left}px ${centro.y - r.top}px`;
  const bolinha = anel.firstElementChild;
  if (bolinha instanceof HTMLElement) bolinha.style.translate = `${dedo.x - centro.x}px ${dedo.y - centro.y}px`;
}

/** O anel e a bolinha; o raio vem do alcance do gesto. */
export function Controle({ anel, hidden }: { anel: RefObject<HTMLDivElement | null>; hidden?: boolean }) {
  return (
    <div
      ref={anel}
      className="controle"
      hidden={hidden}
      aria-hidden="true"
      style={{ '--alcance': `${ALCANCE}px` } as CSSProperties}
    >
      <div />
    </div>
  );
}

/**
 * Lugar fixo para andar: o anel fica apagado no meio; encostar em qualquer ponto dele vira o centro do gesto, e
 * soltar o devolve ao meio. Manda os passos como o deslizar no mapa. Sem `aoDeslizar` (na luta), só aparece apagado.
 */
export function Joystick({ aoDeslizar }: { aoDeslizar?: (passos: Ponto[]) => void }) {
  const anel = useRef<HTMLDivElement>(null);
  const apoio = useRef<Ponto | null>(null);
  /** O passo preferido da última leitura, para a diagonal não virar zigue-zague. */
  const rumo = useRef<Ponto>(undefined);
  if (!aoDeslizar) {
    return (
      <div className="joystick desligado">
        <Controle anel={anel} />
      </div>
    );
  }

  const voltarAoMeio = (): void => {
    if (!anel.current) return;
    anel.current.style.translate = '';
    const bolinha = anel.current.firstElementChild;
    if (bolinha instanceof HTMLElement) bolinha.style.translate = '';
    anel.current.classList.remove('ativo');
  };
  const aoMover = (ev: PointerEvent): void => {
    if (!apoio.current || !ev.isPrimary) return;
    const dedo = { x: ev.clientX, y: ev.clientY };
    const passos = passosDoGesto(apoio.current, dedo, rumo.current);
    if (passos.length > 0) {
      rumo.current = passos[0];
      apoio.current = seguirDedo(apoio.current, dedo);
      aoDeslizar(passos);
    }
    if (anel.current) posicionarControle(anel.current, ev.currentTarget, apoio.current, dedo);
  };
  const aoSoltar = (ev: PointerEvent): void => {
    if (!ev.isPrimary) return;
    apoio.current = null;
    rumo.current = undefined;
    voltarAoMeio();
    aoDeslizar([]);
  };

  return (
    <div
      className="joystick"
      onPointerDown={(ev) => {
        if (!ev.isPrimary || ev.button !== 0) return;
        ev.currentTarget.setPointerCapture(ev.pointerId);
        apoio.current = { x: ev.clientX, y: ev.clientY };
        rumo.current = undefined;
        anel.current?.classList.add('ativo');
        if (anel.current) posicionarControle(anel.current, ev.currentTarget, apoio.current, apoio.current);
        aoDeslizar([]);
      }}
      onPointerMove={aoMover}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
    >
      <Controle anel={anel} />
    </div>
  );
}
