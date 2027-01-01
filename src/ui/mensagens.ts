import { ARMADILHAS, INVASORES } from '../engine/dados/balanceamento';
import { BIOMAS } from '../engine/dados/biomas';
import { INIMIGOS } from '../engine/dados/inimigos';
import { EFEITO_DA_RELIQUIA, RELIQUIAS } from '../engine/dados/reliquias';
import { inimigosDoEvento } from '../engine/eventos';
import { biomaDosInvasores } from '../engine/invasores';
import type { Acontecimento, ArmadilhaId, BiomaId, EstadoIncursao, EventoMapa, Inventario, TipoEventoMapa } from '../engine/types';
import { NOME_ITEM, NOME_QUALIDADE, efeitoDoElixir, nomeDaPeca, nomeDoAndar } from './descricoes';

const ACHADO: Record<TipoEventoMapa, string> = {
  luta: 'Inimigos à vista.',
  emboscada: 'Uma emboscada! O grupo percebeu a tempo.',
  boss: 'O guardião da escada está aqui.',
  armadilha: 'Uma armadilha no caminho.',
  bau: 'Um baú.',
  reliquia: 'Um baú diferente de todos os outros!',
  descanso: 'Um acampamento: sente numa das pedras para descansar.',
  aventureiro: 'Alguém perdido na torre.',
  porta_secreta: 'Uma porta secreta!',
  invasores: 'Eles acharam o grupo!',
};

const fracao = (x: number): string => `${(Math.abs(x) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

/** O que cada armadilha faz se o desarme falhar. */
export const AVISO_DA_ARMADILHA: Record<ArmadilhaId, string> = {
  espinhos: `Espinhos: um do grupo perde até ${fracao(ARMADILHAS.espinhos.dano)} da vida.`,
  veneno: `Veneno: todos perdem até ${fracao(ARMADILHAS.veneno.dano * ARMADILHAS.veneno.vezes)} da vida, aos poucos.`,
  gelo: 'Runa de gelo: o grupo anda e luta mais lento até a próxima luta ou o descanso.',
  pedra: 'Pedra no teto: um do grupo cai na hora.',
  alarme: 'Alarme: os inimigos vêm até aqui.',
  jato: `Jato de fogo: quem passa com ele aceso perde ${fracao(ARMADILHAS.jato.dano)} da vida.`,
  dreno: `Runa sombria: todos perdem até ${fracao(ARMADILHAS.dreno.pm)} da mana.`,
  alcapao: 'Alçapão: o grupo cai no andar de baixo e se machuca.',
};

/** O começo tem de caber na faixa de uma linha por cima do mapa. */
export const avisoDeInvasao = (origem: BiomaId | null): string =>
  origem
    ? `Um bando caça o grupo! Desceu a torre: ${BIOMAS.find((b) => b.id === origem)?.nome}.`
    : 'O Reflexo caça o grupo! Os deuses mandaram uma cópia de vocês.';

/** O aviso que trava a tela quando a caçada começa, ou quando o jogo reabre no meio dela. */
export function sobreACacada(e: EstadoIncursao): { titulo: string; linhas: string[] } {
  const origem = biomaDosInvasores(e.andar);
  const evento = e.mapa.eventos.find((ev) => ev.tipo === 'invasores');
  const jaSaiu = evento !== undefined && (e.inimigos[evento.id]?.passos ?? 0) > 0;
  const espera = `Em ${INVASORES.esperaInicialMs / 1000} segundos`;
  const premio = `${NOME_QUALIDADE[INVASORES.minimoPeca]} ou melhor`;
  const fuga =
    'Lutar é uma escolha: o grupo anda mais rápido e pode voltar à cidade pelo cristal, ou vencer o guardião e subir a escada.';
  if (!origem) {
    return {
      titulo: 'O Reflexo caça o grupo!',
      linhas: [
        'Os deuses copiaram vocês: as mesmas habilidades, mais ataque e menos vida e defesa. Ele começa a luta com a vida e a mana que vocês tiverem na hora.',
        `${jaSaiu ? 'Ele já' : `${espera} ele`} está atrás do grupo, sabe onde vocês estão e nunca desiste.`,
        `Vencê-lo dá uma peça ${premio}.`,
        fuga,
      ],
    };
  }
  return {
    titulo: 'O grupo está sendo caçado!',
    linhas: [
      `Um bando desceu a torre atrás de vocês: ${BIOMAS.find((b) => b.id === origem)?.nome}, um bioma acima deste.`,
      `${jaSaiu ? 'Ele já' : `${espera} ele`} está atrás do grupo, sabe onde vocês estão e nunca desiste.`,
      `É mais forte que os inimigos daqui. Vencê-lo dá uma peça ${premio}, do nível de lá de cima.`,
      fuga,
    ],
  };
}

const juntar = (itens: string[]): string =>
  itens.length < 2 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`;

