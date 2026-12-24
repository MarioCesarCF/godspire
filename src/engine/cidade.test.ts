import { describe, expect, it } from 'vitest';
import { heroi, peca } from './cenario-teste';
import {
  ampliarCasa,
  chamarDaCasa,
  chamarDaTaverna,
  cobrarPrazo,
  comprarItem,
  contratar,
  desfazerReserva,
  dispensar,
  dispensarDaTaverna,
  encantarPeca,
  evoluir,
  melhorarPeca,
  precoDaEvolucao,
  precoDaTroca,
  precoDoItem,
  proximaObra,
  renovarTaverna,
  reservar,
  tirarDoGrupo,
  tirarPeca,
  trocarClasse,
  trocarComCasa,
  venderPeca,
  vestirPeca,
} from './cidade';
import { APRENDIZADO, AVANCADA, CASA, EVOLUCAO, GRUPO, RARIDADES, TAVERNA, ouroDoAndar } from './dados/balanceamento';
import { CLASSES } from './dados/classes';
import { EQUIPAMENTO } from './dados/equipamento';
import { precoDaMelhoria, precoDeEncantar, precoDeVenda } from './equipamento';
import { entrarNaTorre, novoJogo } from './jogo';
import { atributosFinais, fichaDeCombate, habilidadesDaEvolucao, repertorio } from './personagem';
import type { ClasseId, EstadoJogo } from './types';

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

  it('troca com um morador numa ação só, mesmo com o grupo e a casa cheios', () => {
    const j = { ...cheio(), lugaresCasa: 1, reserva: [heroi({ id: 'x' })] };
    const posicao = j.grupo.findIndex((p) => p.id === 'a');
    const trocado = trocarComCasa(j, 'a', 'x');
    expect(trocado.grupo[posicao]?.id).toBe('x');
    expect(trocado.reserva.map((p) => p.id)).toEqual(['a']);
    expect(() => trocarComCasa(j, 'principal', 'x')).toThrow('principal');
  });

  it('dispensa do grupo ou da casa, e as peças ficam na cidade', () => {
    const armado = { ...heroi({ id: 'x' }), arma: peca({ id: 'espada' }) };
    const j = jogo({ lugaresCasa: 3, reserva: [armado] });
    const semX = dispensar(j, 'x');
    expect(semX.reserva).toEqual([]);
    expect(semX.pecas.map((q) => q.id)).toEqual(['espada']);
    expect(dispensar(j, 'mago').grupo.map((p) => p.id)).not.toContain('mago');
    expect(() => dispensar(j, 'principal')).toThrow('principal');
  });

  it('na taverna, dispensa sem esperar o prazo', () => {
    const j = tirarDoGrupo(jogo(), 'mago', AGORA);
    expect(dispensarDaTaverna(j, 'mago').taverna.esperando).toEqual([]);
    expect(() => dispensarDaTaverna(j, 'ninguem')).toThrow();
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
    const { jogo: dentro } = entrarNaTorre(jogo(), 1, 7);
    expect(() => comprarItem(dentro, 'pocao_vida')).toThrow('na torre');
    expect(() => contratar(dentro, primeira(dentro).personagem.id)).toThrow('na torre');
  });
});

