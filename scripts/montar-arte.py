"""Monta os desenhos do jogo em src/ui/arte a partir dos tiles do Dungeon Crawl Stone Soup (CC0).

Só precisa rodar quando uma receita daqui muda. Exige Python com Pillow e uma cópia do pacote:
    git clone --depth 1 https://github.com/crawl/tiles.git <pasta>
    python scripts/montar-arte.py <pasta>
"""
import colorsys
import json
import math
import random
import re
import sys
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageEnhance, ImageFilter, ImageOps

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

# Por classe, uma lista por aparência: do fundo para a frente. 'CORPO' e 'CABELO' marcam a ordem. Quem começa
# carrega pouco: faca no Guerreiro e no Ladino, arco curto no Arqueiro, maça pequena no Clérigo; a arma de
# verdade vem da Forja e dos baús.
HEROIS = {
    'guerreiro': [
        ['cloak/red', 'CORPO', 'roupa/guerreiro', 'CABELO', 'hand1/knife', 'hand2/shield_knight_rw'],
        ['cloak/blue', 'CORPO', 'roupa/guerreiro', 'CABELO', 'hand1/knife', 'hand2/shield_knight_blue'],
        ['CORPO', 'roupa/guerreiro', 'hand1/knife'],
        ['cloak/yellow', 'CORPO', 'roupa/guerreiro', 'hand1/knife', 'hand2/lshield_gold'],
        ['cloak/red', 'CORPO', 'roupa/guerreiro', 'CABELO', 'hand1/knife', 'hand2/shield_kite4'],
        ['cloak/gray', 'CORPO', 'roupa/guerreiro', 'CABELO', 'hand1/knife', 'hand2/lshield_green'],
    ],
    'ladino': [
        ['cloak/black', 'CORPO', 'roupa/ladino', 'CABELO', 'head/hood_black2', 'hand1/knife'],
        ['cloak/magenta', 'CORPO', 'roupa/ladino', 'CABELO', 'hand1/knife'],
        ['cloak/gray', 'CORPO', 'roupa/ladino', 'head/hood_gray', 'hand1/knife'],
        ['CORPO', 'roupa/ladino', 'CABELO', 'head/bandana_ybrown', 'hand1/knife'],
        ['cloak/red', 'CORPO', 'roupa/ladino', 'CABELO', 'head/hood_red', 'hand1/knife'],
        ['cloak/black', 'CORPO', 'roupa/ladino', 'CABELO', 'hand1/knife'],
    ],
    'arqueiro': [
        ['cloak/brown', 'CORPO', 'roupa/arqueiro', 'CABELO', 'head/feather_green', 'hand1/arco_curto'],
        ['cloak/cyan', 'CORPO', 'roupa/arqueiro', 'CABELO', 'hand1/arco_curto'],
        ['cloak/brown', 'CORPO', 'roupa/arqueiro', 'CABELO', 'hand1/arco_curto'],
        ['cloak/yellow', 'CORPO', 'roupa/arqueiro', 'head/feather_red', 'hand1/arco_curto'],
        ['cloak/gray', 'CORPO', 'roupa/arqueiro', 'CABELO', 'head/hood_green', 'hand1/arco_curto'],
        ['cloak/red', 'CORPO', 'roupa/arqueiro', 'CABELO', 'hand1/arco_curto'],
    ],
    'mago': [
        ['CORPO', 'roupa/mago', 'CABELO', 'head/wizard_blue', 'hand1/staff_ring_blue'],
        ['CORPO', 'roupa/mago', 'CABELO', 'head/wizard_purple', 'hand1/staff_mage'],
        ['CORPO', 'roupa/mago', 'CABELO', 'head/wizard_red', 'hand1/staff_ruby'],
        ['CORPO', 'roupa/mago', 'CABELO', 'head/gandalf', 'hand1/staff_mage_two'],
        ['CORPO', 'roupa/mago', 'CABELO', 'hand1/staff_organic'],
        ['CORPO', 'roupa/mago', 'CABELO', 'head/wizard_blackgold', 'hand1/staff_fancy'],
    ],
    'clerigo': [
        ['CORPO', 'roupa/clerigo', 'CABELO', 'hand1/mace', 'hand2/lshield_louise'],
        ['cloak/white', 'CORPO', 'roupa/clerigo', 'CABELO', 'hand1/mace', 'hand2/shield_knight_blue'],
        ['CORPO', 'roupa/clerigo', 'head/hood_white', 'hand1/mace', 'hand2/shield_kite3'],
        ['cloak/yellow', 'CORPO', 'roupa/clerigo', 'CABELO', 'hand1/mace', 'hand2/lshield_gold'],
        ['CORPO', 'roupa/clerigo', 'CABELO', 'head/taiso_yellow', 'hand1/mace', 'hand2/buckler_round'],
        ['cloak/red', 'CORPO', 'roupa/clerigo', 'head/hood_white', 'hand1/mace', 'hand2/shield_kite3'],
    ],
}


# Roupa de quem não veste armadura, do pé ao corpo. Um tile entre parênteses vem tingido: (tile, matiz, saturação).
ROUPAS = {
    'guerreiro': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/shirt_white1'],
    'ladino': ['boots/middle_gray', 'legs/pants_black', 'body/shirt_black'],
    'arqueiro': ['boots/middle_brown3', 'legs/pants_short_brown', ('body/shirt_white1', 100, 0.4)],
    'mago': ['boots/middle_brown3', ('body/robe_white', 6, 0.5)],
    'clerigo': ['boots/middle_brown3', ('body/robe_white', 205, 0.38)],
    'cavaleiro': ['boots/middle_gray', 'legs/pants_short_brown', 'body/shirt_white3'],
    'berserker': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/animal_skin'],
    'paladino': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/shirt_white_yellow'],
    'assassino': ['boots/middle_gray', 'legs/pants_black', 'body/shirt_black_and_cloth'],
    'explorador': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/shirt_vest'],
    'bardo': ['boots/middle_brown3', 'legs/pants_black', 'body/vest_red'],
    'atirador': ['boots/middle_brown3', 'legs/trouser_green', ('body/shirt_white1', 100, 0.4)],
    'arqueiro_arcano': ['boots/middle_brown3', 'legs/pants_short_brown', ('body/shirt_white1', 175, 0.4)],
    'domador': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/leather2'],
    'feiticeiro': ['boots/middle_brown3', ('body/robe_white', 355, 0.6)],
    'bruxo': ['boots/middle_brown3', ('body/robe_white', 275, 0.4)],
    'necromante': ['boots/middle_gray', ('body/robe_white', 0, 0, 0.35)],
    'sacerdote': ['boots/middle_brown3', 'body/robe_white'],
    'monge': ['boots/middle_brown3', 'legs/pants_short_brown', ('body/robe_white', 30, 0.45)],
    'druida': ['boots/middle_brown3', ('body/robe_white', 115, 0.42)],
}


def arco_curto():
    """O arco simples encolhido para dois terços da altura, com a empunhadura no mesmo lugar da mão."""
    arco = abrir('player/hand1/bow')
    x0, y0, x1, y1 = arco.getbbox()
    altura = round((y1 - y0) * 2 / 3)
    menor = arco.crop((x0, y0, x1, y1)).resize((x1 - x0, altura), Image.NEAREST)
    im = Image.new('RGBA', arco.size)
    im.alpha_composite(menor, (x0, (y0 + y1) // 2 - altura // 2))
    return im


def tingir(tile, matiz, saturacao, luz=1):
    """Os tons claros e sem cor do tile ganham a cor pedida; o contorno escuro fica."""
    return trocar_cor(abrir(f'player/{tile}'), lambda h, s, v: s < 0.3 and v > 0.3, lambda h, s, v: (matiz, saturacao, v * luz))


# Classes avançadas: uma roupa por classe; rosto, cabelo e a cor da capa ('CAPA') vêm da aparência.
CAPAS = ['red', 'blue', 'brown', 'yellow', 'magenta', 'gray']
AVANCADAS = {
    'cavaleiro': ['CAPA', 'CORPO', 'roupa/cavaleiro', 'CABELO', 'hand1/long_sword_slant2', 'hand2/lshield_quartered'],
    'berserker': ['CORPO', 'roupa/berserker', 'CABELO', 'head/horns3', 'hand1/axe_executioner2'],
    'assassino': ['cloak/black', 'CORPO', 'roupa/assassino', 'CABELO', 'head/band_red', 'hand1/katana_slant', 'hand2/misc/dagger'],
    'explorador': ['CAPA', 'CORPO', 'roupa/explorador', 'CABELO', 'head/straw', 'hand1/whip2', 'hand2/misc/lantern'],
    'atirador': ['CAPA', 'CORPO', 'roupa/atirador', 'CABELO', 'head/feather_yellow', 'hand1/artefact/krishna'],
    'arqueiro_arcano': ['CAPA', 'CORPO', 'roupa/arqueiro_arcano', 'CABELO', 'head/band_blue', 'hand1/storm_bow', 'hand2/misc/light_blue'],
    'feiticeiro': ['CAPA', 'CORPO', 'roupa/feiticeiro', 'CABELO', 'head/crown_gold1', 'hand1/staff_ruby', 'hand2/misc/light_yellow'],
    'bruxo': ['CORPO', 'roupa/bruxo', 'CABELO', 'head/horns2', 'hand1/staff_skull', 'hand2/misc/fire_green'],
    'sacerdote': ['halo/halo_player', 'CAPA', 'CORPO', 'roupa/sacerdote', 'CABELO', 'hand1/artefact/mace_of_brilliance', 'hand2/misc/book_yellow'],
    'monge': ['CORPO', 'roupa/monge', 'CABELO', 'head/band_yellow', 'hand1/quarterstaff_three'],
    'paladino': ['CAPA', 'CORPO', 'roupa/paladino', 'CABELO', 'hand1/great_mace', 'hand2/shield_knight_gray'],
    'bardo': ['CAPA', 'CORPO', 'roupa/bardo', 'CABELO', 'head/feather_red', 'hand2/misc/rapier'],
    'domador': ['CAPA', 'CORPO', 'roupa/domador', 'CABELO', 'head/bear', 'hand1/bow_two'],
    'necromante': ['CORPO', 'roupa/necromante', 'hand1/scythe', 'hand2/misc/fire_dark'],
    'druida': ['CAPA', 'CORPO', 'roupa/druida', 'CABELO', 'head/feather_green', 'hand1/staff_organic', 'hand2/misc/book_green'],
}


def imagens_da_camada(c, i):
    if c == 'CORPO':
        corpo = abrir(f'player/base/human_{"f" if i in FEMININAS else "m"}')
        return [trocar_cor(corpo, lambda h, s, v: s > 0.1, lambda h, s, v: (h, s * (1.6 - 0.6 * PELES[i]), v * PELES[i]))]
    if c == 'CABELO':
        return [abrir(f'player/{CABELOS[i]}')] + ([abrir('player/beard/pj')] if i in BARBA else [])
    if c == 'CAPA':
        return [abrir(f'player/cloak/{CAPAS[i]}')]
    if c == 'hand1/arco_curto':
        return [arco_curto()]
    if c.startswith('roupa/'):
        return [tingir(*t) if isinstance(t, tuple) else abrir(f'player/{t}') for t in ROUPAS[c.removeprefix('roupa/')]]
    return [abrir(f'player/{c}')]


def heroi(camadas, i):
    return empilhar(*(im for c in camadas for im in imagens_da_camada(c, i)))


def partes_do_heroi(camadas, i):
    """Para trocar roupa e arma: o que fica atrás da roupa, a roupa, o que fica na frente e a arma da mão direita."""
    roupa = next(c for c in camadas if c.startswith('roupa/'))
    arma = next((c for c in camadas if c.startswith('hand1/')), None)
    meio = camadas.index(roupa)
    frente = [c for c in camadas[meio + 1:] if c != arma]
    return heroi(camadas[:meio], i), roupa, heroi(frente, i), arma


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


# Bichos de quatro patas, desenhados na diagonal: a sombra pintada ao lado os descola do chão. O número é quanto as
# patas de trás estão acima das da frente, em pontos.
NO_CHAO = {
    'lobo': 7, 'lobo_branco': 7, 'cao_infernal': 6, 'rato_gigante': 2, 'caranguejo': 0, 'yeti': 0, 'slime': 0,
    'cultista': 0, 'diabrete_de_ferro': 0, 'urso': 0, 'aranha': 0,
}
# Os que voam ou nadam: a tela os levanta do chão e faz a sombra embaixo deles.
NO_AR = ['agua_viva', 'fantasma', 'morcego', 'morcego_de_fogo', 'vespa', 'diabrete_rubro', 'elemental_de_fogo', 'elemental_de_gelo']


def sem_sombra(im):
    """Tira a sombra preta pintada no desenho; fica só o contorno, os pontos pretos encostados na figura."""
    im = im.convert('RGBA')
    ponto = lambda x, y: im.getpixel((x, y)) if 0 <= x < im.width and 0 <= y < im.height else (0, 0, 0, 0)
    preto = lambda c: c[3] > 0 and max(c[:3]) < 12
    figura = lambda c: c[3] > 127 and not preto(c)
    limpo = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            if preto(ponto(x, y)) and not any(figura(ponto(x + dx, y + dy)) for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0))):
                limpo.putpixel((x, y), (0, 0, 0, 0))
    return limpo


