import { useEffect, useSyncExternalStore } from 'react';
import { PREFERENCIAS_PADRAO, gravarPreferencias, lerPreferencias, type Preferencias } from './gravacao';
import type { Lado } from './olhar';
import { EFEITOS, FAIXA_MS, MUSICAS, faixaDaVez, type NomeEfeito, type NomeMusica } from './sons';

/** Sons e músicas montados por scripts/montar-som.py. */
const ARQUIVOS = import.meta.glob<string>('./som/**/*.mp3', { eager: true, query: '?url', import: 'default' });

/** De onde vem o som, de -1 (esquerda) a 1 (direita). Nunca de um ouvido só. */
const DE_LADO: Record<Lado, number> = { esquerda: -0.8, direita: 0.8, tras: 0 };

const TRANSICAO_S = 0.6;
const SUMICO_S = 0.3;
/** Espera entre sons que chegam juntos, para dar para ouvir cada um. */
const INTERVALO_S = 0.35;
/** Faixas abertas ocupam memória: guarda só a da torre e a da luta, que se alternam. */
const FAIXAS_GUARDADAS = 2;
/** Voltam de onde pararam; as de luta recomeçam. */
const CONTINUAM: NomeMusica[] = ['cidade', 'torre', 'cacada'];

/** Endereço do som (`efeitos/bau`). */
export function som(nome: string): string {
  const endereco = ARQUIVOS[`./som/${nome}.mp3`];
  if (!endereco) throw new Error(`Som inexistente: ${nome}`);
  return endereco;
}

let preferencias: Preferencias = PREFERENCIAS_PADRAO;
const ouvintes = new Set<() => void>();

/** Fica suspenso até o navegador deixar tocar: no jogo instalado, pode ser logo ao abrir; senão, no 1º toque. */
let contexto: AudioContext | null = null;
/** Por onde passam todas as músicas e todos os efeitos: é onde o volume do jogador age. */
let saidas: { musica: GainNode; efeitos: GainNode } | null = null;
const efeitos = new Map<string, AudioBuffer>();
let carregouEfeitos = false;
const vez = new Map<NomeEfeito, number>();
/** O último de cada efeito, para poder calar. */
const soando = new Map<NomeEfeito, { fonte: AudioBufferSourceNode; volume: GainNode }>();

interface Tocando {
  nome: NomeMusica;
  faixa: string;
  fonte: AudioBufferSourceNode;
  volume: GainNode;
  /** Hora do contexto em que o começo da música teria tocado. */
  inicio: number;
  /** Passa à próxima faixa, se houver. */
  troca: ReturnType<typeof setTimeout> | undefined;
}
let pedida: NomeMusica | null = null;
let tocando: Tocando | null = null;
const abertas = new Map<string, Promise<AudioBuffer>>();
const posicoes = new Map<string, number>();

async function abrir(ctx: AudioContext, nome: string): Promise<AudioBuffer> {
  const resposta = await fetch(som(nome));
  if (!resposta.ok) throw new Error(`Som fora do ar: ${nome}`);
  return ctx.decodeAudioData(await resposta.arrayBuffer());
}

/** O ouvido percebe a força do som em curva: ao quadrado, o meio do controle soa como a metade. */
const ganhoDe = (volume: number): number => (volume / 100) ** 2;

function acertarVolumes(): void {
  if (!contexto || !saidas) return;
  // Em poucos centésimos, para arrastar o controle não estalar.
  saidas.musica.gain.setTargetAtTime(ganhoDe(preferencias.volumeMusica), contexto.currentTime, 0.02);
  saidas.efeitos.gain.setTargetAtTime(ganhoDe(preferencias.volumeEfeitos), contexto.currentTime, 0.02);
}

function abrirContexto(): AudioContext {
  const ctx = new AudioContext();
  saidas = {
    musica: new GainNode(ctx, { gain: ganhoDe(preferencias.volumeMusica) }),
    efeitos: new GainNode(ctx, { gain: ganhoDe(preferencias.volumeEfeitos) }),
  };
  saidas.musica.connect(ctx.destination);
  saidas.efeitos.connect(ctx.destination);
  return ctx;
}

function carregarEfeitos(ctx: AudioContext): void {
  if (carregouEfeitos) return;
  carregouEfeitos = true;
  for (const nome of Object.values(EFEITOS).flat()) {
    // Sem um som o jogo segue igual, só que calado.
    abrir(ctx, `efeitos/${nome}`).then(
      (b) => efeitos.set(nome, b),
      () => undefined,
    );
  }
}

/** Guarda a promessa: pedir de novo enquanto abre não baixa duas vezes. */
function abrirFaixa(ctx: AudioContext, faixa: string): Promise<AudioBuffer> {
  const musica = abertas.get(faixa) ?? abrir(ctx, `musicas/${faixa}`);
  abertas.delete(faixa);
  abertas.set(faixa, musica);
  for (const antiga of [...abertas.keys()].slice(0, -FAIXAS_GUARDADAS)) abertas.delete(antiga);
  // Se falhou, o próximo toque tenta outra vez.
  musica.catch(() => abertas.delete(faixa));
  return musica;
}

