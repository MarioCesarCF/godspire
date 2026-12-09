/** Semente nova a cada jogo e a cada incursão; daí em diante tudo é determinístico. */
export const sortearSemente = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