/** Repetidos viram um só com a quantidade: "Slime (2) e Goblin". */
export function listarInimigos(e: EstadoIncursao, evento: EventoMapa): string {
  const contagem = new Map<string, number>();
  for (const chave of inimigosDoEvento(e, evento)) contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
  return juntar(
    [...contagem].map(([chave, n]) => `${INIMIGOS[chave]?.nome ?? chave}${n > 1 ? ` (${n})` : ''}`),
  );
}

function listarConteudo(c: Inventario): string {
  const itens = (Object.keys(NOME_ITEM) as (keyof typeof NOME_ITEM)[])
    .filter((i) => c[i] > 0)
    .map((i) => NOME_ITEM[i].toLowerCase());
  return juntar([`${c.ouro} de ouro`, ...itens]);
}

function sobreAReliquia({ reliquia, alvo, ouro }: Extract<Acontecimento, { tipo: 'reliquia_agiu' }>, nome: (id: string) => string): string {
  const { nome: dela } = RELIQUIAS[reliquia];
  if (reliquia === 'moeda_dragao') return `${dela}: mais ${ouro ?? 0} de ouro.`;
  if (reliquia === 'pena_fenix') return `${dela}: ${nome(alvo ?? '')} está de pé outra vez!`;
  if (reliquia === 'amuleto') return `${dela}: a armadilha não fez efeito!`;
  if (reliquia === 'brasa') return `${dela}: o grupo recuperou ${fracao(EFEITO_DA_RELIQUIA.brasa.pv)} da vida e da mana.`;
  if (reliquia === 'frasco') return `${dela}: a poção não foi gasta.`;
  if (reliquia === 'ancora') return `${dela}: nada ficou na torre.`;
  return `${dela} fez efeito.`;
}

