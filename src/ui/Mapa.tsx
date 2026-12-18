import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { casasIluminadas, ehLuta, eventosVisiveis, transitavel } from '../engine/exploracao';
import { mesmoPonto, vizinhos } from '../engine/mapa';
import { criarRng, derivarSemente } from '../engine/rng';
import type { EstadoIncursao, EventoMapa, Personagem, Ponto } from '../engine/types';
import { desenho } from './arte';
import { BORDA, PONTOS, pintarAndar, pintarEscuridao } from './cenario';
import { PASSO_MS, passosDoGesto, seguirDedo } from './gesto';
import { Controle, posicionarControle } from './Joystick';
import { desenhoDoInimigo, desenhosDoHeroi } from './Retrato';

/** Lado de cada casa, em px. */
const CASA = 48;

const SETAS: Record<string, Ponto> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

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

/**
 * Os inimigos rondam devagar: vão a uma casa vizinha, voltam e vão a outra. Só às vizinhas, que já são a área em
 * que eles atacam, para o desenho não mentir sobre onde está o perigo. O guardião da escada não sai do lugar.
 */
function ronda(cena: EstadoIncursao, ev: EventoMapa): CSSProperties | undefined {
  if (ev.tipo === 'boss') return undefined;
  // O grupo nunca para numa casa vizinha de inimigo: chegar nela já começa a luta.
  const livres = vizinhos(cena.mapa.lado, ev.posicao).filter(
    (p) => transitavel(cena, p) && !cena.mapa.eventos.some((outro) => mesmoPonto(outro.posicao, p)),
  );
  const rng = criarRng(derivarSemente(cena.semente, cena.andar, ev.id, 'ronda'));
  const [a, b = a] = rng.embaralhar(livres);
  if (!a || !b) return undefined;
  const ida = (p: Ponto, eixo: 'x' | 'y'): string => `${(p[eixo] - ev.posicao[eixo]) * CASA}px`;
  const duracao = rng.entre(18, 30);
  return {
    '--x1': ida(a, 'x'),
    '--y1': ida(a, 'y'),
    '--x2': ida(b, 'x'),
    '--y2': ida(b, 'y'),
    animationDuration: `${duracao.toFixed(1)}s`,
    // Cada um num ponto da volta, para não andarem juntos.
    animationDelay: `${(-rng.proximo() * duracao).toFixed(1)}s`,
  } as CSSProperties;
}

/** O que o herói e as cartas do grupo animam quando o passo termina; `vez` recomeça a animação. */
export type Sinal = ({ tipo: 'armadilha'; danos: Record<string, number> } | { tipo: 'bau' }) & { vez: number };

interface Props {
  cena: EstadoIncursao;
  principal: Personagem;
  /** Armadilha: clarão vermelho e tremida; baú: brilho dourado e pulo. */
  sinal: Sinal | null;
  aoTocar: (p: Ponto) => void;
  /** Passos que o dedo pede, o preferido primeiro; vazio quando o gesto começa ou termina. */
  aoDeslizar: (passos: Ponto[]) => void;
}