describe('equipamento', () => {
  const espada = peca({ id: 'espada' });
  const machado = peca({ id: 'machado', nivel: 3 });
  const orbe = peca({ id: 'orbe', tipo: 'arma_magica', nome: 'Orbe' });
  const manto = peca({ id: 'manto', tipo: 'armadura_magica', nome: 'Túnica' });
  const couraca = peca({ id: 'couraca', tipo: 'armadura_fisica', nome: 'Couraça de couro' });
  const comPecas = (ouro?: number) => jogo({ pecas: [espada, machado, orbe, manto, couraca] }, ouro);
  /** Todas as peças do jogo, estejam onde estiverem. */
  const todas = (j: EstadoJogo): string[] =>
    [
      ...j.pecas,
      ...[...j.grupo, ...j.reserva, ...j.taverna.esperando.map((e) => e.personagem)].flatMap((p) =>
        [p.arma, p.armadura].filter((x) => x !== null),
      ),
    ]
      .map((p) => p.id)
      .sort();
  const existentes = todas(comPecas());
  const principal = (j: EstadoJogo) => j.grupo.find((p) => p.id === 'principal');

  it('vestir troca com a guardada, sem sumir nem duplicar', () => {
    const um = vestirPeca(comPecas(), 'principal', 'espada');
    const dois = vestirPeca(vestirPeca(um, 'principal', 'machado'), 'principal', 'couraca');
    expect(principal(dois)).toMatchObject({ arma: machado, armadura: couraca });
    expect(dois.pecas.map((p) => p.id).sort()).toEqual(['espada', 'manto', 'orbe']);
    for (const j of [um, dois, tirarPeca(dois, 'principal', 'arma')]) expect(todas(j)).toEqual(existentes);
    expect(principal(tirarPeca(dois, 'principal', 'arma'))?.arma).toBeNull();
    expect(() => vestirPeca(dois, 'mago', 'machado')).toThrow('não está guardada');
  });

  it('arma e armadura mágicas não servem no Guerreiro, e as físicas não servem no Mago', () => {
    expect(() => vestirPeca(comPecas(), 'principal', 'orbe')).toThrow('não serve');
    expect(() => vestirPeca(comPecas(), 'principal', 'manto')).toThrow('não serve');
    expect(() => vestirPeca(comPecas(), 'mago', 'espada')).toThrow('não serve');
    expect(() => vestirPeca(comPecas(), 'mago', 'couraca')).toThrow('não serve');
    expect(vestirPeca(comPecas(), 'mago', 'orbe').pecas).toHaveLength(4);
  });

  it('melhora guardada ou vestida, até o máximo, cobrando cada vez', () => {
    const vestido = vestirPeca(comPecas(), 'principal', 'espada');
    expect(melhorarPeca(vestido, 'manto').pecas.find((p) => p.id === 'manto')?.melhoria).toBe(1);
    let j = vestido;
    let gasto = 0;
    for (let i = 0; i < EQUIPAMENTO.melhorias.length; i++) {
      gasto += precoDaMelhoria(peca({ melhoria: i })) ?? 0;
      j = melhorarPeca(j, 'espada');
    }
    expect(principal(j)?.arma?.melhoria).toBe(EQUIPAMENTO.melhorias.length);
    expect(j.inventario.ouro).toBe(vestido.inventario.ouro - gasto);
    expect(todas(j)).toEqual(existentes);
    expect(() => melhorarPeca(j, 'espada')).toThrow('máximo');
    expect(() => melhorarPeca(comPecas(0), 'espada')).toThrow('Falta ouro');
  });

  it('vende só a guardada', () => {
    const vendido = venderPeca(comPecas(0), 'machado');
    expect(vendido.inventario.ouro).toBe(precoDeVenda(machado));
    expect(todas(vendido)).not.toContain('machado');
    expect(() => venderPeca(vestirPeca(comPecas(), 'principal', 'espada'), 'espada')).toThrow('não está guardada');
  });

  it('para a casa leva as peças; para a espera, deixa na cidade', () => {
    const vestido = vestirPeca(vestirPeca(comPecas(), 'mago', 'orbe'), 'mago', 'manto');
    const naCasa = tirarDoGrupo({ ...vestido, lugaresCasa: 1 }, 'mago', AGORA);
    expect(naCasa.reserva[0]).toMatchObject({ arma: orbe, armadura: manto });
    const naEspera = tirarDoGrupo(vestido, 'mago', AGORA);
    expect(naEspera.taverna.esperando[0]?.personagem).toMatchObject({ arma: null, armadura: null });
    expect(naEspera.pecas).toHaveLength(5);
    for (const j of [naCasa, naEspera]) expect(todas(j)).toEqual(existentes);
  });

  it('nada muda com o grupo na torre', () => {
    const { jogo: dentro } = entrarNaTorre(comPecas(), 1, 7);
    expect(() => vestirPeca(dentro, 'principal', 'espada')).toThrow('na torre');
    expect(() => venderPeca(dentro, 'espada')).toThrow('na torre');
    expect(() => melhorarPeca(dentro, 'espada')).toThrow('na torre');
  });
});

