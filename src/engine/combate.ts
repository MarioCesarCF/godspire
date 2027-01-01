import { ATAQUE_BASICO, BALANCEAMENTO as B } from './dados/balanceamento';
import { CRIATURAS } from './dados/criaturas';
import { habilidade as buscarHabilidade } from './dados/habilidades';
import { criarRng, sortear, type Rng } from './rng';
import type {
  Atributo,
  Atributos,
  Bonus,
  Combatente,
  CriaturaId,
  Efeito,
  Elemento,
  EventoCombate,
  FichaCombatente,
  HabilidadeAtiva,
  HabilidadePassiva,
  Lado,
  Natureza,
  Reacao,
  ResultadoCombate,
} from './types';

export interface EntradaCombate {
  aliados: FichaCombatente[];
  inimigos: FichaCombatente[];
  semente: number;
  /** Emboscada: cada inimigo age uma vez antes do grupo. */
  inimigosPrimeiro?: boolean;
  /** Pena da Fênix: o primeiro personagem do grupo que cair levanta na hora, uma vez, com essa fração da vida. */
  pena?: number;
}

/** Roda o combate inteiro de forma determinística: mesma entrada → mesmo resultado. */
export function executarCombate(entrada: EntradaCombate): ResultadoCombate {
  const rng = criarRng(entrada.semente);
  const combatentes = [
    ...entrada.aliados.map((f) => criarCombatente(f, 'aliado', rng)),
    ...entrada.inimigos.map((f) => criarCombatente(f, 'inimigo', rng)),
  ];
  if (entrada.inimigosPrimeiro) {
    for (const c of combatentes) if (c.lado === 'inimigo') c.proximaAcao = 0;
  }
  const inicio = combatentes.map(({ pv, pm }) => ({ pv, pm }));
  const log: EventoCombate[] = combatentes.flatMap(efeitosTrazidos);
  let acoes = 0;
  let vencedor = verificarVencedor(combatentes);
  let pena = entrada.pena;

  while (!vencedor && acoes < B.limiteAcoes) {
    const ator = proximoAtor(combatentes);
    const agora = ator.proximaAcao;
    agirTurno(ator, combatentes, rng, log);
    const caido = pena && combatentes.find((c) => c.lado === 'aliado' && !c.invocador && !vivo(c));
    if (pena && caido) {
      levantar(caido, pena, agora, log, true);
      pena = undefined;
    }
    // As criaturas são vezes a mais: não encurtam a luta de quem as chamou.
    if (!ator.invocador) acoes++;
    vencedor = verificarVencedor(combatentes);
  }

  const final = vencedor ?? 'empate';
  log.push({ tipo: 'fim', vencedor: final });
  return { vencedor: final, acoes, inicio, log, combatentes };
}

/** O log conta o que já age sobre alguém na entrada, para a tela mostrar desde o começo. */
function efeitosTrazidos(c: Combatente): EventoCombate[] {
  return [
    ...c.venenos.map((v) => ({ tipo: 'veneno', alvo: c.id, dano: v.dano, duracao: v.turnosRestantes, origem: v.origem }) as const),
    ...c.modificadores.map(({ atributo, valor, turnosRestantes, origem }) =>
      ({ tipo: 'modificador', alvo: c.id, atributo, valor, duracao: turnosRestantes - 1, origem }) as const),
  ];
}

