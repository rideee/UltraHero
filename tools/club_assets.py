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
from collections import deque

from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
STAGE_SRC = sys.argv[3] if len(sys.argv) > 3 else None


def clean(im):
    """Usuwa resztki tła: piksele prawie przezroczyste znikają, reszta alfy lekko podciągnięta."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    al = a[..., 3]
    al = np.clip((al - 24) / (235 - 24), 0, 1) * 255
    a[..., 3] = al
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def vopen(m, L):
    # pionowe otwarcie: piksel zostaje, gdy leży na pionowym odcinku długości >= L
    h=m.shape[0]; e=m.copy()
    for d in range(1,L): e[:h-d]&=m[d:]; 
    e[h-L+1:]=False
    o=e.copy()
    for d in range(1,L): o[d:]|=e[:h-d]
    return o

def drop_cables(im, k=13, L=71, minext=50):
    """Usuwa kable (od 0.3.46, autor: kable od mikrofonu i gitary nie były do niczego podłączone).

    Cienkie fragmenty sylwetki = to, co znika po otwarciu kwadratem k i nie leży na pionowym odcinku
    długości L (statyw mikrofonu zostaje). Spośród nich usuwamy długie (≥ minext px) sięgające dolnej części klatki.
    """
    a=np.asarray(im).copy(); m=a[...,3]>100
    mi=Image.fromarray((m*255).astype(np.uint8))
    sq=np.asarray(mi.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k)))>0
    keep=sq|vopen(m,L)
    rem=m&~keep
    h,w=m.shape; seen=np.zeros_like(rem); kill=np.zeros_like(rem)
    ys,xs=np.nonzero(rem)
    for y0,x0 in zip(ys,xs):
        if seen[y0,x0]: continue
        q=deque([(y0,x0)]); seen[y0,x0]=True; pts=[]
        while q:
            y,x=q.popleft(); pts.append((y,x))
            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    yy,xx=y+dy,x+dx
                    if 0<=yy<h and 0<=xx<w and rem[yy,xx] and not seen[yy,xx]:
                        seen[yy,xx]=True; q.append((yy,xx))
        p=np.array(pts); ext=max(np.ptp(p[:,0]),np.ptp(p[:,1]))
        if ext>=minext and p[:,0].max()>h*0.55:
            kill[p[:,0],p[:,1]]=True
    k2=np.asarray(Image.fromarray((kill*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0
    k2&=~keep
    a[...,3][k2]=0
    return Image.fromarray(a, 'RGBA')


def extend_floor(bg, top=1060, end=1100, to=1200):
    """Podłoga sceny przedłużona w dół (od 0.3.47, autor: czarny pas przy krawędzi sceny).

    Krawędź podestu (czarny pas z jasną linią, wiersze ~1100–1150 grafiki 5120×1440) wychodziła spod
    publiczności, gdy opuszczała ręce. Pas podłogi top..end rozciągamy do top..to, więc krawędź leży
    niżej, zawsze za ludźmi. Tylko na szerokości podestu (boki z kuframi bez zmian).
    """
    x0, x1 = round(bg.width * 100 / 1820), round(bg.width * 1720 / 1820)
    band = bg.crop((x0, top, x1, end)).resize((x1 - x0, to - top), Image.BICUBIC)
    out = bg.copy()
    out.paste(band, (x0, top))
    return out


def bbox_union(frames):
    boxes = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def grid(im, cols, rows):
    cw, ch = im.width / cols, im.height / rows
    return [im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))) for r in range(rows) for c in range(cols)]


def crowd_frames(im, n=5, reach=16):
    """Publiczność: klatki jedna pod drugą, ale granice w arkuszu z Gemini są przesunięte o kilka pikseli
    (autor 2026-12-16: cienka ciemna linia nad publicznością). Cięcie w pierwszym pustym wierszu za dołem
    poprzedniej klatki, nie w równej n-tej części."""
    rgba = im.convert('RGBA')
    full = (np.asarray(rgba)[..., 3] > 24).sum(axis=1)
    cuts = [0]
    for k in range(1, n):
        b = round(k * rgba.height / n)
        y = b - reach
        while y < b + reach and full[y] > 0:
            y += 1
        cuts.append(y)
    cuts.append(rgba.height)
    # Każda klatka w oknie o wysokości n-tej części arkusza, wyrównana do dołu (stopy publiczności równo).
    fh = round(rgba.height / n)
    out = []
    for k in range(n):
        f = rgba.crop((0, max(cuts[k], cuts[k + 1] - fh), rgba.width, cuts[k + 1]))
        canvas = Image.new('RGBA', (rgba.width, fh), (0, 0, 0, 0))
        canvas.paste(f, (0, fh - f.height))
        # Dół klatki w źródle wygasa w przezroczystość: ostatni pełny wiersz powielony do samego dołu.
        al = np.asarray(canvas)[..., 3]
        solid = np.nonzero((al > 230).sum(axis=1) > 0.9 * canvas.width)[0]
        if len(solid) and solid[-1] < fh - 1:
            last = int(solid[-1])
            canvas.paste(canvas.crop((0, last, canvas.width, last + 1)).resize((canvas.width, fh - 1 - last)), (0, last + 1))
        out.append(canvas)
    return out


manifest = {}

# Margines między klatkami arkusza (autor 2026-12-16: cienka ciemna linia nad sprite'ami). Bez niego dół
# klatki powyżej (np. zwarta publiczność) przenika na górną krawędź następnej przez kompresję WebP
# i filtrowanie tekstury. Gra czyta wycinek bez marginesu (`GUTTER` w `src/scene/club.ts`).
GUTTER = 8


def pack(frames, cols, rows, w, h, extrude_bottom=False, gx=GUTTER):
    # Publiczność ma jedną kolumnę i kafle stykają się bokami: bez marginesu w poziomie (gx=0), inaczej szwy.
    cw, ch = w + 2 * gx, h + 2 * GUTTER
    out = Image.new('RGBA', (cw * cols, ch * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        x, y = (i % cols) * cw + gx, (i // cols) * ch + GUTTER
        out.paste(f, (x, y))
        if extrude_bottom:
            out.paste(f.crop((0, h - 1, w, h)).resize((w, GUTTER)), (x, y + h))
    return out


# Muzycy: arkusz cols × rows, klatki czytane wierszami.
for src, name, cols, rows in [('1', 'guitar', 8, 4), ('2', 'vocal', 6, 4), ('3', 'bass', 6, 4), ('4', 'drums', 6, 4)]:
    frames = [clean(f) for f in grid(Image.open(f'{SRC}/{src}.png'), cols, rows)]
    if name in ('vocal', 'bass'):
        frames = [drop_cables(f) for f in frames]
    x0, y0, x1, y1 = bbox_union(frames)
    pad = 6
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(frames[0].width, x1 + pad), min(frames[0].height, y1 + pad)
    scale = 0.66
    w, h = round((x1 - x0) * scale), round((y1 - y0) * scale)
    out = pack([f.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS) for f in frames], cols, rows, w, h)
    out.save(f'{OUT}/{name}.webp', quality=88, method=6)
    manifest[name] = {'cols': cols, 'rows': rows, 'cell': [w, h]}
    print(name, out.size, 'cell', (w, h))

# Publiczność: 5 klatek jedna pod drugą (pasy na całą szerokość).
for src, name in [('pub1', 'crowd-back'), ('pub2', 'crowd-mid'), ('pub3', 'crowd-front')]:
    im = Image.open(f'{SRC}/{src}.png')
    frames = [clean(f) for f in crowd_frames(im)]
    s = 0.55
    w, h = round(frames[0].width * s), round(frames[0].height * s)
    out = pack([f.resize((w, h), Image.LANCZOS) for f in frames], 1, 5, w, h, extrude_bottom=True, gx=0)
    out.save(f'{OUT}/{name}.webp', quality=86, method=6)
    manifest[name] = {'frames': 5, 'cell': [w, h]}
    print(name, out.size, 'frame', (w, h))

# Tło: szeroka scena 32:9 (od 0.3.45 pusta scena bez sprzętu na podłodze); środek 16:9 = obszar gry.
if STAGE_SRC:
    bg = Image.open(STAGE_SRC).convert('RGB')
    bg = bg.resize((5120, round(bg.height * 5120 / bg.width)), Image.LANCZOS)
    bg = extend_floor(bg)
    bg.save(f'{OUT}/stage.webp', quality=88, method=6)
    print('stage', bg.size)

print(json.dumps(manifest))
