import { TAVERNA_VAZIA, exigirCidade, hospedar, renovarTaverna } from './cidade';
import { GRUPO, INVENTARIO_VAZIO, LIMITE_POR_INCURSAO } from './dados/balanceamento';
import { ROSTOS, type Genero } from './dados/classes';
import { EFEITO_DA_RELIQUIA } from './dados/reliquias';
import { agir, iniciarIncursao } from './incursao';
import { criarPersonagem, fichaDeCombate } from './personagem';
import { criarRng, derivarSemente, sortear } from './rng';
import type {
  AcaoIncursao,
  Acontecimento,
  ClasseId,
  EstadoJogo,
  Inventario,
  Item,
  Personagem,
  ReliquiaId,
  Visao,
} from './types';

/** Aumentar quando o formato do jogo salvo mudar, com a conversão em `conversao.ts`. */
export const VERSAO_JOGO = 23;

/** Quem vem antes fica na frente e apanha primeiro. */
const LINHA: ClasseId[] = ['guerreiro', 'ladino', 'arqueiro', 'clerigo', 'mago'];

const ID_PRINCIPAL = 'principal';
/** Os dois primeiros que não repetem a classe do principal entram no grupo inicial. */
export const COMPANHEIROS: { classe: ClasseId; nome: string; genero: Genero }[] = [
  { classe: 'guerreiro', nome: 'Bruno', genero: 'masculino' },
  { classe: 'mago', nome: 'Selene', genero: 'feminino' },
  { classe: 'clerigo', nome: 'Tomé', genero: 'masculino' },
];

export interface NovoHeroi {
  nome: string;
  classe: ClasseId;
  retrato: number;
}

export function novoJogo(heroi: NovoHeroi, semente: number, visao: Visao = 'primeira_pessoa'): EstadoJogo {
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
    .map(({ classe, nome: nomeDele, genero }) => {
      const propria = derivarSemente(semente, classe);
      return criarPersonagem({
        id: classe,
        nome: nomeDele,
        classe,
        raridade: 'comum',
        retrato: sortear(criarRng(propria), ROSTOS[genero]),
        semente: propria,
      });
    });
  const jogo: EstadoJogo = {
    versao: VERSAO_JOGO,
    visao,
    grupo: [principal, ...companheiros].sort(
      (a, b) => LINHA.indexOf(a.classe) - LINHA.indexOf(b.classe),
    ),
    idPrincipal: ID_PRINCIPAL,
    reserva: [],
    lugaresCasa: 0,
    taverna: TAVERNA_VAZIA,
    recorde: 1,
    conquistou: false,
    inventario: INVENTARIO_VAZIO,
    pecas: [],
    invasoes: {},
    reliquias: {},
    reliquia: null,
    incursao: null,
  };
  return renovarTaverna(jogo, semente);
}

/** Troca a preparação de alguém do grupo ou da reserva. Falha se for inválida. */
export function equipar(
  jogo: EstadoJogo,
  id: string,
  preparo: Pick<Personagem, 'sequencia' | 'passivas'>,
): EstadoJogo {
  exigirCidade(jogo);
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
  exigirCidade(jogo);
  const i = jogo.grupo.findIndex((p) => p.id === id);
  const [atual, daFrente] = [jogo.grupo[i], jogo.grupo[i - 1]];
  if (!atual || !daFrente) return jogo;
  const grupo = [...jogo.grupo];
  grupo.splice(i - 1, 2, atual, daFrente);
  return { ...jogo, grupo };
}

export interface PassoJogo {
  jogo: EstadoJogo;
  acontecimentos: Acontecimento[];
}

/** Quanto de cada item o grupo leva da cidade: mais poções com a Mochila Sem Fim. */
export function limiteNaTorre(reliquia: ReliquiaId | null): Record<Item, number> {
  const limite = { ...LIMITE_POR_INCURSAO };
  if (reliquia !== 'mochila') return limite;
  const { mochila } = EFEITO_DA_RELIQUIA;
  for (const item of Object.keys(mochila) as (keyof typeof mochila)[]) limite[item] += mochila[item];
  return limite;
}

