import { useMemo, useRef, type PointerEvent } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { casasIluminadas, ehLuta, eventosVisiveis, transitavel } from '../engine/exploracao';
import { indiceDe, pontoDe } from '../engine/mapa';
import type { EstadoIncursao, Personagem, Ponto } from '../engine/types';
import { desenho, variacoes } from './arte';
import { passosDoGesto, seguirDedo } from './gesto';
import { desenhoDoHeroi, desenhoDoInimigo } from './Retrato';

/** Lado de cada casa, em px. */
const CASA = 48;

const SETAS: Record<string, Ponto> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

const quadrado = ({ x, y }: Ponto): string => `M${x * CASA} ${y * CASA}h${CASA}v${CASA}h-${CASA}z`;

/** Sempre a mesma variação na mesma casa, sem um padrão que salte aos olhos. */
const variacaoDe = ({ x, y }: Ponto): number => ((x * 73856093) ^ (y * 19349663)) >>> 3;

/** Desenho em pixel art ocupando uma casa do mapa. */
function Marca({ em, href, className }: { em: Ponto; href: string; className?: string }) {
  return (
    <image
      className={`pixel ${className ?? ''}`}
      href={href}
      x={em.x * CASA}
      y={em.y * CASA}
      width={CASA}
      height={CASA}
    />
  );
}

interface Props {
  cena: EstadoIncursao;
  principal: Personagem;
  aoTocar: (p: Ponto) => void;
  /** Passos que o dedo pede, o preferido primeiro; vazio quando o gesto começa ou termina. */
  aoDeslizar: (passos: Ponto[]) => void;
}

