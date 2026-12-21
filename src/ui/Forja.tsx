import { useState } from 'react';
import { encantarPeca, melhorarPeca, venderPeca } from '../engine/cidade';
import { ENCANTAMENTO } from '../engine/dados/balanceamento';
import {
  atributosDaPeca,
  encantamentoLiberado,
  precoDaMelhoria,
  precoDeEncantar,
  precoDeVenda,
} from '../engine/equipamento';
import type { Peca } from '../engine/types';
import type { PropsAba } from './Cidade';
import { descreverEncantamento, listarAtributos, nomeDaPeca } from './descricoes';
import { Folha } from './Folha';
import { FichaPeca, GradeDePecas, ordenarPecas } from './Pecas';

/** Vender estas sem querer dói: a tela confirma antes. */
const valiosa = (p: Peca): boolean =>
  p.melhoria > 0 || p.encantamento !== null || p.raridade === 'epico' || p.raridade === 'lendario';

export function Forja({ jogo, aoMudar }: PropsAba) {
  const [vendendo, setVendendo] = useState<Peca | null>(null);
  const [refazendo, setRefazendo] = useState<Peca | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const liberado = encantamentoLiberado(jogo.recorde);
  const emUso = [...jogo.grupo, ...jogo.reserva].flatMap((p) =>
    [p.arma, p.armadura].flatMap((peca) => (peca ? [{ peca, dono: p.nome }] : [])),
  );

  const vender = (peca: Peca): void => {
    setVendendo(null);
    aoMudar(venderPeca(jogo, peca.id), `Vendeu ${nomeDaPeca(peca)} por ${precoDeVenda(peca)} de ouro.`);
  };

  const encantar = (peca: Peca): void => {
    setRefazendo(null);
    const novo = encantarPeca(jogo, peca.id);
    const nova = [...novo.pecas, ...novo.grupo.flatMap((p) => [p.arma, p.armadura]), ...novo.reserva.flatMap((p) => [p.arma, p.armadura])].find(
      (x) => x?.id === peca.id,
    );
    aoMudar(novo, nova?.encantamento ? `Encantou ${nomeDaPeca(peca)}: ${descreverEncantamento(nova.encantamento)}.` : undefined);
  };

  /** O que se faz com a peça tocada na grade. */
  const detalhe = (peca: Peca, dono?: string) => {
    const preco = precoDaMelhoria(peca);
    return (
      <div className="detalhe-item">
        <FichaPeca peca={peca}>
          {dono && <span className="suave">Com {dono}</span>}
          {preco !== null && (
            <span className="suave">
              Na próxima melhoria: {listarAtributos(atributosDaPeca({ ...peca, melhoria: peca.melhoria + 1 }))}
            </span>
          )}
        </FichaPeca>
        <span className="acoes">
          {preco === null ? (
            <span className="novidade">No máximo</span>
          ) : (
            <button
              className="comprar"
              disabled={jogo.inventario.ouro < preco}
              aria-label={`Melhorar ${nomeDaPeca(peca)} por ${preco} de ouro`}
              onClick={() => aoMudar(melhorarPeca(jogo, peca.id))}
            >
              Melhorar por {preco}
            </button>
          )}
          {liberado && (
            <button
              className="comprar"
              disabled={jogo.inventario.ouro < precoDeEncantar(peca)}
              aria-label={`${peca.encantamento ? 'Encantar de novo' : 'Encantar'} ${nomeDaPeca(peca)} por ${precoDeEncantar(peca)} de ouro`}
              onClick={() => (peca.encantamento ? setRefazendo(peca) : encantar(peca))}
            >
              {peca.encantamento ? 'Encantar de novo' : 'Encantar'} por {precoDeEncantar(peca)}
            </button>
          )}
          {!dono && (
            <button
              aria-label={`Vender ${nomeDaPeca(peca)} por ${precoDeVenda(peca)} de ouro`}
              onClick={() => (valiosa(peca) ? setVendendo(peca) : vender(peca))}
            >
              Vender por {precoDeVenda(peca)}
            </button>
          )}
        </span>
      </div>
    );
  };
  const guardadas = ordenarPecas(jogo.pecas);
  const tocadaGuardada = guardadas.find((x) => x.id === escolhida);
  const tocadaEmUso = emUso.find((x) => x.peca.id === escolhida);

  if (emUso.length + jogo.pecas.length === 0) {
    return (
      <p>
        Nenhuma peça ainda. Armas e armaduras saem dos baús da torre, e o grande chefe do andar 10
        sempre deixa uma boa.
      </p>
    );
  }
  return (
    <>
      {!liberado && (
        <p className="suave">
          Encantar peças: a partir do andar {ENCANTAMENTO.andarMinimo}. Seu recorde é o {jogo.recorde}.
        </p>
      )}
      <section>
        <h2>Guardadas</h2>
        {guardadas.length > 0 ? (
          <>
            <GradeDePecas pecas={guardadas} escolhida={escolhida} aoEscolher={setEscolhida} />
            {tocadaGuardada && detalhe(tocadaGuardada)}
          </>
        ) : (
          <p className="suave">Nenhuma. Para vender uma peça em uso, tire-a antes na aba Grupo.</p>
        )}
      </section>
      {emUso.length > 0 && (
        <section>
          <h2>Em uso</h2>
          <GradeDePecas pecas={emUso.map((x) => x.peca)} escolhida={escolhida} aoEscolher={setEscolhida} />
          {tocadaEmUso && detalhe(tocadaEmUso.peca, tocadaEmUso.dono)}
        </section>
      )}
      {refazendo?.encantamento && (
        <Folha titulo={`Encantar ${nomeDaPeca(refazendo)} de novo?`} aoFechar={() => setRefazendo(null)}>
          <FichaPeca peca={refazendo} />
          <p>
            O novo encantamento é sorteado e substitui {descreverEncantamento(refazendo.encantamento)}, sem volta.
            Custa {precoDeEncantar(refazendo)} de ouro.
          </p>
          <div className="controles">
            <button onClick={() => setRefazendo(null)}>Manter</button>
            <button className="perigo" onClick={() => encantar(refazendo)}>
              Encantar de novo
            </button>
          </div>
        </Folha>
      )}
      {vendendo && (
        <Folha titulo={`Vender ${nomeDaPeca(vendendo)}?`} aoFechar={() => setVendendo(null)}>
          <FichaPeca peca={vendendo} />
          <p>
            A venda rende {precoDeVenda(vendendo)} de ouro e não tem volta.
            {(vendendo.melhoria > 0 || vendendo.encantamento) && ' O que foi gasto em melhorias e encantamento não é devolvido.'}
          </p>
          <div className="controles">
            <button onClick={() => setVendendo(null)}>Ficar com ela</button>
            <button className="perigo" onClick={() => vender(vendendo)}>
              Vender
            </button>
          </div>
        </Folha>
      )}
    </>
  );
}
