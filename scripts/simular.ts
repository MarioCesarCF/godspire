/**
 * Joga N andares por cenário com sementes 1..N e resume o resultado.
 * Uso: npm run simular -- [andares=100] [--avancadas] [--calibrar] [--mapa] [--log]
 *   --calibrar mede só o grupo esperado, com e sem Clérigo, e sai; com --de=N, só os andares altos a partir de N.
 *   --estilo mede quanto pesam os níveis, os elixires e as poções que o jogador leva da cidade, e sai.
 *     --andares=1,5,9 troca os andares medidos.
 *   --armadilhas mede o andar completo e quantas armadilhas de cada tipo o grupo aciona, e sai.
 *     --andares=5,55 troca os andares medidos.
 *   --reliquias mede o andar completo com cada relíquia contra nenhuma, nas mesmas sementes, e sai.
 *     --andares=55,95 troca os andares medidos; --so=trevo,brasa mede só estas; --sem-pocoes tira as poções do grupo.
 *   --achados calcula quantas relíquias aparecem numa subida do 1 ao 100 e quantos andares até ter as 10, e sai.
 *   --evolucao mede os andares 75 a 100 pela categoria do grupo, e sai.
 *   --avancadas mede só os andares 21 a 60, com cada opção de cada classe base.
 *   --mapa imprime três andares inteiros; --log imprime a luta contra o boss do 1º andar.
 *
 * O grupo chega da cidade com PV e PM cheios, sem itens nem peças (salvo onde diz), com a preparação padrão (as primeiras
 * habilidades aprendidas) e o tamanho esperado para o andar.
 */
import { formatarLog } from '../src/engine/log';
import { iniciarIncursao } from '../src/engine/incursao';
import { criarPersonagem, espacosAtivos, prepararPadrao, repertorio } from '../src/engine/personagem';
import type {
  ArmadilhaId,
  AvancadaId,
  ClasseId,
  Elemento,
  EstadoIncursao,
  Inventario,
  Peca,
  Personagem,
  Raridade,
  ReliquiaId,
  TipoEventoMapa,
  TipoPeca,
} from '../src/engine/types';
import { xpParaProximoNivel } from '../src/engine/xp';
import { AVANCADAS, avancadasDe } from '../src/engine/dados/avancadas';
import { ARMADILHAS, AVANCADA, CASA, ESPACOS, EVOLUCAO, LOJA, PROGRESSAO, TAVERNA, ouroDoAndar, tamanhoEsperado } from '../src/engine/dados/balanceamento';
import { biomaDoAndar } from '../src/engine/dados/biomas';
import { CLASSES } from '../src/engine/dados/classes';
import { EFEITO_DA_RELIQUIA, RELIQUIAS } from '../src/engine/dados/reliquias';
import { EQUIPAMENTO } from '../src/engine/dados/equipamento';
import { HABILIDADES } from '../src/engine/dados/habilidades';
import { armaDe, armaduraDe } from '../src/engine/equipamento';
import { somaDaSorte } from '../src/engine/eventos';
import { chanceDeReliquia } from '../src/engine/reliquias';
import { jogarAndar } from './jogador-automatico';

const ANDARES = [1, 3, 5, 7, 9, 10];
/** Biomas 2 a 10: início, meio e grande chefe de cada um. */
const ANDARES_ALTOS = [11, 15, 20, 21, 25, 30, 31, 35, 40, 41, 45, 50, 51, 55, 60, 61, 65, 70, 71, 75, 80, 81, 85, 90, 91, 95, 100];
/** Ordem de entrada conforme o grupo cresce; o primeiro é o principal. */
const CLASSES_DO_GRUPO: ClasseId[] = ['guerreiro', 'mago', 'clerigo', 'ladino', 'arqueiro'];

/** Com que classe avançada o grupo promovido é medido. */
const PROMOCAO: Record<ClasseId, AvancadaId> = {
  guerreiro: 'cavaleiro',
  mago: 'feiticeiro',
  clerigo: 'sacerdote',
  ladino: 'assassino',
  arqueiro: 'atirador',
};

