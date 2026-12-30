/** Desenhos gerados por scripts/montar-arte.py. */
const ARQUIVOS = import.meta.glob<string>('./arte/**/*.png', { eager: true, import: 'default' });

/** Endereço do desenho (`herois/mago0`). */
export function desenho(nome: string): string {
  const endereco = ARQUIVOS[`./arte/${nome}.png`];
  if (!endereco) throw new Error(`Desenho inexistente: ${nome}`);
  return endereco;
}

export const temDesenho = (nome: string): boolean => `./arte/${nome}.png` in ARQUIVOS;

/** Nome de peça como nome de arquivo: "Cota de malha" → `cota_de_malha`. */
export const nomeDeArquivo = (nome: string): string =>
  nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replaceAll(' ', '_');

/** Variações de um mesmo piso ou parede, para o chão não parecer carimbado. */
export const variacoes = (nome: string): string[] =>
  [0, 1, 2, 3].map((i) => desenho(`${nome}${i}`));
