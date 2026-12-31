import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { encantarPeca, trocarClasse, trocarComCasa } from './cidade';
import { converter } from './conversao';
import { NOMES } from './dados/aventureiros';
import { avancadasDe } from './dados/avancadas';
import { ROSTOS } from './dados/classes';
import { INVENTARIO_VAZIO } from './dados/balanceamento';
import { ENCONTROS } from './dados/encontros';
import { VERSAO_JOGO, agirNaTorre, entrarNaTorre, novoJogo, voltarACidade } from './jogo';
import { fichaDeCombate } from './personagem';
import { atributosDaPeca, serveEm } from './equipamento';
import { armadilhasUsadas, caminho, posicaoDe, transitavel } from './exploracao';
import { podeDescansar, podePreparar } from './incursao';
import { mesmoPonto, vizinhos } from './mapa';
import type { AcaoIncursao, EstadoIncursao, EstadoJogo, Inventario, Peca } from './types';

const ler = (versao: number): unknown =>
  JSON.parse(readFileSync(new URL(`./salvos-teste/versao-${versao}.json`, import.meta.url), 'utf8'));

// Gravados pelo motor de cada versão (68c4f6a, 8882ad9, 47d9baa, aee0702, 768deb0, 7147b36, 52c6013, 3a6c7f2,
// 5f69596, 0f290d0, 3ae37b5, 950f9d7, 038f26c, f4e4e1b, a52fc88, bf1cff1, a5add76, 3823738 e 5586026).
// Não editar à mão.
const SALVOS = ler(1) as Record<
  'cidade' | 'comReserva' | 'noMeioDoAndar' | 'incursaoTerminada',
  EstadoJogo
>;
const SALVOS_V2 = ler(2) as Record<'cidade' | 'esperando' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V3 = ler(3) as Record<'cidade' | 'esperando' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V4 = ler(4) as Record<'cidade' | 'esperando' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V5 = ler(5) as Record<'cidade' | 'esperando' | 'noMeioDoAndar' | 'comElixir', EstadoJogo>;
const SALVOS_V6 = ler(6) as Record<keyof typeof SALVOS_V5, EstadoJogo>;
const SALVOS_V7 = ler(7) as Record<'cidade' | 'noMeioDoAndar' | 'derrotado' | 'esperandoDerrota', EstadoJogo & { esperaAte: number | null }>;
const SALVOS_V8 = ler(8) as Record<'cidade' | 'noMeioDoAndar' | 'terminada', EstadoJogo>;
const SALVOS_V9 = ler(9) as Record<keyof typeof SALVOS_V8, EstadoJogo>;
const SALVOS_V10 = ler(10) as Record<keyof typeof SALVOS_V8, EstadoJogo>;
const SALVOS_V11 = ler(11) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V12 = ler(12) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V13 = ler(13) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V14 = ler(14) as Record<'semCasa' | 'cidade' | 'principalAtras' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V15 = ler(15) as Record<'cidade' | 'naFogueira' | 'naFogueiraApertada' | 'antesDeDescansar', EstadoJogo>;
const SALVOS_V16 = ler(16) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V17 = ler(17) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V18 = ler(18) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V19 = ler(19) as Record<'cidade' | 'noMeioDoAndar', EstadoJogo>;
const SALVOS_V20 = ler(20) as Record<'cidade' | 'noMeioDoAndar' | 'noTopo', EstadoJogo>;
const SALVOS_V21 = ler(21) as Record<'cidade' | 'comArmadilha' | 'comJato', EstadoJogo>;
const SALVOS_V22 = ler(22) as Record<'cidade' | 'noMeioDoAndar' | 'noAndarDeBaixo', EstadoJogo>;
const AGORA = 1_765_300_000_000;
/** Campos que as versões 5 e 6 acrescentam: elixires, efeitos na torre e a conquista. */
const DA_VERSAO_5 = ['buffs', 'conquistou', ...Object.keys(INVENTARIO_VAZIO).filter((k) => k.startsWith('elixir_'))];

/** A versão 8 tirou a espera depois da derrota. */
const semEspera = ({ esperaAte: _, ...resto }: EstadoJogo & { esperaAte?: unknown }): unknown => resto;

/** O que a versão 15 fez com o grupo de 5: aqui, no salvo antigo, o quinto (nunca o principal) já está na casa. */
function comQuintoEmCasa<J extends EstadoJogo>(salvo: J): J {
  const quinto = salvo.grupo[4];
  if (!quinto) return salvo;
  expect(quinto.id).not.toBe(salvo.idPrincipal);
  const { incursao } = salvo;
  return {
    ...salvo,
    grupo: salvo.grupo.slice(0, 4),
    reserva: [...salvo.reserva, incursao?.grupo[4]?.personagem ?? quinto],
    incursao: incursao && { ...incursao, grupo: incursao.grupo.slice(0, 4) },
  };
}

/** O que a versão 23 acrescentou. */
const DAS_RELIQUIAS = ['reliquias', 'reliquia', 'reliquiaUsada'];
/** O que as versões 13, 14, 16, 17, 19 e 23 acrescentaram. */
const NOVOS = [...DAS_RELIQUIAS, 'encantamento', 'invasoes', 'visao', 'armadilha', 'desarmadas', 'gelado', 'veneno', 'relogio', 'acima'];

/** O que as versões 17 e 19 fizeram com o andar em curso. */
const comEspinhos = <I extends EstadoJogo['incursao']>(incursao: I) =>
  incursao && {
    ...incursao,
    mapa: { ...incursao.mapa, eventos: incursao.mapa.eventos.map((ev) => (ev.tipo === 'armadilha' ? { ...ev, armadilha: 'espinhos' } : ev)) },
    desarmadas: [],
    gelado: false,
    relogio: 0,
    acima: null,
    grupo: incursao.grupo.map((m) => ({ ...m, veneno: 0 })),
  };

