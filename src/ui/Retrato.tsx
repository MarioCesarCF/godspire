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

const GOBLIN = '#7d9a45';
const goblin = (pele: string): ReactNode => (
  <>
    <path d="M14 120c2-22 16-30 36-30s34 8 36 30z" fill="#4a3524" />
    <path d="M28 52L2 38l10 26 18 6zM72 52l26-14-10 26-18 6z" fill={pele} />
    <path d="M26 54c0-20 10-30 24-30s24 10 24 30c0 22-12 38-24 38S26 76 26 54z" fill={pele} />
    <path d="M34 54l12 4M66 54l-12 4" stroke="#f4d35e" strokeWidth="6" strokeLinecap="round" />
    <path d="M36 74c8 6 20 6 28 0" fill="none" stroke={TRACO} strokeWidth="3" />
    <path d="M41 75l3 7 3-5zM59 75l-3 7-3-5z" fill="#efe6cf" />
  </>
);
const COROA = <path d="M24 32l-2-24 14 12L50 2l14 18 14-12-2 24z" fill="#d9b25c" />;

const INIMIGOS: Record<string, ReactNode> = {
  slime: (
    <>
      <path d="M10 112c-4-40 14-72 40-72s44 32 40 72c-20 8-60 8-80 0z" fill="#4f9d8a" />
      <path d="M28 62c4-8 10-12 18-13" stroke="#a8e0d0" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="38" cy="80" r="6" fill={TRACO} />
      <circle cx="62" cy="80" r="6" fill={TRACO} />
      <path d="M40 97c6 4 14 4 20 0" stroke={TRACO} strokeWidth="3" fill="none" />
    </>
  ),
  goblin: goblin(GOBLIN),
  goblin_xama: (
    <>
      {goblin('#5f8a6b')}
      <path d="M26 36c8-10 40-10 48 0l4-8c-12-14-44-14-56 0z" fill="#7a2f4a" />
      <path d="M34 22L28 4M50 18V0M66 22l6-18" stroke="#e6dcc3" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  lobo: (
    <>
      <path d="M12 120c0-34 14-52 38-52s38 18 38 52z" fill="#3f4653" />
      <path d="M22 60L20 18l20 18h20l20-18-2 42-16 24-12 22-12-22z" fill="#6b7484" />
      <path d="M40 80l10 26 10-26-10-8z" fill="#c9ced8" />
      <path d="M32 56l12 5M68 56l-12 5" stroke="#f4b942" strokeWidth="5" strokeLinecap="round" />
      <path d="M44 92h12l-6 8z" fill={TRACO} />
    </>
  ),
  esqueleto: (
    <>
      <path d="M50 88v32M28 100h44M32 112h36" stroke="#cfc8b4" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 46c0-22 12-34 28-34s28 12 28 34c0 12-4 18-10 22v14H32V68c-6-4-10-10-10-22z" fill="#e0d9c6" />
      <circle cx="38" cy="48" r="8" fill={TRACO} />
      <circle cx="62" cy="48" r="8" fill={TRACO} />
      <path d="M50 58l-4 9h8z" fill={TRACO} />
      <path d="M40 74v8M50 74v8M60 74v8" stroke={TRACO} strokeWidth="2.5" />
    </>
  ),
  rei_goblin: (
    <>
      {goblin(GOBLIN)}
      {COROA}
    </>
  ),
  soberano_goblin: (
    <>
      {goblin('#a2542f')}
      {COROA}
      <path d="M10 120c2-18 10-28 24-30l16 18 16-18c14 2 22 12 24 30z" fill="#7a1f2b" />
    </>
  ),
};

export function RetratoInimigo({ chave }: { chave: string }) {
  return (
    <svg className="retrato" viewBox="0 0 100 120" aria-hidden="true">
      {INIMIGOS[chave]}
    </svg>
  );
}
