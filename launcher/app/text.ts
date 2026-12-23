// Teksty launchera. SPDX-License-Identifier: GPL-3.0-or-later
const pl = {
  play: 'GRAJ', playServer: 'GRAJ Z SERWEREM', playLocal: 'GRAJ LOKALNIE', playLocalSub: 'Własne utwory i profile z tego komputera',
  download: 'POBIERZ GRĘ', update: 'AKTUALIZUJ', cancel: 'ANULUJ', settings: 'USTAWIENIA', quit: 'WYJDŹ', back: 'WRÓĆ',
  installed: 'Zainstalowana wersja', none: 'Gra nie jest jeszcze pobrana', upToDate: 'Masz najnowszą wersję', older: 'To starsza wersja. Do {v} wrócisz w ustawieniach.',
  available: 'Dostępna wersja {v}', size: '{n} MB', beside: 'z pliku obok launchera', notes: 'Co nowego', nothing: 'Nie ma jeszcze wydania dla launchera.',
  checking: 'Sprawdzam aktualizacje…', again: 'Sprawdź ponownie', offline: 'Nie udało się sprawdzić aktualizacji. Sprawdź internet.',
  limit: 'GitHub chwilowo nie przyjmuje kolejnych zapytań. Spróbuj za godzinę.',
  downloading: 'Pobieram {v}… {p}%', checkingPack: 'Sprawdzam i rozpakowuję…', starting: 'Uruchamiam grę…',
  blocked: 'Wersja {v} wymaga nowego launchera.', newLauncher: 'Jest nowy launcher {v}.', get: 'POBIERZ',
  errNetwork: 'Pobieranie przerwane. Naciśnij jeszcze raz, a zacznie się od miejsca, w którym stanęło.',
  errDamaged: 'Pobrany plik był uszkodzony i został usunięty. Spróbuj jeszcze raz.', errSpace: 'Za mało miejsca na dysku.',
  errStart: 'Gra się nie uruchomiła. Zamknij inne okna Ultra Hero albo wróć do poprzedniej wersji w ustawieniach.',
  srvWait: 'łączę…', srvDown: 'nie odpowiada', srvFits: 'działa, wersja {v}', srvOther: 'działa, wersja {v}. Gra wczyta się z serwera',
  computer: 'Ustawienia tego komputera', computerSub: 'Działają dla każdego profilu na tym komputerze. Resztę zmienisz w grze.',
  server: 'Serwer gry', serverHint: 'np. https://mojserwer.pl', save: 'ZAPISZ', remove: 'USUŃ', saved: 'Zapisane', badUrl: 'To nie jest poprawny adres.', noAnswer: 'Pod tym adresem nie odpowiada Ultra Hero.', busy: 'Najpierw zamknij grę.',
  from: 'Skąd brać grę', fromLocal: 'Z tego komputera', fromServer: 'Z serwera', fromSub: 'Z tego komputera: szybszy start, z serwera przychodzą tylko utwory, profile i wyniki.',
  scene: 'Scena', sceneProfile: 'Według profilu', scene3d: 'Koncert 3D', sceneStill: 'Statyczny obraz', sceneSub: 'Statyczny obraz odciąża słabszy komputer.',
  full: 'Pełny ekran', on: 'Włączony', off: 'Wyłączony', songs: 'Folder z utworami', songsNone: 'Nie wybrano', choose: 'WYBIERZ', songsSub: 'Do grania lokalnie.',
  version: 'Wersja gry', versionSub: 'Poprzednia wersja zostaje po aktualizacji, więc możesz do niej wrócić.', lang: 'Język launchera', launcher: 'Launcher {v}',
};
type Text = Record<keyof typeof pl, string>;
const en: Text = {
  play: 'PLAY', playServer: 'PLAY WITH SERVER', playLocal: 'PLAY LOCALLY', playLocalSub: 'Your songs and profiles on this computer',
  download: 'DOWNLOAD THE GAME', update: 'UPDATE', cancel: 'CANCEL', settings: 'OPTIONS', quit: 'QUIT', back: 'BACK',
  installed: 'Installed version', none: 'The game is not downloaded yet', upToDate: 'You have the newest version', older: 'This is an older version. Go back to {v} in the options.',
  available: 'Version {v} is available', size: '{n} MB', beside: 'from the file beside the launcher', notes: 'What is new', nothing: 'There is no release for the launcher yet.',
  checking: 'Checking for updates…', again: 'Check again', offline: 'Could not check for updates. Check your internet connection.',
  limit: 'GitHub is not taking more requests for now. Try again in an hour.',
  downloading: 'Downloading {v}… {p}%', checkingPack: 'Checking and unpacking…', starting: 'Starting the game…',
  blocked: 'Version {v} needs a new launcher.', newLauncher: 'There is a new launcher {v}.', get: 'DOWNLOAD',
  errNetwork: 'The download stopped. Press again to continue from the same place.',
  errDamaged: 'The downloaded file was damaged and has been removed. Try again.', errSpace: 'Not enough disk space.',
  errStart: 'The game did not start. Close other Ultra Hero windows or go back to the previous version in the options.',
  srvWait: 'connecting…', srvDown: 'not responding', srvFits: 'online, version {v}', srvOther: 'online, version {v}. The game will load from the server',
  computer: 'Options of this computer', computerSub: 'They work for every profile on this computer. The rest is in the game.',
  server: 'Game server', serverHint: 'e.g. https://myserver.com', save: 'SAVE', remove: 'REMOVE', saved: 'Saved', badUrl: 'This is not a valid address.', noAnswer: 'Ultra Hero does not respond at this address.', busy: 'Close the game first.',
  from: 'Load the game', fromLocal: 'From this computer', fromServer: 'From the server', fromSub: 'From this computer: a faster start, only songs, profiles and scores come from the server.',
  scene: 'Stage', sceneProfile: 'As in the profile', scene3d: '3D concert', sceneStill: 'Still picture', sceneSub: 'A still picture helps a slower computer.',
  full: 'Full screen', on: 'On', off: 'Off', songs: 'Song folder', songsNone: 'Not chosen', choose: 'CHOOSE', songsSub: 'For playing locally.',
  version: 'Game version', versionSub: 'The previous version stays after an update, so you can go back to it.', lang: 'Launcher language', launcher: 'Launcher {v}',
};
export type Key = keyof typeof pl;
export type Lang = 'pl' | 'en';
export const translate = (lang: Lang, key: Key, values: Record<string, string | number> = {}): string =>
  (lang === 'pl' ? pl : en)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
