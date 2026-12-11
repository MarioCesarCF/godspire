"""Monta os ícones do jogo em public/: um herói do próprio jogo na porta da torre.

Só precisa rodar quando o desenho muda. Exige Python com Pillow.
    python scripts/montar-icone.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
HEROI = RAIZ / 'src' / 'ui' / 'arte' / 'herois' / 'guerreiro1.png'
SAIDA = RAIZ / 'public'
LADO = 48
CONTORNO = '#120d22'
LUZ = ('#b8531a', '#e07c24', '#f5a83a', '#ffd067', '#ffeaa6')
DEGRAUS = (('#a5582a', '#f0b060'), ('#8a4423', '#cf8040'), ('#6d331c', '#a5582a'))


def cena(folga):
    """A porta ocupa 48 x 48 pontos; `folga` é a parede a mais em cada lado."""
    n = LADO + 2 * folga
    im = Image.new('RGBA', (n, n), '#1a1430')
    d = ImageDraw.Draw(im)
    for linha, y in enumerate(range(folga % 6 - 6, n, 6)):
        for x in range(-12, n, 12):
            e = x + 6 * (linha % 2)
            d.rectangle((e, y, e + 10, y + 4), fill='#463d69' if (x // 12 + linha * 2) % 5 == 0 else '#3a3358')
            d.line((e, y, e + 10, y), fill='#564c7d')

    f, chao = folga, n - 1
    d.pieslice((f + 5, f + 3, f + 42, f + 44), 180, 360, fill=CONTORNO)
    d.rectangle((f + 5, f + 23, f + 42, chao), fill=CONTORNO)
    for k, cor in enumerate(LUZ):
        m = 8 + k * 2
        d.pieslice((f + m, f + 6 + k * 2, f + 47 - m, f + 42), 180, 360, fill=cor)
        d.rectangle((f + m, f + 23, f + 47 - m, chao), fill=cor)
    for k, y in enumerate(range(f + 39, n, 3)):
        frente, quina = DEGRAUS[min(k, len(DEGRAUS) - 1)]
        d.rectangle((f + 8, y, f + 39, y + 2), fill=frente)
        d.line((f + 8, y, f + 39, y), fill=quina)

    heroi = Image.open(HEROI).convert('RGBA')
    heroi = heroi.crop(heroi.getbbox())
    x, y = f + (LADO - heroi.width) // 2, f + 46 - heroi.height
    sombra = Image.new('RGBA', heroi.size, CONTORNO)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        im.paste(sombra, (x + dx, y + dy), heroi)
    im.paste(heroi, (x, y), heroi)
    return im.convert('RGB')


def salvar(im, nome, tamanho):
    """Amplia por um número inteiro e apara a sobra: os pontos ficam todos do mesmo tamanho."""
    vezes = -(-tamanho // im.width)
    grande = im.resize((im.width * vezes,) * 2, Image.NEAREST)
    sobra = (grande.width - tamanho) // 2
    grande.crop((sobra, sobra, sobra + tamanho, sobra + tamanho)).save(SAIDA / f'{nome}.png', optimize=True)


if __name__ == '__main__':
    for tamanho in (48, 180, 192, 512):
        salvar(cena(0), f'icone-{tamanho}', tamanho)
    # O Android recorta em círculo: a folga deixa o herói inteiro dentro dele.
    salvar(cena(8), 'icone-mascara-512', 512)
