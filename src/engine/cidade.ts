/** O que se faz na cidade: taverna, casa, loja, equipamento, troca de classe e evolução. Nada aqui vale com o grupo na torre. */
import { sortearAventureiro } from './aventureiros';
import { AVANCADAS } from './dados/avancadas';
import { ATAQUE_BASICO, AVANCADA, CASA, EVOLUCAO, GRUPO, LOJA, TAVERNA, ouroDoAndar } from './dados/balanceamento';
import {
  encantamentoLiberado,
  espacoDe,
  precoDaMelhoria,
  precoDeEncantar,
  precoDeVenda,
  serveEm,
  sortearEncantamento,
} from './equipamento';
import { habilidadesDaEvolucao, repertorio } from './personagem';
import { proximaRaridade } from './raridade';
import { derivarSemente } from './rng';
import type { AvancadaId, EstadoJogo, Espaco, ItemDaLoja, Oferta, Peca, Personagem, ReliquiaId, Taverna } from './types';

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

// Relíquias

/** Uma por vez, para o grupo todo; `null` tira a que está. Vale a partir da próxima incursão. */
export function equiparReliquia(jogo: EstadoJogo, id: ReliquiaId | null): EstadoJogo {
  exigirCidade(jogo);
  if (id && !Object.values(jogo.reliquias).includes(id)) throw new Error('O jogador não tem esta relíquia');
  return { ...jogo, reliquia: id };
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

/** Vai para a casa; sem lugar, deixa as peças na cidade e espera na taverna até o prazo acabar. */
export function hospedar(jogo: EstadoJogo, p: Personagem, agora: number): EstadoJogo {
  if (jogo.reserva.length < jogo.lugaresCasa) return { ...jogo, reserva: [...jogo.reserva, p] };
  const deixadas = [p.arma, p.armadura].filter((peca) => peca !== null);
  const personagem = { ...p, arma: null, armadura: null };
  const esperando = [...jogo.taverna.esperando, { personagem, ate: agora + TAVERNA.esperaMs }];
  return {
    ...jogo,
    pecas: [...jogo.pecas, ...deixadas],
    taverna: { ...jogo.taverna, esperando },
  };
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

/** Numa ação só: o do grupo vai morar na casa e o morador entra no lugar dele na linha. */
export function trocarComCasa(jogo: EstadoJogo, idGrupo: string, idCasa: string): EstadoJogo {
  exigirCidade(jogo);
  if (idGrupo === jogo.idPrincipal) throw new Error('O principal nunca sai do grupo');
  const saindo = jogo.grupo.find((g) => g.id === idGrupo);
  const entrando = jogo.reserva.find((r) => r.id === idCasa);
  if (!saindo) throw new Error(`${idGrupo} não está no grupo`);
  if (!entrando) throw new Error(`${idCasa} não está na casa`);
  return {
    ...jogo,
    grupo: jogo.grupo.map((g) => (g === saindo ? entrando : g)),
    reserva: jogo.reserva.map((r) => (r === entrando ? saindo : r)),
  };
}

/** Manda embora de vez quem está no grupo (menos o principal) ou na casa. As peças dele ficam na cidade. */
export function dispensar(jogo: EstadoJogo, id: string): EstadoJogo {
  exigirCidade(jogo);
  if (id === jogo.idPrincipal) throw new Error('O principal nunca sai do grupo');
  const p = [...jogo.grupo, ...jogo.reserva].find((x) => x.id === id);
  if (!p) throw new Error(`${id} não está no grupo nem na casa`);
  return {
    ...jogo,
    grupo: jogo.grupo.filter((g) => g !== p),
    reserva: jogo.reserva.filter((r) => r !== p),
    pecas: [...jogo.pecas, ...[p.arma, p.armadura].filter((peca) => peca !== null)],
  };
}

/** Quem espera na taverna vai embora sem esperar o prazo. As peças já tinham ficado na cidade. */
export function dispensarDaTaverna(jogo: EstadoJogo, id: string): EstadoJogo {
  exigirCidade(jogo);
  const esperando = jogo.taverna.esperando.filter((e) => e.personagem.id !== id);
  if (esperando.length === jogo.taverna.esperando.length) throw new Error(`${id} não está na taverna`);
  return { ...jogo, taverna: { ...jogo.taverna, esperando } };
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

export const precoDoItem = (item: ItemDaLoja, recorde: number): number => emOuro(LOJA[item], recorde);

export function comprarItem(jogo: EstadoJogo, item: ItemDaLoja): EstadoJogo {
  exigirCidade(jogo);
  const pago = pagar(jogo, precoDoItem(item, jogo.recorde));
  return { ...pago, inventario: { ...pago.inventario, [item]: pago.inventario[item] + 1 } };
}

// Equipamento

/** Aplica a mudança em quem está no grupo ou na casa. */
function mudarPersonagem(
  jogo: EstadoJogo,
  id: string,
  mudar: (p: Personagem) => Personagem,
): EstadoJogo {
  const em = (ps: Personagem[]): Personagem[] => ps.map((p) => (p.id === id ? mudar(p) : p));
  return { ...jogo, grupo: em(jogo.grupo), reserva: em(jogo.reserva) };
}

function acharPersonagem(jogo: EstadoJogo, id: string): Personagem {
  const p = [...jogo.grupo, ...jogo.reserva].find((x) => x.id === id);
  if (!p) throw new Error(`${id} não está no grupo nem na casa`);
  return p;
}

/** Deixa o espaço vazio e guarda a peça na cidade. */
export function tirarPeca(jogo: EstadoJogo, id: string, espaco: Espaco): EstadoJogo {
  exigirCidade(jogo);
  const peca = acharPersonagem(jogo, id)[espaco];
  if (!peca) return jogo;
  return mudarPersonagem({ ...jogo, pecas: [...jogo.pecas, peca] }, id, (p) => ({ ...p, [espaco]: null }));
}

/** Veste uma peça guardada; a que estava no lugar volta para a cidade. */
export function vestirPeca(jogo: EstadoJogo, id: string, idPeca: string): EstadoJogo {
  exigirCidade(jogo);
  const peca = jogo.pecas.find((x) => x.id === idPeca);
  if (!peca) throw new Error(`${idPeca} não está guardada`);
  const dono = acharPersonagem(jogo, id);
  if (!serveEm(peca, dono)) throw new Error(`${peca.nome} não serve em ${dono.nome}`);
  const livre = tirarPeca(jogo, id, espacoDe(peca));
  return mudarPersonagem({ ...livre, pecas: livre.pecas.filter((x) => x !== peca) }, id, (p) => ({
    ...p,
    [espacoDe(peca)]: peca,
  }));
}

/** A primeira troca é grátis. */
export const precoDaTroca = (p: Personagem, recorde: number): number =>
  p.avancada ? emOuro(AVANCADA.preco, recorde) : 0;

/** Tira da preparação o que ele deixa de conhecer; a arma e a armadura que deixam de servir voltam para a cidade. */
export function trocarClasse(jogo: EstadoJogo, id: string, avancada: AvancadaId): EstadoJogo {
  exigirCidade(jogo);
  const p = acharPersonagem(jogo, id);
  const { base, nome } = AVANCADAS[avancada];
  if (base !== p.classe) throw new Error(`${p.nome} não pode ser ${nome}`);
  if (p.nivel < AVANCADA.nivel) throw new Error(`${p.nome} ainda não chegou ao nível ${AVANCADA.nivel}`);
  if (p.avancada === avancada) throw new Error(`${p.nome} já é ${nome}`);
  const pago = pagar(jogo, precoDaTroca(p, jogo.recorde));
  const novo: Personagem = { ...p, avancada };
  const semArma = p.arma && !serveEm(p.arma, novo) ? tirarPeca(pago, id, 'arma') : pago;
  const livre = p.armadura && !serveEm(p.armadura, novo) ? tirarPeca(semArma, id, 'armadura') : semArma;
  const conhecidas = new Set([ATAQUE_BASICO, ...repertorio(novo)]);
  return mudarPersonagem(livre, id, (atual) => ({
    ...atual,
    avancada,
    sequencia: atual.sequencia.map((h) => (h && conhecidas.has(h) ? h : null)),
    passivas: atual.passivas.filter((h) => conhecidas.has(h)),
  }));
}

/** Quanto custa subir uma categoria; `null` para quem já é Lendário. */
export function precoDaEvolucao(p: Personagem, recorde: number): number | null {
  const destino = proximaRaridade(p.raridade);
  return destino && emOuro(TAVERNA.preco[destino] * EVOLUCAO.fatorPreco, recorde);
}

/** Sobe uma categoria e aprende a habilidade escolhida, que não entra sozinha na preparação. */
export function evoluir(jogo: EstadoJogo, id: string, habilidade: string): EstadoJogo {
  exigirCidade(jogo);
  const p = acharPersonagem(jogo, id);
  const raridade = proximaRaridade(p.raridade);
  const preco = precoDaEvolucao(p, jogo.recorde);
  if (raridade === null || preco === null) throw new Error(`${p.nome} já está na categoria máxima`);
  if (p.nivel < EVOLUCAO.nivel) throw new Error(`${p.nome} ainda não chegou ao nível ${EVOLUCAO.nivel}`);
  if (!habilidadesDaEvolucao(p).includes(habilidade)) throw new Error(`${p.nome} não pode aprender ${habilidade}`);
  return mudarPersonagem(pagar(jogo, preco), id, (atual) => ({
    ...atual,
    raridade,
    ordemHabilidades: [...atual.ordemHabilidades, habilidade],
  }));
}

const donoDaPeca = (jogo: EstadoJogo, idPeca: string): Personagem | undefined =>
  [...jogo.grupo, ...jogo.reserva].find((p) => p.arma?.id === idPeca || p.armadura?.id === idPeca);

/** A peça guardada ou com alguém. */
function acharPeca(jogo: EstadoJogo, idPeca: string): Peca {
  const dono = donoDaPeca(jogo, idPeca);
  const peca = [...jogo.pecas, dono?.arma, dono?.armadura].find((x) => x?.id === idPeca);
  if (!peca) throw new Error(`${idPeca} não existe`);
  return peca;
}

/** Troca a peça onde ela estiver. */
function mudarPeca(jogo: EstadoJogo, idPeca: string, mudar: (peca: Peca) => Peca): EstadoJogo {
  const peca = acharPeca(jogo, idPeca);
  const dono = donoDaPeca(jogo, idPeca);
  const nova = mudar(peca);
  return dono
    ? mudarPersonagem(jogo, dono.id, (p) => ({ ...p, [espacoDe(peca)]: nova }))
    : { ...jogo, pecas: jogo.pecas.map((x) => (x === peca ? nova : x)) };
}

/** Melhora a peça onde ela estiver: guardada ou com alguém. */
export function melhorarPeca(jogo: EstadoJogo, idPeca: string): EstadoJogo {
  exigirCidade(jogo);
  const preco = precoDaMelhoria(acharPeca(jogo, idPeca));
  if (preco === null) throw new Error('A peça já está no máximo');
  return mudarPeca(pagar(jogo, preco), idPeca, (peca) => ({ ...peca, melhoria: peca.melhoria + 1 }));
}

/** Sorteia o encantamento da peça, onde ela estiver; se já tinha um, é substituído. Só a partir do andar 50. */
export function encantarPeca(jogo: EstadoJogo, idPeca: string): EstadoJogo {
  exigirCidade(jogo);
  if (!encantamentoLiberado(jogo.recorde)) throw new Error('Encantar só a partir do andar 50');
  const peca = acharPeca(jogo, idPeca);
  return mudarPeca(pagar(jogo, precoDeEncantar(peca)), idPeca, (x) => ({ ...x, encantamento: sortearEncantamento(x) }));
}

/** Só vende peça guardada; a que está com alguém precisa ser tirada antes. */
export function venderPeca(jogo: EstadoJogo, idPeca: string): EstadoJogo {
  exigirCidade(jogo);
  const peca = jogo.pecas.find((x) => x.id === idPeca);
  if (!peca) throw new Error(`${idPeca} não está guardada`);
  return {
    ...jogo,
    pecas: jogo.pecas.filter((x) => x !== peca),
    inventario: { ...jogo.inventario, ouro: jogo.inventario.ouro + precoDeVenda(peca) },
  };
}