/** A versão 11 completou a sequência com espaços vazios, as seguintes deram os campos de `NOVOS`: aqui saem, para comparar o resto com o salvo. */
const semVazios = (x: unknown): unknown =>
  JSON.parse(
    JSON.stringify(x, (chave, valor: unknown) =>
      NOVOS.includes(chave) ? undefined : chave === 'sequencia' && Array.isArray(valor) ? valor.filter((id) => id !== null) : valor,
    ),
  );

/**
 * A versão 10 trocou tipo e nome das armaduras: aqui elas ficam iguais. A 11 deu `inimigos` à incursão: aqui ele
 * sai. A 12 completou a sequência com vazios: aqui eles saem. Assim dá para comparar o resto com o salvo.
 */
const semArmaduraNemInimigos = (x: unknown): unknown =>
  JSON.parse(
    JSON.stringify(semVazios(x), (chave, valor: unknown) =>
      chave === 'inimigos'
        ? undefined
        : valor && typeof valor === 'object' && String((valor as { tipo?: unknown }).tipo).startsWith('armadura')
          ? { ...valor, tipo: 'armadura', nome: '' }
          : valor,
    ),
  );

/** A versão 9 trouxe a poção mista: tirada, sobra o salvo de antes. */
function semMista(j: EstadoJogo): unknown {
  const tirar = ({ pocao_mista: _, ...resto }: Inventario) => resto;
  const { incursao } = j;
  return {
    ...j,
    inventario: tirar(j.inventario),
    incursao: incursao && { ...incursao, inventario: tirar(incursao.inventario), entrada: tirar(incursao.entrada) },
  };
}

/**
 * Desfaz as trocas das versões 7 (pergaminho por poção de mana) e 8 (o que entrou na torre), para comparar com o
 * salvo antigo.
 */
function comPergaminho(j: EstadoJogo): unknown {
  const volta = ({ pocao_mana, pocao_mista: _, ...resto }: Inventario) => ({ ...resto, pergaminho_retorno: pocao_mana });
  const semEntrada = ({ entrada: _, ...resto }: NonNullable<EstadoJogo['incursao']>) => resto;
  return { ...j, inventario: volta(j.inventario), incursao: j.incursao && { ...semEntrada(j.incursao), inventario: volta(j.incursao.inventario) } };
}

/** Tira o que a versão 23 deu ao jogo e ao andar em curso, para comparar o resto com o salvo. */
function semReliquias<J extends object | null>(j: J): J {
  const tirar = (x: object) => Object.fromEntries(Object.entries(x).filter(([chave]) => !DAS_RELIQUIAS.includes(chave)));
  if (!j) return j;
  const { incursao } = j as { incursao?: object | null };
  return { ...tirar(j), ...(incursao && { incursao: tirar(incursao) }) } as J;
}

function convertido(salvo: unknown): EstadoJogo {
  const r = converter(salvo, 1);
  if ('problema' in r) throw new Error(r.problema);
  return r.jogo;
}

describe('converter da versão 1', () => {
  it.each(Object.entries(SALVOS))('%s: mantém progresso e prepara a cidade', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(j).toMatchObject({ versao: VERSAO_JOGO, recorde: salvo.recorde });
    expect(j).not.toHaveProperty('esperaAte');
    expect(j.taverna.lista).toHaveLength(4);
    const semNovidades = (ps: EstadoJogo['grupo']) =>
      ps.map((p) => ({ ...p, retrato: 0, avancada: null, arma: null, armadura: null }));
    expect(semVazios(semNovidades(j.grupo))).toEqual(semNovidades(salvo.grupo));
    expect(j.grupo.every((p) => p.arma === null && p.armadura === null)).toBe(true);
    for (const p of [...j.grupo, ...j.reserva]) expect(() => fichaDeCombate(p)).not.toThrow();
    expect(JSON.parse(JSON.stringify(j))).toEqual(j);
  });

  it('com gente na reserva, dá a casa com lugar para todos', () => {
    const j = convertido(SALVOS.comReserva);
    expect(j.reserva.map((p) => p.id)).toEqual(SALVOS.comReserva.reserva.map((p) => p.id));
    expect(j.lugaresCasa).toBe(3);
    expect(convertido(SALVOS.cidade).lugaresCasa).toBe(0);
    const doze = Array.from({ length: 12 }, () => SALVOS.comReserva.reserva[0]);
    expect(convertido({ ...SALVOS.comReserva, reserva: doze }).lugaresCasa).toBe(12);
  });

  it('no meio do andar, não duplica ouro nem itens', () => {
    const salvo = SALVOS.noMeioDoAndar;
    // O salvo tem mesmo a cópia que duplicaria.
    expect(salvo.inventario.ouro).toBeGreaterThan(0);
    const j = convertido(salvo);
    expect(j.incursao).toMatchObject({ posicao: salvo.incursao?.posicao, andar: 2 });
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    // O pergaminho que sairia daqui virou poção de mana, e o cristal não se gasta.
    const { pergaminho_retorno: pergaminhos, ...naMochila } = salvo.incursao?.inventario as unknown as Record<string, number>;
    expect(volta.inventario).toEqual({ ...INVENTARIO_VAZIO, ...naMochila, pocao_mana: pergaminhos });
  });

  it('com a incursão terminada, traz tudo de volta', () => {
    const j = convertido(SALVOS.incursaoTerminada);
    expect(j.incursao?.lutasVencidas).toBeGreaterThan(0);
    const volta = voltarACidade(j, 1, AGORA);
    const { pocao_mana: _, pocao_mista: __, ...vazio } = INVENTARIO_VAZIO;
    expect((comPergaminho(volta) as EstadoJogo).inventario).toEqual({
      ...vazio,
      ...SALVOS.incursaoTerminada.incursao?.inventario,
    });
  });

  it('acerta o rosto dos auxiliares e não mexe no principal', () => {
    for (const salvo of Object.values(SALVOS)) {
      const j = convertido(salvo);
      for (const p of [...j.grupo, ...j.reserva]) {
        if (p.id === j.idPrincipal) expect(p.retrato).toBe(3);
        else if (p.nome === 'Selene' || NOMES.feminino.includes(p.nome)) {
          expect(ROSTOS.feminino).toContain(p.retrato);
        } else expect(ROSTOS.masculino).toContain(p.retrato);
      }
    }
  });
});

