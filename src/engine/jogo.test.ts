import { describe, expect, it } from 'vitest';
import { heroi, peca } from './cenario-teste';
import { INVENTARIO_VAZIO, TAVERNA } from './dados/balanceamento';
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
  const j = entrarNaTorre(base, 1, 7).jogo;
  if (!j.incursao) throw new Error('sem incursão');
  return { ...j, incursao: { ...j.incursao, ...muda(j.incursao) } };
}

describe('novoJogo', () => {
  it('guarda a visão escolhida', () => {
    const jogo = novoJogo({ nome: 'Ana', classe: 'mago', retrato: 0 }, 1, 'de_cima');
    expect(jogo.visao).toBe('de_cima');
  });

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
    const sequencia = [null, ...[...iniciais].reverse(), null];
    const j = equipar(jogo(), 'principal', { sequencia, passivas: [] });
    expect(j.grupo[0]?.sequencia).toEqual(sequencia);
    expect(() => equipar(j, 'principal', { sequencia: ['curar', null, null, null], passivas: [] })).toThrow('não conhece');
  });

  it('muda a ordem da linha', () => {
    const antes = jogo().grupo.map((p) => p.id);
    const depois = avancarNaLinha(jogo(), antes[1] ?? '').grupo.map((p) => p.id);
    expect(depois).toEqual([antes[1], antes[0], antes[2]]);
    expect(avancarNaLinha(jogo(), antes[0] ?? '').grupo.map((p) => p.id)).toEqual(antes);
  });

  it('não muda nada com o grupo na torre', () => {
    const { jogo: dentro } = entrarNaTorre(jogo(), 1, 7);
    expect(() => avancarNaLinha(dentro, 'mago')).toThrow('na torre');
  });
});

