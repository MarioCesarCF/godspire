import { describe, expect, it } from 'vitest';
import { heroi } from './cenario-teste';
import {
  ampliarCasa,
  chamarDaCasa,
  chamarDaTaverna,
  cobrarPrazo,
  comprarItem,
  contratar,
  desfazerReserva,
  precoDoItem,
  proximaObra,
  renovarTaverna,
  reservar,
  tirarDoGrupo,
} from './cidade';
import { CASA, GRUPO, TAVERNA, ouroDoAndar } from './dados/balanceamento';
import { entrarNaTorre, novoJogo } from './jogo';
import type { EstadoJogo } from './types';

const AGORA = 1_000_000;
const jogo = (muda: Partial<EstadoJogo> = {}, ouro = 100_000): EstadoJogo => {
  const novo = novoJogo({ nome: 'Ana', classe: 'guerreiro', retrato: 0 }, 1);
  return { ...novo, inventario: { ...novo.inventario, ouro }, ...muda };
};
const cheio = (): EstadoJogo => {
  const j = jogo();
  return { ...j, grupo: [...j.grupo, heroi({ id: 'a' }), heroi({ id: 'b' })] };
};
const primeira = (j: EstadoJogo) => {
  const [oferta] = j.taverna.lista;
  if (!oferta) throw new Error('taverna vazia');
  return oferta;
};

describe('taverna', () => {
  it('oferece gente do nível do recorde, com preço da raridade e sem nome repetido', () => {
    for (let semente = 1; semente <= 50; semente++) {
      const j = renovarTaverna(jogo({ recorde: 6 }), semente);
      expect(j.taverna.lista).toHaveLength(TAVERNA.ofertas);
      for (const { personagem: p, preco } of j.taverna.lista) {
        expect(p.nivel).toBe(6);
        expect(preco).toBe(Math.round(TAVERNA.preco[p.raridade] * ouroDoAndar(6)));
      }
      const nomes = [...j.grupo, ...j.taverna.lista.map((o) => o.personagem)].map((p) => p.nome);
      expect(new Set(nomes).size).toBe(nomes.length);
    }
  });

  it('contrata para o grupo, cobra e tira da lista', () => {
    const j = jogo();
    const { personagem, preco } = primeira(j);
    const depois = contratar(j, personagem.id);
    expect(depois.grupo.at(-1)).toEqual(personagem);
    expect(depois.inventario.ouro).toBe(j.inventario.ouro - preco);
    expect(depois.taverna.lista).toHaveLength(TAVERNA.ofertas - 1);
    expect(() => contratar(depois, personagem.id)).toThrow('não está na taverna');
  });

  it('com o ouro contado contrata; com 1 a menos, não', () => {
    const { personagem, preco } = primeira(jogo());
    expect(contratar(jogo({}, preco), personagem.id).inventario.ouro).toBe(0);
    expect(() => contratar(jogo({}, preco - 1), personagem.id)).toThrow('Falta ouro');
  });

  it('com o grupo cheio contrata para a casa; sem casa, recusa', () => {
    const { id } = primeira(cheio()).personagem;
    expect(() => contratar(cheio(), id)).toThrow('Sem vaga');
    expect(contratar({ ...cheio(), lugaresCasa: 1 }, id).reserva.map((p) => p.id)).toEqual([id]);
  });

  it('o reservado resiste à renovação, com o mesmo preço, e ocupa a única vaga', () => {
    const j = jogo();
    const oferta = primeira(j);
    const reservado = reservar(j, oferta.personagem.id);
    const renovado = renovarTaverna({ ...reservado, recorde: 9 }, 2);
    expect(renovado.taverna.reservada).toEqual(oferta);
    expect(renovado.taverna.lista).toHaveLength(TAVERNA.ofertas);
    expect(() => reservar(renovado, primeira(renovado).personagem.id)).toThrow('Já há alguém');
    expect(contratar(renovado, oferta.personagem.id).taverna.reservada).toBeNull();
    expect(desfazerReserva(reservado).taverna).toMatchObject({ reservada: null, lista: { length: 4 } });
  });
});

describe('quem sai do grupo', () => {
  it('vai para a casa se há lugar; senão espera na taverna', () => {
    const comCasa = tirarDoGrupo(jogo({ lugaresCasa: 1 }), 'mago', AGORA);
    expect(comCasa.reserva.map((p) => p.id)).toEqual(['mago']);
    const segundo = tirarDoGrupo(comCasa, 'clerigo', AGORA);
    expect(segundo.taverna.esperando).toMatchObject([
      { personagem: { id: 'clerigo' }, ate: AGORA + TAVERNA.esperaMs },
    ]);
    expect(() => tirarDoGrupo(jogo(), 'principal', AGORA)).toThrow('principal');
  });

  it('volta de graça até o prazo e some depois dele', () => {
    const j = tirarDoGrupo(jogo({}, 0), 'mago', AGORA);
    const fim = AGORA + TAVERNA.esperaMs;
    expect(chamarDaTaverna(j, 'mago', fim - 1).grupo.map((p) => p.id)).toContain('mago');
    expect(() => chamarDaTaverna(j, 'mago', fim)).toThrow('não está mais');
    expect(cobrarPrazo(j, fim - 1)).toBe(j);
    expect(cobrarPrazo(j, fim).taverna.esperando).toEqual([]);
  });

  it('da casa só volta se há vaga no grupo', () => {
    const naCasa = { lugaresCasa: 3, reserva: [heroi({ id: 'x' })] };
    expect(chamarDaCasa(jogo(naCasa), 'x').grupo.at(-1)?.id).toBe('x');
    expect(() => chamarDaCasa({ ...cheio(), ...naCasa }, 'x')).toThrow('cheio');
    expect(cheio().grupo).toHaveLength(GRUPO.maximo);
  });
});

describe('casa e loja', () => {
  it('amplia até o máximo, cada obra mais cara', () => {
    let j = jogo();
    const precos: number[] = [];
    for (let obra = proximaObra(j); obra; obra = proximaObra(j)) {
      precos.push(obra.preco);
      j = ampliarCasa(j);
      expect(j.lugaresCasa).toBe(obra.lugares);
    }
    expect(precos).toHaveLength(CASA.length);
    expect(precos).toEqual([...precos].sort((a, b) => a - b));
    expect(() => ampliarCasa(j)).toThrow('tamanho máximo');
  });

  it('vende item pelo preço do recorde', () => {
    const depois = comprarItem(jogo({ recorde: 5 }, 1000), 'pocao_vida');
    expect(depois.inventario).toMatchObject({ pocao_vida: 1, ouro: 1000 - precoDoItem('pocao_vida', 5) });
    expect(() => comprarItem(jogo({}, 0), 'pocao_vida')).toThrow('Falta ouro');
  });

  it('nada funciona com o grupo na torre', () => {
    const { jogo: dentro } = entrarNaTorre(jogo(), 1, 7, AGORA);
    expect(() => comprarItem(dentro, 'pocao_vida')).toThrow('na torre');
    expect(() => contratar(dentro, primeira(dentro).personagem.id)).toThrow('na torre');
  });
});
