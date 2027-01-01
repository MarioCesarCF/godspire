import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { biomaDoAndar } from '../engine/dados/biomas';
import { inimigosDoEvento, raioDaTocha } from '../engine/eventos';
import { aberta, assentos, ehFundo, ehLuta, eventosVisiveis, fogueira, passoDoGrupo, posicaoDe } from '../engine/exploracao';
import { distancia, escadaDe, indiceDe, pontoDe } from '../engine/mapa';
import type { ArmadilhaId, EstadoIncursao, Personagem, Ponto } from '../engine/types';
import { beiradaDoBuraco, olharDaDescida, olharDeQuemCaiu, pedacosDoPiso, tabuasNoBuraco } from './alcapao';
import { desenho, variacoes } from './arte';
import { variacaoDe } from './cenario';
import { alturasDoAndar, ceuDo, focosDeFora, fundoDo, type AlturaDoAndar } from './alturas';
import { objetosAltos } from './altos';
import { tocarDoLado } from './audio';
import { costelasDoAndar, enfeitesDasOutrasFaces, enfeitesDoAndar, naFace, objetosDoAcampamento, objetosDoAndar, objetosSuspensos, type Objeto } from './enfeites';
import { chamaDoJato, GOLPE_DA_ARMADILHA, marcasDeArmadilha, poeiraDoTeto, quedaDaPedra, RESTO_DOS_ESPINHOS, saidaDosEspinhos, type MarcaDeArmadilha } from './armadilhas';
import type { Sinal } from './Mapa';
import { gatilho } from './gatilhos';
import { colocar, type Malha } from './malhas';
import { marcaDoAndar } from './marcas';
import { QUADROS_DA_POEIRA, QUADROS_DO_FOGO, bocaDoJato, espinhos, labareda, modelo, noVaoDaPorta, pedraNaCorrente, poeira, temModelo, type Porte } from './modelos';
import { nicho as modeloDoNicho } from './nichos';
import { giroDe, ladoForaDaVista, type Lado } from './olhar';
import { aberturasDaPassagem, folhaDaPassagem, lugarDaFolha, molduraDaPassagem, paredeFurada } from './passagens';
import { desenhoDoInimigo, desenhosDoHeroi, flutua } from './Retrato';
import { LUZES, TEMAS, espalhar, focosDosNichos, focosDasParedes, meioDoNicho, praFora, temasDoAndar, vaoDoNicho, type Foco, type FocoNoAndar, type SalaComTema } from './temas';
import { acender, assentar, chaveDaFace, pintarVisao, textura, type Camera, type Cenario, type LuzParada, type Placa, type Solido } from './visao';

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
/** A chama da tocha: quanto a luz sobe e desce, e em que ritmos. Dois juntos não parecem um pisca-pisca. */
const CHAMA = { forca: 0.035, ritmosMs: [190, 470] } as const;
/** O clarão da fogueira: a cor, a força ao lado dela e até quantas casas chega. */
const CLARAO_DA_FOGUEIRA = { cor: [1.25, 0.78, 0.4], forca: 0.95, raio: 3.8, z: 0.25 } as const;
/** A fogueira oscila mais que a tocha. */
const FOGUEIRA = { forca: 0.13, ritmosMs: [130, 310] } as const;
const LABAREDA_MS = 150;
const POEIRA_MS = 90;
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

/** "#ffc46b" → a cor da tocha, clareada para não tingir demais a pedra, e com a tinta da marca do andar. */
function corDaLuz(elemento: Element, tinta: readonly [number, number, number]): [number, number, number] {
  const hex = getComputedStyle(elemento).getPropertyValue('--luz-centro').trim();
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return 0.4 + 0.6 * ((Number.isNaN(v) ? 255 : v) / 255);
  };
  return [canal(0) * tinta[0], canal(1) * tinta[1], canal(2) * tinta[2]];
}

function oscilar(agora: number, { forca, ritmosMs }: { forca: number; ritmosMs: readonly number[] }): number {
  const onda = ritmosMs.reduce((soma, ms) => soma + Math.sin(agora / ms), 0);
  return 1 + (forca * onda) / ritmosMs.length;
}

/** Altura de cada objeto em pé no meio da casa. */
const ALTURA: Record<string, number> = { bau: 0.42, reliquia: 0.5, aventureiro: 0.75 };
/** O baú de relíquia brilha um pouco no escuro. */
const BRILHO: Record<string, number> = { reliquia: 0.35 };

