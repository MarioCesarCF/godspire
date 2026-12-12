import { describe, expect, it } from 'vitest';
import { heroi, peca } from './cenario-teste';
import { ESPERA_DERROTA_MS, INVENTARIO_VAZIO, TAVERNA } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import {
  agirNaTorre,
  avancarNaLinha,
  entrarNaTorre,
  equipar,
  novoJogo,
  voltarACidade,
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

describe('na cidade', () => {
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

  it('não muda nada com o grupo na torre', () => {
    const { jogo: dentro } = entrarNaTorre(jogo(), 1, 7, AGORA);
    expect(() => avancarNaLinha(dentro, 'mago')).toThrow('na torre');
  });
});

describe('torre', () => {
  it('completa o pergaminho até 1 sem acumular', () => {
    expect(entrarNaTorre(jogo(), 1, 7, AGORA).jogo.incursao?.inventario.pergaminho_retorno).toBe(1);
    const saiu = agirNaTorre(naTorre(jogo(), () => ({})), { tipo: 'retornar' }, AGORA).jogo;
    expect(voltarACidade(saiu, 99, AGORA).inventario.pergaminho_retorno).toBe(0);
  });

  it('leva até o limite da mochila e soma o resto na volta', () => {
    const inventario = { ...INVENTARIO_VAZIO, ouro: 30, pocao_vida: 8, pocao_reviver: 1, pergaminho_retorno: 4, elixir_forca: 3 };
    const dentro = entrarNaTorre({ ...jogo(), inventario }, 1, 7, AGORA).jogo;
    expect(dentro.incursao?.inventario).toEqual({
      ...INVENTARIO_VAZIO, ouro: 30, pocao_vida: 5, pocao_reviver: 1, pergaminho_retorno: 2, elixir_forca: 1,
    });
    expect(dentro.inventario).toEqual({ ...INVENTARIO_VAZIO, pocao_vida: 3, pergaminho_retorno: 2, elixir_forca: 2 });
    const volta = voltarACidade(agirNaTorre(dentro, { tipo: 'retornar' }, AGORA).jogo, 99, AGORA);
    expect(volta.inventario).toEqual({ ...inventario, pergaminho_retorno: 3 });
  });

  it('voltar depois de vencer o topo marca a conquista, que não se perde', () => {
    const venceu = naTorre(jogo(), () => ({ situacao: 'venceu' }));
    const conquistado = voltarACidade(venceu, 99, AGORA);
    expect(jogo().conquistou).toBe(false);
    expect(conquistado.conquistou).toBe(true);
    const saiu = naTorre(conquistado, () => ({ situacao: 'saiu' }));
    expect(voltarACidade(saiu, 99, AGORA).conquistou).toBe(true);
  });

  it('a taverna só renova se houve vitória', () => {
    const volta = (lutasVencidas: number) => {
      const j = naTorre(jogo(), () => ({ lutasVencidas }));
      return voltarACidade(agirNaTorre(j, { tipo: 'retornar' }, AGORA).jogo, 99, AGORA);
    };
    expect(volta(0).taverna).toEqual(jogo().taverna);
    const [antes, depois] = [jogo().taverna.lista, volta(1).taverna.lista];
    expect(depois).toHaveLength(4);
    expect(depois.some((o) => antes.some((a) => a.personagem.id === o.personagem.id))).toBe(false);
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
    const acampado = voltarACidade(perdeu, 99, AGORA);
    expect(acampado.esperaAte).toBe(AGORA + ESPERA_DERROTA_MS);
    expect(() => entrarNaTorre(acampado, 1, 8, AGORA + 1000)).toThrow('se recupera');
    expect(() => entrarNaTorre(acampado, 1, 8, AGORA + ESPERA_DERROTA_MS)).not.toThrow();

    const saiu = agirNaTorre(naTorre(jogo(), () => ({})), { tipo: 'retornar' }, AGORA).jogo;
    expect(voltarACidade(saiu, 99, AGORA).esperaAte).toBeNull();
  });

  it.each(['saiu', 'derrotado'] as const)('na volta (%s) as peças achadas se juntam às guardadas', (situacao) => {
    const [guardada, achada] = [peca({ id: 'a' }), peca({ id: 'b' })];
    const j = naTorre({ ...jogo(), pecas: [guardada] }, () => ({ pecas: [achada], situacao }));
    expect(voltarACidade(j, 99, AGORA).pecas).toEqual([guardada, achada]);
  });

  it('na volta traz itens; caído retorna ao grupo e trocado espera na taverna', () => {
    const j = naTorre(jogo(), (e) => ({
      grupo: e.grupo.slice(0, 1),
      naCidade: [
        { personagem: heroi({ id: 'caiu' }), motivo: 'caido' },
        { personagem: heroi({ id: 'trocado' }), motivo: 'retirado' },
      ],
      inventario: { ...e.inventario, ouro: 40 },
    }));
    expect(() => voltarACidade(j, 99, AGORA)).toThrow('não terminou');
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }, AGORA).jogo, 99, AGORA);
    expect(volta.grupo.map((p) => p.id)).toEqual(['principal', 'caiu']);
    expect(volta.reserva).toEqual([]);
    expect(volta.taverna.esperando.map((x) => x.personagem.id)).toEqual(['trocado']);
    expect(volta.taverna.esperando[0]?.ate).toBe(AGORA + TAVERNA.esperaMs);
    expect(volta.inventario).toMatchObject({ ouro: 40, pergaminho_retorno: 0 });
    expect(volta.incursao).toBeNull();
  });

  it('o jogo inteiro sobrevive a JSON no meio do andar', () => {
    const { jogo: j } = entrarNaTorre(jogo(), 1, 7, AGORA);
    expect(JSON.parse(JSON.stringify(j))).toEqual(j);
  });
});