const args = process.argv.slice(2);
const quantidade = Number(args.find((a) => /^\d+$/.test(a)) ?? 100);
const andaresPedidos = args.find((a) => a.startsWith('--andares='))?.slice(10).split(',').map(Number);

interface Cenario {
  andar: number;
  /** Somado ao andar para dar o nível do grupo. */
  bonusNivel?: number;
  tamanho?: number;
  classes?: ClasseId[];
  raridade?: (indice: number) => Raridade;
  /** Arma e armadura do nível do andar para todos; ausente = sem peças. */
  pecas?: Pick<Peca, 'raridade' | 'melhoria'>;
  /** Troca a opção de uma ou mais classes; `null` deixa o grupo todo na classe base. */
  promocao?: Partial<Record<ClasseId, AvancadaId>> | null;
  /** Põe na frente as habilidades do elemento a que o bioma é fraco e tira as do que ele resiste. */
  preparaElemento?: boolean;
  /** Bebe os elixires que tiver: na entrada do andar ou antes do boss. */
  elixires?: 'entrada' | 'boss';
  /** O que o grupo traz da cidade. */
  inventario?: Partial<Inventario>;
  /** A equipada; `null` = nenhuma. Definida, o bioma já deu a sua, e nenhum andar tem baú de relíquia. */
  reliquia?: ReliquiaId | null;
}

const emUso = (p: Personagem): string[] => p.sequencia.filter((id) => id !== null);

/** Quem foi promovido usa primeiro o que aprendeu na classe nova, da mais recente para a mais antiga. */
function comNovidades(p: Personagem): Personagem {
  if (!p.avancada) return p;
  const conhecidas = repertorio(p);
  const novas = (tipo: string): string[] =>
    AVANCADAS[p.avancada ?? 'cavaleiro'].habilidades
      .filter((id) => conhecidas.includes(id) && HABILIDADES[id]?.tipo === tipo)
      .reverse();
  return {
    ...p,
    sequencia: espacosAtivos([...novas('ativa'), ...emUso(p)].slice(0, ESPACOS.ativas)),
    passivas: [...new Set([...novas('passiva'), ...p.passivas])].slice(0, ESPACOS.passivas),
  };
}

function preparar(c: Cenario, p: Personagem): Personagem {
  const padrao = comNovidades(prepararPadrao(p));
  if (!c.preparaElemento) return padrao;
  const { fraqueza, resistencia } = biomaDoAndar(c.andar);
  const tem = (id: string, elemento?: Elemento): boolean => {
    const h = HABILIDADES[id];
    return h?.tipo === 'ativa' && !!elemento && h.efeitos.some((e) =>
      e.tipo === 'veneno' ? elemento === 'veneno' : e.tipo === 'dano' && e.elemento === elemento);
  };
  // As que já estavam na frente continuam antes das outras do mesmo peso.
  const ativas = [...new Set([...emUso(padrao), ...repertorio(p)])].filter(
    (id) => HABILIDADES[id]?.tipo === 'ativa' && !tem(id, resistencia),
  );
  // Quem cura continua curando primeiro.
  const peso = (id: string): number => {
    const h = HABILIDADES[id];
    if (h?.tipo === 'ativa' && h.efeitos.some((e) => e.tipo === 'cura')) return 0;
    return tem(id, fraqueza) ? 1 : 2;
  };
  const ordem = [...ativas].sort((a, b) => peso(a) - peso(b));
  return { ...padrao, sequencia: espacosAtivos(ordem.slice(0, ESPACOS.ativas)) };
}

