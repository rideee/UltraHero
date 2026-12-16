"""Muzycy sceny KLUB z animacji Wan 2.2 (autor 2026-12-16, 0.3.54).

Klatka startowa z arkusza Gemini (pierwsza klatka po Upscayl) jest pierwszą i ostatnią klatką filmu
(Wan 2.2 14B First-Last Frame to Video), więc pętla domyka się sama, a postać i kadr trzymają się grafiki.

Użycie (po kolei):
  python tools/wan_band.py starts <folder PNG z Upscayl (1.png–4.png)> <folder input ComfyUI>
  python tools/wan_band.py queue  [adres ComfyUI, domyślnie http://127.0.0.1:8188]
  python tools/wan_band.py sheets <folder output ComfyUI>/ultrahero assets/stage/club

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


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'starts':
        starts(sys.argv[2], sys.argv[3])
    elif cmd == 'queue':
        queue(sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8188')
    elif cmd == 'sheets':
        sheets(sys.argv[2], sys.argv[3])