describe('classe avançada', () => {
  const clerigo = heroi({ id: 'c', classe: 'clerigo', nivel: 20 });
  const com = (p = clerigo, ouro = 0): EstadoJogo => jogo({ grupo: [p], idPrincipal: 'c', recorde: 20 }, ouro);
  const dele = (j: EstadoJogo) => [...j.grupo, ...j.reserva].find((p) => p.id === 'c');

  it('a primeira troca é grátis; a seguinte custa andares de ouro', () => {
    const preco = Math.round(AVANCADA.preco * ouroDoAndar(20));
    const sacerdote = trocarClasse(com(clerigo, preco), 'c', 'sacerdote');
    expect(sacerdote.inventario.ouro).toBe(preco);
    expect(precoDaTroca(sacerdote.grupo[0] ?? clerigo, 20)).toBe(preco);
    const monge = trocarClasse(sacerdote, 'c', 'monge');
    expect(monge.inventario.ouro).toBe(0);
    expect(dele(monge)?.avancada).toBe('monge');
    expect(() => trocarClasse(monge, 'c', 'sacerdote')).toThrow('Falta ouro');
  });

  it('vale para quem está na casa', () => {
    const j = trocarClasse({ ...com(), grupo: [], reserva: [clerigo] }, 'c', 'monge');
    expect(dele(j)?.avancada).toBe('monge');
  });

  it('recusa nível baixo, outra base, a mesma classe e o grupo na torre', () => {
    expect(() => trocarClasse(com({ ...clerigo, nivel: 19 }), 'c', 'monge')).toThrow('nível 20');
    expect(() => trocarClasse(com(), 'c', 'bruxo')).toThrow('não pode ser Bruxo');
    expect(() => trocarClasse(trocarClasse(com(clerigo, 9999), 'c', 'monge'), 'c', 'monge')).toThrow('já é Monge');
    expect(() => trocarClasse(entrarNaTorre(com(), 20, 1).jogo, 'c', 'monge')).toThrow('na torre');
  });

  it('a arma e a armadura que deixam de servir voltam para a cidade', () => {
    const armado = {
      ...clerigo,
      arma: peca({ id: 'orbe', tipo: 'arma_magica' }),
      armadura: peca({ id: 'manto', tipo: 'armadura_magica' }),
    };
    const monge = trocarClasse(com(armado), 'c', 'monge');
    expect(monge.pecas.map((p) => p.id)).toEqual(['orbe', 'manto']);
    expect(dele(monge)).toMatchObject({ arma: null, armadura: null });
    expect(trocarClasse(com(armado), 'c', 'sacerdote').pecas).toEqual([]);
    expect(() => vestirPeca(monge, 'c', 'orbe')).toThrow('não serve');
  });

  it('trocar de novo tira da preparação só o que deixou de conhecer', () => {
    const sacerdote = trocarClasse(com({ ...clerigo, nivel: 35 }, 9999), 'c', 'sacerdote');
    const preparado = {
      ...sacerdote,
      grupo: sacerdote.grupo.map((p) => ({ ...p, sequencia: ['cura_maior', 'curar', 'ataque', null], passivas: ['graca'] })),
    };
    const monge = dele(trocarClasse(preparado, 'c', 'monge'));
    // Sai do lugar só a que ele deixou de conhecer; as outras não andam.
    expect(monge).toMatchObject({ sequencia: [null, 'curar', 'ataque', null], passivas: [] });
    expect(() => fichaDeCombate(monge ?? clerigo)).not.toThrow();
  });
});

