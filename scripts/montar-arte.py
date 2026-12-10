"""Monta os desenhos do jogo em src/ui/arte a partir dos tiles do Dungeon Crawl Stone Soup (CC0).

Só precisa rodar quando uma receita daqui muda. Exige Python com Pillow e uma cópia do pacote:
    git clone --depth 1 https://github.com/crawl/tiles.git <pasta>
    python scripts/montar-arte.py <pasta>
"""
import colorsys
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

PACOTE = Path(sys.argv[1])
NOVO = 'Nov-2015'
ANTIGO = 'Ancient/Oct-5-2010'
SAIDA = Path(__file__).resolve().parent.parent / 'src' / 'ui' / 'arte'

# Desenhos cujo autor não liberou o uso: o próprio pacote os lista.
SEM_LICENCA = set(
    re.findall(r'([\w-]+\.png)', (PACOTE / 'TILES_UNDER_UNKNOWN_LICENSE.md').read_text(encoding='utf-8'))
)


def abrir(nome, versao=NOVO):
    if f'{nome.split("/")[-1]}.png' in SEM_LICENCA:
        raise SystemExit(f'{nome} não tem licença conhecida: escolha outro desenho')
    return Image.open(PACOTE / 'releases' / versao / f'{nome}.png').convert('RGBA')


def salvar(im, nome):
    destino = SAIDA / f'{nome}.png'
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, optimize=True)


def empilhar(*camadas):
    base = Image.new('RGBA', (32, 32))
    for c in camadas:
        base.alpha_composite(c if isinstance(c, Image.Image) else abrir(c))
    return base


def trocar_cor(im, escolhe, muda):
    """Aplica `muda(h, s, v)` nos pontos em que `escolhe(h, s, v)`; h em graus, o resto de 0 a 1."""
    im = im.copy()
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and escolhe(h * 360, s, v):
                h, s, v = muda(h * 360, s, v)
                cor = colorsys.hsv_to_rgb(h % 360 / 360, min(1, s), min(1, v))
                px[x, y] = (*(round(c * 255) for c in cor), a)
    return im


def clarear(im, brilho, cor=1.0):
    alfa = im.getchannel('A')
    im = ImageEnhance.Color(ImageEnhance.Brightness(im.convert('RGB')).enhance(brilho)).enhance(cor)
    im.putalpha(alfa)
    return im


# Heróis: um boneco por classe e aparência. As aparências 1, 4 e 5 são femininas (ROSTOS, no motor).
FEMININAS = {1, 4, 5}
PELES = [1, 0.62, 1, 0.8, 0.48, 0.9]
CABELOS = ['hair/boromir', 'hair/fem_yellow', 'hair/brown1', 'hair/aragorn', 'hair/fem_black', 'hair/fem_red']
BARBA = {0}

