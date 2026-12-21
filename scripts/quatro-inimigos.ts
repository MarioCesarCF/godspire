/**
 * Compara, encontro por encontro, como o tanque termina a luta: boss contra lutas de 2, 3 e 4 inimigos, com o mesmo
 * grupo de 5 promovido e cheio. Uso: npx tsx scripts/quatro-inimigos.ts [andar=25] [sementes=60] [níveis acima do andar=0]
 */
import { executarCombate } from '../src/engine/combate';
import { AVANCADA } from '../src/engine/dados/balanceamento';
import { biomaDoAndar } from '../src/engine/dados/biomas';
import { CLASSES } from '../src/engine/dados/classes';
import { ENCONTROS } from '../src/engine/dados/encontros';
import { armaDe, armaduraDe } from '../src/engine/equipamento';
import { fichasDosInimigos } from '../src/engine/eventos';
import { criarPersonagem, fichaDeCombate, prepararPadrao } from '../src/engine/personagem';
import type { AvancadaId, ClasseId, Peca, Personagem, TipoPeca } from '../src/engine/types';

const [andar = 25, sementes = 60, acima = 0] = process.argv.slice(2).map(Number);
const PROMOCAO: Record<ClasseId, AvancadaId> = {
  guerreiro: 'cavaleiro',
  mago: 'feiticeiro',
  clerigo: 'sacerdote',
  ladino: 'assassino',
  arqueiro: 'atirador',
};
const CLASSES_DO_GRUPO: ClasseId[] = ['guerreiro', 'mago', 'clerigo', 'ladino', 'arqueiro'];

function grupo(semente: number): Personagem[] {
  return CLASSES_DO_GRUPO.map((classe, i) => {
    const avancada = andar > AVANCADA.nivel ? PROMOCAO[classe] : null;
    const peca = (tipo: TipoPeca): Peca => ({ id: tipo, nome: tipo, tipo, nivel: andar, raridade: 'comum', melhoria: 0, encantamento: null });
    const p = prepararPadrao({
      ...criarPersonagem({ id: `${classe}${i}`, nome: CLASSES[classe].nome, classe, raridade: i === 0 ? 'epico' : 'comum', nivel: andar + acima, semente: semente * 10 + i }),
      avancada,
    });
    return { ...p, arma: peca(armaDe({ classe, avancada })), armadura: peca(armaduraDe({ classe, avancada })) };
  });
}

const bioma = biomaDoAndar(andar);
console.log(`Andar ${andar} (${bioma.nome}), ${sementes} sementes, grupo de 5 promovido, cheio, nível +${acima}\n`);
console.log('tipo'.padEnd(11) + 'inimigos'.padEnd(52) + 'vitória  tanque fim  tanque cai  outros caem  dano no tanque  % do dano no tanque');
const tipos = ['luta', 'emboscada', 'boss'] as const;
for (const tipo of tipos) {
  for (const { inimigos, de, ate } of ENCONTROS[bioma.id][tipo]) {
    if (andar < de || andar > ate) continue;
    const s = { vitoria: 0, tanqueFim: 0, tanqueCai: 0, outrosCaem: 0, danoTanque: 0, danoTotal: 0 };
    for (let semente = 1; semente <= sementes; semente++) {
      const aliados = grupo(semente).map(fichaDeCombate);
      const tanque = aliados[0]!;
      const r = executarCombate({ aliados, inimigos: fichasDosInimigos(inimigos, andar), semente, inimigosPrimeiro: tipo === 'emboscada' });
      if (r.vencedor === 'aliado') s.vitoria++;
      const fim = r.combatentes.find((c) => c.id === tanque.id)!;
      s.tanqueFim += fim.pv / fim.base.pv;
      if (r.log.some((e) => e.tipo === 'queda' && e.alvo === tanque.id)) s.tanqueCai++;
      s.outrosCaem += new Set(r.log.filter((e) => e.tipo === 'queda' && aliados.some((a) => a.id === e.alvo) && e.alvo !== tanque.id).map((e) => e.tipo === 'queda' ? e.alvo : '')).size;
      for (const e of r.log) {
        if ((e.tipo === 'dano' || e.tipo === 'dano_veneno') && aliados.some((a) => a.id === e.alvo)) {
          s.danoTotal += e.valor;
          if (e.alvo === tanque.id) s.danoTanque += e.valor;
        }
      }
    }
    const pct = (x: number) => `${((x / sementes) * 100).toFixed(0)}%`.padStart(7);
    console.log(
      tipo.padEnd(11) + inimigos.join(', ').padEnd(52) + pct(s.vitoria) + pct(s.tanqueFim).padStart(12) + pct(s.tanqueCai).padStart(12) +
        (s.outrosCaem / sementes).toFixed(2).padStart(13) + String(Math.round(s.danoTanque / sementes)).padStart(16) +
        `${((s.danoTanque / s.danoTotal) * 100).toFixed(0)}%`.padStart(21),
    );
  }
}