describe('converter da versão 2', () => {
  it.each(Object.entries(SALVOS_V2))('%s: só acrescenta o equipamento e a classe avançada', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    // Tirando os campos novos, sobra o salvo original.
    const semNovidades: unknown = JSON.parse(
      JSON.stringify(semVazios(comPergaminho(j)), (chave, valor: unknown) =>
        ['arma', 'armadura', 'pecas', 'avancada', 'inimigos', ...DA_VERSAO_5].includes(chave) ? undefined : valor,
      ),
    );
    expect(semNovidades).toEqual({ ...(semEspera(salvo) as object), versao: VERSAO_JOGO });
    expect(j.pecas).toEqual([]);
    for (const p of [...j.grupo, ...j.reserva]) {
      expect(p).toMatchObject({ arma: null, armadura: null, avancada: null });
      expect(() => fichaDeCombate(p)).not.toThrow();
    }
  });

  it('no meio do andar, o que ficou na cidade se soma ao que volta', () => {
    const { noMeioDoAndar: salvo } = SALVOS_V2;
    const j = convertido(salvo);
    expect(j.incursao?.pecas).toEqual([]);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    const [fica, vem] = [salvo.inventario, salvo.incursao?.inventario];
    expect(volta.inventario.ouro).toBe(fica.ouro + (vem?.ouro ?? 0));
    expect(volta.inventario.pocao_vida).toBe(fica.pocao_vida + (vem?.pocao_vida ?? 0));
    expect(volta.taverna.reservada?.personagem.id).toBe(salvo.taverna.reservada?.personagem.id);
  });
});

describe('converter da versão 3', () => {
  const semAvancada = (j: EstadoJogo): unknown =>
    JSON.parse(
      JSON.stringify(semVazios(comPergaminho(j)), (chave, valor: unknown) =>
        ['avancada', ...DA_VERSAO_5].includes(chave) ? undefined : valor,
      ),
    );

  it.each(Object.entries(SALVOS_V3))('%s: só acrescenta a classe avançada, vazia em todos', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semArmaduraNemInimigos(semAvancada(j))).toEqual(
      semArmaduraNemInimigos({ ...(semEspera(comQuintoEmCasa(salvo)) as object), versao: VERSAO_JOGO }),
    );
    const { lista, reservada, esperando } = j.taverna;
    const todos = [
      ...j.grupo,
      ...j.reserva,
      ...[...lista, ...esperando, ...(reservada ? [reservada] : [])].map((x) => x.personagem),
      ...(j.incursao?.grupo ?? []).map((m) => m.personagem),
    ];
    for (const p of todos) {
      expect(p.avancada).toBeNull();
      expect(() => fichaDeCombate(p)).not.toThrow();
    }
  });

  it('quem já passou do nível 20 troca de graça e luta', () => {
    let j = convertido(SALVOS_V3.cidade);
    const ouro = j.inventario.ouro;
    for (const p of j.grupo) {
      const [opcao] = avancadasDe(p.classe);
      if (opcao) j = trocarClasse(j, p.id, opcao);
    }
    expect(j.inventario.ouro).toBe(ouro);
    expect(j.grupo.every((p) => p.avancada)).toBe(true);
    expect(entrarNaTorre(j, 36, 1).jogo.incursao?.grupo).toHaveLength(4);
    for (const p of j.grupo) expect(() => fichaDeCombate(p)).not.toThrow();
  });
});

describe('converter da versão 4', () => {
  const semElixires = (j: EstadoJogo): unknown =>
    JSON.parse(JSON.stringify(comPergaminho(j), (chave, valor: unknown) => (DA_VERSAO_5.includes(chave) ? undefined : valor)));

  it.each(Object.entries(SALVOS_V4))('%s: só acrescenta os elixires, zerados', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semArmaduraNemInimigos(semElixires(j))).toEqual(
      semArmaduraNemInimigos({ ...(semEspera(salvo) as object), versao: VERSAO_JOGO }),
    );
    expect(j.inventario.elixir_vigor).toBe(0);
    if (j.incursao) expect(j.incursao).toMatchObject({ buffs: [], inventario: { elixir_forca: 0 } });
  });

  it('no meio do andar, segue lutando e volta com tudo', () => {
    const { noMeioDoAndar: salvo } = SALVOS_V4;
    let j = convertido(salvo);
    const luta = j.incursao?.mapa.eventos.find((ev) => ev.tipo === 'luta' && !j.incursao?.resolvidos.includes(ev.id));
    if (!luta || !j.incursao) throw new Error('salvo sem luta pela frente');
    j = { ...j, incursao: { ...j.incursao, reveladas: j.incursao.reveladas.map(() => true) } };
    let lutou = false;
    // O inimigo anda: persegue-se onde ele está agora.
    for (let i = 0; i < 20 && !lutou && j.incursao?.situacao === 'explorando'; i++) {
      const passo = agirNaTorre(j, { tipo: 'mover', destino: posicaoDe(j.incursao, luta) });
      j = passo.jogo;
      lutou = passo.acontecimentos.some((a) => a.tipo === 'luta');
    }
    expect(lutou).toBe(true);
    const fim = j.incursao?.situacao === 'explorando' ? agirNaTorre(j, { tipo: 'retornar' }).jogo : j;
    const volta = voltarACidade(fim, 1, AGORA);
    expect(volta.inventario.pocao_vida).toBeGreaterThanOrEqual(salvo.inventario.pocao_vida);
    expect(volta.incursao).toBeNull();
  });
});

