"""Muzycy sceny KLUB z animacji Wan 2.2 (autor 2026-12-16, 0.3.54).

Klatka startowa z arkusza Gemini (pierwsza klatka po Upscayl) jest pierwszą i ostatnią klatką filmu
(Wan 2.2 14B First-Last Frame to Video), więc pętla domyka się sama, a postać i kadr trzymają się grafiki.

Użycie (po kolei):
  python tools/wan_band.py starts <folder PNG z Upscayl (1.png–4.png)> <folder input ComfyUI>
  python tools/wan_band.py queue  [adres ComfyUI, domyślnie http://127.0.0.1:8188]
  python tools/wan_band.py sheets <folder output ComfyUI>/ultrahero assets/stage/club

Publiczność (od 0.3.56): pojedyncze osoby od tyłu z Gemini (po 4 na grafice, przezroczyste tło), każda osobno:
  python tools/wan_band.py crowd-starts <folder z grafikami publiczności> <folder input ComfyUI>
  python tools/wan_band.py crowd-queue  [adres ComfyUI]
  python tools/wan_band.py crowd-sheets <folder output ComfyUI>/ultrahero assets/stage/club/crowd
Osoba = 480×640, tułów na dole (ucięty w pasie), góra pusta na ręce. Arkusz osoby 8×4 (32 z 80 klatek, od 0.3.57; wcześniej 4×4).
Po wygenerowaniu obejrzeć wszystkie: Wan potrafi dorysować efekty (iskry, płomienie, obręcze) albo włosy łysemu;
takie przegenerować (`crowd-queue` z numerem osoby) i podmienić klatki w folderze output.

`starts` zapisuje ultrahero-<postać>-start.png (zielone tło, zapas nad głową i pod stopami).
`queue` kolejkuje 4 filmy (480×832, perkusja 832×480, 81 klatek, 4 kroki z LoRA lightx2v); wyniki to klatki PNG
w output/ultrahero/<postać>_NNNNN_.png. Potrzebne modele (Comfy-Org/Wan_2.2_ComfyUI_Repackaged):
wan2.2_i2v_{high,low}_noise_14B_fp8_scaled, wan2.2_i2v_lightx2v_4steps_lora_v1_{high,low}_noise,
umt5_xxl_fp8_e4m3fn_scaled, wan_2.1_vae. Na RTX 4070 (12 GB) jeden film to kilka minut.
`sheets` wycina zielone tło, bierze co drugą z 80 klatek (81. = pierwsza) i składa arkusze 8×5 z marginesem
GUTTER (jak `club_assets.py`, gra czyta je `FadeSheet` w `src/scene/club.ts`).
"""
import glob
import importlib.util
import json
import os
import random
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

GREEN = (12, 209, 26, 255)
COLS, ROWS = 8, 5
# Wysokość komórki w pikselach arkusza (jak w dawnych arkuszach Gemini); szerokość arkusza najwyżej 4096.
CELL_H = {'guitar': 442, 'vocal': 455, 'bass': 446, 'drums': 404}
MAX_W = 4096

NEG = ('camera movement, zoom, pan, walking, moving away, cropped head, cropped feet, extra limbs, extra fingers, '
       'deformed instrument, background change, shadows, text, watermark, blurry')
BAND = {
    # postać: (plik w arkuszach Gemini, kolumny, wiersze, szer., wys., prompt, dopisek do negatywnego)
    'guitar': ('1', 8, 4, 480, 832,
               'anime rock guitarist playing the black electric guitar energetically in rhythm, picking hand strums on each beat, '
               'fretting hand moves along the neck, head nodding to the beat, long hair swaying, knees bending slightly, '
               'static camera, character stays in the same place and size, flat green background', ''),
    'vocal': ('2', 6, 4, 480, 832,
              'anime rock singer in a black leather jacket singing passionately into the microphone on the mic stand, '
              'mouth opening and closing as he sings, head nodding to the beat, body leaning toward the microphone, '
              'free arm pumping and opening toward the audience, static camera, character stays in the same place and size, '
              'mic stand stays in place, flat green background', ', cable'),
    'bass': ('3', 6, 4, 480, 832,
             'anime rock bass player grooving in rhythm with the sunburst bass guitar, plucking fingers move on each beat, '
             'fretting hand moves along the neck, head bobbing to the beat, shoulders swaying, knees bending slightly, '
             'static camera, character stays in the same place and size, flat green background', ', cable'),
    'drums': ('4', 6, 4, 832, 480,
              'anime rock drummer playing a steady rock beat on the drum kit, right hand hitting the hi-hat, left hand hitting the snare, '
              'sticks moving fast, head nodding to the beat, cymbals shaking when hit, static camera, the drum kit stays in the same place, '
              'flat green background', ', moving drum kit, extra drumsticks'),
}


