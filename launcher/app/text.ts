// Teksty launchera. SPDX-License-Identifier: GPL-3.0-or-later
const pl = {
  play: 'GRAJ', playServer: 'GRAJ Z SERWEREM', playLocal: 'GRAJ LOKALNIE', playLocalSub: 'Własne utwory i profile z tego komputera',
  download: 'POBIERZ GRĘ', install: 'ZAINSTALUJ GRĘ', installing: 'Instaluję {v}… {p}%', update: 'AKTUALIZUJ', cancel: 'ANULUJ', settings: 'USTAWIENIA', quit: 'WYJDŹ', back: 'WRÓĆ',
  installed: 'Zainstalowana wersja', none: 'Gra nie jest jeszcze pobrana', ready: 'Gra jest gotowa do zainstalowania', readyVersion: 'Wersja {v}', upToDate: 'Masz najnowszą wersję', older: 'To starsza wersja. Do {v} wrócisz w ustawieniach.',
  available: 'Dostępna wersja {v}', size: '{n} MB', beside: 'plik gry leży obok launchera', notes: 'Co nowego', nothing: 'Na GitHubie nie ma jeszcze wersji gry dla launchera.',
  checking: 'Sprawdzam aktualizacje…', again: 'Sprawdź ponownie', offline: 'Nie udało się sprawdzić aktualizacji. Sprawdź internet.',
  limit: 'GitHub chwilowo nie przyjmuje kolejnych zapytań. Spróbuj za godzinę.',
  downloading: 'Pobieram {v}… {p}%', checkingPack: 'Sprawdzam i rozpakowuję…', starting: 'Uruchamiam grę…',
  blocked: 'Wersja {v} wymaga nowego launchera.', newLauncher: 'Jest nowy launcher {v}.', updateLauncher: 'AKTUALIZUJ LAUNCHER', getLauncher: 'Pobieram launcher {v}… {p}%', get: 'POBIERZ',
  errNetwork: 'Pobieranie przerwane. Naciśnij jeszcze raz, a zacznie się od miejsca, w którym stanęło.',
  errDamaged: 'Pobrany plik był uszkodzony i został usunięty. Spróbuj jeszcze raz.', errSpace: 'Za mało miejsca na dysku.',
  errStart: 'Gra się nie uruchomiła. Zamknij inne okna Ultra Hero albo wróć do poprzedniej wersji w ustawieniach.',
  errSwap: 'Nie udało się podmienić plików launchera, działa poprzednia wersja. Zamknij inne okna Ultra Hero i spróbuj jeszcze raz.',
  srvWait: 'łączę…', srvDown: 'nie odpowiada', srvFits: 'działa, wersja {v}', srvOther: 'działa, wersja {v}. Gra wczyta się z serwera',
  computer: 'Ustawienia tego komputera', computerSub: 'Działają dla każdego profilu na tym komputerze. Resztę zmienisz w grze.',
  server: 'Serwer gry', serverHint: 'np. https://mojserwer.pl', save: 'ZAPISZ', remove: 'USUŃ', saved: 'Zapisane', badUrl: 'To nie jest poprawny adres.', noAnswer: 'Pod tym adresem nie odpowiada Ultra Hero.', busy: 'Najpierw zamknij grę.',
  from: 'Skąd brać grę', fromLocal: 'Z tego komputera', fromServer: 'Z serwera', fromSub: 'Z tego komputera: szybszy start, z serwera przychodzą tylko utwory, profile i wyniki.',
  scene: 'Scena', sceneProfile: 'Według profilu', scene3d: 'Koncert 3D', sceneStill: 'Statyczny obraz', sceneSub: 'Statyczny obraz odciąża słabszy komputer.',
  full: 'Pełny ekran', on: 'Włączony', off: 'Wyłączony', songs: 'Foldery z utworami', songsAdd: 'DODAJ FOLDER', songsMissing: 'nie ma go teraz', songsSub: 'Do grania lokalnie. Gra czyta też wszystkie podfoldery.',
  version: 'Pobrane wersje', versionSub: 'Po aktualizacji zostaje też poprzednia wersja. Folder: {dir}', use: 'UŻYJ', used: 'W UŻYCIU', sure: 'NA PEWNO?', lang: 'Język launchera',
  links: 'Skróty', linksSub: 'Kliknij, żeby dodać albo usunąć.', desktop: 'Pulpit', menu: 'Menu Start', askLinks: 'Dodać skróty do launchera?', add: 'DODAJ', later: 'NIE TERAZ', laterSub: 'Zmienisz to później w ustawieniach.',
};
type Text = Record<keyof typeof pl, string>;
const en: Text = {
  play: 'PLAY', playServer: 'PLAY WITH SERVER', playLocal: 'PLAY LOCALLY', playLocalSub: 'Your songs and profiles on this computer',
  download: 'DOWNLOAD THE GAME', install: 'INSTALL THE GAME', installing: 'Installing {v}… {p}%', update: 'UPDATE', cancel: 'CANCEL', settings: 'OPTIONS', quit: 'QUIT', back: 'BACK',
  installed: 'Installed version', none: 'The game is not downloaded yet', ready: 'The game is ready to install', readyVersion: 'Version {v}', upToDate: 'You have the newest version', older: 'This is an older version. Go back to {v} in the options.',
  available: 'Version {v} is available', size: '{n} MB', beside: 'the game file is next to the launcher', notes: 'What is new', nothing: 'GitHub has no version of the game for the launcher yet.',
  checking: 'Checking for updates…', again: 'Check again', offline: 'Could not check for updates. Check your internet connection.',
  limit: 'GitHub is not taking more requests for now. Try again in an hour.',
  downloading: 'Downloading {v}… {p}%', checkingPack: 'Checking and unpacking…', starting: 'Starting the game…',
  blocked: 'Version {v} needs a new launcher.', newLauncher: 'There is a new launcher {v}.', updateLauncher: 'UPDATE THE LAUNCHER', getLauncher: 'Downloading launcher {v}… {p}%', get: 'DOWNLOAD',
  errNetwork: 'The download stopped. Press again to continue from the same place.',
  errDamaged: 'The downloaded file was damaged and has been removed. Try again.', errSpace: 'Not enough disk space.',
  errStart: 'The game did not start. Close other Ultra Hero windows or go back to the previous version in the options.',
  errSwap: 'The launcher files could not be replaced, the previous version still works. Close other Ultra Hero windows and try again.',
  srvWait: 'connecting…', srvDown: 'not responding', srvFits: 'online, version {v}', srvOther: 'online, version {v}. The game will load from the server',
  computer: 'Options of this computer', computerSub: 'They work for every profile on this computer. The rest is in the game.',
  server: 'Game server', serverHint: 'e.g. https://myserver.com', save: 'SAVE', remove: 'REMOVE', saved: 'Saved', badUrl: 'This is not a valid address.', noAnswer: 'Ultra Hero does not respond at this address.', busy: 'Close the game first.',
  from: 'Load the game', fromLocal: 'From this computer', fromServer: 'From the server', fromSub: 'From this computer: a faster start, only songs, profiles and scores come from the server.',
  scene: 'Stage', sceneProfile: 'As in the profile', scene3d: '3D concert', sceneStill: 'Still picture', sceneSub: 'A still picture helps a slower computer.',
  full: 'Full screen', on: 'On', off: 'Off', songs: 'Song folders', songsAdd: 'ADD A FOLDER', songsMissing: 'not there now', songsSub: 'For playing locally. The game reads all subfolders too.',
  version: 'Downloaded versions', versionSub: 'An update keeps the previous version too. Folder: {dir}', use: 'USE', used: 'IN USE', sure: 'ARE YOU SURE?', lang: 'Launcher language',
  links: 'Shortcuts', linksSub: 'Click to add or remove.', desktop: 'Desktop', menu: 'Start menu', askLinks: 'Add shortcuts to the launcher?', add: 'ADD', later: 'NOT NOW', laterSub: 'You can change this later in the options.',
};
export type Key = keyof typeof pl;
export type Lang = 'pl' | 'en';
export const translate = (lang: Lang, key: Key, values: Record<string, string | number> = {}): string =>
  (lang === 'pl' ? pl : en)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
