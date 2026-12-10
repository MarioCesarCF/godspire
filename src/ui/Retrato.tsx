import type { ReactNode } from 'react';
import { ROSTOS } from '../engine/dados/classes';
import type { ClasseId, Personagem } from '../engine/types';

const PELES = ['#e3b48c', '#8a5a3c', '#f0c9a6', '#b97f56', '#5f3d2a', '#d39c70'];
const CABELOS = ['#3a2418', '#14110f', '#b5651d', '#6b4226', '#2b2320', '#c9b48a'];
const MANTOS = ['#7d2f2a', '#2f5d62', '#5b4a86', '#4c6b3a', '#8a5a1f', '#39507a'];
const METAL = '#9aa5b5';
const METAL_ESCURO = '#667182';
const TRACO = '#120d0a';

/** O que distingue a classe, desenhado sobre o busto. */
function traje(classe: ClasseId, manto: string, masculino: boolean): ReactNode {
  switch (classe) {
    case 'guerreiro':
      return (
        <>
          <path d="M27 58V42a23 25 0 0 1 46 0v16l-9 14V50H36v22z" fill={METAL} />
          <path d="M47 17h6v48l-3 5-3-5z" fill={METAL_ESCURO} />
          <path d="M50 2c16 2 20 12 18 24-5-8-10-10-18-9-8-1-13 1-18 9C30 14 34 4 50 2z" fill={manto} />
          <path d="M8 120c0-20 9-28 22-30l8 30zM92 120c0-20-9-28-22-30l-8 30z" fill={METAL_ESCURO} />
        </>
      );
    case 'ladino':
      return (
        <>
          <path d="M50 10C28 10 20 32 20 58c0 14 4 24 10 30-1-24 4-46 20-46s21 22 20 46c6-6 10-16 10-30 0-26-8-48-30-48z" fill={manto} />
          <path d="M31 62c12 7 26 7 38 0v10c-6 9-12 13-19 13s-13-4-19-13z" fill="#221b1d" />
        </>
      );
    case 'arqueiro':
      return (
        <>
          <path d="M18 40c14-6 50-6 66-1L70 20C56 10 40 12 32 24z" fill={manto} />
          <path d="M64 24c6-16 18-20 28-20-2 12-10 22-24 26z" fill="#d9c9a0" />
          <path d="M78 120l14-62M86 120l10-54" stroke="#b98d4f" strokeWidth="3" />
          <path d="M92 58l-7-8 11-2zM96 66l-4-9 9 1z" fill="#d9c9a0" />
        </>
      );
    case 'mago':
      return (
        <>
          <path d="M12 44c22 8 54 8 76 0L62 32 58 2 36 30z" fill={manto} />
          <path d="M35 31c10 4 18 4 27 1l1 5c-10 4-20 4-30 0z" fill="#d9b25c" />
          {masculino && (
            <path d="M36 68c2 24 8 34 14 40 6-6 12-16 14-40-8 8-20 8-28 0z" fill="#cfc8bb" />
          )}
        </>
      );
    case 'clerigo':
      return (
        <>
          <circle cx="50" cy="46" r="40" fill="none" stroke="#d9b25c" strokeWidth="3" />
          <path d="M50 16c-18 0-26 14-26 34 0 18 2 30 8 40 0-28 2-50 18-50s18 22 18 50c6-10 8-22 8-40 0-20-8-34-26-34z" fill="#e6dcc3" />
          <path d="M47 94h6v8h8v6h-8v12h-6v-12h-8v-6h8z" fill="#d9b25c" />
        </>
      );
  }
}

export function Retrato({ p }: { p: Pick<Personagem, 'classe' | 'retrato'> }) {
  const v = p.retrato;
  const masculino = ROSTOS.masculino.includes(v);
  const pele = PELES[v % PELES.length] ?? '';
  const cabelo = CABELOS[v % CABELOS.length] ?? '';
  const manto = MANTOS[v % MANTOS.length] ?? '';
  return (
    <svg className="retrato" viewBox="0 0 100 120" aria-hidden="true">
      <path d="M6 120c0-22 14-34 34-36h20c20 2 34 14 34 36z" fill={manto} />
      <path d="M41 70h18v18c-5 6-13 6-18 0z" fill={pele} />
      {v % 2 === 1 && p.classe !== 'clerigo' && (
        <path d="M24 50c0-20 10-32 26-32s26 12 26 32v34H24z" fill={cabelo} />
      )}
      <path d="M29 48c0-18 8-26 21-26s21 8 21 26c0 18-9 32-21 32S29 66 29 48z" fill={pele} />
      <path d="M29 46c0-18 8-27 21-27s21 9 21 27c-4-9-9-13-15-13-9 0-19 2-27 13z" fill={cabelo} />
      {masculino && v % 3 === 0 && p.classe !== 'mago' && (
        <path d="M30 58c5 5 10 6 20 6s15-1 20-6c0 15-9 25-20 25S30 73 30 58z" fill={cabelo} />
      )}
      <path d="M37 50h8M55 50h8" stroke={TRACO} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M50 52l-2 9h4" fill="none" stroke={TRACO} strokeWidth="1.5" opacity=".5" />
      <path d="M44 69h12" stroke={TRACO} strokeWidth="2" strokeLinecap="round" opacity=".7" />
      {traje(p.classe, manto, masculino)}
    </svg>
  );
}
