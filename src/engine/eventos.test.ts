import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe } from './cenario-teste';
import { NOMES } from './dados/aventureiros';
import { ROSTOS } from './dados/classes';
import { EXPLORACAO as X } from './dados/balanceamento';
import { BIOMAS } from './dados/biomas';
import { aventureiroDoEvento, chancePercepcao, conteudoDoBau, inimigosDoEvento, raioDaTocha } from './eventos';
import { fichaDeCombate } from './personagem';
import type { EstadoIncursao, EventoMapa, Personagem, TipoEventoMapa } from './types';

const ev = (tipo: TipoEventoMapa, id = `${tipo}-1`): EventoMapa => ({ id, tipo, posicao: { x: 2, y: 1 } });
const com = (p: Personagem, andar = 1, semente = 1): EstadoIncursao =>
  incursaoEm(mapaDe(['####', '#..#', '####'], { x: 1, y: 1 }), [p], andar, semente);

/** Soma de muitos baús, para comparar chances. */
function somaDosBaus(p: Personagem, id = 'bau-1') {
  const total = { ouro: 0, itens: 0 };
  const base = com(p);
  for (let semente = 1; semente <= 400; semente++) {
    const c = conteudoDoBau({ ...base, semente }, ev('bau', id));
    total.ouro += c.ouro;
    total.itens += c.pocao_vida + c.pocao_reviver + c.pocao_mana;
  }
  return total;
}

describe('percepção', () => {
  it('sobe com a PER do grupo', () => {
    const guerreiro = chancePercepcao(com(heroi()), ev('armadilha'));
    const ladino = chancePercepcao(com(heroi({ classe: 'ladino' })), ev('armadilha'));
    expect(ladino).toBeGreaterThan(guerreiro);
  });

  it('Luz Arcana ajuda só com portas secretas', () => {
    const sem = heroi({ classe: 'mago', nivel: 5 });
    const e = com({ ...sem, ordemHabilidades: ['raio'] });
    const comLuz = com({ ...sem, ordemHabilidades: ['luz_arcana'] });
    expect(chancePercepcao(comLuz, ev('porta_secreta'))).toBeGreaterThan(
      chancePercepcao(e, ev('porta_secreta')),
    );
    expect(chancePercepcao(comLuz, ev('armadilha'))).toBe(chancePercepcao(e, ev('armadilha')));
  });

  it('com Olhos de Lince nada escapa, e a tocha vai mais longe', () => {
    const explorador = (nivel: number) =>
      com({ ...heroi({ classe: 'ladino', nivel }), ordemHabilidades: [], avancada: 'explorador' });
    expect(chancePercepcao(explorador(49), ev('armadilha'))).toBeLessThan(1);
    expect(raioDaTocha(explorador(49))).toBe(X.raioTocha);
    for (const tipo of ['armadilha', 'porta_secreta'] as const) {
      expect(chancePercepcao(explorador(50), ev(tipo))).toBe(1);
    }
    expect(raioDaTocha(explorador(50))).toBe(X.raioTocha * X.multiplicadorOlhosDeLince);
  });

  it('do andar 51 em diante, notar emboscada tem teto menor; Olhos de Lince segue notando todas', () => {
    const arqueiro = heroi({ classe: 'arqueiro', nivel: 60 });
    expect(chancePercepcao(com(arqueiro, 50), ev('emboscada'))).toBe(X.percepcaoMaxima);
    expect(chancePercepcao(com(arqueiro, 51), ev('emboscada'))).toBe(0.75);
    expect(chancePercepcao(com(arqueiro, 51), ev('armadilha'))).toBe(X.percepcaoMaxima);
    const lince = { ...heroi({ classe: 'ladino', nivel: 60 }), avancada: 'explorador' as const };
    expect(chancePercepcao(com(lince, 51), ev('emboscada'))).toBe(1);
  });

  it('Batedor soma uma casa, e Olhos de Lince dobra o raio já com ela', () => {
    const batedor = { ...heroi({ classe: 'arqueiro', id: 'b', nivel: 30 }), ordemHabilidades: ['batedor'] };
    const lince = { ...heroi({ classe: 'ladino', nivel: 50 }), ordemHabilidades: [], avancada: 'explorador' as const };
    expect(raioDaTocha(com(heroi()))).toBe(2);
    expect(raioDaTocha(com(batedor))).toBe(3);
    expect(raioDaTocha(com(lince))).toBe(4);
    expect(raioDaTocha(incursaoEm(mapaDe(['####', '#..#', '####'], { x: 1, y: 1 }), [lince, batedor]))).toBe(6);
  });
});

