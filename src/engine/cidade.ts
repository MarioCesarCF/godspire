/** O que se faz na cidade: taverna, casa e loja. Nada aqui vale com o grupo na torre. */
import { sortearAventureiro } from './aventureiros';
import { CASA, GRUPO, LOJA, TAVERNA, ouroDoAndar } from './dados/balanceamento';
import { derivarSemente } from './rng';
import type { EstadoJogo, Item, Oferta, Personagem, Taverna } from './types';

export function exigirCidade(jogo: EstadoJogo): void {
  if (jogo.incursao) throw new Error('O grupo está na torre');
}

/** Preço em "andares de ouro" no recorde do jogador, para nada ficar barato demais depois. */
const emOuro = (andares: number, recorde: number): number =>
  Math.round(andares * ouroDoAndar(recorde));

function pagar(jogo: EstadoJogo, preco: number): EstadoJogo {
  if (jogo.inventario.ouro < preco) throw new Error('Falta ouro');
  return { ...jogo, inventario: { ...jogo.inventario, ouro: jogo.inventario.ouro - preco } };
}

// Taverna

const nomesEmUso = (jogo: Pick<EstadoJogo, 'grupo' | 'reserva' | 'taverna'>): string[] => [
  ...[...jogo.grupo, ...jogo.reserva].map((p) => p.nome),
  ...jogo.taverna.esperando.map((e) => e.personagem.nome),
  ...(jogo.taverna.reservada ? [jogo.taverna.reservada.personagem.nome] : []),
];

export const TAVERNA_VAZIA: Taverna = { lista: [], reservada: null, esperando: [] };

/** Troca a lista inteira; quem está reservado e quem espera ficam. */
export function renovarTaverna<T extends Pick<EstadoJogo, 'grupo' | 'reserva' | 'taverna' | 'recorde'>>(
  jogo: T,
  semente: number,
): T {
  const nomes = nomesEmUso(jogo);
  const lista: Oferta[] = [];
  for (let i = 0; i < TAVERNA.ofertas; i++) {
    const personagem = sortearAventureiro(derivarSemente(semente, 'taverna', i), jogo.recorde, nomes);
    nomes.push(personagem.nome);
    lista.push({ personagem, preco: emOuro(TAVERNA.preco[personagem.raridade], jogo.recorde) });
  }
  return { ...jogo, taverna: { ...jogo.taverna, lista } };
}

export function reservar(jogo: EstadoJogo, id: string): EstadoJogo {
  exigirCidade(jogo);
  const { lista, reservada } = jogo.taverna;
  const oferta = lista.find((o) => o.personagem.id === id);
  if (!oferta) throw new Error(`${id} não está na lista`);
  if (reservada) throw new Error('Já há alguém reservado');
  return {
    ...jogo,
    taverna: { ...jogo.taverna, lista: lista.filter((o) => o !== oferta), reservada: oferta },
  };
}

export function desfazerReserva(jogo: EstadoJogo): EstadoJogo {
  exigirCidade(jogo);
  const { lista, reservada } = jogo.taverna;
  if (!reservada) return jogo;
  return { ...jogo, taverna: { ...jogo.taverna, lista: [...lista, reservada], reservada: null } };
}

/** Onde cabe mais alguém: no grupo primeiro, depois na casa. */
export function vagaPara(jogo: EstadoJogo): 'grupo' | 'casa' | null {
  if (jogo.grupo.length < GRUPO.maximo) return 'grupo';
  return jogo.reserva.length < jogo.lugaresCasa ? 'casa' : null;
}

function alojar(jogo: EstadoJogo, p: Personagem): EstadoJogo | null {
  const vaga = vagaPara(jogo);
  if (vaga === 'grupo') return { ...jogo, grupo: [...jogo.grupo, p] };
  return vaga === 'casa' ? { ...jogo, reserva: [...jogo.reserva, p] } : null;
}

