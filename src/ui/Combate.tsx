import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CRIATURAS } from '../engine/dados/criaturas';
import { PREFIXO_REFLEXO } from '../engine/invasores';
import type { Combatente, Personagem, Reacao, ResultadoCombate } from '../engine/types';
import { desenho } from './arte';
import { calar, tocar, useMusica } from './audio';
import { TEMPOS, agruparEmBatidas, type Golpe } from './batidas';
import { Barra, Moldura } from './Carta';
import { EfeitosAtivos } from './EfeitosAtivos';
import { Folha } from './Folha';
import { Golpes, impulsoDe, medirLugares, type Lugares } from './Golpes';
import { reproduzir, ultimoTrazido } from './reproducao';
import { Setas } from './Setas';
import { Retrato, RetratoCriatura, RetratoInimigo } from './Retrato';

const VELOCIDADES = [1, 2];
/**
 * Quanto cada aviso de nível fica na tela. Quando vários sobem, um aparece quando o anterior some: o letreiro é
 * mais largo que a carta e, juntos, se cobririam. Igual à duração de `novo-nivel` em estilo.css.
 */
const NIVEL_MS = 900;

const DESFECHO: Record<ResultadoCombate['vencedor'], string> = {
  aliado: 'Vitória',
  inimigo: 'Derrota',
  empate: 'Empate',
};

const EMBOSCADA = 'Emboscada! Os inimigos atacam primeiro.';

const NOME_REACAO: Record<Reacao, string> = { fraco: 'Ponto fraco', resistiu: 'Resistiu' };

/** De quem os golpes físicos saem como flecha. */
function ehArqueiro(id: string, grupo: Personagem[]): boolean {
  const heroi = grupo.find((p) => p.id === (id.startsWith(PREFIXO_REFLEXO) ? id.slice(PREFIXO_REFLEXO.length) : id));
  return heroi ? heroi.classe === 'arqueiro' : id.startsWith('arqueiro_elfo');
}

/** Quantas cabem entre as cartas de baixo; as outras ficam numa fila atrás. A largura é a de `.criaturas`. */
const CRIATURAS_POR_FILA = 3;

/** Golpes seguidos no mesmo alvo: um pouco para cada lado, para um número não cobrir o outro. */
const DESVIO = [0, -22, 22];

interface Props {
  resultado: ResultadoCombate;
  surpresa: boolean;
  /** O guardião da escada tem música própria. */
  chefe: boolean;
  grupo: Personagem[];
  /** Quem subiu de nível com o XP desta luta: ganha o aviso no fim. */
  niveis: { id: string; nivel: number }[];
  /** O cenário atrás dos inimigos. */
  fundo: ReactNode;
  /** As setas apagadas, iguais às da exploração. */
  ladosViram: boolean;
  velocidade: number;
  aoMudarVelocidade: (v: number) => void;
  aoTerminar: () => void;
}

