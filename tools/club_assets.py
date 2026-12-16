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

from PIL import Image, ImageDraw, ImageFilter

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




# Wokalista na szkielecie (autor 2026-12-16, 0.3.51): jedna klatka (0) pocięta na części, ruch liczy gra
# (`VocalRig` w `src/scene/club.ts`). Współrzędne masek w pikselach klatki źródła (Upscayl 4x, 896×756).
VOCAL_RIG = {
    'frame': 0,
    'head': [(359, 154), (366, 99), (403, 63), (463, 57), (509, 87), (515, 149), (502, 187), (485, 217), (461, 235), (435, 235), (415, 221), (401, 209), (368, 199)],
    'upper': [(333, 241), (369, 243), (367, 309), (362, 371), (309, 371), (312, 321), (318, 274)],
    'fore': [(309, 355), (363, 355), (362, 389), (366, 444), (375, 459), (376, 484), (368, 505), (348, 508), (318, 500), (306, 464), (309, 399)],
    'arm': [(333, 241), (369, 243), (367, 309), (362, 389), (366, 444), (375, 459), (376, 484), (368, 505), (348, 508), (318, 500), (306, 464), (309, 389), (312, 321), (318, 274)],
    'neck': (437, 241), 'shoulder': (349, 264), 'elbow': (335, 364),
    'hip': 451, 'knee': 579,
    # Dziura po dłoni na biodrach wypełniana tylko na prawo od linii rękawa i poniżej pasa.
    'fill_x': 359, 'fill_y': 439,
}


def poly_mask(size, pts, feather=0.0, grow=0):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    if grow: m = m.filter(ImageFilter.MaxFilter(grow))
    if feather: m = m.filter(ImageFilter.GaussianBlur(feather))
    return np.asarray(m).astype(np.float32) / 255


def rig_vocal(frame, box, w, h):
    """Części wokalisty w układzie komórki arkusza (box = wycinek klatki, w×h = rozmiar komórki).
    Zwraca atlas (części z marginesem) i opis: prostokąty w atlasie, położenie w komórce, punkty obrotu."""
    R = VOCAL_RIG
    a = np.asarray(frame.convert('RGBA')).astype(np.float32) / 255
    pm = a.copy(); pm[..., :3] *= pm[..., 3:4]
    size = frame.size
    m_arm = poly_mask(size, R['arm'], 0.8, 7)
    body = pm * (1 - m_arm[..., None])
    hole = (m_arm > 0.05) & (a[..., 3] > 0.5)
    yy, xx = np.mgrid[0:size[1], 0:size[0]]
    fill = hole & (xx > R['fill_x']) & (yy > R['fill_y'])
    known = ~hole & (a[..., 3] > 0.5)
    c, wt = np.where(known[..., None], pm, 0), known.astype(np.float32)
    for _ in range(80):
        c = (np.roll(c, 1, 0) + np.roll(c, -1, 0) + np.roll(c, 1, 1) + np.roll(c, -1, 1) + c) / 5
        wt = (np.roll(wt, 1, 0) + np.roll(wt, -1, 0) + np.roll(wt, 1, 1) + np.roll(wt, -1, 1) + wt) / 5
        c = np.where(known[..., None], pm, c); wt = np.where(known, 1.0, wt)
    filled = c / np.maximum(wt[..., None], 1e-4); filled[..., 3] = 1
    body = np.where(fill[..., None], filled, body)
    parts = {
        'body': body,
        'head': pm * poly_mask(size, R['head'], 1.2)[..., None],
        'upper': pm * poly_mask(size, R['upper'], 1.2)[..., None],
        'fore': pm * poly_mask(size, R['fore'], 1.2)[..., None],
    }
    x0, y0, x1, y1 = box
    k = w / (x1 - x0)
    def to_img(p):
        rgb = p[..., :3] / np.maximum(p[..., 3:4], 1e-4)
        return Image.fromarray((np.clip(np.concatenate([rgb, p[..., 3:4]], -1), 0, 1) * 255).astype(np.uint8), 'RGBA')
    cell = lambda pt: [round((pt[0] - x0) * k, 2), round((pt[1] - y0) * k, 2)]
    imgs, meta = {}, {}
    for name, p in parts.items():
        im = to_img(p).crop(box).resize((w, h), Image.LANCZOS)
        bb = (0, 0, w, h) if name == 'body' else im.getchannel('A').getbbox()
        bb = (max(0, bb[0] - 2), max(0, bb[1] - 2), min(w, bb[2] + 2), min(h, bb[3] + 2))
        imgs[name] = im.crop(bb)
        meta[name] = {'cell': [bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]]}
    # Atlas: części obok siebie, z marginesem GUTTER.
    aw = sum(i.width + 2 * GUTTER for i in imgs.values()); ah = max(i.height for i in imgs.values()) + 2 * GUTTER
    atlas = Image.new('RGBA', (aw, ah), (0, 0, 0, 0))
    x = 0
    for name, im in imgs.items():
        atlas.paste(im, (x + GUTTER, GUTTER))
        meta[name]['atlas'] = [x + GUTTER, GUTTER, im.width, im.height]
        x += im.width + 2 * GUTTER
    meta.update({'size': [aw, ah], 'cellSize': [w, h], 'neck': cell(R['neck']), 'shoulder': cell(R['shoulder']),
                 'elbow': cell(R['elbow']), 'hip': cell((0, R['hip']))[1], 'knee': cell((0, R['knee']))[1]})
    return atlas, meta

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
    if name == 'vocal':
        atlas, meta = rig_vocal(frames[VOCAL_RIG['frame']], (x0, y0, x1, y1), w, h)
        atlas.save(f'{OUT}/vocal-rig.webp', quality=90, method=6)
        with open(f'{OUT}/vocal-rig.json', 'w', encoding='utf8') as fh:
            json.dump(meta, fh, indent=1)
        print('vocal-rig', atlas.size)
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
    bg.save(f'{OUT}/stage.webp', quality=88, method=6)
    print('stage', bg.size)

print(json.dumps(manifest))
