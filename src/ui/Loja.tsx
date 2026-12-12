import { comprarItem, precoDoItem } from '../engine/cidade';
import { ELIXIRES, EXPLORACAO, LIMITE_POR_INCURSAO, LOJA, PERGAMINHOS_MINIMOS } from '../engine/dados/balanceamento';
import type { Elixir, ItemDaLoja } from '../engine/types';
import type { PropsAba } from './Cidade';
import { NOME_ITEM, efeitoDoElixir } from './descricoes';

const pct = (x: number): string => `${Math.round(x * 100)}%`;

const EFEITO: Record<ItemDaLoja, string> = {
  pocao_vida: `Devolve ${pct(EXPLORACAO.pocaoVida)} da vida de alguém de pé.`,
  pocao_reviver: `Levanta quem caiu, com ${pct(EXPLORACAO.pocaoReviver)} da vida.`,
  pergaminho_retorno: `Tira o grupo da torre na hora. Toda incursão já começa com ${PERGAMINHOS_MINIMOS}, de graça.`,
};

export function Loja({ jogo, aoMudar }: PropsAba) {
  return (
    <section aria-label="Itens à venda">
      <p className="suave">
        O que passar do limite da mochila fica guardado na cidade. Os preços sobem junto com o seu
        andar mais alto.
      </p>
      <ul className="habilidades">
        {(Object.keys(LOJA) as ItemDaLoja[]).map((item) => {
          const preco = precoDoItem(item, jogo.recorde);
          return (
            <li key={item}>
              <span>
                <strong>{NOME_ITEM[item]}</strong>
                <span className="suave">{EFEITO[item]}</span>
                <span className="estoque">
                  Você tem {jogo.inventario[item]} e leva até {LIMITE_POR_INCURSAO[item]}.
                </span>
              </span>
              <button
                className="comprar"
                disabled={jogo.inventario.ouro < preco}
                aria-label={`Comprar ${NOME_ITEM[item]} por ${preco} de ouro`}
                onClick={() => aoMudar(comprarItem(jogo, item))}
              >
                Comprar por {preco}
              </button>
            </li>
          );
        })}
      </ul>
      <Elixires jogo={jogo} />
    </section>
  );
}

/** Não se vendem: só se acham nos baús. Os guardados vão para a mochila ao entrar na torre. */
function Elixires({ jogo }: Pick<PropsAba, 'jogo'>) {
  const guardados = (Object.keys(ELIXIRES) as Elixir[]).filter((e) => jogo.inventario[e] > 0);
  return (
    <>
      <h2>Elixires guardados</h2>
      <p className="suave">Não estão à venda: só se acham nos baús da torre.</p>
      {guardados.length === 0 ? (
        <p>Nenhum por enquanto.</p>
      ) : (
        <ul className="habilidades">
          {guardados.map((elixir) => (
            <li key={elixir}>
              <span>
                <strong>{NOME_ITEM[elixir]}</strong>
                <span className="suave">{efeitoDoElixir(elixir)}</span>
                <span className="estoque">
                  Você tem {jogo.inventario[elixir]} e leva até {LIMITE_POR_INCURSAO[elixir]}.
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
