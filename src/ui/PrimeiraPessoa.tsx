import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { ehLuta, eventosVisiveis, posicaoDe, transitavel } from '../engine/exploracao';
import { distancia, indiceDe, pontoDe } from '../engine/mapa';
import type { EstadoIncursao, Personagem, Ponto } from '../engine/types';
import { desenho, variacoes } from './arte';
import { variacaoDe } from './cenario';
import { enfeitesDoAndar } from './enfeites';
import { PASSO_MS } from './gesto';
import type { Sinal } from './Mapa';
import { ladoForaDaVista, type Lado } from './olhar';
import { desenhoDoInimigo, desenhosDoHeroi } from './Retrato';
import { pintarVisao, textura, type Camera, type Cenario, type Placa } from './visao';

/** Quanto leva virar um quarto de volta. */
export const GIRO_MS = 200;
/** O inimigo desliza de casa em casa, como no mapa de cima. */
const INIMIGO_MS = 300;
/** Cada ponto do desenho ocupa isto na tela, em px. */
const AMPLIACAO = 2;
/** A luz morre um pouco depois do raio da tocha: o corredor some no escuro, em vez de acabar numa linha. */
const PENUMBRA = 2.5;
/** Com nada se mexendo, só a respiração dos inimigos: poucos quadros por segundo, para poupar a bateria. */
const QUADRO_PARADO_MS = 160;
/** Inimigo fora da vista, até esta distância, acende a borda do lado dele. */
const DISTANCIA_DO_ALERTA = 4;
/** As cores do Reflexo, iguais às do mapa em estilo.css. */
const FILTRO_REFLEXO = 'grayscale(0.7) sepia(1) hue-rotate(215deg) saturate(2.2) brightness(0.8)';

/** Do lugar em que estava até o novo, sempre na mesma velocidade. */
class Deslize {
  private de: number[];
  private ate: number[];
  private inicio = 0;
  private duracao = 0;

  constructor(valor: number[]) {
    this.de = this.ate = valor;
  }

  ir(ate: number[], duracao: number): void {
    if (ate.every((v, i) => v === this.ate[i])) return;
    const agora = performance.now();
    this.de = this.em(agora);
    this.ate = ate;
    this.inicio = agora;
    this.duracao = duracao;
  }

  andando(agora: number): boolean {
    return agora < this.inicio + this.duracao;
  }

  em(agora: number): number[] {
    const t = this.duracao > 0 ? Math.min(1, Math.max(0, (agora - this.inicio) / this.duracao)) : 1;
    return this.ate.map((v, i) => (this.de[i] ?? v) * (1 - t) + v * t);
  }
}

/** "#ffc46b" → a cor da tocha, clareada para não tingir demais a pedra. */
function corDaLuz(elemento: Element): [number, number, number] {
  const hex = getComputedStyle(elemento).getPropertyValue('--luz-centro').trim();
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return 0.4 + 0.6 * ((Number.isNaN(v) ? 255 : v) / 255);
  };
  return [canal(0), canal(1), canal(2)];
}

/** Altura e lugar de cada objeto. A armadilha e a porta secreta não são figuras em pé no meio da casa. */
const ALTURA: Record<string, number> = { bau: 0.42, descanso: 0.6, aventureiro: 0.75, porta_secreta: 1 };

/** A fogueira tem luz própria: dá para ver de longe. */
const FOGO: Partial<Placa> = { brilhoMinimo: 0.8 };

function placasDaCena(
  cena: EstadoIncursao,
  principal: Personagem,
  inimigos: Map<string, Deslize>,
  agora: number,
): Placa[] {
  const placas: Placa[] = [];
  const por = (em: Ponto, camadas: string[], altura: number, extra: Partial<Placa> = {}, filtro?: string): void => {
    const t = textura(camadas, filtro);
    if (t) placas.push({ x: em.x + 0.5, y: em.y + 0.5, textura: t, altura, base: 0, brilhoMinimo: 0.12, ...extra });
  };
  const escada = cena.temChave ? cena.mapa.eventos.find((ev) => ev.tipo === 'boss') : undefined;
  if (escada) por(escada.posicao, [desenho('objetos/escada')], 0.9);
  for (const ev of eventosVisiveis(cena)) {
    if (!ehLuta(ev)) {
      const altura = ALTURA[ev.tipo];
      if (altura) por(ev.posicao, [desenho(`objetos/${ev.tipo}`)], altura, ev.tipo === 'descanso' ? FOGO : {});
      continue;
    }
    const chave = inimigosDoEvento(cena, ev)[0];
    const [x, y] = inimigos.get(ev.id)?.em(agora) ?? [];
    if (x === undefined || y === undefined) continue;
    const respiro = Math.floor(agora / 550) % 2 ? 0.02 : 0;
    por(
      { x, y },
      chave ? [desenhoDoInimigo(chave)] : desenhosDoHeroi(principal),
      ev.tipo === 'boss' ? 0.95 : 0.8,
      { base: respiro, brilhoMinimo: 0.3 },
      chave ? undefined : FILTRO_REFLEXO,
    );
  }
  return placas;
}

