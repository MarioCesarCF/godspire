import { useState } from 'react';
import { comprarItem, precoDoItem } from '../engine/cidade';
import { ELIXIRES, LIMITE_POR_INCURSAO, LOJA } from '../engine/dados/balanceamento';
import type { Elixir, Item, ItemDaLoja } from '../engine/types';
import { desenho } from './arte';
import type { PropsAba } from './Cidade';
import { NOME_ITEM, efeitoDoItem } from './descricoes';

const A_VENDA = Object.keys(LOJA) as ItemDaLoja[];

/** Na mesma grade da mochila da torre: ícone e quantidade; o escolhido mostra o efeito e o botão de comprar. */
export function Loja({ jogo, aoMudar }: PropsAba) {
  const [escolhido, setEscolhido] = useState<ItemDaLoja>('pocao_vida');
  const preco = precoDoItem(escolhido, jogo.recorde);
  return (
    <section aria-label="Itens à venda">
      <p className="suave">
        O que passar do limite da mochila fica guardado na cidade. Os preços sobem junto com o seu
        andar mais alto.
      </p>
      <ul className="itens">
        {A_VENDA.map((item) => (
          <li key={item}>
            <IconeDoItem
              item={item}
              quantidade={jogo.inventario[item]}
              escolhido={escolhido === item}
              aoEscolher={() => setEscolhido(item)}
            />
            <span className="preco">{precoDoItem(item, jogo.recorde)}</span>
          </li>
        ))}
      </ul>
      <div className="detalhe-item" aria-live="polite">
        <Detalhe item={escolhido} quantidade={jogo.inventario[escolhido]} />
        <button
          className="comprar"
          disabled={jogo.inventario.ouro < preco}
          aria-label={`Comprar ${NOME_ITEM[escolhido]} por ${preco} de ouro`}
          onClick={() => aoMudar(comprarItem(jogo, escolhido))}
        >
          Comprar por {preco}
        </button>
      </div>
      <Achados jogo={jogo} />
    </section>
  );
}

function IconeDoItem(props: { item: Item; quantidade: number; escolhido: boolean; aoEscolher: () => void }) {
  const { item, quantidade, escolhido, aoEscolher } = props;
  return (
    <button
      className="item"
      aria-pressed={escolhido}
      aria-label={`${NOME_ITEM[item]}: você tem ${quantidade}`}
      onClick={aoEscolher}
    >
      <img className="pixel" src={desenho(`itens/${item}`)} alt="" />
      <span className="quantidade">{quantidade}</span>
    </button>
  );
}

function Detalhe({ item, quantidade }: { item: Item; quantidade: number }) {
  return (
    <>
      <h3>
        {NOME_ITEM[item]} <span className="suave">({quantidade})</span>
      </h3>
      <p className="suave">{efeitoDoItem(item)}</p>
      <p className="estoque">Leva até {LIMITE_POR_INCURSAO[item]} para a torre.</p>
    </>
  );
}

/** Não se vendem: só se acham nos baús. Os guardados vão para a mochila ao entrar na torre. */
function Achados({ jogo }: Pick<PropsAba, 'jogo'>) {
  const achados: ('pocao_mista' | Elixir)[] = ['pocao_mista', ...(Object.keys(ELIXIRES) as Elixir[])];
  const guardados: Item[] = achados.filter((i) => jogo.inventario[i] > 0);
  const [escolhido, setEscolhido] = useState<Item | null>(null);
  // Gastou o último na torre: o detalhe fecha sozinho.
  const aberto = escolhido && guardados.includes(escolhido) ? escolhido : null;
  return (
    <>
      <h2>Achados guardados</h2>
      <p className="suave">Não estão à venda: só se acham nos baús da torre.</p>
      {guardados.length === 0 ? (
        <p>Nenhum por enquanto.</p>
      ) : (
        <ul className="itens">
          {guardados.map((item) => (
            <li key={item}>
              <IconeDoItem
                item={item}
                quantidade={jogo.inventario[item]}
                escolhido={aberto === item}
                aoEscolher={() => setEscolhido(aberto === item ? null : item)}
              />
            </li>
          ))}
        </ul>
      )}
      {aberto && (
        <div className="detalhe-item" aria-live="polite">
          <Detalhe item={aberto} quantidade={jogo.inventario[aberto]} />
        </div>
      )}
    </>
  );
}