/** Texto do que aconteceu, para o jogador. `null` = não vale uma linha. */
export function narrar(a: Acontecimento, e: EstadoIncursao): string | null {
  const todos = [...e.grupo.map((m) => m.personagem), ...e.naCidade.map((c) => c.personagem)];
  const nome = (id: string): string => todos.find((p) => p.id === id)?.nome ?? id;
  switch (a.tipo) {
    case 'andou':
    case 'fim':
    case 'convite':
      return null;
    case 'revelou':
      return a.evento.armadilha === 'jato' ? 'Um jato de fogo: passe quando ele apagar.' : ACHADO[a.evento.tipo];
    case 'luta':
      return {
        aliado: 'O grupo venceu a luta.',
        empate: 'Ninguém venceu. O grupo recuou e os inimigos continuam lá.',
        inimigo: 'O grupo inteiro caiu.',
      }[a.resultado.vencedor];
    case 'ganhou_xp':
      return `${a.quantidade} de experiência para cada um de pé.`;
    case 'subiu_nivel':
      return `${nome(a.id)} chegou ao nível ${a.nivel}.`;
    case 'perdeu_xp':
      return a.quantidade > 0 ? `${nome(a.id)} perdeu ${a.quantidade} de experiência.` : null;
    case 'recuperou':
      return a.pv === 1
        ? 'O grupo descansou e recuperou toda a vida e a mana.'
        : `O grupo recuperou ${fracao(a.pv)} da vida e ${fracao(a.pm)} da mana.`;
    case 'perdeu_espolio': {
      const itens = (Object.keys(NOME_ITEM) as (keyof typeof NOME_ITEM)[]).filter((i) => a.perdido[i] > 0);
      const perdido = [
        ...(a.perdido.ouro > 0 ? [`${a.perdido.ouro} de ouro`] : []),
        ...itens.map((i) => `${NOME_ITEM[i].toLowerCase()}${a.perdido[i] > 1 ? ` (${a.perdido[i]})` : ''}`),
        ...a.pecas.map(nomeDaPeca),
      ];
      return perdido.length > 0 ? `Ficou na torre: ${juntar(perdido)}.` : null;
    }
    case 'armadilha': {
      if (a.falhou !== undefined) return `${nome(a.falhou)} falhou! ${narrar({ ...a, falhou: undefined }, e)}`;
      if (a.caiu !== undefined) return `Uma pedra caiu do teto e derrubou ${nome(a.caiu)}!`;
      if (a.qual === 'veneno') return 'Veneno! O grupo está envenenado.';
      if (a.qual === 'gelo') return 'Runa de gelo! O grupo ficou lento até a próxima luta ou o descanso.';
      if (a.qual === 'alarme') return a.patrulha ? 'O alarme tocou! Uma patrulha vem vindo.' : 'O alarme tocou! Os inimigos ouviram e vêm vindo.';
      if (a.qual === 'jato') return 'O jato de fogo queimou o grupo!';
      if (a.qual === 'dreno') return 'Runa sombria! Ela sugou a mana do grupo.';
      if (a.qual === 'alcapao') return 'O chão se abriu!';
      return `Armadilha! ${juntar(Object.entries(a.danos).map(([id, dano]) => `${nome(id)} perdeu ${dano}`))} de vida.`;
    }
    case 'armadilha_desarmada':
      return a.por === undefined ? 'O grupo desarmou a armadilha.' : `${nome(a.por)} desarmou a armadilha!`;
    case 'bau':
      return `No baú: ${listarConteudo(a.conteudo)}.`;
    case 'achou_peca':
      return `Achou uma peça ${NOME_QUALIDADE[a.peca.raridade]}: ${nomeDaPeca(a.peca)}.`;
    case 'achou_reliquia':
      return `Uma relíquia: ${RELIQUIAS[a.reliquia].nome}!`;
    case 'teletransportou':
      return `${RELIQUIAS.pedra_eco.nome}: o grupo mudou de lugar.`;
    case 'reliquia_agiu':
      return sobreAReliquia(a, nome);
    case 'usou_pocao':
      if (a.item === 'pocao_reviver') return `${nome(a.alvo)} está de pé outra vez.`;
      if (a.item === 'pocao_mista') return `${nome(a.alvo)} bebeu a poção e tem ${a.pv} de vida e ${a.pm} de mana.`;
      return a.item === 'pocao_mana'
        ? `${nome(a.alvo)} bebeu a poção e tem ${a.pm} de mana.`
        : `${nome(a.alvo)} bebeu a poção e tem ${a.pv} de vida.`;
    case 'usou_elixir':
      return `O grupo bebeu o ${NOME_ITEM[a.item].toLowerCase()}: ${efeitoDoElixir(a.item)}`;
    case 'entrou_no_grupo':
      return `${nome(a.id)} entrou no grupo.`;
    case 'saiu_do_grupo':
      return a.motivo === 'caido'
        ? `${nome(a.id)} não conseguiu seguir e voltou à cidade.`
        : `${nome(a.id)} voltou à cidade.`;
    case 'chave':
      return 'A chave é sua: a porta da escada se abriu.';
    case 'subiu_andar':
      return nomeDoAndar(a.andar);
    case 'caiu_andar':
      return 'O grupo caiu! A escada daqui está aberta.';
    case 'invasao':
      return avisoDeInvasao(a.origem);
  }
}