export function contratar(jogo: EstadoJogo, id: string): EstadoJogo {
  exigirCidade(jogo);
  const { lista, reservada } = jogo.taverna;
  const oferta = [...lista, ...(reservada ? [reservada] : [])].find((o) => o.personagem.id === id);
  if (!oferta) throw new Error(`${id} não está na taverna`);
  const alojado = alojar(pagar(jogo, oferta.preco), oferta.personagem);
  if (!alojado) throw new Error('Sem vaga no grupo nem na casa');
  return {
    ...alojado,
    taverna: {
      ...jogo.taverna,
      lista: lista.filter((o) => o !== oferta),
      reservada: reservada === oferta ? null : reservada,
    },
  };
}

// Quem sai do grupo

/** Vai para a casa; sem lugar, espera na taverna até o prazo acabar. */
export function hospedar(jogo: EstadoJogo, p: Personagem, agora: number): EstadoJogo {
  if (jogo.reserva.length < jogo.lugaresCasa) return { ...jogo, reserva: [...jogo.reserva, p] };
  const esperando = [...jogo.taverna.esperando, { personagem: p, ate: agora + TAVERNA.esperaMs }];
  return { ...jogo, taverna: { ...jogo.taverna, esperando } };
}

export function tirarDoGrupo(jogo: EstadoJogo, id: string, agora: number): EstadoJogo {
  exigirCidade(jogo);
  if (id === jogo.idPrincipal) throw new Error('O principal nunca sai do grupo');
  const p = jogo.grupo.find((g) => g.id === id);
  if (!p) throw new Error(`${id} não está no grupo`);
  return hospedar({ ...jogo, grupo: jogo.grupo.filter((g) => g !== p) }, p, agora);
}

/** Traz da casa para o grupo. */
export function chamarDaCasa(jogo: EstadoJogo, id: string): EstadoJogo {
  exigirCidade(jogo);
  const p = jogo.reserva.find((r) => r.id === id);
  if (!p) throw new Error(`${id} não está na casa`);
  if (jogo.grupo.length >= GRUPO.maximo) throw new Error('Grupo cheio');
  return { ...jogo, grupo: [...jogo.grupo, p], reserva: jogo.reserva.filter((r) => r !== p) };
}

/** Traz de volta, de graça, quem espera na taverna. */
export function chamarDaTaverna(jogo: EstadoJogo, id: string, agora: number): EstadoJogo {
  exigirCidade(jogo);
  const espera = jogo.taverna.esperando.find((e) => e.personagem.id === id);
  if (!espera || espera.ate <= agora) throw new Error(`${id} não está mais na taverna`);
  const alojado = alojar(jogo, espera.personagem);
  if (!alojado) throw new Error('Sem vaga no grupo nem na casa');
  const esperando = jogo.taverna.esperando.filter((e) => e !== espera);
  return { ...alojado, taverna: { ...jogo.taverna, esperando } };
}

/** Tira da taverna quem já esperou demais. Devolve o mesmo jogo se ninguém foi embora. */
export function cobrarPrazo(jogo: EstadoJogo, agora: number): EstadoJogo {
  const esperando = jogo.taverna.esperando.filter((e) => e.ate > agora);
  if (esperando.length === jogo.taverna.esperando.length) return jogo;
  return { ...jogo, taverna: { ...jogo.taverna, esperando } };
}

// Casa

/** A próxima compra da casa; `null` quando ela já está no tamanho máximo. */
export function proximaObra(jogo: EstadoJogo): { lugares: number; preco: number } | null {
  const obra = CASA.find((o) => o.lugares > jogo.lugaresCasa);
  return obra ? { lugares: obra.lugares, preco: emOuro(obra.preco, jogo.recorde) } : null;
}

export function ampliarCasa(jogo: EstadoJogo): EstadoJogo {
  exigirCidade(jogo);
  const obra = proximaObra(jogo);
  if (!obra) throw new Error('A casa já está no tamanho máximo');
  return { ...pagar(jogo, obra.preco), lugaresCasa: obra.lugares };
}

// Loja

export const precoDoItem = (item: Item, recorde: number): number => emOuro(LOJA[item], recorde);

export function comprarItem(jogo: EstadoJogo, item: Item): EstadoJogo {
  exigirCidade(jogo);
  const pago = pagar(jogo, precoDoItem(item, jogo.recorde));
  return { ...pago, inventario: { ...pago.inventario, [item]: pago.inventario[item] + 1 } };
}