/** Só desenha o que já foi revelado; o resto nem chega ao HTML. */
export function Mapa({ cena, principal, aoTocar, aoDeslizar }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const apoio = useRef<Ponto | null>(null);
  /** O clique que o navegador manda ao fim de um arraste não é um toque. */
  const deslizou = useRef(false);

  const aoMoverDedo = (ev: PointerEvent): void => {
    if (!apoio.current || !ev.isPrimary) return;
    const dedo = { x: ev.clientX, y: ev.clientY };
    const passos = passosDoGesto(apoio.current, dedo);
    if (passos.length === 0) return;
    deslizou.current = true;
    apoio.current = seguirDedo(apoio.current, dedo);
    aoDeslizar(passos);
  };
  const aoSoltar = (ev: PointerEvent): void => {
    if (!ev.isPrimary) return;
    apoio.current = null;
    aoDeslizar([]);
  };

  const { lado } = cena.mapa;
  const tamanho = lado * CASA;
  const centro = { x: (cena.posicao.x + 0.5) * CASA, y: (cena.posicao.y + 0.5) * CASA };
  const raio = raioDaTocha(cena);
  /** Anda junto com a câmera, na mesma transição: na tela, o grupo não sai do centro. */
  const noGrupo = { transform: `translate(${centro.x}px, ${centro.y}px)` };

  const bioma = biomaDoAndar(cena.andar).id;
  const pisos = variacoes(`cenario/${bioma}/chao`);
  const muros = variacoes(`cenario/${bioma}/parede`);

  const casas = useMemo(() => {
    const acesas = new Set(casasIluminadas(cena, raio).map((p) => indiceDe(lado, p)));
    const d = { chao: ['', '', '', ''], parede: ['', '', '', ''], acesas: '', penumbra: '', sombra: '' };
    cena.reveladas.forEach((vista, i) => {
      if (!vista) return;
      const p = pontoDe(lado, i);
      const piso = transitavel(cena, p);
      d[piso ? 'chao' : 'parede'][variacaoDe(p) % 4] += quadrado(p);
      d[acesas.has(i) ? 'acesas' : 'penumbra'] += quadrado(p);
      // A parede de cima projeta sombra no chão: dá altura a ela.
      if (piso && !transitavel(cena, { x: p.x, y: p.y - 1 })) {
        d.sombra += `M${p.x * CASA} ${p.y * CASA}h${CASA}v${CASA / 4}h-${CASA}z`;
      }
    });
    return d;
  }, [cena, lado, raio]);

  const escada = cena.temChave ? cena.mapa.eventos.find((ev) => ev.tipo === 'boss') : undefined;

  return (
    <div
      className={`mapa bioma-${bioma}`}
      role="application"
      aria-label="Mapa do andar. Deslize o dedo para andar, toque numa casa já revelada ou use as setas do teclado."
      tabIndex={0}
      onKeyDown={(ev) => {
        const passo = SETAS[ev.key];
        if (!passo) return;
        ev.preventDefault();
        aoTocar({ x: cena.posicao.x + passo.x, y: cena.posicao.y + passo.y });
      }}
      onPointerDown={(ev) => {
        if (!ev.isPrimary || ev.button !== 0) return;
        // O gesto continua valendo se o dedo sair do mapa.
        ev.currentTarget.setPointerCapture(ev.pointerId);
        apoio.current = { x: ev.clientX, y: ev.clientY };
        deslizou.current = false;
        aoDeslizar([]);
      }}
      onPointerMove={aoMoverDedo}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
      onClick={(ev) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r || deslizou.current) return;
        aoTocar({
          x: Math.floor((ev.clientX - r.left) / CASA),
          y: Math.floor((ev.clientY - r.top) / CASA),
        });
      }}
    >
      <svg
        ref={ref}
        width={tamanho}
        height={tamanho}
        viewBox={`0 0 ${tamanho} ${tamanho}`}
        style={{ transform: `translate(${-centro.x}px, ${-centro.y}px)` }}
      >
        <defs>
          <radialGradient id="tocha">
            <stop className="luz-centro" offset="0" stopOpacity=".6" />
            <stop className="luz-borda" offset=".5" stopOpacity=".22" />
            <stop className="luz-borda" offset="1" stopOpacity="0" />
          </radialGradient>
          <clipPath id="alcance">
            <path d={casas.acesas} />
          </clipPath>
          {[...pisos, ...muros].map((href, i) => (
            <pattern key={href} id={`textura-${i}`} patternUnits="userSpaceOnUse" width={CASA} height={CASA}>
              <image className="pixel" href={href} width={CASA} height={CASA} />
            </pattern>
          ))}
        </defs>
        {casas.parede.map((d, i) => (
          <path key={i} className="parede" d={d} fill={`url(#textura-${pisos.length + i})`} />
        ))}
        {casas.chao.map((d, i) => (
          <path key={i} className="chao" d={d} fill={`url(#textura-${i})`} />
        ))}
        <path className="sombra" d={casas.sombra} />
        <path className="penumbra" d={casas.penumbra} />
        <g clipPath="url(#alcance)">
          <circle className="luz" r={(raio + 1.5) * CASA} fill="url(#tocha)" style={noGrupo} />
        </g>
        {escada && <Marca em={escada.posicao} href={desenho('objetos/escada')} />}
        {eventosVisiveis(cena).map((ev) => {
          if (!ehLuta(ev)) return <Marca key={ev.id} em={ev.posicao} href={desenho(`objetos/${ev.tipo}`)} />;
          const chave = inimigosDoEvento(cena, ev)[0] ?? '';
          const { x, y } = ev.posicao;
          return (
            <g key={ev.id}>
              <ellipse
                className={ev.tipo === 'boss' ? 'inimigo boss' : 'inimigo'}
                cx={(x + 0.5) * CASA}
                cy={(y + 0.84) * CASA}
                rx={CASA * 0.46}
                ry={CASA * 0.2}
              />
              <Marca em={ev.posicao} href={desenhoDoInimigo(chave)} className="vivo" />
            </g>
          );
        })}
        <g className="token" style={noGrupo}>
          <ellipse cy={CASA * 0.34} rx={CASA * 0.42} ry={CASA * 0.18} />
          {/* A chave muda a cada casa para o passo recomeçar. */}
          <image
            key={`${cena.posicao.x},${cena.posicao.y}`}
            className="pixel passo"
            href={desenhoDoHeroi(principal)}
            x={-CASA / 2}
            y={-CASA / 2}
            width={CASA}
            height={CASA}
          />
        </g>
      </svg>
    </div>
  );
}