describe('torre', () => {
  it('volta pelo cristal sem gastar nada', () => {
    const inventario = { ...INVENTARIO_VAZIO, pocao_vida: 2 };
    const saiu = agirNaTorre(naTorre({ ...jogo(), inventario }, () => ({})), { tipo: 'retornar' }).jogo;
    expect(saiu.incursao?.situacao).toBe('saiu');
    expect(voltarACidade(saiu, 99, AGORA).inventario).toEqual(inventario);
  });

  it('leva até o limite da mochila e soma o resto na volta', () => {
    const inventario = { ...INVENTARIO_VAZIO, ouro: 30, pocao_vida: 8, pocao_reviver: 1, pocao_mana: 7, elixir_forca: 3 };
    const dentro = entrarNaTorre({ ...jogo(), inventario }, 1, 7).jogo;
    expect(dentro.incursao?.inventario).toEqual({
      ...INVENTARIO_VAZIO, ouro: 30, pocao_vida: 5, pocao_reviver: 1, pocao_mana: 5, elixir_forca: 1,
    });
    expect(dentro.inventario).toEqual({ ...INVENTARIO_VAZIO, pocao_vida: 3, pocao_mana: 2, elixir_forca: 2 });
    const volta = voltarACidade(agirNaTorre(dentro, { tipo: 'retornar' }).jogo, 99, AGORA);
    expect(volta.inventario).toEqual(inventario);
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
      return voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 99, AGORA);
    };
    expect(volta(0).taverna).toEqual(jogo().taverna);
    const [antes, depois] = [jogo().taverna.lista, volta(1).taverna.lista];
    expect(depois).toHaveLength(4);
    expect(depois.some((o) => antes.some((a) => a.personagem.id === o.personagem.id))).toBe(false);
  });

  it('derrota não tem espera, mas o que se achou na incursão fica na torre', () => {
    const [guardada, achada] = [peca({ id: 'a' }), peca({ id: 'b' })];
    const cidade = { ...jogo(), pecas: [guardada], inventario: { ...INVENTARIO_VAZIO, ouro: 200, pocao_vida: 2 } };
    // Todos com 1 de PV ao lado do boss: a luta acaba em derrota.
    const perto = naTorre(cidade, (e) => {
      const boss = e.mapa.eventos.find((ev) => ev.tipo === 'boss');
      if (!boss) throw new Error('sem boss');
      const { x, y } = boss.posicao;
      return {
        posicao: { x: x - 2, y },
        reveladas: e.reveladas.map(() => true),
        conhecidos: e.mapa.eventos.map((ev) => ev.id),
        grupo: e.grupo.map((m) => ({ ...m, pv: 1, pm: 0 })),
        inventario: { ...e.inventario, ouro: 350, pocao_vida: 1, pocao_mana: 2, elixir_forca: 1 },
        pecas: [achada],
      };
    });
    const destino = perto.incursao?.mapa.eventos.find((ev) => ev.tipo === 'boss')?.posicao ?? { x: 0, y: 0 };
    const { jogo: perdeu, acontecimentos } = agirNaTorre(perto, { tipo: 'mover', destino });
    expect(perdeu.incursao?.situacao).toBe('derrotado');
    // Volta o que foi trazido e não se gastou, e 90% do ouro da entrada.
    expect(acontecimentos).toContainEqual({
      tipo: 'perdeu_espolio',
      perdido: { ...INVENTARIO_VAZIO, ouro: 170, pocao_mana: 2, elixir_forca: 1 },
      pecas: [achada],
    });
    const volta = voltarACidade(perdeu, 99, AGORA);
    expect(volta.inventario).toEqual({ ...INVENTARIO_VAZIO, ouro: 180, pocao_vida: 1 });
    expect(volta.pecas).toEqual([guardada]);
    expect(() => entrarNaTorre(volta, 1, 8)).not.toThrow();
  });

  it('sair pelo cristal traz tudo', () => {
    const j = naTorre(jogo(), (e) => ({ inventario: { ...e.inventario, ouro: 90, elixir_pedra: 1 } }));
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 99, AGORA);
    expect(volta.inventario).toMatchObject({ ouro: 90, elixir_pedra: 1 });
  });

  it.each(['saiu', 'venceu'] as const)('na volta (%s) as peças achadas se juntam às guardadas', (situacao) => {
    const [guardada, achada] = [peca({ id: 'a' }), peca({ id: 'b' })];
    const j = naTorre({ ...jogo(), pecas: [guardada] }, () => ({ pecas: [achada], situacao }));
    expect(voltarACidade(j, 99, AGORA).pecas).toEqual([guardada, achada]);
  });

  it('caídos deixados para trás voltam ao lugar de antes na linha; quem entrou na torre fica no fim', () => {
    const base = jogo();
    const [primeiro, segundo, terceiro] = base.grupo;
    if (!primeiro || !segundo || !terceiro) throw new Error('grupo incompleto');
    const j = naTorre(base, (e) => ({
      grupo: e.grupo.slice(1, 2).flatMap((m) => [m, { ...m, personagem: heroi({ id: 'novo' }) }]),
      naCidade: [
        { personagem: terceiro, motivo: 'caido' },
        { personagem: primeiro, motivo: 'caido' },
      ],
    }));
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 99, AGORA);
    expect(volta.grupo.map((p) => p.id)).toEqual([primeiro.id, segundo.id, terceiro.id, 'novo']);
  });

  it('a ordem mudada no descanso vale na cidade', () => {
    const base = jogo();
    const ids = base.grupo.map((p) => p.id);
    const j = naTorre(base, (e) => ({ grupo: [...e.grupo].reverse() }));
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 99, AGORA);
    expect(volta.grupo.map((p) => p.id)).toEqual([...ids].reverse());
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
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 99, AGORA);
    expect(volta.grupo.map((p) => p.id)).toEqual(['principal', 'caiu']);
    expect(volta.reserva).toEqual([]);
    expect(volta.taverna.esperando.map((x) => x.personagem.id)).toEqual(['trocado']);
    expect(volta.taverna.esperando[0]?.ate).toBe(AGORA + TAVERNA.esperaMs);
    expect(volta.inventario).toMatchObject({ ouro: 40 });
    expect(volta.incursao).toBeNull();
  });

  it('o jogo inteiro sobrevive a JSON no meio do andar', () => {
    const { jogo: j } = entrarNaTorre(jogo(), 1, 7);
    expect(JSON.parse(JSON.stringify(j))).toEqual(j);
  });
});
