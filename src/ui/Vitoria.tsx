import { useEffect, useRef } from 'react';
import type { EstadoJogo, EstadoIncursao } from '../engine/types';
import { Carta } from './Carta';

/** O fim da história. `{principal}` vira o nome do herói principal. */
const HISTORIA = [
  'O Avatar cai, e a luz do salão se apaga devagar. No silêncio, abre-se uma porta que ninguém tinha visto.',
  'Do outro lado não há trono nem ouro. Há os deuses, olhando o mundo pelas janelas do topo. Contam que ergueram as torres para saber se alguém chegaria até eles, e que, século após século, ninguém chegou.',
  '"O tesouro é seu", diz a mais velha. "Viver entre nós, acima de tudo."',
  '{principal} olha para trás. O grupo traz a cinza, o gelo e o sangue de cem andares. Lá embaixo, a cidade acende as primeiras lanternas.',
  '{principal} agradece e recusa. Quem chegou ao topo não precisa morar no céu. O grupo desce de volta à cidade que cresceu ao pé da torre.',
  'A torre continua de pé. E os deuses, pela primeira vez, ficam olhando para baixo, à espera do próximo grupo.',
];

/** Tela da primeira conquista: a história e o grupo como chegou ao topo. */
export function Vitoria({ jogo, cena }: { jogo: EstadoJogo; cena: EstadoIncursao }) {
  const grupo = cena.grupo.map((m) => m.personagem);
  const principal = grupo.find((p) => p.id === jogo.idPrincipal)?.nome ?? grupo[0]?.nome ?? '';
  const ouro = jogo.inventario.ouro + cena.inventario.ouro;
  const pecas = jogo.pecas.length + cena.pecas.length;
  // A folha põe o foco no botão do fim; a leitura começa pelo texto.
  const inicio = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const quadro = requestAnimationFrame(() => inicio.current?.focus());
    return () => cancelAnimationFrame(quadro);
  }, []);
  return (
    <>
      <div className="historia" ref={inicio} tabIndex={-1}>
        {HISTORIA.map((t) => (
          <p key={t}>{t.replaceAll('{principal}', principal)}</p>
        ))}
      </div>
      <h3>O grupo que chegou ao topo</h3>
      <ul className="lista">
        {grupo.map((p) => (
          <li key={p.id}>
            <Carta p={p} />
          </li>
        ))}
      </ul>
      <p>
        {ouro} de ouro, {pecas} {pecas === 1 ? 'peça guardada' : 'peças guardadas'} e{' '}
        {jogo.reserva.length === 1 ? '1 morador' : `${jogo.reserva.length} moradores`} na casa.
      </p>
    </>
  );
}