function montarGrupo(c: Cenario, semente: number): Personagem[] {
  const classes = c.classes ?? CLASSES_DO_GRUPO.slice(0, c.tamanho ?? tamanhoEsperado(c.andar));
  const raridade = c.raridade ?? ((i) => (i === 0 ? 'epico' : 'comum'));
  const peca = (tipo: TipoPeca): Peca | null =>
    c.pecas ? { ...c.pecas, id: tipo, nome: tipo, tipo, nivel: c.andar, encantamento: null } : null;
  const nivel = c.andar + (c.bonusNivel ?? 0);
  const avancada = (classe: ClasseId): AvancadaId | null =>
    c.promocao !== null && c.andar > AVANCADA.nivel ? (c.promocao?.[classe] ?? PROMOCAO[classe]) : null;
  return classes.map((classe, i) => ({
    ...preparar(c, {
      ...criarPersonagem({
        id: `${classe}${i}`,
        nome: CLASSES[classe].nome,
        classe,
        raridade: raridade(i),
        nivel,
        semente: semente * 10 + i,
      }),
      avancada: avancada(classe),
    }),
    arma: peca(armaDe({ classe, avancada: avancada(classe) })),
    armadura: peca(armaduraDe({ classe, avancada: avancada(classe) })),
  }));
}

function jogar(c: Cenario, semente: number) {
  const grupo = montarGrupo(c, semente);
  const { estado } = iniciarIncursao({
    semente,
    andar: c.andar,
    recorde: c.andar,
    grupo,
    idPrincipal: grupo[0]?.id ?? '',
    inventario: c.inventario,
    ...(c.reliquia !== undefined && { reliquia: c.reliquia, reliquias: { [biomaDoAndar(c.andar).id]: c.reliquia ?? 'trevo' } }),
  });
  return jogarAndar(estado, c.elixires);
}

function simular(c: Cenario) {
  const soma = { pecas: 0, ouroCompleto: 0, completo: 0, chegouAoBoss: 0, lutas: 0, passos: 0, xp: 0, ouro: 0, quedas: 0, pedras: 0 };
  const acionadas: Partial<Record<ArmadilhaId, number>> = {};
  for (let semente = 1; semente <= quantidade; semente++) {
    const { estado, acontecimentos } = jogar(c, semente);
    for (const a of acontecimentos) {
      if (a.tipo === 'andou') soma.passos += a.caminho.length;
      if (a.tipo === 'armadilha') {
        acionadas[a.qual] = (acionadas[a.qual] ?? 0) + 1;
        if (a.caiu !== undefined) soma.pedras++;
      }
      if (a.tipo === 'ganhou_xp') soma.xp += a.quantidade;
      if (a.tipo === 'luta') {
        soma.lutas++;
        if (a.evento.tipo === 'boss') soma.chegouAoBoss++;
      }
    }
    soma.ouro += estado.inventario.ouro;
    if (estado.temChave) {
      soma.completo++;
      soma.ouroCompleto += estado.inventario.ouro;
      soma.pecas += estado.pecas.length;
      soma.quedas += estado.grupo.filter((m) => m.pv === 0).length;
    }
  }
  const media = (x: number): number => x / quantidade;
  return {
    acionadas,
    pedras: media(soma.pedras),
    completo: media(soma.completo),
    chegouAoBoss: media(soma.chegouAoBoss),
    venceuBoss: soma.chegouAoBoss ? soma.completo / soma.chegouAoBoss : 0,
    quedas: soma.completo ? soma.quedas / soma.completo : 0,
    lutas: media(soma.lutas),
    passos: media(soma.passos),
    xp: media(soma.xp),
    ouro: media(soma.ouro),
    pecas: soma.completo ? soma.pecas / soma.completo : 0,
    ouroCompleto: soma.completo ? soma.ouroCompleto / soma.completo : 0,
  };
}

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const linha = (nome: string, valores: string[]): void =>
  console.log(nome.padEnd(30) + valores.map((v) => v.padStart(11)).join(''));
const tabelaPorAndar = (titulo: string, linhas: Record<string, (andar: number) => Cenario>, andares = ANDARES): void => {
  console.log(`\n${titulo}`);
  linha('', andares.map((a) => `andar ${a}`));
  for (const [nome, cenario] of Object.entries(linhas)) {
    linha(nome, andares.map((a) => pct(simular(cenario(a)).completo)));
  }
};

