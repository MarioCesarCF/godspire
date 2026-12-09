/**
 * Roda N lutas por cenário com sementes 1..N e resume o resultado.
 * Uso: npm run simular -- [lutas=1000] [--log]   (--log imprime uma luta contra o boss do 1º andar)
 *
 * A preparação é a de um jogador que não otimiza: as primeiras ativas e passivas aprendidas.
 * Todo mundo entra com PV e PM cheios.
 */
import { executarCombate } from '../src/engine/combate';
import { ESPACOS } from '../src/engine/dados/balanceamento';
import { HABILIDADES } from '../src/engine/dados/habilidades';
import { inimigo } from '../src/engine/dados/inimigos';
import { formatarLog } from '../src/engine/log';
import { criarPersonagem, fichaDeCombate, repertorio } from '../src/engine/personagem';
import type { Atributo, ClasseId, FichaCombatente, Raridade } from '../src/engine/types';

type Vaga = [ClasseId, Raridade];

const ANDARES = [1, 5, 10, 20];
const INICIAL: Vaga[] = [['guerreiro', 'epico'], ['mago', 'comum'], ['clerigo', 'comum']];

const COMUNS: Record<string, (andar: number) => FichaCombatente[]> = {
  '3 slimes': (a) => [inimigo('slime', '1', a), inimigo('slime', '2', a), inimigo('slime', '3', a)],
  '2 goblins + esqueleto': (a) => [
    inimigo('goblin', '1', a),
    inimigo('goblin', '2', a),
    inimigo('esqueleto', '', a),
  ],
};
const BOSS = (a: number): FichaCombatente[] => [inimigo('rei_goblin', '', a), inimigo('goblin', '1', a)];

const args = process.argv.slice(2);
const lutas = Number(args.find((a) => /^\d+$/.test(a)) ?? 1000);

function montarGrupo(vagas: Vaga[], nivel: number, semente: number): FichaCombatente[] {
  return vagas.map(([classe, raridade], i) => {
    const p = criarPersonagem({
      id: `${classe}${i}`,
      nome: classe,
      classe,
      raridade,
      nivel,
      semente: semente * 10 + i,
    });
    const doTipo = (tipo: string) => repertorio(p).filter((id) => HABILIDADES[id]?.tipo === tipo);
    return fichaDeCombate({
      ...p,
      sequencia: doTipo('ativa').slice(0, ESPACOS.ativas),
      passivas: doTipo('passiva').slice(0, ESPACOS.passivas),
    });
  });
}

interface Cenario {
  vagas?: Vaga[];
  nivel: number;
  inimigos: FichaCombatente[];
  ajustar?: (ficha: FichaCombatente) => FichaCombatente;
}

function simular({ vagas = INICIAL, nivel, inimigos, ajustar = (f) => f }: Cenario) {
  let vitorias = 0;
  let empates = 0;
  let acoes = 0;
  let pvNasVitorias = 0;
  let quedas = 0;
  for (let semente = 1; semente <= lutas; semente++) {
    const r = executarCombate({
      aliados: montarGrupo(vagas, nivel, semente).map(ajustar),
      inimigos,
      semente,
    });
    const aliados = r.combatentes.filter((c) => c.lado === 'aliado');
    acoes += r.acoes;
    quedas += aliados.filter((c) => c.pv === 0).length;
    if (r.vencedor === 'empate') empates++;
    if (r.vencedor === 'aliado') {
      vitorias++;
      pvNasVitorias +=
        aliados.reduce((s, c) => s + c.pv, 0) / aliados.reduce((s, c) => s + c.base.pv, 0);
    }
  }
  return {
    vitoria: vitorias / lutas,
    empate: empates / lutas,
    acoes: acoes / lutas,
    pv: vitorias ? pvNasVitorias / vitorias : 0,
    quedas: quedas / lutas,
  };
}

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const linha = (nome: string, valores: string[]): void =>
  console.log(nome.padEnd(34) + valores.map((v) => v.padStart(10)).join(''));
const vitoriaPorAndar = (cenario: (andar: number) => Cenario): string[] =>
  ANDARES.map((a) => pct(simular(cenario(a)).vitoria));

console.log(`${lutas} lutas por cenário\n\nGrupo inicial (1 Épico + 2 Comuns), nível = andar`);
linha('', ['vitória', 'empate', 'ações', 'PV final', 'quedas']);
for (const andar of ANDARES) {
  for (const [nome, criar] of Object.entries({ ...COMUNS, boss: BOSS })) {
    const r = simular({ nivel: andar, inimigos: criar(andar) });
    linha(`andar ${andar}: ${nome}`, [
      pct(r.vitoria),
      pct(r.empate),
      r.acoes.toFixed(1),
      pct(r.pv),
      r.quedas.toFixed(2),
    ]);
  }
}

console.log('\nVitória contra o boss, por andar');
linha('', ANDARES.map((a) => `andar ${a}`));
for (const bonus of [0, 2, 5]) {
  linha(`nível = andar + ${bonus}`, vitoriaPorAndar((a) => ({ nivel: a + bonus, inimigos: BOSS(a) })));
}

console.log('\nBoss, trocando a raridade do grupo inteiro');
linha('', ANDARES.map((a) => `andar ${a}`));
for (const raridade of ['comum', 'raro', 'epico', 'lendario'] as const) {
  const vagas = INICIAL.map(([classe]): Vaga => [classe, raridade]);
  linha(raridade, vitoriaPorAndar((a) => ({ vagas, nivel: a, inimigos: BOSS(a) })));
}

console.log('\nBoss, trocando a composição (1º Épico, resto Comum)');
linha('', ANDARES.map((a) => `andar ${a}`));
const COMPOSICOES: ClasseId[][] = [
  ['guerreiro', 'mago', 'clerigo'],
  ['guerreiro', 'ladino', 'clerigo'],
  ['guerreiro', 'arqueiro', 'clerigo'],
  ['ladino', 'arqueiro', 'mago'],
  ['guerreiro', 'ladino', 'arqueiro', 'mago', 'clerigo'],
];
for (const classes of COMPOSICOES) {
  const vagas = classes.map((classe, i): Vaga => [classe, i === 0 ? 'epico' : 'comum']);
  linha(classes.map((c) => c.slice(0, 5)).join('+'), vitoriaPorAndar((a) => ({ vagas, nivel: a, inimigos: BOSS(a) })));
}

console.log('\nPeso de cada atributo contra o boss: +30% em um só, no grupo inteiro');
linha('', ANDARES.map((a) => `andar ${a}`));
const REFORCOS: Record<string, Atributo[]> = {
  nenhum: [],
  SOR: ['sor'],
  'ATQ e ATM': ['atq', 'atm'],
  'DEF e DEFM': ['def', 'defm'],
  PV: ['pv'],
  AGI: ['agi'],
};
for (const [nome, atributos] of Object.entries(REFORCOS)) {
  const ajustar = (f: FichaCombatente): FichaCombatente => {
    const reforcados = { ...f.atributos };
    for (const a of atributos) reforcados[a] = Math.round(reforcados[a] * 1.3);
    return { ...f, atributos: reforcados };
  };
  linha(nome, vitoriaPorAndar((a) => ({ nivel: a, inimigos: BOSS(a), ajustar })));
}

if (args.includes('--log')) {
  console.log('\n--- Boss do andar 1 (semente 1) ---');
  const r = executarCombate({ aliados: montarGrupo(INICIAL, 1, 1), inimigos: BOSS(1), semente: 1 });
  for (const texto of formatarLog(r)) console.log(texto);
}