export function Combate({ resultado, surpresa, chefe, grupo, niveis, fundo, ladosViram, velocidade, aoMudarVelocidade, aoTerminar }: Props) {
  // Uma vez por luta: a Torre monta outro componente para cada uma.
  const [{ momentos, batidas }] = useState(() => {
    const momentos = reproduzir(resultado);
    return { momentos, batidas: agruparEmBatidas(resultado, momentos, (id) => ehArqueiro(id, grupo)) };
  });
  /** A batida na tela (-1 = antes da primeira) e se o golpe dela já chegou. */
  const [{ atual, impacto }, setVez] = useState({ atual: -1, impacto: true });
  const [lugares, setLugares] = useState<Lugares>(new Map());
  const arenaRef = useRef<HTMLDivElement>(null);
  const [logAberto, setLogAberto] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const ultima = batidas.length - 1;
  const acabou = atual >= ultima;
  const batida = batidas[atual];

  useEffect(() => {
    if (acabou) return;
    const passar = (n: number): void => setVez({ atual: n, impacto: !batidas[n]?.preparo });
    const pausa = !batida ? TEMPOS.abertura : impacto ? batida.duracao - batida.preparo : batida.preparo;
    const relogio = setTimeout(() => (impacto ? passar(atual + 1) : setVez({ atual, impacto: true })), pausa / velocidade);
    return () => clearTimeout(relogio);
  }, [atual, impacto, acabou, batida, batidas, velocidade]);

  // Antes de pintar, para o golpe já sair do lugar certo; ao girar o aparelho, os lugares mudam.
  useLayoutEffect(() => {
    const medir = (): void => {
      if (arenaRef.current) setLugares(medirLugares(arenaRef.current));
    };
    medir();
    addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [atual]);

  useMusica(acabou ? null : chefe ? 'chefe' : 'luta');
  useEffect(() => {
    const som = batidas[atual]?.som;
    if (!som) return;
    if (impacto) tocar(...som.impacto);
    else if (som.preparo) tocar(som.preparo);
  }, [atual, impacto, batidas]);
  // Um aviso de nível de cada vez, cada um com o seu som.
  useEffect(() => {
    if (!acabou) return;
    const relogios = niveis.map((_, k) => setTimeout(() => tocar('nivel'), k * NIVEL_MS));
    return () => relogios.forEach(clearTimeout);
  }, [acabou, niveis]);
  // Continuar fecha a luta: a fanfarra não segue pelo mapa.
  useEffect(() => () => calar('vitoria', 'derrota'), []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [atual, impacto, logAberto]);

  // As barras, os efeitos e o log só andam quando o golpe chega.
  const visto = (impacto ? batida : batidas[atual - 1])?.ultimo ?? ultimoTrazido(resultado.log);
  const estado = momentos[visto]?.estado ?? resultado.inicio;
  const efeitos = momentos[visto]?.efeitos;
  const impulso = batida && !impacto ? impulsoDe(batida, lugares) : null;

  const lutador = (c: Combatente, i: number, canto?: number) => {
    // A criatura só aparece depois de invocada, e sai da luta ao cair.
    const recursos = estado[i] ?? (c.criatura ? undefined : c);
    if (!recursos || (c.criatura && recursos.pv === 0)) return [];
    const { pv, pm } = recursos;
    const reflexo = !c.criatura && c.id.startsWith(PREFIXO_REFLEXO);
    const p = grupo.find((g) => g.id === (reflexo ? c.id.slice(PREFIXO_REFLEXO.length) : c.id));
    const alvo = impacto ? batida?.alvos.find((a) => a.id === c.id) : undefined;
    const golpes = alvo?.golpes ?? [];
    const teve = (efeito: Golpe['efeito']): boolean => golpes.some((g) => g.efeito === efeito);
    const atingido = alvo?.fulminado || teve('dano') ? 'dano' : teve('cura') || alvo?.brilho ? 'cura' : teve('esquiva') ? 'esquiva' : null;
    const elemento = golpes.find((g) => g.elemento)?.elemento;
    const golpe = atingido && [
      `golpe-${atingido}`,
      golpes.some((g) => g.critico) && 'critico',
      elemento && `elemento-${elemento}`,
    ];
    const reacao = golpes.find((g) => g.reacao)?.reacao;
    const rotulo = alvo?.fulminado ? 'Fulminado' : atingido === 'esquiva' ? 'Esquivou' : reacao ? NOME_REACAO[reacao] : null;
    const agindo = batida?.ator === c.id;
    const novoNivel = acabou ? niveis.findIndex((n) => n.id === c.id) : -1;
    const classes = ['lutador', canto !== undefined && `canto canto-${canto + 1}`, c.criatura && 'criatura', reflexo && 'reflexo', pv === 0 && 'caido', agindo && 'agindo'];
    return (
      <li
        key={c.id}
        data-lutador={c.id}
        className={classes.filter(Boolean).join(' ')}
        style={agindo && impulso ? ({ '--ix': `${impulso.x}px`, '--iy': `${impulso.y}px` } as CSSProperties) : undefined}
      >
        {/* A chave muda a cada golpe para a animação recomeçar. */}
        <span key={atingido ? atual : 'parado'} className={golpe ? golpe.filter(Boolean).join(' ') : undefined}>
          <Moldura raridade={p?.raridade}>
            {p ? (
              <Retrato p={p} />
            ) : c.criatura ? (
              <RetratoCriatura id={c.criatura} />
            ) : (
              <RetratoInimigo chave={c.id.replace(/\d+$/, '')} />
            )}
          </Moldura>
          {rotulo && (
            <span className={`reacao reacao-${alvo?.fulminado ? 'fulminado' : (reacao ?? 'esquiva')}`} aria-hidden="true">
              {rotulo}
            </span>
          )}
          {/* O log já diz o número: aqui ele só reforça. */}
          {atingido !== 'esquiva' &&
            golpes.map((g, k) => (
              <span
                key={k}
                className={`numero numero-${g.efeito} ${g.critico ? 'numero-critico' : ''}`}
                style={{ '--k': k, '--desvio': `${DESVIO[k % DESVIO.length]}px`, '--atraso': `${k * TEMPOS.golpeRepetido}ms` } as CSSProperties}
                aria-hidden="true"
              >
                {g.efeito === 'esquiva' ? 'esquivou' : g.efeito === 'dano' ? `−${g.valor}` : `+${g.valor}`}
                {g.critico && '!'}
              </span>
            ))}
        </span>
        {!c.criatura && pv > 0 && efeitos?.[i] && <EfeitosAtivos efeitos={efeitos[i]} />}
        {novoNivel >= 0 && (
          <img
            className="novo-nivel pixel"
            src={desenho('letreiros/novo_nivel')}
            alt="Novo nível!"
            style={{ '--atraso': `${novoNivel * NIVEL_MS}ms` } as CSSProperties}
          />
        )}
        <span className="nome">{c.nome}</span>
        <Barra tipo="pv" nome={`Vida de ${c.nome}`} valor={pv} maximo={c.base.pv} />
        {c.base.pm > 0 && <Barra tipo="pm" nome={`Mana de ${c.nome}`} valor={pm} maximo={c.base.pm} />}
        <span className="valor">{pv}</span>
      </li>
    );
  };
  // Na ordem da linha: as criaturas da frente antes de quem as chamou, as de trás depois.
  const ordem = (c: Combatente): number => (c.criatura ? (CRIATURAS[c.criatura].frente ? 0 : 2) : 1);
  const noCentro = (quem: (c: Combatente) => boolean) =>
    resultado.combatentes
      .map((c, i) => [c, i] as const)
      .filter(([c]) => quem(c))
      .sort(([a], [b]) => ordem(a) - ordem(b))
      .flatMap(([c, i]) => lutador(c, i));
  // Cada um no canto que tem no grupo. Quem já estava caído não entra na luta, mas a carta fica no lugar.
  const nosCantos = grupo.flatMap((p, canto) => {
    const i = resultado.combatentes.findIndex((c) => c.lado === 'aliado' && c.id === p.id);
    const c = resultado.combatentes[i];
    if (c) return lutador(c, i, canto);
    return (
      <li key={p.id} className={`lutador canto canto-${canto + 1} caido`}>
        <Moldura raridade={p.raridade}>
          <Retrato p={p} />
        </Moldura>
        <span className="nome">{p.nome}</span>
      </li>
    );
  });

  // Desde o começo da luta, para os inimigos não mudarem de lugar quando a quarta criatura for chamada.
  const duasFilas = resultado.combatentes.filter((c) => c.lado === 'aliado' && c.criatura).length > CRIATURAS_POR_FILA;
  const ultimaLinha = batida?.linha ?? (surpresa ? EMBOSCADA : 'A luta começa.');

  // Dentro da tela da torre: a arena no lugar do mapa, com a última linha do log por cima, e os controles na faixa
  // ao lado das setas, que ficam apagadas.
  return (
    <>
      <h2 className="so-leitor">Combate</h2>
      <div className="vista luta" style={{ '--velocidade': velocidade } as CSSProperties}>
        <div className="arena" ref={arenaRef}>
          {fundo}
          <div className={duasFilas ? 'centro duas-filas' : 'centro'}>
            <ul className="fileira inimigos">{noCentro((c) => c.lado === 'inimigo')}</ul>
          </div>
          <ul className="fileira criaturas">{noCentro((c) => c.lado === 'aliado' && c.criatura !== undefined)}</ul>
          <ul className="cantos">{nosCantos}</ul>
          {batida && <Golpes key={atual} batida={batida} impacto={impacto} lugares={lugares} />}
        </div>
        <button className="ultima-linha" aria-label="Ver o que aconteceu na luta" onClick={() => setLogAberto(true)}>
          <span aria-live="polite">{ultimaLinha}</span>
        </button>
      </div>
      <footer className="comando">
        <Setas ladosViram={ladosViram} />
        <div className="acao">
          {acabou ? (
            <>
              <p className={`desfecho desfecho-${resultado.vencedor}`} role="status">
                {DESFECHO[resultado.vencedor]}
              </p>
              <button className="principal" autoFocus onClick={aoTerminar}>
                Continuar
              </button>
            </>
          ) : (
              <div className="lado-a-lado">
                {VELOCIDADES.map((v) => (
                  <button
                    key={v}
                    aria-pressed={velocidade === v}
                    aria-label={`Velocidade ${v}`}
                    onClick={() => aoMudarVelocidade(v)}
                  >
                    {v}×
                  </button>
                ))}
              </div>
          )}
        </div>
      </footer>
      {logAberto && (
        <Folha titulo="O que aconteceu na luta" aoFechar={() => setLogAberto(false)}>
          <ol className="log" ref={logRef} tabIndex={0}>
            {surpresa && <li>{EMBOSCADA}</li>}
            {momentos.slice(0, visto + 1).map((m, i) => (
              <li key={i} className={m.consequencia ? 'consequencia' : undefined}>
                {m.linha}
              </li>
            ))}
          </ol>
          <button onClick={() => setLogAberto(false)}>Fechar</button>
        </Folha>
      )}
    </>
  );
}