const labaredas = Array.from({ length: QUADROS_DO_FOGO }, (_, i) => labareda(i));
const poeiras = Array.from({ length: QUADROS_DA_POEIRA }, (_, i) => poeira(i));

/** A chama do jato, da parede para o meio da casa: a que distância dela, em casas. */
const CHAMAS_DO_JATO = [0.12, 0.33, 0.54, 0.75];
/** Até esta distância, o jato faz a tela redesenhar sem parar: a hora de passar tem de ser exata. */
const DISTANCIA_DO_JATO = 7;
const jatosAcesos = (cena: EstadoIncursao) =>
  marcasDeArmadilha(cena).filter((m) => m.qual === 'jato' && m.estado === 'ativa' && distancia(m.em, cena.posicao) <= DISTANCIA_DO_JATO);

/** A armadilha que acabou de disparar e quando. */
interface Golpe {
  evento: string;
  qual: ArmadilhaId;
  inicio: number;
  fim: number;
}

/** O alçapão que acabou de se abrir debaixo do grupo. */
export interface Queda {
  casas: Ponto[];
  inicio: number;
  /** Já tinha sido percebido: o piso não se parte, porque o buraco já estava lá. */
  aberto: boolean;
}

const casasDoAlcapao = (cena: EstadoIncursao, id: string): Ponto[] => marcasDeArmadilha(cena).filter((m) => m.id === id).map((m) => m.em);

/** As casas sem piso: as dos alçapões conhecidos e as do que se abriu agora. */
const buracosDoAndar = (cena: EstadoIncursao, queda: Queda | null): Set<number> =>
  new Set([...marcasDeArmadilha(cena).filter((m) => m.qual === 'alcapao').map((m) => m.em), ...(queda?.casas ?? [])].map((p) => indiceDe(cena.mapa.lado, p)));

/** O piso caindo pelo buraco. */
function pisoCaindo(cena: EstadoIncursao, pedra: Cenario['pedra'], queda: Queda | null, agora: number): Solido[] {
  if (!queda || queda.aberto) return [];
  return queda.casas.flatMap((p) => {
    const piso = pedra[indiceDe(cena.mapa.lado, p)];
    const [x, y] = [p.x + 0.5, p.y + 0.5];
    return piso ? [assentar(colocar(pedacosDoPiso(piso, agora - queda.inicio), { x, y }), x, y, 0)] : [];
  });
}

