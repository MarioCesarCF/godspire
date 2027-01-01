import { useEffect, useMemo, useRef, useState } from 'react';
import { GRUPO } from '../engine/dados/balanceamento';
import { ANDAR_DO_TOPO, biomaDoAndar } from '../engine/dados/biomas';
import { RELIQUIAS } from '../engine/dados/reliquias';
import { atributosNaTorre, quemDesarma, raioDaTocha } from '../engine/eventos';
import { armadilhaEm, caminho, casasIluminadas, destinosDaBussola, destinosDoTeletransporte, eventosVisiveis, noAcampamento, passoDoGrupo, revelada, transitavel } from '../engine/exploracao';
import { efeitosDeArmadilha, podeDescansar, podePreparar } from '../engine/incursao';
import { proximoPasso } from '../engine/inimigos';
import { biomaDosInvasores } from '../engine/invasores';
import { agirNaTorre, voltarACidade } from '../engine/jogo';
import { casasDoEvento, escadaDe, indiceDe, mesmoPonto, ocupa, paredeDaArmadilha } from '../engine/mapa';
import type {
  AcaoIncursao,
  Acontecimento,
  ArmadilhaId,
  EstadoIncursao,
  EstadoJogo,
  MembroIncursao,
  Ponto,
  ReliquiaId,
  Visao,
} from '../engine/types';
import { DESCIDA_MS } from './alcapao';
import { GOLPE_DA_ARMADILHA } from './armadilhas';
import { desenho } from './arte';
import { tocar as tocarSom, useMusica } from './audio';
import { BotaoSom } from './BotaoSom';
import { Barra, Carta, Moldura } from './Carta';
import { CenarioDaLuta, lugarDaLuta } from './CenarioDaLuta';
import { Combate } from './Combate';
import { nomeDaPeca, nomeDoAndar } from './descricoes';
import { EfeitosAtivos } from './EfeitosAtivos';
import { AchouReliquia } from './Reliquia';
import { Folha } from './Folha';
import { Convite, Mochila, PrepararGrupo } from './FolhasDaTorre';
import { frenteDe, giroDe, giroInicial } from './olhar';
import { GIRO_MS, PrimeiraPessoa, type Queda } from './PrimeiraPessoa';
import { Setas } from './Setas';
import { Mapa, type Sinal } from './Mapa';
import { MapaInteiro, Minimapa } from './Minimapa';
import { AVISO_DA_ARMADILHA, avisoDeInvasao, narrar, sobreACacada } from './mensagens';
import { Retrato } from './Retrato';
import { sortearSemente } from './semente';
import { SOM_DO_GOLPE, sonsDosAcontecimentos, type NomeEfeito } from './sons';
import { viajar } from './transicao';
import { Vitoria } from './Vitoria';

const LINHAS_GUARDADAS = 30;
const DICA: Record<Visao, string> = {
  primeira_pessoa: 'Setas: para cima e para baixo andam; para os lados, viram.',
  de_cima: 'Toque nas setas embaixo para andar; segure para seguir andando.',
};

/** A luta e quem subiu de nível com o XP dela. */
type Luta = Extract<Acontecimento, { tipo: 'luta' }> & { niveis: { id: string; nivel: number }[] };

/** O sono do descanso: a tela fecha, fica escura e reabre. */
type Sono = 'dormindo' | 'acordando';
/** Fechando (0,8 s) e no escuro (1,5 s); depois, abrindo. */
const DORMIR_MS = 2300;
const ACORDAR_MS = 700;
/** Uma pisada a cada duas casas: uma por casa seriam 4 por segundo. */
const PISADA_MS = 400;
/** Com a aba escondida o relógio dos inimigos para; na volta, não passa mais que isto de uma vez. */
const MAIOR_ESPERA_MS = 1000;
/** O convite nasce onde estava o "Continuar" da luta: um segundo toque ali não pode responder por engano. */
const CONVITE_MS = 800;
/** Com a chave na mão, o grupo se vira para a porta da escada e só então ela se abre. */
const ABRIR_PORTA_MS = 700;

/** O XP só vem de luta vencida: cada `subiu_nivel` é da luta que veio antes dele. */
function lutasDe(as: Acontecimento[]): Luta[] {
  const lutas: Luta[] = [];
  for (const a of as) {
    if (a.tipo === 'luta') lutas.push({ ...a, niveis: [] });
    else if (a.tipo === 'subiu_nivel') lutas.at(-1)?.niveis.push({ id: a.id, nivel: a.nivel });
  }
  return lutas;
}

/** O que o motor já decidiu e ainda está sendo mostrado. */
interface EmCurso {
  /** Cada casa do caminho, com os inimigos como ficaram nela. */
  rota: { casa: Ponto; inimigos: EstadoIncursao['inimigos'] }[];
  lutas: Luta[];
  depois: EstadoIncursao;
  linhas: string[];
  perdas: string[];
  sons: NomeEfeito[];
  sinal: Sinal | null;
  reliquia: ReliquiaId | null;
  /** Anda sozinho pela Bússola: a câmera acompanha as curvas. */
  viagem: boolean;
  /** Descansou: o grupo dorme antes de ver o resultado. */
  sono: boolean;
}

