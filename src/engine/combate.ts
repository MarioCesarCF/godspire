import { ATAQUE_BASICO, BALANCEAMENTO as B } from './dados/balanceamento';
import { habilidade as buscarHabilidade } from './dados/habilidades';
import { criarRng, type Rng } from './rng';
import type {
  Atributo,
  Atributos,
  Combatente,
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
}

/** Roda o combate inteiro de forma determinística: mesma entrada → mesmo resultado. */
export function executarCombate(entrada: EntradaCombate): ResultadoCombate {
  const rng = criarRng(entrada.semente);
  const combatentes = [
    ...entrada.aliados.map((f) => criarCombatente(f, 'aliado')),
    ...entrada.inimigos.map((f) => criarCombatente(f, 'inimigo')),
  ];
  if (entrada.inimigosPrimeiro) {
    for (const c of combatentes) if (c.lado === 'inimigo') c.proximaAcao = 0;
  }
  const inicio = combatentes.map(({ pv, pm }) => ({ pv, pm }));
  const log: EventoCombate[] = [];
  let acoes = 0;
  let vencedor = verificarVencedor(combatentes);

  while (!vencedor && acoes < B.limiteAcoes) {
    const ator = proximoAtor(combatentes);
    agirTurno(ator, combatentes, rng, log);
    acoes++;
    vencedor = verificarVencedor(combatentes);
  }

  const final = vencedor ?? 'empate';
  log.push({ tipo: 'fim', vencedor: final });
  return { vencedor: final, acoes, inicio, log, combatentes };
}

function criarCombatente(ficha: FichaCombatente, lado: Lado): Combatente {
  const passivas = (ficha.passivas ?? []).map((id) => buscarHabilidade(id, 'passiva'));
  const base = aplicarPassivasDeAtributo(ficha.atributos, passivas);
  return {
    id: ficha.id,
    nome: ficha.nome,
    lado,
    base,
    pv: Math.min(ficha.pvAtual ?? base.pv, base.pv),
    pm: Math.min(ficha.pmAtual ?? base.pm, base.pm),
    sequencia: ficha.sequencia.length > 0 ? [...ficha.sequencia] : [ATAQUE_BASICO],
    posicaoSequencia: 0,
    proximaAcao: intervaloAcao(base.agi),
    modificadores: [],
    venenos: [],
    passivas,
    ...(ficha.fraqueza && { fraqueza: ficha.fraqueza }),
    ...(ficha.resistencia && { resistencia: ficha.resistencia }),
  };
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

function verificarVencedor(cs: Combatente[]): Lado | null {
  if (!cs.some((c) => c.lado === 'aliado' && vivo(c))) return 'inimigo';
  if (!cs.some((c) => c.lado === 'inimigo' && vivo(c))) return 'aliado';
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

  sofrerVenenos(ator, log);
  if (!vivo(ator)) return;

  const id = ator.sequencia[ator.posicaoSequencia % ator.sequencia.length] ?? ATAQUE_BASICO;
  ator.posicaoSequencia++;
  const { habilidade, semPm } = escolherHabilidade(ator, id);
  ator.pm -= habilidade.custoPm;
  log.push({ tipo: 'acao', tempo: ator.proximaAcao, ator: ator.id, habilidade: habilidade.id, semPm });

  for (const alvo of escolherAlvos(ator, habilidade, cs)) {
    let acertou = true;
    for (const efeito of habilidade.efeitos) {
      if (!vivo(alvo)) break;
      // Golpe esquivado não aplica o efeito que vem junto; golpes múltiplos testam um a um.
      if (!acertou && efeito.tipo !== 'dano') continue;
      acertou = aplicarEfeito(ator, alvo, efeito, habilidade.id, rng, log);
    }
  }

  ator.proximaAcao += intervaloAcao(atributoEfetivo(ator, 'agi'));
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
  log.push({ tipo: 'queda', alvo: c.id });
}

function escolherHabilidade(
  ator: Combatente,
  id: string,
): { habilidade: HabilidadeAtiva; semPm: boolean } {
  const habilidade = buscarHabilidade(id, 'ativa');
  if (habilidade.custoPm <= ator.pm) return { habilidade, semPm: false };
  return { habilidade: buscarHabilidade(ATAQUE_BASICO, 'ativa'), semPm: true };
}

function escolherAlvos(ator: Combatente, h: HabilidadeAtiva, cs: Combatente[]): Combatente[] {
  const aliados = cs.filter((c) => c.lado === ator.lado && vivo(c));
  const inimigos = cs.filter((c) => c.lado !== ator.lado && vivo(c));
  switch (h.alvo) {
    case 'primeiro_inimigo':
      return inimigos.slice(0, 1);
    case 'todos_inimigos':
      return inimigos;
    case 'proprio':
      return [ator];
    case 'todos_aliados':
      return aliados;
    case 'aliado_menor_pv': {
      let alvo: Combatente | undefined;
      for (const c of aliados) {
        if (!alvo || c.pv / c.base.pv < alvo.pv / alvo.base.pv) alvo = c;
      }
      return alvo ? [alvo] : [];
    }
  }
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
      const valor = Math.min(Math.round(bruto), alvo.base.pv - alvo.pv);
      alvo.pv += valor;
      log.push({ tipo: 'cura', alvo: alvo.id, valor, pvRestante: alvo.pv });
      return true;
    }
    case 'veneno': {
      const ataque = atributoEfetivo(ator, atributoDeAtaque(efeito.natureza));
      const reacao = reacaoAo(alvo, 'veneno');
      const dano = Math.max(B.danoMinimo, Math.round(ataque * efeito.poder * multiplicadorDe(reacao)));
      alvo.venenos = alvo.venenos.filter((v) => v.origem !== origem);
      alvo.venenos.push({ dano, turnosRestantes: efeito.duracao, origem });
      log.push({ tipo: 'veneno', alvo: alvo.id, dano, duracao: efeito.duracao, ...(reacao && { reacao }) });
      return true;
    }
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
  const defesa = atributoEfetivo(alvo, fisico ? 'def' : 'defm');
  const critico = rng.chance(chanceCritico(ator));
  const reacao = reacaoAo(alvo, efeito.elemento);
  const bruto =
    calcularDanoBase(ataque, efeito.poder, defesa) *
    variacao(rng) *
    (critico ? B.multiplicadorCritico : 1) *
    multiplicadorDe(reacao);
  const valor = Math.max(B.danoMinimo, Math.round(bruto));

  alvo.pv = Math.max(0, alvo.pv - valor);
  log.push({ tipo: 'dano', alvo: alvo.id, valor, critico, pvRestante: alvo.pv, ...(reacao && { reacao }) });
  if (!vivo(alvo)) cair(alvo, log);
  else aplicarPassivasAoAcertar(ator, alvo, rng, log);
  return true;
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

function multiplicadorDe(reacao: Reacao | undefined): number {
  if (!reacao) return 1;
  return reacao === 'fraco' ? B.multiplicadorFraqueza : B.multiplicadorResistencia;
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

export function chanceCritico(ator: Combatente): number {
  return Math.min(B.criticoMaximo, B.criticoBase + atributoEfetivo(ator, 'sor') * B.criticoPorSorte);
}

export function chanceEsquiva(ator: Combatente, alvo: Combatente): number {
  const diferenca = atributoEfetivo(alvo, 'agi') - atributoEfetivo(ator, 'agi');
  return Math.min(B.esquivaMaxima, Math.max(0, B.esquivaBase + diferenca * B.esquivaPorAgi));
}

function variacao(rng: Rng): number {
  return rng.entre(1 - B.variacaoDano, 1 + B.variacaoDano);
}
