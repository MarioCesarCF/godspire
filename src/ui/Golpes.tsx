import type { CSSProperties } from 'react';
import { desenho } from './arte';
import { TEMPOS, type Alvo, type Batida } from './batidas';

export interface Ponto {
  x: number;
  y: number;
}
/** O centro do desenho de cada lutador, em pontos da arena. */
export type Lugares = Map<string, Ponto>;

/** Onde cada lutador está agora: os cantos e o centro são listas separadas, então só medindo. */
export function medirLugares(arena: HTMLElement): Lugares {
  const origem = arena.getBoundingClientRect();
  const lugares: Lugares = new Map();
  for (const el of arena.querySelectorAll<HTMLElement>('[data-lutador]')) {
    const r = (el.querySelector('.moldura') ?? el).getBoundingClientRect();
    lugares.set(el.dataset.lutador ?? '', { x: r.left + r.width / 2 - origem.left, y: r.top + r.height / 2 - origem.top });
  }
  return lugares;
}

const IMPULSO = 18;
/** O empurrão curto de quem bate de perto, na direção do primeiro que ele ataca. */
export function impulsoDe(b: Batida, lugares: Lugares): Ponto | null {
  const de = lugares.get(b.ator ?? '');
  const ate = lugares.get(b.alvos.find((a) => a.atacado)?.id ?? '');
  if (b.forma !== 'corpo' || !de || !ate) return null;
  const distancia = Math.hypot(ate.x - de.x, ate.y - de.y) || 1;
  return { x: ((ate.x - de.x) / distancia) * IMPULSO, y: ((ate.y - de.y) / distancia) * IMPULSO };
}

/** O que cruza a arena no preparo e o que estoura em cada alvo no impacto. Só visual. */
export function Golpes({ batida, impacto, lugares }: { batida: Batida; impacto: boolean; lugares: Lugares }) {
  const { forma, elemento } = batida;
  if (!forma) return null;
  const de = lugares.get(batida.ator ?? '');
  const atacados = batida.alvos.flatMap((alvo) => {
    const ate = lugares.get(alvo.id);
    return alvo.atacado && ate ? [{ alvo, ate }] : [];
  });
  return (
    <div className="golpes" aria-hidden="true">
      {impacto
        ? atacados.flatMap(({ alvo, ate }) =>
            estourosDe(batida, alvo).map((e, k) => (
              <img
                key={`${alvo.id}-${k}`}
                className={`pixel ${forma === 'corpo' ? 'corte' : 'estouro'} ${e.elemento ? `elemento-${e.elemento}` : ''}`}
                src={desenho(`golpes/${e.desenho}`)}
                alt=""
                // O segundo corte vem do outro lado.
                style={{ left: ate.x, top: ate.y, '--lado': k % 2 ? -1 : 1, '--atraso': `${e.atraso}ms` } as CSSProperties}
              />
            )),
          )
        : de &&
          forma !== 'corpo' &&
          atacados.map(({ alvo, ate }) => (
            <img
              key={alvo.id}
              className={`pixel voo ${elemento ? `elemento-${elemento}` : ''}`}
              src={desenho(`golpes/${forma === 'flecha' ? 'flecha' : (elemento ?? 'arcano')}`)}
              alt=""
              style={
                {
                  left: de.x,
                  top: de.y,
                  '--dx': `${ate.x - de.x}px`,
                  '--dy': `${ate.y - de.y}px`,
                  '--giro': `${Math.atan2(ate.y - de.y, ate.x - de.x)}rad`,
                  '--tempo': `${batida.preparo}ms`,
                } as CSSProperties
              }
            />
          ))}
    </div>
  );
}

/** Um por golpe que acertou; o veneno, que não tem número na hora, também estoura. */
function estourosDe({ forma, elemento }: Batida, alvo: Alvo) {
  const golpes = alvo.golpes.length > 0 ? alvo.golpes : [{ efeito: 'dano', elemento }];
  return golpes.flatMap((g, k) => {
    if (g.efeito !== 'dano') return [];
    const nome = forma === 'corpo' ? 'corte' : (g.elemento ?? elemento ?? (forma === 'magia' ? 'arcano' : null));
    // A flecha comum já chegou voando: não estoura nada.
    return nome ? [{ desenho: nome, elemento: g.elemento ?? null, atraso: k * TEMPOS.golpeRepetido }] : [];
  });
}