describe('converter da versão 5', () => {
  it.each(Object.entries(SALVOS_V5))('%s: só acrescenta a conquista, ainda não feita', (nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(j).toEqual(convertido(SALVOS_V6[nome as keyof typeof SALVOS_V6]));
    expect(j.conquistou).toBe(false);
  });

  it('o elixir bebido segue valendo até a volta', () => {
    let j = convertido(SALVOS_V5.comElixir);
    expect(j.incursao?.buffs).toEqual(['elixir_forca']);
    j = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(j.inventario.elixir_forca).toBe(0);
    expect(j.conquistou).toBe(false);
  });

  it('quem passou do topo volta ao 100, com a torre conquistada', () => {
    const { noMeioDoAndar } = SALVOS_V5;
    const incursao = noMeioDoAndar.incursao;
    if (!incursao) throw new Error('salvo sem incursão');
    const acima = { ...noMeioDoAndar, recorde: 103, incursao: { ...incursao, andar: 103, recorde: 103 } };
    const j = convertido(acima);
    expect(j).toMatchObject({ recorde: 100, conquistou: true, incursao: { andar: 103, recorde: 100 } });
    expect(convertido({ ...noMeioDoAndar, recorde: 100 })).toMatchObject({ recorde: 100, conquistou: false });
  });
});

describe('converter da versão 6', () => {
  type ComPergaminho = { pergaminho_retorno: number };
  const trocado = ({ pergaminho_retorno, ...resto }: ComPergaminho) => ({ ...resto, pocao_mana: pergaminho_retorno });

  it.each(Object.entries(SALVOS_V6))('%s: o pergaminho vira poção de mana, um por uma', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    const { incursao } = salvo;
    const naMochila = incursao && trocado(incursao.inventario as unknown as ComPergaminho);
    expect(semArmaduraNemInimigos(semMista(j))).toEqual(
      semArmaduraNemInimigos({
        ...(semEspera(salvo) as object),
        versao: VERSAO_JOGO,
        inventario: trocado(salvo.inventario as unknown as ComPergaminho),
        incursao: incursao && { ...incursao, inventario: naMochila, entrada: naMochila },
      }),
    );
  });

  it('no meio do andar, volta pelo cristal e guarda as poções de mana', () => {
    const salvo = SALVOS_V6.noMeioDoAndar;
    const naMochila = (salvo.incursao?.inventario as unknown as ComPergaminho).pergaminho_retorno;
    const naCidade = (salvo.inventario as unknown as ComPergaminho).pergaminho_retorno;
    expect(naMochila).toBeGreaterThan(0);
    const volta = voltarACidade(agirNaTorre(convertido(salvo), { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.inventario.pocao_mana).toBe(naMochila + naCidade);
  });
});

describe('converter da versão 7', () => {
  it.each(Object.entries(SALVOS_V7))('%s: tira a espera e conta a mochila como trazida da cidade', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    const { incursao } = salvo;
    expect(semArmaduraNemInimigos(semMista(j))).toEqual(
      semArmaduraNemInimigos({
        ...(semEspera(salvo) as object),
        versao: VERSAO_JOGO,
        incursao: incursao && { ...incursao, entrada: incursao.inventario },
      }),
    );
  });

  it('quem esperava a torre reabrir já pode entrar', () => {
    const salvo = SALVOS_V7.esperandoDerrota;
    expect(salvo.esperaAte).toBeGreaterThan(0);
    expect(entrarNaTorre(convertido(salvo), 1, 1).jogo.incursao?.situacao).toBe('explorando');
  });

  it('a derrota de antes da troca não tira nada na volta', () => {
    const salvo = SALVOS_V7.derrotado;
    const volta = voltarACidade(convertido(salvo), 1, AGORA);
    expect(volta.inventario.ouro).toBe(salvo.inventario.ouro + (salvo.incursao?.inventario.ouro ?? 0));
  });

  it('no meio do andar, segue e volta pelo cristal com tudo', () => {
    const salvo = SALVOS_V7.noMeioDoAndar;
    const volta = voltarACidade(agirNaTorre(convertido(salvo), { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.inventario.ouro).toBe(salvo.inventario.ouro + (salvo.incursao?.inventario.ouro ?? 0));
    expect(volta.pecas).toHaveLength(salvo.pecas.length + (salvo.incursao?.pecas.length ?? 0));
  });
});

describe('converter da versão 8', () => {
  it.each(Object.entries(SALVOS_V8))('%s: só acrescenta a poção mista, zerada', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semArmaduraNemInimigos(semMista(j))).toEqual(semArmaduraNemInimigos({ ...salvo, versao: VERSAO_JOGO }));
    expect(j.inventario.pocao_mista).toBe(0);
    if (j.incursao) expect(j.incursao).toMatchObject({ inventario: { pocao_mista: 0 }, entrada: { pocao_mista: 0 } });
  });

  it('no meio do andar, segue, bebe e volta pelo cristal com tudo', () => {
    const salvo = SALVOS_V8.noMeioDoAndar;
    let j = convertido(salvo);
    const ferido = j.incursao?.grupo.find((m) => m.pv > 0);
    if (!ferido || !j.incursao) throw new Error('salvo sem ninguém de pé');
    j = { ...j, incursao: { ...j.incursao, inventario: { ...j.incursao.inventario, pocao_mista: 1 } } };
    const alvo = { ...ferido, pv: 1, pm: 0 };
    j = { ...j, incursao: { ...j.incursao!, grupo: j.incursao!.grupo.map((m) => (m === ferido ? alvo : m)) } };
    j = agirNaTorre(j, { tipo: 'usar_pocao', item: 'pocao_mista', alvo: ferido.personagem.id }).jogo;
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.inventario.ouro).toBe(salvo.inventario.ouro + (salvo.incursao?.inventario.ouro ?? 0));
    expect(volta.inventario.pocao_mista).toBe(0);
  });

  it('a incursão terminada volta à cidade', () => {
    const salvo = SALVOS_V8.terminada;
    expect(voltarACidade(convertido(salvo), 1, AGORA).inventario.pocao_vida).toBe(
      salvo.inventario.pocao_vida + (salvo.incursao?.inventario.pocao_vida ?? 0),
    );
  });
});