def tapar(im, cor):
    """Pinta os buracos cercados pela figura, os que não chegam à beirada do desenho."""
    fora = Image.new('L', (im.width + 2, im.height + 2), 0)
    fora.paste(im.getchannel('A').point(lambda a: 255 if a else 0), (1, 1))
    ImageDraw.floodfill(fora, (0, 0), 128)
    buraco = fora.crop((1, 1, im.width + 1, im.height + 1)).point(lambda v: 255 if v == 0 else 0)
    return Image.composite(Image.new('RGBA', im.size, cor), im, buraco)


def pisar(im, desnivel=0):
    """Os pés na última linha do desenho; `desnivel` baixa aos poucos o lado direito, o das patas de trás."""
    im = sem_sombra(im)
    nivelado = Image.new('RGBA', (im.width, im.height * 2))
    x0, _, x1, _ = im.getbbox()
    for x in range(x0, x1):
        # O focinho fica: o declive vai das patas da frente às de trás.
        queda = round(desnivel * min(1, max(0, (x - x0) / (x1 - x0) - 0.3) / 0.5))
        nivelado.paste(im.crop((x, 0, x + 1, im.height)), (x, queda))
    pe = nivelado.getbbox()[3]
    return nivelado.crop((0, pe - im.height, im.width, pe))


def contornar(im, limite=127):
    """Contorno preto em volta da figura toda, onde o desenho não traz o dele: no escuro, sem ele, ela se perde."""
    im = im.convert('RGBA')
    figura = lambda c: c[3] > limite and max(c[:3]) >= 40
    vizinhos = ((0, 1), (0, -1), (1, 0), (-1, 0))
    # Quem encosta na beirada sem contorno anda um ponto para o lado que tem folga.
    x0, y0, x1, y1 = im.getbbox()
    coluna = lambda x: any(figura(im.getpixel((x, y))) for y in range(im.height))
    linha = lambda y: any(figura(im.getpixel((x, y))) for x in range(im.width))
    dx = 1 if coluna(0) and x1 < im.width else -1 if coluna(im.width - 1) and x0 > 0 else 0
    dy = 1 if linha(0) and y1 < im.height else -1 if linha(im.height - 1) and y0 > 0 else 0
    movida = Image.new('RGBA', im.size)
    movida.paste(im, (dx, dy))
    contorno = Image.new('RGBA', im.size)
    saida = movida.copy()
    for y in range(im.height):
        for x in range(im.width):
            if figura(movida.getpixel((x, y))):
                # Sem folga nenhuma, o contorno toma o lugar do último ponto.
                if x in (0, im.width - 1) or y in (0, im.height - 1):
                    saida.putpixel((x, y), (0, 0, 0, 255))
                continue
            if any(0 <= x + a < im.width and 0 <= y + b < im.height and figura(movida.getpixel((x + a, y + b))) for a, b in vizinhos):
                contorno.putpixel((x, y), (0, 0, 0, 255))
    contorno.alpha_composite(saida)
    return contorno


def inimigos():
    esverdear = lambda im: trocar_cor(im, lambda h, s, v: 170 < h < 260, lambda h, s, v: (158, s * 0.75, v))
    dourar = lambda im: trocar_cor(im, lambda h, s, v: 170 < h < 260, lambda h, s, v: (42, s + 0.4, v * 1.05))
    todos = {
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
        # Bosque Sombrio
        'aranha': abrir('mon/animals/wolf_spider'),
        'vespa': abrir('mon/animals/yellow_wasp'),
        'urso': trocar_cor(abrir('mon/animals/black_bear'), lambda h, s, v: True, lambda h, s, v: (26, 0.45, v * 1.35)),
        'driade': clarear(abrir('mon/dryad'), 1.35, 1.2),
        'espinheiro': abrir('mon/fungi_plants/thorn_hunter'),
        'ent_anciao': clarear(abrir('mon/fungi_plants/treant'), 1.3),
        # Coração do Vulcão
        'cao_infernal': clarear(abrir('mon/animals/hell_hound'), 1.4),
        'elemental_de_fogo': abrir('mon/nonliving/fire_elemental'),
        'morcego_de_fogo': abrir('mon/animals/fire_bat'),
        'salamandra': abrir('mon/salamander_firebrand'),
        'gigante_de_fogo': clarear(abrir('mon/fire_giant'), 1.2),
        'dragao': abrir('mon/unique/xtahua'),
        # Cidadela de Ferro
        'golem_de_ferro': abrir('mon/nonliving/iron_golem'),
        'armadura_viva': trocar_cor(abrir('mon/nonliving/guardian_golem'), lambda h, s, v: True, lambda h, s, v: (215, 0.12, v * 0.72)),
        'diabrete_de_ferro': clarear(abrir('mon/demons/iron_imp'), 1.3),
        'guardiao_de_cristal': abrir('mon/nonliving/crystal_guardian'),
        'golem_eletrico': abrir('mon/nonliving/electric_golem'),
        'colosso': abrir('mon/unique/iron_giant'),
        # Corte dos Elfos Sombrios
        'guerreiro_elfo': abrir('mon/deep_elf_knight'),
        'arqueiro_elfo': abrir('mon/deep_elf_master_archer'),
        'maga_elfa': abrir('mon/deep_elf_mage'),
        'sacerdotisa_elfa': abrir('mon/deep_elf_priest'),
        'mestre_das_laminas': abrir('mon/deep_elf_blademaster'),
        'alta_sacerdotisa': abrir('mon/deep_elf_high_priest'),
        # Abismo
        'diabrete_rubro': abrir('mon/demons/crimson_imp'),
        'diabo_vermelho': abrir('mon/demons/red_devil'),
        'carrasco': abrir('mon/demons/executioner'),
        'cavaleiro_infernal': abrir('mon/hell_knight'),
        'demonio_das_chamas': abrir('mon/demons/balrug'),
        'senhor_do_abismo': abrir('mon/demons/brimstone_fiend'),
        # Salão dos Deuses
        'anjo': abrir('mon/holy/angel'),
        'querubim': abrir('mon/holy/cherub'),
        'sentinela': abrir('mon/vault_sentinel'),
        'touro_sagrado': abrir('mon/holy/apis'),
        'serafim': abrir('mon/holy/seraph'),
        'avatar_dos_deuses': coroar(abrir('mon/holy/daeva')),
    }
    for nome, desnivel in [*NO_CHAO.items(), *((nome, 0) for nome in NO_AR)]:
        todos[nome] = pisar(todos[nome], desnivel)
    # O escuro embaixo da geleia é dela, não sombra.
    todos['slime'] = tapar(todos['slime'], '#10261d')
    # O fantasma some aos poucos na cauda: conta até o quase transparente.
    return {nome: contornar(im, 20 if nome == 'fantasma' else 127) for nome, im in todos.items()}



def espirito_do_bosque():
    """A figura da dríade em azul de luar, com galhada de cervo e flores: não se confunde com a inimiga."""
    im = sem_sombra(abrir('mon/dryad'))
    im = trocar_cor(im, lambda h, s, v: h < 75 and s > 0.2, lambda h, s, v: (178, s * 0.6, v * 1.5))
    im = trocar_cor(im, lambda h, s, v: 90 < h < 160, lambda h, s, v: (318, s * 0.55, v * 1.6))
    pontos = {
        # Galhada, dos dois lados da cabeça.
        '#f2e3bd': [(10, 3), (9, 2), (8, 2), (7, 1), (6, 1), (5, 0), (8, 1), (8, 0), (6, 2), (5, 3), (18, 3), (19, 2), (20, 2), (21, 1), (22, 1), (23, 0), (20, 1), (20, 0), (22, 2), (23, 3)],
        # Flores no cabelo, no peito e nos galhos dos braços.
        '#ffffff': [(11, 5), (15, 4), (18, 6), (13, 13), (26, 10), (3, 18), (16, 22)],
        '#ffd23f': [(12, 5), (16, 4), (17, 6), (14, 13), (26, 11), (3, 17), (16, 21)],
    }
    for cor, casas in pontos.items():
        for casa in casas:
            im.putpixel(casa, ImageColor.getcolor(cor, 'RGBA'))
    return im



def encantar(im):
    """Luz azul em volta da figura e um pó brilhante no ar, como o fogo frio do cavaleiro morto."""
    brilho = Image.new('RGBA', im.size)
    for raio, alfa in ((2, 45), (1, 95)):
        halo = im.getchannel('A').point(lambda a: 255 if a else 0).filter(ImageFilter.MaxFilter(2 * raio + 1))
        brilho.paste((70, 225, 235, alfa), (0, 0), halo)
    brilho.alpha_composite(im)
    # Os maiores em cruz, com o centro branco; os outros, um ponto só.
    for x, y in ((28, 5), (2, 9), (25, 22), (6, 26)):
        for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            brilho.putpixel((x + dx, y + dy), (60, 215, 230, 255))
        brilho.putpixel((x, y), (255, 255, 255, 255))
    for x, y in ((14, 0), (30, 15), (1, 14), (22, 17), (29, 28), (9, 21), (2, 30), (23, 29), (26, 1)):
        brilho.putpixel((x, y), (150, 245, 245, 255))
    return brilho


def criaturas():
    """As invocadas que tinham o desenho de um inimigo; as outras seguem com o dele (`DESENHO_CRIATURA`, em Retrato.tsx)."""
    todas = {
        'espirito_do_bosque': espirito_do_bosque(),
        'urso': pisar(trocar_cor(abrir('mon/animals/black_bear'), lambda h, s, v: True, lambda h, s, v: (225, 0.22, v * 0.95))),
        'lobo': pisar(trocar_cor(abrir('mon/animals/wolf'), lambda h, s, v: s < 0.3 and v > 0.05, lambda h, s, v: (22, 0.55 if v < 0.75 else 0.2, v * 1.05)), NO_CHAO['lobo']),
    }
    prontas = {nome: contornar(im) for nome, im in todas.items()}
    return {**prontas, 'espirito_do_bosque': encantar(prontas['espirito_do_bosque'])}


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


# A pedra de sentar em volta da fogueira, vista do alto.
ASSENTO = """
................
................
................
....ccccccc.....
...cclllllcc....
..cclllclllcc...
..clllllllllc...
..cllcllllclc...
..ccllllllccp...
..pcccccccccp...
..ppcppcccppp...
...ppppppppps...
....ssssssss....
................
................
................
"""
PEDRA = {'l': '#b3aa9b', 'c': '#8c857b', 'p': '#5e5850', 's': '#35312d'}


def assento():
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    for y, linha in enumerate(ASSENTO.split()):
        for x, letra in enumerate(linha):
            if letra in PEDRA:
                d.rectangle((x * 2, y * 2, x * 2 + 1, y * 2 + 1), fill=PEDRA[letra])
    return im


