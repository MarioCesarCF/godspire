import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { assentos, casasIluminadas, ehLuta, eventosVisiveis, fogueira, passoDoGrupo, posicaoDe, revelada } from '../engine/exploracao';
import { escadaDe, mesmoPonto } from '../engine/mapa';
import type { ArmadilhaId, EstadoIncursao, EventoMapa, Personagem, Ponto } from '../engine/types';
import { desenho } from './arte';
import { chamaDoJato, desenhoDoBotao, marcasDeArmadilha, poeiraDoTeto, type MarcaDeArmadilha } from './armadilhas';
import { BORDA, PONTOS, pintarAndar, pintarEscuridao } from './cenario';
import { giroDe } from './olhar';
import { desenhoDoInimigo, desenhosDoHeroi } from './Retrato';

/** Lado de cada casa, em px. */
const CASA = 48;
/** A poeira na casa da pedra, em partes da casa. */
const GRAOS = [[0.3, 0.35], [0.62, 0.28], [0.48, 0.55], [0.7, 0.62], [0.34, 0.7], [0.52, 0.4]] as const;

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

/** O inimigo anda pelo mapa: a marca fica na casa do evento e desliza até onde ele está agora. */
function deslocamento(cena: EstadoIncursao, ev: EventoMapa): CSSProperties | undefined {
  const agora = posicaoDe(cena, ev);
  if (mesmoPonto(agora, ev.posicao)) return undefined;
  return { transform: `translate(${(agora.x - ev.posicao.x) * CASA}px, ${(agora.y - ev.posicao.y) * CASA}px)` };
}

/** Segue o relógio do andar a cada quadro, sem redesenhar o mapa. O desenho sai da parede do norte. */
function ChamaDoJato({ marca: { em, dona }, de, hora }: { marca: MarcaDeArmadilha; de: Ponto; hora: () => number }) {
  const chama = useRef<SVGGElement>(null);
  const horaDeAgora = useRef(hora);
  horaDeAgora.current = hora;
  const [x, y] = [(em.x + 0.5) * CASA, (em.y + 0.5) * CASA];
  const giro = giroDe({ x: de.x - em.x, y: de.y - em.y }) * 90;
  useEffect(() => {
    let quadro = 0;
    const desenhar = (): void => {
      quadro = requestAnimationFrame(desenhar);
      const tamanho = chamaDoJato(dona, horaDeAgora.current());
      chama.current?.setAttribute('transform', `rotate(${giro} ${x} ${y}) translate(${x} ${y - CASA / 2}) scale(${0.5 + tamanho / 2} ${tamanho}) translate(${-x} ${CASA / 2 - y})`);
    };
    desenhar();
    return () => cancelAnimationFrame(quadro);
  }, [em.x, em.y, giro]);
  return (
    <g ref={chama}>
      <Marca em={em} href={desenho('objetos/jato')} />
    </g>
  );
}

/** O botão e, depois do golpe, os espinhos; `disparou` anima os que saem agora. */
function Armadilha({ marca, disparou, hora }: { marca: MarcaDeArmadilha; disparou: boolean; hora: () => number }) {
  const { em, qual, estado, parede, chamaDe } = marca;
  const [x, y] = [(em.x + 0.5) * CASA, (em.y + 0.5) * CASA];
  return (
    <>
      <Marca em={em} href={desenho(desenhoDoBotao(marca))} />
      {qual === 'espinhos' && estado !== 'ativa' && (
        // O desenho sai da parede do norte.
        <g transform={parede && `rotate(${giroDe({ x: parede.x - em.x, y: parede.y - em.y }) * 90} ${x} ${y})`}>
          <Marca
            em={em}
            href={desenho(parede ? 'objetos/espinhos' : 'objetos/espinhos_do_chao')}
            className={`espinhos${parede ? '' : ' do-chao'}${disparou ? ' disparou' : ''}`}
          />
        </g>
      )}
      {qual === 'jato' && estado === 'ativa' && chamaDe && <ChamaDoJato marca={marca} de={chamaDe} hora={hora} />}
      {qual === 'pedra' && <Marca em={em} href={desenho('objetos/pedra_do_teto')} className={disparou ? 'no-teto disparou' : 'no-teto'} />}
    </>
  );
}

/** O que o herói e as cartas do grupo animam quando o passo termina; `vez` recomeça a animação. */
export type Sinal = (
  | { tipo: 'armadilha'; evento: string; qual: ArmadilhaId; danos: Record<string, number>; mana?: Record<string, number> }
  | { tipo: 'bau' }
) & { vez: number };

interface Props {
  cena: EstadoIncursao;
  principal: Personagem;
  /** A porta da escada já se abriu. */
  portaAberta: boolean;
  /** Armadilha: o golpe dela, clarão e tremida; baú: brilho dourado e pulo. */
  sinal: Sinal | null;
  /** O relógio do andar neste instante: é o ritmo dos jatos de fogo. */
  hora: () => number;
  /** As setas do teclado; no celular, anda-se só pelo controle da faixa. */
  aoAndar: (p: Ponto) => void;
}