/** A armadilha desarmada não anima: não pede reação. */
function sinalDe(as: Acontecimento[], vez: number): Sinal | null {
  const armadilha = as.find((a) => a.tipo === 'armadilha');
  if (armadilha) return { tipo: 'armadilha', evento: armadilha.evento.id, qual: armadilha.qual, danos: armadilha.danos, mana: armadilha.mana, vez };
  return as.some((a) => a.tipo === 'bau' || a.tipo === 'achou_reliquia') ? { tipo: 'bau', vez } : null;
}

/** O que não para quem segura a seta. Armadilha à vista também não: desarmar já é uma escolha. */
const SEM_PARAR: Acontecimento['tipo'][] = ['andou', 'revelou', 'armadilha_desarmada'];
const interrompe = (a: Acontecimento): boolean => !SEM_PARAR.includes(a.tipo);

/** Os invasores estão no andar e ainda não foram vencidos. */
const cacando = (e: EstadoIncursao): boolean =>
  e.mapa.eventos.some((ev) => ev.tipo === 'invasores' && !e.resolvidos.includes(ev.id));

/** A tocha anda junto: revela em volta da nova posição. Os inimigos também deram seu passo. */
function darPasso(cena: EstadoIncursao, { casa, inimigos }: EmCurso['rota'][number]): EstadoIncursao {
  const nova = { ...cena, posicao: casa, inimigos, reveladas: [...cena.reveladas] };
  for (const p of casasIluminadas(nova, raioDaTocha(nova))) {
    nova.reveladas[indiceDe(nova.mapa.lado, p)] = true;
  }
  return nova;
}

interface Props {
  jogo: EstadoJogo;
  aoMudar: (jogo: EstadoJogo) => void;
}

const TITULO_DO_FIM: Record<Exclude<EstadoIncursao['situacao'], 'explorando'> | 'conquista', string> = {
  derrotado: 'O grupo caiu',
  saiu: 'De volta à cidade',
  venceu: 'O topo da torre',
  conquista: 'A torre conquistada',
};

