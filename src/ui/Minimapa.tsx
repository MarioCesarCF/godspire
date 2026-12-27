import { useLayoutEffect, useRef } from 'react';
import { aberta, assentos, ehLuta, eventosVisiveis, fogueira, posicaoDe, revelada } from '../engine/exploracao';
import { escadaDe } from '../engine/mapa';
import type { EstadoIncursao, EventoMapa, Ponto } from '../engine/types';

/** Casas em cada direção a partir do grupo. */
const RAIO = 7;
const LADO = 2 * RAIO + 1;
/** Pontos por casa. */
const CASA = 7;

const COR: Partial<Record<EventoMapa['tipo'], string>> = {
  boss: '#f0cf7a',
  invasores: '#c9a2ff',
  armadilha: '#f0702c',
  bau: '#ffd65a',
  aventureiro: '#6fd08c',
};
const INIMIGO = '#ff5a48';
const FOGUEIRA = '#ff9a3c';
const ESCADA = { aberta: '#ffffff', fechada: '#a8743c' };
/** Verde enquanto dá para descansar. */
const PEDRA = { livre: '#6fd08c', usada: '#b9ad96' };

/** Em volta do grupo, com o norte sempre para cima; a seta mostra para onde ele olha. Tocar abre o mapa inteiro. */
export function Minimapa({ cena, giro, aoAbrir }: { cena: EstadoIncursao; giro: number; aoAbrir: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const p = tela.current?.getContext('2d');
    if (!p) return;
    p.clearRect(0, 0, LADO * CASA, LADO * CASA);
    const { x: cx, y: cy } = cena.posicao;
    const casa = (em: Ponto, cor: string, folga = 0): void => {
      p.fillStyle = cor;
      p.fillRect((em.x - cx + RAIO) * CASA + folga, (em.y - cy + RAIO) * CASA + folga, CASA - 2 * folga, CASA - 2 * folga);
    };
    for (let y = cy - RAIO; y <= cy + RAIO; y++) {
      for (let x = cx - RAIO; x <= cx + RAIO; x++) {
        if (x < 0 || y < 0 || x >= cena.mapa.lado || y >= cena.mapa.lado || !revelada(cena, { x, y })) continue;
        casa({ x, y }, aberta(cena, { x, y }) ? '#8a7a5c' : '#2c3140');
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
  }, [cena]);
  return (
    <button className="minimapa" aria-label="Abrir o mapa do andar" onClick={aoAbrir}>
      <canvas ref={tela} className="pixel" width={LADO * CASA} height={LADO * CASA} />
      <svg viewBox="-10 -10 20 20" style={{ rotate: `${giro * 90}deg` }} aria-hidden="true">
        <path d="M0 -8 L6 7 L0 3 L-6 7 Z" />
      </svg>
    </button>
  );
}
