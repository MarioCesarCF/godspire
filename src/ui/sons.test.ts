import { describe, expect, it } from 'vitest';
import { INVENTARIO_VAZIO } from '../engine/dados/balanceamento';
import type { Acontecimento, EventoMapa } from '../engine/types';
import { EFEITOS, FAIXA_MS, MUSICAS, faixaDaVez, somDoCombate, sonsDosAcontecimentos } from './sons';

const ARQUIVOS = Object.keys(import.meta.glob('./som/**/*.mp3'));
const naPasta = (pasta: string): string[] =>
  ARQUIVOS.filter((f) => f.includes(`/${pasta}/`)).map((f) => f.replace(/^.*\/|\.mp3$/g, '')).sort();

const armadilha: EventoMapa = { id: 'armadilha-1', tipo: 'armadilha', posicao: { x: 1, y: 1 } };

describe('sons', () => {
  it('todo som tem arquivo, e nenhum arquivo sobra', () => {
    expect(naPasta('efeitos')).toEqual(Object.values(EFEITOS).flat().sort());
    expect(naPasta('musicas')).toEqual(Object.values(MUSICAS).flat().sort());
  });

  it('as músicas da cidade se revezam e as outras ficam', () => {
    const vezes = MUSICAS.cidade.map((_, i) => faixaDaVez('cidade', i * FAIXA_MS));
    expect(vezes).toEqual(MUSICAS.cidade);
    expect(faixaDaVez('cidade', vezes.length * FAIXA_MS)).toBe('cidade0');
    expect(faixaDaVez('torre', 3 * FAIXA_MS)).toBe('torre');
  });

  it('repetidos tocam uma vez só', () => {
    const bau: Acontecimento = { tipo: 'bau', conteudo: { ...INVENTARIO_VAZIO } };
    expect(sonsDosAcontecimentos([bau, bau])).toEqual(['bau']);
  });

  it('subir de nível não soa no mapa: o som vem com o aviso, no fim da luta', () => {
    expect(sonsDosAcontecimentos([{ tipo: 'subiu_nivel', id: 'a', nivel: 2 }])).toEqual([]);
  });

  it('armadilha desarmada na hora não dá alerta', () => {
    expect(sonsDosAcontecimentos([{ tipo: 'revelou', evento: armadilha }])).toEqual(['alerta']);
    expect(
      sonsDosAcontecimentos([
        { tipo: 'revelou', evento: armadilha },
        { tipo: 'armadilha_desarmada', evento: armadilha },
      ]),
    ).toEqual(['desarme']);
  });

  it('o golpe soa conforme a habilidade', () => {
    const dano = { tipo: 'dano', alvo: 'a', valor: 1, critico: false, pvRestante: 1 } as const;
    expect(somDoCombate(dano, 'ataque')).toBe('golpe');
    expect(somDoCombate(dano, 'raio')).toBe('impacto');
    expect(somDoCombate(dano, 'bola_de_fogo')).toBe('fogo');
    expect(somDoCombate({ ...dano, critico: true }, 'raio')).toBe('critico');
  });

  it('curar e fortalecer não abrem com som de ataque, e a mana do golpe não abafa o golpe', () => {
    const acao = (habilidade: string) => ({ tipo: 'acao', tempo: 0, ator: 'a', habilidade, semPm: false }) as const;
    const abertura = (id: string) => somDoCombate(acao(id), id);
    for (const id of ['curar', 'imposicao_de_maos', 'balada_serena', 'mantra']) expect(abertura(id)).toBeNull();
    for (const id of ['grito_de_guerra', 'escudo_arcano', 'chamar_fera']) expect(abertura(id)).toBe('bencao');
    expect(['ataque_fisico', 'raio', 'maldicao_fraqueza'].map(abertura)).toEqual(['ataque', 'magia', 'magia']);
    const mana = { tipo: 'mana', alvo: 'a', valor: 3, pmRestante: 9 } as const;
    expect(somDoCombate(mana, 'balada_serena')).toBe('cura');
    expect(somDoCombate(mana, 'ataque_magico')).toBeNull();
  });
});
