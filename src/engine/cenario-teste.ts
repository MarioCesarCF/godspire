import { prepararPadrao, criarPersonagem, type NovoPersonagem } from './personagem';
import { iniciarIncursao } from './incursao';
import type { EstadoIncursao, EventoMapa, Mapa, Peca, Personagem, Ponto } from './types';

/** Apoio dos testes: andar pequeno desenhado à mão, com os eventos escolhidos. */
export function mapaDe(desenho: string[], entrada: Ponto, eventos: EventoMapa[] = []): Mapa {
  const lado = Math.max(desenho.length, ...desenho.map((l) => l.length));
  const casas = Array.from({ length: lado }, (_, y) => (desenho[y] ?? '').padEnd(lado, '#'));
  return { lado, casas, salas: [], entrada, eventos };
}

export function heroi(dados: Partial<NovoPersonagem> = {}): Personagem {
  return prepararPadrao(
    criarPersonagem({ id: 'h', nome: 'H', classe: 'guerreiro', raridade: 'comum', semente: 1, ...dados }),
  );
}

/** Os 4 espaços repetindo estas habilidades, como se a lista girasse em loop. */
export const emLoop = (ids: string[]): string[] => Array.from({ length: 4 }, (_, i) => ids[i % ids.length] ?? 'ataque');

export const peca = (dados: Partial<Peca> = {}): Peca => ({
  id: 'p',
  tipo: 'arma_fisica',
  nome: 'Espada',
  nivel: 1,
  raridade: 'comum',
  melhoria: 0,
  encantamento: null,
  ...dados,
});

/** Incursão nesse mapa, com nada revelado ainda. */
export function incursaoEm(
  mapa: Mapa,
  grupo: Personagem[] = [heroi()],
  andar = 1,
  semente = 1,
): EstadoIncursao {
  const { estado } = iniciarIncursao({ semente, andar, recorde: andar, grupo, idPrincipal: grupo[0]?.id ?? '' });
  return {
    ...estado,
    mapa,
    posicao: mapa.entrada,
    reveladas: Array<boolean>(mapa.lado ** 2).fill(false),
    conhecidos: [],
    testados: [],
    resolvidos: [],
  };
}

export const tudoRevelado = (e: EstadoIncursao): EstadoIncursao => ({
  ...e,
  reveladas: e.reveladas.map(() => true),
});
