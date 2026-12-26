<p align="center">
  <img src="assets/ui/neon.webp" alt="Ultra Hero" width="420">
</p>
<!-- version-footer -->
<p align="center"><sub>v0.6.25 · Open Source (GPL-3.0) · created by Michał Kątnik · github.com/rideee/UltraHero</sub></p>
<!-- /version-footer -->

<p align="center">
  <b>Play your Clone Hero library solo or with up to three friends.</b><br>
  Pick up a USB guitar, a gamepad or a keyboard. Play on Windows, in a browser or on your own server.
</p>

<p align="center">
  <a href="https://github.com/rideee/UltraHero/releases/latest"><b>Download for Windows x64</b></a> ·
  <a href="#2-home-server-docker">Host with Docker</a> ·
  <a href="#screenshots">Gallery</a> ·
  <a href="README.pl.md">Polski</a>
</p>

![Gameplay](docs/screenshots/en-gameplay.webp)

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Ways to play](#ways-to-play)
- [1. Desktop app (Windows)](#1-desktop-app-windows)
- [2. Home server (Docker)](#2-home-server-docker)
- [3. From source (developers)](#3-from-source-developers)
- [Songs](#songs)
- [Chart Forge (song file repair)](#chart-forge-song-file-repair)
- [Controls](#controls)
- [Profiles, scores and the administrator](#profiles-scores-and-the-administrator)
- [Licences and credits](#licences-and-credits)
- [Roadmap](#roadmap)

## Features

- **The Underground.** Each profile starts here and remembers your stage choice. In multiplayer, the first player picks the shared stage. A five-piece band plays in a 3D club: the musicians keep the tempo of the song, the singers sing when there are vocals and dance when there are none. The screen behind them shows the time left, title and artist, and the cameras also look from behind the band at the audience and the dancers. Switch to a still panorama, black or a Legacy club with music videos under **Options → Background**.
- **3D highway.** Raised frets stay lit through sustains. White highlights mark HOPOs, textured caps mark taps and the side rails light up in your Ultra colour.
- **Campaign and shop.** Go on tour with songs from your library, alone or with up to three friends. Earn stars to unlock stages and spend Ultcoins on highway themes, Ultra colours, hit effects, nick styles and titles. Cosmetics leave scoring unchanged.
- **Setlists and rivals.** Queue songs for a solo or multiplayer session. Race a recorded performance and watch the score gap change as you play.
- **Performance analysis.** Review timing, missed frets and note types after a song, then practise the sections that cost you points.
- **Your music.** Reads songs in the Clone Hero format: a folder with `notes.chart` or `notes.mid` plus `song.ini`, a `.zip`, or a `.sng` file. Multi-track audio (guitar, bass, drums, vocals as separate stems) plays in sync.
- **Full mechanics.** Chords, HOPOs and taps, open notes, sustains with whammy, combo and multiplier, Ultra (double points, charged by special phrases), solos with a bonus, section names.
- **Two play styles.** *Gamepad mode* (a fret press plays the note, great on a keyboard or pad) or classic *strum mode* (hold the fret, hit strum).
- **Missing difficulties are generated.** When a song only has an Expert chart, the game builds Hard, Medium and Easy from it (marked with a robot icon).
- **Honest timing.** Time comes from the audio clock; built-in audio and video latency calibration; Perfect / Good / OK grades.
- **Practice and karaoke.** Practice any section at a slower tempo (pitch stays the same) in a loop; results are split into sections with the weakest one marked; song lyrics run at the top of the screen in solo play.
- **Handy library.** Favourites, sorting and groups (artist, title, recently or most played, difficulty), fast scrolling, song preview, your best score next to every song. Parts: guitar, bass, rhythm, co-op guitar and keys.
- **Profiles and shared high scores.** On a server every player has a password-protected profile, several players can be logged in on one device, and everyone sees everyone's scores. Every finished song stays on the board for good, with a small icon showing what it was played on (keyboard, pad, guitar) and whether with strum. Search the board by player, song, artist or level.
- **Settings that follow the player.** Control profiles, note speed, colour-blind mode, auto Ultra, mute on miss and calibration (per device) belong to the player's profile on the server, so they follow them to any computer.
- **Home server extras.** A public `/stats` page with charts and every score, an `/admin` panel in the browser (event log, profiles, scores, song library with uploads, database backup) and live bubbles in the game when someone logs in or starts a song.
- **Local multiplayer for 2–4 players.** Each player on their own pad or keyboard (two people can share one keyboard), each with their own part and level. Versus, or co-op with a band score, band Ultra and a team leaderboard.
- **Control profiles.** Several sets of keys and pad buttons, each with its own play mode, picked before every game.
- **Wide screens.** Everything that matters stays in the middle 16:9; 21:9 and 32:9 monitors show more of the stage.
- **Hit rules like Clone Hero** (*Classic*): ±70 ms window, held frets, anchoring, extended sustains. The wider *Simplified* rules are one click away, with separate score tables.
- **Keyboard, gamepad, USB guitar.** Known guitars (CRKD, PDP, Rock Band and Guitar Hero for Xbox 360, Xbox One, PS3, PS4, PS5 and Wii) get a ready-made profile. Every key and button can be remapped; a USB guitar wizard asks for each fret, strum, whammy and tilt in turn and recognises buttons and axes (works when the browser sees the guitar as a gamepad).
- **Polish and English**, a *How to play* screen that explains every mechanic with your current key bindings, colour-blind mode, optional guitar track mute on a miss, music in the menu (its title shows in the corner), song previews.

## Screenshots

Captured in Ultra Hero 0.6.14 with demo profiles, songs and scores.

| | |
|:-:|:-:|
| ![Close-up of the band](docs/screenshots/en-closeup.webp) The band up close | ![View from behind the band](docs/screenshots/en-backstage.webp) The club seen from behind the band |
| ![Main menu](docs/screenshots/en-menu.webp) Main menu | ![Song select](docs/screenshots/en-songselect.webp) Song select |
| ![Campaign](docs/screenshots/en-campaign.webp) Campaign tour | ![Shop](docs/screenshots/en-shop.webp) Highway preview in the shop |
| ![Results](docs/screenshots/en-results.webp) Results | ![High scores](docs/screenshots/en-highscores.webp) High scores with search |
| ![How to play](docs/screenshots/en-howto.webp) How to play | ![Options](docs/screenshots/en-settings.webp) Options |
| ![Multiplayer lobby](docs/screenshots/en-lobby.webp) Multiplayer lobby | ![Co-op high scores](docs/screenshots/en-coop.webp) Co-op high scores |

Four players on a 16:9 screen, each highway in a quarter:

![Multiplayer](docs/screenshots/en-multiplayer.webp)

On a 32:9 monitor the highway stays the same size and the stage fills the extra width:

![Ultrawide](docs/screenshots/en-ultrawide.webp)

On a home server, the `/stats` page and the `/admin` panel in the browser:

| | |
|:-:|:-:|
| ![Statistics](docs/screenshots/en-stats.webp) Statistics (`/stats`) | ![High scores on /stats](docs/screenshots/en-stats-scores.webp) Every score with device and strum icons |
| ![Administration](docs/screenshots/en-admin.webp) Player management in /admin | ![Profiles](docs/screenshots/en-profiles.webp) Profile selection in the game |

## Ways to play

| | Who it is for | What you need |
|---|---|---|
| **[Desktop app](#1-desktop-app-windows)** | One computer, nothing to set up | Windows 10/11 |
| **[Home server](#2-home-server-docker)** | A household or group of friends: shared songs, profiles and scores, play from any device on the network | A machine with Docker (NAS, home server, mini PC) |
| **[From source](#3-from-source-developers)** | Developers | Node.js 24 |

The game is developed and tested in Chromium-based browsers (Chrome, Edge, Opera, Brave) and in the desktop app's own window, which is Chromium too.

## 1. Desktop app (Windows)

![Ultra Hero Launcher](docs/screenshots/en-launcher.webp)

1. Download `UltraHero-Launcher-<version>.zip` from [Releases](https://github.com/rideee/UltraHero/releases/latest) and unpack it into a folder of its own, for example `D:\Games\UltraHero`. There is no installer.
2. Run **Ultra Hero Launcher.exe** and click **DOWNLOAD THE GAME**. The game lands in the `games` folder beside the launcher. The program is not code-signed, so Windows SmartScreen may warn you on first start: *More info → Run anyway*.
3. In the game: **Play solo → Link music folder…** and pick your songs folder (for example the `Songs` folder of Clone Hero). The app remembers it and reads all its subfolders. **Add another folder…** adds more places, the game joins them into one library.
4. The game asks you to create a profile. The administrator panel (under **Profiles**) asks you to set its password on first use.

- **Updates:** the launcher shows new versions of the game and of itself, one button installs them. The previous version of the game stays, you can go back to it in the launcher's options.
- **Several servers:** each address added in the launcher's options (since 1.3.0) has its own button on the start screen and its own "Load the game" setting.
- The launcher's options also hold the settings of this computer: the game servers, the song folders, the 3D stage or a still picture, full screen, shortcuts on the desktop and in the Start menu.
- **Slow computer or a fast monitor?** **Options → GRAPHICS** has the picture quality (automatic, high, medium, low), every part of the stage, stage sharpness and a frame limit. **PERFORMANCE TEST** plays several seconds of a concert, shows the average and the lowest frame rate and suggests a quality. `F3` shows the frame counter. The launcher has the same options, without the test.
- Older `UltraHero-<version>-portable.exe` files use the same data folder, so profiles and scores stay when you switch to the launcher.
- **F11** toggles full screen (also in *Options → Full screen*).
- The app keeps its settings, profiles and scores in `%APPDATA%\ultra-hero` (`config.json` and the `data` folder). Back up that folder to keep your scores.
- Inside, the app runs the same small server as the Docker version, listening only on `127.0.0.1`.
- **Playing with a home server:** type its address in **Options → GAME SERVER**. **LOAD THE GAME** picks whether the whole game comes from the server or from this computer (then only songs, profiles and scores come from the server). When the versions do not fit, the app loads the game from the server by itself.

## 2. Home server (Docker)

One server for the whole household: songs live in one folder on the server, everyone plays from their own browser and the scores are shared.

### Requirements

- Docker with Docker Compose (any NAS or home server that runs containers, e.g. ZimaOS, Unraid, TrueNAS, Synology, a Raspberry Pi 4/5 or a mini PC).
- A folder with songs on that machine.
- Devices to play on: a Chromium-based browser.

### Install

```bash
git clone https://github.com/rideee/UltraHero.git
cd UltraHero/docker
cp .env.example .env
```

Edit `.env`:

| Variable | Meaning |
|---|---|
| `ULTRAHERO_HOST` | The server's address on your network (IP or host name) that players type into the browser |
| `SONGS_PATH` | Path to the songs folder on the server (mounted read-only) |
| `SINGER_LOOKUP` | The server asks the free MusicBrainz database whether the singer of an artist in your library is male or female, so the right vocalist sings on stage. Well-known artists come from a list in the game (`server/singers.json`), the server asks only about the rest. Only artist names are sent, and each answer is stored. `0` turns it off; the administrator can also switch it off at `/admin` |
| `ADMIN_PASSWORD` | Administrator password (creating and deleting profiles, resetting passwords). Leave it empty to turn the panel off |
| `HTTP_PORT` / `HTTPS_PORT` | Ports on the server (default 8080 and 8443) |

Start it:

```bash
docker compose up -d --build
```

Open `https://ULTRAHERO_HOST:8443` on any device on the network.

### Why HTTPS, and the certificate warning

Browsers only allow gamepads and some other features on secure pages (HTTPS or `localhost`). The bundled **Caddy** container serves the game over HTTPS with a certificate from its own local certificate authority. Because that authority is not publicly known, the browser warns the first time. Either:

- accept the warning once on each device, or
- install the authority's root certificate on your devices, and the warning goes away for good. Caddy creates it on first start at `docker/caddy/data/caddy/pki/authorities/local/root.crt`.

The game also answers over plain HTTP at `http://ULTRAHERO_HOST:8080`, but there the browser may block gamepads.

### Behind your own reverse proxy (domain with a public certificate)

If you already run a reverse proxy (Nginx Proxy Manager, Traefik, Caddy…) with a domain and a public certificate, point it at the game container's HTTP port (`8080`) and you can remove the `caddy` service from `docker-compose.yml`. Plain HTTP forwarding is enough; audio files are served with range requests.

### Updating

```bash
cd UltraHero
git pull
cd docker
docker compose up -d --build
```

Profiles, scores and the event log are kept in the SQLite database `docker/data/ultrahero.db` and survive updates. To back it up, stop the container and copy that file (with `ultrahero.db-wal`, if present). Passwords are stored only as scrypt hashes.

### Without Docker

```bash
npm ci
npm run build
SONGS_DIR=/path/to/songs DATA_DIR=/path/to/data ADMIN_PASSWORD=change-me PORT=8080 npm run server
```

Put HTTPS in front of it yourself (see above).

### Adding songs on the server

Copy song folders, `.zip` or `.sng` files into `SONGS_PATH`, then open `/admin` → **Library** and press **Refresh**. In the same place you can allow players to refresh the library themselves and to add songs straight into their own browser (*Add files…* / *Add folder…*; those stay on that device only). Both are off by default. Without the admin panel, new songs are read when the game is reloaded.

## 3. From source (developers)

Requires Node.js 24.

```bash
git clone https://github.com/rideee/UltraHero.git
cd UltraHero
npm install
npm run dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload; the debug overlay is on (Shift+F3 toggles it) |
| `npm test` | Unit tests (Vitest): chart parsers, timing, scoring, library, server |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build into `dist/` |
| `npm run server` | Serves `dist/` with the song folder and profiles (see *Without Docker*) |
| `npm run desktop` | Builds and opens the Electron desktop app |
| `npm run dist:win` | Builds the portable Windows app into `release/`. Support for Xbox guitars also needs Visual Studio Build Tools (C++) and the Windows SDK |
| `npm run launcher` | Opens the launcher that downloads and updates the game ([how it works, in Polish](docs/plan-launcher.md)); `npm run dist:launcher` and `npm run dist:game` build it and the game package |

Without the server the game works fully in the browser: songs are linked with the File System Access API or stored in IndexedDB, and scores stay in the browser.

Code map and conventions: [CLAUDE.md](CLAUDE.md). Design decisions: [docs/projekt-gry.md](docs/projekt-gry.md). Both are in Polish.

## Songs

Ultra Hero uses the same song format as Clone Hero:

```
Songs/
  Artist - Title/
    notes.chart     (or notes.mid)
    song.ini
    song.ogg        (or guitar.ogg, bass.ogg, drums.ogg, vocals.ogg… ; .opus / .mp3 / .wav also work)
    album.png       (optional cover)
  Another Song.sng
  Yet Another.zip
```

The game ships with one example song (*Rock Theme Song* by Umplix, CC0) and a metronome track used for calibration. Other songs you add yourself; only use songs you have the right to use.

## Chart Forge (song file repair)

**Ultra Hero Chart Forge** is a separate Windows app (its own release, `UltraHero-ChartForge-<version>.exe`) that repairs song files so that they are complete in every game, also in Clone Hero or YARG. It has three tabs:

- **Levels:** writes the easier levels the game generates into the chart files themselves.
- **Difficulty:** fills in the missing 0–6 rating of each instrument, worked out from the notes as in the game. On request it also replaces existing ratings.
- **Length:** corrects a missing or wrong song length using the length of the recording.

1. Choose your song library folder (or drop it on the window). The tool scans song folders (`notes.mid` / `notes.chart`) and `.sng` files and shows what is missing or wrong. ZIP archives are skipped.
2. Pick the output: **To a new folder** (default: only changed songs are written there, keeping the folder layout, originals untouched) or **Replace the original files** (optionally keeping a `.bak` copy).
3. Untick what you do not want to change and click the button. Missing Hard, Medium and Easy are made from the hardest existing level with the same rules as in the game; every written file is read back and checked.

From source: `npm run forge` (window), `npm run dist:forge` (portable .exe in `release-forge/`).

![Chart Forge](docs/screenshots/en-chart-forge.webp)

## Controls

Controls live in **control profiles**: each profile has its own keys, pad buttons and play mode (*no strum* = gamepad mode, or *with strum*). There are four to start with, so up to four people can share one computer:

| Profile | Frets | Strum | Ultra | Whammy |
|---|---|---|---|---|
| Keyboard 1 | `A` `S` `D` `F` `G` | `Space` | `X` | `Q` |
| Keyboard 2 (right side) | `.` `/` `Num 1` `Num 2` `Num 3` | `Num Enter` (down) / `Num 9` (up) | `Num 0` | `Right Shift` |
| Xbox pad | `LT` `LB` `RB` `RT` `A` | D-pad or either stick up / down | `Y` / `Back` | Either stick left / right |
| Xbox pad - A in the middle | `LT` `LB` `A` `RB` `RT` | D-pad or either stick up / down | `Y` / `Back` | Either stick left / right |

Keyboard profiles have no pad buttons and pad profiles have no keys (except `Esc` for pause), so pick a pad profile in “Who is playing?” when you play on a pad.

On a server the control profiles belong to the logged-in player (each player has their own set; guests borrow a player's profile). **Options → Controls** first asks whose profiles to edit; the **PLAYER** row at the top of Options picks whose game settings you change.

**USB guitar:** press any button and the game offers a ready-made profile. For a guitar it does not know, open a control profile and choose **USB GUITAR WIZARD…**. The game asks for each fret, strum down and up, whammy, Ultra (tilt or a button) and Start; `Enter` skips a step, `Esc` cancels, and at the end the green fret saves.

Every profile also works with a pad. Before each song (solo too) the **Who is playing?** box lets you pick the player, the control profile and the mode, so someone else can play on their own keys without opening the options. The game remembers the last profile of each player. Manage profiles in **Options → Controls**: rename, change the mode, add keys (one action can have several keys or buttons: press a key to add it, press it again to remove it), add new profiles (at least four always stay). The *How to play* screen always shows the keys of the profile in use.

### Multiplayer (local, 2–4 players)

On a gamepad the sticks move through menus like the D-pad. New control profiles start empty: you assign every key yourself.

**Local multiplayer** in the PLAY menu opens the song list; after choosing a song the lobby opens:

- Each player joins by pressing a fret or strum on their own device: a pad, or the keys of a keyboard profile. Keyboard 1 and Keyboard 2 (right side) count as two devices, so two people can share one keyboard.
- Each player picks their profile (when logged in), control profile, mode, part and level. `Del` removes a player. `Tab` (pad: X) jumps to the next player (`Shift+Tab` back), `PgUp` to the game mode, `PgDn` to PLAY.
- Multiplayer needs at least 2 players; for one player use Play solo.
- **Versus**: everyone plays for themselves and the highest score wins. **Co-op**: the band score counts. Band Ultra: when several players have Ultra on at once, each gets ×3 (two players) or ×4 (three or four) instead of ×2.
- The highways stand side by side: full size on ultrawide screens, smaller on 16:9. Four players on 16:9 get a 2×2 grid (each highway in a quarter of the screen). Names, scores and stars stay readable at the top of each player's area; below them each player sees their own keys for the first seconds of the song and in the pause menu. The layout adapts live when the window changes.
- The game remembers the lobby (players, devices, parts, mode) for the next session.

| Action | Keyboard (first profile) | Gamepad |
|---|---|---|
| Frets (green, red, yellow, blue, orange) | `A` `S` `D` `F` `G` | `LT` `LB` `RB` `RT` `A` |
| Strum (strum mode) | `Space` | D-pad or either stick up / down |
| Ultra | `X` | `Y` / `Back` |
| Whammy | `Q` | Either stick left / right |
| Pause | `Esc` | `Start` |

| Anywhere | |
|---|---|
| `F8` | Mute / unmute everything |
| `Num +` / `=`, `Num −` / `-` | Master volume up / down (keys can be changed in Settings; during play a key bound to a player stays with the game) |
| `F11` | Full screen |
| `F3` | Frame counter |
| `Shift` + `F3` | Debug overlay (frame time, audio clock, resolution) |
| `Backspace` / right mouse button | Back |

## Profiles, scores and the administrator

- **Without a server** (the browser on its own): no profiles, scores are stored in the browser.
- **On a server or in the desktop app** the game needs a profile. After *Press any button* you log in by typing your nick and password, or create a new profile. Profile names are not listed publicly.
- **Several players on one device:** log in more profiles under **Profiles**; the default profile (★) plays solo. With more than one player logged in, *Play* asks who is playing and the score goes to that player. **Log out** lets you log out one player or everyone. This only clears the browser's memory; the profiles stay on the server.
- **High scores** show all players by default, grouped by song (harder level and higher score first). ← → switches between the tabs *Mine*, *All players* and *Co-op*, and you can search by player, title, artist or level.
- **Co-op** has its own table: the team score of each finished co-op song with the line-up (players, parts, levels). On a server a team score is saved when at least one player has a profile; guests who played with them are listed too. Without a server team scores stay in the browser. In multiplayer the score of each player with a profile also goes to their own scores, like solo; guests' own scores are saved only without a server.
- **Administrator** (Profiles → Administrator): list of profiles, a new password for a player, deleting a profile. On a server the password is `ADMIN_PASSWORD`; in the desktop app you set it on first use.
- **Public statistics** at `/stats` include player profiles, leaderboards, individual performances, setlists and campaign tours. Browse the shop there or sign in to spend Ultcoins.
- **Administrator page `/admin`** (in the browser, outside the game; same password as the in-game panel): an overview with charts (games, logins and failed logins per day, most played songs, most active players, server state), the event log with filters (event type, player, text, dates), profiles (details with settings and sessions, new password, log out everywhere, reset settings, delete, new profile), all stored scores with deleting single ones, the song library (every song in the server folder with search and sorting; hide, upload `.sng`, `.zip` or a song folder, delete to a bin, restore; library problems) and a download of a consistent database backup. Uploading and deleting need write access to the songs folder (`SONGS_PATH` mounted without `:ro`).

## Licences and credits

- **Code:** GPL-3.0-or-later ([LICENSE](LICENSE)).
- [Band models, rigs, animation clips and equipment](assets/band/README.md) by Michał Kątnik (rideee), created with Meshy and the scripts in `tools/`, CC BY 4.0. The whole band is in this repository, so every build shows the same concert.
- **Own art, logo, icons, charts and the club stage:** CC BY-SA 4.0, by the author (the club, band and crowd were generated with Gemini and animated with Wan 2.2).
- **Bundled music:** *Rock Theme Song* by Umplix, CC0 (OpenGameArt).
- **3D characters** adapted from [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) — Quaternius (CC0 1.0).
- **Fonts:** Exo 2, Barlow Semi Condensed, VT323, Jersey 10, New Rocker (SIL Open Font License).
- **Built with** three.js, Vite, TypeScript and Electron.

The full list of third-party assets is in [ASSETS.md](ASSETS.md).

Created by Michał Kątnik.

## Roadmap

- **0.2 (done):** local multiplayer for 2–4 players, co-op with band Ultra and a team leaderboard, control profiles. See [CHANGELOG.md](CHANGELOG.md).
- **0.3 (done):** USB guitar wizard, player settings stored on the server, `/stats` and `/admin` pages, live notices, SQLite database, every score kept with device and strum icons.
- **0.4 (done):** the live club stage with an animated band and crowd, music videos on the stage's LED screen, practice mode and karaoke, favourites and sorting, Chart Forge.
- **0.5 (available)** brings the new interface and The Underground to the desktop and browser.
- **Next:** more stages and backgrounds.
