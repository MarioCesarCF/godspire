"""Monta os sons e as músicas do jogo em src/ui/som a partir de arquivos CC0 do OpenGameArt.

Só precisa rodar quando uma receita daqui muda. Exige Python com numpy e imageio-ffmpeg, e uma pasta
com os arquivos abaixo, todos de https://opengameart.org/content/<página>, os .zip sem subpastas:
    80-cc0-rpg-sfx (rubberduck)            -> rpg80/
    rpg-sound-pack (artisticdude)          -> pack/
    medieval-the-old-tower-inn, medieval-the-bards-tale, medieval-minstrel-dance, medieval-kings-feast,
    medieval-market-day, medieval-battle, medieval-victory-theme (RandomMind),
    battle-theme-a (cynicmusic), dungeon-ambience (yd)  -> musica/
    fantozzis-footsteps-grasssand-stone (Fantozzi), só os .ogg -> passos/
    python scripts/montar-som.py <pasta>
Os sons de andar em primeira pessoa, os de cura e bênção e a música da caçada dispensam o pacote:
    python scripts/montar-som.py --derivados
"""
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np

PACOTE = Path(sys.argv[1])
SAIDA = Path(__file__).resolve().parent.parent / 'src' / 'ui' / 'som'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
TAXA = 44100


def abrir(nome, andamento=1):
    return ler(PACOTE / nome, andamento)


