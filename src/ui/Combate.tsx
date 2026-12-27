import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CRIATURAS } from '../engine/dados/criaturas';
import { PREFIXO_REFLEXO } from '../engine/invasores';
import type { Combatente, Personagem, Reacao, ResultadoCombate } from '../engine/types';
import { desenho } from './arte';
import { calar, tocar, useMusica } from './audio';
import { Barra, Moldura } from './Carta';
import { Folha } from './Folha';
import { Setas } from './Setas';
import { reproduzir } from './reproducao';
import { Retrato, RetratoCriatura, RetratoInimigo } from './Retrato';

/** Pausa antes do próximo momento, em ms, na velocidade 1×. */
const PAUSA_ACAO = 900;
const PAUSA_CONSEQUENCIA = 500;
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

interface Props {
  resultado: ResultadoCombate;
  surpresa: boolean;
  /** O guardião da escada tem música própria. */
  chefe: boolean;
  grupo: Personagem[];
  /** Quem subiu de nível com o XP desta luta: ganha o aviso no fim. */
  niveis: { id: string; nivel: number }[];
  /** O cenário atrás dos inimigos: o que o grupo via ao começar a luta. */
  fundo: ReactNode;
  /** As setas apagadas, iguais às da exploração. */
  ladosViram: boolean;
  velocidade: number;
  aoMudarVelocidade: (v: number) => void;
  aoTerminar: () => void;
}

export function Combate({ resultado, surpresa, chefe, grupo, niveis, fundo, ladosViram, velocidade, aoMudarVelocidade, aoTerminar }: Props) {
  const momentos = useMemo(() => reproduzir(resultado), [resultado]);
  /** -1 = antes da primeira ação. */
  const [atual, setAtual] = useState(-1);
  const [logAberto, setLogAberto] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const ultimo = momentos.length - 1;
  const acabou = atual >= ultimo;

  useEffect(() => {
    if (acabou) return;
    const pausa = momentos[atual + 1]?.consequencia ? PAUSA_CONSEQUENCIA : PAUSA_ACAO;
    const relogio = setTimeout(() => setAtual(atual + 1), pausa / velocidade);
    return () => clearTimeout(relogio);
  }, [atual, acabou, momentos, velocidade]);

  useMusica(acabou ? null : chefe ? 'chefe' : 'luta');
  useEffect(() => {
    const som = momentos[atual]?.som;
    if (som) tocar(som);
  }, [atual, momentos]);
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
  }, [atual, logAberto]);

  const momento = momentos[atual];
  const estado = momento?.estado ?? resultado.inicio;

  const lutador = (c: Combatente, i: number, canto?: number) => {
    // A criatura só aparece depois de invocada, e sai da luta ao cair.
    const recursos = estado[i] ?? (c.criatura ? undefined : c);
    if (!recursos || (c.criatura && recursos.pv === 0)) return [];
    const { pv, pm } = recursos;
    const reflexo = !c.criatura && c.id.startsWith(PREFIXO_REFLEXO);
    const p = grupo.find((g) => g.id === (reflexo ? c.id.slice(PREFIXO_REFLEXO.length) : c.id));
    const atingido = momento?.alvo === c.id ? momento.efeito : null;
    const golpe = atingido && [
      `golpe-${atingido}`,
      momento?.critico && 'critico',
      momento?.elemento && `elemento-${momento.elemento}`,
    ];
    const rotulo = atingido === 'esquiva' ? 'Esquivou' : atingido && momento?.reacao ? NOME_REACAO[momento.reacao] : null;
    const novoNivel = acabou ? niveis.findIndex((n) => n.id === c.id) : -1;
    const classes = ['lutador', canto !== undefined && `canto canto-${canto + 1}`, c.criatura && 'criatura', reflexo && 'reflexo', pv === 0 && 'caido', momento?.ator === c.id && 'agindo'];
    return (
      <li key={c.id} className={classes.filter(Boolean).join(' ')}>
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
            <span className={`reacao reacao-${momento?.reacao ?? 'esquiva'}`} aria-hidden="true">
              {rotulo}
            </span>
          )}
          {/* O log já diz o número: aqui ele só reforça. */}
          {momento?.valor != null && (atingido === 'dano' || atingido === 'cura') && (
            <span className={`numero numero-${atingido}`} aria-hidden="true">
              {atingido === 'dano' ? `−${momento.valor}` : `+${momento.valor}`}
              {momento.critico && '!'}
            </span>
          )}
        </span>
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

  const ultimaLinha = momento?.linha ?? (surpresa ? EMBOSCADA : 'A luta começa.');

  // Dentro da tela da torre: a arena no lugar do mapa, com a última linha do log por cima, e os controles na faixa
  // ao lado das setas, que ficam apagadas.
  return (
    <>
      <h2 className="so-leitor">Combate</h2>
      <div className="vista luta" style={{ '--velocidade': velocidade } as CSSProperties}>
        <div className="arena">
          {fundo}
          <div className="centro">
            <ul className="fileira inimigos">{noCentro((c) => c.lado === 'inimigo')}</ul>
            <ul className="fileira criaturas">{noCentro((c) => c.lado === 'aliado' && c.criatura !== undefined)}</ul>
          </div>
          <ul className="cantos">{nosCantos}</ul>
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
            <>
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
              <button onClick={() => setAtual(ultimo)}>Pular</button>
            </>
          )}
        </div>
      </footer>
      {logAberto && (
        <Folha titulo="O que aconteceu na luta" aoFechar={() => setLogAberto(false)}>
          <ol className="log" ref={logRef} tabIndex={0}>
            {surpresa && <li>{EMBOSCADA}</li>}
            {momentos.slice(0, atual + 1).map((m, i) => (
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
