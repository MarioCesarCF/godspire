import { describe, expect, it } from 'vitest';
import { heroi, incursaoEm, mapaDe } from './cenario-teste';
import { NOMES } from './dados/aventureiros';
import { ROSTOS } from './dados/classes';
import { GRANDE_CHEFE } from './dados/encontros';
import { aventureiroDoEvento, chancePercepcao, conteudoDoBau, inimigosDoEvento } from './eventos';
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
    total.itens += c.pocao_vida + c.pocao_reviver + c.pergaminho_retorno;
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
});

describe('baú', () => {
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
    expect(inimigosDoEvento(com(heroi(), 10), ev('boss'))).toEqual(GRANDE_CHEFE);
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