def ler(caminho, andamento=1):
    """`andamento` acelera sem afinar mais agudo."""
    filtro = ['-af', f'atempo={andamento}'] if andamento != 1 else []
    r = subprocess.run([FFMPEG, '-v', 'error', '-i', str(caminho), *filtro, '-ac', '1', '-ar', str(TAXA), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def aparar(x, limite=0.02):
    """Tira o silêncio do começo e do fim: o som responde na hora."""
    alto = np.where(np.abs(x) > np.abs(x).max() * limite)[0]
    return x[alto[0] : alto[-1] + 1]


def sumir(x, segundos):
    n = min(len(x), int(segundos * TAXA))
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n)
    return x


def nivelar(x, forca, teto=0.8):
    """Volume médio (RMS) do trecho audível em `forca`, sem passar do teto de pico."""
    audivel = x[np.abs(x) > np.abs(x).max() * 0.05]
    ganho = forca / np.sqrt((audivel**2).mean())
    return x * min(ganho, teto / np.abs(x).max())


def misturar(*camadas):
    """Cada camada é (som, atraso em s, volume)."""
    prontas = [(nivelar(aparar(s), 0.2), int(a * TAXA), v) for s, a, v in camadas]
    saida = np.zeros(max(len(s) + a for s, a, _ in prontas))
    for s, a, v in prontas:
        saida[a : a + len(s)] += s * v
    return saida


def nota(freq, duracao, queda):
    t = np.arange(int(duracao * TAXA)) / TAXA
    som = sum(np.sin(2 * np.pi * freq * h * t) * v * np.exp(-t * queda * h**0.5) for h, v in ((1, 1), (2, 0.4), (3, 0.2), (4.02, 0.1)))
    return som * np.minimum(1, t / 0.005)


def melodia(notas, intervalo, duracao, queda):
    saida = np.zeros(int((intervalo * len(notas) + duracao) * TAXA))
    for i, f in enumerate(notas):
        n, a = nota(f, duracao, queda), int(i * intervalo * TAXA)
        saida[a : a + len(n)] += n
    return saida


def emendar(x, segundos):
    """O fim se mistura com o começo: a repetição não tem corte."""
    n = int(segundos * TAXA)
    sobe = np.sqrt(np.linspace(0, 1, n))
    corpo = x[:-n].copy()
    corpo[:n] = corpo[:n] * sobe + x[-n:] * sobe[::-1]
    return corpo


def salvar(x, nome, taxa_kbps):
    destino = SAIDA / f'{nome}.mp3'
    destino.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(TAXA), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{taxa_kbps}k', '-map_metadata', '-1', str(destino)], input=x.astype(np.float32).tobytes(), check=True)


def efeitos():
    """Nome, som e volume médio. Os mais repetidos ficam mais baixos."""
    r, p = (lambda n: abrir(f'rpg80/{n}.ogg')), (lambda n: abrir(f'pack/{n}.wav'))
    return [
        ('toque', p('wood-small'), 0.05),
        ('moedas', r('item_coins_02'), 0.16),
        ('equipar', p('chainmail1'), 0.14),
        ('passos', misturar(*((abrir(f'passos/Fantozzi-Stone{n}.ogg'), i * 0.3, 1 - i * 0.15) for i, n in enumerate(('L1', 'R1', 'L2', 'R2', 'L3')))), 0.13),
        ('alerta', r('creature_monster_03'), 0.13),
        ('porta_secreta', misturar((r('stones_03'), 0, 1), (r('item_stone_01'), 0.35, 0.8)), 0.16),
        ('bau', misturar((r('lock_01'), 0, 1), (p('door')[: int(0.5 * TAXA)], 0.08, 0.35), (r('item_coins_03'), 0.45, 1)), 0.17),
        ('peca', misturar((p('metal-ringing'), 0, 0.8), (r('item_gem_04'), 0.15, 0.8)), 0.14),
        ('armadilha', misturar((r('metal_01'), 0, 1), (r('blade_01'), 0.28, 1), (r('creature_hurt_01'), 0.38, 0.7)), 0.2),
        ('desarme', misturar((r('lock_03'), 0, 1), (p('metal-small1'), 0.2, 0.7)), 0.14),
        ('pocao', misturar((p('bottle'), 0, 1), (p('bubble'), 0.3, 0.8)), 0.14),
        # Cantiga de ninar: desce devagar até o Sol grave, enquanto o grupo dorme.
        ('descanso', melodia([392, 329.6, 293.7, 329.6, 392, 293.7, 246.9, 196], 0.27, 1.1, 2.4), 0.1),
        ('pergaminho', sumir(p('spell')[: int(2 * TAXA)], 1), 0.12),
        ('chave', misturar((r('item_misc_01'), 0, 0.8), (melodia([784, 1174.7], 0.12, 0.9, 5), 0.2, 0.6)), 0.14),
        ('nivel', melodia([523.3, 659.3, 784, 1046.5], 0.11, 1.1, 4), 0.12),
        *((f'golpe{i}', misturar((r(f'blade_0{i + 1}'), 0, 1), (r('wood_05'), 0.01, 0.7)), 0.14) for i in range(3)),
        ('critico', misturar((r('metal_02'), 0, 0.9), (r('blade_01'), 0.03, 1), (r('wood_05'), 0.03, 1)), 0.19),
        *((f'ataque{i}', p(n), 0.08) for i, n in enumerate(('swing', 'swing2'))),
        ('esquiva', p('swing3'), 0.1),
        ('magia', r('spell_02'), 0.1),
        ('impacto', r('spell_01'), 0.13),
        ('fogo', r('spell_fire_06'), 0.15),
        ('veneno', p('bubble2'), 0.11),
        ('queda', r('creature_die_01'), 0.14),
        ('vitoria', sumir(abrir('musica/victory_0.mp3', 1.5)[: int(4.5 * TAXA)], 0.6), 0.06),
        ('derrota', melodia([220, 174.6, 146.8, 110], 0.45, 2.4, 1.6), 0.13),
    ]


def derivados():
    """As pisadas soltas da escada, o tranco na parede e o rosnado saem de `efeitos()`; a cura e a bênção, só de notas."""
    escada, monstro = ler(SAIDA / 'efeitos/passos.mp3'), ler(SAIDA / 'efeitos/alerta.mp3')
    pisadas = [escada[int(i * 0.3 * TAXA) : int((i * 0.3 + 0.27) * TAXA)] for i in range(4)]
    # O alerta mais lento e mais grave, com os agudos cortados: o bicho está perto, mas não à vista.
    grave = np.interp(np.arange(0, len(monstro), 0.68), np.arange(len(monstro)), monstro)
    abafado = np.convolve(grave, np.hanning(41) / np.hanning(41).sum(), 'same')
    t = np.arange(int(0.16 * TAXA)) / TAXA
    tranco = np.sin(2 * np.pi * (95 * t - 160 * t**2)) * np.exp(-t * 32) * np.minimum(1, t / 0.002)
    return [
        *((f'passo{i}', sumir(p, 0.06), 0.05) for i, p in enumerate(pisadas)),
        ('esbarrao', misturar((tranco, 0, 1), (sumir(pisadas[2], 0.1), 0, 0.35)), 0.11),
        ('rosnado', sumir(abafado, 0.15), 0.12),
        # Acorde maior que se abre devagar, sem batida: não se confunde com golpe nenhum.
        ('cura', harpejo([523.3, 659.3, 784, 1046.5], 0.07, 1.0), 0.08),
        ('bencao', harpejo([392, 587.3], 0.09, 0.7), 0.06),
    ]


def harpejo(notas, intervalo, duracao):
    """Notas macias, quase só o tom puro, que crescem antes de sumir."""
    t = np.arange(int(duracao * TAXA)) / TAXA
    saida = np.zeros(int((intervalo * len(notas) + duracao) * TAXA))
    for i, f in enumerate(notas):
        tom = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(4 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 1.003 * t)
        a = int(i * intervalo * TAXA)
        saida[a : a + len(t)] += tom * np.minimum(1, t / 0.06) * np.exp(-t * 3.2)
    return sumir(saida, 0.3)


def cacada():
    """A ambiência da torre mais grave, sob um tambor que não para: dois toques, como um coração, e um baixo que sobe meio tom."""
    torre = ler(SAIDA / 'musicas/torre.mp3')
    batida = 0.55  # segundos entre toques fortes
    compassos = 64
    total = int(compassos * batida * TAXA)
    fundo = nivelar(np.interp(np.arange(total) * 0.8, np.arange(len(torre)), torre), 0.2)
    t = np.arange(int(0.4 * TAXA)) / TAXA
    tambor = np.sin(2 * np.pi * (48 * t + 5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11) * np.minimum(1, t / 0.003)
    ritmo = np.zeros(total)

    def bater(quando, forca):
        a = int(quando * TAXA)
        n = min(len(tambor), total - a)
        ritmo[a : a + n] += tambor[:n] * forca

    for i in range(compassos):
        bater(i * batida, 1)
        bater(i * batida + batida * 0.3, 0.55)
        if i % 8 == 7:
            bater(i * batida + batida * 0.65, 0.8)
    # Ré e mi bemol, graves, em cordas que tremem.
    baixo = np.zeros(total)
    trecho = int(8 * batida * TAXA)
    s = np.arange(trecho) / TAXA
    contorno = np.minimum(1, np.minimum(s, s[::-1]) / 0.25)
    for i, f in enumerate([73.4, 73.4, 77.8, 73.4, 73.4, 77.8, 87.3, 77.8]):
        corda = sum(np.sin(2 * np.pi * f * h * s) / h for h in range(1, 7))
        baixo[i * trecho : i * trecho + trecho] = (corda * contorno * (0.75 + 0.25 * np.sin(2 * np.pi * s / batida * 4)))[: total - i * trecho]
    return fundo * 0.8 + nivelar(ritmo, 0.2) * 1.3 + nivelar(baixo, 0.2) * 0.45


def musicas():
    """Baixas, para ficar atrás dos efeitos."""
    masmorra = abrir('musica/dungeon002_0.ogg')
    return [
        *(
            (f'cidade{i}', abrir(f'musica/Loop_{n}.wav'), 0.055)
            for i, n in enumerate(('The_Old_Tower_Inn', 'The_Bards_Tale', 'Minstrel_Dance_0', 'Kings_Feast_0', 'Market_Day'))
        ),
        ('torre', emendar(masmorra[10 * TAXA : 120 * TAXA], 5), 0.045),
        ('luta', aparar(abrir('musica/battle_1.wav')), 0.06),
        ('chefe', aparar(abrir('musica/battleThemeA.mp3')), 0.06),
    ]


if __name__ == '__main__':
    if sys.argv[1] != '--derivados':
        for nome, som, forca in efeitos():
            salvar(nivelar(aparar(som), forca), f'efeitos/{nome}', 64)
        for nome, som, forca in musicas():
            salvar(nivelar(som, forca, 0.5), f'musicas/{nome}', 56)
    for nome, som, forca in derivados():
        salvar(nivelar(aparar(som), forca), f'efeitos/{nome}', 64)
    salvar(nivelar(cacada(), 0.07, 0.5), 'musicas/cacada', 56)
