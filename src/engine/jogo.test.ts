import { describe, expect, it } from 'vitest';
import { heroi } from './cenario-teste';
import { ESPERA_DERROTA_MS } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import {
  agirNaTorre,
  avancarNaLinha,
  entrarNaTorre,
  equipar,
  mandarParaReserva,
  novoJogo,
  trazerDaReserva,
  voltarAoAcampamento,
} from './jogo';
import type { ClasseId, EstadoIncursao, EstadoJogo } from './types';

const jogo = (classe: ClasseId = 'guerreiro'): EstadoJogo =>
  novoJogo({ nome: ' Ana ', classe, retrato: 2 }, 1);
const AGORA = 1_000_000;

/** Entra no andar 1 e altera a incursão à mão. */
function naTorre(base: EstadoJogo, muda: (e: EstadoIncursao) => Partial<EstadoIncursao>): EstadoJogo {
  const j = entrarNaTorre(base, 1, 7, AGORA).jogo;
  if (!j.incursao) throw new Error('sem incursão');
  return { ...j, incursao: { ...j.incursao, ...muda(j.incursao) } };
}

describe('novoJogo', () => {
  it.each([
    ['guerreiro', ['clerigo', 'mago']],
    ['mago', ['clerigo', 'guerreiro']],
    ['clerigo', ['guerreiro', 'mago']],
    ['ladino', ['guerreiro', 'mago']],
    ['arqueiro', ['guerreiro', 'mago']],
  ] as const)('com %s, os companheiros completam o trio', (classe, esperados) => {
    const j = jogo(classe);
    const principal = j.grupo.find((p) => p.id === j.idPrincipal);
    expect(principal).toMatchObject({ nome: 'Ana', classe, raridade: 'epico', retrato: 2 });
    const outros = j.grupo.filter((p) => p !== principal);
    expect(outros.map((p) => p.classe).sort()).toEqual([...esperados]);
    expect(outros.every((p) => p.raridade === 'comum')).toBe(true);
  });

  it('o Guerreiro começa na frente', () => {
    expect(jogo('mago').grupo[0]?.classe).toBe('guerreiro');
  });

  it('recusa nome vazio', () => {
    expect(() => novoJogo({ nome: '  ', classe: 'mago', retrato: 0 }, 1)).toThrow('nome');
  });
});

describe('acampamento', () => {
  it('equipa só o que o personagem conhece', () => {
    const { habilidadesIniciais: iniciais } = CLASSES.guerreiro;
    const j = equipar(jogo(), 'principal', { sequencia: [...iniciais].reverse(), passivas: [] });
    expect(j.grupo[0]?.sequencia).toEqual([...iniciais].reverse());
    expect(() => equipar(j, 'principal', { sequencia: ['curar'], passivas: [] })).toThrow('não conhece');
  });

  it('muda a ordem da linha', () => {
    const antes = jogo().grupo.map((p) => p.id);
    const depois = avancarNaLinha(jogo(), antes[1] ?? '').grupo.map((p) => p.id);
    expect(depois).toEqual([antes[1], antes[0], antes[2]]);
    expect(avancarNaLinha(jogo(), antes[0] ?? '').grupo.map((p) => p.id)).toEqual(antes);
  });

  it('troca com a reserva, menos o principal', () => {
    const semMago = mandarParaReserva(jogo(), 'mago');
    expect(semMago.grupo).toHaveLength(2);
    expect(trazerDaReserva(semMago, 'mago').grupo).toHaveLength(3);
    expect(() => mandarParaReserva(jogo(), 'principal')).toThrow('principal');
    const cheio = { ...semMago, grupo: Array.from({ length: 5 }, (_, i) => heroi({ id: `x${i}` })) };
    expect(() => trazerDaReserva(cheio, 'mago')).toThrow('cheio');
  });

  it('não muda nada com o grupo na torre', () => {
    const { jogo: dentro } = entrarNaTorre(jogo(), 1, 7, AGORA);
    expect(() => mandarParaReserva(dentro, 'mago')).toThrow('na torre');
  });
});

describe('torre', () => {
  it('completa o pergaminho até 1 sem acumular', () => {
    const comTres = { ...jogo(), inventario: { ...jogo().inventario, pergaminho_retorno: 3 } };
    expect(entrarNaTorre(jogo(), 1, 7, AGORA).jogo.incursao?.inventario.pergaminho_retorno).toBe(1);
    expect(entrarNaTorre(comTres, 1, 7, AGORA).jogo.incursao?.inventario.pergaminho_retorno).toBe(3);
  });

  it('derrota começa a espera; sair com pergaminho, não', () => {
    // Todos com 1 de PV ao lado do boss: a luta acaba em derrota.
    const perto = naTorre(jogo(), (e) => {
      const boss = e.mapa.eventos.find((ev) => ev.tipo === 'boss');
      if (!boss) throw new Error('sem boss');
      const { x, y } = boss.posicao;
      return {
        posicao: { x: x - 2, y },
        reveladas: e.reveladas.map(() => true),
        conhecidos: e.mapa.eventos.map((ev) => ev.id),
        grupo: e.grupo.map((m) => ({ ...m, pv: 1, pm: 0 })),
      };
    });
    const destino = perto.incursao?.mapa.eventos.find((ev) => ev.tipo === 'boss')?.posicao ?? { x: 0, y: 0 };
    const perdeu = agirNaTorre(perto, { tipo: 'mover', destino }, AGORA).jogo;
    expect(perdeu.incursao?.situacao).toBe('derrotado');
    const acampado = voltarAoAcampamento(perdeu);
    expect(acampado.esperaAte).toBe(AGORA + ESPERA_DERROTA_MS);
    expect(() => entrarNaTorre(acampado, 1, 8, AGORA + 1000)).toThrow('se recupera');
    expect(() => entrarNaTorre(acampado, 1, 8, AGORA + ESPERA_DERROTA_MS)).not.toThrow();

    const saiu = agirNaTorre(naTorre(jogo(), () => ({})), { tipo: 'retornar' }, AGORA).jogo;
    expect(voltarAoAcampamento(saiu).esperaAte).toBeNull();
  });

  it('na volta traz itens; caído retorna ao grupo e trocado vai para a reserva', () => {
    const j = naTorre(jogo(), (e) => ({
      grupo: e.grupo.slice(0, 1),
      naCidade: [
        { personagem: heroi({ id: 'caiu' }), motivo: 'caido' },
        { personagem: heroi({ id: 'trocado' }), motivo: 'retirado' },
      ],
      inventario: { ...e.inventario, ouro: 40 },
    }));
    expect(() => voltarAoAcampamento(j)).toThrow('não terminou');
    const volta = voltarAoAcampamento(agirNaTorre(j, { tipo: 'retornar' }, AGORA).jogo);
    expect(volta.grupo.map((p) => p.id)).toEqual(['principal', 'caiu']);
    expect(volta.reserva.map((p) => p.id)).toEqual(['trocado']);
    expect(volta.inventario).toMatchObject({ ouro: 40, pergaminho_retorno: 0 });
    expect(volta.incursao).toBeNull();
  });

  it('o jogo inteiro sobrevive a JSON no meio do andar', () => {
    const { jogo: j } = entrarNaTorre(jogo(), 1, 7, AGORA);
    expect(JSON.parse(JSON.stringify(j))).toEqual(j);
  });
});