function criarCombatente(ficha: FichaCombatente, lado: Lado, rng: Rng): Combatente {
  const passivas = [...(ficha.passivas ?? []).map((id) => buscarHabilidade(id, 'passiva')), ...(ficha.passivasExtras ?? [])];
  const base = aplicarPassivasDeAtributo(ficha.atributos, passivas);
  const combatente: Combatente = {
    id: ficha.id,
    nome: ficha.nome,
    lado,
    base,
    pv: Math.min(ficha.pvAtual ?? base.pv, base.pv),
    pm: Math.min(ficha.pmAtual ?? base.pm, base.pm),
    sequencia: ficha.sequencia.length > 0 ? [...ficha.sequencia] : [ficha.basico ?? ATAQUE_BASICO],
    posicaoSequencia: 0,
    turno: 0,
    ...(ficha.sorteado && { sorteado: { habilidade: ficha.sorteado.habilidade, em: turnosSorteados(rng, ficha.sorteado) } }),
    basico: ficha.basico ?? ATAQUE_BASICO,
    proximaAcao: 0,
    modificadores: (ficha.modificadores ?? []).map((m) => ({ ...m })),
    venenos: (ficha.venenos ?? []).map((v) => ({ ...v })),
    passivas,
    ...(ficha.elementoArma && { elementoArma: ficha.elementoArma }),
    ...(ficha.fraqueza && { fraqueza: ficha.fraqueza }),
    ...(ficha.resistencia && { resistencia: ficha.resistencia }),
    ...(ficha.chefe && { chefe: ficha.chefe }),
  };
  combatente.proximaAcao = intervaloAcao(atributoEfetivo(combatente, 'agi'));
  return combatente;
}

/** Sorteia entre menos turnos e depois abre um de folga entre eles: nunca caem dois seguidos. */
function turnosSorteados(rng: Rng, { vezes, turnos }: NonNullable<FichaCombatente['sorteado']>): number[] {
  const opcoes = Array.from({ length: turnos - vezes + 1 }, (_, i) => i);
  return rng.embaralhar(opcoes).slice(0, vezes).sort((a, b) => a - b).map((t, i) => t + i);
}

export function aplicarPassivasDeAtributo(
  atributos: Atributos,
  passivas: HabilidadePassiva[],
): Atributos {
  const base = { ...atributos };
  for (const { efeito } of passivas) {
    if (efeito.tipo !== 'atributo') continue;
    base[efeito.atributo] += Math.round(atributos[efeito.atributo] * efeito.valor);
  }
  return base;
}

/** Atributo com buffs/debuffs aplicados. PV e PM máximos são sempre os da base. */
export function atributoEfetivo(c: Combatente, atributo: Atributo): number {
  const soma = c.modificadores
    .filter((m) => m.atributo === atributo)
    .reduce((total, m) => total + m.valor, 0);
  return Math.max(0, c.base[atributo] * (1 + soma));
}

function intervaloAcao(agi: number): number {
  return B.tempoPorAcao / Math.max(1, agi);
}

const vivo = (c: Combatente): boolean => c.pv > 0;

/** A criatura ajuda, mas não segura a luta sozinha: o lado sem ninguém de pé além delas perdeu. */
function verificarVencedor(cs: Combatente[]): Lado | null {
  if (!cs.some((c) => c.lado === 'aliado' && !c.invocador && vivo(c))) return 'inimigo';
  if (!cs.some((c) => c.lado === 'inimigo' && !c.invocador && vivo(c))) return 'aliado';
  return null;
}

/** Menor tempo de próxima ação; empate fica com quem entrou primeiro. */
function proximoAtor(cs: Combatente[]): Combatente {
  let escolhido: Combatente | undefined;
  for (const c of cs) {
    if (vivo(c) && (!escolhido || c.proximaAcao < escolhido.proximaAcao)) escolhido = c;
  }
  if (!escolhido) throw new Error('Nenhum combatente vivo');
  return escolhido;
}

function agirTurno(ator: Combatente, cs: Combatente[], rng: Rng, log: EventoCombate[]): void {
  // Modificadores contam turnos do próprio dono: expiram no início do turno dele.
  for (const m of ator.modificadores) m.turnosRestantes--;
  ator.modificadores = ator.modificadores.filter((m) => m.turnosRestantes > 0);
  if (ator.ferida && --ator.ferida.turnosRestantes <= 0) delete ator.ferida;

  sofrerVenenos(ator, log);
  if (!vivo(ator)) return;

  if (ator.preso) {
    delete ator.preso;
    log.push({ tipo: 'perdeu_vez', alvo: ator.id });
    ator.proximaAcao += intervaloAcao(atributoEfetivo(ator, 'agi'));
    return;
  }

  const id = proximoGolpe(ator);
  const { habilidade, semPm } = escolherHabilidade(ator, id);
  ator.pm -= habilidade.custoPm;
  log.push({ tipo: 'acao', tempo: ator.proximaAcao, ator: ator.id, habilidade: habilidade.id, semPm });

  for (const alvo of escolherAlvos(ator, habilidade, cs, rng)) {
    let acertou = true;
    for (const efeito of habilidade.efeitos) {
      if (efeito.tipo === 'invocar') {
        invocar(ator, efeito.criatura, cs, log);
        continue;
      }
      if (!vivo(alvo) && efeito.tipo !== 'reviver') break;
      // Golpe esquivado não aplica o efeito que vem junto; golpes múltiplos testam um a um.
      if (!acertou && efeito.tipo !== 'dano') continue;
      const emSi = efeito.tipo === 'modificador' && efeito.emSi;
      acertou = aplicarEfeito(ator, emSi ? ator : alvo, efeito, habilidade.id, rng, log);
    }
  }

  ator.proximaAcao += intervaloAcao(atributoEfetivo(ator, 'agi'));
}