describe('evolução de categoria', () => {
  const comum = heroi({ id: 'c', nivel: EVOLUCAO.nivel });
  const com = (p = comum, ouro = 1_000_000): EstadoJogo => jogo({ grupo: [p], idPrincipal: 'c', recorde: 75 }, ouro);
  const dele = (j: EstadoJogo) => {
    const p = [...j.grupo, ...j.reserva].find((x) => x.id === 'c');
    if (!p) throw new Error('sumiu');
    return p;
  };
  const opcao = (p = comum): string => habilidadesDaEvolucao(p)[0] ?? '';

  it('cobra 25% acima da taverna, sobe uma categoria e ensina a escolhida sem mexer na preparação', () => {
    const preco = Math.round(TAVERNA.preco.raro * 1.25 * ouroDoAndar(75));
    expect(precoDaEvolucao(comum, 75)).toBe(preco);
    const depois = evoluir(com(comum, preco), 'c', opcao());
    expect(depois.inventario.ouro).toBe(0);
    expect(dele(depois)).toEqual({ ...comum, raridade: 'raro', ordemHabilidades: [...comum.ordemHabilidades, opcao()] });
    expect(repertorio(dele(depois))).toContain(opcao());
  });

  it('de Comum a Lendário, toda classe ganha 3 habilidades e fica com os atributos de um Lendário', () => {
    for (const classe of Object.keys(CLASSES) as ClasseId[]) {
      for (let semente = 1; semente <= 50; semente++) {
        const inicial = heroi({ id: 'c', classe, semente, nivel: EVOLUCAO.nivel });
        let j = com(inicial);
        for (let i = 0; i < 3; i++) j = evoluir(j, 'c', opcao(dele(j)));
        const fim = dele(j);
        expect(fim.raridade).toBe('lendario');
        const conhecidas = repertorio(fim);
        expect(new Set(conhecidas).size).toBe(repertorio(inicial).length + 3);
        expect(atributosFinais(fim)).toEqual(atributosFinais({ ...inicial, raridade: 'lendario' }));
        expect(() => fichaDeCombate(fim)).not.toThrow();
        expect(precoDaEvolucao(fim, 75)).toBeNull();
        expect(() => evoluir(j, 'c', opcao(fim))).toThrow('categoria máxima');
      }
    }
  });

  it('vale para o principal Épico e para quem está na casa', () => {
    expect(dele(evoluir(com({ ...comum, raridade: 'epico' }), 'c', opcao())).raridade).toBe('lendario');
    expect(dele(evoluir({ ...com(), grupo: [], reserva: [comum] }, 'c', opcao())).raridade).toBe('raro');
  });

  it('recusa nível baixo, falta de ouro, habilidade que não serve e o grupo na torre', () => {
    expect(() => evoluir(com({ ...comum, nivel: EVOLUCAO.nivel - 1 }), 'c', opcao())).toThrow('nível 75');
    expect(() => evoluir(com(comum, 10), 'c', opcao())).toThrow('Falta ouro');
    for (const h of [comum.ordemHabilidades[0] ?? '', 'golpe_pesado', 'raio', 'ferreiro']) {
      expect(() => evoluir(com(), 'c', h)).toThrow('não pode aprender');
    }
    expect(() => evoluir(entrarNaTorre(com(), 75, 1).jogo, 'c', opcao())).toThrow('na torre');
  });

  it('só libera quando até o Comum já aprendeu tudo: senão a nova ficaria escondida', () => {
    const total = APRENDIZADO.sorteadas + 3;
    expect(Math.floor(EVOLUCAO.nivel / RARIDADES.comum.niveisPorHabilidade)).toBeGreaterThanOrEqual(total);
  });
});

describe('encantar peça', () => {
  const espada = peca({ id: 'espada', nivel: 30, raridade: 'raro' });
  const base = (muda: Partial<EstadoJogo> = {}, ouro?: number) => jogo({ recorde: 50, pecas: [espada], ...muda }, ouro);

  it('só a partir do andar 50 do recorde', () => {
    expect(() => encantarPeca(base({ recorde: 49 }), 'espada')).toThrow('andar 50');
    expect(encantarPeca(base(), 'espada').pecas[0]?.encantamento).not.toBeNull();
  });

  it('cobra o preço e dá o mesmo resultado para o mesmo jogo', () => {
    const j = base();
    const a = encantarPeca(j, 'espada');
    expect(a.inventario.ouro).toBe(j.inventario.ouro - precoDeEncantar(espada));
    expect(encantarPeca(j, 'espada')).toEqual(a);
    expect(j.pecas[0]?.encantamento).toBeNull();
  });

  it('falta de ouro não muda nada', () => {
    expect(() => encantarPeca(base({}, precoDeEncantar(espada) - 1), 'espada')).toThrow('Falta ouro');
  });

  it('refazer substitui, cobra mais e conta a tentativa; o +N continua', () => {
    const uma = encantarPeca(base({ pecas: [{ ...espada, melhoria: 3 }] }), 'espada');
    const duas = encantarPeca(uma, 'espada');
    expect(uma.pecas[0]?.encantamento?.rolagens).toBe(1);
    expect(duas.pecas[0]?.encantamento?.rolagens).toBe(2);
    expect(duas.pecas[0]?.melhoria).toBe(3);
    expect(uma.inventario.ouro - duas.inventario.ouro).toBe(precoDeEncantar(uma.pecas[0]!));
    expect(melhorarPeca(duas, 'espada').pecas[0]?.encantamento).toEqual(duas.pecas[0]?.encantamento);
  });

  it('encanta a peça vestida e ela chega à ficha de combate', () => {
    const vestida = vestirPeca(base(), 'principal', 'espada');
    const j = encantarPeca(vestida, 'espada');
    const arma = j.grupo.find((p) => p.id === 'principal')?.arma;
    expect(arma?.encantamento).not.toBeNull();
    expect(j.pecas).toHaveLength(0);
  });

  it('não encanta o que não existe e não vale com o grupo na torre', () => {
    expect(() => encantarPeca(base(), 'nada')).toThrow('não existe');
    const naTorre = entrarNaTorre(base(), 1, 5).jogo;
    expect(() => encantarPeca(naTorre, 'espada')).toThrow('torre');
  });
});
