"""Grafiki sceny KLUB (0.4) z plików autora (Gemini + Upscayl digital-art 4x).

Użycie:
  python tools/club_assets.py <folder z PNG z Upscayl> assets/stage/club [<plik szerokiej sceny 32:9 PNG>]

Od 0.3.44 postacie i publiczność są na przezroczystym tle (Gemini), z większą liczbą klatek:
  1.png  gitarzysta 8×4 klatek, 2.png wokalista 6×4, 3.png basista 6×4, 4.png perkusista 6×4,
  pub1.png / pub2.png / pub3.png  publiczność (tył, środek, przód), 5 klatek jedna pod drugą.
Skrypt przycina klatki do wspólnej ramki (stopy na jednej linii), czyści półprzezroczysty pył
przy krawędziach i zapisuje arkusze WebP w rozmiarach wystarczających do 4K.
"""
import json
import sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
STAGE_SRC = sys.argv[3] if len(sys.argv) > 3 else None


def clean(im):
    """Usuwa resztki tła: piksele prawie przezroczyste znikają, reszta alfy lekko podciągnięta."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    al = a[..., 3]
    al = np.clip((al - 24) / (235 - 24), 0, 1) * 255
    a[..., 3] = al
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def bbox_union(frames):
    boxes = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def grid(im, cols, rows):
    cw, ch = im.width / cols, im.height / rows
    return [im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))) for r in range(rows) for c in range(cols)]


manifest = {}

# Muzycy: arkusz cols × rows, klatki czytane wierszami.
for src, name, cols, rows in [('1', 'guitar', 8, 4), ('2', 'vocal', 6, 4), ('3', 'bass', 6, 4), ('4', 'drums', 6, 4)]:
    frames = [clean(f) for f in grid(Image.open(f'{SRC}/{src}.png'), cols, rows)]
    x0, y0, x1, y1 = bbox_union(frames)
    pad = 6
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(frames[0].width, x1 + pad), min(frames[0].height, y1 + pad)
    scale = 0.66
    w, h = round((x1 - x0) * scale), round((y1 - y0) * scale)
    out = Image.new('RGBA', (w * cols, h * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
    out.save(f'{OUT}/{name}.webp', quality=88, method=6)
    manifest[name] = {'cols': cols, 'rows': rows, 'cell': [w, h]}
    print(name, out.size, 'cell', (w, h))

# Publiczność: 5 klatek jedna pod drugą (pasy na całą szerokość).
for src, name in [('pub1', 'crowd-back'), ('pub2', 'crowd-mid'), ('pub3', 'crowd-front')]:
    im = Image.open(f'{SRC}/{src}.png')
    frames = [clean(f) for f in grid(im, 1, 5)]
    x0, y0, x1, y1 = bbox_union(frames)
    frames = [f.crop((0, y0, f.width, y1)) for f in frames]
    s = 0.55
    w, h = round(frames[0].width * s), round(frames[0].height * s)
    out = Image.new('RGBA', (w, h * 5), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f.resize((w, h), Image.LANCZOS), (0, i * h))
    out.save(f'{OUT}/{name}.webp', quality=86, method=6)
    manifest[name] = {'frames': 5, 'cell': [w, h]}
    print(name, out.size, 'frame', (w, h))

# Tło: szeroka scena 32:9 (od 0.3.45 pusta scena bez sprzętu na podłodze); środek 16:9 = obszar gry.
if STAGE_SRC:
    bg = Image.open(STAGE_SRC).convert('RGB')
    bg = bg.resize((5120, round(bg.height * 5120 / bg.width)), Image.LANCZOS)
    bg.save(f'{OUT}/stage.webp', quality=88, method=6)
    print('stage', bg.size)

print(json.dumps(manifest))
