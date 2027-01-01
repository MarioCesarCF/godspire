import { executarCombate } from './combate';
import { ARMADILHAS, DERROTA, EXPLORACAO as X, GRUPO, INVENTARIO_VAZIO, ouroDoAndar, tamanhoEsperado } from './dados/balanceamento';
import {
  andarDosInimigos,
  atributosNaTorre,
  aventureiroDoEvento,
  comBonusDoGrupo,
  conseguiuDesarmar,
  conteudoDoBau,
  ehReflexo,
  fichasDosInimigos,
  inimigosDoEvento,
  pecaDoBau,
  pecaDoBoss,
  pecaDosInvasores,
  percebe,
  quemDesarma,
  somaDaSorte,
  raioDaTocha,
  temUtilitaria,
  vivos,
  xpDosInimigos,
} from './eventos';
import {
  alcanca,
  caminho,
  casasIluminadas,
  destinosDoTeletransporte,
  ehLuta,
  ehPerigo,
  ehSegredo,
  noAcampamento,
  passoDoGrupo,
  perigosoPara,
  jatoEm,
  posicaoDe,
  revelada,
  ritmoDoJato,
} from './exploracao';
import { atenderAlarme, avancarTempo, voltarAOrigem } from './inimigos';
import { ANDAR_DO_TOPO, biomaDoAndar } from './dados/biomas';
import { EFEITO_DA_RELIQUIA as R, RELIQUIAS } from './dados/reliquias';
import { espacoDe, serveEm } from './equipamento';
import { biomaDosInvasores, chamarInvasores, contarGuardiao, reflexoDe, reforcar } from './invasores';
import { casaDaQueda, casasDoEvento, comPatrulhas, ehPatrulha, escadaDe, gerarMapa, indiceDe, mesmoPonto, ocupa, vizinhos } from './mapa';
import { atributosFinais, fichaDeCombate } from './personagem';
import { esconderReliquia, plantaDoAndar, porBausExtras, sortearReliquia } from './reliquias';
import { criarRng, derivarSemente, sortear } from './rng';
import type {
  Desfecho,
  AcaoIncursao,
  Acontecimento,
  AndarDeCima,
  Elixir,
  EstadoIncursao,
  EventoMapa,
  FichaCombatente,
  Invasoes,
  Inventario,
  MembroIncursao,
  MotivoSaida,
  Peca,
  Pocao,
  Personagem,
  Ponto,
  ReliquiaId,
  Reliquias,
  Veneno,
} from './types';
import { distribuirXp, perderXp } from './xp';

export interface NovaIncursao {
  semente: number;
  andar: number;
  /** Andar mais alto já pisado pelo jogador. */
  recorde: number;
  grupo: Personagem[];
  idPrincipal: string;
  inventario?: Partial<Inventario>;
  invasoes?: Invasoes;
  reliquias?: Reliquias;
  reliquia?: ReliquiaId | null;
}

export interface Passo {
  estado: EstadoIncursao;
  acontecimentos: Acontecimento[];
}

export function iniciarIncursao(nova: NovaIncursao): Passo {
  if (nova.andar < 1 || nova.andar > Math.max(1, nova.recorde)) {
    throw new Error(`Andar ${nova.andar} ainda não foi pisado`);
  }
  if (nova.grupo.length > GRUPO.maximo) throw new Error(`Grupo de no máximo ${GRUPO.maximo}`);
  if (!nova.grupo.some((p) => p.id === nova.idPrincipal)) throw new Error('Grupo sem o principal');
  const inventario = { ...INVENTARIO_VAZIO, ...nova.inventario };
  const grupo = nova.grupo.map(membroCheio);
  const reliquias = nova.reliquias ?? {};
  const reliquia = nova.reliquia ?? null;
  const estado: EstadoIncursao = {
    semente: nova.semente,
    recorde: Math.max(nova.recorde, nova.andar),
    ...andarNovo({ semente: nova.semente, grupo, buffs: [], invasoes: nova.invasoes ?? {}, reliquias, reliquia }, nova.andar),
    grupo,
    idPrincipal: nova.idPrincipal,
    inventario,
    entrada: { ...inventario },
    pecas: [],
    descansado: false,
    gelado: false,
    buffs: [],
    reliquias,
    reliquia,
    lutasVencidas: 0,
    naCidade: [],
    situacao: 'explorando',
  };
  const acontecimentos: Acontecimento[] = [];
  iluminar(estado, acontecimentos);
  avisarInvasao(estado, acontecimentos);
  return { estado, acontecimentos };
}

/** Tudo o que recomeça a cada andar. */
function andarNovo(e: Pick<EstadoIncursao, 'semente' | 'grupo' | 'buffs' | 'invasoes' | 'reliquias' | 'reliquia'>, andar: number) {
  const { semente } = e;
  const reforco =
    GRUPO.andaresComReforco.some((a) => a === andar) && e.grupo.length < tamanhoEsperado(andar + 1);
  const { mapa: semReliquia, invasoes } = chamarInvasores(semente, andar, e.invasoes, comPatrulhas(gerarMapa(semente, andar, reforco)));
  const comReliquia = esconderReliquia(semente, andar, e.reliquias, somaDaSorte(e), semReliquia);
  const mapa = e.reliquia === 'chave_mestra' ? porBausExtras(semente, andar, comReliquia) : comReliquia;
  return {
    andar,
    mapa,
    invasoes,
    posicao: mapa.entrada,
    reveladas: e.reliquia === 'mapa_arquiteto' ? plantaDoAndar(mapa) : Array<boolean>(mapa.lado ** 2).fill(false),
    conhecidos: [],
    testados: [],
    resolvidos: mapa.eventos.filter(ehPatrulha).map((ev) => ev.id),
    desarmadas: [],
    empates: {},
    temChave: false,
    relogio: 0,
    acima: null,
    convite: null,
    inimigos: {},
    reliquiaUsada: false,
  };
}