/** Todo o ouro vai; de cada item, até o limite da mochila. */
function separar(total: Inventario, limite: Record<Item, number>): { mochila: Inventario; fica: Inventario } {
  const mochila = { ...total };
  const fica = { ...total, ouro: 0 };
  for (const item of Object.keys(limite) as Item[]) {
    mochila[item] = Math.min(total[item], limite[item]);
    fica[item] = total[item] - mochila[item];
  }
  return { mochila, fica };
}

function somar(a: Inventario, b: Inventario): Inventario {
  const total = { ...a };
  for (const item of Object.keys(total) as (keyof Inventario)[]) total[item] += b[item];
  return total;
}

export function entrarNaTorre(jogo: EstadoJogo, andar: number, semente: number): PassoJogo {
  exigirCidade(jogo);
  const { mochila, fica } = separar(jogo.inventario, limiteNaTorre(jogo.reliquia));
  const { estado, acontecimentos } = iniciarIncursao({
    semente,
    andar,
    recorde: jogo.recorde,
    grupo: jogo.grupo,
    idPrincipal: jogo.idPrincipal,
    inventario: mochila,
    invasoes: jogo.invasoes,
    reliquias: jogo.reliquias,
    reliquia: jogo.reliquia,
  });
  return {
    jogo: { ...jogo, inventario: fica, invasoes: estado.invasoes, incursao: estado },
    acontecimentos,
  };
}

export function agirNaTorre(jogo: EstadoJogo, acao: AcaoIncursao): PassoJogo {
  if (!jogo.incursao) throw new Error('O grupo não está na torre');
  const { estado, acontecimentos } = agir(jogo.incursao, acao);
  return {
    jogo: {
      ...jogo,
      incursao: estado,
      invasoes: estado.invasoes,
      reliquias: estado.reliquias,
      recorde: Math.max(jogo.recorde, estado.recorde),
    },
    acontecimentos,
  };
}

/** Traz de volta o grupo e os itens, acomoda quem já estava na cidade e renova a taverna. */
export function voltarACidade(jogo: EstadoJogo, semente: number, agora: number): EstadoJogo {
  const { incursao } = jogo;
  if (!incursao || incursao.situacao === 'explorando') throw new Error('A incursão não terminou');
  let volta: EstadoJogo = {
    ...jogo,
    grupo: incursao.grupo.map((m) => m.personagem),
    inventario: somar(jogo.inventario, incursao.inventario),
    pecas: [...jogo.pecas, ...incursao.pecas],
    incursao: null,
    conquistou: jogo.conquistou || incursao.situacao === 'venceu',
  };
  for (const { personagem, motivo } of incursao.naCidade) {
    volta =
      motivo === 'caido' && volta.grupo.length < GRUPO.maximo
        ? { ...volta, grupo: [...volta.grupo, personagem] }
        : hospedar(volta, personagem, agora);
  }
  // Quem caiu e foi deixado para trás volta ao lugar de antes na linha; quem entrou na torre fica no fim. Entre os
  // que voltam juntos, vale a ordem da torre: o descanso deixa mudá-la.
  const naTorre = incursao.grupo.map((m) => m.personagem.id);
  const fila = naTorre.filter((id) => jogo.grupo.some((p) => p.id === id));
  const ordem = jogo.grupo.map((p) => (naTorre.includes(p.id) ? (fila.shift() ?? p.id) : p.id));
  const lugar = (id: string): number => {
    const i = ordem.indexOf(id);
    return i < 0 ? Infinity : i;
  };
  volta = { ...volta, grupo: [...volta.grupo].sort((a, b) => lugar(a.id) - lugar(b.id)) };
  return incursao.lutasVencidas > 0 ? renovarTaverna(volta, semente) : volta;
}