def porta_da_escada(aberta):
    """Na parede da sala do guardião: um arco de pedra com a porta de ferro e madeira ou, aberta, os degraus para a luz."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    # A moldura de blocos, mais clara que a parede; em volta dela, a pedra do bioma aparece.
    d.rectangle((3, 11, 28, 31), fill=CONTORNO)
    d.pieslice((3, 1, 28, 22), 180, 360, fill=CONTORNO)
    d.rectangle((4, 11, 27, 31), fill=(142, 132, 118))
    d.pieslice((4, 2, 27, 21), 180, 360, fill=(142, 132, 118))
    for y in (11, 16, 21, 26):
        d.line((4, y, 6, y), fill=(84, 76, 68))
        d.line((25, y, 27, y), fill=(84, 76, 68))
    for a, b in (((8, 5), (9, 7)), ((23, 5), (22, 7)), ((13, 2), (13, 5)), ((18, 2), (18, 5))):
        d.line((*a, *b), fill=(84, 76, 68))
    d.line((4, 11, 4, 31), fill=(180, 170, 152))
    d.rectangle((7, 12, 24, 31), fill=(20, 16, 18))
    d.pieslice((7, 5, 24, 20), 180, 360, fill=(20, 16, 18))
    vao = im.copy()
    if aberta:
        # De baixo para cima, cada degrau é mais estreito, mais baixo e mais claro.
        y, claro, escuro = 31, (128, 114, 102), (70, 60, 58)
        for i, alto in enumerate((5, 4, 4, 3, 3)):
            t = i / 4
            d.rectangle((9 + i, y - alto + 1, 22 - i, y), fill=misturar(escuro, (186, 128, 68), t))
            d.line([(9 + i, y - alto + 1), (22 - i, y - alto + 1)], fill=misturar(claro, LUZ, t))
            y -= alto
        d.rectangle((13, 8, 18, y), fill=LUZ)
        brilho(im, (16, 11), 11, FOGO, 0.5)
        # As folhas abertas para dentro, de lado.
        d = ImageDraw.Draw(im)
        for x, borda in ((7, 8), (24, 23)):
            d.line((x, 12, x, 31), fill=(112, 72, 36))
            d.line((borda, 13, borda, 31), fill=(62, 38, 20))
        return im
    for x in range(7, 25):
        for y in range(5, 32):
            if vao.getpixel((x, y))[:3] != (20, 16, 18):
                continue
            tabua = x if x < 16 else 31 - x
            tom = {0: 0.62, 1: 1.0, 2: 0.9}[(tabua - 7) % 3]
            cor = tuple(round(c * tom) for c in (134, 86, 44))
            if x in (15, 16):
                cor = (34, 22, 14)
            elif y in (14, 15, 25, 26):
                cor = (120, 124, 134) if y in (14, 25) else (74, 78, 88)
                if (tabua - 7) % 3 == 1 and y in (14, 25):
                    cor = (178, 184, 194)
            d.point((x, y), fill=cor)
    # A fechadura: é dela que o guardião tem a chave.
    d.rectangle((13, 18, 18, 22), fill=LUZ, outline=(120, 84, 30))
    d.line((16, 19, 16, 21), fill=CONTORNO)
    return im


# A cor do botão de cada armadilha; as mesmas em src/ui/modelos.ts.
CORES_DA_ARMADILHA = {'espinhos': '#e0503c', 'veneno': '#5cc04a', 'gelo': '#6cc4ec', 'pedra': '#e08a3c', 'alarme': '#f0cf5a', 'dreno': '#a45cf0', 'alcapao': '#8f9cc8'}


def botao(cor=None, quebrado=False):
    """A armadilha no piso, vista do alto: a placa de pedra e o botão, aceso, afundado e apagado ou em cacos."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    d.rectangle((7, 7, 24, 24), fill=CONTORNO)
    d.rectangle((8, 8, 23, 23), fill=(112, 106, 100))
    d.line((8, 8, 23, 8), fill=(156, 148, 138))
    d.line((8, 8, 8, 23), fill=(156, 148, 138))
    d.line((9, 23, 23, 23), fill=(76, 70, 66))
    d.line((23, 9, 23, 23), fill=(76, 70, 66))
    d.ellipse((10, 10, 21, 21), fill=CONTORNO)
    if quebrado:
        for pontos, tom in (([(11, 12), (15, 11), (13, 16)], 150), ([(17, 11), (20, 15), (17, 15)], 122), ([(12, 18), (16, 17), (15, 20)], 134)):
            d.polygon(pontos, fill=(tom, tom - 8, tom - 16))
        # Os cacos que saltaram e a rachadura na placa.
        for x, y in ((5, 15), (26, 11), (22, 26), (10, 27)):
            d.rectangle((x, y, x + 1, y + 1), fill=(150, 142, 134), outline=None)
            d.point((x + 1, y + 1), fill=CONTORNO)
        d.line([(20, 20), (22, 21), (23, 24)], fill=CONTORNO)
        d.line([(12, 11), (10, 10), (9, 7)], fill=CONTORNO)
    elif cor:
        base = ImageColor.getrgb(cor)
        d.ellipse((11, 11, 20, 20), fill=tuple(round(c * 0.6) for c in base))
        d.ellipse((11, 10, 20, 19), fill=base)
        d.ellipse((13, 12, 17, 15), fill=tuple(round(c + (255 - c) * 0.6) for c in base))
    else:
        d.ellipse((12, 12, 20, 20), fill=(66, 61, 58))
        d.arc((12, 12, 20, 20), 20, 160, fill=(92, 86, 80))
    return im