function avisarInvasao(e: EstadoIncursao, saida: Acontecimento[]): void {
  if (!e.mapa.eventos.some((ev) => ev.tipo === 'invasores' && !e.resolvidos.includes(ev.id))) return;
  saida.push({ tipo: 'invasao', origem: biomaDosInvasores(e.andar) });
}

function membroCheio(personagem: Personagem): MembroIncursao {
  const { pv, pm } = atributosFinais(personagem);
  return { personagem, pv, pm, perdaCobrada: false, veneno: 0 };
}

/** Aplica uma ação do jogador. Não altera o estado recebido; ação inválida lança erro. */
export function agir(anterior: EstadoIncursao, acao: AcaoIncursao): Passo {
  if (anterior.situacao !== 'explorando') throw new Error('A incursão já terminou');
  if (anterior.convite && acao.tipo !== 'responder_convite') {
    throw new Error('Responda ao aventureiro antes');
  }
  // As funções abaixo alteram esta cópia. O mapa e o andar de cima nunca mudam, então são compartilhados.
  const { mapa, acima, reveladas, ...resto } = anterior;
  const e: EstadoIncursao = { ...structuredClone(resto), mapa, acima, reveladas: [...reveladas] };
  const acontecimentos: Acontecimento[] = [];
  switch (acao.tipo) {
    case 'mover':
      mover(e, acao.destino, acontecimentos);
      break;
    case 'desarmar':
      desarmar(e, acao.evento, acontecimentos);
      break;
    case 'esperar':
      if (!(acao.ms >= 0) || !Number.isFinite(acao.ms)) throw new Error('Tempo inválido');
      esperar(e, acao.ms, acontecimentos);
      break;
    case 'usar_pocao':
      usarPocao(e, acao.item, acao.alvo, acontecimentos);
      break;
    case 'usar_elixir':
      usarElixir(e, acao.item, acontecimentos);
      break;
    case 'descansar':
      descansar(e, acontecimentos);
      break;
    case 'usar_reliquia':
      acenderBrasa(e, acontecimentos);
      break;
    case 'teletransportar':
      teletransportar(e, acao.destino, acontecimentos);
      break;
    case 'preparar':
      exigirDescanso(e);
      preparar(membroDe(e, acao.id), acao.preparo);
      break;
    case 'vestir':
      exigirDescanso(e);
      vestir(e, membroDe(e, acao.id), acao.idPeca);
      break;
    case 'avancar_na_linha':
      exigirDescanso(e);
      avancarNaLinha(e, acao.id);
      break;
    case 'responder_convite':
      responderConvite(e, acao.aceitar, acao.substituir, acontecimentos);
      break;
    case 'subir':
      subir(e, acontecimentos);
      break;
    case 'retornar':
      retornar(e, acontecimentos);
      break;
  }
  return { estado: e, acontecimentos };
}

/** Quem espera na casa de um jato se queima quando ele acende. */
function esperar(e: EstadoIncursao, ms: number, saida: Acontecimento[]): void {
  const jato = jatoEm(e, e.posicao);
  const antes = jato && ritmoDoJato(jato.posicao, e.relogio);
  const { disparou } = passarTempo(e, ms, e.posicao, saida);
  if (!jato || !antes || disparou) return;
  if (ms >= antes.falta + (antes.aceso ? ARMADILHAS.jato.apagadoMs : 0)) queimar(e, jato, saida);
}

function mover(e: EstadoIncursao, destino: Ponto, saida: Acontecimento[]): void {
  const rota = revelada(e, destino) ? caminho(e, destino) : null;
  if (!rota) throw new Error('Destino fora de alcance');
  // Quem já escolheu enfrentar um perigo só para no meio se aparecer outro perigo.
  percorrer(e, rota, rota.some(perigosoPara(e)), saida);
}

/** Chega como quem dá um passo: ilumina e dispara o que houver na casa. Não passa tempo. */
function teletransportar(e: EstadoIncursao, destino: Ponto, saida: Acontecimento[]): void {
  if (!destinosDoTeletransporte(e).some((p) => mesmoPonto(p, destino))) throw new Error('A Pedra do Eco não leva até lá');
  gastarReliquia(e, 'pedra_eco');
  const casaAnterior = e.posicao;
  e.posicao = destino;
  saida.push({ tipo: 'teletransportou' });
  iluminar(e, saida);
  if (dispararEventos(e, casaAnterior, saida)) return;
  const jato = jatoEm(e, destino);
  if (jato && ritmoDoJato(jato.posicao, e.relogio).aceso) queimar(e, jato, saida);
}

