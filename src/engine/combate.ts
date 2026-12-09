import { ATAQUE_BASICO, BALANCEAMENTO as B } from './dados/balanceamento';
import { HABILIDADES } from './dados/habilidades';
import { criarRng, type Rng } from './rng';
import type {
  Atributo,
  Combatente,
  Efeito,
  EventoCombate,
  FichaCombatente,
  Habilidade,
  Lado,
  ResultadoCombate,
} from './types';

export interface EntradaCombate {
  aliados: FichaCombatente[];
  inimigos: FichaCombatente[];
  semente: number;
}

/** Roda o combate inteiro de forma determinística: mesma entrada → mesmo resultado. */
export function executarCombate(entrada: EntradaCombate): ResultadoCombate {
  const rng = criarRng(entrada.semente);
  const combatentes = [
    ...entrada.aliados.map((f) => criarCombatente(f, 'aliado')),
    ...entrada.inimigos.map((f) => criarCombatente(f, 'inimigo')),
  ];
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
  return { vencedor: final, acoes, log, combatentes };
}

function criarCombatente(ficha: FichaCombatente, lado: Lado): Combatente {
  return {
    id: ficha.id,
    nome: ficha.nome,
    lado,
    base: { ...ficha.atributos },
    pv: ficha.atributos.pv,
    pm: ficha.atributos.pm,
    sequencia: ficha.sequencia.length > 0 ? [...ficha.sequencia] : [ATAQUE_BASICO],
    posicaoSequencia: 0,
    proximaAcao: intervaloAcao(ficha.atributos.agi),
    modificadores: [],
  };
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

  const id = ator.sequencia[ator.posicaoSequencia % ator.sequencia.length] ?? ATAQUE_BASICO;
  ator.posicaoSequencia++;
  const { habilidade, semPm } = escolherHabilidade(ator, id);
  ator.pm -= habilidade.custoPm;
  log.push({ tipo: 'acao', tempo: ator.proximaAcao, ator: ator.id, habilidade: habilidade.id, semPm });

  for (const alvo of escolherAlvos(ator, habilidade, cs)) {
    for (const efeito of habilidade.efeitos) {
      if (!vivo(alvo)) break;
      aplicarEfeito(ator, alvo, efeito, habilidade.id, rng, log);
    }
  }

  ator.proximaAcao += intervaloAcao(atributoEfetivo(ator, 'agi'));
}

function escolherHabilidade(ator: Combatente, id: string): { habilidade: Habilidade; semPm: boolean } {
  const habilidade = HABILIDADES[id];
  if (!habilidade) throw new Error(`Habilidade desconhecida: ${id}`);
  if (habilidade.custoPm <= ator.pm) return { habilidade, semPm: false };
  const basico = HABILIDADES[ATAQUE_BASICO];
  if (!basico) throw new Error('Ataque básico ausente do catálogo');
  return { habilidade: basico, semPm: true };
}

function escolherAlvos(ator: Combatente, h: Habilidade, cs: Combatente[]): Combatente[] {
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

function aplicarEfeito(
  ator: Combatente,
  alvo: Combatente,
  efeito: Efeito,
  origem: string,
  rng: Rng,
  log: EventoCombate[],
): void {
  switch (efeito.tipo) {
    case 'dano':
      return aplicarDano(ator, alvo, efeito, rng, log);
    case 'cura': {
      const bruto = atributoEfetivo(ator, 'atm') * efeito.poder * variacao(rng);
      const valor = Math.min(Math.round(bruto), alvo.base.pv - alvo.pv);
      alvo.pv += valor;
      log.push({ tipo: 'cura', alvo: alvo.id, valor, pvRestante: alvo.pv });
      return;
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
      return;
    }
  }
}

function aplicarDano(
  ator: Combatente,
  alvo: Combatente,
  efeito: Extract<Efeito, { tipo: 'dano' }>,
  rng: Rng,
  log: EventoCombate[],
): void {
  const fisico = efeito.natureza === 'fisico';

  if (fisico && rng.chance(chanceEsquiva(ator, alvo))) {
    log.push({ tipo: 'esquiva', alvo: alvo.id });
    return;
  }

  const ataque = atributoEfetivo(ator, fisico ? 'atq' : 'atm');
  const defesa = atributoEfetivo(alvo, fisico ? 'def' : 'defm');
  const critico = rng.chance(chanceCritico(ator));
  const bruto =
    calcularDanoBase(ataque, efeito.poder, defesa) *
    variacao(rng) *
    (critico ? B.multiplicadorCritico : 1);
  const valor = Math.max(B.danoMinimo, Math.round(bruto));

  alvo.pv = Math.max(0, alvo.pv - valor);
  log.push({ tipo: 'dano', alvo: alvo.id, valor, critico, pvRestante: alvo.pv });
  if (alvo.pv === 0) {
    alvo.modificadores = [];
    log.push({ tipo: 'queda', alvo: alvo.id });
  }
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
