"""
Robi notes.chart (Clone Hero) z „muzycznego” pliku MIDI, w którym gitara gra prawdziwe wysokości dźwięków.

Użycie:  python tools/midi_to_chart.py wejscie.mid wyjscie.chart [nazwa ścieżki MIDI]

Zasada: w każdym takcie wysokości dźwięków rozkładamy na wszystkie progi według kolejności
(niższy dźwięk = próg bardziej na lewo), z zachowaniem kierunku melodii. Easy/Medium/Hard to uproszczenia Expert:
mniej nut (tylko mocne części taktu) i mniej progów. Co 4 takty jeden takt to fraza Ultra. Wynik jest punktem wyjścia; chart można
potem poprawić ręcznie w edytorze (np. Moonscraper).
"""
import struct
import sys

def read_midi(path):
    d = open(path, 'rb').read()
    division = struct.unpack('>H', d[12:14])[0]
    tracks = []
    i = 14
    while i < len(d):
        length = struct.unpack('>I', d[i + 4:i + 8])[0]
        t = d[i + 8:i + 8 + length]
        i += 8 + length
        p = 0
        tick = 0
        running = 0
        name = ''
        tempos = []
        sigs = []
        notes = []
        open_notes = {}

        def vlq():
            nonlocal p
            v = 0
            while True:
                b = t[p]
                p += 1
                v = (v << 7) | (b & 0x7F)
                if not b & 0x80:
                    return v

        while p < len(t):
            tick += vlq()
            s = t[p]
            if s & 0x80:
                p += 1
            else:
                s = running
            if s == 0xFF:
                mt = t[p]
                p += 1
                ln = vlq()
                data = t[p:p + ln]
                p += ln
                if mt == 0x03:
                    name = data.decode('latin1')
                elif mt == 0x51:
                    tempos.append((tick, 60_000_000 / int.from_bytes(data, 'big')))
                elif mt == 0x58:
                    sigs.append((tick, data[0], 2 ** data[1]))
                elif mt == 0x2F:
                    break
                continue
            if s in (0xF0, 0xF7):
                ln = vlq()
                p += ln
                continue
            running = s
            kind = s & 0xF0
            if kind in (0x80, 0x90):
                n, v = t[p], t[p + 1]
                p += 2
                if kind == 0x90 and v > 0:
                    open_notes[n] = tick
                elif n in open_notes:
                    start = open_notes.pop(n)
                    notes.append((start, n, tick - start))
            elif kind in (0xC0, 0xD0):
                p += 1
            else:
                p += 2
        tracks.append({'name': name, 'tempos': tempos, 'sigs': sigs, 'notes': sorted(notes)})
    return division, tracks


