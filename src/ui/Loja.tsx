import { comprarItem, precoDoItem } from '../engine/cidade';
import { EXPLORACAO, LIMITE_POR_INCURSAO, PERGAMINHOS_MINIMOS } from '../engine/dados/balanceamento';
import type { Item } from '../engine/types';
import type { PropsAba } from './Cidade';
import { NOME_ITEM } from './descricoes';

const pct = (x: number): string => `${Math.round(x * 100)}%`;

const EFEITO: Record<Item, string> = {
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
        {(Object.keys(NOME_ITEM) as Item[]).map((item) => {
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
    </section>
  );
}