describe('converter da versão 9', () => {
  const armaduras = (j: EstadoJogo) =>
    [...j.grupo, ...j.reserva].map((p) => ({ classe: p.classe, tipo: p.armadura?.tipo, nome: p.armadura?.nome }));
  const resumo = (pecas: Peca[]) => pecas.map(({ id, tipo, nome }) => ({ id, tipo, nome }));

  it.each(Object.entries(SALVOS_V9))('%s: armadura física ou mágica, com o nome da faixa', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semArmaduraNemInimigos(j)).toEqual(semArmaduraNemInimigos({ ...salvo, versao: VERSAO_JOGO }));
    expect(JSON.stringify(j)).not.toContain('"tipo":"armadura"');
  });

  it('ninguém perde a armadura vestida: ela fica do tipo de quem veste', () => {
    const j = convertido(SALVOS_V9.cidade);
    expect(armaduras(j)).toEqual([
      // O Guerreiro vestia o manto do andar 12; o Clérigo e o Mago, cotas de malha dos andares 35 e 3.
      { classe: 'guerreiro', tipo: 'armadura_fisica', nome: 'Couraça de couro' },
      { classe: 'clerigo', tipo: 'armadura_magica', nome: 'Manto reforçado' },
      { classe: 'mago', tipo: 'armadura_magica', nome: 'Túnica' },
    ]);
    for (const p of j.grupo) expect(p.armadura && serveEm(p.armadura, p)).toBe(true);
  });

  it('a guardada vai pelo nome: o manto vira mágica, as outras, físicas', () => {
    expect(resumo(convertido(SALVOS_V9.cidade).pecas)).toEqual([
      { id: 'a2', tipo: 'armadura_fisica', nome: 'Cota de malha' },
      { id: 'a3', tipo: 'armadura_fisica', nome: 'Armadura completa' },
      { id: 'a5', tipo: 'armadura_magica', nome: 'Manto arcano' },
      { id: 'w1', tipo: 'arma_magica', nome: 'Orbe' },
    ]);
  });

  it('no meio do andar, as achadas também mudam e voltam com o grupo', () => {
    const j = convertido(SALVOS_V9.noMeioDoAndar);
    expect(resumo(j.incursao?.pecas ?? [])).toEqual([
      { id: 't1', tipo: 'armadura_fisica', nome: 'Couraça de couro' },
      { id: 't2', tipo: 'armadura_magica', nome: 'Túnica' },
    ]);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.pecas.map((p) => p.id)).toEqual(['a2', 'a3', 'a5', 'w1', 't1', 't2']);
  });
});

describe('converter da versão 10', () => {
  it.each(Object.entries(SALVOS_V10))('%s: os inimigos começam na origem', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semVazios(j)).toEqual({ ...salvo, versao: VERSAO_JOGO, incursao: salvo.incursao && { ...salvo.incursao, inimigos: {} } });
  });

  it('no meio do andar, os inimigos andam e o grupo volta pelo cristal', () => {
    const j = convertido(SALVOS_V10.noMeioDoAndar);
    const parado = agirNaTorre(j, { tipo: 'esperar', ms: 3000 }).jogo;
    expect(Object.keys(parado.incursao?.inimigos ?? {}).length).toBeGreaterThan(0);
    const volta = voltarACidade(agirNaTorre(parado, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.incursao).toBeNull();
  });
});

describe('converter da versão 12', () => {
  /** Peças em todos os lugares: guardadas, vestidas e as achadas na torre. */
  const pecasDe = (j: EstadoJogo) => [
    ...j.pecas,
    ...[...j.grupo, ...j.reserva, ...(j.incursao?.grupo.map((m) => m.personagem) ?? [])].flatMap((p) => [p.arma, p.armadura]),
    ...(j.incursao?.pecas ?? []),
  ].filter((x) => x !== null);
  const semEncantamento = (x: unknown): unknown =>
    JSON.parse(JSON.stringify(x, (chave, valor: unknown) => (NOVOS.includes(chave) ? undefined : valor)));

  it.each(Object.entries(SALVOS_V12))('%s: toda peça ganha encantamento vazio, o resto fica', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semEncantamento(j)).toEqual(semEncantamento({ ...salvo, versao: VERSAO_JOGO }));
    expect(pecasDe(j).length).toBeGreaterThan(0);
    for (const peca of pecasDe(j)) expect(peca.encantamento).toBeNull();
    for (const p of j.grupo) expect(() => fichaDeCombate(p)).not.toThrow();
  });

  it('o salvo da versão 12 tem peças vestidas e guardadas, e as de antes valem o mesmo', () => {
    const j = convertido(SALVOS_V12.cidade);
    expect(j.pecas.length).toBeGreaterThan(0);
    expect(j.grupo.some((p) => p.arma && p.armadura)).toBe(true);
    for (const peca of pecasDe(j)) {
      expect(atributosDaPeca(peca)).toEqual(atributosDaPeca({ ...peca, encantamento: null }));
    }
  });

  it('salvos mais antigos também chegam com peças sem encantamento, e dá para encantar depois', () => {
    for (const salvo of [SALVOS_V11.cidade, SALVOS_V10.cidade, SALVOS_V9.cidade, SALVOS_V5.cidade]) {
      for (const peca of pecasDe(convertido(salvo))) expect(peca.encantamento).toBeNull();
    }
    const j = convertido(SALVOS_V12.cidade);
    const guardada = j.pecas[0]!;
    expect(encantarPeca(j, guardada.id).pecas.find((x) => x.id === guardada.id)?.encantamento).not.toBeNull();
  });

  it('no meio do andar, o grupo na torre volta à cidade com as peças', () => {
    const j = convertido(SALVOS_V12.noMeioDoAndar);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    for (const peca of pecasDe(volta)) expect(peca.encantamento).toBeNull();
  });
});

describe('converter da versão 13', () => {
  it.each(Object.entries(SALVOS_V13))('%s: só acrescenta a contagem dos invasores, vazia', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    const antes = comQuintoEmCasa(salvo);
    expect(semReliquias(j)).toEqual({
      ...antes,
      versao: VERSAO_JOGO,
      visao: 'primeira_pessoa',
      invasoes: {},
      incursao: antes.incursao && { ...comEspinhos(antes.incursao), invasoes: {} },
    });
    for (const p of j.grupo) expect(() => fichaDeCombate(p)).not.toThrow();
  });

  it('no meio do andar 63, segue, volta à cidade e na próxima entrada já conta', () => {
    const j = convertido(SALVOS_V13.noMeioDoAndar);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.invasoes).toEqual({});
    expect(entrarNaTorre(volta, 63, 2).jogo.invasoes.cidadela).toBeDefined();
  });

  it('salvos mais antigos também chegam com a contagem', () => {
    for (const salvo of [SALVOS.noMeioDoAndar, SALVOS_V5.noMeioDoAndar, SALVOS_V12.noMeioDoAndar]) {
      const j = convertido(salvo);
      expect([j.invasoes, j.incursao?.invasoes]).toEqual([{}, {}]);
    }
  });
});