export function Torre({ jogo, aoMudar }: Props) {
  const atual = jogo.incursao;
  if (!atual) throw new Error('Torre sem incursão');
  const deCima = jogo.visao === 'de_cima';
  const dica = DICA[jogo.visao];
  // O jogo já está salvo no estado final; a cena o alcança conforme a animação anda.
  const [cena, setCena] = useState(atual);
  /** O jogo de agora, com os passos dos inimigos que o relógio deu e ainda não foram gravados. */
  const vivo = useRef(jogo);
  /**
   * O relógio do andar, que move os jatos de fogo. Com `desde`, corre; o que passou e o motor ainda não sabe entra
   * antes da próxima ação: senão o jogador passaria por um jato apagado na tela e aceso no motor.
   */
  const relogioDoAndar = useRef<{ valor: number; desde: number | null }>({ valor: atual.relogio, desde: null });
  const hora = (): number => {
    const { valor, desde } = relogioDoAndar.current;
    return valor + (desde === null ? 0 : performance.now() - desde);
  };
  const acertarRelogio = (valor: number, correndo: boolean): void => {
    relogioDoAndar.current = { valor, desde: correndo ? performance.now() : null };
  };
  /** O tempo que correu na tela e o motor ainda não contou. */
  const tempoAtrasado = (): number => Math.min(hora() - (vivo.current.incursao?.relogio ?? 0), MAIOR_ESPERA_MS);
  const [emCurso, setEmCurso] = useState<EmCurso | null>(null);
  const [linhas, setLinhas] = useState<string[]>([
    nomeDoAndar(atual.andar),
    dica,
    ...(cacando(atual) ? [avisoDeInvasao(biomaDosInvasores(atual.andar))] : []),
  ]);
  const [perdas, setPerdas] = useState<string[]>([]);
  const [sinal, setSinal] = useState<Sinal | null>(null);
  const [sono, setSono] = useState<Sono | null>(null);
  /** Onde o "z z z" sobe: no meio da visão. */
  const [cabeceira, setCabeceira] = useState<{ left: number; top: number } | null>(null);
  const [velocidade, setVelocidade] = useState(1);
  const [mochila, setMochila] = useState(false);
  /** A tela de preparar o grupo, no descanso já usado. */
  const [preparando, setPreparando] = useState(false);
  /** A folha com as linhas guardadas do log. */
  const [historico, setHistorico] = useState(false);
  /** Armadilha no caminho, esperando "Ficar | Desarmar armadilha". */
  const [perigo, setPerigo] = useState<{ evento: string; qual: ArmadilhaId } | null>(null);
  /** O passo da seta segurada, no mapa ou em relação ao olhar: na primeira pessoa, `y` -1 é para a frente. */
  const [rumo, setRumo] = useState<Ponto | null>(null);
  /** Para onde o grupo olha, em quartos de volta. Só da tela: nenhuma regra depende disso. */
  const [giro, setGiro] = useState(() => giroInicial(atual));
  /** A chave acabou de sair do guardião e a porta ainda está fechada. */
  const [destravando, setDestravando] = useState(false);
  /** O andar em que o jogador já fechou o aviso da caçada. Reabrir o jogo no meio dela avisa de novo. */
  const [avisado, setAvisado] = useState<EstadoIncursao['mapa'] | null>(null);
  /** O alçapão se abriu, e o grupo ainda está no andar de cima. */
  const [queda, setQueda] = useState<Queda | null>(null);
  /** O golpe da armadilha: vindo, a vida ainda é a de antes; até acabar, o grupo fica parado. */
  const [golpe, setGolpe] = useState<{ qual: ArmadilhaId; vindo: boolean; giroAntes: number } | null>(null);
  /** Um toque dado no meio de um giro ou de um passo, para valer assim que ele acabar. */
  const pedido = useRef<Ponto | null>(null);
  /** Conta os giros; enquanto a câmera vira, o grupo não anda. */
  const [virando, setVirando] = useState(0);
  const mapaDoGiro = useRef(atual.mapa);
  /** O mapa do andar inteiro, no lugar da visão. */
  const [mapaAberto, setMapaAberto] = useState(false);
  /** Quando soou a última pisada. */
  const ultimaPisada = useRef(0);
  /** Quando o passo atual termina. */
  const fimDoPasso = useRef(0);
  const narracao = useRef<HTMLOListElement>(null);

  /** A relíquia que acabou de sair do baú: a folha dela trava a tela. */
  const [achada, setAchada] = useState<ReliquiaId | null>(null);
  /** As desta incursão, para citar na volta. */
  const [achadas, setAchadas] = useState<ReliquiaId[]>([]);
  /** Trava a tela e o relógio dos inimigos até o jogador fechar: a vantagem que eles dão só conta depois. */
  const avisoDaCacada = !emCurso && !sono && !golpe && cena.situacao === 'explorando' && cacando(cena) && avisado !== cena.mapa;
  const cacada = sobreACacada(cena);

  const virar = (sentido: number): void => {
    if (avisoDaCacada || achada || sono || golpe || mapaAberto) return;
    pedido.current = null;
    setGiro((antes) => antes + sentido);
    setVirando((n) => n + 1);
  };
  const segurar = (novo: Ponto): void => {
    if (!deCima && novo.x !== 0) {
      setRumo(null);
      virar(novo.x);
    } else {
      pedido.current = novo;
      setRumo(novo);
    }
  };
  const soltar = (): void => setRumo(null);
  /** Quem segura a seta só volta a andar tocando de novo ou passando por outra seta. */
  const pararDeAndar = (): void => {
    pedido.current = null;
    setRumo(null);
  };

  const agir = (acao: AcaoIncursao, viagem = false): void => {
    // Beber deixa a mochila aberta: dá para usar outra poção em seguida.
    if (acao.tipo !== 'usar_pocao' && acao.tipo !== 'usar_elixir') setMochila(false);
    setPerigo(null);
    setSinal(null);
    // Enquanto o tempo atrasado passava, algo alcançou o grupo: vale isso, e não a ação.
    if (relogioDoAndar.current.desde !== null && tempoAtrasado() >= 1 && esperar(tempoAtrasado())) return;
    mostrar(agirNaTorre(vivo.current, acao), acao, viagem);
  };

  /** Grava o que o motor decidiu e começa a mostrar. */
  const mostrar = (passo: ReturnType<typeof agirNaTorre>, acao: AcaoIncursao, viagem = false): void => {
    const depois = passo.jogo.incursao;
    if (!depois) return;
    if (passo.acontecimentos.some(interrompe)) pararDeAndar();
    vivo.current = passo.jogo;
    aoMudar(passo.jogo);
    const contar = (as: Acontecimento[]): string[] => as.flatMap((a) => narrar(a, depois) ?? []);
    setEmCurso({
      rota: passo.acontecimentos.flatMap((a) =>
        a.tipo === 'andou' ? a.caminho.map((casa, i) => ({ casa, inimigos: a.inimigos[i] ?? depois.inimigos })) : [],
      ),
      lutas: lutasDe(passo.acontecimentos),
      depois,
      linhas: contar(passo.acontecimentos),
      perdas: contar(passo.acontecimentos.filter((a) => a.tipo === 'perdeu_xp' || a.tipo === 'perdeu_espolio')),
      sons: sonsDosAcontecimentos(passo.acontecimentos),
      sinal: sinalDe(passo.acontecimentos, Date.now()),
      reliquia: passo.acontecimentos.find((a) => a.tipo === 'achou_reliquia')?.reliquia ?? null,
      sono: acao.tipo === 'descansar',
      viagem,
    });
  };

  /**
   * O relógio dos inimigos com o grupo parado. Só passos não gravam: a próxima ação do jogador grava junto. Quem
   * encosta no grupo começa a luta como qualquer ação. Devolve se algo aconteceu.
   */
  const esperar = (ms: number): boolean => {
    const acao: AcaoIncursao = { tipo: 'esperar', ms };
    const passo = agirNaTorre(vivo.current, acao);
    const depois = passo.jogo.incursao;
    if (!depois) return false;
    acertarRelogio(depois.relogio, relogioDoAndar.current.desde !== null);
    if (passo.acontecimentos.some(interrompe)) {
      setPerigo(null);
      setMapaAberto(false);
      mostrar(passo, acao);
      return true;
    }
    vivo.current = passo.jogo;
    setCena(depois);
    const linhas = passo.acontecimentos.flatMap((a) => narrar(a, depois) ?? []);
    if (linhas.length > 0) setLinhas((antes) => [...antes, ...linhas].slice(-LINHAS_GUARDADAS));
    return false;
  };

  /** Vira para esta casa, pelo lado mais curto. */
  const olharPara = (alvo: Ponto): void => {
    const [dx, dy] = [alvo.x - cena.posicao.x, alvo.y - cena.posicao.y];
    if (dx === 0 && dy === 0) return;
    const novo = giroDe(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
    setGiro((antes) => antes + ((((novo - antes + 1) % 4) + 4) % 4) - 1);
  };

  /** O que a relíquia equipada deixa escolher no mapa aberto. */
  const doMapa = cena.reliquia === 'pedra_eco' || cena.reliquia === 'bussola' ? cena.reliquia : null;
  const destinosDe = doMapa === 'bussola' ? destinosDaBussola : destinosDoTeletransporte;
  const destinos = useMemo(() => (mapaAberto && doMapa ? destinosDe(cena) : []), [cena, mapaAberto, doMapa]);
  const [tocado, setTocado] = useState<Ponto | null>(null);
  /** Um inimigo que ocupa a casa, ou fecha o caminho até ela, tira a marca. */
  const marcado = tocado && (destinos.find((p) => mesmoPonto(p, tocado)) ?? null);
  const irAoMarcado = (): void => {
    if (!marcado || !doMapa) return;
    setTocado(null);
    if (tempoAtrasado() >= 1 && esperar(tempoAtrasado())) return;
    const agora = vivo.current.incursao;
    // O tempo que faltava contar pode ter posto um inimigo no caminho: o mapa segue aberto, para escolher outra casa.
    if (!agora || !destinosDe(agora).some((p) => mesmoPonto(p, marcado))) return;
    setMapaAberto(false);
    if (doMapa === 'bussola') {
      agir({ tipo: 'mover', destino: marcado }, true);
      return;
    }
    agir({ tipo: 'teletransportar', destino: marcado });
    const depois = vivo.current.incursao;
    if (depois?.mapa === cena.mapa) setGiro(giroInicial(depois));
  };

  const concluir = (feito: EmCurso): void => {
    // Caiu por um alçapão: a vista entra no buraco, e o andar de baixo aparece por trás da cena do poço.
    if (feito.depois.andar >= cena.andar) {
      chegar(feito);
      return;
    }
    const { andar } = feito.depois;
    const cair = (): void => viajar({ tipo: 'queda', legenda: `Andar ${andar}`, bioma: biomaDoAndar(andar).id }, () => chegar(feito));
    tocarSom(...feito.sons);
    const evento = feito.sinal?.tipo === 'armadilha' ? feito.sinal.evento : undefined;
    const alcapao = cena.mapa.eventos.find((ev) => ev.id === evento);
    if (!alcapao || deCima || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cair();
      return;
    }
    setQueda({ casas: casasDoEvento(alcapao), inicio: performance.now(), aberto: cena.conhecidos.includes(alcapao.id) });
    setTimeout(cair, DESCIDA_MS);
  };
  const chegar = (feito: EmCurso): void => {
    acertarRelogio(feito.depois.mapa === cena.mapa ? Math.max(hora(), feito.depois.relogio) : feito.depois.relogio, false);
    const escada = feito.depois.temChave && !cena.temChave ? escadaDe(feito.depois.mapa) : undefined;
    if (escada) {
      olharPara(escada.porta);
      setDestravando(true);
    }
    if (feito.sinal?.tipo === 'armadilha') {
      const { evento, qual } = feito.sinal;
      const armadilha = feito.depois.mapa.eventos.find((ev) => ev.id === evento);
      // Na passagem larga, olha para a parede mais perto de onde pisou.
      const onde = armadilha && (ocupa(armadilha, feito.depois.posicao) ? feito.depois.posicao : armadilha.posicao);
      const parede = qual === 'espinhos' && onde && (paredeDaArmadilha(feito.depois.mapa, onde) ?? paredeDaArmadilha(feito.depois.mapa, armadilha.posicao));
      setGolpe({ qual, vindo: true, giroAntes: feito.depois.mapa === cena.mapa ? giro : giroInicial(feito.depois) });
      if (parede) olharPara(parede);
    }
    setCena(feito.depois);
    setLinhas((antes) => [...antes, ...feito.linhas].slice(-LINHAS_GUARDADAS));
    setPerdas(feito.perdas);
    setQueda(null);
    // No sono, a cantiga já tocou ao fechar os olhos; na queda, o estalo, ao se abrir o piso.
    if (!feito.sono && feito.depois.andar >= cena.andar) tocarSom(...feito.sons);
    setSinal(feito.sinal);
    if (feito.reliquia) {
      setAchada(feito.reliquia);
      setAchadas([...achadas, feito.reliquia]);
    }
    setEmCurso(null);
  };
  const acordar = (): void => {
    if (emCurso) concluir(emCurso);
    setSono('acordando');
  };

  useEffect(() => {
    if (!emCurso) return;
    const [casa, ...rota] = emCurso.rota;
    if (casa) {
      if (relogioDoAndar.current.desde === null) acertarRelogio(hora(), true);
      if (emCurso.viagem && !deCima) olharPara(casa.casa);
      // Anda já e espera depois: o gesto responde na hora e a direção seguinte só é lida na chegada.
      setCena((antes) => darPasso(antes, casa));
      // Num aparelho lento o passo começa atrasado: o atraso sai da espera, para não virar parada.
      const agora = performance.now();
      if (agora - ultimaPisada.current > PISADA_MS) {
        ultimaPisada.current = agora;
        tocarSom('passo');
      }
      const atraso = agora - fimDoPasso.current;
      const passo = passoDoGrupo(cena);
      fimDoPasso.current = (atraso < passo ? fimDoPasso.current : agora) + passo;
      const relogio = setTimeout(() => setEmCurso({ ...emCurso, rota }), fimDoPasso.current - agora);
      return () => clearTimeout(relogio);
    }
    acertarRelogio(hora(), false);
    if (emCurso.lutas.length > 0) return;
    if (emCurso.sono) {
      const vista = document.querySelector('.torre .mapa')?.getBoundingClientRect();
      setCabeceira(vista ? { left: vista.left + vista.width / 2, top: vista.top + vista.height / 2 } : null);
      tocarSom(...emCurso.sons);
      setSono('dormindo');
      return;
    }
    concluir(emCurso);
  }, [emCurso]);

  // Dormindo, acorda sozinho; acordando, a tela termina de abrir.
  useEffect(() => {
    if (!sono) return;
    const relogio = setTimeout(sono === 'dormindo' ? acordar : () => setSono(null), sono === 'dormindo' ? DORMIR_MS : ACORDAR_MS);
    return () => clearTimeout(relogio);
  }, [sono, emCurso]);

  useEffect(() => {
    narracao.current?.scrollTo({ top: narracao.current.scrollHeight });
  }, [linhas, historico]);

  const tocar = (destino: Ponto): void => {
    if (emCurso || sono || golpe || cena.situacao !== 'explorando' || mesmoPonto(destino, cena.posicao)) return;
    const armadilha = armadilhaEm(cena, destino);
    if (armadilha) {
      pararDeAndar();
      setPerigo({ evento: armadilha.id, qual: armadilha.armadilha ?? 'espinhos' });
      return;
    }
    // Inimigo não pergunta: encostar já é a luta.
    if (!revelada(cena, destino) || !caminho(cena, destino)) {
      setLinhas((antes) => (antes.at(-1) === dica ? antes : [...antes, dica]));
      return;
    }
    agir({ tipo: 'mover', destino });
  };

  /** Uma casa na direção da seta; na primeira pessoa, para a frente ou para trás, sem deixar de olhar para onde olha. */
  const andar = (seta: Ponto, tocouAgora = pedido.current !== null): void => {
    if (avisoDaCacada || achada || emCurso || sono || golpe || virando || mapaAberto || mochila || cena.convite) return;
    pedido.current = null;
    const frente = frenteDe(giro);
    const passo = deCima ? seta : { x: frente.x * -seta.y, y: frente.y * -seta.y };
    const destino = { x: cena.posicao.x + passo.x, y: cena.posicao.y + passo.y };
    if (!revelada(cena, destino) || !transitavel(cena, destino)) {
      // Segurar a seta contra a parede esbarra uma vez só.
      if (tocouAgora) tocarSom('esbarrao');
      return;
    }
    setPerigo(null);
    tocar(destino);
  };

  // Com a seta segurada, o grupo dá um passo de cada vez: dá para trocar de seta no meio. Andar com uma armadilha
  // na faixa é o "ficar aqui": o aviso sai, e voltar na direção dele o mostra de novo.
  useEffect(() => {
    const seta = rumo ?? pedido.current;
    if (seta) andar(seta);
  }, [rumo, emCurso, sono, golpe, cena, mochila, giro, virando, mapaAberto, achada]);

  useEffect(() => {
    if (!virando) return;
    const relogio = setTimeout(() => setVirando(0), GIRO_MS);
    return () => clearTimeout(relogio);
  }, [virando]);

  useEffect(() => {
    if (!destravando) return;
    const relogio = setTimeout(() => setDestravando(false), ABRIR_PORTA_MS);
    return () => clearTimeout(relogio);
  }, [destravando]);

  useEffect(() => {
    if (!golpe) return;
    const { impacto, fim } = GOLPE_DA_ARMADILHA[golpe.qual];
    const relogio = setTimeout(() => {
      if (golpe.vindo) {
        tocarSom(SOM_DO_GOLPE[golpe.qual]);
        setGolpe({ ...golpe, vindo: false });
      } else {
        // Depois dos espinhos, o grupo volta a olhar para onde ia.
        setGiro(golpe.giroAntes);
        setGolpe(null);
      }
    }, golpe.vindo ? impacto : fim - impacto);
    return () => clearTimeout(relogio);
  }, [golpe]);

  // Andar novo: o grupo chega olhando para onde dá para andar.
  useEffect(() => {
    if (mapaDoGiro.current === cena.mapa) return;
    mapaDoGiro.current = cena.mapa;
    setGiro(giroInicial(cena));
  }, [cena.mapa]);

  const [luta, ...outrasLutas] = emCurso?.rota.length === 0 ? emCurso.lutas : [];
  // No sono, a música da torre baixa e depois volta de onde parou.
  useMusica(luta ? undefined : sono === 'dormindo' ? null : cacando(cena) ? 'cacada' : 'torre');
  const parado = !emCurso && !sono && !golpe;

  const convite = parado && !achada ? cena.convite : null;
  const [podeResponder, setPodeResponder] = useState(false);
  useEffect(() => {
    if (!convite) return;
    const relogio = setTimeout(() => setPodeResponder(true), CONVITE_MS);
    return () => {
      clearTimeout(relogio);
      setPodeResponder(false);
    };
  }, [convite]);

  // Os inimigos andam sozinhos com o grupo parado; com uma folha aberta, o tempo para.
  const relogioAndando = parado && !avisoDaCacada && !achada && !mochila && !preparando && !historico && !cena.convite && cena.situacao === 'explorando';
  useEffect(() => {
    const incursao = vivo.current.incursao;
    if (!relogioAndando || !incursao) return;
    acertarRelogio(hora(), true);
    // Com um jato à vista, o motor nunca fica muito atrás da tela.
    const jato = eventosVisiveis(incursao).some((ev) => ev.armadilha === 'jato');
    const falta = Math.min(proximoPasso(incursao) ?? Infinity, jato ? MAIOR_ESPERA_MS : Infinity);
    const relogio = Number.isFinite(falta)
      ? setTimeout(() => esperar(tempoAtrasado()), Math.max(falta - tempoAtrasado(), 16))
      : undefined;
    return () => {
      clearTimeout(relogio);
      acertarRelogio(hora(), false);
    };
  }, [relogioAndando, cena]);

  const cabecalho = (
    <header>
      <h1>Andar {cena.andar}</h1>
      {cena.temChave && <img className="chave pixel" src={desenho('itens/chave')} alt="Com a chave" width={32} height={32} />}
      {cacando(cena) && <p className="perseguido">Caçados</p>}
      <p className="ouro">{cena.inventario.ouro} de ouro</p>
      <button className="botao-icone" aria-label="Mochila" onClick={() => setMochila(true)} disabled={!parado}>
        <img className="pixel" src={desenho('itens/mochila')} alt="" width={32} height={32} />
      </button>
      <BotaoSom />
    </header>
  );

  const principal = cena.grupo.find((m) => m.personagem.id === cena.idPrincipal)?.personagem;
  if (!principal) throw new Error('Grupo sem o principal');

  // A luta tem cenário próprio, conforme o lugar do encontro; os controles dela ficam na faixa.
  if (emCurso && luta) {
    return (
      <main className="tela torre">
        {cabecalho}
        <Combate
          key={luta.evento.id}
          resultado={luta.resultado}
          surpresa={luta.surpresa}
          chefe={luta.evento.tipo === 'boss' || luta.evento.tipo === 'invasores'}
          grupo={cena.grupo.map((m) => m.personagem)}
          fundo={<CenarioDaLuta bioma={biomaDoAndar(cena.andar).id} lugar={lugarDaLuta(cena, luta.evento)} />}
          niveis={luta.niveis}
          ladosViram={!deCima}
          velocidade={velocidade}
          aoMudarVelocidade={setVelocidade}
          // Depois da última, direto ao resultado: voltar ao mapa antes dele mostraria a vida de antes da luta.
          aoTerminar={() => (outrasLutas.length > 0 ? setEmCurso({ ...emCurso, lutas: outrasLutas }) : concluir(emCurso))}
        />
      </main>
    );
  }

  if (preparando && podePreparar(cena)) {
    return <PrepararGrupo cena={cena} aoAgir={agir} aoFechar={() => setPreparando(false)} />;
  }

  const portaAberta = cena.temChave && !destravando;
  const escada = escadaDe(cena.mapa);
  const podeSubir = portaAberta && escada !== undefined && mesmoPonto(escada.pe, cena.posicao);
  const cartas = (
    <>
      {sinal?.tipo === 'armadilha' && sinal.qual === 'veneno' && <div key={sinal.vez} className="fumaca" />}
      <ul className={sono === 'acordando' ? 'cantos acordando' : 'cantos'}>
        {cena.grupo.map((m, i) => (
          <Membro key={m.personagem.id} m={m} canto={i} cena={cena} sinal={sinal} vindo={golpe?.vindo ?? false} />
        ))}
      </ul>
    </>
  );
  const descansar = (): void => {
    const fogo = noAcampamento(cena)?.posicao;
    // Sentado na pedra, o grupo olha para o fogo.
    if (fogo) olharPara(fogo);
    agir({ tipo: 'descansar' });
  };
  // O convite cabe na faixa; com o grupo cheio, escolher quem sai pede a folha.
  const conviteNaFaixa = cena.grupo.length < GRUPO.maximo ? convite : null;

  return (
    <main className="tela torre">
      {cabecalho}

      <div className="vista">
        {mapaAberto ? (
          <>
            <MapaInteiro cena={cena} giro={giro} escolha={doMapa ? { destinos, marcado, aoMarcar: setTocado } : undefined} />
            <div className="pe-do-mapa">
              {doMapa && (
                <button className="principal" disabled={!marcado} onClick={irAoMarcado}>
                  {doMapa === 'pedra_eco' && cena.reliquiaUsada
                    ? 'Já usada neste andar'
                    : !marcado
                      ? 'Toque no destino'
                      : doMapa === 'bussola'
                        ? 'Ir até lá'
                        : 'Teletransportar'}
                </button>
              )}
              <button autoFocus onClick={() => setMapaAberto(false)}>
                Fechar o mapa
              </button>
            </div>
          </>
        ) : deCima ? (
          <>
            <Mapa cena={cena} principal={principal} portaAberta={portaAberta} sinal={sinal} hora={hora} aoAndar={tocar} />
            {cartas}
          </>
        ) : (
          <>
            <PrimeiraPessoa cena={cena} principal={principal} giro={giro} portaAberta={portaAberta} sinal={sinal} queda={queda} hora={hora} aoAndar={(sentido, tocouAgora) => andar({ x: 0, y: -sentido }, tocouAgora)} aoVirar={virar} />
            <Minimapa cena={cena} giro={giro} aoAbrir={() => {
                if (!parado) return;
                // A visão some enquanto o mapa está aberto: sem isto, o golpe se repetiria na volta.
                setSinal(null);
                setTocado(null);
                setMapaAberto(true);
              }} />
            {cartas}
          </>
        )}
        {/* Só a última linha, por cima do mapa; tocar abre as outras. */}
        <button className="ultima-linha" aria-label="Ver os acontecimentos" onClick={() => setHistorico(true)}>
          <span aria-live="polite">{linhas.at(-1)}</span>
        </button>
      </div>

      <footer className="comando">
        {/* Com o mapa aberto, só se olha: as setas apagam. */}
        <Setas ladosViram={!deCima} aoSegurar={mapaAberto ? undefined : segurar} aoSoltar={soltar} />
        <div className="acao">
          {perigo ? (
            <PerigoNaFaixa
              qual={perigo.qual}
              cena={cena}
              aoFicar={() => setPerigo(null)}
              aoDesarmar={() => agir({ tipo: 'desarmar', evento: perigo.evento })}
            />
          ) : conviteNaFaixa ? (
            <>
              <Carta p={conviteNaFaixa} />
              <div className="lado-a-lado">
                <button disabled={!podeResponder} onClick={() => agir({ tipo: 'responder_convite', aceitar: false })}>
                  Recusar
                </button>
                <button
                  className="principal"
                  disabled={!podeResponder}
                  onClick={() => agir({ tipo: 'responder_convite', aceitar: true })}
                >
                  Aceitar
                </button>
              </div>
            </>
          ) : null}
          {!perigo && podeDescansar(cena) && (
            <button className="principal" disabled={!parado} onClick={descansar}>
              Descansar
            </button>
          )}
          {!perigo && parado && podePreparar(cena) && (
            <button onClick={() => setPreparando(true)}>Preparar o grupo</button>
          )}
          {!perigo && podeSubir && (
            <button
              className="principal"
              disabled={!parado}
              onClick={() =>
                cena.andar >= ANDAR_DO_TOPO
                  ? agir({ tipo: 'subir' })
                  : viajar({ tipo: 'andar', legenda: `Andar ${cena.andar + 1}` }, () => agir({ tipo: 'subir' }))
              }
            >
              {cena.andar >= ANDAR_DO_TOPO ? 'Subir ao topo da torre' : `Subir ao andar ${cena.andar + 1}`}
            </button>
          )}
        </div>
      </footer>

      {historico && (
        <Folha titulo="Acontecimentos" aoFechar={() => setHistorico(false)}>
          <ol className="narracao" role="log" ref={narracao}>
            {linhas.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
          <button onClick={() => setHistorico(false)}>Fechar</button>
        </Folha>
      )}

      {sono && (
        <button
          className={`sono ${sono}`}
          aria-label="O grupo dorme. Toque para acordar."
          onClick={() => (sono === 'dormindo' ? acordar() : setSono(null))}
        >
          <span className="palpebra" />
          <span className="palpebra" />
          {sono === 'dormindo' && cabeceira && (
            <span className="zzz" style={cabeceira} aria-hidden="true">
              <span>z</span>
              <span>z</span>
              <span>z</span>
            </span>
          )}
        </button>
      )}
      {achada && <AchouReliquia reliquia={achada} aoFechar={() => setAchada(null)} />}
      {avisoDaCacada && !achada && (
        <Folha titulo={cacada.titulo}>
          {cacada.linhas.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <button className="principal" autoFocus onClick={() => setAvisado(cena.mapa)}>
            Entendi
          </button>
        </Folha>
      )}
      {mochila && <Mochila cena={cena} aoAgir={agir} aoFechar={() => setMochila(false)} />}
      {convite && !conviteNaFaixa && <Convite cena={cena} podeResponder={podeResponder} aoAgir={agir} />}
      {parado && cena.situacao !== 'explorando' && (
        <Folha titulo={TITULO_DO_FIM[cena.situacao === 'venceu' && !jogo.conquistou ? 'conquista' : cena.situacao]}>
          {cena.situacao === 'venceu' && !jogo.conquistou ? (
            <Vitoria jogo={jogo} cena={cena} />
          ) : (
            <p>
              {cena.situacao === 'derrotado' && cena.reliquia === 'ancora'
                ? `A torre devolveu todos à cidade. Com a ${RELIQUIAS.ancora.nome}, nada do que o grupo carregava ficou lá.`
                : cena.situacao === 'derrotado'
                ? 'A torre devolveu todos à cidade, mas guardou o que o grupo achou: as peças, os itens além dos que ele trouxe, o ouro ganho e uma parte do que ele levou.'
                : cena.situacao === 'venceu'
                  ? 'O topo, de novo. O grupo desce à cidade com tudo o que achou.'
                  : `O cristal trouxe o grupo em segurança. Dá para voltar direto ao andar ${jogo.recorde}.`}
            </p>
          )}
          {achadas.length > 0 && (
            <p>
              {achadas.length > 1 ? 'Relíquias achadas' : 'Relíquia achada'}: {achadas.map((r) => RELIQUIAS[r].nome).join(', ')}. Para
              usar, equipe na aba Grupo.
            </p>
          )}
          {cena.pecas.length > 0 && (
            <p>
              Peças achadas: {cena.pecas.map(nomeDaPeca).join(', ')}. Para usar, toque em alguém do
              grupo na cidade.
            </p>
          )}
          {perdas.length > 0 && (
            <ul>
              {perdas.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
          <button
            className="principal"
            onClick={() => {
              const voltar = (): void => aoMudar(voltarACidade(jogo, sortearSemente(), Date.now()));
              // Na derrota, a folha do fim já basta: volta direto.
              if (cena.situacao === 'derrotado') voltar();
              else viajar({ tipo: 'cidade', legenda: 'De volta à cidade' }, voltar);
            }}
          >
            Ir à cidade
          </button>
        </Folha>
      )}
    </main>
  );
}

/** A carta no canto, igual à da luta: ao começar uma, nada sai do lugar. */
function Membro({ m, canto, cena, sinal, vindo }: { m: MembroIncursao; canto: number; cena: EstadoIncursao; sinal: Sinal | null; vindo: boolean }) {
  const { nome, raridade } = m.personagem;
  const maximo = atributosNaTorre(cena, m.personagem);
  const perda = sinal?.tipo === 'armadilha' ? sinal.danos[m.personagem.id] : undefined;
  // Até o golpe da armadilha chegar, a carta mostra a vida de antes dele.
  const dano = vindo ? undefined : perda;
  const pv = m.pv + (vindo ? (perda ?? 0) : 0);
  const perdaDeMana = sinal?.tipo === 'armadilha' ? sinal.mana?.[m.personagem.id] : undefined;
  const mana = vindo ? undefined : perdaDeMana;
  return (
    <li className={`lutador canto canto-${canto + 1}${pv === 0 ? ' caido' : ''}`}>
      {/* A chave muda a cada armadilha para a animação recomeçar. */}
      <span key={dano || mana ? sinal?.vez : 'parado'} className={dano ? 'golpe-dano' : undefined}>
        <Moldura raridade={raridade}>
          <Retrato p={m.personagem} />
        </Moldura>
        {dano ? (
          <span className="numero numero-dano" aria-hidden="true">
            −{dano}
          </span>
        ) : null}
        {mana ? (
          <span className="numero numero-mana" aria-hidden="true">
            −{mana}
          </span>
        ) : null}
      </span>
      {pv > 0 && !vindo && <EfeitosAtivos efeitos={{ venenos: [], modificadores: [], ...efeitosDeArmadilha(cena, m) }} />}
      <span className="nome">{nome}</span>
      <Barra tipo="pv" nome={`Vida de ${nome}`} valor={pv} maximo={maximo.pv} />
      <Barra tipo="pm" nome={`Mana de ${nome}`} valor={m.pm + (vindo ? (perdaDeMana ?? 0) : 0)} maximo={maximo.pm} />
      <span className="valor">{pv}</span>
    </li>
  );
}

interface PropsPerigo {
  qual: ArmadilhaId;
  cena: EstadoIncursao;
  aoFicar: () => void;
  aoDesarmar: () => void;
}

/** A armadilha à vista fecha o caminho: na faixa, quem vai tentar desarmar e a chance. Andar para outro lado também é ficar. */
function PerigoNaFaixa({ qual, cena, aoFicar, aoDesarmar }: PropsPerigo) {
  const tentativa = quemDesarma(cena);
  return (
    <>
      <p className="aviso" aria-live="polite">
        {AVISO_DA_ARMADILHA[qual]}
      </p>
      {tentativa && (
        <p className="desarme">
          <span>{tentativa.personagem.nome} tenta:</span> <strong>{Math.round(tentativa.chance * 100)}%</strong>
        </p>
      )}
      <div className="lado-a-lado desigual">
        <button onClick={aoFicar}>Ficar</button>
        <button className="principal" onClick={aoDesarmar}>
          Desarmar armadilha
        </button>
      </div>
    </>
  );
}