export function Mapa({ cena, principal, portaAberta, sinal, hora, aoAndar }: Props) {
  const andar = useRef<HTMLCanvasElement>(null);
  const escuridao = useRef<HTMLCanvasElement>(null);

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

  const fogo = fogueira(cena);
  const escada = escadaDe(cena.mapa);
  const poeira = poeiraDoTeto(cena);
  const disparada = sinal?.tipo === 'armadilha' ? sinal : null;

  return (
    <div
      className={`mapa bioma-${bioma}`}
      style={{ '--passo': `${passoDoGrupo(cena)}ms` } as CSSProperties}
      role="application"
      aria-label="Mapa do andar. Use as setas do teclado ou o controle embaixo para andar."
      tabIndex={0}
      onKeyDown={(ev) => {
        const passo = SETAS[ev.key];
        if (!passo) return;
        ev.preventDefault();
        aoAndar({ x: cena.posicao.x + passo.x, y: cena.posicao.y + passo.y });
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
          {escada && revelada(cena, escada.porta) && (
            // Com o pé da porta virado para a sala.
            <g
              transform={`rotate(${(giroDe({ x: escada.pe.x - escada.porta.x, y: escada.pe.y - escada.porta.y }) - 2) * 90} ${(escada.porta.x + 0.5) * CASA} ${(escada.porta.y + 0.5) * CASA})`}
            >
              <Marca em={escada.porta} href={desenho(`objetos/${portaAberta ? 'escada_aberta' : 'escada_fechada'}`)} />
            </g>
          )}
          {fogo && (
            <>
              <circle
                className="clarao-da-fogueira"
                cx={(fogo.posicao.x + 0.5) * CASA}
                cy={(fogo.posicao.y + 0.5) * CASA}
                r={CASA * 1.7}
              />
              {assentos(cena, fogo).map((p) => (
                <Marca key={`${p.x},${p.y}`} em={p} href={desenho('objetos/assento')} />
              ))}
              <Marca em={fogo.posicao} href={desenho('objetos/descanso')} />
            </>
          )}
          {marcasDeArmadilha(cena).map((marca) => (
            <Armadilha
              // A chave muda a cada golpe para a animação recomeçar.
              key={`${marca.id}/${marca.em.x},${marca.em.y}/${disparada?.evento === marca.id ? disparada.vez : ''}`}
              marca={marca}
              disparou={disparada?.evento === marca.id}
              hora={hora}
            />
          ))}
          {poeira &&
            GRAOS.map(([gx, gy], i) => (
              <circle
                key={i}
                className="poeira"
                cx={(poeira.x + gx) * CASA}
                cy={(poeira.y + gy) * CASA}
                r={2.5}
                style={{ animationDelay: `${i * -0.17}s` }}
              />
            ))}
          {eventosVisiveis(cena).map((ev) => {
            if (ev.tipo === 'descanso' || ev.tipo === 'armadilha') return null;
            if (!ehLuta(ev)) return <Marca key={ev.id} em={ev.posicao} href={desenho(`objetos/${ev.tipo}`)} />;
            // O Reflexo não tem inimigos na lista: aparece como o próprio herói.
            const chave = inimigosDoEvento(cena, ev)[0];
            const desenhos = chave ? [desenhoDoInimigo(chave)] : desenhosDoHeroi(principal);
            const { x, y } = ev.posicao;
            return (
              <g key={ev.id} className="andante" style={deslocamento(cena, ev)}>
                <ellipse
                  className={ev.tipo === 'boss' || ev.tipo === 'invasores' ? `inimigo ${ev.tipo}` : 'inimigo'}
                  cx={(x + 0.5) * CASA}
                  cy={(y + 0.84) * CASA}
                  rx={CASA * 0.46}
                  ry={CASA * 0.2}
                />
                {desenhos.map((href) => (
                  <Marca key={href} em={ev.posicao} href={href} className={chave ? 'vivo' : 'vivo reflexo'} />
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <svg className="token" width={CASA} height={CASA} viewBox={`${-CASA / 2} ${-CASA / 2} ${CASA} ${CASA}`}>
        <ellipse cy={CASA * 0.34} rx={CASA * 0.42} ry={CASA * 0.18} />
        <g key={sinal?.vez ?? 'quieto'} className={sinal ? `sinal sinal-${sinal.tipo}${disparada ? ` de-${disparada.qual}` : ''}` : undefined}>
          {/* A chave muda a cada casa para o passo recomeçar. */}
          <g key={`${cena.posicao.x},${cena.posicao.y}`} className="passo">
            {desenhosDoHeroi(principal).map((href) => (
              <image key={href} className="pixel" href={href} x={-CASA / 2} y={-CASA / 2} width={CASA} height={CASA} />
            ))}
          </g>
          {sinal && <circle className="clarao" r={CASA * 0.6} />}
        </g>
        {/* Por cima do herói enquanto cai; depois fica a do andar. */}
        {disparada?.qual === 'pedra' && (
          <image
            key={`pedra/${disparada.vez}`}
            className="pixel pedra-caindo"
            href={desenho('objetos/pedra_do_teto')}
            x={-CASA / 2}
            y={-CASA / 2}
            width={CASA}
            height={CASA}
          />
        )}
      </svg>
    </div>
  );
}