describe('baú', () => {
  it('Faro de Tesouro rende 50% mais ouro', () => {
    const ladino = heroi({ classe: 'ladino', nivel: 20 });
    const comum = somaDosBaus(ladino);
    const comFaro = somaDosBaus({ ...ladino, avancada: 'explorador' });
    expect(comFaro.ouro / comum.ouro).toBeCloseTo(1.5, 1);
    expect(comFaro.itens).toBeGreaterThan(comum.itens);
  });

  it('é sempre o mesmo na mesma incursão', () => {
    const e = com(heroi());
    expect(conteudoDoBau(e, ev('bau'))).toEqual(conteudoDoBau(e, ev('bau')));
  });

  it('rende mais com SOR alta e na sala secreta', () => {
    const guerreiro = somaDosBaus(heroi());
    const ladino = somaDosBaus(heroi({ classe: 'ladino' }));
    const secreto = somaDosBaus(heroi(), 'bau_secreto-1');
    expect(ladino.ouro).toBeGreaterThan(guerreiro.ouro);
    expect(ladino.itens).toBeGreaterThan(guerreiro.itens);
    expect(secreto.ouro).toBeGreaterThan(guerreiro.ouro * 1.5);
    expect(secreto.itens).toBeGreaterThan(guerreiro.itens);
  });
});

describe('inimigosDoEvento', () => {
  it('no andar 10 o boss é o grande chefe do bioma', () => {
    expect(inimigosDoEvento(com(heroi(), 9), ev('boss'))).toContain('rei_goblin');
    expect(inimigosDoEvento(com(heroi(), 10), ev('boss'))).toEqual(BIOMAS[0]?.grandeChefe);
  });

  it.each([
    [10, 'soberano_goblin'],
    [20, 'lich'],
    [30, 'rainha_do_gelo'],
    [40, 'hidra'],
    [50, 'ent_anciao'],
    [60, 'dragao'],
    [70, 'colosso'],
    [80, 'alta_sacerdotisa'],
    [90, 'senhor_do_abismo'],
    [100, 'avatar_dos_deuses'],
  ])('o grande chefe do andar %i é %s', (andar, chefe) => {
    expect(inimigosDoEvento(com(heroi(), andar), ev('boss'))[0]).toBe(chefe);
  });

  it.each([
    [10, 'rei_goblin', 'cavaleiro_morto'],
    [20, 'cavaleiro_morto', 'yeti'],
    [30, 'yeti', 'tritao'],
    [40, 'tritao', 'espinheiro'],
    [50, 'espinheiro', 'gigante_de_fogo'],
    [60, 'gigante_de_fogo', 'golem_eletrico'],
    [70, 'golem_eletrico', 'mestre_das_laminas'],
    [80, 'mestre_das_laminas', 'demonio_das_chamas'],
    [90, 'demonio_das_chamas', 'serafim'],
  ])('depois do andar %i o bioma muda', (ultimo, antes, depois) => {
    expect(inimigosDoEvento(com(heroi(), ultimo - 1), ev('boss'))[0]).toBe(antes);
    expect(inimigosDoEvento(com(heroi(), ultimo + 1), ev('boss'))[0]).toBe(depois);
  });
});

describe('aventureiroDoEvento', () => {
  it('chega pronto para lutar, no nível do andar', () => {
    for (let semente = 1; semente <= 50; semente++) {
      const p = aventureiroDoEvento(com(heroi(), 8, semente), ev('aventureiro'));
      expect(p.nivel).toBe(8);
      const genero = NOMES.feminino.includes(p.nome) ? 'feminino' : 'masculino';
      expect(NOMES[genero]).toContain(p.nome);
      expect(ROSTOS[genero]).toContain(p.retrato);
      expect(() => fichaDeCombate(p)).not.toThrow();
    }
  });
});