/** Tenta quem tem mais chance, e o grupo avança para a casa: se falhou, a armadilha dispara como em quem não a viu. */
function desarmar(e: EstadoIncursao, id: string, saida: Acontecimento[]): void {
  const evento = e.mapa.eventos.find((ev) => ev.id === id);
  const visivel = evento?.tipo === 'armadilha' && evento.armadilha !== 'jato' && e.conhecidos.includes(id) && !e.resolvidos.includes(id);
  const casa = visivel && vizinhos(e.mapa.lado, e.posicao).find((p) => ocupa(evento, p));
  if (!casa) throw new Error('Não há armadilha para desarmar aqui');
  const tentativa = quemDesarma(e);
  if (!tentativa) throw new Error('Ninguém de pé para desarmar');
  const por = tentativa.personagem.id;
  const conseguiu = conseguiuDesarmar(e, evento, tentativa.chance);
  if (conseguiu) marcarDesarmada(e, evento, saida, por);
  percorrer(e, [casa], true, saida, conseguiu ? undefined : por);
}

function marcarDesarmada(e: EstadoIncursao, evento: EventoMapa, saida: Acontecimento[], por?: string): void {
  e.resolvidos.push(evento.id);
  e.desarmadas.push(evento.id);
  saida.push({ tipo: 'armadilha_desarmada', evento, ...(por !== undefined && { por }) });
}

/** `falhou`: quem acabou de tentar desarmar a armadilha da casa. */
function percorrer(e: EstadoIncursao, rota: Ponto[], decidido: boolean, saida: Acontecimento[], falhou?: string): void {
  const andado: Ponto[] = [];
  const inimigos: EstadoIncursao['inimigos'][] = [];
  saida.push({ tipo: 'andou', caminho: andado, inimigos });
  for (const casa of rota) {
    const casaAnterior = e.posicao;
    const { andar, inimigos: osDeAntes } = e;
    // Vale a runa de antes do passo: a que está nesta casa só pega no próximo.
    const ms = passoDoGrupo(e);
    e.posicao = casa;
    andado.push(casa);
    sofrerVeneno(e);
    const novos = iluminar(e, saida);
    let disparou = dispararEventos(e, casaAnterior, saida, falhou);
    // Enquanto o grupo dá o passo, os inimigos também andam.
    if (!disparou && e.situacao === 'explorando') {
      const depois = passarTempo(e, ms, casaAnterior, saida);
      disparou = depois.disparou;
      novos.push(...depois.novos);
      // Vale a hora em que o grupo chega à casa; sair dela não queima.
      const jato = jatoEm(e, casa);
      if (!disparou && jato && ritmoDoJato(jato.posicao, e.relogio).aceso) {
        disparou = true;
        queimar(e, jato, saida);
      }
    }
    // Caiu por um alçapão: a tela ainda mostra os do andar de cima.
    inimigos.push(structuredClone(e.andar === andar ? e.inimigos : osDeAntes));
    if (disparou || novos.some((ev) => !decidido || ehPerigo(ev))) return;
  }
}

/** Os inimigos andam; o que encosta no grupo começa a luta. A tocha mostra quem entrou na luz. */
function passarTempo(
  e: EstadoIncursao,
  ms: number,
  casaAnterior: Ponto,
  saida: Acontecimento[],
): { disparou: boolean; novos: EventoMapa[] } {
  const encostou = avancarTempo(e, ms);
  e.relogio += ms;
  const novos = iluminar(e, saida);
  if (encostou) lutar(e, encostou, casaAnterior, saida);
  return { disparou: encostou !== undefined, novos };
}

/** Revela o que a tocha alcança e testa a PER nos segredos. Devolve o que apareceu de novo. */
function iluminar(e: EstadoIncursao, saida: Acontecimento[]): EventoMapa[] {
  const iluminadas = new Set(
    casasIluminadas(e, raioDaTocha(e)).map((p) => indiceDe(e.mapa.lado, p)),
  );
  for (const i of iluminadas) e.reveladas[i] = true;

  const novos: EventoMapa[] = [];
  for (const evento of e.mapa.eventos) {
    if (e.conhecidos.includes(evento.id) || e.resolvidos.includes(evento.id)) continue;
    const casas = ehLuta(evento) ? [posicaoDe(e, evento)] : casasDoEvento(evento);
    if (!casas.some((p) => iluminadas.has(indiceDe(e.mapa.lado, p)))) continue;
    if (ehSegredo(evento)) {
      if (e.testados.includes(evento.id)) continue;
      e.testados.push(evento.id);
      if (!percebe(e, evento)) continue;
    }
    e.conhecidos.push(evento.id);
    saida.push({ tipo: 'revelou', evento });
    if (evento.tipo === 'armadilha' && temUtilitaria(e, 'desarmar_armadilhas')) {
      marcarDesarmada(e, evento, saida);
    }
    novos.push(evento);
  }
  return novos;
}

/** Resolve os eventos da casa atual. Devolve se algum disparou. */
function dispararEventos(e: EstadoIncursao, casaAnterior: Ponto, saida: Acontecimento[], falhou?: string): boolean {
  let disparou = false;
  for (const evento of e.mapa.eventos) {
    if (e.resolvidos.includes(evento.id) || evento.armadilha === 'jato' || !alcanca(e, evento, e.posicao)) continue;
    if (ehLuta(evento)) {
      disparou = true;
      // Derrota encerra a incursão; empate afasta o grupo da casa.
      if (lutar(e, evento, casaAnterior, saida) !== 'aliado') return true;
    } else if (evento.tipo === 'armadilha') {
      cairNaArmadilha(e, evento, saida, falhou);
      disparou = true;
      // O resto da lista é do andar de onde o grupo caiu.
      if (evento.armadilha === 'alcapao') return true;
    } else if (evento.tipo === 'bau') {
      disparou = true;
      abrirBau(e, evento, saida);
    } else if (evento.tipo === 'reliquia') {
      disparou = true;
      acharReliquia(e, evento, saida);
    } else if (evento.tipo === 'aventureiro') {
      disparou = true;
      e.resolvidos.push(evento.id);
      e.convite = aventureiroDoEvento(e, evento);
      saida.push({ tipo: 'convite', personagem: e.convite });
    }
  }
  return disparou;
}

