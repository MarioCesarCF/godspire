import type { Atributos, Criatura, CriaturaId } from '../types';

const fracao = (f: Partial<Atributos>): Atributos => ({
  pv: 0,
  pm: 0,
  atq: 0,
  def: 0,
  atm: 0,
  defm: 0,
  agi: 0,
  per: 0,
  sor: 0,
  ...f,
});

/** Atributos em fração dos de quem invoca (ver `Criatura.fracao`); PM zero: as criaturas não gastam mana. */
export const CRIATURAS: Record<CriaturaId, Criatura> = {
  // Domador: a fera rápida do nível 20 e o urso do 80, que aguenta mais e protege o grupo.
  lobo: {
    nome: 'Lobo',
    fracao: fracao({ pv: 0.15, atq: 0.4, def: 0.5, defm: 0.4, agi: 1, sor: 0.5 }),
    frente: true,
    sequencia: ['mordida', 'mordida', 'dilacerar'],
  },
  urso: {
    nome: 'Urso',
    fracao: fracao({ pv: 0.25, atq: 0.5, def: 0.7, defm: 0.6, agi: 0.8, sor: 0.4 }),
    frente: true,
    sequencia: ['patada', 'patada', 'rugido'],
  },
  // Necromante: o esqueleto é frágil e barato de levantar de novo; o cavaleiro morto, um tanque.
  esqueleto: {
    nome: 'Esqueleto',
    fracao: fracao({ pv: 0.25, atq: 0.25, def: 0.7, defm: 0.4, agi: 0.8 }),
    frente: true,
    sequencia: ['ataque'],
  },
  cavaleiro_morto: {
    nome: 'Cavaleiro Morto',
    fracao: fracao({ pv: 0.4, atq: 0.35, def: 1, defm: 0.7, agi: 0.8 }),
    frente: true,
    sequencia: ['lamina_tumular', 'ataque'],
  },
  // Druida: fica atrás do grupo e cura um pouco a cada vez que age, com a Magia que tem.
  espirito_do_bosque: {
    nome: 'Espírito do Bosque',
    fracao: fracao({ pv: 0.8, atm: 1, def: 0.6, defm: 1, agi: 1 }),
    frente: false,
    sequencia: ['seiva'],
  },
};
