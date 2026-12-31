import { useLayoutEffect, useRef, type MouseEvent } from 'react';
import { aberta, assentos, ehFundo, ehLuta, eventosVisiveis, fogueira, posicaoDe, revelada } from '../engine/exploracao';
import { escadaDe } from '../engine/mapa';
import type { EstadoIncursao, EventoMapa, Ponto } from '../engine/types';

/** No minimapa, casas em cada direção a partir do grupo. */
const RAIO = 7;
const LADO = 2 * RAIO + 1;
/** Pontos por casa, no minimapa e no mapa inteiro, que o navegador encolhe até caber. */
const CASA = 7;
const CASA_INTEIRO = 28;

const COR: Partial<Record<EventoMapa['tipo'], string>> = {
  boss: '#f0cf7a',
  invasores: '#c9a2ff',
  armadilha: '#f0702c',
  bau: '#ffd65a',
  reliquia: '#ff7ad9',
  aventureiro: '#6fd08c',
};
const INIMIGO = '#ff5a48';
const FOGUEIRA = '#ff9a3c';
const ESCADA = { aberta: '#ffffff', fechada: '#a8743c' };
/** Verde enquanto dá para descansar. */
const PEDRA = { livre: '#6fd08c', usada: '#b9ad96' };
const DESTINO = 'rgb(120 190 255 / 0.3)';
const MARCADO = '#7fd0ff';
const SETA = 'M0 -8 L6 7 L0 3 L-6 7 Z';

/** Um pedaço do andar, em casas; pode passar da beirada. */
interface Pedaco {
  x0: number;
  y0: number;
  colunas: number;
  linhas: number;
}

/** Pinta o que o grupo já viu do pedaço, com `lado` pontos por casa. */
function pintar(p: CanvasRenderingContext2D, cena: EstadoIncursao, { x0, y0, colunas, linhas }: Pedaco, lado: number): void {
  p.clearRect(0, 0, colunas * lado, linhas * lado);
  /** `folga` em sétimos da casa. */
  const casa = (em: Ponto, cor: string, folga = 0): void => {
    const f = (folga * lado) / 7;
    p.fillStyle = cor;
    p.fillRect((em.x - x0) * lado + f, (em.y - y0) * lado + f, lado - 2 * f, lado - 2 * f);
  };
  for (let y = y0; y < y0 + linhas; y++) {
    for (let x = x0; x < x0 + colunas; x++) {
      if (x < 0 || y < 0 || x >= cena.mapa.lado || y >= cena.mapa.lado || !revelada(cena, { x, y })) continue;
      casa({ x, y }, ehFundo(cena, { x, y }) ? '#3d5d74' : aberta(cena, { x, y }) ? '#8a7a5c' : '#2c3140');
    }
  }
  const escada = escadaDe(cena.mapa);
  if (escada && revelada(cena, escada.porta)) casa(escada.porta, cena.temChave ? ESCADA.aberta : ESCADA.fechada, 1);
  const fogo = fogueira(cena);
  if (fogo) {
    for (const p of assentos(cena, fogo)) casa(p, cena.resolvidos.includes(fogo.id) ? PEDRA.usada : PEDRA.livre, 2);
    casa(fogo.posicao, FOGUEIRA, 1);
  }
  for (const ev of eventosVisiveis(cena)) {
    const cor = COR[ev.tipo] ?? (ehLuta(ev) ? INIMIGO : undefined);
    if (cor) casa(posicaoDe(cena, ev), cor, 1);
  }
}

/** Em volta do grupo, com o norte sempre para cima; a seta mostra para onde ele olha. Tocar abre o mapa inteiro. */
export function Minimapa({ cena, giro, aoAbrir }: { cena: EstadoIncursao; giro: number; aoAbrir: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const p = tela.current?.getContext('2d');
    if (p) pintar(p, cena, { x0: cena.posicao.x - RAIO, y0: cena.posicao.y - RAIO, colunas: LADO, linhas: LADO }, CASA);
  }, [cena]);
  return (
    <button className="minimapa" aria-label="Abrir o mapa do andar" onClick={aoAbrir}>
      <canvas ref={tela} className="pixel" width={LADO * CASA} height={LADO * CASA} />
      <svg viewBox="-10 -10 20 20" style={{ rotate: `${giro * 90}deg` }} aria-hidden="true">
        <path d={SETA} />
      </svg>
    </button>
  );
}