/** O que a armadilha tem no chão. A que ainda vale fica de frente para o grupo, em quartos de volta. */
function noChao(cena: EstadoIncursao, bioma: string, { id, em, qual, estado }: MarcaDeArmadilha): Malha {
  if (qual === 'jato') return modelo('grande', 'chao_queimado');
  if (qual === 'alcapao') {
    const casas = casasDoAlcapao(cena, id);
    return estado === 'ativa' ? beiradaDoBuraco(cena.mapa, em, casas) : tabuasNoBuraco(cena.mapa, em, casas);
  }
  const { objeto, sinal } = gatilho(bioma, qual, estado);
  const [dx, dy] = [cena.posicao.x - em.x, cena.posicao.y - em.y];
  const paraOGrupo = giroDe(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
  return [...sinal, ...(estado === 'ativa' && paraOGrupo > 0 ? colocar(objeto, { giro: (paraOGrupo * Math.PI) / 2 }) : objeto)];
}

/** O gatilho, os espinhos e a pedra de cada armadilha conhecida; a que disparou agora está no meio do golpe. */
function solidosDasArmadilhas(cena: EstadoIncursao, bioma: string, golpe: Golpe | null, agora: number): Solido[] {
  return marcasDeArmadilha(cena).flatMap((marca) => {
    const { em, qual, estado, parede } = marca;
    const [x, y] = [em.x + 0.5, em.y + 0.5];
    const ms = golpe?.evento === marca.id ? agora - golpe.inicio : Infinity;
    const solidos = [assentar(colocar(noChao(cena, bioma, marca), { x, y }), x, y, 0)];
    const [dx, dy] = parede ? [em.x - parede.x, em.y - parede.y] : [0, 0];
    if (qual === 'jato' && parede) {
      const boca = colocar(bocaDoJato(), { x: x - dx / 2, y: y - dy / 2, z: 0.4, giro: Math.atan2(dx, -dy), tombo: Math.PI / 2 });
      solidos.push(assentar(boca, x, y, 0));
    }
    if (qual === 'espinhos' && estado !== 'ativa') {
      const malha = espinhos(estado === 'quebrada' ? RESTO_DOS_ESPINHOS : saidaDosEspinhos(ms));
      // Deitados, com a base na face da parede e a ponta para o meio da casa.
      const noLugar = parede ? { x: x - dx / 2, y: y - dy / 2, z: 0.5, giro: Math.atan2(dx, -dy), tombo: Math.PI / 2 } : { x, y };
      solidos.push(assentar(colocar(malha, noLugar), x, y, 0));
    }
    if (qual === 'pedra') {
      const queda = estado === 'acionada' ? quedaDaPedra(ms) : 0;
      solidos.push(assentar(colocar(pedraNaCorrente(queda), { x, y }), x, y, 0.16 + 0.1 * queda));
    }
    return solidos;
  });
}

function placasDaCena(
  cena: EstadoIncursao,
  principal: Personagem,
  inimigos: Map<string, Deslize>,
  agora: number,
  hora: number,
  semAnimar: boolean,
): Placa[] {
  const placas: Placa[] = [];
  const por = (em: Ponto, camadas: string[], altura: number, extra: Partial<Placa> = {}, filtro?: string): void => {
    const t = textura(camadas, filtro);
    if (t) placas.push({ x: em.x + 0.5, y: em.y + 0.5, textura: t, altura, base: 0, brilhoMinimo: 0.12, ...extra });
  };
  const fogo = fogueira(cena);
  const chama = labaredas[semAnimar ? 0 : Math.floor(agora / LABAREDA_MS) % QUADROS_DO_FOGO];
  if (fogo && chama) {
    const { x, y } = fogo.posicao;
    placas.push({ x: x + 0.5, y: y + 0.5, textura: chama, altura: 0.56, base: 0.06, brilhoMinimo: 1, acesa: true });
  }
  for (const { em, dona, chamaDe } of jatosAcesos(cena)) {
    const tamanho = chamaDoJato(dona, hora);
    if (tamanho === 0 || !chamaDe) continue;
    CHAMAS_DO_JATO.forEach((longe, i) => {
      const fogo = labaredas[semAnimar ? 0 : (Math.floor(agora / (LABAREDA_MS / 2)) + i * 2) % QUADROS_DO_FOGO];
      const t = longe * tamanho - 0.5;
      const altura = (0.3 + 0.35 * longe) * tamanho;
      if (fogo) placas.push({ x: em.x + 0.5 + (em.x - chamaDe.x) * t, y: em.y + 0.5 + (em.y - chamaDe.y) * t, textura: fogo, altura, base: 0.44 - altura / 3, brilhoMinimo: 1, acesa: true });
    });
  }
  const po = poeiraDoTeto(cena);
  const graos = poeiras[semAnimar ? 0 : Math.floor(agora / POEIRA_MS) % QUADROS_DA_POEIRA];
  if (po && graos) placas.push({ x: po.x + 0.5, y: po.y + 0.5, textura: graos, altura: 1, base: 0, brilhoMinimo: 0.5 });
  for (const ev of eventosVisiveis(cena)) {
    if (!ehLuta(ev)) {
      const altura = ALTURA[ev.tipo];
      if (altura) por(ev.posicao, [desenho(`objetos/${ev.tipo}`)], altura, { sombra: true, ...(ev.tipo in BRILHO && { brilhoMinimo: BRILHO[ev.tipo] }) });
      continue;
    }
    const chave = inimigosDoEvento(cena, ev)[0];
    const [x, y] = inimigos.get(ev.id)?.em(agora) ?? [];
    if (x === undefined || y === undefined) continue;
    // Quem voa ou nada sobe e desce; os outros respiram sem tirar o pé do chão.
    const noAr = chave !== undefined && flutua(chave);
    const base = noAr ? 0.1 + (semAnimar ? 0 : Math.sin(agora / 420) * 0.03) : 0;
    const respiro = !noAr && !semAnimar && Math.floor(agora / 550) % 2 ? 0.02 : 0;
    por(
      { x, y },
      chave ? [desenhoDoInimigo(chave)] : desenhosDoHeroi(principal),
      (ev.tipo === 'boss' ? 0.95 : 0.8) + respiro,
      { base, brilhoMinimo: 0.3, sombra: true },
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
  /** A porta da escada já se abriu. */
  portaAberta: boolean;
  sinal?: Sinal | null;
  queda: Queda | null;
  /** O relógio do andar neste instante: é o ritmo dos jatos de fogo. */
  hora: () => number;
  /** As setas do teclado: 1 anda para a frente, -1 recua. `tocouAgora` é falso com a tecla segurada. */
  aoAndar?: (sentido: 1 | -1, tocouAgora: boolean) => void;
  /** 1 vira à direita, -1 à esquerda. */
  aoVirar?: (sentido: 1 | -1) => void;
}

export function PrimeiraPessoa({ cena, principal, giro, portaAberta, sinal, queda, hora, aoAndar, aoVirar }: Props) {
  const tela = useRef<HTMLCanvasElement>(null);
  const bioma = biomaDoAndar(cena.andar).id;
  const visiveis = eventosVisiveis(cena);
  const andantes = visiveis.filter(ehLuta);

  const achados = achadosDoCenario(cena);
  const enfeites = useMemo(
    () => {
      const [soltos, nasFaces] = [enfeitesDoAndar(cena, bioma), enfeitesDasOutrasFaces(cena, bioma)];
      const luzes = [...soltos.filter((e) => e.lugar === 'parede').map(({ em, nome }) => ({ em, nome, face: 2 })), ...nasFaces].filter((e) => e.nome in LUZES);
      const alturas = alturasDoAndar(cena, bioma);
      const objetos = [...objetosDoAndar(cena, bioma), ...objetosSuspensos(soltos, nasFaces, cena.mapa.lado, alturas), ...costelasDoAndar(cena, bioma), ...objetosAltos(cena, bioma, alturas)];
      return { soltos, nasFaces, luzes, alturas, temas: temasDoAndar(cena, bioma), objetos };
    },
    [cena.mapa, bioma],
  );
  const solida = useMemo(
    () => Array.from({ length: cena.mapa.lado ** 2 }, (_, i) => !aberta(cena, pontoDe(cena.mapa.lado, i))),
    [cena.mapa, achados],
  );

  const camera = useRef<{ andar: Deslize; girar: Deslize; mapa: unknown } | null>(null);
  const inimigos = useRef(new Map<string, Deslize>());
  const casaDeAntes = useRef(cena.posicao);
  if (camera.current?.mapa !== cena.mapa) {
    // Andar novo: aparece já no lugar, sem deslizar desde o andar de antes.
    const { x, y } = cena.posicao;
    camera.current = { andar: new Deslize([x, y]), girar: new Deslize([giro]), mapa: cena.mapa };
    inimigos.current.clear();
  }

  useEffect(() => {
    const semAnimar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const antes = casaDeAntes.current;
    casaDeAntes.current = cena.posicao;
    // Teletransporte: aparece já no lugar, sem atravessar as paredes.
    const saltou = Math.abs(cena.posicao.x - antes.x) + Math.abs(cena.posicao.y - antes.y) > 1;
    // Um pouco mais longo que o passo: o seguinte começa antes de este parar.
    camera.current?.andar.ir([cena.posicao.x, cena.posicao.y], semAnimar || saltou ? 0 : passoDoGrupo(cena) * 1.15);
    camera.current?.girar.ir([giro], semAnimar ? 0 : GIRO_MS);
    for (const ev of andantes) {
      const { x, y } = posicaoDe(cena, ev);
      const deslize = inimigos.current.get(ev.id);
      if (deslize) deslize.ir([x, y], semAnimar ? 0 : INIMIGO_MS);
      else inimigos.current.set(ev.id, new Deslize([x, y]));
    }
  }, [cena, giro]);

  const golpe = useRef<Golpe | null>(null);
  // Antes de pintar: a armadilha já consta como usada, e sem isto apareceria um quadro com o golpe terminado.
  useLayoutEffect(() => {
    if (sinal?.tipo !== 'armadilha' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const inicio = performance.now();
    golpe.current = { evento: sinal.evento, qual: sinal.qual, inicio, fim: inicio + GOLPE_DA_ARMADILHA[sinal.qual].fim };
  }, [sinal]);

  const { tinta } = useMemo(() => marcaDoAndar(cena, bioma), [cena.mapa, bioma]);
  /** O que o laço de desenho lê a cada quadro. */
  const agoraNaCena = useRef({ cena, principal, solida, enfeites, bioma, portaAberta, hora, tinta, queda });
  agoraNaCena.current = { cena, principal, solida, enfeites, bioma, portaAberta, hora, tinta, queda };

  useEffect(() => {
    const canvas = tela.current;
    if (!canvas) return;
    const medir = new ResizeObserver(() => {
      canvas.width = Math.round(canvas.clientWidth / AMPLIACAO);
      canvas.height = Math.round(canvas.clientHeight / AMPLIACAO);
      ultimo = 0;
    });
    const semAnimar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ultimo = 0;
    let quadro = 0;
    const desenhar = (agora: number): void => {
      quadro = requestAnimationFrame(desenhar);
      const c = camera.current;
      if (!c) return;
      const mexendo =
        agoraNaCena.current.queda !== null || (golpe.current !== null && ultimo < golpe.current.fim) || poeiraDoTeto(agoraNaCena.current.cena) !== undefined || jatosAcesos(agoraNaCena.current.cena).length > 0 ||
        c.andar.andando(ultimo) || c.girar.andando(ultimo) || [...inimigos.current.values()].some((d) => d.andando(ultimo));
      if (!mexendo && agora - ultimo < QUADRO_PARADO_MS) return;
      ultimo = agora;
      const atual = agoraNaCena.current;
      const [x = 0, y = 0] = c.andar.em(agora);
      const [g = 0] = c.girar.em(agora);
      const { queda } = atual;
      const batida = golpe.current;
      const olhar = queda
        ? olharDaDescida(agora - queda.inicio)
        : batida?.qual === 'alcapao' && agora < batida.fim
          ? olharDeQuemCaiu(agora - batida.inicio, GOLPE_DA_ARMADILHA.alcapao)
          : undefined;
      const lugar: Camera = { x: x + 0.5, y: y + 0.5, giro: g, ...olhar };
      const cenario = montarCenario(atual);
      const solidos = [...cenario.solidos, ...solidosDasArmadilhas(atual.cena, atual.bioma, golpe.current, agora), ...pisoCaindo(atual.cena, cenario.pedra, queda, agora)];
      pintarVisao(canvas, lugar, { ...cenario, solidos, buracos: buracosDoAndar(atual.cena, queda) }, placasDaCena(atual.cena, atual.principal, inimigos.current, agora, atual.hora(), semAnimar), {
        alcance: raioDaTocha(atual.cena) + PENUMBRA,
        cor: corDaLuz(canvas, atual.tinta),
        forca: semAnimar ? 1 : oscilar(agora, CHAMA),
        forcaDoFogo: semAnimar ? 1 : oscilar(agora, FOGUEIRA),
        tempo: semAnimar ? 0 : agora / 1000,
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
  /** Quem está perto, à vista ou não, e de que lado. */
  const perto = new Map<string, Lado | null>();
  for (const ev of andantes) {
    const onde = posicaoDe(cena, ev);
    if (distancia(onde, cena.posicao) > DISTANCIA_DO_ALERTA) continue;
    const lado = ladoForaDaVista(cena.posicao, giro, onde);
    perto.set(ev.id, lado);
    if (lado) alertas.add(lado);
  }

  // Quem chega perto sem ser visto rosna, do lado em que está. Virar de costas para quem já estava ali não conta.
  const jaPerto = useRef(new Set<string>());
  useEffect(() => {
    const chegou = [...perto].find(([id, lado]) => lado && !jaPerto.current.has(id));
    jaPerto.current = new Set(perto.keys());
    if (chegou?.[1]) tocarDoLado('rosnado', chegou[1]);
  }, [cena]);

  return (
    <div
      className={`mapa visao bioma-${bioma}`}
      style={{ '--passo': `${passoDoGrupo(cena)}ms` } as CSSProperties}
      role="application"
      aria-label="O caminho à frente. Setas para cima e para baixo andam; para os lados, viram."
      tabIndex={0}
      onKeyDown={(ev) => {
        const tecla = TECLAS[ev.key];
        if (!tecla) return;
        ev.preventDefault();
        if (tecla.andar) aoAndar?.(tecla.andar, !ev.repeat);
        else if (tecla.virar && !ev.repeat) aoVirar?.(tecla.virar);
      }}
    >
      <canvas ref={tela} className="pixel" />
      {[...alertas].map((lado) => (
        <div key={lado} className={`alerta alerta-${lado}`} />
      ))}
      {sinal && <div key={sinal.vez} className={`clarao-visao clarao-${sinal.tipo === 'armadilha' ? sinal.qual : sinal.tipo}`} />}
    </div>
  );
}

interface NaCena {
  cena: EstadoIncursao;
  solida: boolean[];
  enfeites: {
    soltos: ReturnType<typeof enfeitesDoAndar>;
    nasFaces: ReturnType<typeof enfeitesDasOutrasFaces>;
    luzes: { em: Ponto; face: number; nome: string }[];
    alturas: AlturaDoAndar;
    temas: SalaComTema[];
    objetos: Objeto[];
  };
  bioma: string;
  portaAberta: boolean;
}

/** Um pouco mais larga que o objeto. */
const RAIO_DA_SOMBRA: Record<Porte, number> = { grande: 0.27, pequeno: 0.2, parede: 0, teto: 0 };
/** O que o nicho tem dentro, com a luz da lava dele. */
function solidoDoNicho({ tema, nicho }: SalaComTema): Solido[] {
  if (!nicho) return [];
  const { x, y, giro } = meioDoNicho(nicho);
  const fora = praFora(nicho.face);
  const malha = () => modeloDoNicho(tema, nicho.casas.length, nicho.fundo, (nicho.casas[0]?.x ?? 0) + (nicho.casas[0]?.y ?? 0));
  const { cor, forca } = TEMAS[tema].luz;
  const dentro: Foco = { cor, forca: forca * 1.1, raio: nicho.fundo + 2, x: x - fora.x * nicho.fundo * 0.45, y: y - fora.y * nicho.fundo * 0.45, z: 0.05 };
  return [assentar(() => colocar(malha(), { x, y, giro }), x, y, 0, [dentro], Math.max(nicho.casas.length / 2, nicho.fundo))];
}

/**
 * O que o grupo já achou e muda o cenário. As listas de `cena` são outras a cada passo, mesmo com tudo igual: comparar por
 * elas refaria o andar inteiro a cada casa.
 */
const achadosDoCenario = ({ mapa, conhecidos }: EstadoIncursao): string =>
  mapa.eventos.filter((ev) => (ev.tipo === 'porta_secreta' || ev.tipo === 'descanso') && conhecidos.includes(ev.id)).map((ev) => ev.id).join();

let iluminado: { de: unknown[]; focos: FocoNoAndar[]; luzes: LuzParada | undefined } | null = null;

/** As luzes paradas não dependem das texturas: guardadas à parte, não se refazem enquanto elas carregam. */
function iluminacao(cena: EstadoIncursao, solida: boolean[], enfeites: NaCena['enfeites'], bioma: string) {
  const de = [cena.mapa, solida, achadosDoCenario(cena)];
  if (iluminado?.de.every((v, i) => v === de[i])) return iluminado;
  const fogo = fogueira(cena);
  const focos = [
    ...(fogo ? [espalhar(cena, { ...CLARAO_DA_FOGUEIRA, x: fogo.posicao.x + 0.5, y: fogo.posicao.y + 0.5 }, fogo.posicao)] : []),
    ...focosDosNichos(cena, enfeites.temas),
    ...focosDasParedes(cena, enfeites.luzes),
    ...focosDeFora(cena, bioma, enfeites.alturas),
  ];
  iluminado = { de, focos, luzes: acender(focos, cena.mapa.lado) };
  return iluminado;
}

let montado: { de: unknown[]; feito: Cenario } | null = null;

/** As texturas do andar. Refeito enquanto alguma ainda carrega e quando o andar muda. */
function montarCenario({ cena, solida, enfeites, bioma, portaAberta }: NaCena): Cenario {
  const de = [cena.mapa, solida, achadosDoCenario(cena), portaAberta];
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
  const tetos = variacoes(`cenario/${bioma}/teto`).map(pegar);
  const sobreposta: Cenario['sobreposta'] = [];
  const naParede: Cenario['naParede'] = new Map();
  const vaos: Cenario['vaos'] = new Map();
  const portas: Objeto[] = [];
  for (const { em, nome, lugar } of enfeites.soltos) {
    // Os que têm volume estão em `enfeites.objetos`.
    if (lugar === 'encosto' || lugar === 'teto' || temModelo(lugar === 'parede' ? 'parede' : 'pequeno', nome)) continue;
    const t = pegar(desenho(`enfeites/${nome}`));
    if (!t) continue;
    if (lugar === 'chao') sobreposta[indiceDe(lado, em)] = t;
    else if (lugar === 'parede') naParede.set(chaveDaFace(indiceDe(lado, em), 2), t);
  }
  for (const { em, face, nome } of enfeites.nasFaces) {
    if (temModelo('parede', nome)) continue;
    const t = pegar(desenho(`enfeites/${nome}`));
    if (t) naParede.set(chaveDaFace(indiceDe(lado, em), face), t);
  }
  const escada = escadaDe(cena.mapa);
  if (escada) {
    const { porta, pe } = escada;
    const face = giroDe({ x: pe.x - porta.x, y: pe.y - porta.y });
    // Sem parede livre num andar salvo antigo, a porta e o pé são a mesma casa: não há face onde pôr.
    if (face >= 0) {
      vaos.set(chaveDaFace(indiceDe(lado, porta), face), noVaoDaPorta);
      const nome = `${portaAberta ? 'porta_aberta' : 'porta_fechada'}_${bioma}`;
      portas.push({ porte: 'parede', nome, variacao: 0, ...naFace(porta, face), escala: 1 });
    }
  }
  for (const { id, tipo, posicao } of cena.mapa.eventos) {
    if (tipo !== 'porta_secreta' || !cena.conhecidos.includes(id)) continue;
    const muro = muros[variacaoDe(posicao)];
    for (const { face, folha } of aberturasDaPassagem(cena.mapa, posicao)) {
      const { x, y, giro } = naFace(posicao, face);
      const malha = [...(muro ? paredeFurada(muro, face) : []), ...molduraDaPassagem(bioma)];
      portas.push({ porte: 'parede', nome: 'passagem', variacao: 0, x, y, giro, escala: 1, malha });
      if (!folha) continue;
      const daFolha = lugarDaFolha(folha);
      const [c, s] = [Math.cos(giro), Math.sin(giro)];
      portas.push({
        porte: 'parede', nome: 'folha', variacao: 0, escala: 1, malha: folhaDaPassagem(bioma), soDeFrente: true,
        x: x + daFolha.x * c - daFolha.y * s, y: y + daFolha.x * s + daFolha.y * c, giro: giro + daFolha.giro,
      });
    }
  }
  for (const { nicho } of enfeites.temas) {
    nicho?.casas.forEach((casa, i) => vaos.set(chaveDaFace(indiceDe(lado, casa), nicho.face), vaoDoNicho(nicho, i)));
  }
  const fogo = fogueira(cena);
  const { focos, luzes } = iluminacao(cena, solida, enfeites, bioma);
  const doAcampamento = fogo ? objetosDoAcampamento(cena, fogo.posicao, assentos(cena, fogo)) : [];
  const feito: Cenario = {
    lado,
    solida,
    pedra: solida.map((parede, i) => (parede ? muros : pisos)[variacaoDe(pontoDe(lado, i))]),
    teto: solida.map((_, i) => tetos[variacaoDe(pontoDe(lado, i))]),
    alturas: enfeites.alturas,
    ceu: ceuDo(bioma),
    fundo: solida.map((_, i) => ehFundo(cena, pontoDe(lado, i))),
    oFundo: fundoDo(bioma),
    sobreposta,
    naParede,
    vaos,
    solidos: enfeites.temas.flatMap(solidoDoNicho).concat([...enfeites.objetos, ...portas, ...doAcampamento].map(({ porte, nome, variacao, x, y, z, giro, escala, malha, soDeFrente }) => {
      // Na divisa das duas casas, a luz que vale é a da casa da frente.
      const fora = porte === 'parede' ? 0.1 : 0;
      const casa = { x: Math.floor(x + Math.sin(giro) * fora), y: Math.floor(y - Math.cos(giro) * fora) };
      const solido = assentar(() => colocar(malha ?? modelo(porte, nome, variacao), { x, y, z, giro, escala }), x, y, malha ? 0 : RAIO_DA_SOMBRA[porte] * escala, focos.filter((f) => f.casas.has(indiceDe(lado, casa))));
      return Object.assign(solido, { noPiso: porte === 'grande' || porte === 'pequeno', ...(soDeFrente && { frente: [Math.sin(giro), -Math.cos(giro)] as const }) });
    })),
    luzes,
  };
  montado = falta ? null : { de, feito };
  return feito;
}