function desenhar(e: EstadoIncursao): string {
  const letras: Record<TipoEventoMapa, string> = {
    luta: 'L', emboscada: 'E', boss: 'B', armadilha: '^', bau: '$', reliquia: 'R', descanso: 'D', aventureiro: 'A', porta_secreta: '+', invasores: 'I',
  };
  const grade = e.mapa.casas.map((l) => [...l].map((c) => (c === '#' ? ' ' : c)));
  for (const { tipo, posicao } of e.mapa.eventos) {
    const l = grade[posicao.y];
    if (l) l[posicao.x] = letras[tipo];
  }
  const l = grade[e.mapa.entrada.y];
  if (l) l[e.mapa.entrada.x] = '@';
  return grade.map((g) => g.join('')).join('\n');
}

/** Acima do andar 10 o alvo de 60–70% vale para o grupo com peças Comuns do andar. */
const COMUNS = { raridade: 'comum', melhoria: 0 } as const;

if (args.includes('--avancadas')) {
  const opcoes = (Object.keys(PROMOCAO) as ClasseId[]).flatMap((classe) =>
    avancadasDe(classe).filter((id) => id !== PROMOCAO[classe]).map((id) => [classe, id] as const),
  );
  tabelaPorAndar('Andares 21 a 60: andar completo com peças Comuns do andar', {
    [Object.values(PROMOCAO).map((id) => AVANCADAS[id].nome.slice(0, 5)).join(' ')]: (andar) => ({ andar, pecas: COMUNS }),
    ...Object.fromEntries(opcoes.map(([classe, id]) => [
      `${AVANCADAS[id].nome} no lugar`,
      (andar: number): Cenario => ({ andar, pecas: COMUNS, promocao: { [classe]: id } }),
    ])),
    'todas as outras opções': (andar) => ({ andar, pecas: COMUNS, promocao: Object.fromEntries(opcoes) }),
    'preparado para o elemento': (andar) => ({ andar, pecas: COMUNS, preparaElemento: true }),
    'sem promover': (andar) => ({ andar, pecas: COMUNS, promocao: null }),
  }, ANDARES_ALTOS.filter((a) => a > AVANCADA.nivel));
  process.exit();
}

if (args.includes('--estilo')) {
  const elixires = { elixir_forca: 1, elixir_pedra: 1, elixir_arcano: 1, elixir_espirito: 1, elixir_vigor: 1 };
  const pocoes = { pocao_vida: 5, pocao_mana: 5, pocao_reviver: 2 };
  tabelaPorAndar('Estilo de jogo: andar completo com peças Comuns, pelo que o grupo leva da cidade', {
    'no nível do andar': (andar) => ({ andar, pecas: COMUNS }),
    '+2 níveis': (andar) => ({ andar, pecas: COMUNS, bonusNivel: 2 }),
    'os 5 elixires na entrada': (andar) => ({ andar, pecas: COMUNS, inventario: elixires, elixires: 'entrada' }),
    'poções no limite': (andar) => ({ andar, pecas: COMUNS, inventario: pocoes }),
    'elixires e poções': (andar) => ({ andar, pecas: COMUNS, inventario: { ...elixires, ...pocoes }, elixires: 'entrada' }),
    'elixires e poções, nível −1': (andar) => ({ andar, pecas: COMUNS, bonusNivel: -1, inventario: { ...elixires, ...pocoes }, elixires: 'entrada' }),
  }, andaresPedidos ?? [25, 45, 65, 85, 95]);
  process.exit();
}