function lutar(
  e: EstadoIncursao,
  evento: EventoMapa,
  casaAnterior: Ponto,
  saida: Acontecimento[],
): 'aliado' | 'inimigo' | 'empate' {
  const surpresa = evento.tipo === 'emboscada' && !e.conhecidos.includes(evento.id) && e.reliquia !== 'sino';
  const empates = e.empates[evento.id] ?? 0;
  const lutadores = vivos(e);
  const fichas = lutadores.map((m) => fichaDoMembro(e, m));
  const resultado = executarCombate({
    aliados: fichas.map((f, i) => comPunhal(e, evento, { ...f, ...efeitosDeArmadilha(e, lutadores[i]) })),
    // O Reflexo copia o grupo, mas não o que as armadilhas fizeram com ele, nem o Punhal.
    inimigos: ehReflexo(e, evento) ? fichas.map(reflexoDe) : fichasDoEvento(e, evento),
    semente: derivarSemente(e.semente, e.andar, evento.id, 'luta', empates),
    inimigosPrimeiro: surpresa,
    ...(e.reliquia === 'pena_fenix' && !e.reliquiaUsada && { pena: R.pena_fenix.pv }),
  });
  saida.push({ tipo: 'luta', evento, surpresa, resultado });
  const levantado = resultado.log.find((x) => x.tipo === 'reviveu' && x.pena);
  if (levantado?.tipo === 'reviveu' && gastarReliquia(e, 'pena_fenix')) {
    saida.push({ tipo: 'reliquia_agiu', reliquia: 'pena_fenix', alvo: levantado.alvo });
  }
  e.descansado = false;
  e.gelado = false;
  // Por id: as criaturas também estão em `combatentes`, e não levam nada para fora da luta.
  for (const m of lutadores) {
    const c = resultado.combatentes.find((x) => x.id === m.personagem.id);
    if (!c) continue;
    [m.pv, m.pm] = [c.pv, c.pm];
    m.veneno = c.venenos.find((v) => v.origem === VENENO_DE_ARMADILHA)?.turnosRestantes ?? 0;
  }

  if (resultado.vencedor === 'inimigo') {
    encerrar(e, 'derrotado', saida);
  } else if (resultado.vencedor === 'empate') {
    e.empates[evento.id] = empates + 1;
    if (!e.conhecidos.includes(evento.id)) e.conhecidos.push(evento.id);
    e.posicao = casaAnterior;
    voltarAOrigem(e, evento);
  } else {
    e.lutasVencidas++;
    e.resolvidos.push(evento.id);
    receberXp(e, Math.round(xpDosInimigos(e, evento) * (e.reliquia === 'ampulheta' ? 1 + R.ampulheta.xp : 1)), saida);
    const daVitoria = temUtilitaria(e, 'cozinhar') ? X.recuperacaoCozinhar : X.recuperacaoAposLuta;
    const fracao = e.reliquia === 'calice' ? { pv: daVitoria.pv + R.calice.pv, pm: daVitoria.pm + R.calice.pm } : daVitoria;
    for (const m of vivos(e)) recuperar(e, m, fracao);
    saida.push({ tipo: 'recuperou', ...fracao });
    reliquiaDaVitoria(e, saida);
    if (evento.tipo === 'boss') {
      e.temChave = true;
      saida.push({ tipo: 'chave' });
      e.invasoes = contarGuardiao(e.andar, e.invasoes);
      guardarPeca(e, pecaDoBoss(e, evento), saida);
    }
    if (evento.tipo === 'invasores') guardarPeca(e, pecaDosInvasores(e, evento), saida);
  }
  return resultado.vencedor;
}

/** O que a relíquia faz logo depois de uma luta vencida. */
function reliquiaDaVitoria(e: EstadoIncursao, saida: Acontecimento[]): void {
  if (e.reliquia === 'moeda_dragao') {
    const ouro = Math.round(ouroDoAndar(e.andar) * R.moeda_dragao.porLuta);
    e.inventario.ouro += ouro;
    saida.push({ tipo: 'reliquia_agiu', reliquia: 'moeda_dragao', ouro });
  }
  const caido = e.grupo.find((m) => m.pv === 0);
  if (!caido || !gastarReliquia(e, 'pena_fenix')) return;
  caido.pv = Math.max(1, Math.round(atributosNaTorre(e, caido.personagem).pv * R.pena_fenix.pv));
  caido.perdaCobrada = false;
  caido.veneno = 0;
  saida.push({ tipo: 'reliquia_agiu', reliquia: 'pena_fenix', alvo: caido.personagem.id });
}

/** Gasta o uso do andar, se esta é a equipada e ele ainda não foi gasto. */
function gastarReliquia(e: EstadoIncursao, id: ReliquiaId): boolean {
  if (e.reliquia !== id || e.reliquiaUsada) return false;
  e.reliquiaUsada = true;
  return true;
}