describe('converter da versão 14', () => {
  const ids = (ps: { id: string }[]): string[] => ps.map((p) => p.id);

  it.each(Object.entries(SALVOS_V14))('%s: o quinto vai para a casa com as peças, e ninguém some', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(j.versao).toBe(VERSAO_JOGO);
    expect(j.grupo).toHaveLength(4);
    expect(ids(j.grupo)).toContain(j.idPrincipal);
    expect(ids([...j.grupo, ...j.reserva]).sort()).toEqual(ids([...salvo.grupo, ...salvo.reserva]).sort());
    expect(j.reserva.at(-1)).toMatchObject({ id: 'e', arma: { id: 'arco' }, armadura: { id: 'couro' } });
    expect([j.lugaresCasa, j.pecas, j.inventario, j.taverna]).toEqual([salvo.lugaresCasa, salvo.pecas, salvo.inventario, salvo.taverna]);
    if (!j.incursao) expect(entrarNaTorre(j, 1, 1).jogo.incursao?.grupo).toHaveLength(4);
  });

  it('com o principal por último na linha, sai o de antes dele', () => {
    const j = convertido(SALVOS_V14.principalAtras);
    expect(j.grupo.at(-1)?.id).toBe(j.idPrincipal);
    expect(ids(j.grupo)).toEqual(['b', 'c', 'd', j.idPrincipal]);
  });

  it('casa lotada: quem passou do limite fica, e troca de lugar com alguém do grupo', () => {
    const j = convertido(SALVOS_V14.cidade);
    expect(j.reserva.length).toBeGreaterThan(j.lugaresCasa);
    const trocado = trocarComCasa(j, 'b', 'e');
    expect(ids(trocado.grupo)).toContain('e');
    expect(ids(trocado.reserva)).toContain('b');
  });

  it('no meio do andar, os 4 seguem de onde estavam e voltam à cidade', () => {
    const salvo = SALVOS_V14.noMeioDoAndar;
    const j = convertido(salvo);
    expect(semReliquias(j).incursao).toEqual({ ...comEspinhos(salvo.incursao), grupo: comEspinhos(salvo.incursao)?.grupo.slice(0, 4) });
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(ids(volta.grupo)).toEqual(ids(salvo.grupo.slice(0, 4)));
    expect(ids(volta.reserva)).toContain('e');
  });

  it('quem caiu e ficou para trás também conta no limite, e não vai para a taverna', () => {
    const salvo = structuredClone(SALVOS_V14.noMeioDoAndar);
    const { incursao } = salvo;
    if (!incursao) throw new Error('salvo sem incursão');
    // Dois caíram e ficaram; um aventureiro entrou no lugar.
    const [caidoB, caidoC] = incursao.grupo.splice(1, 2);
    if (!caidoB || !caidoC) throw new Error('grupo pequeno');
    incursao.naCidade = [caidoB, caidoC].map((m) => ({ personagem: m.personagem, motivo: 'caido' }));
    incursao.grupo.push({ ...caidoB, personagem: { ...caidoB.personagem, id: 'novo' } });
    const j = convertido(salvo);
    expect(j.incursao?.grupo).toHaveLength(4);
    expect(j.incursao?.naCidade).toEqual([]);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    expect(volta.taverna.esperando).toEqual(salvo.taverna.esperando);
    expect(ids(volta.reserva)).toEqual(expect.arrayContaining(['b', 'c']));
  });
});

describe('converter da versão 15', () => {
  it.each(Object.entries(SALVOS_V15))('%s: só acrescenta a visão, em primeira pessoa', (_nome, salvo) => {
    expect(semReliquias(convertido(salvo))).toEqual({ ...salvo, versao: VERSAO_JOGO, visao: 'primeira_pessoa', incursao: comEspinhos(salvo.incursao) });
  });

  const naTorre = (salvo: EstadoJogo) => {
    const j = convertido(salvo);
    const e = j.incursao;
    const fogo = e?.mapa.eventos.find((ev) => ev.tipo === 'descanso')?.posicao;
    if (!e || !fogo) throw new Error('salvo sem descanso');
    return { j, e, fogo };
  };

  it('quem parou em cima da fogueira prepara o grupo ali, sai dela e segue', () => {
    const { j, e, fogo } = naTorre(SALVOS_V15.naFogueira);
    expect(e.posicao).toEqual(fogo);
    expect(podePreparar(e)).toBe(true);
    const saiu = agirNaTorre(j, { tipo: 'mover', destino: { x: fogo.x + 1, y: fogo.y } }).jogo.incursao;
    if (!saiu) throw new Error('sem incursão');
    expect(podePreparar(saiu)).toBe(true);
    expect(transitavel(saiu, fogo)).toBe(false);
    expect(caminho(saiu, j.incursao?.mapa.entrada ?? fogo)).not.toBeNull();
  });

  it('e, se ainda não descansou, descansa ali', () => {
    const { j, e } = naTorre(SALVOS_V15.antesDeDescansar);
    expect(podeDescansar(e)).toBe(true);
    expect(agirNaTorre(j, { tipo: 'descansar' }).acontecimentos).toContainEqual({ tipo: 'recuperou', pv: 1, pm: 1 });
  });

  it('em sala menor que o acampamento, a fogueira não fecha o caminho', () => {
    const { e, fogo } = naTorre(SALVOS_V15.naFogueiraApertada);
    expect(transitavel(e, fogo)).toBe(true);
    expect(caminho(e, e.mapa.entrada)).not.toBeNull();
  });
});