if (args.includes('--armadilhas')) {
  const andares = andaresPedidos ?? [5, 15, 25, 55, 65, 85];
  const tipos = Object.keys(ARMADILHAS) as ArmadilhaId[];
  const inventario = { pocao_vida: 5, pocao_mana: 5, pocao_reviver: 2 };
  // Ladino e Arqueiro percebem quase tudo, e o Ladino desarma: sem eles se vê o peso das armadilhas.
  const classes: ClasseId[] = ['guerreiro', 'mago', 'clerigo', 'guerreiro'];
  const cenarios: Record<string, Partial<Cenario>> = {
    'no nível do andar': {},
    'poções no limite': { inventario },
    'sem Ladino nem Arqueiro': { classes },
    'sem Ladino nem Arqueiro, poções no limite': { classes, inventario },
  };
  for (const [nome, cenario] of Object.entries(cenarios)) {
    console.log(`\n${nome}, com peças Comuns: andar completo e armadilhas acionadas por andar`);
    linha('', ['completo', ...tipos, 'derrubados']);
    for (const andar of andares) {
      const r = simular({ andar, pecas: COMUNS, ...cenario, classes: cenario.classes?.slice(0, tamanhoEsperado(andar)) });
      linha(`andar ${andar}`, [pct(r.completo), ...tipos.map((t) => ((r.acionadas[t] ?? 0) / quantidade).toFixed(2)), r.pedras.toFixed(2)]);
    }
  }
  process.exit();
}

if (args.includes('--reliquias')) {
  const pocoes = { pocao_vida: 5, pocao_mana: 5, pocao_reviver: 2 };
  const daMochila = EFEITO_DA_RELIQUIA.mochila;
  const levar = (reliquia: ReliquiaId | null): Partial<Inventario> => args.includes('--sem-pocoes') ? {} : reliquia !== 'mochila' ? pocoes : {
    pocao_vida: pocoes.pocao_vida + daMochila.pocao_vida, pocao_mana: pocoes.pocao_mana + daMochila.pocao_mana, pocao_reviver: pocoes.pocao_reviver + daMochila.pocao_reviver,
  };
  const medir = (andar: number, reliquia: ReliquiaId | null) => Array.from({ length: quantidade }, (_, i) => {
    const { estado, acontecimentos } = jogar({ andar, pecas: COMUNS, reliquia, inventario: levar(reliquia) }, i + 1);
    const soma = (f: (a: (typeof acontecimentos)[number]) => number): number => acontecimentos.reduce((s, a) => s + f(a), 0);
    return {
      completo: Number(estado.temChave),
      xp: soma((a) => (a.tipo === 'ganhou_xp' ? a.quantidade : 0)),
      ouro: estado.inventario.ouro,
      pecas: estado.pecas.length,
      pocoes: soma((a) => Number(a.tipo === 'usou_pocao')),
      passos: soma((a) => (a.tipo === 'andou' ? a.caminho.length : 0)),
      segundos: estado.relogio / 1000,
    };
  });
  const media = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
  const so = args.find((a) => a.startsWith('--so='))?.slice(5).split(',');
  const medidas = (Object.keys(RELIQUIAS) as ReliquiaId[]).filter((id) => !so || so.includes(id));
  for (const andar of andaresPedidos ?? [25, 55, 75, 95]) {
    const sem = medir(andar, null);
    console.log(`\nAndar ${andar}, peças Comuns: ${pct(media(sem.map((r) => r.completo)))} sem relíquia; diferença em pontos (± margem de 95%, nas mesmas sementes)`);
    linha('', ['completo', 'pontos', 'margem', 'XP', 'ouro', 'peças', 'poções', 'passos', 'segundos']);
    for (const id of [null, ...medidas]) {
      const com = id ? medir(andar, id) : sem;
      const de = (campo: keyof (typeof com)[number]): number => media(com.map((r) => r[campo]));
      const diferencas = com.map((r, i) => r.completo - (sem[i]?.completo ?? 0));
      const ganho = media(diferencas);
      const margem = 1.96 * Math.sqrt(media(diferencas.map((d) => (d - ganho) ** 2)) / quantidade);
      linha(id ? RELIQUIAS[id].nome : 'nenhuma', [
        pct(de('completo')), (ganho * 100).toFixed(1), (margem * 100).toFixed(1),
        de('xp').toFixed(0), de('ouro').toFixed(0), de('pecas').toFixed(2), de('pocoes').toFixed(1), de('passos').toFixed(0), de('segundos').toFixed(0),
      ]);
    }
  }
  process.exit();
}

