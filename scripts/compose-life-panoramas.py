"""Render 16 pixel-art panoramas per location. Requires Pillow and NumPy.

Pass the 4-by-4 sky sheet in chronological row order (morning to night)
and clear / cloudy / rain / snow column order. The original images are kept.
"""
from io import BytesIO
from pathlib import Path
import math
import random
import struct
import sys
import zlib

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
LANDSCAPES = ROOT / "public/images/pixel/landscapes"
OUTPUT = ROOT / "lib/data/life-panoramas"

# A normalized skyline per illustration. These limits prevent a new sky from
# painting over mountains, architecture or foreground branches.
SKYLINES = {
    "andes": [(.0,.0),(.21,.02),(.26,.26),(.38,.24),(.48,.16),(.57,.03),(.61,.04),(.70,.20),(.79,.18),(.90,.23),(1,.05)],
    "aurora": [(0,.03),(.25,.03),(.40,.35),(.50,.29),(.61,.37),(.73,.38),(.80,.11),(1,.03)],
    "australia": [(0,0),(.26,.2),(.42,0),(.45,.44),(.62,.42),(.78,.32),(1,.20)],
    "china": [(0,0),(.18,.19),(.25,.20),(.31,.03),(.36,.03),(.44,.21),(.49,.19),(.56,.36),(.67,.38),(.78,.29),(.85,.05),(.89,.07),(.94,.28),(1,.16)],
    "city": [(0,.48),(.09,.43),(.14,.55),(.19,.51),(.24,.64),(.33,.64),(.48,.62),(.52,.27),(.54,.65),(.67,.58),(.69,.24),(.70,.58),(.73,.22),(.77,.03),(1,.03)],
    "coast": [(0,.22),(.22,.22),(.34,.36),(.47,.43),(.52,.63),(.57,.67),(.80,.65),(.92,.44),(.94,.27),(.955,.46),(1,.46)],
    "countryside": [(0,.34),(.14,.30),(.21,.21),(.26,.07),(.28,.22),(.42,.33),(.55,.38),(.59,.12),(.63,.35),(.70,.29),(.77,.30),(.82,.08),(.86,.32),(.91,.03),(1,0)],
    "desert": [(0,.27),(.05,.06),(.16,0),(.21,.21),(.28,.48),(.34,.38),(.39,.36),(.46,.51),(.58,.50),(.69,.41),(.76,.27),(.84,.15),(.91,.19),(1,.28)],
    "east-africa": [(0,0),(.18,0),(.35,.25),(.48,.26),(.59,.23),(.66,.09),(.70,.1),(.78,.22),(1,.25)],
    "forest": [(0,0),(.37,0),(.47,.34),(.51,.52),(.55,.30),(.62,0),(1,0)],
    "india": [(0,0),(.31,0),(.44,.16),(.55,.25),(.67,.27),(.78,.31),(1,.31)],
    "japan": [(0,0),(.29,.10),(.36,.29),(.50,.30),(.62,.22),(.73,.16),(.78,.24),(.805,.03),(.83,.20),(.95,.11),(1,.10)],
    "korea": [(0,0),(.12,.06),(.20,.29),(.35,.20),(.45,.06),(.55,.08),(.70,.24),(.85,.28),(.92,.05),(.94,.23),(1,.17)],
    "mekong": [(0,0),(.23,0),(.32,.23),(.41,.02),(.45,.24),(.52,.30),(.56,.13),(.61,.38),(.73,.42),(.84,.49),(.94,.35),(1,.37)],
    "mountains": [(0,.49),(.065,.10),(.11,.41),(.14,.38),(.15,.31),(.19,.53),(.32,.42),(.43,.34),(.51,.10),(.59,.29),(.68,.39),(.79,.46),(.85,.45),(.91,.35),(.96,.04),(1,.39)],
    "north-africa": [(0,0),(.24,0),(.29,.05),(.33,.22),(.39,.22),(.40,.01),(.42,.23),(.65,.39),(.81,.41),(1,.48)],
    "portugal": [(0,0),(.15,0),(.28,.04),(.38,.16),(.52,.35),(.63,.37),(.65,.29),(.66,.37),(.78,.38),(.79,.29),(.81,.39),(1,.38)],
    "southern-africa": [(0,0),(.12,.14),(.21,.03),(.30,.16),(.44,.04),(.59,.03),(.67,.22),(.74,.30),(.82,.20),(.87,.24),(1,.49)],
    "west-africa": [(0,0),(.29,0),(.34,.27),(.39,.12),(.43,.29),(.55,.37),(.64,.36),(.69,.29),(.70,.20),(.72,.37),(.83,.47),(1,.59)],
}

# Color of light on the existing earth, water, roofs and foliage.
ILLUMINATION = [(.99,.91,.89), (1.03,1.08,1.13), (.94,.73,.77), (.34,.42,.67)]
TINT = [(9,7,9), (0,5,4), (19,10,12), (11,15,28)]
WEATHER_LIGHT = [(1,1,1),(.84,.86,.92),(.68,.76,.87),(.86,.92,1.02)]


