import { comprarItem, precoDoItem } from '../engine/cidade';
import { ELIXIRES, LIMITE_POR_INCURSAO, LOJA } from '../engine/dados/balanceamento';
import type { Elixir, ItemDaLoja } from '../engine/types';
import type { PropsAba } from './Cidade';
import { NOME_ITEM, efeitoDoItem } from './descricoes';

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
                <span className="suave">{efeitoDoItem(item)}</span>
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
      <Achados jogo={jogo} />
    </section>
  );
}

/** Não se vendem: só se acham nos baús. Os guardados vão para a mochila ao entrar na torre. */
function Achados({ jogo }: Pick<PropsAba, 'jogo'>) {
  const achados: ('pocao_mista' | Elixir)[] = ['pocao_mista', ...(Object.keys(ELIXIRES) as Elixir[])];
  const guardados = achados.filter((i) => jogo.inventario[i] > 0);
  return (
    <>
      <h2>Achados guardados</h2>
      <p className="suave">Não estão à venda: só se acham nos baús da torre.</p>
      {guardados.length === 0 ? (
        <p>Nenhum por enquanto.</p>
      ) : (
        <ul className="habilidades">
          {guardados.map((item) => (
            <li key={item}>
              <span>
                <strong>{NOME_ITEM[item]}</strong>
                <span className="suave">{efeitoDoItem(item)}</span>
                <span className="estoque">
                  Você tem {jogo.inventario[item]} e leva até {LIMITE_POR_INCURSAO[item]}.
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
