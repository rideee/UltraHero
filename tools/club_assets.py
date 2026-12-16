"""Grafiki sceny KLUB (0.4) z plików autora (Gemini + Upscayl digital-art 4x).

Użycie:
  python tools/club_assets.py <folder z PNG z Upscayl> assets/stage/club [<plik szerokiej sceny 32:9 PNG>]

Od 0.3.56 skrypt robi tylko tło sceny; muzycy (0.3.54) i publiczność (0.3.56) powstają w Wan 2.2:
`tools/wan_band.py` (klatki startowe z 1.png–4.png tego folderu i z grafik publiczności, generowanie w ComfyUI,
arkusze). Funkcje pomocnicze stąd (`clean`, `grid`, `drop_cables`, `pack`) używa tamten skrypt.
Skrypt przycina klatki do wspólnej ramki (stopy na jednej linii), czyści półprzezroczysty pył
przy krawędziach i zapisuje arkusze WebP w rozmiarach wystarczających do 4K.
"""
import json
import sys
import numpy as np
from collections import deque

from PIL import Image, ImageFilter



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


# Margines między klatkami arkusza (autor 2026-12-16: cienka ciemna linia nad sprite'ami). Bez niego dół
# klatki powyżej przenika na górną krawędź następnej przez kompresję WebP
# i filtrowanie tekstury. Gra czyta wycinek bez marginesu (`GUTTER` w `src/scene/club.ts`).
GUTTER = 8


def pack(frames, cols, rows, w, h, extrude_bottom=False, gx=GUTTER):
    cw, ch = w + 2 * gx, h + 2 * GUTTER
    out = Image.new('RGBA', (cw * cols, ch * rows), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        x, y = (i % cols) * cw + gx, (i // cols) * ch + GUTTER
        out.paste(f, (x, y))
        if extrude_bottom:
            out.paste(f.crop((0, h - 1, w, h)).resize((w, GUTTER)), (x, y + h))
    return out



if __name__ == '__main__':
    SRC, OUT = sys.argv[1], sys.argv[2]
    STAGE_SRC = sys.argv[3] if len(sys.argv) > 3 else None
    manifest = {}

    # Tło: szeroka scena 32:9 (od 0.3.45 pusta scena bez sprzętu na podłodze); środek 16:9 = obszar gry.
    if STAGE_SRC:
        bg = Image.open(STAGE_SRC).convert('RGB')
        bg = bg.resize((5120, round(bg.height * 5120 / bg.width)), Image.LANCZOS)
        bg.save(f'{OUT}/stage.webp', quality=88, method=6)
        print('stage', bg.size)

    print(json.dumps(manifest))