def chao_queimado():
    """O jato de fogo não tem botão: só o chão chamuscado embaixo dele."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    d.ellipse((5, 4, 26, 25), fill=(30, 22, 18, 150))
    d.ellipse((9, 7, 22, 20), fill=(20, 14, 12, 190))
    for x, y in ((11, 12), (18, 9), (15, 17), (21, 15)):
        d.point((x, y), fill=(210, 90, 30))
    return im


def jato_de_fogo():
    """A chama inteira, saindo da borda de cima da casa. O mapa gira e encolhe o desenho."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    for largo, comprido, tom in ((10, 31, (184, 50, 26)), (8, 28, (238, 122, 30)), (5, 23, (255, 197, 64)), (3, 15, (255, 243, 184))):
        d.polygon([(16 - largo // 3, 0), (15 + largo // 3, 0), (15 + largo, comprido * 2 // 3), (18, comprido - 3), (16, comprido), (12, comprido - 4), (16 - largo, comprido * 2 // 3)], fill=tom)
    d.rectangle((11, 0, 20, 2), fill=CONTORNO)
    d.rectangle((12, 0, 19, 1), fill=(134, 140, 152))
    return im


def alcapao_aberto():
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    d.rectangle((1, 1, 30, 30), fill=CONTORNO)
    d.rectangle((2, 2, 29, 29), fill=(112, 106, 100))
    d.rectangle((4, 4, 27, 27), fill=(8, 6, 10))
    d.rectangle((4, 4, 27, 8), fill=(44, 40, 46))
    d.line((4, 9, 27, 9), fill=(22, 19, 25))
    return im


def alcapao_tampado():
    """O mesmo buraco com três tábuas por cima."""
    im = alcapao_aberto()
    d = ImageDraw.Draw(im)
    for x in (5, 13, 21):
        d.rectangle((x, 1, x + 6, 30), fill=(138, 92, 48), outline=CONTORNO)
        d.line((x + 2, 4, x + 2, 27), fill=(104, 68, 36))
    return im


def espinhos_da_parede():
    """Saem da borda de cima da casa, a da parede ao norte. O mapa gira o desenho para as outras."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    for meio, ponta in ((5, 17), (11, 21), (17, 18), (23, 21), (28, 16)):
        d.polygon([(meio - 3, 0), (meio + 3, 0), (meio, ponta)], fill=CONTORNO)
        d.polygon([(meio - 2, 0), (meio + 2, 0), (meio, ponta - 2)], fill=(134, 140, 152))
        d.line((meio - 1, 0, meio, ponta - 3), fill=(212, 218, 228))
    return im


def pedra_do_teto():
    """A pedra que cai, vista do alto, com o ferro em que a corrente se prende."""
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    contorno = [(9, 3), (21, 2), (28, 9), (29, 20), (22, 28), (10, 29), (3, 22), (2, 10)]
    d.polygon(contorno, fill=(116, 108, 100), outline=CONTORNO)
    d.polygon([(10, 5), (20, 4), (25, 10), (15, 13), (5, 11)], fill=(158, 150, 140))
    d.polygon([(26, 12), (27, 20), (21, 26), (17, 20)], fill=(82, 76, 72))
    d.line([(6, 20), (10, 22), (12, 26)], fill=(70, 64, 60))
    d.ellipse((12, 12, 19, 19), fill=CONTORNO)
    d.ellipse((13, 13, 18, 18), fill=(150, 154, 164))
    d.ellipse((14, 14, 17, 17), fill=CONTORNO)
    return im


def objetos():
    return {
        **{f'botao_{tipo}': botao(cor) for tipo, cor in CORES_DA_ARMADILHA.items()},
        'botao_jato': chao_queimado(),
        'jato': jato_de_fogo(),
        'alcapao_aberto': alcapao_aberto(),
        'alcapao_tampado': alcapao_tampado(),
        'botao_acionado': botao(),
        'botao_quebrado': botao(quebrado=True),
        'espinhos': espinhos_da_parede(),
        # Andar de jogo salvo antigo, com a armadilha longe das paredes.
        'espinhos_do_chao': abrir('dngn/traps/spear'),
        'pedra_do_teto': pedra_do_teto(),
        'bau': abrir('UNUSED/other/chest2_closed', ANTIGO),
        'reliquia': bau_de_reliquia(),
        'descanso': fogueira(),
        'assento': assento(),
        'aventureiro': aventureiro(),
        'porta_secreta': abrir('dngn/doors/open_door'),
        'escada_fechada': porta_da_escada(aberta=False),
        'escada_aberta': porta_da_escada(aberta=True),
    }


# Enfeites: sem efeito no jogo. O pacote não tem teia, caixa, osso nem estalactite, então são próprios.
# Cada desenho fica baixo ou encostado na borda, para não parecer que fecha a passagem.
CONTORNO = '#14110f'


def tela():
    im = Image.new('RGBA', (32, 32))
    return im, ImageDraw.Draw(im)


def aventureiro():
    """Viajante de capuz verde e casaco marrom, com a tocha erguida: alguém perdido, não um inimigo."""
    pecas = ['cloak/brown', 'base/human_m', 'boots/middle_brown3', 'legs/pants_short_brown', 'body/frodo',
             'head/hood_green2', 'hand2/misc/torch']
    return empilhar(*(f'player/{p}' for p in pecas))


def teia():
    """Presa no canto de cima, à esquerda; o jogo espelha para o outro canto."""
    im, d = tela()
    fio, claro = (205, 210, 220, 150), (225, 230, 240, 190)
    pontas = [(25, 0), (23, 8), (17, 17), (8, 23), (0, 25)]
    for p in pontas:
        d.line((0, 0, *p), fill=fio)
    for f in (0.3, 0.52, 0.74, 0.94):
        nos = [(round(x * f), round(y * f)) for x, y in pontas]
        for (x1, y1), (x2, y2) in zip(nos, nos[1:]):
            # O fio cede para o lado do canto.
            meio = (round((x1 + x2) / 2 * 0.9), round((y1 + y2) / 2 * 0.9))
            d.line((x1, y1, *meio, x2, y2), fill=claro if f < 0.6 else fio)
    return im


def rachadura(*tracos):
    im, d = tela()
    for t in tracos:
        d.line([(x + 1, y + 1) for x, y in t], fill=(255, 255, 255, 45))
    for t in tracos:
        d.line(t, fill=(8, 8, 12, 215))
    # Mais larga onde os traços se encontram.
    x, y = tracos[0][len(tracos[0]) // 2]
    d.rectangle((x, y, x + 1, y + 1), fill=(8, 8, 12, 215))
    return im


def osso(d, x1, y1, x2, y2):
    """Osso comprido com as duas cabeças."""
    for cor, largura, r in ((CONTORNO, 4, 2), ('#d8cfb4', 2, 1)):
        d.line((x1, y1, x2, y2), fill=cor, width=largura)
        for x, y in ((x1, y1), (x2, y2)):
            d.rectangle((x - r, y - r, x + r, y + r), fill=cor)


def cranio(d, x, y):
    d.ellipse((x, y, x + 10, y + 8), fill='#d8cfb4', outline=CONTORNO)
    d.rectangle((x + 3, y + 7, x + 7, y + 10), fill='#c2b797', outline=CONTORNO)
    d.rectangle((x + 2, y + 4, x + 3, y + 5), fill=CONTORNO)
    d.rectangle((x + 7, y + 4, x + 8, y + 5), fill=CONTORNO)
    d.point((x + 5, y + 6), fill=CONTORNO)
    d.line((x + 3, y + 1, x + 6, y + 1), fill='#efe8d2')


def ossos(variacao):
    im, d = tela()
    if variacao == 0:
        osso(d, 14, 24, 25, 18)
        osso(d, 19, 7, 23, 12)
        cranio(d, 5, 11)
    elif variacao == 1:
        osso(d, 5, 12, 14, 8)
        osso(d, 19, 22, 27, 25)
        # Costelas
        d.line((9, 21, 18, 17), fill=CONTORNO, width=3)
        d.line((9, 21, 18, 17), fill='#d8cfb4')
        for i in range(4):
            x, y = 10 + i * 2, 21 - i
            d.line((x, y, x + 2, y + 5), fill='#b9ae8e')
    else:
        osso(d, 8, 20, 17, 23)
        cranio(d, 17, 12)
    return im


def caixa(quebrada=False):
    im, d = tela()
    d.ellipse((5, 20, 28, 27), fill=(0, 0, 0, 90))
    d.rectangle((7, 5, 24, 23), fill='#6b4a28', outline=CONTORNO)
    for y in (10, 15):
        d.line((8, y, 23, y), fill='#3d2813')
    d.line((8, 6, 23, 6), fill='#94693a')
    for x in (8, 21):
        d.rectangle((x, 6, x + 2, 22), fill='#83592f')
        d.point([(x + 1, 8), (x + 1, 20)], fill='#c9b48a')
    if quebrada:
        d.polygon(((12, 5), (20, 5), (18, 11), (16, 9), (13, 13)), fill='#1c120a')
        d.line((20, 26, 28, 23), fill=CONTORNO, width=3)
        d.line((20, 26, 28, 23), fill='#83592f')
    else:
        d.line((11, 21, 20, 8), fill='#83592f', width=2)
    return im


def barril():
    im, d = tela()
    d.ellipse((6, 20, 27, 28), fill=(0, 0, 0, 90))
    d.polygon(((10, 6), (21, 6), (24, 12), (24, 18), (21, 25), (10, 25), (7, 18), (7, 12)), fill='#6e4726', outline=CONTORNO)
    for x in (12, 16, 20):
        d.line((x, 8, x, 24), fill='#4a2d16')
    d.line((9, 12, 9, 18), fill='#95653a')
    for y in (11, 20):
        d.line((8, y, 23, y), fill='#8a8d94')
        d.line((8, y + 1, 23, y + 1), fill='#43464d')
    d.ellipse((9, 3, 22, 9), fill='#83592f', outline=CONTORNO)
    return im


def tabuas():
    im, d = tela()
    for (a, b), cor in ((((5, 21), (22, 13)), '#6b4a28'), (((11, 11), (25, 22)), '#83592f'), (((6, 26), (16, 25)), '#5a3c1f')):
        d.line((*a, *b), fill=CONTORNO, width=5)
        d.line((*a, *b), fill=cor, width=3)
    d.point([(8, 20), (20, 14), (13, 13), (23, 20)], fill='#c9b48a')
    return im


def vaso(quebrado=False):
    im, d = tela()
    barro, luz = '#9a5b3a', '#c07e55'
    if quebrado:
        d.pieslice((8, 10, 22, 24), 0, 180, fill=barro, outline=CONTORNO)
        d.polygon(((8, 17), (11, 13), (14, 17), (18, 14), (22, 17)), fill=barro)
        for x, y in ((4, 23), (24, 22), (20, 26)):
            d.polygon(((x, y), (x + 4, y - 2), (x + 3, y + 2)), fill=luz, outline=CONTORNO)
        return im
    d.ellipse((8, 20, 25, 27), fill=(0, 0, 0, 90))
    d.ellipse((8, 9, 23, 25), fill=barro, outline=CONTORNO)
    d.rectangle((12, 6, 19, 10), fill=barro, outline=CONTORNO)
    d.line((11, 5, 20, 5), fill=luz)
    d.line((11, 14, 11, 19), fill=luz)
    d.line((10, 17, 21, 17), fill='#5f3520')
    return im


def pedras(cor, luz, variacao):
    im, d = tela()
    lugares = [((6, 18, 13, 24), (15, 21, 19, 24), (20, 13, 25, 17)), ((8, 9, 12, 12), (16, 15, 25, 22), (9, 22, 13, 25))][variacao]
    for x1, y1, x2, y2 in lugares:
        d.ellipse((x1, y1 + 2, x2 + 2, y2 + 2), fill=(0, 0, 0, 90))
        d.ellipse((x1, y1, x2, y2), fill=cor, outline=CONTORNO)
        d.line((x1 + 2, y1 + 1, x2 - 2, y1 + 1), fill=luz)
    return im


def pontas(cor, luz, variacao):
    """Estalactites: descem da parede de cima."""
    im, d = tela()
    for x, largura, altura in [((2, 6, 11), (9, 4, 7), (14, 7, 15), (23, 5, 9)), ((4, 5, 8), (11, 6, 13), (19, 4, 6), (24, 6, 12))][variacao]:
        meio = x + largura // 2
        d.polygon(((x, 0), (x + largura, 0), (meio, altura)), fill=cor, outline=CONTORNO)
        d.line((x + 2, 0, meio, altura - 3), fill=luz)
    return im


def cogumelos():
    im, d = tela()
    for x, y, r in ((7, 19, 4), (15, 15, 5), (22, 22, 3)):
        d.rectangle((x - 1, y, x + 1, y + r + 2), fill='#cbbd9c', outline=CONTORNO)
        d.pieslice((x - r, y - r, x + r, y + r), 180, 360, fill='#a5432f', outline=CONTORNO)
        d.point([(x - 1, y - r + 2), (x + 1, y - 2)], fill='#ecdcc0')
    return im


def velas():
    im, d = tela()
    d.ellipse((8, 20, 24, 26), fill='#b8ad92')
    for x, y in ((10, 14), (15, 10), (20, 16)):
        d.rectangle((x, y, x + 3, 23), fill='#d9d0b6', outline=CONTORNO)
        d.point((x + 1, y - 1), fill=CONTORNO)
    return im


def conchas():
    im, d = tela()
    for x, y, cor in ((7, 18, '#d9b8a4'), (19, 12, '#cfc7b4')):
        d.pieslice((x, y, x + 8, y + 9), 180, 360, fill=cor, outline=CONTORNO)
        for i in (2, 4, 6):
            d.line((x + 4, y + 4, x + i, y + 1), fill='#8d6f62')
    d.line((17, 23, 25, 23), fill='#c9673f', width=2)
    d.line((21, 19, 21, 23), fill='#c9673f', width=2)
    d.line((21, 23, 18, 27), fill='#c9673f')
    d.line((21, 23, 24, 27), fill='#c9673f')
    return im


def algas():
    """Fitas que sobem do chão alagado."""
    im, d = tela()
    for x, topo, cor in ((8, 15, '#2f6b46'), (12, 8, '#3f8a5a'), (17, 5, '#2f6b46'), (21, 11, '#3f8a5a'), (25, 17, '#2f6b46')):
        for y in range(topo, 27):
            onda = (0, 1, 1, 0, -1, -1)[(y + x) % 6]
            d.line((x + onda - 1, y, x + onda + 2, y), fill=CONTORNO)
            d.line((x + onda, y, x + onda + 1, y), fill=cor)
    return im


def estandarte(pano='#7a2620', dobra='#a03a2e'):
    im, d = tela()
    d.line((7, 4, 24, 4), fill=CONTORNO, width=3)
    d.line((7, 4, 24, 4), fill='#83592f')
    d.polygon(((9, 6), (22, 6), (22, 22), (19, 19), (17, 26), (14, 21), (11, 24), (9, 18)), fill=pano, outline=CONTORNO)
    d.line((10, 7, 10, 17), fill=dobra)
    # Olho tosco no pano
    d.ellipse((12, 10, 19, 15), fill='#c9a14a')
    d.rectangle((15, 11, 16, 14), fill=CONTORNO)
    return im


def correntes():
    im, d = tela()
    for x, fim in ((10, 22), (21, 15)):
        d.rectangle((x - 2, 3, x + 2, 5), fill='#5b5e66', outline=CONTORNO)
        for y in range(6, fim, 4):
            d.rectangle((x - 1, y, x + 1, y + 3), outline='#8a8d94')
            d.point((x + 2, y + 2), fill=CONTORNO)
        d.arc((x - 3, fim, x + 3, fim + 6), 0, 360, fill='#8a8d94')
    return im


def folhas():
    im, d = tela()
    for x, y, cor in ((6, 10, '#8a6a2c'), (13, 20, '#a5502c'), (21, 8, '#6f7a34'), (24, 21, '#8a6a2c'), (9, 26, '#6f7a34'), (17, 13, '#a5502c')):
        d.polygon(((x - 2, y), (x, y - 2), (x + 3, y - 1), (x + 1, y + 2)), fill=cor)
        d.line((x - 2, y + 1, x + 2, y - 1), fill='#3a2c16')
    return im


def toco():
    im, d = tela()
    d.ellipse((6, 19, 26, 28), fill=(0, 0, 0, 90))
    d.polygon(((9, 12), (23, 12), (23, 20), (27, 25), (20, 24), (15, 27), (11, 24), (5, 25), (9, 20)), fill='#5d4226', outline=CONTORNO)
    for x in (12, 16, 20):
        d.line((x, 14, x, 22), fill='#402b17')
    d.ellipse((8, 7, 24, 15), fill='#a98552', outline=CONTORNO)
    d.ellipse((12, 9, 20, 13), outline='#7a5c35')
    d.point((16, 11), fill='#5d4226')
    return im


def cipos(variacao):
    """Descem da parede de cima, como as estalactites."""
    im, d = tela()
    for x, fim in (((4, 13), (9, 7), (17, 16), (25, 10)), ((6, 8), (14, 14), (20, 6), (27, 12)))[variacao]:
        d.line((x, 0, x, fim), fill='#182410', width=2)
        for y in range(3, fim, 4):
            lado = 1 if y % 8 < 4 else -1
            d.line((x, y, x + 3 * lado, y + 1), fill='#a3c255')
    return im


def engrenagem():
    """Roda dentada caída no chão."""
    im, d = tela()
    d.ellipse((9, 15, 25, 26), fill=(0, 0, 0, 90))
    for x, y in ((15, 11), (22, 14), (22, 21), (15, 24), (8, 21), (8, 14)):
        d.rectangle((x, y, x + 3, y + 3), fill='#6f747b', outline=CONTORNO)
    d.ellipse((9, 13, 24, 25), fill='#80868e', outline=CONTORNO)
    d.ellipse((14, 17, 19, 21), fill='#3a3d42', outline=CONTORNO)
    d.arc((10, 14, 23, 24), 200, 290, fill='#b6bcc4')
    return im


def cinzas():
    im, d = tela()
    d.ellipse((7, 14, 25, 25), fill=(20, 17, 18, 120))
    for x, y in ((9, 18), (13, 15), (16, 21), (20, 17), (22, 21), (12, 22)):
        d.rectangle((x, y, x + 2, y + 1), fill='#4d4645')
        d.point((x, y), fill='#7d7472')
    return im


def encolher(im, lado):
    """Assenta na parte de baixo do centro, menor."""
    peca = im.resize((lado, lado), Image.Resampling.NEAREST)
    base = Image.new('RGBA', (32, 32))
    base.alpha_composite(peca, ((32 - lado) // 2, (32 - lado) // 2))
    return base


def enfeites():
    coluna = lambda i: abrir(f'dngn/statues/crumbled_column_{i}')
    return {
        'teia': teia(),
        'rachadura0': rachadura([(3, 9), (9, 12), (13, 11), (18, 17), (24, 18), (28, 23)], [(13, 11), (15, 5), (19, 3)], [(18, 17), (16, 23), (18, 28)]),
        'rachadura1': rachadura([(26, 4), (21, 9), (22, 14), (14, 19), (11, 26)], [(22, 14), (28, 17)], [(14, 19), (7, 17), (4, 19)]),
        'fenda0': rachadura([(12, 0), (14, 6), (11, 11), (15, 17), (13, 24)], [(11, 11), (6, 14)], [(15, 17), (20, 20)]),
        'fenda1': rachadura([(22, 2), (18, 8), (20, 13), (15, 18), (16, 27)], [(20, 13), (26, 16)]),
        **{f'ossos{i}': ossos(i) for i in range(3)},
        'caixa0': caixa(),
        'caixa1': caixa(quebrada=True),
        'barril': barril(),
        'tabuas': tabuas(),
        'vaso0': vaso(),
        'vaso1': vaso(quebrado=True),
        **{f'pedras{i}': pedras('#6d6a66', '#9a9690', i) for i in range(2)},
        **{f'neve{i}': pedras('#b9d3e2', '#eaf6fc', i) for i in range(2)},
        **{f'estalactites{i}': pontas('#5b544c', '#8b8276', i) for i in range(2)},
        **{f'pingentes{i}': pontas('#9cc9e2', '#e6f6ff', i) for i in range(2)},
        'cogumelos': cogumelos(),
        'velas': velas(),
        'conchas': conchas(),
        'algas': algas(),
        'musgo0': clarear(abrir('UNUSED/other/mold_large1', ANTIGO), 0.75, 0.6),
        'musgo1': clarear(abrir('UNUSED/other/mold_large3', ANTIGO), 0.75, 0.6),
        'coluna0': coluna(4),
        'coluna1': coluna(6),
        'arbusto': encolher(abrir('mon/fungi_plants/bush2'), 24),
        'raizes': encolher(abrir('mon/fungi_plants/plant_crypt'), 24),
        'cristal0': encolher(abrir('mon/statues/block_of_ice'), 22),
        'cristal1': encolher(abrir('mon/statues/block_of_ice2'), 22),
        'folhas': folhas(),
        'toco': toco(),
        **{f'cipos{i}': cipos(i) for i in range(2)},
        'samambaia': encolher(abrir('mon/fungi_plants/briar_patch'), 22),
        **{f'basalto{i}': pedras('#3b3335', '#6b5c5a', i) for i in range(2)},
        **{f'pontas_basalto{i}': pontas('#2f282b', '#6a3a2e', i) for i in range(2)},
        'cinzas': cinzas(),
        'bigorna': bigorna(),
        'lingotes': lingotes(),
        'colunas_basalto': colunas_basalto(),
        'vertebras': vertebras(),
        'veio': veio(),
        'fornalha': fornalha(),
        'cranio_dragao': cranio_dragao(),
        **{f'lava{i}': lava(i) for i in range(4)},
        # Cidadela de Ferro
        **{f'sucata{i}': pedras('#4c5258', '#9aa2aa', i) for i in range(2)},
        'engrenagem': engrenagem(),
        # Corte dos Elfos Sombrios
        **{f'cristal_sombrio{i}': trocar_cor(encolher(abrir(f'mon/statues/block_of_ice{"" if i == 0 else "2"}'), 22), lambda h, s, v: True, lambda h, s, v: (278, s + 0.35, v * 0.8)) for i in range(2)},
        **{f'pedras_sombrias{i}': pedras('#352d40', '#6c5a80', i) for i in range(2)},
        'estandarte_elfo': estandarte('#3e2357', '#5d3a80'),
        # Abismo
        **{f'pedras_rubras{i}': pedras('#4a2422', '#8a4436', i) for i in range(2)},
        'estandarte_rubro': estandarte('#5a1414', '#8a2420'),
        # Salão dos Deuses
        **{f'pedras_douradas{i}': pedras('#b9a46e', '#efe0b0', i) for i in range(2)},
        **{f'pontas_marmore{i}': pontas('#cfc6ae', '#fbf3dc', i) for i in range(2)},
        'estandarte_celeste': estandarte('#d9d2bd', '#f4eedd'),
        'estandarte': estandarte(),
        'correntes': correntes(),
    }


# Coração do Vulcão: o que há nas salas com tema, na visão de cima.
def bigorna():
    im, d = tela()
    d.ellipse((6, 22, 27, 29), fill=(0, 0, 0, 90))
    d.rectangle((11, 19, 21, 26), fill='#6b4a28', outline=CONTORNO)
    d.line((13, 21, 13, 25), fill='#8a6338')
    d.polygon(((3, 9), (9, 8), (24, 8), (24, 13), (19, 14), (20, 18), (12, 18), (13, 14), (8, 13)), fill='#70757f', outline=CONTORNO)
    d.line((9, 9, 23, 9), fill='#a4abb8')
    d.line((14, 6, 24, 3), fill='#8a5c30', width=2)
    d.rectangle((11, 4, 15, 8), fill='#555a63', outline=CONTORNO)
    return im


def lingotes():
    im, d = tela()
    d.ellipse((4, 21, 29, 29), fill=(0, 0, 0, 90))
    for x, y, cor, luz in ((4, 19, '#70757f', '#a4abb8'), (16, 19, '#70757f', '#a4abb8'), (10, 12, '#b5673a', '#e39a62')):
        d.polygon(((x + 2, y), (x + 9, y), (x + 11, y + 7), (x, y + 7)), fill=cor, outline=CONTORNO)
        d.line((x + 3, y + 1, x + 8, y + 1), fill=luz)
    return im


def colunas_basalto():
    im, d = tela()
    d.ellipse((3, 22, 29, 30), fill=(0, 0, 0, 90))
    for x, y in ((11, 1), (4, 7), (18, 6), (11, 13), (22, 16), (3, 18)):
        d.rectangle((x, y + 3, x + 7, 27), fill='#463b3c', outline=CONTORNO)
        d.line((x + 2, y + 6, x + 2, 26), fill='#5f5152')
        d.polygon(((x + 2, y), (x + 5, y), (x + 7, y + 3), (x + 5, y + 6), (x + 2, y + 6), (x, y + 3)), fill='#8d7d77', outline=CONTORNO)
    return im


def vertebras():
    im, d = tela()
    for x, y in ((4, 12), (17, 16)):
        d.ellipse((x, y + 8, x + 12, y + 13), fill=(0, 0, 0, 90))
        d.polygon(((x, y + 5), (x + 4, y + 3), (x + 6, y - 3), (x + 8, y + 3), (x + 12, y + 5), (x + 8, y + 7), (x + 8, y + 11), (x + 4, y + 11), (x + 4, y + 7)), fill='#b5aa8a', outline=CONTORNO)
        d.point([(x + 6, y), (x + 6, y + 2), (x + 5, y + 5), (x + 6, y + 5)], fill='#e6dcbc')
    return im


def veio():
    im = Image.new('RGBA', (32, 32))
    d = ImageDraw.Draw(im)
    ramos = ([(20, 2), (17, 8), (20, 13), (14, 18), (16, 24), (12, 30)], [(20, 13), (25, 17)], [(14, 18), (8, 21)])
    for cor, largura in (('#7c1f0e', 4), ('#f0761c', 2), ('#ffe07a', 1)):
        for ramo in ramos:
            d.line(ramo, fill=cor, width=largura)
    return im


def lava(variacao):
    """Emenda com ela mesma e com as outras: o desenho é o mesmo, só o grão muda."""
    rng = random.Random(variacao)
    im = Image.new('RGBA', (32, 32))
    for y in range(32):
        for x in range(32):
            a, b = x / 32 * 2 * math.pi, y / 32 * 2 * math.pi
            v = math.sin(a + 1.3 * math.sin(2 * b)) + 0.7 * math.sin(3 * b + a + 1.1 * math.sin(2 * a)) + (rng.random() - 0.5) * 0.5
            cor = '#8a2410' if v > 1.15 else '#c9431a' if v > 0.6 else '#f0761c' if v > -0.1 else '#ffa62e' if v > -0.9 else '#ffe07a'
            im.putpixel((x, y), ImageColor.getrgb(cor) + (255,))
    return im


def fornalha():
    im, d = tela()
    d.rectangle((2, 3, 29, 30), fill='#6e4a40', outline=CONTORNO)
    for y in range(8, 30, 5):
        d.line((3, y, 28, y), fill='#4c312a')
    d.rectangle((0, 7, 31, 11), fill='#70757f', outline=CONTORNO)
    d.line((1, 8, 30, 8), fill='#a4abb8')
    d.pieslice((7, 13, 24, 32), 180, 360, fill='#b8321a', outline=CONTORNO)
    d.rectangle((7, 22, 24, 29), fill='#b8321a')
    d.polygon(((9, 29), (11, 20), (14, 24), (16, 16), (19, 23), (21, 20), (23, 29)), fill='#ffa62e')
    d.polygon(((12, 29), (16, 22), (20, 29)), fill='#ffe07a')
    for x in (10, 15, 20):
        d.line((x, 15, x, 29), fill='#33363c')
    return im


def cranio_dragao():
    im, d = tela()
    for x1, y1, x2, y2 in ((21, 9, 31, 2), (23, 12, 31, 10), (22, 16, 30, 18)):
        d.line((x1, y1, x2, y2), fill=CONTORNO, width=4)
        d.line((x1, y1, x2, y2), fill='#978b6c', width=2)
    d.polygon(((1, 15), (11, 9), (18, 6), (25, 9), (25, 18), (16, 20), (2, 20)), fill='#b5aa8a', outline=CONTORNO)
    d.polygon(((3, 25), (17, 23), (23, 18), (24, 22), (18, 28), (4, 28)), fill='#978b6c', outline=CONTORNO)
    d.line((5, 14, 17, 8), fill='#e6dcbc')
    d.polygon(((14, 13), (20, 11), (20, 15), (15, 16)), fill='#17110d')
    d.point([(17, 13), (18, 13)], fill='#ffa62e')
    for x in (4, 8, 12, 15):
        d.line((x, 20, x, 23), fill='#e6dcbc')
    return im


def alagar(im):
    """Água rasa por cima do piso."""
    agua = clarear(abrir('dngn/water/shallow_water'), 1.2)
    return Image.blend(clarear(im, 2.2), agua, 0.5)


def cenario():
    """Quatro pisos, quatro paredes e quatro tetos por bioma."""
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
        'bosque': (
            tiles('floor/lair', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (52, s * 0.42, v * 2.2))),
            tiles('wall/lair', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (125, s * 0.55, v * 0.42))),
        ),
        'vulcao': (
            tiles('floor/volcanic_floor', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (14, 0.28, v * 1.9 + 0.08))),
            tiles('wall/volcanic_wall', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (12, 0.75, v * 0.62))),
        ),
        'cidadela': (
            tiles('floor/mesh', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (210, 0.12, v * 2.3 + 0.06))),
            tiles('wall/lab-metal', (0, 2, 3, 4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (212, 0.15, v * 0.8))),
        ),
        'abismo': (
            tiles('floor/demonic_red', range(1, 5), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (8, 0.3, v * 1.5 + 0.06))),
            tiles('wall/hell', ('01', '02', '03', '04'), lambda im: clarear(im, 0.6, 0.9)),
        ),
        'deuses': (
            tiles('floor/white_marble', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (42, 0.1, v * 0.95))),
            tiles('wall/church', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (40, 0.45, v * 0.55))),
        ),
        'elfos': (
            tiles('floor/limestone', range(4), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (268, 0.22, v * 0.62))),
            tiles('wall/cobalt_stone', ('01', '02', '03', '04'), lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (282, s * 0.6, v * 0.55))),
        ),
    }
    # Só a primeira pessoa mostra o teto. Nunca é a pedra da parede: sem isso, a quina de cima some.
    def tingir(matiz, saturacao, brilho):
        return lambda im: trocar_cor(im, lambda h, s, v: True, lambda h, s, v: (matiz, saturacao, v * brilho))

    tetos = {
        'goblins': tiles('floor/mud', range(4), lambda im: clarear(im, 2.6, 0.8)),
        'catacumbas': tiles('wall/stone_gray', range(4), tingir(45, 0.1, 0.75)),
        'gelo': tiles('floor/frozen', range(4), lambda im: clarear(im, 1.15, 0.6)),
        'ruinas': tiles('wall/relief', range(4), tingir(110, 0.2, 0.75)),
        'bosque': tiles('floor/moss', range(4), tingir(105, 0.45, 1.5)),
        'vulcao': tiles('wall/pebble_red', range(4), tingir(16, 0.35, 0.8)),
        'cidadela': tiles('wall/stone2_dark', range(4), tingir(212, 0.15, 1)),
        'elfos': tiles('floor/marble_floor', range(1, 5), tingir(275, 0.45, 1.5)),
        'abismo': tiles('floor/floor_nerves', range(4), tingir(4, 0.6, 1.5)),
        'deuses': tiles('wall/stone2_gray', range(4), tingir(42, 0.3, 0.9)),
    }

    saida = {}
    for bioma, (pisos, paredes) in biomas.items():
        for tipo, variacoes in (('chao', pisos), ('parede', paredes), ('teto', tetos[bioma])):
            for i, t in enumerate(variacoes):
                saida[f'{bioma}/{tipo}{i}'] = t
    return saida


# Viagens: telas cheias entre a cidade e a torre, desenhadas aqui (o pacote não tem paisagens).
# Em pé, como o celular: 90 × 160, ampliadas sem borrar.
LARGURA, ALTURA, HORIZONTE = 90, 160, 100
LUZ = (240, 207, 122)
FOGO = (240, 160, 60)


def misturar(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def brilho(im, centro, raio, cor, forca=0.6):
    """Halo de luz em volta de `centro`, mais forte no meio."""
    halo = Image.new('RGBA', im.size)
    px = halo.load()
    cx, cy = centro
    for y in range(max(0, cy - raio), min(im.height, cy + raio + 1)):
        for x in range(max(0, cx - raio), min(im.width, cx + raio + 1)):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / raio
            if d < 1:
                px[x, y] = (*cor, round(255 * forca * (1 - d) ** 2))
    im.alpha_composite(halo)


def ceu_e_estrada(rng, cima, baixo):
    """Céu de noite com estrelas, chão de mato e a estrada que some no horizonte."""
    im = Image.new('RGBA', (LARGURA, ALTURA))
    d = ImageDraw.Draw(im)
    for y in range(HORIZONTE):
        d.line([(0, y), (LARGURA, y)], fill=misturar(cima, baixo, y / HORIZONTE))
    for _ in range(70):
        x, y = rng.randrange(LARGURA), rng.randrange(HORIZONTE - 20)
        d.point((x, y), fill=misturar((90, 100, 130), (230, 235, 255), rng.random()))
    for y in range(HORIZONTE, ALTURA):
        t = (y - HORIZONTE) / (ALTURA - HORIZONTE)
        d.line([(0, y), (LARGURA, y)], fill=misturar((26, 34, 30), (18, 24, 20), t))
        meia = 1 + t * 26
        esquerda, direita = round(LARGURA / 2 - meia), round(LARGURA / 2 + meia)
        d.line([(esquerda, y), (direita, y)], fill=misturar((58, 48, 40), (112, 92, 64), t))
        d.point((esquerda, y), fill=misturar((40, 34, 28), (70, 58, 42), t))
        d.point((direita, y), fill=misturar((40, 34, 28), (70, 58, 42), t))
        # Pedras na estrada e tufos de mato, mais perto mais visíveis.
        if rng.random() < t * 0.9:
            d.point((rng.randint(esquerda + 1, max(esquerda + 1, direita - 1)), y), fill=misturar((90, 76, 56), (150, 128, 92), t))
        if rng.random() < 0.5:
            x = rng.choice([rng.randrange(0, max(1, esquerda - 1)), rng.randrange(min(LARGURA - 1, direita + 2), LARGURA)])
            d.point((x, y), fill=misturar((34, 48, 36), (52, 74, 50), t))
    return im, d


def estrada_cidade():
    """Uma cidade de casas, não um castelo: telhados de alturas variadas atrás de um muro baixo, um campanário fino
    fora do centro e o portão aceso no fim da estrada."""
    rng = random.Random(11)
    im, d = ceu_e_estrada(rng, (10, 12, 26), (52, 36, 52))
    brilho(im, (45, HORIZONTE), 40, (255, 170, 90), 0.35)
    d = ImageDraw.Draw(im)
    d.ellipse([12, 14, 21, 23], fill=(232, 226, 200))
    d.ellipse([10, 12, 18, 20], fill=(16, 18, 34))
    parede, telhados = (34, 30, 42), [(92, 50, 48), (104, 62, 44), (80, 56, 70)]
    base = HORIZONTE - 4
    # Duas fileiras de casas: as de trás mais escuras, para dar fundo.
    for fileira, (y0, escurecer) in enumerate(((base - 4, 0.7), (base, 1.0))):
        x = 4 + fileira * 3
        while x < LARGURA - 4:
            larg, alt = rng.randint(6, 9), rng.randint(6, 11 - fileira * 2)
            cor = misturar((0, 0, 0), parede, escurecer)
            d.rectangle([x, y0 - alt, x + larg - 1, y0], fill=cor)
            telhado = misturar((0, 0, 0), rng.choice(telhados), escurecer)
            d.polygon([(x - 1, y0 - alt), (x + larg, y0 - alt), (x + (larg - 1) / 2, y0 - alt - larg // 2 - 1)], fill=telhado)
            if rng.random() < 0.4:
                cx = x + rng.randint(1, larg - 2)
                d.rectangle([cx, y0 - alt - 3, cx, y0 - alt - 1], fill=cor)
                d.point((cx + 1, y0 - alt - 5), fill=(70, 66, 80))
            for _ in range(rng.randint(1, 2)):
                d.point((x + rng.randint(1, larg - 2), y0 - rng.randint(2, max(2, alt - 2))), fill=rng.choice([LUZ, FOGO]))
            x += larg + rng.randint(0, 1)
    # Campanário fino, à direita do portão: marca a cidade sem virar torre de castelo.
    d.rectangle([62, base - 22, 65, base], fill=parede)
    d.polygon([(61, base - 22), (66, base - 22), (63.5, base - 29)], fill=telhados[0])
    d.point((63, base - 18), fill=LUZ)
    # Muro baixo da cidade e o portão aceso.
    d.rectangle([0, base + 1, LARGURA, HORIZONTE - 1], fill=(36, 32, 42))
    d.rectangle([42, base - 2, 48, HORIZONTE - 1], fill=(36, 32, 42))
    d.rectangle([43, base, 47, HORIZONTE - 1], fill=FOGO)
    return im


def estrada_torre():
    rng = random.Random(23)
    im, d = ceu_e_estrada(rng, (6, 8, 20), (26, 30, 52))
    brilho(im, (45, 10), 26, LUZ, 0.55)
    d = ImageDraw.Draw(im)
    pedra, claro, escuro = (42, 38, 50), (60, 55, 70), (26, 24, 32)
    for y in range(6, HORIZONTE):
        t = (y - 6) / (HORIZONTE - 6)
        meia = 4 + t * 5
        esquerda, direita = round(45 - meia), round(45 + meia)
        d.line([(esquerda, y), (direita, y)], fill=pedra)
        d.point((esquerda, y), fill=claro)
        d.point((esquerda + 1, y), fill=claro)
        d.point((direita, y), fill=escuro)
        if y % 5 == 0:
            d.line([(esquerda + 2, y), (direita - 1, y)], fill=escuro)
    for x in range(41, 50, 2):
        d.point((x, 5), fill=pedra)
    for y in (24, 38, 52, 66, 80):
        d.point((45 + rng.choice([-2, 0, 2]), y), fill=LUZ)
    # Nuvens passando na frente da torre.
    for y, x0, x1 in ((34, 20, 58), (35, 16, 64), (36, 24, 54), (58, 40, 80), (59, 36, 86)):
        d.line([(x0, y), (x1, y)], fill=(44, 48, 72))
    d.rectangle([43, HORIZONTE - 6, 47, HORIZONTE - 1], fill=FOGO)
    d.point((45, HORIZONTE - 7), fill=FOGO)
    return im


def escada_torre():
    """Dentro da torre: a escada de pedra sobe até uma porta acesa, entre duas tochas."""
    im = Image.new('RGBA', (LARGURA, ALTURA), (12, 10, 16, 255))
    d = ImageDraw.Draw(im)
    pedra, junta = (44, 40, 52), (24, 21, 30)
    for y in range(ALTURA):
        for x in range(LARGURA):
            linha = y // 6
            if y % 6 == 0 or (x + (linha % 2) * 5) % 10 == 0:
                d.point((x, y), fill=junta)
            else:
                d.point((x, y), fill=pedra)
    topo, base = 36, ALTURA
    for y in range(topo, base):
        t = (y - topo) / (base - topo)
        meia = 8 + t * 34
        degrau = (y - topo) % max(2, round(3 + t * 9))
        cor = misturar((70, 64, 80), (120, 110, 128), t) if degrau < max(1, round(1 + t * 5)) else misturar((40, 36, 48), (74, 66, 82), t)
        d.line([(round(45 - meia), y), (round(45 + meia), y)], fill=cor)
    d.rectangle([39, topo - 18, 51, topo], fill=(20, 16, 18))
    d.pieslice([39, topo - 24, 51, topo - 12], 180, 360, fill=(20, 16, 18))
    d.rectangle([41, topo - 16, 49, topo], fill=misturar(LUZ, FOGO, 0.4))
    d.pieslice([41, topo - 22, 49, topo - 12], 180, 360, fill=misturar(LUZ, FOGO, 0.4))
    brilho(im, (45, topo - 8), 22, LUZ, 0.5)
    for x in (12, 77):
        brilho(im, (x, 74), 20, FOGO, 0.55)
        d = ImageDraw.Draw(im)
        d.rectangle([x - 1, 76, x + 1, 84], fill=(80, 54, 34))
        d.polygon([(x - 2, 76), (x + 2, 76), (x, 68)], fill=FOGO)
        d.polygon([(x - 1, 76), (x + 1, 76), (x, 71)], fill=LUZ)
    return im


def viagens():
    return {'estrada_cidade': estrada_cidade(), 'estrada_torre': estrada_torre(), 'escada': escada_torre()}


# Letreiros: texto em pixel art, letra preta com contorno dourado. Só as letras que os letreiros usam.
LETRAS = {
    'N': ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
    'o': ['....', '....', '.##.', '#..#', '#..#', '#..#', '.##.'],
    'v': ['.....', '.....', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    'n': ['....', '....', '###.', '#..#', '#..#', '#..#', '#..#'],
    'í': ['.#', '#.', '..', '#.', '#.', '#.', '#.'],
    'e': ['....', '....', '.##.', '#..#', '####', '#...', '.###'],
    'l': ['#', '#', '#', '#', '#', '#', '#'],
    '!': ['#', '#', '#', '#', '#', '.', '#'],
    ' ': ['..', '..', '..', '..', '..', '..', '..'],
}


def letreiro(texto, ponto=2, cor=LUZ, miolo=(12, 10, 16)):
    """Cada ponto da letra vira um bloco `ponto × ponto` preto; em volta, um contorno de 1 ponto (com diagonais)."""
    largura = sum(len(LETRAS[c][0]) + 1 for c in texto) - 1
    im = Image.new('RGBA', (largura * ponto + 2, 7 * ponto + 2))
    d = ImageDraw.Draw(im)
    x0 = 1
    for c in texto:
        for y, linha in enumerate(LETRAS[c]):
            for x, ch in enumerate(linha):
                if ch == '#':
                    d.rectangle([x0 + x * ponto, 1 + y * ponto, x0 + (x + 1) * ponto - 1, 1 + (y + 1) * ponto - 1], fill=miolo)
        x0 += (len(LETRAS[c][0]) + 1) * ponto
    px = im.load()
    borda = [(x, y) for y in range(im.height) for x in range(im.width)
             if px[x, y][3] == 0 and any(0 <= x + dx < im.width and 0 <= y + dy < im.height and px[x + dx, y + dy][3]
                                         for dx in (-1, 0, 1) for dy in (-1, 0, 1))]
    for p in borda:
        d.point(p, fill=cor)
    return im


def letreiros():
    return {'novo_nivel': letreiro('Novo nível!')}


# Itens da mochila: desenho próprio, 16 × 16, para crescer por fator inteiro. Poção é frasco redondo; elixir,
# vidro comprido. `L` é o líquido e `S` a sombra dele; na mista, a metade de cima tem a segunda cor.
FRASCO = """
......cccc......
......cmmc......
......cmmc......
.....cccccc.....
......cvvc......
......cvvc......
....ccvvvvcc....
...cvvLLLLvvc...
..cvLLLLLLLLvc..
..cvLbLLLLLLSc..
..cLbLLLLLLLSc..
..cLLLLLLLLLSc..
..cLLLLLLLLSSc..
...cSLLLLLSSc...
....ccSSSScc....
......cccc......
"""
VIDRO = """
................
......cccc......
......cmmc......
......cmmc......
......cccc......
......cvvc......
.....cvvvvc.....
....cvLLLLvc....
....cLbLLLSc....
....cLbLLLSc....
....cLLLLLSc....
....cLLLLLSc....
....cLLLLSSc....
....cSLLLSSc....
.....cSSSSc.....
......cccc......
"""
CORES_ITEM = {'c': '#14110f', 'm': '#8a5a2b', 'v': '#8fa9b5', 'b': '#ffffff'}


def frasco(desenho, cor, cor_de_cima=None):
    im = Image.new('RGBA', (16, 16))
    d = ImageDraw.Draw(im)
    for y, linha in enumerate(desenho.split()):
        for x, letra in enumerate(linha):
            liquido = cor_de_cima if cor_de_cima and y <= 10 else cor
            if letra == 'L':
                d.point((x, y), fill=liquido)
            elif letra == 'S':
                d.point((x, y), fill=tuple(round(c * 0.6) for c in ImageColor.getrgb(liquido)))
            elif letra in CORES_ITEM:
                d.point((x, y), fill=CORES_ITEM[letra])
    return im


# O botão da mochila, no cabeçalho da torre: couro em três tons, alça em cima, alças de ombro dos lados, aba com
# fivela dourada e bolso.
MOCHILA = """
................
......cccc......
.....ce..ec.....
....cccccccc....
...caaaaaaaac...
..caaaaaaaaaac..
.ecoaaaaaaaaoce.
.eceeeeffeeeece.
.ecooooffooooce.
.ecoccccccccoce.
.ecocaaaaaacoce.
.ecocoooooococe.
.ecoceeeeeecoce.
..coccccccccoc..
..ceeeeeeeeeec..
...cccccccccc...
"""
CORES_MOCHILA = {'c': '#14110f', 'a': '#b07a40', 'o': '#8a5a2b', 'e': '#5e3a1a', 'f': '#f0cf7a'}


# A chave do guardião, no cabeçalho: argola, haste e dentes, no dourado da fechadura da porta.
CHAVE = """
................
....cccc........
...cllaac.......
..clacccac......
..clc..cac......
..cac..cac......
..caccccoc......
...caaaoac......
....cccclac.....
.......clac.....
........clac....
........claacc..
.........claaoc.
........caclacc.
.........cccaoc.
............cc..
"""
CORES_CHAVE = {'c': '#14110f', 'l': '#fff0b8', 'a': '#f0cf7a', 'o': '#b8862e'}


def icone(nome, linhas, cores):
    im = Image.new('RGBA', (16, 16))
    d = ImageDraw.Draw(im)
    for y, linha in enumerate(linhas.split()):
        assert len(linha) == 16, f'linha {y} de {nome} com {len(linha)} pontos'
        for x, letra in enumerate(linha):
            if letra in cores:
                d.point((x, y), fill=cores[letra])
    return im


def itens():
    return {
        'mochila': icone('mochila', MOCHILA, CORES_MOCHILA),
        'chave': icone('chave', CHAVE, CORES_CHAVE),
        'pocao_vida': frasco(FRASCO, '#d02c30'),
        'pocao_mana': frasco(FRASCO, '#2f66e0'),
        'pocao_mista': frasco(FRASCO, '#d02c30', '#2f66e0'),
        'pocao_reviver': frasco(FRASCO, '#f0c030'),
        'elixir_forca': frasco(VIDRO, '#ee7a1e'),
        'elixir_pedra': frasco(VIDRO, '#9a958a'),
        'elixir_arcano': frasco(VIDRO, '#9a52e0'),
        'elixir_espirito': frasco(VIDRO, '#4fd6d0'),
        'elixir_vigor': frasco(VIDRO, '#4cb83c'),
    }



# Peças: um desenho por nome (NOMES_PECA, no motor), com o nome sem acento e espaço virando `_`.
PECAS = {
    'espada': 'item/weapon/long_sword1',
    'adaga': 'item/weapon/dagger',
    'arco': 'item/weapon/ranged/longbow1',
    'machado': 'item/weapon/hand_axe1',
    'lanca': 'item/weapon/spear1',
    'cajado': 'item/staff/staff00',
    'varinha': 'item/wand/gem_glass',
    'orbe': 'item/misc/misc_crystal',
    'grimorio': 'item/book/dark_blue',
    'couraca_de_couro': 'item/armour/leather_armour1',
    'cota_de_malha': 'item/armour/scale_mail1',
    'armadura_completa': 'item/armour/plate1',
    'tunica': 'item/armour/robe1',
    'manto_reforcado': 'item/armour/robe2',
    'manto_arcano': 'item/armour/robe_ego2',
}


def pecas():
    icones = {nome: abrir(tile) for nome, tile in PECAS.items()}
    # O manto arcano do boneco é preto com dourado: o ícone, azul no pacote, escurece igual.
    icones['manto_arcano'] = trocar_cor(icones['manto_arcano'], lambda h, s, v: 190 < h < 260, lambda h, s, v: (230, 0.12, v * 0.4))
    return icones


# Arma equipada no boneco: o herói sem a arma da mão direita (`hand1`) e, por cima, a camada da arma, pelo nome da
# peça. Orbe e grimório só existem para a mão esquerda: espelhados, vão para a direita como as outras.
ARMAS_NA_MAO = {
    'espada': 'hand1/long_sword_slant',
    'adaga': 'hand1/dagger',
    'arco': 'hand1/bow',
    'machado': 'hand1/war_axe',
    'lanca': 'hand1/spear2',
    'cajado': 'hand1/staff_mage',
    'varinha': 'hand1/rod_ruby',
    'orbe': 'hand2/misc/light_blue',
    'grimorio': 'hand2/misc/book_blue',
}


def armas_na_mao():
    def camada(tile):
        im = abrir(f'player/{tile}')
        return ImageOps.mirror(im) if tile.startswith('hand2/') else im
    return {nome: camada(tile) for nome, tile in ARMAS_NA_MAO.items()}


# Armadura equipada no boneco: a roupa (`body`) do herói dá lugar a esta, pelo nome da peça. Cada uma traz bota e
# calça, para vestir o corpo todo: Mago e Clérigo andam de túnica, sem calça por baixo.
ARMADURAS_NO_CORPO = {
    'couraca_de_couro': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/leather_short'],
    'cota_de_malha': ['boots/middle_gray', 'legs/leg_armour01', 'body/mesh_black'],
    'armadura_completa': ['boots/middle_gray', 'legs/leg_armour03', 'body/plate_black'],
    'tunica': ['boots/middle_brown3', 'legs/pants_short_brown', 'body/robe_brown3'],
    'manto_reforcado': ['boots/middle_brown3', 'legs/pants_black', 'body/robe_gray2'],
    'manto_arcano': ['boots/middle_brown3', 'legs/pants_black', 'body/robe_black_gold'],
}


def armaduras_no_corpo():
    return {nome: empilhar(*(abrir(f'player/{c}') for c in camadas)) for nome, camadas in ARMADURAS_NO_CORPO.items()}


def todos_os_herois():
    for classe, aparencias in HEROIS.items():
        for i, camadas in enumerate(aparencias):
            yield f'{classe}{i}', camadas, i
    for classe, camadas in AVANCADAS.items():
        for i in range(len(PELES)):
            yield f'{classe}{i}', camadas, i


def montar_herois():
    """
    O boneco inteiro e, para trocar roupa e arma, as partes dele: `atras/` e `frente/` por boneco, a roupa e a arma
    da classe em `partes/` (pelo nome do tile) e o índice em `partes.json`, que a UI lê.
    """
    indice = {}
    for nome, camadas, i in todos_os_herois():
        salvar(heroi(camadas, i), f'herois/{nome}')
        atras, roupa, frente, arma = partes_do_heroi(camadas, i)
        salvar(atras, f'herois/atras/{nome}')
        salvar(frente, f'herois/frente/{nome}')
        indice[nome] = {'roupa': parte(roupa), 'arma': arma and parte(arma)}
    (SAIDA / 'herois' / 'partes.json').write_text(json.dumps(indice, indent=1, sort_keys=True) + '\n', encoding='utf-8')


def parte(tile):
    nome = tile.replace('/', '_')
    salvar(heroi([tile], 0), f'herois/partes/{nome}')
    return nome


def corte():
    """Risco curvo de lâmina: some nas pontas e tem o fio branco."""
    im, _ = tela()
    px = im.load()
    for y in range(32):
        for x in range(32):
            # Entre dois círculos que se cruzam sobra uma lua que afina até as pontas.
            fora = 17 - ((x - 6) ** 2 + (y - 26) ** 2) ** 0.5
            dentro = 20 - ((x - 1) ** 2 + (y - 31) ** 2) ** 0.5
            if fora >= 0 and dentro < 0:
                px[x, y] = (255, 255, 255, 255) if fora < 2 else (170, 192, 210, 255)
    return im


def raio():
    """O risco do pacote tem um ponto de largura: ganha volta laranja para aparecer no celular."""
    risco = trocar_cor(abrir('effect/zap2'), lambda h, s, v: True, lambda h, s, v: (54, s * 0.6, 1))
    volta = Image.new('RGBA', risco.size, '#f0a020')
    volta.putalpha(risco.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    volta.alpha_composite(risco)
    return volta


def golpes():
    """O que cruza a tela na luta. Os que têm ponta apontam para a direita: a UI gira até o alvo."""
    tudo = lambda h, s, v: True
    efeito = lambda nome: abrir(f'effect/{nome}')
    return {
        'corte': corte(),
        'flecha': ImageOps.mirror(efeito('arrow6')),
        'arcano': efeito('magic_dart3'),
        'fogo': efeito('flame1'),
        'gelo': efeito('frost0'),
        'raio': raio(),
        'luz': trocar_cor(efeito('searing_ray3'), tudo, lambda h, s, v: (46, s * 0.55, v + 0.25)),
        'veneno': efeito('cloud_poison0'),
    }


SETA = """
............
.....cc.....
....cbbc....
...cbLLbc...
..cbLLLLbc..
.cbLLLLLLSc.
.cccLLLLccc.
...cLLLSc...
...cLLLSc...
...cLLLSc...
...cSSSSc...
....cccc....
"""


def seta(cor):
    im = Image.new('RGBA', (12, 12))
    tons = {'c': CONTORNO, 'b': '#ffffff', 'L': cor, 'S': tuple(round(c * 0.6) for c in ImageColor.getrgb(cor))}
    for y, linha in enumerate(SETA.split()):
        assert len(linha) == 12, f'linha {y} da seta com {len(linha)} pontos'
        for x, letra in enumerate(linha):
            if letra in tons:
                ImageDraw.Draw(im).point((x, y), fill=tons[letra])
    return im


def floco():
    """Lento pela runa de gelo."""
    im = Image.new('RGBA', (12, 12))
    d = ImageDraw.Draw(im)
    bracos = [((5, 0), (5, 10)), ((0, 5), (10, 5)), ((2, 2), (8, 8)), ((8, 2), (2, 8))]
    for a, b in bracos:
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            d.line((a[0] + dx, a[1] + dy, b[0] + dx, b[1] + dy), fill=CONTORNO)
    for a, b in bracos:
        d.line((*a, *b), fill='#8fdcff')
    d.point([(5, 1), (5, 9), (1, 5), (9, 5), (5, 5)], fill='#ffffff')
    return im


def efeitos():
    """Ícones de 12×12 na carta do lutador, enquanto o efeito dura."""
    def icone(nome):
        im = abrir(f'misc/icons/{nome}')
        im = im.crop(im.getbbox())
        base = Image.new('RGBA', (12, 12))
        base.alpha_composite(im, ((12 - im.width) // 2, (12 - im.height) // 2))
        return base

    # Ferida corta a cura: o coração rachado.
    ferida = icone('heart')
    ImageDraw.Draw(ferida).line([(6, 1), (4, 4), (7, 6), (5, 10)], fill=CONTORNO, width=2)
    return {
        'sobe': seta('#4cc45a'),
        'desce': ImageOps.flip(seta('#e0503c')),
        'ferida': ferida,
        'preso': icone('constricted'),
        'veneno': icone('poison'),
        'gelo': floco(),
    }


# Relíquias: um desenho de 32 × 32 por id (`RELIQUIAS`, no motor). O que o pacote não tem é próprio.
OURO, OURO_CLARO, OURO_ESCURO = '#e0a836', '#ffe28a', '#94651c'
FERRO, FERRO_CLARO, FERRO_ESCURO = '#8d95a3', '#d3dae4', '#565d6b'


def desenhar(pintar):
    im, d = tela()
    pintar(d)
    return contornar(im)


def ampulheta(d):
    d.polygon([(9, 7), (22, 7), (17, 15), (17, 17), (22, 25), (9, 25), (14, 17), (14, 15)], fill='#a9d3e0')
    d.polygon([(12, 11), (19, 11), (16, 15), (15, 15)], fill='#f0c060')
    d.line((15, 15, 15, 24), fill='#f0c060')
    d.polygon([(11, 25), (15, 20), (16, 20), (20, 25)], fill='#f0c060')
    d.line((11, 8, 14, 13), fill='#ffffff')
    for y in (4, 25):
        d.rectangle((7, y, 24, y + 2), fill=OURO)
        d.line((7, y, 24, y), fill=OURO_CLARO)
        d.line((7, y + 2, 24, y + 2), fill=OURO_ESCURO)


def moeda_dragao(d):
    d.ellipse((4, 4, 27, 27), fill=OURO_ESCURO)
    d.ellipse((4, 3, 26, 25), fill=OURO)
    d.ellipse((6, 5, 24, 23), outline=OURO_ESCURO)
    d.arc((4, 3, 26, 25), 170, 280, fill=OURO_CLARO, width=2)
    # Cabeça do dragão de perfil: chifre, focinho e pescoço.
    d.polygon([(11, 21), (10, 14), (13, 10), (9, 7), (16, 9), (22, 13), (21, 16), (16, 16), (17, 21)], fill='#8c2a1c')
    d.line((13, 10, 20, 13), fill='#c8503a')
    d.point([(16, 12)], fill='#fff3b8')


def trevo(d):
    d.line((16, 17, 19, 28), fill=FERRO_ESCURO, width=2)
    for x, y in ((10, 10), (20, 10), (10, 19), (20, 19)):
        d.ellipse((x - 5, y - 5, x + 5, y + 4), fill=FERRO)
        d.ellipse((x - 4, y - 5, x + 2, y), fill=FERRO_CLARO)
    for a, b in (((8, 8), (14, 13)), ((22, 8), (16, 13)), ((8, 20), (14, 15)), ((22, 20), (16, 15))):
        d.line((*a, *b), fill=FERRO_ESCURO)
    d.rectangle((14, 13, 16, 15), fill='#7fe08c')


def chave_mestra(d):
    d.ellipse((4, 3, 16, 15), fill=OURO)
    d.arc((4, 3, 16, 15), 160, 300, fill=OURO_CLARO, width=2)
    d.ellipse((8, 7, 12, 11), fill='#c03a5a')
    d.point([(9, 8)], fill='#ffb0c0')
    d.line((14, 13, 27, 26), fill=OURO, width=3)
    d.line((14, 12, 27, 25), fill=OURO_CLARO)
    d.line((22, 24, 19, 27), fill=OURO_ESCURO, width=3)
    d.line((26, 27, 23, 30), fill=OURO_ESCURO, width=3)


def ima(d):
    d.arc((5, 5, 26, 30), 180, 360, fill='#c8362e', width=7)
    d.rectangle((5, 17, 11, 22), fill='#c8362e')
    d.rectangle((20, 17, 26, 22), fill='#c8362e')
    d.arc((6, 6, 25, 29), 190, 270, fill='#f07a68', width=2)
    for x in (5, 20):
        d.rectangle((x, 22, x + 6, 27), fill=FERRO_CLARO)
        d.line((x + 6, 22, x + 6, 27), fill=FERRO)
    d.point([(13, 26), (15, 28), (17, 25), (18, 28)], fill='#ffe28a')


def bussola(d):
    d.ellipse((3, 4, 28, 29), fill=OURO)
    d.arc((3, 4, 28, 29), 160, 300, fill=OURO_CLARO, width=2)
    d.ellipse((7, 8, 24, 25), fill='#efe3c4')
    d.point([(15, 9), (16, 9), (15, 24), (16, 24), (8, 16), (23, 16)], fill='#5a4630')
    d.polygon([(21, 10), (17, 18), (14, 15)], fill='#c8362e')
    d.polygon([(10, 23), (17, 18), (14, 15)], fill='#3a5fa8')
    d.point([(15, 16), (16, 17)], fill=OURO_CLARO)
    d.rectangle((14, 1, 17, 4), fill=OURO_ESCURO)


def olho_coruja(d):
    d.ellipse((3, 4, 28, 28), fill='#6b4a2c')
    for i in range(12):
        a = i * math.pi / 6
        d.line((16 + 8 * math.cos(a), 16 + 8 * math.sin(a), 16 + 12 * math.cos(a), 16 + 12 * math.sin(a)), fill='#a57a4a')
    d.ellipse((7, 8, 24, 24), fill='#f2a62a')
    d.ellipse((9, 9, 22, 21), fill='#ffd257')
    d.ellipse((12, 11, 19, 20), fill='#15110d')
    d.rectangle((13, 12, 14, 14), fill='#ffffff')


def mapa_arquiteto(d):
    d.rectangle((5, 6, 26, 26), fill='#d9c08c')
    d.rectangle((5, 6, 26, 8), fill='#f0dfb4')
    for y in (3, 25):
        d.rectangle((3, y, 28, y + 3), fill='#b8925a')
        d.line((3, y, 28, y), fill='#ecd3a0')
    d.rectangle((8, 10, 13, 14), outline='#2f5f96')
    d.rectangle((18, 11, 23, 16), outline='#2f5f96')
    d.rectangle((10, 19, 16, 23), outline='#2f5f96')
    d.line((13, 12, 18, 12), fill='#2f5f96')
    d.line((20, 16, 20, 21, 16, 21), fill='#2f5f96')


def calice(d):
    d.polygon([(7, 5), (24, 5), (22, 14), (18, 18), (13, 18), (9, 14)], fill=OURO)
    d.line((8, 6, 10, 13), fill=OURO_CLARO, width=2)
    d.ellipse((7, 3, 24, 8), fill='#b81f38')
    d.arc((7, 3, 24, 8), 0, 360, fill=OURO_CLARO)
    d.rectangle((14, 18, 17, 24), fill=OURO)
    d.line((14, 18, 14, 24), fill=OURO_CLARO)
    d.polygon([(9, 28), (13, 24), (18, 24), (22, 28)], fill=OURO_ESCURO)
    d.line((9, 28, 22, 28), fill=OURO)
    d.rectangle((14, 11, 17, 14), fill='#4fd6d0')


def pena_fenix(d):
    d.polygon([(27, 3), (28, 11), (22, 20), (12, 26), (8, 24), (10, 16), (17, 8)], fill='#d8431f')
    d.polygon([(26, 5), (25, 12), (19, 19), (12, 24), (12, 18), (18, 10)], fill='#f58a26')
    d.polygon([(25, 6), (22, 13), (15, 20), (14, 18), (19, 11)], fill='#ffd257')
    d.line((25, 6, 4, 29), fill='#fff3b8')
    for a, b in (((26, 13), (22, 13)), ((20, 22), (17, 19)), ((10, 19), (13, 20))):
        d.line((*a, *b), fill='#8c2412')


def brasa(d):
    d.polygon([(16, 2), (20, 8), (24, 11), (24, 18), (20, 22), (11, 22), (7, 17), (9, 11), (13, 9)], fill='#e0561c')
    d.polygon([(16, 7), (20, 13), (21, 18), (18, 22), (13, 22), (10, 17), (13, 13)], fill='#ffb02e')
    d.polygon([(16, 13), (18, 18), (16, 22), (13, 19)], fill='#fff3b8')
    d.polygon([(5, 22), (10, 19), (20, 20), (26, 21), (28, 26), (22, 29), (9, 29), (4, 26)], fill='#4a3f3c')
    for t in ((8, 24, 12, 26), (12, 26, 17, 23), (17, 23, 22, 27), (22, 27, 25, 24)):
        d.line(t, fill='#ff7a2a')


def frasco_sem_fundo(d):
    d.rectangle((13, 6, 18, 14), fill='#a9d3e0')
    d.ellipse((6, 11, 25, 29), fill='#a9d3e0')
    d.pieslice((8, 13, 23, 27), 0, 360, fill='#5a2fb0')
    d.arc((10, 15, 21, 25), 20, 300, fill='#b08aff', width=2)
    d.arc((13, 18, 18, 22), 200, 480, fill='#e4d4ff')
    d.rectangle((12, 5, 19, 7), fill='#d8eef4')
    d.rectangle((13, 1, 18, 4), fill='#8a5a2b')
    d.line((8, 17, 8, 21), fill='#ffffff')


def mochila_sem_fim(d):
    d.arc((11, 1, 20, 10), 180, 360, fill='#5e3a1a', width=2)
    d.rounded_rectangle((5, 6, 26, 28), 5, fill='#8a5a2b')
    d.rounded_rectangle((5, 6, 26, 16), 5, fill='#b07a40')
    d.line((8, 7, 22, 7), fill='#d9a565')
    d.rectangle((14, 14, 17, 18), fill=OURO)
    # O símbolo do infinito no bolso.
    d.ellipse((8, 20, 15, 26), outline='#7fd0ff')
    d.ellipse((16, 20, 23, 26), outline='#7fd0ff')


def ancora(d):
    d.ellipse((12, 2, 19, 9), outline=FERRO_CLARO, width=2)
    d.rectangle((15, 9, 17, 28), fill=FERRO)
    d.line((15, 9, 15, 27), fill=FERRO_CLARO)
    d.rectangle((9, 11, 22, 13), fill=FERRO)
    d.arc((4, 9, 27, 29), 20, 160, fill=FERRO, width=3)
    d.polygon([(3, 21), (5, 15), (9, 21)], fill=FERRO_CLARO)
    d.polygon([(28, 21), (26, 15), (22, 21)], fill=FERRO_CLARO)
    d.rectangle((15, 17, 17, 20), fill='#4fd6d0')


def presa(d):
    d.arc((5, -8, 26, 11), 20, 160, fill='#7a4a20', width=2)
    d.rectangle((12, 8, 20, 12), fill=OURO)
    d.line((12, 8, 20, 8), fill=OURO_CLARO)
    d.polygon([(12, 13), (20, 13), (20, 20), (16, 26), (10, 30), (13, 23)], fill='#efe6cf')
    d.polygon([(18, 13), (20, 13), (20, 20), (16, 26), (10, 30), (16, 23)], fill='#b9a883')
    d.line((13, 14, 14, 21), fill='#ffffff')


def sino(d):
    d.ellipse((13, 1, 18, 6), outline=OURO, width=2)
    d.ellipse((13, 23, 18, 29), fill=OURO_ESCURO)
    d.polygon([(12, 6), (19, 6), (22, 11), (23, 19), (27, 24), (4, 24), (8, 19), (9, 11)], fill=OURO)
    d.line((12, 8, 10, 19), fill=OURO_CLARO, width=2)
    d.polygon([(19, 6), (22, 11), (23, 19), (27, 24), (22, 24), (20, 18)], fill=OURO_ESCURO)
    d.line((8, 20, 23, 20), fill=OURO_ESCURO)


def reliquias():
    proprios = {
        'ampulheta': ampulheta, 'moeda_dragao': moeda_dragao, 'trevo': trevo, 'chave_mestra': chave_mestra, 'ima': ima,
        'bussola': bussola, 'olho_coruja': olho_coruja, 'mapa_arquiteto': mapa_arquiteto, 'calice': calice,
        'pena_fenix': pena_fenix, 'brasa': brasa, 'frasco': frasco_sem_fundo, 'mochila': mochila_sem_fim, 'ancora': ancora,
        'presa': presa, 'sino': sino,
    }
    # A pedra marrom vira azul, para não se perder entre as pedras do chão.
    pedra = trocar_cor(abrir('item/misc/misc_stone'), lambda h, s, v: s > 0.15, lambda h, s, v: (195, 0.6, v * 1.35))
    return {
        **{nome: desenhar(pintar) for nome, pintar in proprios.items()},
        'pedra_eco': pedra,
        'botas': abrir('item/armour/boots4_green'),
        'amuleto': abrir('item/amulet/celtic_yellow'),
        'punhal': abrir('UNUSED/weapons/dagger7'),
    }


def bau_de_reliquia():
    """O baú de barras douradas do pacote, com a madeira roxa: de longe, não se confunde com o comum."""
    bau = trocar_cor(abrir('UNUSED/other/chest', ANTIGO), lambda h, s, v: s > 0.4 and v < 0.75 and h < 34, lambda h, s, v: (272, 0.62, v * 1.1))
    return bau


if __name__ == '__main__':
    montar_herois()
    for pasta, desenhos in (('inimigos', inimigos()), ('criaturas', criaturas()), ('objetos', objetos()), ('enfeites', enfeites()), ('cenario', cenario()), ('viagens', viagens()), ('letreiros', letreiros()), ('itens', itens()), ('pecas', pecas()), ('armas', armas_na_mao()), ('armaduras', armaduras_no_corpo()), ('golpes', golpes()), ('efeitos', efeitos()), ('reliquias', reliquias())):
        for nome, im in desenhos.items():
            salvar(im, f'{pasta}/{nome}')