/** O retângulo com tudo o que o grupo já viu do andar. */
export function pedacoVisto(cena: EstadoIncursao): Pedaco {
  const { lado } = cena.mapa;
  const [xs, ys] = [[cena.posicao.x], [cena.posicao.y]];
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      if (!revelada(cena, { x, y })) continue;
      xs.push(x);
      ys.push(y);
    }
  }
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  return { x0, y0, colunas: Math.max(...xs) - x0 + 1, linhas: Math.max(...ys) - y0 + 1 };
}

/** O destino mais perto do toque: uma casa do mapa é pequena demais para o dedo. `toque` em casas, com fração. */
export function destinoMaisPerto(destinos: Ponto[], toque: Ponto): Ponto | null {
  const longe = (p: Ponto): number => (p.x + 0.5 - toque.x) ** 2 + (p.y + 0.5 - toque.y) ** 2;
  return destinos.reduce<Ponto | null>((melhor, p) => (melhor && longe(melhor) <= longe(p) ? melhor : p), null);
}

/** Para escolher aonde ir: as casas que servem ficam claras, e a marcada ganha um alvo. */
export interface Escolha {
  destinos: Ponto[];
  marcado: Ponto | null;
  aoMarcar: (p: Ponto) => void;
}

/** O minimapa com tudo o que já foi visto do andar, no lugar da visão. */
export function MapaInteiro({ cena, giro, escolha }: { cena: EstadoIncursao; giro: number; escolha?: Escolha }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const visto = pedacoVisto(cena);
  const [largura, altura] = [visto.colunas * CASA_INTEIRO, visto.linhas * CASA_INTEIRO];
  useLayoutEffect(() => {
    const p = tela.current?.getContext('2d');
    if (!p) return;
    pintar(p, cena, visto, CASA_INTEIRO);
    p.fillStyle = DESTINO;
    for (const { x, y } of escolha?.destinos ?? []) p.fillRect((x - visto.x0) * CASA_INTEIRO, (y - visto.y0) * CASA_INTEIRO, CASA_INTEIRO, CASA_INTEIRO);
    // A seta do grupo passa um pouco da casa, para se achar logo.
    p.save();
    p.translate((cena.posicao.x - visto.x0 + 0.5) * CASA_INTEIRO, (cena.posicao.y - visto.y0 + 0.5) * CASA_INTEIRO);
    p.rotate((giro * Math.PI) / 2);
    p.scale(CASA_INTEIRO / 11, CASA_INTEIRO / 11);
    const seta = new Path2D(SETA);
    p.fillStyle = '#fff';
    p.strokeStyle = '#05070b';
    p.lineWidth = 1.5;
    p.fill(seta);
    p.stroke(seta);
    p.restore();
    if (!escolha?.marcado) return;
    // Maior que a casa, para aparecer em volta do dedo.
    const { x, y } = escolha.marcado;
    p.beginPath();
    p.arc((x - visto.x0 + 0.5) * CASA_INTEIRO, (y - visto.y0 + 0.5) * CASA_INTEIRO, CASA_INTEIRO * 0.9, 0, 2 * Math.PI);
    for (const [cor, grossura] of [['#05070b', 12], [MARCADO, 6]] as const) {
      p.strokeStyle = cor;
      p.lineWidth = grossura;
      p.stroke();
    }
  }, [cena, giro, largura, altura, escolha?.destinos, escolha?.marcado]);
  const tocar = (ev: MouseEvent<HTMLCanvasElement>): void => {
    if (!escolha) return;
    const { left, top, width, height } = ev.currentTarget.getBoundingClientRect();
    const toque = { x: visto.x0 + ((ev.clientX - left) / width) * visto.colunas, y: visto.y0 + ((ev.clientY - top) / height) * visto.linhas };
    const p = destinoMaisPerto(escolha.destinos, toque);
    if (p) escolha.aoMarcar(p);
  };
  return (
    <div className="mapa-inteiro">
      <canvas ref={tela} width={largura} height={altura} onClick={tocar} role="img" aria-label="Mapa do que já foi visto do andar" />
    </div>
  );
}