describe('converter da versão 16', () => {
  it.each(Object.entries(SALVOS_V16))('%s: só muda as armadilhas, e a visão passa a primeira pessoa', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semReliquias(j)).toEqual({ ...salvo, versao: VERSAO_JOGO, visao: 'primeira_pessoa', incursao: comEspinhos(salvo.incursao) });
  });

  it('no andar 15 em curso, a armadilha pisada conta como acionada e a outra vira espinhos', () => {
    const j = convertido(SALVOS_V16.noMeioDoAndar);
    if (!j.incursao) throw new Error('sem incursão');
    expect(j.visao).toBe('primeira_pessoa');
    expect(armadilhasUsadas(j.incursao)).toMatchObject([{ evento: { id: 'armadilha-1', armadilha: 'espinhos' }, desarmada: false }]);
    const outra = j.incursao.mapa.eventos.find((ev) => ev.id === 'armadilha-2');
    if (!outra) throw new Error('sem a outra armadilha');
    // Até ela pode haver lutas: o grupo insiste até chegar. À vista, ela fecha a casa: vai ao lado e tenta desarmar.
    const irAteEla = (e: EstadoIncursao): AcaoIncursao => {
      if (!e.conhecidos.includes(outra.id)) return { tipo: 'mover', destino: outra.posicao };
      const ladoALado = vizinhos(e.mapa.lado, outra.posicao);
      if (ladoALado.some((p) => mesmoPonto(p, e.posicao))) return { tipo: 'desarmar', evento: outra.id };
      return { tipo: 'mover', destino: ladoALado.find((p) => caminho(e, p)) ?? outra.posicao };
    };
    let jogo = j;
    for (let i = 0; i < 40 && jogo.incursao?.situacao === 'explorando' && !jogo.incursao.resolvidos.includes(outra.id); i++) {
      jogo = agirNaTorre(jogo, jogo.incursao.convite ? { tipo: 'responder_convite', aceitar: false } : irAteEla(jogo.incursao)).jogo;
    }
    expect(jogo.incursao?.resolvidos).toContain(outra.id);
    expect(voltarACidade(agirNaTorre(jogo, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
  });
});

describe('converter da versão 17', () => {
  it.each(Object.entries(SALVOS_V17))('%s: onde os invasores já vieram, a conta dos guardiões começa; o resto fica', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    const zerada = { vencidos: 0 };
    const elfos = salvo.incursao ? zerada : 4;
    const invasoes = { vulcao: zerada, cidadela: zerada, elfos };
    expect(semReliquias(j)).toEqual({ ...salvo, versao: VERSAO_JOGO, invasoes, incursao: salvo.incursao && { ...salvo.incursao, invasoes, relogio: 0, acima: null } });
  });

  it('no meio do andar 75, com a caçada em curso, segue e volta à cidade', () => {
    const j = convertido(SALVOS_V17.noMeioDoAndar);
    expect(j.incursao?.mapa.eventos.some((ev) => ev.tipo === 'invasores')).toBe(true);
    const depois = agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo;
    expect(depois.incursao).not.toBeNull();
    expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).invasoes.elfos).toEqual({ vencidos: 0 });
  });
});

describe('converter da versão 18', () => {
  it.each(Object.entries(SALVOS_V18))('%s: o andar em curso ganha o relógio e nenhum andar guardado; o resto fica', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semReliquias(j)).toEqual({ ...salvo, versao: VERSAO_JOGO, incursao: salvo.incursao && { ...salvo.incursao, relogio: 0, acima: null } });
  });

  it('no meio do andar 75, o relógio passa a contar, e o grupo volta à cidade', () => {
    const j = convertido(SALVOS_V18.noMeioDoAndar);
    expect(agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo.incursao?.relogio).toBe(500);
    expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
  });
});

describe('converter da versão 19', () => {
  it.each(Object.entries(SALVOS_V19))('%s: passa para a primeira pessoa, e o resto fica', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semReliquias(j)).toEqual({ ...salvo, versao: VERSAO_JOGO, visao: 'primeira_pessoa' });
  });

  it('quem via de cima segue no mesmo andar e volta à cidade', () => {
    expect(SALVOS_V19.noMeioDoAndar?.visao).toBe('de_cima');
    const j = convertido(SALVOS_V19.noMeioDoAndar);
    expect(agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo.incursao).not.toBeNull();
    expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
  });
});

describe('converter da versão 20', () => {
  it.each(Object.entries(SALVOS_V20))('%s: só a versão muda, e o andar segue com a planta que tinha', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    expect(semReliquias(convertido(salvo))).toEqual({ ...salvo, versao: VERSAO_JOGO });
    expect(salvo).toEqual(copia);
  });

  it('dá para seguir jogando no andar salvo', () => {
    for (const salvo of [SALVOS_V20.noMeioDoAndar, SALVOS_V20.noTopo]) {
      const j = convertido(salvo);
      expect(agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo.incursao).not.toBeNull();
      expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
    }
  });
});

describe('converter da versão 21', () => {
  it.each(Object.entries(SALVOS_V21))('%s: só a versão muda, e o andar segue com as armadilhas que tinha', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    expect(semReliquias(convertido(salvo))).toEqual({ ...salvo, versao: VERSAO_JOGO });
    expect(salvo).toEqual(copia);
  });

  it('a armadilha à vista de uma casa só ainda fecha a casa dela, e o andar segue', () => {
    for (const salvo of [SALVOS_V21.comArmadilha, SALVOS_V21.comJato]) {
      const j = convertido(salvo);
      expect(agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo.incursao).not.toBeNull();
      expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
    }
    const e = convertido(SALVOS_V21.comArmadilha).incursao;
    const vista = e?.mapa.eventos.find((ev) => ev.tipo === 'armadilha' && e.conhecidos.includes(ev.id));
    expect(e && vista && caminho(e, vista.posicao)).toBeNull();
  });
});