function fichasDoEvento(e: EstadoIncursao, evento: EventoMapa): FichaCombatente[] {
  const fichas = fichasDosInimigos(inimigosDoEvento(e, evento), andarDosInimigos(e, evento));
  if (evento.tipo === 'invasores') return fichas.map((f) => reforcar(f, e.andar));
  // O primeiro do encontro de chefe é o chefe.
  return fichas.map((f, i) => (evento.tipo === 'boss' && i === 0 ? { ...f, chefe: true as const } : f));
}

function fichaDoMembro(e: EstadoIncursao, m: MembroIncursao): FichaCombatente {
  const ficha = fichaDeCombate(m.personagem);
  ficha.atributos = comBonusDoGrupo(e, ficha.atributos);
  if (e.reliquia === 'presa') {
    ficha.passivasExtras = [{ id: 'presa', nome: RELIQUIAS.presa.nome, tipo: 'passiva', efeito: { tipo: 'bonus', em: 'dano_na_fraqueza', valor: R.presa.danoNaFraqueza } }];
  }
  if (e.descansado && temUtilitaria(e, 'ferreiro')) {
    ficha.atributos.def = Math.round(ficha.atributos.def * (1 + X.bonusDefFerreiro));
  }
  return { ...ficha, pvAtual: m.pv, pmAtual: m.pm };
}

/** Só contra guardião, grande chefe e caçadores. */
function comPunhal(e: EstadoIncursao, evento: EventoMapa, ficha: FichaCombatente): FichaCombatente {
  if (e.reliquia === 'punhal' && (evento.tipo === 'boss' || evento.tipo === 'invasores')) {
    const { atq, atm } = ficha.atributos;
    const fator = 1 + R.punhal.ataque;
    return { ...ficha, atributos: { ...ficha.atributos, atq: Math.round(atq * fator), atm: Math.round(atm * fator) } };
  }
  return ficha;
}

const VENENO_DE_ARMADILHA = 'armadilha_veneno';

const danoDoVeneno = (e: EstadoIncursao, m: MembroIncursao): number =>
  Math.max(1, Math.round(atributosNaTorre(e, m.personagem).pv * ARMADILHAS.veneno.dano));

/** O que o grupo traz das armadilhas para dentro da luta. */
export function efeitosDeArmadilha(e: EstadoIncursao, m: MembroIncursao | undefined): Pick<FichaCombatente, 'venenos' | 'modificadores'> {
  const { agi, turnos } = ARMADILHAS.gelo;
  const venenos: Veneno[] =
    m && m.veneno > 0 ? [{ dano: danoDoVeneno(e, m), turnosRestantes: m.veneno, origem: VENENO_DE_ARMADILHA }] : [];
  return {
    venenos,
    // O +1 é o do combate: o turno em que o efeito vence não conta.
    modificadores: e.gelado ? [{ atributo: 'agi', valor: agi, turnosRestantes: turnos + 1, origem: 'armadilha_gelo' }] : [],
  };
}

/** A cada passo do grupo. Fora da luta, o veneno não derruba. */
function sofrerVeneno(e: EstadoIncursao): void {
  for (const m of vivos(e)) {
    if (m.veneno === 0) continue;
    m.veneno--;
    m.pv = Math.max(1, m.pv - danoDoVeneno(e, m));
  }
}

/** Quem sobe de nível ganha o PV e o PM que o máximo aumentou e, de pé, recupera um pouco mais. */
function receberXp(e: EstadoIncursao, quantidade: number, saida: Acontecimento[]): void {
  saida.push({ tipo: 'ganhou_xp', quantidade });
  const sobreviventes = vivos(e).map((m) => m.personagem.id);
  const depois = distribuirXp(e.grupo.map((m) => m.personagem), sobreviventes, quantidade, e.andar);
  e.grupo.forEach((m, i) => {
    const novo = depois[i];
    if (!novo) return;
    const anterior = m.personagem;
    m.personagem = novo;
    if (novo.nivel <= anterior.nivel) return;
    const [antes, agora] = [atributosNaTorre(e, anterior), atributosNaTorre(e, novo)];
    const dePe = m.pv > 0;
    m.pv += agora.pv - antes.pv;
    m.pm += agora.pm - antes.pm;
    if (dePe) recuperar(e, m, X.recuperacaoAoSubirNivel);
    saida.push({ tipo: 'subiu_nivel', id: novo.id, nivel: novo.nivel });
  });
}

function recuperar(e: EstadoIncursao, m: MembroIncursao, fracao: { pv: number; pm: number }): void {
  const maximo = atributosNaTorre(e, m.personagem);
  m.pv = Math.min(maximo.pv, m.pv + Math.round(maximo.pv * fracao.pv));
  m.pm = Math.min(maximo.pm, m.pm + Math.round(maximo.pm * fracao.pm));
}