if (args.includes('--achados')) {
  const grupos: Record<string, ClasseId[]> = {
    'sem Ladino': ['guerreiro', 'mago', 'clerigo', 'arqueiro'],
    'com um Ladino': ['guerreiro', 'mago', 'clerigo', 'ladino'],
    '4 Ladinos': ['ladino', 'ladino', 'ladino', 'ladino'],
  };
  console.log('Relíquias que aparecem numa subida do 1 ao 100, com 4 personagens e sem repetir andar; e quantos andares, em média, até cada bioma dar a sua');
  linha('', ['por subida', 'nenhuma', 'chance no 5', 'no 45', 'no 95', 'até as 10', 'com Trevo']);
  for (const [nome, classes] of Object.entries(grupos)) {
    const chance = (andar: number, reliquia: ReliquiaId | null = null): number => {
      const grupo = montarGrupo({ andar, classes }, 1);
      const { estado } = iniciarIncursao({ semente: 1, andar, recorde: andar, grupo, idPrincipal: grupo[0]?.id ?? '', reliquia });
      return chanceDeReliquia(somaDaSorte(estado));
    };
    /** De cada bioma, a chance de os dez andares não darem nada. */
    const semNada = Array.from({ length: 10 }, (_, b) => Array.from({ length: 10 }, (_, i) => 1 - chance(b * 10 + i + 1)).reduce((p, x) => p * x, 1));
    const ateAsDez = (reliquia: ReliquiaId | null): string =>
      Array.from({ length: 10 }, (_, b) => 1 / chance(b * 10 + 5, reliquia)).reduce((s, x) => s + x, 0).toFixed(0);
    linha(nome, [
      semNada.reduce((s, x) => s + 1 - x, 0).toFixed(2), pct(semNada.reduce((p, x) => p * x, 1)),
      ...[5, 45, 95].map((a) => pct(chance(a))), ateAsDez(null), ateAsDez('trevo'),
    ]);
  }
  process.exit();
}

if (args.includes('--evolucao')) {
  const grupoDe = (principal: Raridade, resto: Raridade) => (andar: number): Cenario =>
    ({ andar, pecas: COMUNS, raridade: (i) => (i === 0 ? principal : resto), inventario: { pocao_vida: 5, pocao_mana: 5, pocao_reviver: 2 } });
  tabelaPorAndar('Evolução de categoria: andar completo com peças Comuns e poções no limite', {
    'Épico + Comuns': grupoDe('epico', 'comum'),
    'Lendário + Comuns': grupoDe('lendario', 'comum'),
    'Épico + Raros': grupoDe('epico', 'raro'),
    'todos Épicos': grupoDe('epico', 'epico'),
    'todos Lendários': grupoDe('lendario', 'lendario'),
  }, andaresPedidos ?? ANDARES_ALTOS.filter((a) => a >= EVOLUCAO.nivel));
  process.exit();
}

const SEM_CLERIGO = {
  'sem clérigo (2 ladinos)': ['guerreiro', 'mago', 'ladino', 'ladino'],
  'sem clérigo (ladino e arqueiro)': ['guerreiro', 'mago', 'ladino', 'arqueiro'],
} satisfies Record<string, ClasseId[]>;

if (args.includes('--calibrar')) {
  // --de=N mede só os andares altos a partir de N, para calibrar um bioma novo depressa.
  const de = Number(args.find((a) => a.startsWith('--de='))?.slice(5) ?? 0);
  const altos = ANDARES_ALTOS.filter((a) => a >= de);
  if (!de) {
    tabelaPorAndar('Grupo esperado, nível = andar', {
      'grupo esperado': (andar) => ({ andar }),
      'sem clérigo': (andar) => ({ andar, classes: ['guerreiro', 'mago', 'ladino', 'arqueiro'].slice(0, tamanhoEsperado(andar)) as ClasseId[] }),
    });
  }
  tabelaPorAndar('Andares altos, com peças Comuns do andar', {
    'grupo esperado': (andar) => ({ andar, pecas: COMUNS }),
    ...Object.fromEntries(Object.entries(SEM_CLERIGO).map(([nome, classes]) => [nome, (andar: number): Cenario => ({ andar, pecas: COMUNS, classes })])),
    'com elixires antes do boss': (andar) => ({ andar, pecas: COMUNS, elixires: 'boss' }),
    // O teto de XP deixa o grupo até `margemNivelAndar` níveis acima do andar: o mais fácil que ele fica.
    [`no teto de nível (+${PROGRESSAO.margemNivelAndar})`]: (andar) => ({ andar, pecas: COMUNS, bonusNivel: PROGRESSAO.margemNivelAndar }),
  }, altos);
  linha('andares por nível', altos.map((andar) =>
    (xpParaProximoNivel(andar) / simular({ andar, pecas: COMUNS }).xp).toFixed(1)));
  process.exit();
}

