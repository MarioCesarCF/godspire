/**
 * Joga N andares por cenário com sementes 1..N e resume o resultado.
 * Uso: npm run simular -- [andares=100] [--mapa] [--log]
 *   --mapa imprime três andares inteiros; --log imprime a luta contra o boss do 1º andar.
 *
 * O grupo chega da cidade com PV e PM cheios, sem itens, com a preparação padrão (as primeiras
 * habilidades aprendidas) e o tamanho esperado para o andar.
 */
import { formatarLog } from '../src/engine/log';
import { iniciarIncursao } from '../src/engine/incursao';
import { criarPersonagem, prepararPadrao } from '../src/engine/personagem';
import type { ClasseId, EstadoIncursao, Personagem, Raridade, TipoEventoMapa } from '../src/engine/types';
import { xpParaProximoNivel } from '../src/engine/xp';
import { CASA, LOJA, TAVERNA, ouroDoAndar, tamanhoEsperado } from '../src/engine/dados/balanceamento';
import { CLASSES } from '../src/engine/dados/classes';
import { jogarAndar } from './jogador-automatico';

const ANDARES = [1, 3, 5, 7, 9, 10];
/** Ordem de entrada conforme o grupo cresce; o primeiro é o principal. */
const CLASSES_DO_GRUPO: ClasseId[] = ['guerreiro', 'mago', 'clerigo', 'ladino', 'arqueiro'];

const args = process.argv.slice(2);
const quantidade = Number(args.find((a) => /^\d+$/.test(a)) ?? 100);

interface Cenario {
  andar: number;
  /** Somado ao andar para dar o nível do grupo. */
  bonusNivel?: number;
  tamanho?: number;
  classes?: ClasseId[];
  raridade?: (indice: number) => Raridade;
}

function montarGrupo(c: Cenario, semente: number): Personagem[] {
  const classes = c.classes ?? CLASSES_DO_GRUPO.slice(0, c.tamanho ?? tamanhoEsperado(c.andar));
  const raridade = c.raridade ?? ((i) => (i === 0 ? 'epico' : 'comum'));
  return classes.map((classe, i) =>
    prepararPadrao(
      criarPersonagem({
        id: `${classe}${i}`,
        nome: CLASSES[classe].nome,
        classe,
        raridade: raridade(i),
        nivel: c.andar + (c.bonusNivel ?? 0),
        semente: semente * 10 + i,
      }),
    ),
  );
}

function jogar(c: Cenario, semente: number) {
  const grupo = montarGrupo(c, semente);
  const { estado } = iniciarIncursao({
    semente,
    andar: c.andar,
    recorde: c.andar,
    grupo,
    idPrincipal: grupo[0]?.id ?? '',
  });
  return jogarAndar(estado);
}

function simular(c: Cenario) {
  const soma = { ouroCompleto: 0, completo: 0, chegouAoBoss: 0, lutas: 0, passos: 0, xp: 0, ouro: 0, quedas: 0 };
  for (let semente = 1; semente <= quantidade; semente++) {
    const { estado, acontecimentos } = jogar(c, semente);
    for (const a of acontecimentos) {
      if (a.tipo === 'andou') soma.passos += a.caminho.length;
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
      soma.quedas += estado.grupo.filter((m) => m.pv === 0).length;
    }
  }
  const media = (x: number): number => x / quantidade;
  return {
    completo: media(soma.completo),
    chegouAoBoss: media(soma.chegouAoBoss),
    venceuBoss: soma.chegouAoBoss ? soma.completo / soma.chegouAoBoss : 0,
    quedas: soma.completo ? soma.quedas / soma.completo : 0,
    lutas: media(soma.lutas),
    passos: media(soma.passos),
    xp: media(soma.xp),
    ouro: media(soma.ouro),
    ouroCompleto: soma.completo ? soma.ouroCompleto / soma.completo : 0,
  };
}

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const linha = (nome: string, valores: string[]): void =>
  console.log(nome.padEnd(30) + valores.map((v) => v.padStart(11)).join(''));
const tabelaPorAndar = (titulo: string, linhas: Record<string, (andar: number) => Cenario>): void => {
  console.log(`\n${titulo}`);
  linha('', ANDARES.map((a) => `andar ${a}`));
  for (const [nome, cenario] of Object.entries(linhas)) {
    linha(nome, ANDARES.map((a) => pct(simular(cenario(a)).completo)));
  }
};

function desenhar(e: EstadoIncursao): string {
  const letras: Record<TipoEventoMapa, string> = {
    luta: 'L', emboscada: 'E', boss: 'B', armadilha: '^', bau: '$', descanso: 'D', aventureiro: 'A', porta_secreta: '+',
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
tabelaPorAndar('Andar completo, por tamanho do grupo', {
  '3 personagens': (andar) => ({ andar, tamanho: 3 }),
  '4 personagens': (andar) => ({ andar, tamanho: 4 }),
  '5 personagens': (andar) => ({ andar, tamanho: 5 }),
});
tabelaPorAndar('Andar completo, trocando a classe do mago (grupo de 3)', {
  mago: (andar) => ({ andar, classes: ['guerreiro', 'mago', 'clerigo'] }),
  ladino: (andar) => ({ andar, classes: ['guerreiro', 'ladino', 'clerigo'] }),
  arqueiro: (andar) => ({ andar, classes: ['guerreiro', 'arqueiro', 'clerigo'] }),
  'sem clérigo': (andar) => ({ andar, classes: ['guerreiro', 'mago', 'ladino'] }),
});

/** Sem repetir andares nem gastar antes: quanto já se juntou ao chegar a cada andar, e o que cabe no bolso. */
console.log('\nEconomia: ouro juntado ao chegar ao andar, contra o preço de cada coisa');
const chegadas = [2, 3, 4, 5, 6, 8, 10, 11];
linha('', chegadas.map((a) => `andar ${a}`));
const ouroPorAndar = Array.from({ length: 10 }, (_, i) => simular({ andar: i + 1 }).ouroCompleto);
const juntado = (chegada: number): number => ouroPorAndar.slice(0, chegada - 1).reduce((s, x) => s + x, 0);
linha('rende o andar anterior', chegadas.map((a) => (ouroPorAndar[a - 2] ?? 0).toFixed(0)));
linha('ouroDoAndar (dados)', chegadas.map((a) => String(ouroDoAndar(a - 1))));
linha('juntado', chegadas.map((a) => juntado(a).toFixed(0)));
const compras: Record<string, number> = { ...TAVERNA.preco, 'casa (3 lugares)': CASA[0].preco, ...LOJA };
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
