/**
 * Mede quanto dura assistir a cada luta de um andar, em 1× e 2×, com os tempos da tela (`TEMPOS` em src/ui/batidas.ts).
 * O grupo é Lendário, promovido, no nível do andar e com peças Épicas +3: quem chega ao fim das lutas difíceis.
 * Uso: npx tsx scripts/duracao-lutas.ts [andar=100] [sementes=100]
 */
import { executarCombate } from '../src/engine/combate';
import { AVANCADA } from '../src/engine/dados/balanceamento';
import { biomaDoAndar } from '../src/engine/dados/biomas';
import { CLASSES } from '../src/engine/dados/classes';
import { ENCONTROS } from '../src/engine/dados/encontros';
import { armaDe, armaduraDe } from '../src/engine/equipamento';
import { fichasDosInimigos } from '../src/engine/eventos';
import { criarPersonagem, fichaDeCombate, prepararPadrao } from '../src/engine/personagem';
import type { AvancadaId, ClasseId, FichaCombatente, Peca, TipoPeca } from '../src/engine/types';
import { TEMPOS, agruparEmBatidas } from '../src/ui/batidas';
import { reproduzir } from '../src/ui/reproducao';

const [andar = 100, sementes = 100] = process.argv.slice(2).map(Number);
const GRUPO: [ClasseId, AvancadaId][] = [
  ['guerreiro', 'cavaleiro'],
  ['mago', 'feiticeiro'],
  ['clerigo', 'sacerdote'],
  ['ladino', 'assassino'],
];

function fichas(semente: number): FichaCombatente[] {
  return GRUPO.map(([classe, promocao], i) => {
    const avancada = andar > AVANCADA.nivel ? promocao : null;
    const peca = (tipo: TipoPeca): Peca => ({ id: tipo, nome: tipo, tipo, nivel: andar, raridade: 'epico', melhoria: 3, encantamento: null });
    const p = prepararPadrao({
      ...criarPersonagem({ id: classe, nome: CLASSES[classe].nome, classe, raridade: 'lendario', nivel: andar, semente: semente * 10 + i }),
      avancada,
    });
    return fichaDeCombate({ ...p, arma: peca(armaDe({ classe, avancada })), armadura: peca(armaduraDe({ classe, avancada })) });
  });
}

const mediana = (xs: number[]): number => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const relogio = (ms: number): string => `${Math.floor(ms / 60_000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`.padStart(7);

const bioma = biomaDoAndar(andar);
const grandeChefe = andar % 10 === 0;
const lutas = [
  ...(['luta', 'emboscada', 'boss'] as const).flatMap((tipo) =>
    ENCONTROS[bioma.id][tipo]
      .filter((e) => andar >= e.de && andar <= e.ate && !(tipo === 'boss' && grandeChefe))
      .map((e) => ({ tipo, inimigos: e.inimigos })),
  ),
  ...(grandeChefe ? [{ tipo: 'chefe', inimigos: bioma.grandeChefe }] : []),
];

console.log(`Andar ${andar} (${bioma.nome}), ${sementes} sementes por luta, medianas\n`);
console.log('tipo'.padEnd(11) + 'inimigos'.padEnd(58) + 'vitória  ações     1×     2×');
const comuns: number[] = [];
for (const { tipo, inimigos } of lutas) {
  const duracoes: number[] = [];
  const acoes: number[] = [];
  let vitorias = 0;
  for (let semente = 1; semente <= sementes; semente++) {
    const r = executarCombate({
      aliados: fichas(semente),
      inimigos: fichasDosInimigos(inimigos, andar),
      semente,
      inimigosPrimeiro: tipo === 'emboscada',
    });
    if (r.vencedor === 'aliado') vitorias++;
    acoes.push(r.acoes);
    // Quem é arqueiro só muda o desenho, não o tempo.
    duracoes.push(TEMPOS.abertura + agruparEmBatidas(r, reproduzir(r), () => false).reduce((s, b) => s + b.duracao, 0));
  }
  if (tipo !== 'chefe') comuns.push(...duracoes);
  const tempo = mediana(duracoes);
  console.log(
    tipo.padEnd(11) + inimigos.join(', ').padEnd(58) + `${Math.round((vitorias / sementes) * 100)}%`.padStart(7) +
      String(mediana(acoes)).padStart(7) + relogio(tempo) + relogio(tempo / 2),
  );
}
const tipica = mediana(comuns);
console.log(`\nLuta típica, sem o grande chefe:${relogio(tipica)} em 1×,${relogio(tipica / 2)} em 2×`);