console.log(`${quantidade} andares por cenário\n\nGrupo esperado (1 Épico + Comuns), nível = andar`);
linha('', ['completo', 'viu boss', 'venceu', 'quedas', 'lutas', 'passos', 'XP', 'p/ subir', 'ouro']);
for (const andar of ANDARES) {
  const r = simular({ andar });
  linha(`andar ${andar}, ${tamanhoEsperado(andar)} personagens`, [
    pct(r.completo),
    pct(r.chegouAoBoss),
    pct(r.venceuBoss),
    r.quedas.toFixed(2),
    r.lutas.toFixed(1),
    r.passos.toFixed(0),
    r.xp.toFixed(0),
    String(xpParaProximoNivel(andar)),
    r.ouro.toFixed(0),
  ]);
}

const todos = (raridade: Raridade) => (): Raridade => raridade;
tabelaPorAndar('Andar completo, por nível acima do andar', {
  '+0': (andar) => ({ andar }),
  '+2': (andar) => ({ andar, bonusNivel: 2 }),
  '+5': (andar) => ({ andar, bonusNivel: 5 }),
});
tabelaPorAndar('Andar completo, por raridade do grupo inteiro', {
  'Comuns': (andar) => ({ andar, raridade: todos('comum') }),
  'Comuns, nível +2': (andar) => ({ andar, raridade: todos('comum'), bonusNivel: 2 }),
  'Raros': (andar) => ({ andar, raridade: todos('raro') }),
  'Épicos': (andar) => ({ andar, raridade: todos('epico') }),
  'Lendários': (andar) => ({ andar, raridade: todos('lendario') }),
});
const maximo = EQUIPAMENTO.melhorias.length;
tabelaPorAndar('Andar completo, com arma e armadura do andar em todo o grupo', {
  'sem peças': (andar) => ({ andar }),
  'Comuns': (andar) => ({ andar, pecas: { raridade: 'comum', melhoria: 0 } }),
  [`Comuns +${maximo}`]: (andar) => ({ andar, pecas: { raridade: 'comum', melhoria: maximo } }),
  'Épicas': (andar) => ({ andar, pecas: { raridade: 'epico', melhoria: 0 } }),
  'Lendárias': (andar) => ({ andar, pecas: { raridade: 'lendario', melhoria: 0 } }),
  [`Lendárias +${maximo}`]: (andar) => ({ andar, pecas: { raridade: 'lendario', melhoria: maximo } }),
  'Lendárias, 1 a menos': (andar) => ({
    andar,
    tamanho: tamanhoEsperado(andar) - 1,
    pecas: { raridade: 'lendario', melhoria: 0 },
  }),
});
tabelaPorAndar('Andar completo, por tamanho do grupo', {
  '3 personagens': (andar) => ({ andar, tamanho: 3 }),
  '4 personagens': (andar) => ({ andar, tamanho: 4 }),
});
tabelaPorAndar('Andar completo, trocando a classe do mago (grupo de 3)', {
  mago: (andar) => ({ andar, classes: ['guerreiro', 'mago', 'clerigo'] }),
  ladino: (andar) => ({ andar, classes: ['guerreiro', 'ladino', 'clerigo'] }),
  arqueiro: (andar) => ({ andar, classes: ['guerreiro', 'arqueiro', 'clerigo'] }),
  'sem clérigo': (andar) => ({ andar, classes: ['guerreiro', 'mago', 'ladino'] }),
});