def build_difficulty(notes, res, lane_count, keep, sustain_min, window_beats=4):
    """notes: (tick, pitch, length) Expert; keep(tick) decyduje, czy nuta zostaje.

    Progi liczymy w oknach (domyślnie takt): wysokości w oknie rozkładamy na wszystkie progi,
    żeby gra używała całego gryfu, a w obrębie taktu wyższy dźwięk był zawsze bardziej w prawo.
    """
    kept = [n for n in notes if keep(n[0])]
    window = res * window_beats
    by_window = {}
    for tick, pitch, _ in kept:
        by_window.setdefault(tick // window, set()).add(pitch)
    mappings = {}
    for w, pitches in by_window.items():
        uniq = sorted(pitches)
        if len(uniq) == 1:
            mappings[w] = {uniq[0]: lane_count // 2}
        else:
            mappings[w] = {pitch: round(i * (lane_count - 1) / (len(uniq) - 1)) for i, pitch in enumerate(uniq)}
    out = []
    by_tick = {}
    for tick, pitch, length in kept:
        by_tick.setdefault(tick, []).append((pitch, length))
    for tick in sorted(by_tick):
        group = by_tick[tick]
        mapping = mappings[tick // window]
        # Akordy upraszczamy do najwyżej dwóch progów (najniższy i najwyższy dźwięk).
        pitches = sorted(set(p for p, _ in group))
        chosen = [pitches[0]] if len(pitches) == 1 else [pitches[0], pitches[-1]]
        lanes = sorted(set(mapping[p] for p in chosen))
        length = max(l for _, l in group)
        length = length if length >= sustain_min else 0
        for lane in lanes:
            out.append((tick, lane, length))
    return out


def ultra_phrases(notes, res, every_bars=4, offset_bars=1):
    """Frazy Ultra (star power): co `every_bars` taktów jeden takt, jeśli są w nim nuty."""
    bar = res * 4
    last = max((t for t, _, _ in notes), default=0)
    phrases = []
    b = offset_bars
    while b * bar <= last:
        start, end = b * bar, (b + 1) * bar
        inside = [t for t, _, _ in notes if start <= t < end]
        if inside:
            phrases.append((min(inside), max(inside) - min(inside) + 1))
        b += every_bars
    return phrases


def main():
    src, dst = sys.argv[1], sys.argv[2]
    wanted = sys.argv[3] if len(sys.argv) > 3 else 'Guitar'
    res, tracks = read_midi(src)
    tempos = [t for tr in tracks for t in tr['tempos']] or [(0, 120.0)]
    sigs = [s for tr in tracks for s in tr['sigs']] or [(0, 4, 4)]
    part = next(tr for tr in tracks if tr['name'].lower() == wanted.lower())
    notes = part['notes']

    beat = res
    eighth = res // 2
    sustain_min = res * 3 // 4  # sustain od 3/4 ćwierćnuty (krótsze dźwięki to zwykłe nuty)
    diffs = {
        'Expert': build_difficulty(notes, res, 5, lambda t: True, sustain_min),
        'Hard': build_difficulty(notes, res, 5, lambda t: t % eighth == 0, sustain_min),
        'Medium': build_difficulty(notes, res, 4, lambda t: t % beat == 0, sustain_min),
        'Easy': build_difficulty(notes, res, 3, lambda t: t % (beat * 2) == 0, sustain_min),
    }
    # Bas: te same nuty, przesunięte w dół zakresu (mniej progów), żeby różnił się od gitary.
    bass = {
        'Expert': build_difficulty(notes, res, 4, lambda t: True, sustain_min),
        'Hard': build_difficulty(notes, res, 4, lambda t: t % eighth == 0, sustain_min),
        'Medium': build_difficulty(notes, res, 3, lambda t: t % beat == 0, sustain_min),
        'Easy': build_difficulty(notes, res, 3, lambda t: t % (beat * 2) == 0, sustain_min),
    }

    lines = ['[Song]', '{', f'  Resolution = {res}', '  Offset = 0', '}', '[SyncTrack]', '{']
    events = [(t, f'TS {n}' + ('' if d == 4 else f' {d.bit_length() - 1}')) for t, n, d in sigs]
    events += [(t, f'B {round(bpm * 1000)}') for t, bpm in tempos]
    lines += [f'  {t} = {e}' for t, e in sorted(events, key=lambda x: (x[0], not x[1].startswith('TS')))]
    lines += ['}', '[Events]', '{', '  0 = E "section Intro"', '}']
    for name, inst in (('Single', diffs), ('DoubleBass', bass)):
        for diff in ('Expert', 'Hard', 'Medium', 'Easy'):
            lines += [f'[{diff}{name}]', '{']
            lines += [f'  {t} = N {lane} {length}' for t, lane, length in inst[diff]]
            lines += [f'  {t} = S 2 {length}' for t, length in ultra_phrases(inst[diff], res)]
            lines += ['}']
    open(dst, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
    print(f'{dst}: Expert {len(diffs["Expert"])} nut, Easy {len(diffs["Easy"])} nut')


if __name__ == '__main__':
    main()
