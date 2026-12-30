import { describe, expect, it } from 'vitest';
import { emLoop, heroi } from '../engine/cenario-teste';
import { executarCombate } from '../engine/combate';
import { inimigo } from '../engine/dados/inimigos';
import { fichaDeCombate } from '../engine/personagem';
import type { AvancadaId, ClasseId } from '../engine/types';
import { iconesDe } from './EfeitosAtivos';
import { lutaComDeTudo } from './luta-teste';
import { agruparEmBatidas } from './batidas';
import { reproduzir, ultimoTrazido } from './reproducao';

const CLASSES: ClasseId[] = ['guerreiro', 'ladino', 'arqueiro', 'mago', 'clerigo'];

describe('reproduzir', () => {
  it('o veneno e a lentidão das armadilhas valem desde o começo e não viram uma batida', () => {
    const ficha = fichaDeCombate(heroi({ id: 'a', nome: 'A', classe: 'guerreiro', nivel: 20, semente: 1 }));
    const luta = (extra: Partial<typeof ficha>) =>
      executarCombate({ aliados: [{ ...ficha, ...extra }], inimigos: [inimigo('goblin', '', 1)], semente: 1 });
    const r = luta({
      venenos: [{ dano: 3, turnosRestantes: 9, origem: 'armadilha_veneno' }],
      modificadores: [{ atributo: 'agi', valor: -0.25, turnosRestantes: 4, origem: 'armadilha_gelo' }],
    });
    const momentos = reproduzir(r);
    expect(ultimoTrazido(r.log)).toBe(1);
    expect(momentos[1]?.efeitos[0]).toEqual({
      venenos: [{ dano: 3, turnosRestantes: 9, origem: 'armadilha_veneno' }],
      modificadores: [{ atributo: 'agi', valor: -0.25, turnosRestantes: 4, origem: 'armadilha_gelo' }],
    });
    expect(iconesDe(momentos[1]!.efeitos[0]!).map((i) => i.nome)).toEqual(['veneno', 'gelo']);
    expect(agruparEmBatidas(r, momentos, () => false)[0]?.linha).toBe(momentos[2]?.linha);
    expect(ultimoTrazido(luta({}).log)).toBe(-1);
  });

  it('acompanha absorção e quem se levanta no meio da luta', () => {
    let levantadas = 0;
    for (let semente = 1; semente <= 60; semente++) {
      const de = (classe: ClasseId, avancada: AvancadaId, sequencia: string[]) => ({
        ...fichaDeCombate({ ...heroi({ id: avancada, nome: avancada, classe, nivel: 50, semente }), avancada, sequencia: emLoop(sequencia) }),
        pvAtual: 80,
      });
      const r = executarCombate({
        aliados: [de('guerreiro', 'berserker', ['golpe_sedento']), de('clerigo', 'sacerdote', ['ressurreicao'])],
        inimigos: [inimigo('dragao', '', 50)],
        semente,
      });
      expect(reproduzir(r).at(-1)?.estado).toEqual(r.combatentes.map(({ pv, pm }) => ({ pv, pm })));
      levantadas += r.log.filter((e) => e.tipo === 'reviveu').length;
    }
    expect(levantadas).toBeGreaterThan(0);
  });

  it('o espírito que se sacrifica sai de cena: a queda zera a vida mesmo sem dano', () => {
    let sacrificios = 0;
    for (let semente = 1; semente <= 60; semente++) {
      const druida = {
        ...fichaDeCombate({ ...heroi({ id: 'druida', nome: 'Druida', classe: 'clerigo', nivel: 50, semente }), avancada: 'druida', sequencia: emLoop(['chamar_espirito']) }),
        pvAtual: 400,
      };
      const frente = { ...fichaDeCombate(heroi({ id: 'frente', nome: 'Frente', classe: 'guerreiro', nivel: 50, semente })), pvAtual: 60 };
      const r = executarCombate({ aliados: [frente, druida], inimigos: [inimigo('dragao', '', 50)], semente });
      const momentos = reproduzir(r);
      r.log.forEach((e, i) => {
        if (e.tipo !== 'queda' || !e.alvo.includes(':')) return;
        sacrificios += r.log[i - 1]?.tipo === 'reviveu' ? 1 : 0;
        const indice = r.combatentes.findIndex((c) => c.id === e.alvo);
        expect(momentos[i]?.estado[indice]?.pv).toBe(0);
      });
      expect(momentos.at(-1)?.estado).toEqual(r.combatentes.map(({ pv, pm }) => ({ pv, pm })));
    }
    expect(sacrificios).toBeGreaterThan(0);
  });

  it('leva valor, crítico, elemento e esquiva de cada golpe para a tela', () => {
    const vistos = { fogo: 0, veneno: 0, semElemento: 0, critico: 0, esquiva: 0, cura: 0 };
    for (let semente = 1; semente <= 40; semente++) {
      const de = (classe: ClasseId, sequencia: string[]) => ({
        ...fichaDeCombate({ ...heroi({ id: classe, nome: classe, classe, nivel: 20, semente }), sequencia: emLoop(sequencia) }),
        pvAtual: 60,
      });
      const r = executarCombate({
        aliados: [de('mago', ['bola_de_fogo', 'seta_magica']), de('ladino', ['lamina_envenenada', 'ataque']), de('clerigo', ['curar'])],
        inimigos: [inimigo('goblin', '1', 12), inimigo('goblin', '2', 12)],
        semente,
      });
      reproduzir(r).forEach((m, i) => {
        const e = r.log[i];
        if (e?.tipo === 'dano') {
          expect(m).toMatchObject({ efeito: 'dano', valor: e.valor, critico: e.critico, elemento: e.elemento ?? null });
          if (e.elemento === 'fogo') vistos.fogo++;
          if (!e.elemento) vistos.semElemento++;
          if (e.critico) vistos.critico++;
        } else if (e?.tipo === 'dano_veneno') {
          expect(m).toMatchObject({ efeito: 'dano', valor: e.valor, elemento: 'veneno', critico: false });
          vistos.veneno++;
        } else if (e?.tipo === 'cura') {
          expect(m).toMatchObject({ efeito: 'cura', valor: e.valor, elemento: null });
          vistos.cura++;
        } else if (e?.tipo === 'esquiva') {
          expect(m).toMatchObject({ efeito: 'esquiva', alvo: e.alvo, valor: null });
          vistos.esquiva++;
        } else {
          expect(m.valor).toBeNull();
        }
      });
    }
    for (const n of Object.values(vistos)) expect(n).toBeGreaterThan(0);
  });

  it('acompanha buffs, venenos, ferida e preso até o mesmo fim do motor', () => {
    const vistos = { modificador: 0, veneno: 0, ferida: 0, preso: 0, perdeu_vez: 0 };
    const sobraram = { modificadores: 0, venenos: 0, ferida: 0, preso: 0 };
    for (let semente = 1; semente <= 300; semente++) {
      const r = lutaComDeTudo(semente);
      for (const e of r.log) if (e.tipo in vistos) vistos[e.tipo as keyof typeof vistos]++;
      const fim = reproduzir(r).at(-1)?.efeitos;
      r.combatentes.forEach(({ modificadores, venenos, ferida, preso }, i) => {
        expect(fim?.[i]).toEqual({ modificadores, venenos, ...(ferida && { ferida }), ...(preso && { preso }) });
        sobraram.modificadores += modificadores.length;
        sobraram.venenos += venenos.length;
        sobraram.ferida += ferida ? 1 : 0;
        sobraram.preso += preso ? 1 : 0;
      });
    }
    for (const n of [...Object.values(vistos), ...Object.values(sobraram)]) expect(n).toBeGreaterThan(0);
  });

  it('termina com o mesmo PV e PM que o motor calculou', () => {
    for (let semente = 1; semente <= 100; semente++) {
      const aliados = CLASSES.slice(semente % 3).map((classe) => ({
        ...fichaDeCombate(heroi({ id: classe, nome: classe, classe, nivel: 20, raridade: 'lendario', semente })),
        pvAtual: 100,
        pmAtual: 60,
      }));
      const r = executarCombate({
        aliados,
        inimigos: [inimigo('soberano_goblin', '', 12), inimigo('goblin_xama', '', 12)],
        semente,
      });
      const momentos = reproduzir(r);
      expect(momentos).toHaveLength(r.log.length);
      expect(momentos.at(-1)?.estado).toEqual(r.combatentes.map(({ pv, pm }) => ({ pv, pm })));
      for (const m of momentos) {
        for (const c of m.estado) expect(Math.min(c.pv, c.pm)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