/** Só a pedra derruba, e nunca o último de pé. */
function cairNaArmadilha(e: EstadoIncursao, evento: EventoMapa, saida: Acontecimento[], falhou?: string): void {
  const qual = evento.armadilha ?? 'espinhos';
  e.resolvidos.push(evento.id);
  if (gastarReliquia(e, 'amuleto')) {
    // Fica no chão como uma desarmada: não fez mal a ninguém.
    e.desarmadas.push(evento.id);
    saida.push({ tipo: 'reliquia_agiu', reliquia: 'amuleto' });
    return;
  }
  const danos: Record<string, number> = {};
  const mana: Record<string, number> = {};
  let caiu: string | undefined;
  let patrulha = false;
  const ferir = (m: MembroIncursao, fracao: number): void => {
    danos[m.personagem.id] = ferirSemDerrubar(e, m, fracao);
  };
  const dePe = vivos(e);
  const alvo = sortear(criarRng(derivarSemente(e.semente, e.andar, evento.id, 'alvo')), dePe);
  if (qual === 'espinhos') {
    ferir(alvo, ARMADILHAS.espinhos.dano);
  } else if (qual === 'veneno') {
    for (const m of dePe) m.veneno = ARMADILHAS.veneno.vezes;
  } else if (qual === 'gelo') {
    e.gelado = true;
  } else if (qual === 'alarme') {
    patrulha = atenderAlarme(e, evento);
  } else if (qual === 'dreno') {
    for (const m of dePe) {
      const perda = Math.min(m.pm, Math.round(atributosNaTorre(e, m.personagem).pm * ARMADILHAS.dreno.pm));
      m.pm -= perda;
      mana[m.personagem.id] = perda;
    }
  } else if (qual === 'alcapao') {
    for (const m of dePe) ferir(m, ARMADILHAS.alcapao.dano);
  } else if (dePe.length === 1) {
    ferir(alvo, ARMADILHAS.pedra.dano);
  } else {
    caiu = alvo.personagem.id;
    danos[caiu] = alvo.pv;
    alvo.pv = 0;
    alvo.veneno = 0;
  }
  saida.push({ tipo: 'armadilha', evento, qual, danos, ...(qual === 'dreno' && { mana }), ...(patrulha && { patrulha }), ...(caiu !== undefined && { caiu }), ...(falhou !== undefined && { falhou }) });
  if (qual === 'alcapao') cairUmAndar(e, saida);
}

/** Tira esta fração da vida máxima, mas quem está de pé continua. Devolve quanto tirou. */
function ferirSemDerrubar(e: EstadoIncursao, m: MembroIncursao, fracao: number): number {
  const dano = Math.min(Math.round(atributosNaTorre(e, m.personagem).pv * fracao), m.pv - 1);
  m.pv -= dano;
  return dano;
}

function queimar(e: EstadoIncursao, evento: EventoMapa, saida: Acontecimento[]): void {
  const danos = Object.fromEntries(vivos(e).map((m) => [m.personagem.id, ferirSemDerrubar(e, m, ARMADILHAS.jato.dano)]));
  saida.push({ tipo: 'armadilha', evento, qual: 'jato', danos });
}

/**
 * O andar de baixo já foi vencido: o guardião não está lá e a porta segue aberta. Só os inimigos comuns voltaram. O de
 * cima fica guardado como está.
 */
function cairUmAndar(e: EstadoIncursao, saida: Acontecimento[]): void {
  const { mapa, reveladas, conhecidos, testados, resolvidos, desarmadas, empates, temChave, relogio } = e;
  const acima: AndarDeCima = { andar: e.andar, mapa, reveladas, conhecidos, testados, resolvidos, desarmadas, empates, temChave, relogio };
  const inteiro = gerarMapa(e.semente, e.andar - 1);
  const embaixo = { ...inteiro, eventos: inteiro.eventos.filter((ev) => ehLuta(ev)) };
  Object.assign(e, {
    andar: e.andar - 1,
    mapa: embaixo,
    posicao: casaDaQueda(embaixo, e.posicao),
    reveladas: Array<boolean>(embaixo.lado ** 2).fill(false),
    conhecidos: [],
    testados: [],
    resolvidos: embaixo.eventos.filter((ev) => ev.tipo === 'boss').map((ev) => ev.id),
    desarmadas: [],
    empates: {},
    temChave: true,
    relogio: 0,
    inimigos: {},
    acima,
  } satisfies Partial<EstadoIncursao>);
  saida.push({ tipo: 'caiu_andar', andar: e.andar });
  iluminar(e, saida);
}

function abrirBau(e: EstadoIncursao, evento: EventoMapa, saida: Acontecimento[]): void {
  const conteudo = conteudoDoBau(e, evento);
  for (const item of Object.keys(conteudo) as (keyof Inventario)[]) {
    e.inventario[item] += conteudo[item];
  }
  e.resolvidos.push(evento.id);
  saida.push({ tipo: 'bau', conteudo });
  guardarPeca(e, pecaDoBau(e, evento), saida);
}

/** É do jogador assim que o baú abre, mas só dá para equipar na cidade. */
function acharReliquia(e: EstadoIncursao, evento: EventoMapa, saida: Acontecimento[]): void {
  const bioma = biomaDoAndar(e.andar).id;
  const reliquia = sortearReliquia(e.semente, e.andar, evento.id, e.reliquias);
  e.reliquias = { ...e.reliquias, [bioma]: reliquia };
  e.resolvidos.push(evento.id);
  saida.push({ tipo: 'achou_reliquia', reliquia, bioma });
}

function guardarPeca(e: EstadoIncursao, peca: Peca | null, saida: Acontecimento[]): void {
  if (!peca) return;
  e.pecas.push(peca);
  saida.push({ tipo: 'achou_peca', peca });
}