def club_assets():
    spec = importlib.util.spec_from_file_location('club_assets', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'club_assets.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def place(fr, W, H, hfrac, bottom=0.1, wmax=0.9):
    bb = fr.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    fr = fr.crop(bb)
    k = min(H * hfrac / fr.height, W * wmax / fr.width)
    fr = fr.resize((round(fr.width * k), round(fr.height * k)), Image.LANCZOS)
    bg = Image.new('RGBA', (W, H), GREEN)
    bg.alpha_composite(fr, ((W - fr.width) // 2, H - round(H * bottom) - fr.height))
    return bg.convert('RGB')


def starts(src, out):
    ca = club_assets()
    for name, (f, cols, rows, W, H, *_rest) in BAND.items():
        fr = ca.clean(ca.grid(Image.open(f'{src}/{f}.png'), cols, rows)[0])
        if name in ('vocal', 'bass'):
            fr = ca.drop_cables(fr)
        place(fr, W, H, 0.72 if H > W else 0.8).save(f'{out}/ultrahero-{name}-start.png')
        print(name, W, H)


def workflow(img, prefix, w, h, pos, neg, seed):
    U = 'wan2.2_i2v_%s_noise_14B_fp8_scaled.safetensors'
    L = 'wan2.2_i2v_lightx2v_4steps_lora_v1_%s_noise.safetensors'
    sampler = {'steps': 4, 'cfg': 1.0, 'sampler_name': 'euler', 'scheduler': 'simple', 'noise_seed': seed,
               'positive': ['12', 0], 'negative': ['12', 1]}
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': U % 'high', 'weight_dtype': 'default'}},
        '2': {'class_type': 'UNETLoader', 'inputs': {'unet_name': U % 'low', 'weight_dtype': 'default'}},
        '3': {'class_type': 'LoraLoaderModelOnly', 'inputs': {'model': ['1', 0], 'lora_name': L % 'high', 'strength_model': 1.0}},
        '4': {'class_type': 'LoraLoaderModelOnly', 'inputs': {'model': ['2', 0], 'lora_name': L % 'low', 'strength_model': 1.0}},
        '5': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['3', 0], 'shift': 5.0}},
        '6': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['4', 0], 'shift': 5.0}},
        '7': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', 'type': 'wan'}},
        '8': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['7', 0], 'text': pos}},
        '9': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['7', 0], 'text': neg}},
        '10': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'wan_2.1_vae.safetensors'}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': img}},
        '12': {'class_type': 'WanFirstLastFrameToVideo', 'inputs': {'positive': ['8', 0], 'negative': ['9', 0], 'vae': ['10', 0],
               'width': w, 'height': h, 'length': 81, 'batch_size': 1, 'start_image': ['11', 0], 'end_image': ['11', 0]}},
        '13': {'class_type': 'KSamplerAdvanced', 'inputs': {**sampler, 'model': ['5', 0], 'add_noise': 'enable', 'latent_image': ['12', 2],
               'start_at_step': 0, 'end_at_step': 2, 'return_with_leftover_noise': 'enable'}},
        '14': {'class_type': 'KSamplerAdvanced', 'inputs': {**sampler, 'model': ['6', 0], 'add_noise': 'disable', 'latent_image': ['13', 0],
               'start_at_step': 2, 'end_at_step': 10000, 'return_with_leftover_noise': 'disable'}},
        '15': {'class_type': 'VAEDecode', 'inputs': {'samples': ['14', 0], 'vae': ['10', 0]}},
        '16': {'class_type': 'SaveImage', 'inputs': {'images': ['15', 0], 'filename_prefix': prefix}},
    }