/** O golpe sorteado entra no meio da sequência, que segue de onde estava. */
function proximoGolpe(ator: Combatente): string {
  if (ator.sorteado?.em.includes(ator.turno++)) return ator.sorteado.habilidade;
  return ator.sequencia[ator.posicaoSequencia++ % ator.sequencia.length] ?? ator.basico;
}

/** Cada veneno tira PV no início do turno da vítima e pode derrubá-la antes de agir. */
function sofrerVenenos(c: Combatente, log: EventoCombate[]): void {
  for (const v of c.venenos) {
    v.turnosRestantes--;
    c.pv = Math.max(0, c.pv - v.dano);
    log.push({ tipo: 'dano_veneno', alvo: c.id, valor: v.dano, pvRestante: c.pv });
    if (!vivo(c)) return cair(c, log);
  }
  c.venenos = c.venenos.filter((v) => v.turnosRestantes > 0);
}

function cair(c: Combatente, log: EventoCombate[]): void {
  c.modificadores = [];
  c.venenos = [];
  delete c.preso;
  delete c.ferida;
  log.push({ tipo: 'queda', alvo: c.id });
}

function escolherHabilidade(
  ator: Combatente,
  id: string,
): { habilidade: HabilidadeAtiva; semPm: boolean } {
  const habilidade = buscarHabilidade(id, 'ativa');
  if (habilidade.custoPm <= ator.pm) return { habilidade, semPm: false };
  return { habilidade: buscarHabilidade(ator.basico, 'ativa'), semPm: true };
}

/** De pé, na ordem da linha: as criaturas da frente antes de todos, as de trás depois do grupo. */
function linha(cs: Combatente[], lado: Lado): Combatente[] {
  const deLado = cs.filter((c) => c.lado === lado && vivo(c));
  const naFrente = (c: Combatente): boolean => !!c.criatura && CRIATURAS[c.criatura].frente;
  return [...deLado.filter(naFrente), ...deLado.filter((c) => !naFrente(c))];
}

function escolherAlvos(ator: Combatente, h: HabilidadeAtiva, cs: Combatente[], rng: Rng): Combatente[] {
  const aliados = linha(cs, ator.lado);
  const inimigos = linha(cs, ator.lado === 'aliado' ? 'inimigo' : 'aliado');
  switch (h.alvo) {
    case 'primeiro_inimigo':
      return inimigos.slice(0, 1);
    case 'inimigo_menor_pv': {
      let alvo = inimigos[0];
      for (const c of inimigos) if (alvo && c.pv < alvo.pv) alvo = c;
      return alvo ? [alvo] : [];
    }
    case 'inimigo_qualquer':
      return inimigos.length > 0 ? [sortear(rng, inimigos)] : [];
    case 'todos_inimigos':
      return inimigos;
    case 'proprio':
      return [ator];
    case 'todos_aliados':
      return aliados;
    case 'aliado_menor_pv':
      return maisFerido(aliados);
    case 'aliado_menor_pm': {
      let alvo: Combatente | undefined;
      for (const c of aliados) {
        if (c.base.pm > 0 && (!alvo || c.pm / c.base.pm < alvo.pm / alvo.base.pm)) alvo = c;
      }
      return alvo ? [alvo] : [];
    }
    case 'aliado_caido': {
      // Criatura caída sai da luta: só volta invocada de novo.
      const caido = !ator.sacrificado && cs.find((c) => c.lado === ator.lado && !c.invocador && !vivo(c));
      return caido ? [caido] : maisFerido(aliados);
    }
  }
}

