/**
 * Roda N lutas por encontro com sementes 1..N e resume o resultado.
 * Uso: npm run simular -- [lutas=1000] [--log]   (--log imprime a luta da semente 1 de cada encontro)
 */
import { executarCombate } from '../src/engine/combate';
import { inimigo } from '../src/engine/dados/inimigos';
import { formatarLog } from '../src/engine/log';
import type { FichaCombatente } from '../src/engine/types';

const GRUPO: FichaCombatente[] = [
  {
    id: 'guerreiro',
    nome: 'Guerreiro',
    atributos: { pv: 120, pm: 20, atq: 16, def: 14, atm: 4, defm: 6, agi: 9, per: 5, sor: 5 },
    sequencia: ['ataque', 'golpe_pesado', 'postura_defensiva'],
  },
  {
    id: 'mago',
    nome: 'Mago',
    atributos: { pv: 70, pm: 50, atq: 5, def: 6, atm: 18, defm: 12, agi: 10, per: 6, sor: 6 },
    sequencia: ['bola_de_fogo', 'seta_magica', 'seta_magica'],
  },
  {
    id: 'clerigo',
    nome: 'Clérigo',
    atributos: { pv: 85, pm: 45, atq: 8, def: 9, atm: 14, defm: 12, agi: 8, per: 5, sor: 7 },
    sequencia: ['curar', 'ataque', 'grito_de_guerra'],
  },
];

const ENCONTROS: Record<string, FichaCombatente[]> = {
  '3 slimes': [inimigo('slime', '1'), inimigo('slime', '2'), inimigo('slime', '3')],
  '2 goblins + esqueleto': [inimigo('goblin', '1'), inimigo('goblin', '2'), inimigo('esqueleto')],
  'Rei Goblin (boss)': [inimigo('rei_goblin'), inimigo('goblin', '1')],
};

const args = process.argv.slice(2);
const lutas = Number(args.find((a) => /^\d+$/.test(a)) ?? 1000);
const mostrarLog = args.includes('--log');
const pvTotal = GRUPO.reduce((s, f) => s + f.atributos.pv, 0);

for (const [nome, inimigos] of Object.entries(ENCONTROS)) {
  let vitorias = 0;
  let empates = 0;
  let somaAcoes = 0;
  let somaPvVitoria = 0;
  let somaQuedas = 0;

  for (let semente = 1; semente <= lutas; semente++) {
    const r = executarCombate({ aliados: GRUPO, inimigos, semente });
    somaAcoes += r.acoes;
    const aliados = r.combatentes.filter((c) => c.lado === 'aliado');
    somaQuedas += aliados.filter((c) => c.pv === 0).length;
    if (r.vencedor === 'aliado') {
      vitorias++;
      somaPvVitoria += aliados.reduce((s, c) => s + c.pv, 0) / pvTotal;
    } else if (r.vencedor === 'empate') {
      empates++;
    }
    if (mostrarLog && semente === 1) {
      console.log(`\n--- ${nome} (semente 1) ---`);
      for (const linha of formatarLog(r)) console.log(linha);
    }
  }

  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  console.log(
    `\n${nome}: vitória ${pct(vitorias / lutas)} | empate ${pct(empates / lutas)} | ` +
      `ações médias ${(somaAcoes / lutas).toFixed(1)} | ` +
      `PV restante nas vitórias ${vitorias ? pct(somaPvVitoria / vitorias) : '-'} | ` +
      `quedas por luta ${(somaQuedas / lutas).toFixed(2)}`,
  );
}
