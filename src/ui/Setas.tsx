import { useRef, type PointerEvent } from 'react';
import type { Ponto } from '../engine/types';

/** Uma seta para cima, girada; as dos lados viram o grupo, e por isso são curvas. */
const RETA = 'M0 -6 L7 4 L-7 4 Z';
const CURVA = 'M-6 7 V1 A5 5 0 0 1 -1 -4 H1 V-8 L8 -2.5 L1 3 V-1 H-1 A2 2 0 0 0 -3 1 V7 Z';

interface Rumo {
  nome: string;
  passo: Ponto;
  giro: number;
}
const RUMOS: Rumo[] = [
  { nome: 'cima', passo: { x: 0, y: -1 }, giro: 0 },
  { nome: 'direita', passo: { x: 1, y: 0 }, giro: 90 },
  { nome: 'baixo', passo: { x: 0, y: 1 }, giro: 180 },
  { nome: 'esquerda', passo: { x: -1, y: 0 }, giro: 270 },
];

/** O meio da cruz, do centro até a borda dele, em partes do lado dela: ali o rumo não muda. */
const MEIO = 1 / 6;
/** Para trocar de seta deslizando, o dedo passa da diagonal por esta folga: tremendo em cima dela, o grupo viraria sem parar. */
const FOLGA_DA_DIAGONAL = 1.3;

/**
 * A seta mais perto do dedo, que está a `dx` e `dy` do centro, em partes do lado da cruz. Os cantos entre duas setas também
 * valem. `atual` é a seta já apertada.
 */
export function rumoDoToque(dx: number, dy: number, atual: string | null): Rumo | undefined {
  const [x, y] = [Math.abs(dx), Math.abs(dy)];
  if (Math.max(x, y) < MEIO) return undefined;
  const antes = RUMOS.find((r) => r.nome === atual);
  const [pesoX, pesoY] = [antes?.passo.x ? FOLGA_DA_DIAGONAL : 1, antes?.passo.y ? FOLGA_DA_DIAGONAL : 1];
  const passo = x * pesoX > y * pesoY ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  return RUMOS.find((r) => r.passo.x === passo.x && r.passo.y === passo.y);
}

interface Props {
  /** Na primeira pessoa, as setas dos lados viram o grupo; na visão de cima, andam para o lado. */
  ladosViram: boolean;
  /** A seta sob o dedo. Sem ele (na luta), as setas ficam apagadas. */
  aoSegurar?: (passo: Ponto) => void;
  /** O dedo encostou ou saiu. */
  aoSoltar?: () => void;
}

/**
 * Quatro setas em cruz na faixa: tocar anda uma casa e segurar anda seguido. Deslizar o dedo para outra seta troca o
 * rumo sem soltar. No meio da cruz o rumo não muda. Um único ponteiro para a cruz toda, e não um por botão, para a
 * troca de seta funcionar sem soltar.
 */
export function Setas({ ladosViram, aoSegurar, aoSoltar }: Props) {
  const area = useRef<HTMLDivElement>(null);
  /** O dedo que vale é o último que encostou: outro esquecido na tela, ou a palma da mão, não prende as setas. */
  const dedo = useRef<number | null>(null);
  const rumo = useRef<string | null>(null);

  const marcar = (nome: string | null): void => {
    area.current?.querySelectorAll('[data-rumo]').forEach((seta) => {
      seta.classList.toggle('premida', seta.getAttribute('data-rumo') === nome);
    });
  };
  const ler = (ev: PointerEvent): void => {
    const cruz = area.current?.getBoundingClientRect();
    if (!cruz) return;
    const [dx, dy] = [(ev.clientX - cruz.left) / cruz.width - 0.5, (ev.clientY - cruz.top) / cruz.height - 0.5];
    const escolhido = rumoDoToque(dx, dy, rumo.current);
    if (!escolhido || escolhido.nome === rumo.current) return;
    rumo.current = escolhido.nome;
    marcar(escolhido.nome);
    aoSegurar?.(escolhido.passo);
  };
  const soltar = (ev: PointerEvent): void => {
    if (ev.pointerId !== dedo.current) return;
    dedo.current = null;
    rumo.current = null;
    marcar(null);
    aoSoltar?.();
  };

  return (
    <div
      ref={area}
      className={aoSegurar ? 'setas' : 'setas desligado'}
      onPointerDown={(ev) => {
        if (!aoSegurar || ev.button !== 0) return;
        ev.currentTarget.setPointerCapture(ev.pointerId);
        dedo.current = ev.pointerId;
        rumo.current = null;
        aoSoltar?.();
        ler(ev);
      }}
      onPointerMove={(ev) => ev.pointerId === dedo.current && ler(ev)}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onContextMenu={(ev) => ev.preventDefault()}
    >
      {RUMOS.map((r) => (
        <div key={r.nome} className={`seta seta-${r.nome}`} data-rumo={r.nome} aria-hidden="true">
          <svg viewBox="-10 -10 20 20" style={ladosViram && r.passo.x ? { scale: `${r.passo.x} 1` } : { rotate: `${r.giro}deg` }}>
            <path d={ladosViram && r.passo.x ? CURVA : RETA} />
          </svg>
        </div>
      ))}
    </div>
  );
}