def sky_mask(rgb, outline, name):
    height, width = rgb.shape[:2]
    y = np.arange(height)[:, None] / height
    x = np.arange(width) / width
    boundary = np.interp(x, *zip(*outline))
    if name == "coast":
        # The source contains a near-bank strip at the very top.
        lowest_sky = np.interp(x, (0,.25,.42,.56,.8,1), (.12,.11,.08,.105,.11,.14))
    else:
        lowest_sky = 0
    red, green, blue = rgb.transpose(2, 0, 1)
    if name == "aurora":
        light_sky = np.clip((blue - 128) / 40, 0, 1)
    else:
        # Keep branches and roofs in front, even at the edge of the skyline.
        light_sky = np.clip((red - 157) / 34, 0, 1) * np.clip((red - green + 2) / 16, 0, 1)
        light_sky = np.maximum(light_sky, np.clip((green - 164) / 44, 0, 1) * np.clip((red - 192) / 30, 0, 1))
    return np.clip((boundary + .025 - y) * 28, 0, 1) * (y >= lowest_sky) * light_sky


def ground(rgb, period, weather, sky, name):
    red, green, blue = rgb.transpose(2, 0, 1)
    base = rgb * ILLUMINATION[period] + TINT[period]
    base = base * WEATHER_LIGHT[weather]
    if weather == 1 or weather == 2:
        base = base * .81 + base.mean(axis=2, keepdims=True) * .19
    if period >= 2:
        # Bright warm details in windows and lanterns light the night foreground.
        lamps = (red > 206) & (green > 119) & (green < 219) & (red - blue > 80) & (red - green > 25) & (sky < .05)
        # Snowy wilderness and deserts only have ambient light.
        if name in {"aurora", "desert", "forest", "mountains", "australia"}:
            lamps &= np.arange(rgb.shape[0])[:, None] > rgb.shape[0] * .53
        base[lamps] = base[lamps] * .72 + rgb[lamps] * (.31 if period == 3 else .22) + (17,10,2)
    if weather == 3:
        # Ice and snow catch on light-facing surfaces and vegetation. Rivers
        # and roofs in shadow retain their silhouette instead of turning white.
        y = np.linspace(0, 1, rgb.shape[0])[:, None]
        frosted = (y > .29) & (sky < .1) & (green > 85) & (red > blue + 14)
        lit_edges = np.clip((green - np.roll(green, 2, axis=0) + 6) / 27, 0, 1)
        grain = ((np.indices(green.shape)[0] * 11 + np.indices(green.shape)[1] * 17) % 29) / 29
        coverage = frosted * np.clip(lit_edges * .73 + grain * .26, 0, .84)
        snow = [(242,230,250), (225,244,251), (241,211,235), (113,151,202)][period]
        base = base * (1 - coverage[...,None]) + np.array(snow) * coverage[...,None]
    return np.clip(base, 0, 255)


def precipitation(image, period, weather, name):
    if weather not in (2, 3):
        return image
    rng = random.Random(zlib.crc32(name.encode()) + weather)
    width, height = image.size
    layer = Image.new("RGBA", image.size)
    draw = ImageDraw.Draw(layer)
    pixels = (143,189,228) if period == 3 else (201,231,252)
    if weather == 2:
        for i in range(width * height // 330):
            x, y = rng.randrange(width), rng.randrange(height)
            length = rng.randrange(3, 10)
            draw.line((x,y,x-length//3,y+length), (*pixels, rng.randint(55,146)), width=1 if i % 9 else 2)
        for _ in range(19):
            x, y = rng.randrange(width), rng.randrange(int(.80*height), height)
            draw.line((x,y,x+rng.randint(2,10),y), (*pixels,55))
    else:
        for i in range(width * height // 530):
            x, y = rng.randrange(width), rng.randrange(height)
            size = 1 if i % 12 else 3
            draw.rectangle((x,y,x+size,y+size), (*pixels,rng.randint(83,224)))
    return Image.alpha_composite(image.convert("RGBA"), layer).convert("RGB")


def rendered(source, sky_atlas, name):
    width, height = source.size
    original = np.asarray(source, dtype=np.float32)
    mask = sky_mask(original, SKYLINES[name], name)[..., None]
    for period in range(4):
        for weather in range(4):
            w, h = sky_atlas.width // 4, sky_atlas.height // 4
            tile = sky_atlas.crop((w*weather+2,h*period+2,w*(weather+1)-2,h*(period+1)-2))
            # Fit skies to the full skyline so cloud shapes remain horizontal.
            tile = tile.resize((width, math.ceil(height * .85)), Image.Resampling.NEAREST)
            sky = np.asarray(tile, dtype=np.float32)
            sky = np.pad(sky, ((0, height - tile.height),(0,0),(0,0)), mode="edge")
            blend = mask
            if name == "aurora" and period == 3 and weather == 0:
                blend = mask * .45
            pixels = np.clip(ground(original, period, weather, mask[...,0], name) * (1 - blend) + sky * blend, 0, 255)
            image = precipitation(Image.fromarray(pixels.astype(np.uint8)), period, weather, name)
            if name in {"coast", "forest"}:
                image = image.crop((0, round(height * .125), width, height))
            with BytesIO() as data:
                image.save(data, format="WEBP", quality=78, method=5)
                yield data.getvalue()


def write_pack(name, images):
    # The small length table lets the route read a single independently
    # compressed WebP from the pack without sending its other 15 images.
    (OUTPUT / (name + ".bin")).write_bytes(struct.pack("<16I", *map(len, images)) + b"".join(images))


def main():
    source_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUTPUT / "sky-source.webp"
    sky_atlas = Image.open(source_path).convert("RGB")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for path in sorted(LANDSCAPES.glob("*.webp")):
        source = Image.open(path).convert("RGB")
        source.thumbnail((832, 208), Image.Resampling.LANCZOS)
        images = list(rendered(source, sky_atlas, path.stem))
        write_pack(path.stem, images)
        print(path.stem, source.size, sum(map(len, images)))


if __name__ == "__main__":
    main()
