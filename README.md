# Ultra Hero

Przeglądarkowa gra rytmiczna z gitarą w stylu pixel art (three.js). Gracz importuje własne utwory w formacie Clone Hero.

Status: budowa wersji 0.1 (etap 1 gotowy). Projekt gry: [docs/projekt-gry.md](docs/projekt-gry.md), makiety ekranów: [docs/mockups](docs/mockups).

## Licencje

- Kod: GPL-3.0-or-later (plik `LICENSE`).
- Własne grafiki i dźwięki: CC BY-SA 4.0.
- Gra zawiera dwa przykładowe utwory na licencji CC0 (spis w `ASSETS.md`); resztę gracz importuje sam.

## Uruchomienie

```
npm install
npm run dev
```

Gra działa pod http://localhost:5173 (F3 włącza i wyłącza nakładkę debugową).

## Aplikacja na komputer (Windows)

```
npm run desktop      # zbudowanie gry i uruchomienie w oknie Electron
npm run dist:win     # release/UltraHero-<wersja>-portable.exe (jeden plik, bez instalacji)
```

Aplikacja uruchamia w sobie ten sam serwer co Docker (tylko na `127.0.0.1`). Folder z utworami
(np. Songs z Clone Hero) wybierasz w grze: Wybór utworu → „Połącz folder z muzyką…”. F11 to pełny ekran.

## Serwer domowy (Docker, np. ZimaOS)

```
cd docker
cp .env.example .env     # ustaw ULTRAHERO_HOST (adres serwera) i SONGS_PATH (folder z utworami)
docker compose up -d --build
```

Gra: `https://ULTRAHERO_HOST:8443`. HTTPS jest potrzebny, żeby w przeglądarce działał pad. Certyfikat
wystawia Caddy z własnego CA. Żeby przeglądarka nie ostrzegała, zainstaluj na urządzeniach jego certyfikat
główny `docker/caddy/data/caddy/pki/authorities/local/root.crt` (albo za pierwszym razem zaakceptuj ostrzeżenie).
Bez HTTPS gra jest też pod `http://ULTRAHERO_HOST:8080`.

Sam serwer bez Dockera: `npm run build`, potem `SONGS_DIR=/ścieżka/do/utworów npm run server`.

Wdrożenie na serwer domowy (przez SSH, host SSH): `bash tools/deploy-zima.sh`. Utwory z `/srv/muzyka`.

### Profile i administrator

Na serwerze gra wymaga profilu: po „naciśnij dowolny klawisz” wybierasz gracza i wpisujesz hasło albo zakładasz
nowy profil. Wyniki należą do profilu i widzą je wszyscy gracze tego serwera. Dane leżą w `DATA_DIR`
(`ultrahero-data.json`; hasła tylko jako skróty scrypt). Panel administratora (lista profili, nowe hasło,
usuwanie) jest na ekranie profili; jego hasło to zmienna `ADMIN_PASSWORD` (w aplikacji .exe ustawiasz je przy
pierwszym wejściu do panelu).
