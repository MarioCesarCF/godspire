import { emLoop, heroi } from '../engine/cenario-teste';
import { executarCombate } from '../engine/combate';
import { inimigo } from '../engine/dados/inimigos';
import { fichaDeCombate } from '../engine/personagem';
import type { AvancadaId, ClasseId, ResultadoCombate } from '../engine/types';

/** Apoio dos testes: área, golpes repetidos, absorção, veneno, ferida, preso, criatura e quem se levanta, tudo junto. */
export function lutaComDeTudo(semente: number): ResultadoCombate {
  const de = (classe: ClasseId, avancada: AvancadaId, sequencia: string[]) => ({
    ...fichaDeCombate({ ...heroi({ id: avancada, nome: avancada, classe, nivel: 60, raridade: 'lendario', semente }), avancada }),
    // Direto na ficha: aqui importa o efeito, não quem aprende cada habilidade.
    sequencia: emLoop(sequencia),
    pmAtual: 400,
  });
  return executarCombate({
    aliados: [
      { ...de('guerreiro', 'berserker', ['golpe_sedento', 'redemoinho']), pvAtual: 250 },
      de('arqueiro', 'arqueiro_arcano', ['chuva_elemental', 'ataque']),
      de('mago', 'bruxo', ['praga', 'nuvem_toxica', 'maldicao_da_carne', 'chamar_espirito']),
      de('clerigo', 'druida', ['raizes_constritoras', 'curar', 'ressurreicao']),
    ],
    inimigos: [inimigo('sentinela', '1', 80), inimigo('sentinela', '2', 80), inimigo('cavaleiro_infernal', '3', 80)],
    semente,
  });
}