function maisFerido(aliados: Combatente[]): Combatente[] {
  let alvo = aliados[0];
  for (const c of aliados) {
    if (alvo && c.pv / c.base.pv < alvo.pv / alvo.base.pv) alvo = c;
  }
  return alvo ? [alvo] : [];
}

/** Soma das passivas que mexem nessa conta. */
function bonusDe(c: Combatente, em: Bonus): number {
  let soma = 0;
  for (const { efeito } of c.passivas) {
    if (efeito.tipo === 'bonus' && efeito.em === em) soma += efeito.valor;
  }
  return soma;
}

/**
 * Uma criatura por invocador. Com a dele de pé, ela recupera a vida toda; senão entra (ou volta, se
 * já caiu nesta luta) com atributos em fração dos de quem invoca.
 */
function invocar(ator: Combatente, id: CriaturaId, cs: Combatente[], log: EventoCombate[]): void {
  const dePe = cs.find((c) => c.invocador === ator.id && vivo(c));
  if (dePe) return recuperarPv(dePe, dePe.base.pv, log);

  const { nome, fracao, sequencia } = CRIATURAS[id];
  const forca = 1 + bonusDe(ator, 'invocacao');
  const poder = Math.max(ator.base.atq, ator.base.atm);
  const base = Object.fromEntries(
    (Object.keys(fracao) as Atributo[]).map((a) => {
      const origem = a === 'atq' || a === 'atm' ? poder : ator.base[a];
      return [a, Math.round(origem * fracao[a] * forca)];
    }),
  ) as Atributos;
  const criaturaId = `${ator.id}:${id}`;
  let c = cs.find((x) => x.id === criaturaId);
  if (!c) {
    c = {
      id: criaturaId,
      nome,
      lado: ator.lado,
      base,
      pv: 0,
      pm: 0,
      sequencia: [...sequencia],
      posicaoSequencia: 0,
      turno: 0,
      basico: ATAQUE_BASICO,
      proximaAcao: 0,
      modificadores: [],
      venenos: [],
      passivas: [],
      invocador: ator.id,
      criatura: id,
    };
    cs.push(c);
  }
  c.base = base;
  c.pv = Math.max(1, base.pv);
  c.pm = base.pm;
  c.posicaoSequencia = 0;
  // Como no reviver: a vez dele começa agora, não no começo da luta.
  c.proximaAcao = ator.proximaAcao + intervaloAcao(base.agi);
  log.push({ tipo: 'invocou', alvo: c.id, pv: c.pv, pm: c.pm });
}

function recuperarPv(c: Combatente, bruto: number, log: EventoCombate[]): void {
  const valor = Math.min(Math.round(bruto * (1 - (c.ferida?.corte ?? 0))), c.base.pv - c.pv);
  c.pv += valor;
  log.push({ tipo: 'cura', alvo: c.id, valor, pvRestante: c.pv });
}

function recuperarPm(c: Combatente, fracao: number, log: EventoCombate[]): void {
  const valor = Math.min(Math.round(c.base.pm * fracao), c.base.pm - c.pm);
  c.pm += valor;
  log.push({ tipo: 'mana', alvo: c.id, valor, pmRestante: c.pm });
}

function levantar(c: Combatente, fracao: number, agora: number, log: EventoCombate[], pena?: true): void {
  c.pv = Math.max(1, Math.round(c.base.pv * fracao));
  // A vez dele ficou no passado enquanto estava caído: sem isto, agiria várias vezes seguidas.
  c.proximaAcao = agora + intervaloAcao(c.base.agi);
  log.push({ tipo: 'reviveu', alvo: c.id, pvRestante: c.pv, ...(pena && { pena }) });
}