export function Mapa({ cena, principal, sinal, aoTocar, aoDeslizar }: Props) {
  const andar = useRef<HTMLCanvasElement>(null);
  const escuridao = useRef<HTMLCanvasElement>(null);
  const apoio = useRef<Ponto | null>(null);
  /** O passo preferido da última leitura, para a diagonal não virar zigue-zague. */
  const rumo = useRef<Ponto>(undefined);
  /** O clique que o navegador manda ao fim de um arraste não é um toque. */
  const deslizou = useRef(false);
  /** O joystick que aparece ao deslizar no mapa. */
  const controle = useRef<HTMLDivElement>(null);

  const mostrarControle = (mapa: Element, centro: Ponto, dedo: Ponto): void => {
    if (!controle.current) return;
    posicionarControle(controle.current, mapa, centro, dedo);
    controle.current.hidden = false;
  };
  const esconderControle = (): void => {
    if (controle.current) controle.current.hidden = true;
  };

  const aoMoverDedo = (ev: PointerEvent): void => {
    if (!apoio.current || !ev.isPrimary) return;
    const dedo = { x: ev.clientX, y: ev.clientY };
    const passos = passosDoGesto(apoio.current, dedo, rumo.current);
    if (passos.length > 0) {
      rumo.current = passos[0];
      deslizou.current = true;
      apoio.current = seguirDedo(apoio.current, dedo);
      aoDeslizar(passos);
    }
    // Só aparece quando o toque vira deslizar; depois, acompanha o dedo até ele sair.
    if (deslizou.current) mostrarControle(ev.currentTarget, apoio.current, dedo);
  };
  const aoSoltar = (ev: PointerEvent): void => {
    if (!ev.isPrimary) return;
    apoio.current = null;
    rumo.current = undefined;
    esconderControle();
    aoDeslizar([]);
  };

  const { lado } = cena.mapa;
  const tamanho = lado * CASA;
  const raio = raioDaTocha(cena);
  const alcanceDaLuz = (raio + 1.5) * CASA;
  const bioma = biomaDoAndar(cena.andar).id;
  // Só a câmera se move, e o navegador faz isso sem redesenhar. O herói e a luz ficam no centro.
  const camera = {
    width: tamanho,
    height: tamanho,
    transform: `translate(${-(cena.posicao.x + 0.5) * CASA}px, ${-(cena.posicao.y + 0.5) * CASA}px)`,
  };

  // Porta secreta descoberta vira chão: é a única mudança no desenho de um andar.
  const portas = cena.mapa.eventos
    .filter((ev) => ev.tipo === 'porta_secreta' && cena.conhecidos.includes(ev.id))
    .map((ev) => ev.id)
    .join();
  useLayoutEffect(
    () => (andar.current ? pintarAndar(andar.current, cena, bioma) : undefined),
    [cena.mapa, portas, bioma],
  );
  useLayoutEffect(() => {
    if (escuridao.current) pintarEscuridao(escuridao.current, cena, casasIluminadas(cena, raio));
  }, [cena, raio]);

  const escada = cena.temChave ? cena.mapa.eventos.find((ev) => ev.tipo === 'boss') : undefined;

  return (
    <div
      className={`mapa bioma-${bioma}`}
      style={{ '--passo': `${PASSO_MS}ms` } as CSSProperties}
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
        rumo.current = undefined;
        deslizou.current = false;
        aoDeslizar([]);
      }}
      onPointerMove={aoMoverDedo}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
      onClick={(ev) => {
        const r = andar.current?.getBoundingClientRect();
        if (!r || deslizou.current) return;
        aoTocar({
          x: Math.floor((ev.clientX - r.left) / CASA),
          y: Math.floor((ev.clientY - r.top) / CASA),
        });
      }}
    >
      <div className="camada" style={camera}>
        <canvas ref={andar} className="pixel" width={lado * PONTOS} height={lado * PONTOS} />
      </div>
      <div className="luz" style={{ width: 2 * alcanceDaLuz, height: 2 * alcanceDaLuz }} />
      <div className="camada" style={camera}>
        <canvas
          ref={escuridao}
          className="pixel"
          width={lado + 2 * BORDA}
          height={lado + 2 * BORDA}
          style={{ inset: -BORDA * CASA, width: tamanho + 2 * BORDA * CASA, height: tamanho + 2 * BORDA * CASA }}
        />
        <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`}>
          {escada && <Marca em={escada.posicao} href={desenho('objetos/escada')} />}
          {eventosVisiveis(cena).map((ev) => {
            if (!ehLuta(ev)) return <Marca key={ev.id} em={ev.posicao} href={desenho(`objetos/${ev.tipo}`)} />;
            const chave = inimigosDoEvento(cena, ev)[0] ?? '';
            const { x, y } = ev.posicao;
            const passeio = ronda(cena, ev);
            return (
              <g key={ev.id} className={passeio && 'ronda'} style={passeio}>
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
        </svg>
      </div>
      <svg className="token" width={CASA} height={CASA} viewBox={`${-CASA / 2} ${-CASA / 2} ${CASA} ${CASA}`}>
        <ellipse cy={CASA * 0.34} rx={CASA * 0.42} ry={CASA * 0.18} />
        <g key={sinal?.vez ?? 'quieto'} className={sinal ? `sinal sinal-${sinal.tipo}` : undefined}>
          {/* A chave muda a cada casa para o passo recomeçar. */}
          <g key={`${cena.posicao.x},${cena.posicao.y}`} className="passo">
            {desenhosDoHeroi(principal).map((href) => (
              <image key={href} className="pixel" href={href} x={-CASA / 2} y={-CASA / 2} width={CASA} height={CASA} />
            ))}
          </g>
          {sinal && <circle className="clarao" r={CASA * 0.6} />}
        </g>
      </svg>
      <Controle anel={controle} hidden />
    </div>
  );
}
