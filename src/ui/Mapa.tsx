import { useMemo, useRef, type ReactNode } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { casasIluminadas, ehLuta, eventosVisiveis, transitavel } from '../engine/exploracao';
import { indiceDe, pontoDe } from '../engine/mapa';
import type { EstadoIncursao, Personagem, Ponto, TipoEventoMapa } from '../engine/types';
import { Retrato } from './Retrato';
import { RetratoInimigo } from './RetratosInimigos';

/** Lado de cada casa, em px. */
const CASA = 40;
const TRACO = '#120d0a';

const SETAS: Record<string, Ponto> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

/** Lutas não entram aqui: mostram o rosto do inimigo. */
const DESENHO: Partial<Record<TipoEventoMapa, ReactNode>> = {
  armadilha: <path d="M5 33l5-18 5 18 5-18 5 18 5-18 5 18z" fill="#b9c2cf" stroke={TRACO} />,
  bau: (
    <>
      <path d="M6 18c0-8 5-10 14-10s14 2 14 10v15H6z" fill="#8a5a1f" stroke={TRACO} />
      <path d="M6 18h28M17 16h6v7h-6z" fill="#f0cf7a" stroke="#f0cf7a" />
    </>
  ),
  descanso: (
    <>
      <path d="M8 33l24-6M8 27l24 6" stroke="#8a5a1f" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 5c8 8 10 13 8 18-2 5-14 5-16 0-1-4 2-6 4-10 1 3 2 4 3 4 2-3 2-7 1-12z" fill="#f0a03c" />
    </>
  ),
  aventureiro: (
    <>
      <circle cx="20" cy="13" r="7" fill="#ead9b5" stroke={TRACO} />
      <path d="M7 35c0-9 5-14 13-14s13 5 13 14z" fill="#39507a" stroke={TRACO} />
    </>
  ),
  porta_secreta: <path d="M9 36V18a11 11 0 0 1 22 0v18z" fill="#2c2118" stroke="#f0cf7a" strokeWidth="2" />,
};
const ESCADA = <path d="M4 35h32V5h-8v7h-8v8h-8v8H4z" fill="#f0cf7a" stroke={TRACO} strokeWidth="1.5" />;

const quadrado = ({ x, y }: Ponto): string => `M${x * CASA} ${y * CASA}h${CASA}v${CASA}h-${CASA}z`;

/** Desenho ocupando uma casa do mapa. */
function Marca({ em, viewBox = '0 0 40 40', children }: { em: Ponto; viewBox?: string; children: ReactNode }) {
  return (
    <svg x={em.x * CASA} y={em.y * CASA} width={CASA} height={CASA} viewBox={viewBox}>
      {children}
    </svg>
  );
}

interface Props {
  cena: EstadoIncursao;
  principal: Personagem;
  aoTocar: (p: Ponto) => void;
}

/** Só desenha o que já foi revelado; o resto nem chega ao HTML. */
export function Mapa({ cena, principal, aoTocar }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const { lado } = cena.mapa;
  const tamanho = lado * CASA;
  const centro = { x: (cena.posicao.x + 0.5) * CASA, y: (cena.posicao.y + 0.5) * CASA };
  const raio = raioDaTocha(cena);

  const casas = useMemo(() => {
    const acesas = new Set(casasIluminadas(cena, raio).map((p) => indiceDe(lado, p)));
    const d = { chao: '', parede: '', chaoAceso: '', paredeAcesa: '' };
    cena.reveladas.forEach((vista, i) => {
      if (!vista) return;
      const p = pontoDe(lado, i);
      const acesa = acesas.has(i);
      if (transitavel(cena, p)) d[acesa ? 'chaoAceso' : 'chao'] += quadrado(p);
      else d[acesa ? 'paredeAcesa' : 'parede'] += quadrado(p);
    });
    return d;
  }, [cena, lado, raio]);

  const escada = cena.temChave ? cena.mapa.eventos.find((ev) => ev.tipo === 'boss') : undefined;

  return (
    <div
      className={`mapa bioma-${biomaDoAndar(cena.andar).id}`}
      role="application"
      aria-label="Mapa do andar. Toque numa casa já revelada ou use as setas do teclado."
      tabIndex={0}
      onKeyDown={(ev) => {
        const passo = SETAS[ev.key];
        if (!passo) return;
        ev.preventDefault();
        aoTocar({ x: cena.posicao.x + passo.x, y: cena.posicao.y + passo.y });
      }}
    >
      <svg
        ref={ref}
        width={tamanho}
        height={tamanho}
        viewBox={`0 0 ${tamanho} ${tamanho}`}
        style={{ transform: `translate(${-centro.x}px, ${-centro.y}px)` }}
        onClick={(ev) => {
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          aoTocar({
            x: Math.floor((ev.clientX - r.left) / CASA),
            y: Math.floor((ev.clientY - r.top) / CASA),
          });
        }}
      >
        <defs>
          <radialGradient id="tocha">
            <stop className="luz-centro" offset="0" stopOpacity=".6" />
            <stop className="luz-borda" offset=".5" stopOpacity=".22" />
            <stop className="luz-borda" offset="1" stopOpacity="0" />
          </radialGradient>
          <clipPath id="alcance">
            <path d={casas.chaoAceso + casas.paredeAcesa} />
          </clipPath>
        </defs>
        <path className="parede" d={casas.parede} />
        <path className="chao" d={casas.chao} />
        <path className="parede acesa" d={casas.paredeAcesa} />
        <path className="chao aceso" d={casas.chaoAceso} />
        <g clipPath="url(#alcance)">
          <circle className="luz" cx={centro.x} cy={centro.y} r={(raio + 1.5) * CASA} fill="url(#tocha)" />
        </g>
        {escada && <Marca em={escada.posicao}>{ESCADA}</Marca>}
        {eventosVisiveis(cena).map((ev) =>
          ehLuta(ev) ? (
            <g key={ev.id}>
              <rect
                className={ev.tipo === 'boss' ? 'inimigo boss' : 'inimigo'}
                x={ev.posicao.x * CASA + 2}
                y={ev.posicao.y * CASA + 2}
                width={CASA - 4}
                height={CASA - 4}
                rx="4"
              />
              <Marca em={ev.posicao} viewBox="-5 -5 50 50">
                <RetratoInimigo chave={inimigosDoEvento(cena, ev)[0] ?? ''} />
              </Marca>
            </g>
          ) : (
            <Marca key={ev.id} em={ev.posicao}>
              {DESENHO[ev.tipo]}
            </Marca>
          ),
        )}
        <g className="token" transform={`translate(${centro.x} ${centro.y})`}>
          <circle r="18" />
          <svg x="-14" y="-17" width="28" height="33.6">
            <Retrato p={principal} />
          </svg>
        </g>
      </svg>
    </div>
  );
}
