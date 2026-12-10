import type { ReactNode } from 'react';

const TRACO = '#120d0a';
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
const lobo = (corpo: string, pelo: string, focinho: string, olhos: string): ReactNode => (
  <>
    <path d="M12 120c0-34 14-52 38-52s38 18 38 52z" fill={corpo} />
    <path d="M22 60L20 18l20 18h20l20-18-2 42-16 24-12 22-12-22z" fill={pelo} />
    <path d="M40 80l10 26 10-26-10-8z" fill={focinho} />
    <path d="M32 56l12 5M68 56l-12 5" stroke={olhos} strokeWidth="5" strokeLinecap="round" />
    <path d="M44 92h12l-6 8z" fill={TRACO} />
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
  lobo: lobo('#3f4653', '#6b7484', '#c9ced8', '#f4b942'),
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

  // Catacumbas
  zumbi: (
    <>
      <path d="M10 120c2-24 16-32 40-32s38 8 40 32z" fill="#3d3a4a" />
      <path d="M36 88l6 14 8-8 9 10 6-16z" fill="#6f8566" />
      <path d="M25 50c0-22 10-32 25-32s25 10 25 32c0 24-10 38-25 38S25 74 25 50z" fill="#7f9674" />
      <path d="M26 44c2-20 12-28 26-26l-6 10-5-4-4 12-5-3z" fill="#2c2a26" />
      <circle cx="38" cy="52" r="7" fill="#e8e2c4" />
      <circle cx="38" cy="53" r="2.5" fill={TRACO} />
      <path d="M56 52h12" stroke={TRACO} strokeWidth="4" strokeLinecap="round" />
      <path d="M38 73c8-5 18-4 25 1" fill="none" stroke={TRACO} strokeWidth="4" />
      <path d="M44 71v7M53 71v7" stroke="#e8e2c4" strokeWidth="3" />
      <path d="M62 30l8 12M62 38l9-4" stroke="#4d5f46" strokeWidth="2.5" />
    </>
  ),
  fantasma: (
    <>
      <path d="M18 120c4-16-2-30 2-58C23 34 34 16 50 16s27 18 30 46c4 28-2 42 2 58l-14-10-9 10-9-10-9 10-9-10z" fill="#a9b8d6" opacity=".82" />
      <path d="M28 60c2-22 10-34 22-34s20 12 22 34c-6 16-12 24-22 24s-16-8-22-24z" fill="#d7e0f2" opacity=".7" />
      <path d="M36 50c6-3 10 0 10 7-5 5-10 2-10-7zM64 50c-6-3-10 0-10 7 5 5 10 2 10-7z" fill="#1b2236" />
      <path d="M44 70c0-5 12-5 12 0v8c0 6-12 6-12 0z" fill="#1b2236" />
    </>
  ),
  rato_gigante: (
    <>
      <path d="M12 120c0-32 14-46 38-46s38 14 38 46z" fill="#4a3d38" />
      <circle cx="24" cy="38" r="15" fill="#6b5a52" />
      <circle cx="76" cy="38" r="15" fill="#6b5a52" />
      <circle cx="24" cy="38" r="8" fill="#b07f78" />
      <circle cx="76" cy="38" r="8" fill="#b07f78" />
      <path d="M22 54c2-16 14-22 28-22s26 6 28 22c-4 20-18 42-28 42S26 74 22 54z" fill="#6b5a52" />
      <circle cx="37" cy="56" r="4.5" fill="#d0473a" />
      <circle cx="63" cy="56" r="4.5" fill="#d0473a" />
      <path d="M44 86h12l-6 7z" fill="#b07f78" />
      <path d="M46 95h8v9h-8z" fill="#efe6cf" />
      <path d="M40 84L20 80M40 89l-19 4M60 84l20-4M60 89l19 4" stroke="#a89a90" strokeWidth="1.8" />
    </>
  ),
  cultista: (
    <>
      <path d="M8 120c2-26 14-38 42-38s40 12 42 38z" fill="#4c1f30" />
      <path d="M50 6C28 14 20 36 20 60c0 18 8 30 16 34h28c8-4 16-16 16-34 0-24-8-46-30-54z" fill="#6a2a42" />
      <path d="M50 26c-13 4-18 18-18 34 0 15 8 26 18 26s18-11 18-26c0-16-5-30-18-34z" fill="#120a10" />
      <path d="M38 56l9 4M62 56l-9 4" stroke="#8fd06a" strokeWidth="5" strokeLinecap="round" />
      <path d="M50 96l9 9-9 12-9-12z" fill="#8fd06a" />
    </>
  ),
  cavaleiro_morto: (
    <>
      <path d="M4 120c0-22 12-32 28-34l18 12 18-12c16 2 28 12 28 34z" fill="#3b4250" />
      <path d="M24 40c0-18 10-28 26-28s26 10 26 28v34c-6 12-14 18-26 18s-20-6-26-18z" fill="#566072" />
      <path d="M30 46h40v12c-6 5-12 6-20 6s-14-1-20-6z" fill="#0c0f16" />
      <circle cx="40" cy="53" r="4" fill="#7fd6e0" />
      <circle cx="60" cy="53" r="4" fill="#7fd6e0" />
      <path d="M42 70v14M50 71v16M58 70v14" stroke="#0c0f16" strokeWidth="3.5" />
      <path d="M24 34C8 30 6 16 10 4c4 12 12 14 20 16zM76 34c16-4 18-18 14-30-4 12-12 14-20 16z" fill="#cfc8b4" />
    </>
  ),
  lich: (
    <>
      <path d="M6 120c2-26 16-36 44-36s42 10 44 36z" fill="#2c1f4a" />
      <path d="M50 8C26 12 16 34 18 64l14 26h36l14-26C84 34 74 12 50 8z" fill="#3f2d68" />
      <path d="M28 50c0-18 8-28 22-28s22 10 22 28c0 10-4 15-9 19v15H37V69c-5-4-9-9-9-19z" fill="#e0d9c6" />
      <circle cx="40" cy="51" r="7" fill={TRACO} />
      <circle cx="60" cy="51" r="7" fill={TRACO} />
      <circle cx="40" cy="51" r="3" fill="#b58cff" />
      <circle cx="60" cy="51" r="3" fill="#b58cff" />
      <path d="M50 59l-4 7h8zM43 73v9M50 73v9M57 73v9" stroke={TRACO} strokeWidth="2" fill={TRACO} />
      <path d="M26 26L22 4l12 10L50 0l16 14L78 4l-4 22c-14-8-34-8-48 0z" fill="#d9b25c" />
      <circle cx="50" cy="13" r="4" fill="#b58cff" />
    </>
  ),

  // Cavernas de Gelo
  lobo_branco: lobo('#b9c9da', '#e9f1f8', '#7d93ab', '#59b6e8'),
  elemental_de_gelo: (
    <>
      <path d="M20 120l-8-30 16-14 22 12 22-12 16 14-8 30z" fill="#4c86ad" />
      <path d="M50 10l24 24 4 30-28 26-28-26 4-30z" fill="#86c5e4" />
      <path d="M50 10l10 30-10 50-10-50z" fill="#c4e8f6" />
      <path d="M22 64L6 44l20-10zM78 64l16-20-20-10z" fill="#5e9fc6" />
      <path d="M32 50l12 5-9 5zM68 50l-12 5 9 5z" fill="#0f2536" />
      <path d="M42 74l8-4 8 4" fill="none" stroke="#0f2536" strokeWidth="3" />
    </>
  ),
  troll_da_neve: (
    <>
      <path d="M2 120c0-28 16-42 48-42s48 14 48 42z" fill="#7f97a8" />
      <path d="M18 54c0-28 12-40 32-40s32 12 32 40c0 26-12 40-32 40S18 80 18 54z" fill="#9fb6c4" />
      <path d="M18 46c-2-28 14-40 32-40s34 12 32 40l-8-14-8 8-8-10-8 10-8-10-8 10-8-8z" fill="#e6eef3" />
      <path d="M30 48c8-4 14-4 18 0M70 48c-8-4-14-4-18 0" stroke="#4d6272" strokeWidth="5" fill="none" />
      <circle cx="39" cy="56" r="4" fill={TRACO} />
      <circle cx="61" cy="56" r="4" fill={TRACO} />
      <path d="M42 64c0-5 16-5 16 0 0 7-16 7-16 0z" fill="#6f8798" />
      <path d="M32 78c10 5 26 5 36 0" stroke={TRACO} strokeWidth="4" fill="none" />
      <path d="M34 80l3-14 5 15zM66 80l-3-14-5 15z" fill="#efe6cf" />
    </>
  ),
  morcego: (
    <>
      <path d="M38 62C26 40 12 36 0 40c8 8 4 20 8 30 8-4 12 2 14 12 6-6 12-4 18 4zM62 62c12-22 26-26 38-22-8 8-4 20-8 30-8-4-12 2-14 12-6-6-12-4-18 4z" fill="#3c3550" />
      <path d="M30 66c0-18 6-28 20-28s20 10 20 28c0 20-8 34-20 34S30 86 30 66z" fill="#5c5278" />
      <path d="M32 50L28 22l16 18zM68 50l4-28-16 18z" fill="#5c5278" />
      <circle cx="42" cy="60" r="5" fill="#f4d35e" />
      <circle cx="58" cy="60" r="5" fill="#f4d35e" />
      <circle cx="42" cy="60" r="2" fill={TRACO} />
      <circle cx="58" cy="60" r="2" fill={TRACO} />
      <path d="M40 76h20l-4 4-2 8-3-8h-2l-3 8-2-8z" fill="#efe6cf" />
    </>
  ),
  yeti: (
    <>
      <path d="M0 120c0-34 18-50 50-50s50 16 50 50z" fill="#c8d6e0" />
      <path d="M12 58c0-32 14-48 38-48s38 16 38 48c0 14-4 26-10 34l-8-8-8 14-12-8-12 8-8-14-8 8c-6-8-10-20-10-34z" fill="#eef4f8" />
      <path d="M28 54c0-14 8-20 22-20s22 6 22 20c0 18-8 30-22 30S28 72 28 54z" fill="#6c8fb0" />
      <path d="M22 26C8 24 4 12 6 0c6 10 14 10 24 12zM78 26C92 24 96 12 94 0c-6 10-14 10-24 12z" fill="#6f6552" />
      <path d="M36 50l10 4M64 50l-10 4" stroke="#12202e" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 66c8-4 20-4 28 0-2 12-26 12-28 0z" fill="#12202e" />
      <path d="M40 65l3 8 3-9zM60 65l-3 8-3-9z" fill="#efe6cf" />
    </>
  ),
  rainha_do_gelo: (
    <>
      <path d="M4 120c4-22 18-32 46-32s42 10 46 32z" fill="#2f6a94" />
      <path d="M18 120V52c0-24 12-36 32-36s32 12 32 36v68l-14-20H32z" fill="#d9ecf6" />
      <path d="M30 52c0-18 8-26 20-26s20 8 20 26c0 20-8 34-20 34S30 72 30 52z" fill="#a9d0e6" />
      <path d="M30 46c4-12 12-16 20-16s16 4 20 16c-6-4-12-6-20-6s-14 2-20 6z" fill="#d9ecf6" />
      <path d="M37 54h9M54 54h9" stroke="#123049" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 73h12" stroke="#2a5f8a" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24 32L18 6l14 12L40 0l10 16L60 0l8 18L82 6l-6 26c-16-10-36-10-52 0z" fill="#6fc3ea" />
      <path d="M50 92l8 10-8 14-8-14z" fill="#6fc3ea" />
    </>
  ),

  // Ruínas Alagadas
  homem_peixe: (
    <>
      <path d="M12 120c2-24 16-32 38-32s36 8 38 32z" fill="#2d5a5c" />
      <path d="M50 2l8 22H42zM20 60L2 48l6 30zM80 60l18-12-6 30z" fill="#c9793f" />
      <path d="M20 58c0-26 12-38 30-38s30 12 30 38c0 22-12 36-30 36S20 80 20 58z" fill="#4c8f86" />
      <circle cx="33" cy="50" r="10" fill="#e9dfa8" />
      <circle cx="67" cy="50" r="10" fill="#e9dfa8" />
      <circle cx="33" cy="50" r="4" fill={TRACO} />
      <circle cx="67" cy="50" r="4" fill={TRACO} />
      <path d="M34 74c8-6 24-6 32 0-6 10-26 10-32 0z" fill="#1c3234" />
      <path d="M40 72l3 5 4-6 3 6 4-6 3 6 4-5" fill="none" stroke="#efe6cf" strokeWidth="2.5" />
    </>
  ),
  agua_viva: (
    <>
      <path d="M28 66c-6 18 6 26-2 48M42 68c-4 18 6 28 0 50M58 68c4 18-6 28 0 50M72 66c6 18-6 26 2 48" stroke="#c98ad0" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M14 66c0-32 14-50 36-50s36 18 36 50c-6 6-12 2-18-2-6 6-12 6-18 0-6 6-12 6-18 0-6 4-12 8-18 2z" fill="#b27ad0" opacity=".9" />
      <path d="M26 46c4-12 10-18 20-20" stroke="#ecd0f4" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="52" r="4.5" fill={TRACO} />
      <circle cx="60" cy="52" r="4.5" fill={TRACO} />
      <path d="M10 92l8-6-2 8 8-4M76 92l8-6-2 8 8-4" stroke="#f4d35e" strokeWidth="2.5" fill="none" />
    </>
  ),
  caranguejo: (
    <>
      <path d="M18 84L4 96M20 94L8 110M82 84l14 12M80 94l12 16" stroke="#9c4a2c" strokeWidth="6" strokeLinecap="round" />
      <path d="M12 76c0-22 16-32 38-32s38 10 38 32-16 34-38 34-38-12-38-34z" fill="#c05f38" />
      <path d="M24 62c14-10 38-10 52 0" stroke="#e39466" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M22 50C4 46 0 26 10 10c0 10 4 14 10 16 0-8 4-14 10-16 6 16 4 32-8 40zM78 50c18-4 22-24 12-40 0 10-4 14-10 16 0-8-4-14-10-16-6 16-4 32 8 40z" fill="#d97246" />
      <path d="M41 48V34M59 48V34" stroke="#9c4a2c" strokeWidth="4" />
      <circle cx="41" cy="32" r="6" fill="#efe6cf" />
      <circle cx="59" cy="32" r="6" fill="#efe6cf" />
      <circle cx="41" cy="32" r="2.5" fill={TRACO} />
      <circle cx="59" cy="32" r="2.5" fill={TRACO} />
      <path d="M38 88c8 5 16 5 24 0" stroke={TRACO} strokeWidth="3.5" fill="none" />
    </>
  ),
  sereia: (
    <>
      <path d="M18 120C10 88 14 20 50 18c36 2 40 70 32 102z" fill="#1f7a6d" />
      <path d="M26 120c2-18 10-26 24-26s22 8 24 26z" fill="#9cc7b4" />
      <path d="M30 54c0-18 8-26 20-26s20 8 20 26c0 20-8 34-20 34S30 74 30 54z" fill="#b5d9c6" />
      <path d="M30 52c0-18 8-28 22-28 12 0 18 10 18 26-8-4-14-10-18-18-4 10-12 16-22 20z" fill="#2c9a88" />
      <path d="M37 56c3-3 7-3 9 0M54 56c3-3 7-3 9 0" stroke={TRACO} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M45 73c3 3 7 3 10 0" stroke="#a34a5a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M66 26l4-12 5 10 11-4-5 11 8 8-12 1z" fill="#e58a6a" />
    </>
  ),
  tritao: (
    <>
      <path d="M4 120c2-24 16-34 46-34s44 10 46 34z" fill="#1f5f78" />
      <path d="M24 54c0-24 10-34 26-34s26 10 26 34c0 22-10 36-26 36S24 76 24 54z" fill="#5fa3a8" />
      <path d="M24 62c4 8 10 10 26 10s22-2 26-10c2 26-8 46-26 52-18-6-28-26-26-52z" fill="#d7e6de" />
      <path d="M35 50l11 4M65 50l-11 4" stroke={TRACO} strokeWidth="5" strokeLinecap="round" />
      <path d="M42 78c5-3 11-3 16 0" stroke="#1f3b44" strokeWidth="4" fill="none" />
      <path d="M24 34l-4-22 14 8 4-16 12 12L62 4l4 16 14-8-4 22c-16-8-36-8-52 0z" fill="#d9b25c" />
      <path d="M92 120V40M82 34v14c0 6 20 6 20 0V34M92 28v16" stroke="#d9b25c" strokeWidth="4" fill="none" />
    </>
  ),
  hidra: (
    <>
      <path d="M14 120c4-28 16-36 36-36s32 8 36 36z" fill="#1f5a52" />
      <path d="M30 100C20 84 22 68 20 54M70 100c10-16 8-32 10-46M50 100V50" stroke="#2f7d6c" strokeWidth="15" strokeLinecap="round" />
      <path d="M4 44c0-14 8-22 17-22s15 8 15 20c0 12-8 20-16 20S4 56 4 44zM96 44c0-14-8-22-17-22s-15 8-15 20c0 12 8 20 16 20s16-6 16-18z" fill="#3c9480" />
      <path d="M30 34c0-20 8-30 20-30s20 10 20 30c0 18-8 28-20 28S30 52 30 34z" fill="#4fae94" />
      <path d="M36 8L30 0l12 4zM64 8l6-8-12 4z" fill="#d9b25c" />
      <path d="M38 28l9 4M62 28l-9 4M11 40l7 3M89 40l-7 3" stroke="#f4d35e" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M40 46h20l-3 6-3-5-4 6-4-6-3 5z" fill="#efe6cf" />
      <path d="M12 52h14l-4 5-3-4-3 4zM88 52H74l4 5 3-4 3 4z" fill="#efe6cf" />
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