function pararMusica(ctx: AudioContext): void {
  if (!tocando) return;
  const { nome, faixa, fonte, volume, inicio, troca } = tocando;
  tocando = null;
  clearTimeout(troca);
  if (CONTINUAM.includes(nome)) posicoes.set(faixa, (ctx.currentTime - inicio) % (fonte.buffer?.duration ?? 1));
  volume.gain.setTargetAtTime(0, ctx.currentTime, TRANSICAO_S / 4);
  fonte.stop(ctx.currentTime + TRANSICAO_S);
}

/** Deixa tocando o que foi pedido, conforme as preferências. `trocar` passa à próxima faixa. */
async function acertarMusica(trocar = false): Promise<void> {
  const ctx = contexto;
  const saida = saidas?.musica;
  if (!ctx || !saida) return;
  const quer = (): NomeMusica | null => (preferencias.musica ? pedida : null);
  const nome = quer();
  if (!trocar && tocando?.nome === nome) return;
  pararMusica(ctx);
  if (!nome) return;
  const faixa = faixaDaVez(nome, Date.now());
  const buffer = await abrirFaixa(ctx, faixa).catch(() => null);
  // Enquanto abria, o jogador pode ter mudado de tela.
  if (!buffer || quer() !== nome || tocando) return;
  const fonte = new AudioBufferSourceNode(ctx, { buffer, loop: true });
  const volume = new GainNode(ctx, { gain: 0 });
  const posicao = posicoes.get(faixa) ?? 0;
  fonte.connect(volume).connect(saida);
  volume.gain.setTargetAtTime(1, ctx.currentTime, TRANSICAO_S / 2);
  fonte.start(0, posicao);
  const troca = MUSICAS[nome].length > 1 ? setTimeout(() => void acertarMusica(true), FAIXA_MS) : undefined;
  tocando = { nome, faixa, fonte, volume, inicio: ctx.currentTime - posicao, troca };
}

/** Só liga o áudio se houver o que tocar. */
function ligar(): void {
  if (!preferencias.musica && !preferencias.efeitos) return;
  contexto ??= abrirContexto();
  // O iPhone também interrompe o áudio numa ligação; o próximo toque retoma.
  if (contexto.state !== 'running') contexto.resume().catch(() => undefined);
  if (preferencias.efeitos) carregarEfeitos(contexto);
  void acertarMusica();
}

/** Chamar uma vez, antes de montar o app. */
export function prepararAudio(): void {
  // Liga já ao abrir: o som carrega antes do primeiro toque e começa junto com ele.
  lerPreferencias()
    .catch(() => PREFERENCIAS_PADRAO)
    .then((salvas) => {
      trocarPreferencias(salvas);
      ligar();
    });
  // Cada navegador aceita um gesto diferente para liberar o som.
  for (const gesto of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(gesto, ligar);
  addEventListener('click', (ev) => {
    if (ev.target instanceof Element && ev.target.closest('button')) tocar('toque');
  });
  // Com o jogo em segundo plano, nada toca nem gasta bateria.
  document.addEventListener('visibilitychange', () => {
    const acao = document.hidden ? contexto?.suspend() : contexto?.resume();
    acao?.catch(() => undefined);
  });
}

function soar(nome: NomeEfeito, atraso: number, lado: number): void {
  const ctx = contexto;
  const saida = saidas?.efeitos;
  if (!ctx || !saida || !preferencias.efeitos || ctx.state !== 'running') return;
  const arquivos = EFEITOS[nome];
  const n = vez.get(nome) ?? 0;
  vez.set(nome, n + 1);
  const buffer = efeitos.get(arquivos[n % arquivos.length] ?? '');
  if (!buffer) return;
  const fonte = new AudioBufferSourceNode(ctx, { buffer });
  const volume = new GainNode(ctx);
  fonte.connect(volume);
  (lado ? volume.connect(new StereoPannerNode(ctx, { pan: lado })) : volume).connect(saida);
  fonte.start(ctx.currentTime + atraso);
  soando.set(nome, { fonte, volume });
}

export function tocar(...nomes: NomeEfeito[]): void {
  nomes.forEach((nome, i) => soar(nome, i * INTERVALO_S, 0));
}

/** Com fone, dá para saber de onde veio. */
export const tocarDoLado = (nome: NomeEfeito, lado: Lado): void => soar(nome, 0, DE_LADO[lado]);

/** Some com o efeito que ainda estiver tocando. */
export function calar(...nomes: NomeEfeito[]): void {
  for (const nome of nomes) {
    const efeito = soando.get(nome);
    if (!contexto || !efeito) continue;
    soando.delete(nome);
    efeito.volume.gain.setTargetAtTime(0, contexto.currentTime, SUMICO_S / 4);
    efeito.fonte.stop(contexto.currentTime + SUMICO_S);
  }
}

/** Música da tela; `null` é silêncio e `undefined` deixa a decisão para outro componente. */
export function useMusica(nome: NomeMusica | null | undefined): void {
  useEffect(() => {
    if (nome === undefined) return;
    pedida = nome;
    void acertarMusica();
  }, [nome]);
}

function trocarPreferencias(novas: Preferencias): void {
  preferencias = novas;
  for (const avisar of ouvintes) avisar();
  acertarVolumes();
  void acertarMusica();
}

export function mudarPreferencias(mudanca: Partial<Preferencias>): void {
  trocarPreferencias({ ...preferencias, ...mudanca });
  ligar();
  gravarPreferencias(preferencias).catch(() => undefined);
}

function assinar(avisar: () => void): () => void {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}

export const usePreferencias = (): Preferencias => useSyncExternalStore(assinar, () => preferencias);