describe('converter da versão 22', () => {
  it.each(Object.entries(SALVOS_V22))('%s: ganha a coleção de relíquias vazia, e o andar em curso fica intacto', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const nenhuma = { reliquias: {}, reliquia: null };
    expect(convertido(salvo)).toEqual({
      ...salvo,
      ...nenhuma,
      versao: VERSAO_JOGO,
      incursao: salvo.incursao && { ...salvo.incursao, ...nenhuma, reliquiaUsada: false },
    });
    expect(salvo).toEqual(copia);
  });

  it('no meio do andar e depois de um alçapão, segue de onde estava e volta à cidade', () => {
    expect(SALVOS_V22.noAndarDeBaixo.incursao?.acima).not.toBeNull();
    for (const salvo of [SALVOS_V22.noMeioDoAndar, SALVOS_V22.noAndarDeBaixo]) {
      const j = convertido(salvo);
      expect(j.incursao?.posicao).toEqual(salvo.incursao?.posicao);
      expect(agirNaTorre(j, { tipo: 'esperar', ms: 500 }).jogo.incursao).not.toBeNull();
      expect(voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA).incursao).toBeNull();
    }
  });
});

describe('converter da versão 11', () => {
  /** Todos os personagens do jogo: grupo, casa, taverna e torre. */
  const todos = (j: EstadoJogo) => [
    ...j.grupo,
    ...j.reserva,
    ...j.taverna.lista.map((x) => x.personagem),
    ...(j.incursao?.grupo.map((m) => m.personagem) ?? []),
  ];

  it.each(Object.entries(SALVOS_V11))('%s: a sequência ganha os espaços vazios no fim, o resto fica', (_nome, salvo) => {
    const copia = structuredClone(salvo);
    const j = convertido(salvo);
    expect(salvo).toEqual(copia);
    expect(semVazios(j)).toEqual({ ...salvo, versao: VERSAO_JOGO });
    for (const p of todos(j)) {
      expect(p.sequencia).toHaveLength(4);
      expect(() => fichaDeCombate(p)).not.toThrow();
    }
  });

  it('cada habilidade fica na posição em que estava, e o vazio luta com Ataque', () => {
    const j = convertido(SALVOS_V11.cidade);
    expect(j.grupo.map((p) => p.sequencia)).toEqual([
      ['postura_defensiva', 'ataque', 'golpe_pesado', null],
      ['curar', 'luz_sagrada', 'curar', 'luz_sagrada'],
      ['seta_magica', null, null, null],
    ]);
    expect(fichaDeCombate(j.grupo[2]!).sequencia).toEqual(['seta_magica', 'ataque_magico', 'ataque_magico', 'ataque_magico']);
  });

  it('no meio do andar, o grupo na torre também muda e volta à cidade assim', () => {
    const j = convertido(SALVOS_V11.noMeioDoAndar);
    const volta = voltarACidade(agirNaTorre(j, { tipo: 'retornar' }).jogo, 1, AGORA);
    for (const p of volta.grupo) expect(p.sequencia).toHaveLength(4);
  });

  it('salvos mais antigos também chegam com os 4 espaços', () => {
    for (const p of todos(convertido(SALVOS_V10.noMeioDoAndar))) expect(p.sequencia).toHaveLength(4);
    for (const p of todos(convertido(SALVOS_V9.noMeioDoAndar))) expect(p.sequencia).toHaveLength(4);
    for (const p of todos(convertido(SALVOS.comReserva))) expect(p.sequencia).toHaveLength(4);
  });
});

describe('converter', () => {
  it('versão atual passa intacta', () => {
    const j = novoJogo({ nome: 'Ana', classe: 'mago', retrato: 0 }, 1);
    expect(convertido(j)).toBe(j);
  });

  it('recusa o que não entende, sem lançar erro', () => {
    expect(converter({ versao: VERSAO_JOGO + 1 }, 1)).toEqual({ problema: 'versao_nova' });
    for (const ruim of [{ versao: 1 }, {}, 'x', 7, null]) {
      expect(converter(ruim, 1)).toEqual({ problema: 'ilegivel' });
    }
  });
});

describe('salvo de antes dos biomas', () => {
  // Nada do bioma fica gravado: o andar em curso passa a ter os inimigos novos.
  it.each([
    [15, 'catacumbas'],
    [45, 'bosque'],
    [55, 'vulcao'],
    [65, 'cidadela'],
    [75, 'elfos'],
  ] as const)('no meio do andar %i, segue e luta no bioma novo', (andar, bioma) => {
    const j = convertido(SALVOS_V2.noMeioDoAndar);
    const incursao = j.incursao;
    if (!incursao) throw new Error('salvo sem incursão');
    // O boss deste salvo já foi vencido.
    const luta = incursao.mapa.eventos.find((ev) => ev.id === 'luta-4');
    if (!luta) throw new Error('mapa sem luta');
    let acima: EstadoJogo = {
      ...j,
      recorde: andar,
      incursao: {
        ...incursao,
        andar,
        recorde: andar,
        reveladas: incursao.reveladas.map(() => true),
        conhecidos: incursao.mapa.eventos.map((ev) => ev.id),
        // À vista, as armadilhas fechariam o caminho.
        resolvidos: [...incursao.resolvidos, ...incursao.mapa.eventos.filter((ev) => ev.tipo === 'armadilha').map((ev) => ev.id)],
      },
    };
    const lutas = [];
    for (let i = 0; i < 20 && lutas.length === 0 && acima.incursao; i++) {
      const passo = agirNaTorre(acima, { tipo: 'mover', destino: posicaoDe(acima.incursao, luta) });
      acima = passo.jogo;
      lutas.push(...passo.acontecimentos.filter((a) => a.tipo === 'luta'));
    }
    const doBioma = new Set(Object.values(ENCONTROS[bioma]).flatMap((l) => l.flatMap((e) => e.inimigos)));
    expect(lutas.length).toBeGreaterThan(0);
    for (const { resultado } of lutas) {
      const inimigos = resultado.combatentes.filter((c) => c.lado === 'inimigo');
      for (const c of inimigos) expect(doBioma).toContain(c.id.replace(/\d+$/, ''));
    }
  });
});