function usarPocao(
  e: EstadoIncursao,
  item: Pocao,
  alvo: string,
  saida: Acontecimento[],
): void {
  const m = e.grupo.find((g) => g.personagem.id === alvo);
  if (!m) throw new Error(`${alvo} não está no grupo`);
  if (e.inventario[item] < 1) throw new Error('Item em falta');
  if ((item === 'pocao_reviver') !== (m.pv === 0)) {
    throw new Error(m.pv === 0 ? 'Personagem caído precisa ser revivido' : 'Personagem está de pé');
  }
  const maximo = atributosNaTorre(e, m.personagem);
  const vida = item === 'pocao_mista' || item === 'pocao_vida' ? X.pocaoVida : item === 'pocao_reviver' ? X.pocaoReviver : 0;
  const mana = item === 'pocao_mista' || item === 'pocao_mana' ? X.pocaoMana : 0;
  if ((vida === 0 || (m.pv >= maximo.pv && m.veneno === 0)) && (mana === 0 || m.pm >= maximo.pm)) {
    throw new Error('Já está tudo cheio');
  }
  m.pv = Math.min(maximo.pv, m.pv + Math.round(maximo.pv * vida));
  m.pm = Math.min(maximo.pm, m.pm + Math.round(maximo.pm * mana));
  if (vida > 0) {
    m.perdaCobrada = false;
    m.veneno = 0;
  }
  const deGraca = gastarReliquia(e, 'frasco');
  if (!deGraca) e.inventario[item]--;
  saida.push({ tipo: 'usou_pocao', item, alvo, pv: m.pv, pm: m.pm });
  if (deGraca) saida.push({ tipo: 'reliquia_agiu', reliquia: 'frasco' });
}

/** Vale até o grupo sair da torre. O de vida também soma ao PV atual o que o máximo cresceu. */
function usarElixir(e: EstadoIncursao, item: Elixir, saida: Acontecimento[]): void {
  if (e.inventario[item] < 1) throw new Error('Item em falta');
  if (e.buffs.includes(item)) throw new Error('O efeito deste elixir já está valendo');
  const antes = e.grupo.map((m) => atributosNaTorre(e, m.personagem));
  e.buffs.push(item);
  e.grupo.forEach((m, i) => {
    if (m.pv === 0) return;
    m.pv += atributosNaTorre(e, m.personagem).pv - (antes[i]?.pv ?? 0);
  });
  e.inventario[item]--;
  saida.push({ tipo: 'usou_elixir', item });
}

/** A Brasa Eterna recupera quem está de pé, em qualquer lugar. */
function acenderBrasa(e: EstadoIncursao, saida: Acontecimento[]): void {
  if (e.reliquia !== 'brasa') throw new Error('A relíquia equipada não se usa assim');
  if (e.reliquiaUsada) throw new Error('A relíquia já foi usada neste andar');
  const cheio = (m: MembroIncursao): boolean => {
    const maximo = atributosNaTorre(e, m.personagem);
    return m.pv >= maximo.pv && m.pm >= maximo.pm;
  };
  if (vivos(e).every(cheio)) throw new Error('Já está tudo cheio');
  gastarReliquia(e, 'brasa');
  for (const m of vivos(e)) recuperar(e, m, R.brasa);
  saida.push({ tipo: 'reliquia_agiu', reliquia: 'brasa' });
}

function descansar(e: EstadoIncursao, saida: Acontecimento[]): void {
  const lugar = noAcampamento(e);
  if (!lugar || !podeDescansar(e)) throw new Error('Não há onde descansar aqui');
  const tudo = { pv: 1, pm: 1 };
  for (const m of vivos(e)) {
    recuperar(e, m, tudo);
    m.veneno = 0;
  }
  e.descansado = true;
  e.gelado = false;
  e.resolvidos.push(lugar.id);
  saida.push({ tipo: 'recuperou', ...tudo });
}

/** Numa pedra do acampamento, uma vez por andar. */
export function podeDescansar(e: EstadoIncursao): boolean {
  const lugar = noAcampamento(e);
  return lugar !== undefined && !e.resolvidos.includes(lugar.id);
}

/** Numa pedra do acampamento, depois de descansar: o grupo muda habilidades, ordem e peças quantas vezes quiser. */
export function podePreparar(e: EstadoIncursao): boolean {
  const lugar = noAcampamento(e);
  return lugar !== undefined && e.resolvidos.includes(lugar.id);
}

function exigirDescanso(e: EstadoIncursao): void {
  if (!podePreparar(e)) throw new Error('Só dá para preparar o grupo no acampamento, depois de descansar');
}

function membroDe(e: EstadoIncursao, id: string): MembroIncursao {
  const m = e.grupo.find((x) => x.personagem.id === id);
  if (!m) throw new Error(`${id} não está no grupo`);
  return m;
}

function preparar(m: MembroIncursao, preparo: Pick<Personagem, 'sequencia' | 'passivas'>): void {
  const novo = { ...m.personagem, ...preparo };
  fichaDeCombate(novo);
  m.personagem = novo;
}

/** Como ao subir de nível, PV e PM acompanham o que o máximo mudou; quem está de pé não cai por isso. */
function vestir(e: EstadoIncursao, m: MembroIncursao, idPeca: string): void {
  const peca = e.pecas.find((x) => x.id === idPeca);
  if (!peca) throw new Error(`${idPeca} não está na mochila`);
  if (!serveEm(peca, m.personagem)) throw new Error(`${peca.nome} não serve em ${m.personagem.nome}`);
  const espaco = espacoDe(peca);
  const antes = atributosNaTorre(e, m.personagem);
  const tirada = m.personagem[espaco];
  e.pecas = [...e.pecas.filter((x) => x !== peca), ...(tirada ? [tirada] : [])];
  m.personagem = { ...m.personagem, [espaco]: peca };
  const agora = atributosNaTorre(e, m.personagem);
  const dePe = m.pv > 0;
  m.pv = Math.min(agora.pv, Math.max(dePe ? 1 : 0, m.pv + agora.pv - antes.pv));
  m.pm = Math.min(agora.pm, Math.max(0, m.pm + agora.pm - antes.pm));
}