def queue(url):
    for name, (_f, _c, _r, W, H, pos, neg) in BAND.items():
        g = workflow(f'ultrahero-{name}-start.png', f'ultrahero/{name}', W, H, pos, NEG + neg, random.randint(0, 2**31))
        req = urllib.request.Request(f'{url}/prompt', data=json.dumps({'prompt': g}).encode(), headers={'Content-Type': 'application/json'})
        print(name, urllib.request.urlopen(req).read().decode())


def key(im):
    """Wycięcie zielonego tła: alfa z nadwyżki zieleni nad max(r, b), zieleń przy krawędziach przygaszona."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = 1 - np.clip((g - np.maximum(r, b) - 25) / 65, 0, 1)
    a[..., 1] = np.minimum(g, np.maximum(r, b) * 1.02)
    m = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    m = np.asarray(m).copy()
    m[:2] = 0; m[-2:] = 0; m[:, :2] = 0; m[:, -2:] = 0
    return Image.fromarray(np.dstack([np.clip(a, 0, 255), m]).astype(np.uint8), 'RGBA')


def sheets(src, out):
    pack = club_assets().pack
    gutter = 8
    for name in BAND:
        files = sorted(glob.glob(f'{src}/{name}_*.png'))[-81:][0:80:2]
        frames = [key(Image.open(f)) for f in files]
        bb = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
        x0, y0 = min(b[0] for b in bb) - 4, min(b[1] for b in bb) - 4
        x1, y1 = max(b[2] for b in bb) + 4, max(b[3] for b in bb) + 4
        s = min(1, CELL_H[name] / (y1 - y0), (MAX_W / COLS - 2 * gutter) / (x1 - x0))
        w, h = round((x1 - x0) * s), round((y1 - y0) * s)
        sheet = pack([f.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS) for f in frames], COLS, ROWS, w, h)
        sheet.save(f'{out}/{name}.webp', quality=88, method=6)
        print(name, sheet.size, 'cell', (w, h))


CROWD_W, CROWD_H = 480, 640
CROWD_MOVES = [
    'nodding the head to the beat and swaying the shoulders, then raising one fist high and pumping it in rhythm, then lowering it',
    'raising one hand with devil horns sign high above the head and shaking it to the beat, head banging',
    'clapping hands high above the head in rhythm, bobbing up and down',
    'jumping up and down on the beat with both arms raised high, cheering',
    'head banging hard to the beat, hair swinging, then throwing both fists in the air',
]
CROWD_NEG = ('fire, flames, sparkles, glow, rings, circles, halo, light effects, magic, motion lines, speed lines, particles, '
             'turning around, face, looking at the viewer, profile view, camera movement, zoom, pan, walking away, '
             'cropped hands, extra arms, extra fingers, background change, shadows, text, watermark, blurry')
# Osoby z poprawionym promptem (autor 2026-12-16: łysemu Wan dorysował włosy; nr 17 dostał inny ruch).
CROWD_FIX = {5: ('anime concert fan with a completely bald shaved head seen from behind, the head stays bald the whole time, facing away toward the stage, ', 3, ', hair, growing hair, wig, hat'),
             17: ('', 0, '')}
# Wszystkie 80 klatek filmu (0.4.56, autor 2026-12-18: 32 wybrane nierówno rwały ruch); musi zgadzać się z `club.ts`.
CROWD_COLS, CROWD_ROWS = 10, 8
CROWD_CELL_H = 200


def crowd_people(src):
    """Osoby z grafik Gemini: kolumny z pikselami rozdzielone pustymi, zbyt szerokie kawałki (dwie stykające się
    osoby) dzielone w najwęższym miejscu środkowej części."""
    people = []
    for f in sorted(glob.glob(f'{src}/*.png')):
        A = np.asarray(Image.open(f).convert('RGBA')).copy()
        col = (A[..., 3] > 40).sum(0)
        segs, x = [], 0
        while x < len(col):
            if col[x]:
                s = x
                while x < len(col) and col[x]:
                    x += 1
                if x - s > 40:
                    segs.append((s, x))
            x += 1
        for s, e in segs:
            parts = [(s, e)]
            if e - s > 500:
                m = s + (e - s) // 3 + int(np.argmin(col[s + (e - s) // 3:e - (e - s) // 3]))
                parts = [(s, m), (m, e)]
            for a, b in parts:
                p = Image.fromarray(A[:, a:b])
                people.append(p.crop(p.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()))
    return people


def crowd_starts(src, out):
    for i, p in enumerate(crowd_people(src), 1):
        k = min(CROWD_H * 0.6 / p.height, CROWD_W * 0.82 / p.width)
        p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        bg = Image.new('RGBA', (CROWD_W, CROWD_H), GREEN)
        bg.alpha_composite(p, ((CROWD_W - p.width) // 2, CROWD_H - p.height))
        bg.convert('RGB').save(f'{out}/ultrahero-crowd{i:02d}-start.png')
    print('people', i)


def crowd_queue(url, only=None):
    base = 'anime concert fan seen from behind, facing away toward the stage, back of the head visible the whole time, '
    for i in (only or range(1, 21)):
        pre, move, neg = CROWD_FIX.get(i, ('', (i - 1) % len(CROWD_MOVES), ''))
        pos = (pre or base) + CROWD_MOVES[move] + ', plain realistic motion without any visual effects, static camera, the person stays in the same place, flat green background'
        g = workflow(f'ultrahero-crowd{i:02d}-start.png', f'ultrahero/crowd{i:02d}', CROWD_W, CROWD_H, pos, CROWD_NEG + neg, random.randint(0, 2**31))
        req = urllib.request.Request(f'{url}/prompt', data=json.dumps({'prompt': g}).encode(), headers={'Content-Type': 'application/json'})
        print(i, urllib.request.urlopen(req).read().decode())


def crowd_sheets(src, out):
    pack = club_assets().pack
    os.makedirs(out, exist_ok=True)
    n = CROWD_COLS * CROWD_ROWS
    meta = []
    i = 1
    while glob.glob(f'{src}/crowd{i:02d}_*.png'):
        files = sorted(glob.glob(f'{src}/crowd{i:02d}_*.png'))[-81:]
        frames = [key(Image.open(files[round(j * 80 / n)])) for j in range(n)]
        bb = [f.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in frames]
        # Dół zostaje do krawędzi kadru (osoba ucięta w pasie), boki i góra przycięte do ruchu.
        x0, y0 = max(0, min(b[0] for b in bb) - 4), max(0, min(b[1] for b in bb) - 4)
        x1, y1 = min(CROWD_W, max(b[2] for b in bb) + 4), CROWD_H
        s = CROWD_CELL_H / (y1 - y0)
        w, h = round((x1 - x0) * s), CROWD_CELL_H
        sheet = pack([f.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS) for f in frames], CROWD_COLS, CROWD_ROWS, w, h)
        sheet.save(f'{out}/p{i:02d}.webp', quality=86, method=6)
        # Tułów z pierwszej klatki (ręce w dole): wysokość i środek jako ułamki komórki, żeby gra dała wszystkim
        # tę samą skalę tułowia, niezależnie od tego, jak wysoko sięgają ręce w animacji.
        t0 = bb[0]
        meta.append({'aspect': round(w / h, 4), 'torso': round((y1 - t0[1]) / (y1 - y0), 4),
                     'width': round((t0[2] - t0[0]) / (x1 - x0), 4), 'cx': round(((t0[0] + t0[2]) / 2 - x0) / (x1 - x0), 4)})
        print(i, sheet.size, 'cell', (w, h), meta[-1])
        i += 1
    with open(f'{out}/crowd.json', 'w', encoding='utf8') as fh:
        json.dump(meta, fh)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'starts':
        starts(sys.argv[2], sys.argv[3])
    elif cmd == 'queue':
        queue(sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8188')
    elif cmd == 'sheets':
        sheets(sys.argv[2], sys.argv[3])
    elif cmd == 'crowd-starts':
        crowd_starts(sys.argv[2], sys.argv[3])
    elif cmd == 'crowd-queue':
        crowd_queue(sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8188', [int(x) for x in sys.argv[3:]] or None)
    elif cmd == 'crowd-sheets':
        crowd_sheets(sys.argv[2], sys.argv[3])