# Por classe, uma lista por aparência: do fundo para a frente. 'CORPO' e 'CABELO' marcam a ordem.
HEROIS = {
    'guerreiro': [
        ['cloak/red', 'CORPO', 'boots/middle_gray', 'legs/leg_armour01', 'body/half_plate2', 'CABELO', 'hand1/long_sword_slant', 'hand2/shield_knight_rw'],
        ['cloak/blue', 'CORPO', 'boots/middle_gray', 'legs/leg_armour02', 'body/half_plate', 'CABELO', 'hand1/broadsword', 'hand2/shield_knight_blue'],
        ['CORPO', 'boots/middle_brown3', 'legs/leg_armour03', 'body/plate_black', 'head/fhelm_horn2', 'hand1/battleaxe'],
        ['cloak/yellow', 'CORPO', 'boots/middle_gold', 'legs/leg_armour01', 'body/plate_and_cloth', 'head/helm_plume', 'hand1/heavy_sword', 'hand2/lshield_gold'],
        ['cloak/red', 'CORPO', 'boots/middle_brown', 'legs/leg_armour00', 'body/leather_metal', 'CABELO', 'head/viking_gold', 'hand1/war_axe', 'hand2/shield_kite4'],
        ['cloak/gray', 'CORPO', 'boots/middle_green', 'legs/leg_armour05', 'body/bplate_green', 'CABELO', 'hand1/spear2', 'hand2/lshield_green'],
    ],
    'ladino': [
        ['cloak/black', 'CORPO', 'boots/short_brown2', 'legs/pants_black', 'body/leather_stud', 'CABELO', 'head/hood_black2', 'hand1/dagger'],
        ['cloak/magenta', 'CORPO', 'boots/middle_purple', 'legs/pants_brown', 'body/susp_black', 'CABELO', 'hand1/dagger_slant2'],
        ['cloak/gray', 'CORPO', 'boots/short_brown2', 'legs/pants_darkgreen', 'body/leather_heavy', 'head/hood_gray', 'hand1/short_sword_slant'],
        ['CORPO', 'boots/middle_brown3', 'legs/pants_black', 'body/jacket_stud', 'CABELO', 'head/bandana_ybrown', 'hand1/scimitar'],
        ['cloak/red', 'CORPO', 'boots/middle_brown3', 'legs/pants_black', 'body/shirt_black3', 'CABELO', 'head/hood_red', 'hand1/sword_thief'],
        ['cloak/black', 'CORPO', 'boots/short_purple', 'legs/pants_brown', 'body/leather_jacket', 'CABELO', 'hand1/rapier'],
    ],
    'arqueiro': [
        ['cloak/brown', 'CORPO', 'boots/middle_brown3', 'legs/pants_darkgreen', 'body/leather_green', 'CABELO', 'head/feather_green', 'hand1/great_bow'],
        ['cloak/cyan', 'CORPO', 'boots/middle_ybrown', 'legs/pants_short_brown', 'body/green_susp', 'CABELO', 'hand1/bow_three'],
        ['cloak/brown', 'CORPO', 'boots/middle_green', 'legs/pants_darkgreen', 'body/legolas', 'CABELO', 'hand1/bow_two'],
        ['cloak/yellow', 'CORPO', 'boots/middle_brown3', 'legs/pants_brown', 'body/jacket2', 'head/feather_red', 'hand1/bow'],
        ['cloak/gray', 'CORPO', 'boots/middle_brown2', 'legs/pants_darkgreen', 'body/shirt_vest', 'CABELO', 'head/hood_green', 'hand1/great_bow'],
        ['cloak/red', 'CORPO', 'boots/middle_ybrown', 'legs/pants_short_brown', 'body/leather_heavy', 'CABELO', 'hand1/bow_three'],
    ],
    'mago': [
        ['CORPO', 'body/robe_blue', 'CABELO', 'head/wizard_blue', 'hand1/staff_ring_blue'],
        ['CORPO', 'body/robe_purple', 'CABELO', 'head/wizard_purple', 'hand1/staff_mage'],
        ['CORPO', 'body/robe_red', 'CABELO', 'head/wizard_red', 'hand1/staff_ruby'],
        ['CORPO', 'body/gandalf_g', 'CABELO', 'head/gandalf', 'hand1/staff_mage_two'],
        ['CORPO', 'body/robe_cyan', 'CABELO', 'hand1/staff_organic'],
        ['CORPO', 'body/robe_black_gold', 'CABELO', 'head/wizard_blackgold', 'hand1/staff_fancy'],
    ],
    'clerigo': [
        ['CORPO', 'body/robe_white', 'CABELO', 'hand1/mace_two', 'hand2/lshield_louise'],
        ['cloak/white', 'CORPO', 'body/monk_blue', 'CABELO', 'hand1/mace', 'hand2/shield_knight_blue'],
        ['CORPO', 'body/robe_white_red', 'head/hood_white', 'hand1/morningstar', 'hand2/shield_kite3'],
        ['cloak/yellow', 'CORPO', 'body/robe_white_green', 'CABELO', 'hand1/great_mace', 'hand2/lshield_gold'],
        ['CORPO', 'body/robe_white_blue', 'CABELO', 'head/taiso_yellow', 'hand1/sceptre', 'hand2/buckler_round'],
        ['cloak/red', 'CORPO', 'body/robe_white2', 'head/hood_white', 'hand1/mace2', 'hand2/shield_kite3'],
    ],
}


