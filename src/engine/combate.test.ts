import { describe, expect, it } from 'vitest';
import { calcularDanoBase, executarCombate } from './combate';
import { inimigo } from './dados/inimigos';
import { criarRng } from './rng';
import type { Atributos, FichaCombatente } from './types';

const BASE: Atributos = { pv: 100, pm: 20, atq: 10, def: 10, atm: 10, defm: 10, agi: 10, per: 5, sor: 5 };

function ficha(id: string, atributos: Partial<Atributos>, sequencia: string[] = ['ataque']): FichaCombatente {
  return { id, nome: id, atributos: { ...BASE, ...atributos }, sequencia };
}

describe('rng', () => {
  it('repete a sequência com a mesma semente e fica em [0, 1)', () => {
    const a = criarRng(42);
    const b = criarRng(42);
    for (let i = 0; i < 100; i++) {
      const x = a.proximo();
      expect(x).toBe(b.proximo());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('calcularDanoBase', () => {
  it('reduz pela metade quando DEF = constante da defesa', () => {
    expect(calcularDanoBase(100, 1, 100)).toBe(50);
  });
  it('aplica o poder da habilidade', () => {
    expect(calcularDanoBase(50, 1.6, 0)).toBe(80);
  });
});

describe('executarCombate', () => {
  const entrada = {
    aliados: [ficha('heroi', { atq: 14 }, ['ataque', 'golpe_pesado'])],
    inimigos: [inimigo('goblin', 'A'), inimigo('slime', 'B')],
  };

  it('é determinístico pela semente', () => {
    const a = executarCombate({ ...entrada, semente: 7 });
    const b = executarCombate({ ...entrada, semente: 7 });
    const c = executarCombate({ ...entrada, semente: 8 });
    expect(a.log).toEqual(b.log);
    expect(a.log).not.toEqual(c.log);
  });

  it('termina com vencedor e evento de fim', () => {
    const r = executarCombate({
      aliados: [ficha('heroi', { atq: 40, pv: 300 })],
      inimigos: [inimigo('slime')],
      semente: 1,
    });
    expect(r.vencedor).toBe('aliado');
    expect(r.log.at(-1)).toEqual({ tipo: 'fim', vencedor: 'aliado' });
  });

  it('quem tem o dobro de AGI age o dobro de vezes', () => {
    const r = executarCombate({
      aliados: [ficha('rapido', { agi: 20, atq: 0, pv: 1e6 })],
      inimigos: [ficha('lento', { agi: 10, atq: 0, pv: 1e6 })],
      semente: 1,
    });
    expect(r.vencedor).toBe('empate');
    const acoes = (id: string) => r.log.filter((e) => e.tipo === 'acao' && e.ator === id).length;
    expect(acoes('rapido') / acoes('lento')).toBeCloseTo(2, 1);
  });

  it('sem PM usa o ataque básico', () => {
    const r = executarCombate({
      aliados: [ficha('heroi', { pm: 0 }, ['golpe_pesado'])],
      inimigos: [inimigo('slime')],
      semente: 1,
    });
    const primeira = r.log.find((e) => e.tipo === 'acao' && e.ator === 'heroi');
    expect(primeira).toMatchObject({ habilidade: 'ataque', semPm: true });
  });

  it('cura o aliado com menor % de PV', () => {
    const r = executarCombate({
      aliados: [ficha('tanque', { agi: 5 }), ficha('clerigo', { agi: 5, atq: 0 }, ['curar'])],
      inimigos: [ficha('lobo', { agi: 10, atq: 30, def: 1000 })],
      semente: 3,
    });
    const cura = r.log.find((e) => e.tipo === 'cura');
    expect(cura).toMatchObject({ alvo: 'tanque' });
  });
});