const TECLAS: Record<string, { andar?: 1 | -1; virar?: 1 | -1 } | undefined> = {
  ArrowUp: { andar: 1 },
  ArrowDown: { andar: -1 },
  ArrowLeft: { virar: -1 },
  ArrowRight: { virar: 1 },
};

interface Props {
  cena: EstadoIncursao;
  principal: Personagem;
  giro: number;
  /** Cenário da luta: sem os inimigos do mapa, que já estão nela, e sem controles. */
  naLuta?: boolean;
  sinal?: Sinal | null;
  /** As setas do teclado: 1 anda para a frente, -1 recua. */
  aoAndar?: (sentido: 1 | -1) => void;
  /** 1 vira à direita, -1 à esquerda. */
  aoVirar?: (sentido: 1 | -1) => void;
}

export function PrimeiraPessoa({ cena, principal, giro, naLuta = false, sinal, aoAndar, aoVirar }: Props) {
  const tela = useRef<HTMLCanvasElement>(null);
  const bioma = biomaDoAndar(cena.andar).id;
  const visiveis = eventosVisiveis(cena);
  const andantes = naLuta ? [] : visiveis.filter(ehLuta);

  const portas = visiveis.filter((ev) => ev.tipo === 'porta_secreta').map((ev) => ev.id).join();
  const enfeites = useMemo(() => enfeitesDoAndar(cena, bioma), [cena.mapa, bioma]);
  const solida = useMemo(
    () => Array.from({ length: cena.mapa.lado ** 2 }, (_, i) => !transitavel(cena, pontoDe(cena.mapa.lado, i))),
    [cena.mapa, portas, cena.resolvidos],
  );

  const camera = useRef<{ andar: Deslize; girar: Deslize; mapa: unknown } | null>(null);
  const inimigos = useRef(new Map<string, Deslize>());
  if (camera.current?.mapa !== cena.mapa) {
    // Andar novo: aparece já no lugar, sem deslizar desde o andar de antes.
    const { x, y } = cena.posicao;
    camera.current = { andar: new Deslize([x, y]), girar: new Deslize([giro]), mapa: cena.mapa };
    inimigos.current.clear();
  }

  useEffect(() => {
    const semAnimar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Um pouco mais longo que o passo: o seguinte começa antes de este parar.
    camera.current?.andar.ir([cena.posicao.x, cena.posicao.y], semAnimar ? 0 : PASSO_MS * 1.15);
    camera.current?.girar.ir([giro], semAnimar ? 0 : GIRO_MS);
    for (const ev of andantes) {
      const { x, y } = posicaoDe(cena, ev);
      const deslize = inimigos.current.get(ev.id);
      if (deslize) deslize.ir([x, y], semAnimar ? 0 : INIMIGO_MS);
      else inimigos.current.set(ev.id, new Deslize([x, y]));
    }
  }, [cena, giro]);

  /** O que o laço de desenho lê a cada quadro. */
  const agoraNaCena = useRef({ cena, principal, solida, enfeites, bioma });
  agoraNaCena.current = { cena, principal, solida, enfeites, bioma };

  useEffect(() => {
    const canvas = tela.current;
    if (!canvas) return;
    const medir = new ResizeObserver(() => {
      canvas.width = Math.round(canvas.clientWidth / AMPLIACAO);
      canvas.height = Math.round(canvas.clientHeight / AMPLIACAO);
      ultimo = 0;
    });
    let ultimo = 0;
    let quadro = 0;
    const desenhar = (agora: number): void => {
      quadro = requestAnimationFrame(desenhar);
      const c = camera.current;
      if (!c) return;
      const mexendo =
        c.andar.andando(ultimo) || c.girar.andando(ultimo) || [...inimigos.current.values()].some((d) => d.andando(ultimo));
      if (!mexendo && agora - ultimo < QUADRO_PARADO_MS) return;
      ultimo = agora;
      const atual = agoraNaCena.current;
      const [x = 0, y = 0] = c.andar.em(agora);
      const [g = 0] = c.girar.em(agora);
      const lugar: Camera = { x: x + 0.5, y: y + 0.5, giro: g };
      const { cenario, penduradas } = montarCenario(atual);
      pintarVisao(canvas, lugar, cenario, [...penduradas, ...placasDaCena(atual.cena, atual.principal, inimigos.current, agora)], {
        alcance: raioDaTocha(atual.cena) + PENUMBRA,
        cor: corDaLuz(canvas),
      });
    };
    medir.observe(canvas);
    quadro = requestAnimationFrame(desenhar);
    return () => {
      medir.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, []);

  const alertas = new Set<Lado>();
  for (const ev of andantes) {
    const onde = posicaoDe(cena, ev);
    const lado = distancia(onde, cena.posicao) <= DISTANCIA_DO_ALERTA && ladoForaDaVista(cena.posicao, giro, onde);
    if (lado) alertas.add(lado);
  }

  return (
    <div
      className={`mapa visao bioma-${bioma}`}
      style={{ '--passo': `${PASSO_MS}ms` } as CSSProperties}
      {...(naLuta
        ? { 'aria-hidden': true }
        : {
            role: 'application',
            'aria-label': 'O caminho à frente. Setas para cima e para baixo andam; para os lados, viram.',
            tabIndex: 0,
          })}
      onKeyDown={(ev) => {
        const tecla = TECLAS[ev.key];
        if (!tecla) return;
        ev.preventDefault();
        if (tecla.andar) aoAndar?.(tecla.andar);
        else if (tecla.virar && !ev.repeat) aoVirar?.(tecla.virar);
      }}
    >
      <canvas ref={tela} className="pixel" />
      {[...alertas].map((lado) => (
        <div key={lado} className={`alerta alerta-${lado}`} />
      ))}
      {sinal && <div key={sinal.vez} className={`clarao-visao clarao-${sinal.tipo}`} />}
    </div>
  );
}

interface NaCena {
  cena: EstadoIncursao;
  solida: boolean[];
  enfeites: ReturnType<typeof enfeitesDoAndar>;
  bioma: string;
}

let montado: { de: unknown[]; feito: { cenario: Cenario; penduradas: Placa[] } } | null = null;

/** As texturas do andar. Refeito enquanto alguma ainda carrega e quando o andar muda. */
function montarCenario({ cena, solida, enfeites, bioma }: NaCena): { cenario: Cenario; penduradas: Placa[] } {
  const de = [cena.mapa, solida, cena.conhecidos, cena.resolvidos];
  if (montado?.de.every((v, i) => v === de[i])) return montado.feito;
  const { lado } = cena.mapa;
  let falta = false;
  const pegar = (endereco: string) => {
    const t = textura([endereco]);
    if (!t) falta = true;
    return t;
  };
  const pisos = variacoes(`cenario/${bioma}/chao`).map(pegar);
  const muros = variacoes(`cenario/${bioma}/parede`).map(pegar);
  const sobreposta: Cenario['sobreposta'] = new Map();
  const penduradas: Placa[] = [];
  for (const { em, nome, lugar } of enfeites) {
    const t = pegar(desenho(`enfeites/${nome}`));
    if (!t) continue;
    if (lugar === 'chao' || lugar === 'parede') sobreposta.set(indiceDe(lado, em), t);
    // Encostado na parede do norte ou pendurado junto dela, para deixar o meio da casa livre.
    else if (lugar === 'encosto') penduradas.push({ x: em.x + 0.5, y: em.y + 0.2, textura: t, altura: 0.55, base: 0, brilhoMinimo: 0 });
    else if (lugar === 'teto') penduradas.push({ x: em.x + 0.5, y: em.y + 0.2, textura: t, altura: 0.5, base: 0.5, brilhoMinimo: 0 });
  }
  for (const ev of eventosVisiveis(cena)) {
    if (ev.tipo !== 'armadilha') continue;
    const t = pegar(desenho('objetos/armadilha'));
    if (t) sobreposta.set(indiceDe(lado, ev.posicao), t);
  }
  const feito = {
    cenario: {
      lado,
      solida,
      pedra: solida.map((parede, i) => (parede ? muros : pisos)[variacaoDe(pontoDe(lado, i))]),
      teto: muros[0],
      sobreposta,
    },
    penduradas,
  };
  montado = falta ? null : { de, feito };
  return feito;
}
