# Zasoby zewnętrzne

Spis cudzych plików w repozytorium: skąd są i na jakiej licencji. Licencje sprawdzone na stronach źródłowych 2026-12-09.

## Muzyka

| Plik | Utwór | Autor | Źródło | Licencja |
|---|---|---|---|---|
| `assets/songs/megasong/song.mp3` | Megasong | Emma_MA | https://opengameart.org/content/megasong | CC0 1.0 |
| `assets/songs/rock-theme-song/song.wav` | Rock Theme Song | Umplix | https://opengameart.org/content/rock-theme-song | CC0 1.0 |
| `assets/songs/rock-theme-song/source/rock_theme_song.mid` | Rock Theme Song (MIDI) | Umplix | https://opengameart.org/content/rock-theme-song | CC0 1.0 |

CC0 nie wymaga podawania autorów; podajemy ich z grzeczności (również w napisach w grze).

Nazwy plików audio zmienione na układ Clone Hero (`song.*`); zawartość bez zmian.

## Charty (własne, CC BY-SA 4.0)

| Plik | Opis |
|---|---|
| `assets/songs/rock-theme-song/notes.chart`, `song.ini` | Wygenerowane z MIDI autora narzędziem `tools/midi_to_chart.py` (gitara i bas, 4 poziomy). |

## Czcionki

| Czcionka | Autor | Źródło | Licencja |
|---|---|---|---|
| Pixelify Sans (400, 700; łacina i łacina rozszerzona) | Stefie Justprince | paczka npm `@fontsource/pixelify-sans` (Google Fonts) | SIL Open Font License 1.1 |

Czcionka jest wkładana do builda przez Vite z `node_modules` (nie ładujemy jej z sieci). Licencja OFL pozwala ją rozpowszechniać z grą, także w grze na GPL.