/** Devolve `false` só quando o alvo esquivou. */
function aplicarEfeito(
  ator: Combatente,
  alvo: Combatente,
  efeito: Efeito,
  origem: string,
  rng: Rng,
  log: EventoCombate[],
): boolean {
  switch (efeito.tipo) {
    case 'dano':
      return aplicarDano(ator, alvo, efeito, rng, log);
    case 'cura': {
      const bruto = atributoEfetivo(ator, 'atm') * efeito.poder * variacao(rng);
      recuperarPv(alvo, bruto * (1 + bonusDe(ator, 'cura')), log);
      return true;
    }
    case 'cura_vida':
      recuperarPv(alvo, alvo.base.pv * efeito.fracao * (1 + bonusDe(ator, 'cura')), log);
      return true;
    case 'mana':
      recuperarPm(alvo, efeito.fracao, log);
      return true;
    case 'reviver':
      if (vivo(alvo)) return true;
      levantar(alvo, efeito.fracao, ator.proximaAcao, log);
      if (efeito.sacrifica && vivo(ator)) {
        ator.pv = 0;
        ator.sacrificado = true;
        cair(ator, log);
      }
      return true;
    case 'prender': {
      if (!rng.chance(efeito.chance)) return true;
      const resistiu = !!alvo.chefe;
      if (!resistiu) alvo.preso = true;
      log.push({ tipo: 'preso', alvo: alvo.id, resistiu });
      return true;
    }
    case 'veneno': {
      const ataque = atributoEfetivo(ator, atributoDeAtaque(efeito.natureza));
      const reacao = reacaoAo(alvo, 'veneno');
      const dano = Math.max(B.danoMinimo, Math.round(ataque * efeito.poder * multiplicadorDe(reacao, ator)));
      alvo.venenos = alvo.venenos.filter((v) => v.origem !== origem);
      alvo.venenos.push({ dano, turnosRestantes: efeito.duracao, origem });
      log.push({ tipo: 'veneno', alvo: alvo.id, dano, duracao: efeito.duracao, origem, ...(reacao && { reacao }) });
      return true;
    }
    case 'ferida':
      // Como no modificador, o +1 compensa o desconto no início do turno em que ela vence.
      alvo.ferida = { corte: efeito.corte, turnosRestantes: efeito.duracao + 1 };
      log.push({ tipo: 'ferida', alvo: alvo.id, corte: efeito.corte, duracao: efeito.duracao });
      return true;
    case 'fulminar':
      alvo.pv = 0;
      log.push({ tipo: 'fulminou', alvo: alvo.id });
      cair(alvo, log);
      return true;
    case 'invocar':
      // Precisa da lista de combatentes: `agirTurno` trata antes de chegar aqui.
      throw new Error('invocar fora de agirTurno');
    case 'modificador': {
      // Reaplicar a mesma habilidade renova a duração em vez de acumular.
      alvo.modificadores = alvo.modificadores.filter(
        (m) => !(m.origem === origem && m.atributo === efeito.atributo),
      );
      // Fica ativo durante os próximos `duracao` turnos do dono; o +1 compensa o desconto
      // feito no início do turno em que ele expira.
      alvo.modificadores.push({
        atributo: efeito.atributo,
        valor: efeito.valor,
        turnosRestantes: efeito.duracao + 1,
        origem,
      });
      log.push({
        tipo: 'modificador',
        alvo: alvo.id,
        atributo: efeito.atributo,
        valor: efeito.valor,
        duracao: efeito.duracao,
        origem,
      });
      return true;
    }
  }
}