tabelaPorAndar('Biomas 2 a 10: andar completo com peças Comuns do andar', {
  'grupo esperado': (andar) => ({ andar, pecas: COMUNS }),
  'preparado para o elemento': (andar) => ({ andar, pecas: COMUNS, preparaElemento: true }),
  'sem mago (2 ladinos)': (andar) => ({ andar, pecas: COMUNS, classes: ['guerreiro', 'ladino', 'clerigo', 'ladino'] }),
  'sem mago (ladino e arqueiro)': (andar) => ({ andar, pecas: COMUNS, classes: ['guerreiro', 'ladino', 'clerigo', 'arqueiro'] }),
  // O Clérigo tem de valer a vaga: no máximo 5 pontos de diferença para o grupo esperado.
  ...Object.fromEntries(Object.entries(SEM_CLERIGO).map(([nome, classes]) => [nome, (andar: number): Cenario => ({ andar, pecas: COMUNS, classes })])),
  'com elixires antes do boss': (andar) => ({ andar, pecas: COMUNS, elixires: 'boss' }),
  'grupo esperado sem peças': (andar) => ({ andar }),
}, ANDARES_ALTOS);
linha('andares por nível', ANDARES_ALTOS.map((andar) =>
  (xpParaProximoNivel(andar) / simular({ andar, pecas: COMUNS }).xp).toFixed(1)));

/** Sem repetir andares nem gastar antes: quanto já se juntou ao chegar a cada andar, e o que cabe no bolso. */
console.log('\nEconomia: ouro juntado ao chegar ao andar, contra o preço de cada coisa');
const chegadas = [2, 3, 4, 5, 6, 8, 10, 11];
linha('', chegadas.map((a) => `andar ${a}`));
const porAndar = Array.from({ length: 10 }, (_, i) => simular({ andar: i + 1 }));
const ouroPorAndar = porAndar.map((r) => r.ouroCompleto);
const juntado = (chegada: number): number => ouroPorAndar.slice(0, chegada - 1).reduce((s, x) => s + x, 0);
linha('rende o andar anterior', chegadas.map((a) => (ouroPorAndar[a - 2] ?? 0).toFixed(0)));
linha('ouroDoAndar (dados)', chegadas.map((a) => String(ouroDoAndar(a - 1))));
linha('peças achadas, somadas', chegadas.map((a) =>
  porAndar.slice(0, a - 1).reduce((s, r) => s + r.pecas, 0).toFixed(1)));
linha('juntado', chegadas.map((a) => juntado(a).toFixed(0)));
const compras: Record<string, number> = { ...TAVERNA.preco, 'casa (3 lugares)': CASA[0].preco, ...LOJA };
EQUIPAMENTO.melhorias.forEach((preco, i) => { compras[`melhoria +${i + 1} (peça do andar)`] = preco; });
for (const [nome, andares] of Object.entries(compras)) {
  linha(nome, chegadas.map((a) => {
    const preco = Math.round(andares * ouroDoAndar(a));
    return `${preco}${juntado(a) >= preco ? ' sim' : ' não'}`;
  }));
}

if (args.includes('--mapa')) {
  for (const semente of [1, 2, 3]) {
    const { estado, acoes } = jogar({ andar: 1 }, semente);
    const vistas = estado.reveladas.filter(Boolean).length;
    console.log(`\n--- Andar 1, semente ${semente}: ${estado.mapa.salas.length} salas, ${acoes} ações, ${vistas} casas reveladas ---`);
    console.log(desenhar(estado));
  }
}
if (args.includes('--log')) {
  for (let semente = 1; semente <= 100; semente++) {
    const luta = jogar({ andar: 1 }, semente).acontecimentos.find((a) => a.tipo === 'luta' && a.evento.tipo === 'boss');
    if (luta?.tipo !== 'luta') continue;
    console.log(`\n--- Boss do andar 1 (semente ${semente}) ---`);
    for (const texto of formatarLog(luta.resultado)) console.log(texto);
    break;
  }
}
