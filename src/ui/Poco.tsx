import { useEffect, useRef } from 'react';
import { pintarPoco, POCO_MS } from './alcapao';
import { variacoes } from './arte';
import { textura } from './visao';

/** Cada ponto do desenho ocupa isto na tela, em px. */
const AMPLIACAO = 3;

/** A queda pelo poço do alçapão, com a pedra do bioma. */
export function Poco({ bioma }: { bioma: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = tela.current;
    if (!canvas) return;
    canvas.width = Math.round(canvas.clientWidth / AMPLIACAO);
    canvas.height = Math.round(canvas.clientHeight / AMPLIACAO);
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const inicio = performance.now();
    let quadro = 0;
    const desenhar = (agora: number): void => {
      const t = parado ? 0.5 : Math.min(1, Math.max(0, (agora - inicio) / POCO_MS));
      const [parede, piso] = ['parede', 'chao'].map((nome) => textura(variacoes(`cenario/${bioma}/${nome}`).slice(0, 1)));
      pintarPoco(canvas, parede, piso, t);
      if (t < 1) quadro = requestAnimationFrame(desenhar);
    };
    quadro = requestAnimationFrame(desenhar);
    return () => cancelAnimationFrame(quadro);
  }, [bioma]);
  return <canvas ref={tela} className="pixel" />;
}