function aplicarDano(
  ator: Combatente,
  alvo: Combatente,
  efeito: Extract<Efeito, { tipo: 'dano' }>,
  rng: Rng,
  log: EventoCombate[],
): boolean {
  // Passiva de conversão muda a defesa e a esquiva; o atributo de ataque segue o da habilidade.
  const fisico = naturezaDoDano(ator, efeito.natureza) === 'fisico';

  if (fisico && rng.chance(chanceEsquiva(ator, alvo))) {
    log.push({ tipo: 'esquiva', alvo: alvo.id });
    return false;
  }

  const ataque = atributoEfetivo(ator, atributoDeAtaque(efeito.natureza));
  const defesa = atributoEfetivo(alvo, fisico ? 'def' : 'defm') * (1 - (efeito.ignoraDefesa ?? 0));
  const critico = rng.chance(chanceCritico(ator, efeito.critico));
  const reacao = reacaoAo(alvo, efeito.elemento);
  const bruto =
    calcularDanoBase(ataque, efeito.poder, defesa) *
    variacao(rng) *
    (critico ? B.multiplicadorCritico + bonusDe(ator, 'dano_critico') : 1) *
    multiplicadorDe(reacao, ator) *
    (1 + bonusDe(alvo, 'dano_recebido'));
  const extra = danoElementalDaArma(ator, alvo, bruto / multiplicadorDe(reacao, ator));
  const valor = Math.max(B.danoMinimo, Math.round(bruto + extra));

  const tirado = Math.min(valor, alvo.pv);
  alvo.pv -= tirado;
  log.push({
    tipo: 'dano',
    alvo: alvo.id,
    valor,
    critico,
    pvRestante: alvo.pv,
    ...(efeito.elemento && { elemento: efeito.elemento }),
    ...(reacao && { reacao }),
  });
  if (!vivo(alvo)) cair(alvo, log);
  else aplicarPassivasAoAcertar(ator, alvo, rng, log);
  const absorve = (efeito.absorve ?? 0) + bonusDe(ator, 'absorcao');
  if (absorve > 0 && ator.pv < ator.base.pv) recuperarPv(ator, tirado * absorve, log);
  if (efeito.mana && ator.pm < ator.base.pm) recuperarPm(ator, efeito.mana, log);
  return true;
}

/**
 * O extra da arma encantada: uma fração do golpe sem a reação do elemento do próprio golpe, com a reação do
 * elemento da arma (fraqueza e resistência do alvo).
 */
function danoElementalDaArma(ator: Combatente, alvo: Combatente, golpe: number): number {
  if (!ator.elementoArma) return 0;
  const { elemento, fracao } = ator.elementoArma;
  return golpe * fracao * multiplicadorDe(reacaoAo(alvo, elemento), ator);
}

function aplicarPassivasAoAcertar(
  ator: Combatente,
  alvo: Combatente,
  rng: Rng,
  log: EventoCombate[],
): void {
  for (const { id, efeito } of ator.passivas) {
    if (efeito.tipo === 'ao_acertar' && rng.chance(efeito.chance)) {
      aplicarEfeito(ator, alvo, efeito.efeito, id, rng, log);
    }
  }
}

function reacaoAo(alvo: Combatente, elemento: Elemento | undefined): Reacao | undefined {
  if (!elemento) return undefined;
  if (alvo.fraqueza === elemento) return 'fraco';
  return alvo.resistencia === elemento ? 'resistiu' : undefined;
}

function multiplicadorDe(reacao: Reacao | undefined, ator: Combatente): number {
  if (!reacao) return 1;
  return reacao === 'fraco'
    ? B.multiplicadorFraqueza + bonusDe(ator, 'dano_na_fraqueza')
    : B.multiplicadorResistencia;
}

function naturezaDoDano(ator: Combatente, original: Natureza): Natureza {
  for (const { efeito } of ator.passivas) {
    if (efeito.tipo === 'converte_dano') return efeito.para;
  }
  return original;
}

function atributoDeAtaque(natureza: Natureza): 'atq' | 'atm' {
  return natureza === 'fisico' ? 'atq' : 'atm';
}

export function calcularDanoBase(ataque: number, poder: number, defesa: number): number {
  return (ataque * poder * B.constanteDefesa) / (B.constanteDefesa + defesa);
}

export function chanceCritico(ator: Combatente, extra = 0): number {
  const chance = B.criticoBase + atributoEfetivo(ator, 'sor') * B.criticoPorSorte + extra;
  return Math.min(B.criticoMaximo, chance);
}

export function chanceEsquiva(ator: Combatente, alvo: Combatente): number {
  const diferenca = atributoEfetivo(alvo, 'agi') - atributoEfetivo(ator, 'agi');
  return Math.min(B.esquivaMaxima, Math.max(0, B.esquivaBase + diferenca * B.esquivaPorAgi));
}

function variacao(rng: Rng): number {
  return rng.entre(1 - B.variacaoDano, 1 + B.variacaoDano);
}