def heroi(camadas, i):
    corpo = abrir(f'player/base/human_{"f" if i in FEMININAS else "m"}')
    corpo = trocar_cor(corpo, lambda h, s, v: s > 0.1, lambda h, s, v: (h, s * (1.6 - 0.6 * PELES[i]), v * PELES[i]))
    cabelo = [abrir(f'player/{CABELOS[i]}')] + ([abrir('player/beard/pj')] if i in BARBA else [])
    imagens = []
    for c in camadas:
        if c == 'CORPO':
            imagens.append(corpo)
        elif c == 'CABELO':
            imagens += cabelo
        else:
            imagens.append(abrir(f'player/{c}'))
    return empilhar(*imagens)


def pele_verde(im):
    """Tons de pele e de couro avermelhados viram o verde dos goblins; metal, branco e preto ficam."""
    return trocar_cor(im, lambda h, s, v: (h < 42 or h > 340) and s > 0.3 and v > 0.2, lambda h, s, v: (88, s * 0.75, v * 1.02))


def coroar(im, dy=0):
    coroa = Image.new('RGBA', (32, 32))
    coroa.alpha_composite(abrir('player/head/crown_gold2'))
    caixa = coroa.getbbox()
    peca = coroa.crop(caixa)
    topo = im.getbbox()[1]
    im = im.copy()
    im.alpha_composite(peca, (15 - peca.width // 2, max(0, topo - 2 + dy)))
    return im


def escamar(im):
    return trocar_cor(im, lambda h, s, v: h < 40 and s > 0.35, lambda h, s, v: (165, s * 0.7, v * 1.1))


def rainha_do_gelo():
    corpo = trocar_cor(abrir('player/base/human_f'), lambda h, s, v: s > 0.1, lambda h, s, v: (205, s * 0.5, v))
    camadas = [abrir('player/cloak/cyan'), corpo, *(abrir(f'player/{c}') for c in ('body/robe_white_blue', 'hair/fem_white', 'hand1/staff_ring_blue'))]
    return coroar(empilhar(*camadas))


def inimigos():
    esverdear = lambda im: trocar_cor(im, lambda h, s, v: 170 < h < 260, lambda h, s, v: (158, s * 0.75, v))
    dourar = lambda im: trocar_cor(im, lambda h, s, v: 170 < h < 260, lambda h, s, v: (42, s + 0.4, v * 1.05))
    return {
        'slime': esverdear(abrir('mon/amorphous/azure_jelly')),
        'goblin': pele_verde(abrir('mon/goblin')),
        'goblin_xama': pele_verde(abrir('mon/orc_sorcerer')),
        'lobo': abrir('mon/animals/wolf'),
        'esqueleto': abrir('mon/undead/skeletal_warrior'),
        'rei_goblin': coroar(pele_verde(abrir('mon/orc_warrior'))),
        'soberano_goblin': coroar(dourar(pele_verde(abrir('mon/orc_knight')))),
        # Catacumbas
        'zumbi': clarear(abrir('mon/undead/ghoul'), 1.5),
        'fantasma': clarear(abrir('mon/undead/drowned_soul'), 1.25, 0.45),
        'rato_gigante': trocar_cor(abrir('UNUSED/monsters/labrat_unseen'), lambda h, s, v: s > 0.1, lambda h, s, v: (24, 0.35, v * 0.62)),
        'cultista': abrir('mon/vault/hell_wizard_100'),
        'cavaleiro_morto': abrir('mon/death_knight'),
        'lich': abrir('mon/undead/ancient_lich'),
        # Cavernas de Gelo
        'lobo_branco': clarear(abrir('mon/animals/wolf'), 1.55),
        'elemental_de_gelo': trocar_cor(abrir('mon/nonliving/air_elemental'), lambda h, s, v: True, lambda h, s, v: (198, s + 0.3, v * 1.15)),
        'troll_da_neve': clarear(abrir('mon/vault/moon_troll'), 1.35, 0.45),
        'morcego': trocar_cor(abrir('mon/animals/bat'), lambda h, s, v: True, lambda h, s, v: (212, 0.4, v * 1.15)),
        'yeti': clarear(abrir('mon/animals/ice_beast'), 1.2, 0.35),
        'rainha_do_gelo': rainha_do_gelo(),
        # Ruínas Alagadas
        'homem_peixe': escamar(abrir('mon/merfolk_javelineer')),
        'agua_viva': abrir('UNUSED/monsters/jellyfish'),
        'caranguejo': abrir('mon/animals/fire_crab'),
        'sereia': abrir('mon/siren_water'),
        'tritao': coroar(trocar_cor(abrir('mon/merfolk_impaler_water'), lambda h, s, v: (h < 25 or h > 330) and s > 0.5, lambda h, s, v: (205, s, v))),
        'hidra': abrir('mon/dragons/hydra5'),
    }


# Desenho próprio: o pacote não tem fogueira. Cada letra é um ponto de 2×2.
FOGUEIRA = """
.......v........
.......vv.......
...v...vl.......
...v..vllv..v...
......vllv......
.....vllalv.....
....vllaalv.....
....vlaaalvv....
....vlabaalv....
.....vlbbalv....
.t....vlalv...t.
.ttt...vv...ttt.
..mtttt..ttttm..
....mttttttm....
..ttttm..mtttt..
.tmm........mmt.
"""
TINTAS = {'v': '#b8321a', 'l': '#ee7a1e', 'a': '#ffc540', 'b': '#fff3b8', 't': '#7a4a20', 'm': '#43260f'}


def fogueira():
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    for y, linha in enumerate(FOGUEIRA.split()):
        for x, letra in enumerate(linha):
            if letra in TINTAS:
                d.rectangle((x * 2, y * 2, x * 2 + 1, y * 2 + 1), fill=TINTAS[letra])
    return im


def objetos():
    return {
        'bau': abrir('UNUSED/other/chest2_closed', ANTIGO),
        'armadilha': abrir('dngn/traps/spear'),
        'descanso': fogueira(),
        'aventureiro': abrir('mon/unique/maurice'),
        'porta_secreta': abrir('dngn/doors/open_door'),
        'escada': trocar_cor(abrir('UNUSED/features/rock_stairs_up'), lambda h, s, v: True, lambda h, s, v: (38, s * 0.35, v * 0.95)),
    }


def alagar(im):
    """Água rasa por cima do piso."""
    agua = clarear(abrir('dngn/water/shallow_water'), 1.2)
    return Image.blend(clarear(im, 2.2), agua, 0.5)


def cenario():
    """Quatro pisos e quatro paredes por bioma."""
    def tiles(nome, numeros, muda):
        return [muda(abrir(f'dngn/{nome}{i}')) for i in numeros]

    # O mármore tem pontos rosados na borda.
    def sem_rosa(im):
        return trocar_cor(im, lambda h, s, v: h > 200, lambda h, s, v: (180, 0.2, v * 0.9))

    biomas = {
        'goblins': (
            tiles('floor/pebble_brown', range(4), lambda im: clarear(im, 2.1, 0.9)),
            tiles('wall/orc', range(4), lambda im: clarear(im, 0.8, 0.8)),
        ),
        'catacumbas': (
            tiles('floor/rect_gray', range(4), lambda im: clarear(im, 1.9)),
            tiles('wall/catacombs', range(4), lambda im: clarear(im, 1.35)),
        ),
        'gelo': (
            tiles('floor/ice', range(4), lambda im: clarear(im, 1.25, 0.8)),
            tiles('wall/marble_wall', range(1, 5), lambda im: clarear(sem_rosa(im), 0.85, 1.2)),
        ),
        'ruinas': (
            tiles('floor/floor_vines', range(3, 7), alagar),
            tiles('wall/wall_vines', range(2, 6), lambda im: clarear(im, 0.75)),
        ),
    }
    # Na luta, o fundo é uma faixa com as quatro variações lado a lado.
    def faixa(variacoes):
        im = Image.new('RGBA', (128, 32))
        for i, t in enumerate(variacoes):
            im.paste(t, (32 * i, 0))
        return im

    saida = {}
    for bioma, (pisos, paredes) in biomas.items():
        for tipo, variacoes in (('chao', pisos), ('parede', paredes)):
            saida[f'{bioma}/faixa_{tipo}'] = faixa(variacoes)
            for i, t in enumerate(variacoes):
                saida[f'{bioma}/{tipo}{i}'] = t
    return saida


if __name__ == '__main__':
    for classe, aparencias in HEROIS.items():
        for i, camadas in enumerate(aparencias):
            salvar(heroi(camadas, i), f'herois/{classe}{i}')
    for pasta, desenhos in (('inimigos', inimigos()), ('objetos', objetos()), ('cenario', cenario())):
        for nome, im in desenhos.items():
            salvar(im, f'{pasta}/{nome}')