function avancarNaLinha(e: EstadoIncursao, id: string): void {
  const i = e.grupo.findIndex((m) => m.personagem.id === id);
  const [atual, daFrente] = [e.grupo[i], e.grupo[i - 1]];
  if (!atual || !daFrente) return;
  e.grupo.splice(i - 1, 2, atual, daFrente);
}

function responderConvite(
  e: EstadoIncursao,
  aceitar: boolean,
  substituir: string | undefined,
  saida: Acontecimento[],
): void {
  const novo = e.convite;
  if (!novo) throw new Error('Nenhum aventureiro esperando');
  if (aceitar) {
    if (substituir !== undefined) {
      const i = e.grupo.findIndex((m) => m.personagem.id === substituir);
      if (i < 0) throw new Error(`${substituir} não está no grupo`);
      if (substituir === e.idPrincipal) throw new Error('O principal nunca sai do grupo');
      mandarParaCidade(e, i, 'retirado', saida);
    }
    if (e.grupo.length >= GRUPO.maximo) throw new Error('Grupo cheio: escolha quem sai');
    e.grupo.push(membroCheio(novo));
    saida.push({ tipo: 'entrou_no_grupo', id: novo.id });
  }
  e.convite = null;
}

function mandarParaCidade(
  e: EstadoIncursao,
  indice: number,
  motivo: MotivoSaida,
  saida: Acontecimento[],
): void {
  const [m] = e.grupo.splice(indice, 1);
  if (!m) return;
  cobrarQueda(e, m, saida);
  e.naCidade.push({ personagem: m.personagem, motivo });
  saida.push({ tipo: 'saiu_do_grupo', id: m.personagem.id, motivo });
}

/** Perda de XP de quem está caído, uma vez por queda. */
function cobrarQueda(e: EstadoIncursao, m: MembroIncursao, saida: Acontecimento[]): void {
  if (m.pv > 0 || m.perdaCobrada) return;
  const depois = perderXp(m.personagem, e.andar);
  saida.push({ tipo: 'perdeu_xp', id: depois.id, quantidade: m.personagem.xp - depois.xp });
  m.personagem = depois;
  m.perdaCobrada = true;
}

function subir(e: EstadoIncursao, saida: Acontecimento[]): void {
  const escada = escadaDe(e.mapa);
  if (!e.temChave) throw new Error('Falta a chave do boss');
  if (!escada || !mesmoPonto(escada.pe, e.posicao)) throw new Error('A escada fica na sala do boss');
  if (e.andar >= ANDAR_DO_TOPO) {
    encerrar(e, 'venceu', saida);
    return;
  }
  for (let i = e.grupo.length - 1; i >= 0; i--) {
    const m = e.grupo[i];
    if (!m || m.pv > 0) continue;
    // O principal nunca sai: segue caído até ser revivido.
    if (m.personagem.id === e.idPrincipal) cobrarQueda(e, m, saida);
    else mandarParaCidade(e, i, 'caido', saida);
  }
  // De volta ao andar de onde caiu, ele está como ficou, e os inimigos dele, nas suas casas.
  if (e.acima) Object.assign(e, { ...structuredClone({ ...e.acima, mapa: null }), mapa: e.acima.mapa, posicao: e.acima.mapa.entrada, inimigos: {}, acima: null });
  else Object.assign(e, andarNovo(e, e.andar + 1));
  e.recorde = Math.max(e.recorde, e.andar);
  saida.push({ tipo: 'subiu_andar', andar: e.andar });
  iluminar(e, saida);
  avisarInvasao(e, saida);
}

/** O cristal de retorno é de todo grupo e não se gasta. */
function retornar(e: EstadoIncursao, saida: Acontecimento[]): void {
  encerrar(e, 'saiu', saida);
}

function encerrar(e: EstadoIncursao, situacao: Desfecho, saida: Acontecimento[]): void {
  for (const m of e.grupo) cobrarQueda(e, m, saida);
  if (situacao === 'derrotado') {
    if (e.reliquia === 'ancora') saida.push({ tipo: 'reliquia_agiu', reliquia: 'ancora' });
    else perderEspolio(e, saida);
  }
  e.situacao = situacao;
  saida.push({ tipo: 'fim', situacao });
}

/** Fica na torre o que se achou: volta no máximo o que o grupo trouxe, e do ouro, menos uma parte. */
function perderEspolio(e: EstadoIncursao, saida: Acontecimento[]): void {
  const perdido = { ...INVENTARIO_VAZIO };
  for (const item of Object.keys(perdido) as (keyof Inventario)[]) {
    const fica =
      item === 'ouro'
        ? Math.round(e.entrada.ouro * (1 - DERROTA.perdaOuroDaEntrada))
        : e.entrada[item];
    perdido[item] = Math.max(0, e.inventario[item] - fica);
    e.inventario[item] -= perdido[item];
  }
  saida.push({ tipo: 'perdeu_espolio', perdido, pecas: e.pecas });
  e.pecas = [];
}
