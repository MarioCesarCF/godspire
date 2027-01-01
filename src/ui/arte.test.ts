import { describe, expect, it } from 'vitest';
import { AVANCADAS } from '../engine/dados/avancadas';
import { ARMADILHAS, INVENTARIO_VAZIO } from '../engine/dados/balanceamento';
import { NOMES_PECA } from '../engine/dados/equipamento';
import { BIOMAS } from '../engine/dados/biomas';
import { CLASSES, RETRATOS_POR_CLASSE } from '../engine/dados/classes';
import { INIMIGOS } from '../engine/dados/inimigos';
import { RELIQUIAS } from '../engine/dados/reliquias';
import { desenho, nomeDeArquivo, temDesenho, variacoes } from './arte';
import { ENFEITES } from './enfeites';
import { temModelo } from './modelos';
import { arquivoDaPeca } from './Pecas';
import { desenhosDoHeroi } from './Retrato';
import { peca } from '../engine/cenario-teste';
import { CRIATURAS } from '../engine/dados/criaturas';
import type { ClasseId, CriaturaId, Elemento } from '../engine/types';
import { desenhoDaCriatura } from './Retrato';
import { CENA } from './TelaDeViagem';

describe('desenhos', () => {
  it('toda classe tem todas as aparências', () => {
    for (const classe of [...Object.keys(CLASSES), ...Object.keys(AVANCADAS)]) {
      for (let i = 0; i < RETRATOS_POR_CLASSE; i++) expect(desenho(`herois/${classe}${i}`)).toBeTruthy();
    }
  });

  it('todo inimigo tem desenho', () => {
    for (const chave of Object.keys(INIMIGOS)) expect(desenho(`inimigos/${chave}`)).toBeTruthy();
  });

  it('toda criatura invocada tem desenho, e as que também são inimigas não repetem o dele', () => {
    for (const id of Object.keys(CRIATURAS) as CriaturaId[]) expect(desenhoDaCriatura(id)).toBeTruthy();
    for (const id of ['lobo', 'urso'] as const) expect(desenhoDaCriatura(id)).not.toBe(desenho(`inimigos/${id}`));
    expect(desenhoDaCriatura('espirito_do_bosque')).not.toBe(desenho('inimigos/driade'));
  });

  it('todo bioma tem enfeites, e todo enfeite tem desenho ou modelo', () => {
    for (const { id } of BIOMAS) {
      const lugares = Object.values(ENFEITES[id] ?? {});
      expect(lugares).toHaveLength(5);
      for (const nome of lugares.flatMap((l) => Object.keys(l))) {
        expect(temDesenho(`enfeites/${nome}`) || temModelo('parede', nome), nome).toBe(true);
      }
    }
  });

  it('todo golpe e todo efeito da luta tem desenho', () => {
    const elementos: Record<Elemento, true> = { fogo: true, gelo: true, raio: true, luz: true, veneno: true };
    for (const nome of ['corte', 'flecha', 'arcano', ...Object.keys(elementos)]) expect(desenho(`golpes/${nome}`)).toBeTruthy();
    for (const nome of ['sobe', 'desce', 'ferida', 'preso', 'veneno', 'gelo']) expect(desenho(`efeitos/${nome}`)).toBeTruthy();
  });

  it('toda armadilha tem botão nos três estados', () => {
    for (const nome of [...Object.keys(ARMADILHAS), 'acionado', 'quebrado']) expect(desenho(`objetos/botao_${nome}`)).toBeTruthy();
    for (const nome of ['espinhos', 'espinhos_do_chao', 'pedra_do_teto']) expect(desenho(`objetos/${nome}`)).toBeTruthy();
  });

  it('todo item da mochila tem ícone', () => {
    for (const item of Object.keys(INVENTARIO_VAZIO).filter((k) => k !== 'ouro')) {
      expect(desenho(`itens/${item}`)).toBeTruthy();
    }
  });

  it('toda relíquia tem ícone, e o baú dela é outro', () => {
    for (const id of Object.keys(RELIQUIAS)) expect(desenho(`reliquias/${id}`)).toBeTruthy();
    expect(desenho('objetos/reliquia')).not.toBe(desenho('objetos/bau'));
  });

  it('todo nome de peça tem ícone', () => {
    for (const nome of Object.values(NOMES_PECA).flat()) expect(desenho(arquivoDaPeca({ nome }))).toBeTruthy();
  });

  it('toda peça aparece no boneco, e todo boneco se monta em partes', () => {
    for (const nome of [...NOMES_PECA.arma_fisica, ...NOMES_PECA.arma_magica]) {
      expect(desenho(`armas/${nomeDeArquivo(nome)}`)).toBeTruthy();
    }
    for (const nome of [...NOMES_PECA.armadura_fisica, ...NOMES_PECA.armadura_magica]) {
      expect(desenho(`armaduras/${nomeDeArquivo(nome)}`)).toBeTruthy();
    }
    const arma = peca({ tipo: 'arma_fisica', nome: 'Espada' });
    const armadura = peca({ tipo: 'armadura_fisica', nome: 'Cota de malha' });
    for (const classe of [...Object.keys(CLASSES), ...Object.keys(AVANCADAS)] as ClasseId[]) {
      for (let retrato = 0; retrato < RETRATOS_POR_CLASSE; retrato++) {
        // O Bardo não tem arma na mão direita: sem uma equipada, fica sem essa parte.
        expect(desenhosDoHeroi({ classe, retrato, armadura }).length).toBeGreaterThanOrEqual(3);
        expect(desenhosDoHeroi({ classe, retrato, arma })).toHaveLength(4);
      }
    }
  });

  it('o aviso de nível tem letreiro', () => {
    expect(desenho('letreiros/novo_nivel')).toBeTruthy();
  });

    it('toda viagem tem cena', () => {
    for (const cena of Object.values(CENA)) expect(desenho(cena)).toBeTruthy();
  });

    it('todo bioma tem chão, parede e teto', () => {
    for (const { id } of BIOMAS) {
      for (const tipo of ['chao', 'parede', 'teto']) expect(variacoes(`cenario/${id}/${tipo}`)).toHaveLength(4);
    }
  });
});
