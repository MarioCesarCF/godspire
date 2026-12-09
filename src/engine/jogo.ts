import { ESPERA_DERROTA_MS, GRUPO, PERGAMINHOS_MINIMOS } from './dados/balanceamento';
import { agir, iniciarIncursao } from './incursao';
import { criarPersonagem, fichaDeCombate } from './personagem';
import { derivarSemente } from './rng';
import type { AcaoIncursao, Acontecimento, ClasseId, EstadoJogo, Personagem } from './types';

/** Aumentar quando o formato do jogo salvo mudar: os salvos antigos deixam de valer. */
export const VERSAO_JOGO = 1;

/** Quem vem antes fica na frente e apanha primeiro. */
const LINHA: ClasseId[] = ['guerreiro', 'ladino', 'arqueiro', 'clerigo', 'mago'];

const ID_PRINCIPAL = 'principal';
/** Os dois primeiros que não repetem a classe do principal entram no grupo inicial. */
const COMPANHEIROS: { classe: ClasseId; nome: string }[] = [
  { classe: 'guerreiro', nome: 'Bruno' },
  { classe: 'mago', nome: 'Selene' },
  { classe: 'clerigo', nome: 'Tomé' },
];

export interface NovoHeroi {
  nome: string;
  classe: ClasseId;
  retrato: number;
}

export function novoJogo(heroi: NovoHeroi, semente: number): EstadoJogo {
  const nome = heroi.nome.trim();
  if (!nome) throw new Error('O herói precisa de um nome');
  const principal = criarPersonagem({
    ...heroi,
    nome,
    id: ID_PRINCIPAL,
    raridade: 'epico',
    semente: derivarSemente(semente, ID_PRINCIPAL),
  });
  const companheiros = COMPANHEIROS.filter((c) => c.classe !== heroi.classe)
    .slice(0, 2)
    .map((c) =>
      criarPersonagem({
        ...c,
        id: c.classe,
        raridade: 'comum',
        semente: derivarSemente(semente, c.classe),
      }),
    );
  return {
    versao: VERSAO_JOGO,
    grupo: [principal, ...companheiros].sort(
      (a, b) => LINHA.indexOf(a.classe) - LINHA.indexOf(b.classe),
    ),
    idPrincipal: ID_PRINCIPAL,
    reserva: [],
    recorde: 1,
    inventario: { ouro: 0, pocao_vida: 0, pocao_reviver: 0, pergaminho_retorno: 0 },
    esperaAte: null,
    incursao: null,
  };
}

function noAcampamento(jogo: EstadoJogo): void {
  if (jogo.incursao) throw new Error('O grupo está na torre');
}

/** Troca a preparação de alguém do grupo ou da reserva. Falha se for inválida. */
export function equipar(
  jogo: EstadoJogo,
  id: string,
  preparo: Pick<Personagem, 'sequencia' | 'passivas'>,
): EstadoJogo {
  noAcampamento(jogo);
  const trocar = (p: Personagem): Personagem => {
    if (p.id !== id) return p;
    const novo = { ...p, ...preparo };
    fichaDeCombate(novo);
    return novo;
  };
  return { ...jogo, grupo: jogo.grupo.map(trocar), reserva: jogo.reserva.map(trocar) };
}

/** Passa o personagem uma posição para a frente; os da frente são os primeiros alvos. */
export function avancarNaLinha(jogo: EstadoJogo, id: string): EstadoJogo {
  noAcampamento(jogo);
  const i = jogo.grupo.findIndex((p) => p.id === id);
  const [atual, daFrente] = [jogo.grupo[i], jogo.grupo[i - 1]];
  if (!atual || !daFrente) return jogo;
  const grupo = [...jogo.grupo];
  grupo.splice(i - 1, 2, atual, daFrente);
  return { ...jogo, grupo };
}

export function mandarParaReserva(jogo: EstadoJogo, id: string): EstadoJogo {
  noAcampamento(jogo);
  if (id === jogo.idPrincipal) throw new Error('O principal nunca sai do grupo');
  const p = jogo.grupo.find((g) => g.id === id);
  if (!p) throw new Error(`${id} não está no grupo`);
  return { ...jogo, grupo: jogo.grupo.filter((g) => g !== p), reserva: [...jogo.reserva, p] };
}

export function trazerDaReserva(jogo: EstadoJogo, id: string): EstadoJogo {
  noAcampamento(jogo);
  const p = jogo.reserva.find((r) => r.id === id);
  if (!p) throw new Error(`${id} não está na reserva`);
  if (jogo.grupo.length >= GRUPO.maximo) throw new Error('Grupo cheio');
  return { ...jogo, grupo: [...jogo.grupo, p], reserva: jogo.reserva.filter((r) => r !== p) };
}

export interface PassoJogo {
  jogo: EstadoJogo;
  acontecimentos: Acontecimento[];
}

export function entrarNaTorre(
  jogo: EstadoJogo,
  andar: number,
  semente: number,
  agora: number,
): PassoJogo {
  noAcampamento(jogo);
  if (jogo.esperaAte !== null && agora < jogo.esperaAte) throw new Error('O grupo ainda se recupera');
  const { estado, acontecimentos } = iniciarIncursao({
    semente,
    andar,
    recorde: jogo.recorde,
    grupo: jogo.grupo,
    idPrincipal: jogo.idPrincipal,
    inventario: {
      ...jogo.inventario,
      pergaminho_retorno: Math.max(PERGAMINHOS_MINIMOS, jogo.inventario.pergaminho_retorno),
    },
  });
  return { jogo: { ...jogo, esperaAte: null, incursao: estado }, acontecimentos };
}

/** Aplica uma ação na torre. A derrota já começa a contar a espera. */
export function agirNaTorre(jogo: EstadoJogo, acao: AcaoIncursao, agora: number): PassoJogo {
  if (!jogo.incursao) throw new Error('O grupo não está na torre');
  const { estado, acontecimentos } = agir(jogo.incursao, acao);
  return {
    jogo: {
      ...jogo,
      incursao: estado,
      recorde: Math.max(jogo.recorde, estado.recorde),
      esperaAte: estado.situacao === 'derrotado' ? agora + ESPERA_DERROTA_MS : jogo.esperaAte,
    },
    acontecimentos,
  };
}

/** Traz de volta o grupo, os itens e quem já estava na cidade. */
export function voltarAoAcampamento(jogo: EstadoJogo): EstadoJogo {
  const { incursao } = jogo;
  if (!incursao || incursao.situacao === 'explorando') throw new Error('A incursão não terminou');
  const grupo = incursao.grupo.map((m) => m.personagem);
  const reserva = [...jogo.reserva];
  for (const { personagem, motivo } of incursao.naCidade) {
    if (motivo === 'caido' && grupo.length < GRUPO.maximo) grupo.push(personagem);
    else reserva.push(personagem);
  }
  return { ...jogo, grupo, reserva, inventario: incursao.inventario, incursao: null };
}

/** Só para a versão de desenvolvimento. */
export const pularEspera = (jogo: EstadoJogo): EstadoJogo => ({ ...jogo, esperaAte: null });
