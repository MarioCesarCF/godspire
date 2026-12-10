import { useEffect, useSyncExternalStore } from 'react';
import { PREFERENCIAS_PADRAO, gravarPreferencias, lerPreferencias, type Preferencias } from './gravacao';
import { EFEITOS, type NomeEfeito, type NomeMusica } from './sons';

/** Sons e músicas montados por scripts/montar-som.py. */
const ARQUIVOS = import.meta.glob<string>('./som/**/*.mp3', { eager: true, query: '?url', import: 'default' });

const TRANSICAO_S = 0.6;
/** Espera entre sons que chegam juntos, para dar para ouvir cada um. */
const INTERVALO_S = 0.35;
/** Músicas abertas ocupam memória: guarda só a da torre e a da luta, que se alternam. */
const MUSICAS_GUARDADAS = 2;
/** Voltam de onde pararam; as de luta recomeçam. */
const CONTINUAM: NomeMusica[] = ['cidade', 'torre'];

/** Endereço do som (`efeitos/bau`). */
export function som(nome: string): string {
  const endereco = ARQUIVOS[`./som/${nome}.mp3`];
  if (!endereco) throw new Error(`Som inexistente: ${nome}`);
  return endereco;
}

let preferencias: Preferencias = PREFERENCIAS_PADRAO;
const ouvintes = new Set<() => void>();

/** Só existe depois do primeiro toque na tela: antes disso o navegador não deixa tocar nada. */
let contexto: AudioContext | null = null;
const efeitos = new Map<string, AudioBuffer>();
let carregouEfeitos = false;
const vez = new Map<NomeEfeito, number>();

interface Tocando {
  nome: NomeMusica;
  fonte: AudioBufferSourceNode;
  volume: GainNode;
  /** Hora do contexto em que o começo da música teria tocado. */
  inicio: number;
}
let pedida: NomeMusica | null = null;
let tocando: Tocando | null = null;
const abertas = new Map<NomeMusica, AudioBuffer>();
const posicoes = new Map<NomeMusica, number>();

async function abrir(ctx: AudioContext, nome: string): Promise<AudioBuffer> {
  const resposta = await fetch(som(nome));
  if (!resposta.ok) throw new Error(`Som fora do ar: ${nome}`);
  return ctx.decodeAudioData(await resposta.arrayBuffer());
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

async function abrirMusica(ctx: AudioContext, nome: NomeMusica): Promise<AudioBuffer> {
  const musica = abertas.get(nome) ?? (await abrir(ctx, `musicas/${nome}`));
  abertas.delete(nome);
  abertas.set(nome, musica);
  for (const antiga of [...abertas.keys()].slice(0, -MUSICAS_GUARDADAS)) abertas.delete(antiga);
  return musica;
}

function pararMusica(ctx: AudioContext): void {
  if (!tocando) return;
  const { nome, fonte, volume, inicio } = tocando;
  tocando = null;
  if (CONTINUAM.includes(nome)) posicoes.set(nome, (ctx.currentTime - inicio) % (fonte.buffer?.duration ?? 1));
  volume.gain.setTargetAtTime(0, ctx.currentTime, TRANSICAO_S / 4);
  fonte.stop(ctx.currentTime + TRANSICAO_S);
}

/** Deixa tocando o que foi pedido, conforme as preferências. */
async function acertarMusica(): Promise<void> {
  const ctx = contexto;
  if (!ctx) return;
  const quer = (): NomeMusica | null => (preferencias.musica ? pedida : null);
  const nome = quer();
  if (tocando?.nome === nome) return;
  pararMusica(ctx);
  if (!nome) return;
  const buffer = await abrirMusica(ctx, nome).catch(() => null);
  // Enquanto abria, o jogador pode ter mudado de tela.
  if (!buffer || quer() !== nome || tocando) return;
  const fonte = new AudioBufferSourceNode(ctx, { buffer, loop: true });
  const volume = new GainNode(ctx, { gain: 0 });
  const posicao = posicoes.get(nome) ?? 0;
  fonte.connect(volume).connect(ctx.destination);
  volume.gain.setTargetAtTime(1, ctx.currentTime, TRANSICAO_S / 2);
  fonte.start(0, posicao);
  tocando = { nome, fonte, volume, inicio: ctx.currentTime - posicao };
}

/** Só liga o áudio se houver o que tocar. */
function ligar(): void {
  if (!preferencias.musica && !preferencias.efeitos) return;
  contexto ??= new AudioContext();
  // O iPhone também interrompe o áudio numa ligação; o próximo toque retoma.
  if (contexto.state !== 'running') contexto.resume().catch(() => undefined);
  if (preferencias.efeitos) carregarEfeitos(contexto);
  void acertarMusica();
}

/** Chamar uma vez, antes de montar o app. */
export function prepararAudio(): void {
  lerPreferencias().then(
    (salvas) => trocarPreferencias(salvas),
    () => undefined,
  );
  for (const gesto of ['pointerup', 'keydown']) addEventListener(gesto, ligar);
  addEventListener('click', (ev) => {
    if (ev.target instanceof Element && ev.target.closest('button')) tocar('toque');
  });
  // Com o jogo em segundo plano, nada toca nem gasta bateria.
  document.addEventListener('visibilitychange', () => {
    const acao = document.hidden ? contexto?.suspend() : contexto?.resume();
    acao?.catch(() => undefined);
  });
}

export function tocar(...nomes: NomeEfeito[]): void {
  const ctx = contexto;
  if (!ctx || !preferencias.efeitos || ctx.state !== 'running') return;
  nomes.forEach((nome, i) => {
    const arquivos = EFEITOS[nome];
    const n = vez.get(nome) ?? 0;
    vez.set(nome, n + 1);
    const buffer = efeitos.get(arquivos[n % arquivos.length] ?? '');
    if (!buffer) return;
    const fonte = new AudioBufferSourceNode(ctx, { buffer });
    fonte.connect(ctx.destination);
    fonte.start(ctx.currentTime + i * INTERVALO_S);
  });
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
