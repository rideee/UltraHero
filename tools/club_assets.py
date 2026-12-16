"""Grafiki sceny KLUB (0.4) z plików autora (Gemini + Upscayl digital-art 4x).

Użycie: python tools/club_assets.py <folder z PNG z Upscayl> assets/stage/club
Wycina tło magenta (#FF00FF) z mieszaniem krawędzi, przycina klatki do wspólnej ramki
i zapisuje arkusze WebP w rozmiarach wystarczających do 4K.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
KEY = np.array([252.0, 1.0, 250.0])


def unkey(im):
    """RGB na magencie → RGBA. Alfa z „magentowości” (min(R, B) − G), potem zwężona o kilka pikseli
    (Upscayl zostawia różową obwódkę za czarnym konturem) i lekko wygładzona; w pasie przy krawędzi
    kolor bez domieszki magenty (R i B nie wyżej niż G + 12), żeby nie zostały różowe brzegi."""
    c = np.asarray(im.convert('RGB')).astype(np.float32)
    m = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]
    a = np.clip((170.0 - m) / (170.0 - 60.0), 0, 1)
    A = Image.fromarray((a * 255).astype(np.uint8))
    A = A.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.0))
    band = np.asarray(A.filter(ImageFilter.MinFilter(25))) < 250
    a2 = np.asarray(A).astype(np.float32) / 255
    spill = np.maximum(0, np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 12)
    spill = np.where(band | (a2 < 0.95), spill, np.maximum(0, spill - 60))
    c[..., 0] -= spill
    c[..., 2] -= spill
    c = np.clip(c, 0, 255)
    return Image.fromarray(np.dstack([c, a2 * 255]).astype(np.uint8), 'RGBA')


def bbox_union(frames):
    boxes = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def sheet(frames, cols, scale, name):
    x0, y0, x1, y1 = bbox_union(frames)
    pad = 8
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), x1 + pad, y1 + pad
    w, h = round((x1 - x0) * scale), round((y1 - y0) * scale)
    rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGBA', (w * cols, h * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
    out.save(f'{OUT}/{name}.webp', quality=90, method=6)
    print(name, out.size, 'cell', (w, h))


# Muzycy: arkusz 4×2, linie siatki na brzegach komórek.
for src, name in [('2.gitarzysta.lewa', 'guitar'), ('2.wokalista.lewa', 'vocal'),
                  ('2.basista.prawa', 'bass'), ('2.perkusista.prawa', 'drums')]:
    im = Image.open(f'{SRC}/{src}.png')
    cw, ch = im.width / 4, im.height / 2
    inset = 28
    frames = [unkey(im.crop((round(c * cw) + inset, round(r * ch) + inset, round((c + 1) * cw) - inset, round((r + 1) * ch) - inset)))
              for r in range(2) for c in range(4)]
    sheet(frames, 4, 0.42, name)

# Publiczność: 4 klatki jedna pod drugą, pasy pełnej szerokości.
for src, name in [('3.tylny', 'crowd-back'), ('3.srodek', 'crowd-mid'), ('3.przod', 'crowd-front')]:
    im = Image.open(f'{SRC}/{src}.png')
    bh = im.height / 4
    frames = [unkey(im.crop((0, round(r * bh) + 6, im.width, round((r + 1) * bh) - 6))) for r in range(4)]
    x0, y0, x1, y1 = bbox_union(frames)
    frames = [f.crop((0, y0, f.width, y1)) for f in frames]
    s = 0.55
    w, h = round(frames[0].width * s), round(frames[0].height * s)
    out = Image.new('RGBA', (w, h * 4), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f.resize((w, h), Image.LANCZOS), (0, i * h))
    out.save(f'{OUT}/{name}.webp', quality=88, method=6)
    print(name, out.size, 'frame', (w, h))

# Tło: szeroka scena 32:9; środek 16:9 = obszar gry.
bg = Image.open(f'{SRC}/1b.png').convert('RGB')
bg = bg.resize((5120, round(bg.height * 5120 / bg.width)), Image.LANCZOS)
bg.save(f'{OUT}/stage.webp', quality=88, method=6)
print('stage', bg.size)
