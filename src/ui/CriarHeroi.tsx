import { useState } from 'react';
import { CLASSES, RETRATOS_POR_CLASSE } from '../engine/dados/classes';
import type { NovoHeroi } from '../engine/jogo';
import type { ClasseId, Visao } from '../engine/types';
import { Moldura } from './Carta';
import { RESUMO_CLASSE } from './descricoes';
import { Instalar } from './Instalar';
import { Retrato } from './Retrato';

/** A visão de cima está guardada: o código dela segue no projeto. Para oferecer de novo, basta `ligada: true`. */
const TODAS_AS_VISOES: { id: Visao; nome: string; resumo: string; ligada: boolean }[] = [
  { id: 'primeira_pessoa', nome: 'Primeira pessoa', resumo: 'Você vê a torre pelos olhos do grupo, com um minimapa.', ligada: true },
  { id: 'de_cima', nome: 'De cima', resumo: 'Você vê o andar do alto, com o seu herói no meio.', ligada: false },
];
const VISOES = TODAS_AS_VISOES.filter((v) => v.ligada);

const IDS = Object.keys(CLASSES) as ClasseId[];

export function CriarHeroi({ aoCriar }: { aoCriar: (heroi: NovoHeroi, visao: Visao) => void }) {
  const [classe, setClasse] = useState<ClasseId>('guerreiro');
  const [retrato, setRetrato] = useState(0);
  const [nome, setNome] = useState('');
  const [visao, setVisao] = useState<Visao>('primeira_pessoa');

  return (
    <main className="tela criar">
      <header>
        <h1 className="titulo-jogo">Godspire</h1>
        <p>
          Os deuses ergueram uma torre de cem andares. Quem chegar ao topo ganha o direito de viver
          entre eles.
        </p>
      </header>
      {/* No iPhone, instalar depois de começar perderia o jogo: a oferta vem antes. */}
      <Instalar />
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (nome.trim()) aoCriar({ nome, classe, retrato }, visao);
        }}
      >
        <div className="criar-retrato">
          <Moldura raridade="epico">
            <Retrato p={{ classe, retrato }} />
          </Moldura>
        </div>

        <fieldset>
          <legend>Classe</legend>
          <div className="opcoes">
            {IDS.map((id) => (
              <label key={id} className="opcao">
                <input type="radio" name="classe" checked={classe === id} onChange={() => setClasse(id)} />
                <span>{CLASSES[id].nome}</span>
              </label>
            ))}
          </div>
          <p className="suave">{RESUMO_CLASSE[classe]}</p>
        </fieldset>

        <fieldset>
          <legend>Aparência</legend>
          <div className="opcoes rostos">
            {Array.from({ length: RETRATOS_POR_CLASSE }, (_, i) => (
              <label key={i} className="opcao">
                <input
                  type="radio"
                  name="retrato"
                  aria-label={`Aparência ${i + 1}`}
                  checked={retrato === i}
                  onChange={() => setRetrato(i)}
                />
                <Retrato p={{ classe, retrato: i }} />
              </label>
            ))}
          </div>
        </fieldset>

        {VISOES.length > 1 && (
          <fieldset>
            <legend>Visão da torre</legend>
            <div className="opcoes visoes">
              {VISOES.map((v) => (
                <label key={v.id} className="opcao">
                  <input type="radio" name="visao" checked={visao === v.id} onChange={() => setVisao(v.id)} />
                  <span>{v.nome}</span>
                </label>
              ))}
            </div>
            <p className="suave">{VISOES.find((v) => v.id === visao)?.resumo} Só dá para mudar começando outro jogo.</p>
          </fieldset>
        )}

        <label className="campo">
          Nome
          <input
            value={nome}
            onChange={(ev) => setNome(ev.target.value)}
            maxLength={16}
            autoComplete="off"
            required
          />
        </label>
        <button className="principal">Começar a jornada</button>
      </form>
    </main>
  );
}
