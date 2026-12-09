/**
 * Teksty interfejsu po polsku i po angielsku. `t('klucz', { zmienna })` podstawia `{zmienna}`.
 * Brakujący klucz w jednym języku spada do drugiego, a w ostateczności pokazuje sam klucz.
 */

export type Language = 'pl' | 'en';
export const LANGUAGES: Language[] = ['pl', 'en'];

const pl = {
  'lang.name': 'Polski',

  'start.press': 'NACIŚNIJ DOWOLNY KLAWISZ',
  'rotate': '⟳ Obróć urządzenie poziomo: gra jest pozioma (16:9).',
  'menu.play': 'GRAJ SOLO',
  'menu.options': 'USTAWIENIA',
  'menu.highScores': 'NAJLEPSZE WYNIKI',
  'menu.credits': 'INFORMACJE',
  'pf.title': 'KTO GRA?',
  'pf.new': '+ NOWY PROFIL',
  'pf.admin': 'ADMINISTRATOR',
  'pf.login': 'ZALOGUJ PROFIL',
  'pf.loginMore': '+ ZALOGUJ KOLEJNY PROFIL',
  'pf.manageTitle': 'PROFILE',
  'pf.manageInfo': 'Zalogowani na tym urządzeniu.\n★ = profil główny: gra solo i jest zawsze pierwszy.',
  'pf.manageHint': '{nav} wybór · {confirm} profil główny / otwórz · {del} wyloguj · {back} wróć',
  'pf.logoutTitle': 'WYLOGUJ',
  'pf.logoutOne': 'WYLOGUJ: {nick}',
  'pf.logoutAll': 'WYLOGUJ WSZYSTKICH',
  'pf.done.main': 'Profil główny: {nick}.',
  'pf.done.login': 'Zalogowano: {nick}.',
  'pf.done.logout': 'Wylogowano: {nick}.',
  'pf.done.logoutAll': 'Wszyscy wylogowani.',
  'menu.players': 'Zalogowani: {names}',
  'menu.multi': 'WIELU GRACZY',
  'menu.soon': 'wkrótce',
  'menu.soonToast': 'Gra wieloosobowa będzie w kolejnej wersji.',
  'menu.profiles': 'PROFILE',
  'menu.logout': 'WYLOGUJ',
  'pick.title': 'KTO GRA?',
  'pick.hint': '{nav} wybór · {confirm} graj · {back} wróć',
  'pf.hint': '{nav} wybór · {confirm} dalej',
  'pf.hintCancel': '{nav} wybór · {confirm} dalej · {back} wróć',
  'pf.nick': 'Nick',
  'pf.password': 'Hasło',
  'pf.repeat': 'Powtórz hasło',
  'pf.loginTitle': 'ZALOGUJ PROFIL',
  'pf.createTitle': 'NOWY PROFIL',
  'pf.createInfo': 'Nick 2–16 znaków, hasło co najmniej 4. Hasła nikt nie odczyta; gdy je zapomnisz, nowe ustawi administrator.',
  'pf.ok': 'OK',
  'pf.back': 'Wróć',
  'pf.formHint': 'Enter dalej · Esc wróć · nick i hasło wpisujesz klawiaturą',
  'pf.adminTitle': 'PANEL ADMINISTRATORA',
  'pf.adminLogin': 'HASŁO ADMINISTRATORA',
  'pf.adminSetup': 'USTAW HASŁO ADMINISTRATORA',
  'pf.adminExit': 'WYLOGUJ ADMINISTRATORA',
  'pf.adminMeta': 'założony {created} · ostatnio {seen} · partii z wynikiem: {n}',
  'pf.adminHint': '{nav} wybór · Enter nowe hasło · Del usuń profil · {back} wyjdź',
  'pf.setPassword': 'NOWE HASŁO: {nick}',
  'pf.deleteConfirm': 'Usunąć profil {nick} razem z jego wynikami? Tego nie da się cofnąć.',
  'pf.delete': 'USUŃ',
  'pf.cancel': 'ANULUJ',
  'pf.confirmHint': 'Enter usuń · Esc anuluj',
  'pf.done.create': 'Profil założony.',
  'pf.done.password': 'Hasło zmienione (gracz musi zalogować się ponownie).',
  'pf.done.delete': 'Profil usunięty.',
  'pf.err.nick': 'Nick: 2–16 znaków (litery, cyfry, spacja, _ . -).',
  'pf.err.password': 'Hasło musi mieć co najmniej 4 znaki.',
  'pf.err.repeat': 'Hasła się różnią.',
  'pf.err.taken': 'Taki nick już jest. Zaloguj się albo wybierz inny.',
  'pf.err.login': 'Złe hasło.',
  'pf.err.blocked': 'Za dużo prób. Spróbuj za minutę.',
  'pf.err.network': 'Brak połączenia z serwerem gry.',
  'pf.err.admin': 'Brak dostępu administratora.',
  'pf.err.missing': 'Tego profilu już nie ma.',
  'pf.err.unknown': 'Coś poszło nie tak ({code}).',
  'res.board': 'NAJLEPSI GRACZE · {part}',
  'ss.record': 'REKORD SERWERA',
  'hs.mine': 'MOJE',
  'hs.all': 'WSZYSCY GRACZE',
  'hs.tabsHint': '{adjust} moje / wszyscy',
  'btn.mouseBack': 'PPM',
  'menu.footer': 'Ultra Hero · gra open source (GPL-3.0) · github.com/rideee/UltraHero',
  'menu.hint': '{nav} wybór · {confirm} zatwierdź',
  'pause.hint': '{nav} wybór · {adjust} głośność · {confirm} zatwierdź · {back} wznów',

  'nav.back': 'Wróć',

  'inst.guitar': 'gitara',
  'inst.bass': 'bas',
  'inst.rhythm': 'rytmiczna',
  'inst.coop': 'gitara co-op',
  'diff.easy': 'łatwy',
  'diff.medium': 'średni',
  'diff.hard': 'trudny',
  'diff.expert': 'ekspert',

  'ss.title': 'WYBÓR UTWORU',
  'ss.search': 'szukaj: tytuł, wykonawca, album',
  'ss.difficulty': 'TRUDNOŚĆ',
  'ss.generated': 'Poziom wygenerowany przez grę z trudniejszego',
  'part.auto': 'auto',
  'ss.part': 'PARTIA',
  'ss.best': 'NAJLEPSZY WYNIK',
  'ss.length': 'DŁUGOŚĆ',
  'ss.none': '—',
  'ss.empty': 'Brak utworów. Połącz folder albo dodaj pliki.',
  'ss.noMatch': 'Nic nie pasuje do szukania.',
  'ss.hint': '{nav} wybór · {confirm} wybierz · {back} wróć · {del} usuń zapisany',
  'ss.hintDetails': '{nav} wiersz · {adjust} zmiana · {alt} instrument · {confirm} graj · {back} lista utworów',
  'ss.play': 'GRAJ',
  'ss.hintType': 'pisz, żeby szukać',
  'ss.preview': '♪ podgląd',
  'ss.unsupported': 'Ta przeglądarka nie odtwarza: {files}',
  'ss.charter': 'chart: {name}',

  'origin.metronome': 'TEST',
  'origin.builtin': 'WBUD.',
  'origin.stored': 'ZAPIS',
  'origin.linked': 'FOLDER',

  'lib.unsupported': 'Stały folder z muzyką działa w Chrome i Edge. Tutaj dodaj pliki albo folder: zapiszą się w przeglądarce.',
  'lib.link': 'Połącz folder z muzyką…',
  'lib.serverFolder': 'Utwory z serwera, folder: {name}',
  'lib.serverNoFolder': 'Serwer nie ma folderu z utworami (SONGS_DIR w docker-compose). Możesz dodać pliki do przeglądarki.',
  'lib.linkHint': '(np. Songs z Clone Hero; gra go zapamięta)',
  'lib.folder': 'Folder: {name}',
  'lib.rescan': 'Skanuj ponownie',
  'lib.unlink': 'Odłącz',
  'lib.restore': 'Przywróć dostęp',
  'lib.addFiles': 'Dodaj pliki (ZIP, .sng)…',
  'lib.addDir': 'Dodaj folder (kopia w przeglądarce)…',
  'lib.errors': 'błędy: {n}',
  'lib.errorsLogged': 'Błędy ({n}) wypisane w konsoli przeglądarki (F12).',
  'lib.storage': 'pamięć: {used} / {quota}',
  'lib.deleteConfirm': 'Usunąć „{title}” z przeglądarki? Tego nie da się cofnąć.',
  'lib.delete': 'Usuń (Enter)',
  'lib.cancel': 'Anuluj (Esc)',
  'lib.deleted': 'Usunięto „{title}” z przeglądarki.',
  'lib.failed': 'Nie udało się: {msg}',
  'lib.summary': 'Biblioteka: {n} utw.',
  'lib.folderPrompt': 'folder z muzyką czeka na zgodę (Wybór utworu → Przywróć dostęp)',
  'lib.scanning': 'Przeglądam folder…',
  'lib.scanningN': 'Przeglądam folder… ({n} folderów)',
  'lib.reading': 'Czytam utwory… {done} / {total}',
  'lib.searching': 'Szukam utworów…',
  'lib.saving': 'Zapisuję utwory… {done} / {total}',
  'lib.imported': 'Zapisano {n} utw.',
  'lib.duplicates': 'już były: {n}',
  'lib.importErrors': 'błędy: {n} (konsola)',
  'lib.nothingFound': 'Nie znaleziono utworów (notes.chart / notes.mid / .sng).',
  'lib.readingFiles': 'Czytam pliki…',

  'set.title': 'USTAWIENIA GRY',
  'set.calibration': 'KALIBRACJA DŹWIĘKU',
  'set.master': 'GŁOŚNOŚĆ OGÓLNA',
  'set.music': 'GŁOŚNOŚĆ MUZYKI',
  'set.sfx': 'GŁOŚNOŚĆ EFEKTÓW',
  'set.speed': 'PRĘDKOŚĆ NUT',
  'set.mode': 'TRYB GRY',
  'set.autoUltra': 'AUTOMATYCZNE ULTRA',
  'set.mode.gamepad': 'SAME PRZYCISKI (GAMEPAD MODE)',
  'set.mode.strum': 'ZE STRUMEM (GITARA)',
  'set.controls': 'STEROWANIE',
  'set.controls.value': 'ZMIEŃ KLAWISZE I PRZYCISKI',
  'set.language': 'JĘZYK',
  'set.background': 'TŁO',
  'set.fullscreen': 'PEŁNY EKRAN',
  'set.bg.stage': 'SCENA',
  'set.bg.static': 'STATYCZNE',
  'set.bg.dark': 'CIEMNE',
  'set.colorblind': 'TRYB DLA DALTONISTÓW',
  'set.on': 'WŁ.',
  'set.off': 'WYŁ.',
  'set.hint': '{nav} wybór · {adjust} zmiana · {confirm} otwórz · {del} domyślne · {back} zapisz i wyjdź',
  'set.desc.calibration': 'Przesunięcie ocen względem dźwięku. ← → zmienia o 5 ms, Enter uruchamia automatyczną kalibrację (uderzasz w rytm klików).',
  'set.desc.master': 'Głośność całej gry (muzyka i dźwięki menu). Zmienisz ją też strzałkami ← → w menu pauzy.',
  'set.desc.music': 'Głośność utworów i podglądu w wyborze utworu.',
  'set.desc.sfx': 'Głośność dźwięków menu.',
  'set.desc.speed': 'Jak szybko jadą nuty. Większa prędkość = mniej nut naraz na torze, więcej czasu na odczyt odstępów.',
  'set.desc.autoUltra': 'Ultra włącza się samo, gdy pasek się zapełni. Wyłączone: włączasz je przyciskiem Ultra (już od połowy paska).',
  'set.desc.mode': 'Same przyciski: wciśnięcie progu to uderzenie (klawiatura, pad). Ze strumem: trzymasz próg i uderzasz strum (gitara).',
  'set.desc.controls': 'Zmiana klawiszy i przycisków pada dla progów, strumu, Ultra, whammy i pauzy.',
  'set.desc.language': 'Język interfejsu.',
  'set.desc.fullscreen': 'Gra na całym ekranie. Działa też klawisz F11. W przeglądarce wyjście z pełnego ekranu: przytrzymaj Esc.',
  'set.desc.background': 'Scena: animowana. Statyczne: scena bez ruchu. Ciemne: samo tło, bez sceny.',
  'set.desc.colorblind': 'Kolory progów łatwiejsze do odróżnienia przy zaburzeniach widzenia barw.',

  'ctl.title': 'STEROWANIE',
  'ctl.keyboard': 'KLAWIATURA',
  'ctl.gamepad': 'PAD',
  'ctl.press': 'Naciśnij klawisz albo przycisk pada dla: {action} (Esc anuluje)',
  'ctl.reset': 'PRZYWRÓĆ DOMYŚLNE',
  'ctl.hint': '{nav} wybór · {confirm} zmień · {del} domyślne · {back} wróć',
  'ctl.none': '—',
  'act.fret0': 'Próg zielony',
  'act.fret1': 'Próg czerwony',
  'act.fret2': 'Próg żółty',
  'act.fret3': 'Próg niebieski',
  'act.fret4': 'Próg pomarańczowy',
  'act.strumUp': 'Strum w górę',
  'act.strumDown': 'Strum w dół',
  'act.ultra': 'Ultra',
  'act.whammy': 'Whammy',
  'act.pause': 'Pauza',

  'res.title': 'WYNIKI: {title}',
  'res.total': 'WYNIK',
  'res.newBest': '(NOWY REKORD!)',
  'res.maxCombo': 'NAJDŁUŻSZE COMBO',
  'res.accuracy': 'CELNOŚĆ',
  'res.perfect': 'PERFECT',
  'res.good': 'GOOD',
  'res.ok': 'OK',
  'res.miss': 'MISS',
  'res.stars': 'GWIAZDKI',
  'res.ultra': 'FRAZY ULTRA',
  'res.top': 'TWOJE NAJLEPSZE · {part}',
  'res.notSaved': 'Autoplay: wynik niezapisany.',
  'res.continue': 'DALEJ',
  'res.replay': 'JESZCZE RAZ',
  'res.hint': '{confirm} dalej · {alt} jeszcze raz',

  'pause.title': 'PAUZA',
  'pause.resume': 'WZNÓW',
  'pause.restart': 'OD NOWA',
  'pause.options': 'USTAWIENIA',
  'pause.songSelect': 'WYBÓR UTWORU',
  'pause.mainMenu': 'MENU GŁÓWNE',

  'hs.title': 'NAJLEPSZE WYNIKI',
  'hs.empty': 'Nie ma jeszcze wyników. Zapisują się po każdym ukończonym utworze.',
  'hs.hint': '{nav} przewijanie · {back} wróć',
  'cr.hint': '{nav} przewijanie · {back} wróć',

  'cr.title': 'INFORMACJE O PROJEKCIE',
  'cr.body':
    '<h3>Czym jest Ultra Hero</h3>' +
    '<p>Otwarta (open source) gra rytmiczna z gitarą w przeglądarce: nuty spadają po torze, a Ty grasz je w rytm muzyki. Bez instalacji, na komputerze z klawiaturą, padem albo gitarą USB widzianą jako pad.</p>' +
    '<h3>Założenia</h3>' +
    '<ul>' +
    '<li><b>Twoja muzyka:</b> gra czyta utwory w formacie Clone Hero (folder z notes.chart / notes.mid i song.ini, ZIP, .sng). Możesz powiązać folder z muzyką albo dodać utwory do przeglądarki.</li>' +
    '<li><b>Dwa tryby gry:</b> same przyciski (gamepad mode, nutę gra wciśnięcie progu) albo ze strumem jak na gitarze (progi + uderzenie).</li>' +
    '<li><b>Pełne mechaniki:</b> akordy, HOPO i tapy, nuty open, sustainy z whammy, combo i mnożnik, Ultra (podwójne punkty po naładowaniu frazami), solówki z bonusem.</li>' +
    '<li><b>Uczciwy rytm:</b> czas liczony z zegara dźwięku, kalibracja opóźnienia, oceny Perfect / Good / OK.</li>' +
    '<li><b>Styl graficzny mieszany:</b> scena i logo w pixel arcie, tor i interfejs gładkie i czytelne. Szerokie monitory (21:9, 32:9) pokazują więcej sceny.</li>' +
    '<li><b>Wyniki lokalne</b> w przeglądarce; w planach serwer (np. na ZimaOS w Dockerze) ze wspólną biblioteką i rankingiem, gra wieloosobowa, także dwie osoby na jednej klawiaturze.</li>' +
    '</ul>' +
    '<h3>Licencje i autorzy</h3>' +
    '<p>Kod: GPL-3.0-or-later. Własne grafiki i charty: CC BY-SA 4.0. Muzyka w grze (CC0, OpenGameArt): Megasong — Emma_MA, Rock Theme Song — Umplix. Czcionki: Exo 2 i VT323 (SIL OFL). Silnik: three.js.</p>' +
    '<p>Kod i pełna lista zasobów (ASSETS.md): github.com/rideee/UltraHero</p>',

  'hud.muted': 'DŹWIĘK WYŁ. (M)',
  'hud.mode.gamepad': 'GAMEPAD MODE (T)',
  'hud.mode.strum': 'TRYB ZE STRUMEM (T)',
  'hud.music': 'GŁOŚNOŚĆ',
  'ultra.ready': 'ULTRA GOTOWE',
  'solo.live': 'SOLO {hit} / {total}',
  'solo.done': 'SOLO {pct}%',
  'solo.perfect': 'BEZBŁĘDNIE!',
  'solo.great': 'ŚWIETNIE!',
  'solo.good': 'DOBRZE',
  'solo.ok': 'NIEŹLE',
  'solo.bonus': 'BONUS +{bonus}',
  'hint.gamepad': 'Wciśnij próg ({keys}), gdy nuta dojedzie do krążka. Fioletowy pasek przez cały tor (nuta open) grasz strumem ({strum}).',
  'hint.strum': 'Trzymaj próg ({keys}) i uderz strum ({strum}), gdy nuta dojedzie do krążka. Wolisz same progi? Zmień tryb gry w ustawieniach.',
  'toast.loading': 'Wczytuję „{title}”…',
  'toast.cannotLoad': 'Nie można wczytać „{title}”: {msg}',
  'toast.nowPlaying': '{title} · {artist} · {part}',

  'calib.title': 'KALIBRACJA',
  'calib.instructions': 'Nie patrz na ekran. Uderzaj strum ({strum}) w rytm klików.',
  'calib.progress': '{n} / {total}',
  'calib.cancel': '{back} anuluj',
  'calib.result': 'Wynik: <b>{ms} ms</b> (obecnie {current} ms)',
  'calib.resultHint': '{confirm} zapisz · {alt} powtórz · {back} anuluj',
};

export type Key = keyof typeof pl;

const en: Partial<Record<Key, string>> = {
  'lang.name': 'English',

  'start.press': 'PRESS ANY BUTTON',
  'rotate': '⟳ Rotate your device to landscape: the game is widescreen (16:9).',
  'menu.play': 'PLAY SOLO',
  'menu.options': 'OPTIONS',
  'menu.highScores': 'HIGH SCORES',
  'menu.credits': 'ABOUT',
  'pf.title': 'WHO IS PLAYING?',
  'pf.new': '+ NEW PROFILE',
  'pf.admin': 'ADMINISTRATOR',
  'pf.login': 'LOG IN PROFILE',
  'pf.loginMore': '+ LOG IN ANOTHER PROFILE',
  'pf.manageTitle': 'PROFILES',
  'pf.manageInfo': 'Logged in on this device.\n★ = main profile: plays solo and always comes first.',
  'pf.manageHint': '{nav} select · {confirm} main profile / open · {del} log out · {back} back',
  'pf.logoutTitle': 'LOG OUT',
  'pf.logoutOne': 'LOG OUT: {nick}',
  'pf.logoutAll': 'LOG OUT EVERYONE',
  'pf.done.main': 'Main profile: {nick}.',
  'pf.done.login': 'Logged in: {nick}.',
  'pf.done.logout': 'Logged out: {nick}.',
  'pf.done.logoutAll': 'Everyone logged out.',
  'menu.players': 'Logged in: {names}',
  'menu.multi': 'MULTIPLAYER',
  'menu.soon': 'soon',
  'menu.soonToast': 'Multiplayer comes in the next version.',
  'menu.profiles': 'PROFILES',
  'menu.logout': 'LOG OUT',
  'pick.title': 'WHO IS PLAYING?',
  'pick.hint': '{nav} select · {confirm} play · {back} back',
  'pf.hint': '{nav} select · {confirm} next',
  'pf.hintCancel': '{nav} select · {confirm} next · {back} back',
  'pf.nick': 'Nick',
  'pf.password': 'Password',
  'pf.repeat': 'Repeat password',
  'pf.loginTitle': 'LOG IN PROFILE',
  'pf.createTitle': 'NEW PROFILE',
  'pf.createInfo': 'Nick 2–16 characters, password at least 4. Nobody can read your password; if you forget it, the administrator sets a new one.',
  'pf.ok': 'OK',
  'pf.back': 'Back',
  'pf.formHint': 'Enter next · Esc back · type the nick and password on the keyboard',
  'pf.adminTitle': 'ADMINISTRATOR PANEL',
  'pf.adminLogin': 'ADMINISTRATOR PASSWORD',
  'pf.adminSetup': 'SET THE ADMINISTRATOR PASSWORD',
  'pf.adminExit': 'LOG OUT ADMINISTRATOR',
  'pf.adminMeta': 'created {created} · last seen {seen} · parts with a score: {n}',
  'pf.adminHint': '{nav} select · Enter new password · Del delete profile · {back} leave',
  'pf.setPassword': 'NEW PASSWORD: {nick}',
  'pf.deleteConfirm': 'Delete profile {nick} with all its scores? This cannot be undone.',
  'pf.delete': 'DELETE',
  'pf.cancel': 'CANCEL',
  'pf.confirmHint': 'Enter delete · Esc cancel',
  'pf.done.create': 'Profile created.',
  'pf.done.password': 'Password changed (the player has to log in again).',
  'pf.done.delete': 'Profile deleted.',
  'pf.err.nick': 'Nick: 2–16 characters (letters, digits, space, _ . -).',
  'pf.err.password': 'The password needs at least 4 characters.',
  'pf.err.repeat': 'The passwords differ.',
  'pf.err.taken': 'That nick is taken. Log in or pick another.',
  'pf.err.login': 'Wrong password.',
  'pf.err.blocked': 'Too many attempts. Try again in a minute.',
  'pf.err.network': 'No connection to the game server.',
  'pf.err.admin': 'No administrator access.',
  'pf.err.missing': 'That profile no longer exists.',
  'pf.err.unknown': 'Something went wrong ({code}).',
  'res.board': 'TOP PLAYERS · {part}',
  'ss.record': 'SERVER RECORD',
  'hs.mine': 'MINE',
  'hs.all': 'ALL PLAYERS',
  'hs.tabsHint': '{adjust} mine / all',
  'btn.mouseBack': 'RMB',
  'menu.footer': 'Ultra Hero · open source game (GPL-3.0) · github.com/rideee/UltraHero',
  'menu.hint': '{nav} select · {confirm} confirm',
  'pause.hint': '{nav} select · {adjust} volume · {confirm} confirm · {back} resume',

  'nav.back': 'Back',

  'inst.guitar': 'guitar',
  'inst.bass': 'bass',
  'inst.rhythm': 'rhythm',
  'inst.coop': 'co-op guitar',
  'diff.easy': 'easy',
  'diff.medium': 'medium',
  'diff.hard': 'hard',
  'diff.expert': 'expert',

  'ss.title': 'SONG SELECT',
  'ss.search': 'search: title, artist, album',
  'ss.difficulty': 'DIFFICULTY',
  'ss.generated': 'Difficulty generated by the game from a harder one',
  'part.auto': 'auto',
  'ss.part': 'PART',
  'ss.best': 'BEST SCORE',
  'ss.length': 'LENGTH',
  'ss.empty': 'No songs. Link a folder or add files.',
  'ss.noMatch': 'Nothing matches the search.',
  'ss.hint': '{nav} select · {confirm} choose · {back} back · {del} delete saved',
  'ss.hintDetails': '{nav} row · {adjust} change · {alt} instrument · {confirm} play · {back} song list',
  'ss.play': 'PLAY',
  'ss.hintType': 'type to search',
  'ss.preview': '♪ preview',
  'ss.unsupported': 'This browser cannot play: {files}',
  'ss.charter': 'chart: {name}',

  'origin.builtin': 'BUILT-IN',
  'origin.stored': 'SAVED',

  'lib.unsupported': 'A linked music folder works in Chrome and Edge. Here, add files or a folder: they are saved in the browser.',
  'lib.link': 'Link music folder…',
  'lib.serverFolder': 'Songs from the server, folder: {name}',
  'lib.serverNoFolder': 'The server has no songs folder (SONGS_DIR in docker-compose). You can add files to the browser.',
  'lib.linkHint': '(e.g. Clone Hero Songs; the game remembers it)',
  'lib.folder': 'Folder: {name}',
  'lib.rescan': 'Rescan',
  'lib.unlink': 'Unlink',
  'lib.restore': 'Restore access',
  'lib.addFiles': 'Add files (ZIP, .sng)…',
  'lib.addDir': 'Add folder (copy into browser)…',
  'lib.errors': 'errors: {n}',
  'lib.errorsLogged': 'Errors ({n}) printed to the browser console (F12).',
  'lib.storage': 'storage: {used} / {quota}',
  'lib.deleteConfirm': 'Delete “{title}” from the browser? This cannot be undone.',
  'lib.delete': 'Delete (Enter)',
  'lib.cancel': 'Cancel (Esc)',
  'lib.deleted': 'Deleted “{title}” from the browser.',
  'lib.failed': 'Failed: {msg}',
  'lib.summary': 'Library: {n} songs',
  'lib.folderPrompt': 'the music folder needs permission (Song select → Restore access)',
  'lib.scanning': 'Scanning folder…',
  'lib.scanningN': 'Scanning folder… ({n} folders)',
  'lib.reading': 'Reading songs… {done} / {total}',
  'lib.searching': 'Looking for songs…',
  'lib.saving': 'Saving songs… {done} / {total}',
  'lib.imported': 'Saved {n} songs',
  'lib.duplicates': 'already there: {n}',
  'lib.importErrors': 'errors: {n} (console)',
  'lib.nothingFound': 'No songs found (notes.chart / notes.mid / .sng).',
  'lib.readingFiles': 'Reading files…',

  'set.title': 'GAME SETTINGS',
  'set.calibration': 'AUDIO CALIBRATION',
  'set.master': 'MASTER VOLUME',
  'set.music': 'MUSIC VOLUME',
  'set.sfx': 'SFX VOLUME',
  'set.speed': 'NOTE SPEED',
  'set.mode': 'PLAY MODE',
  'set.autoUltra': 'AUTO ULTRA',
  'set.mode.gamepad': 'BUTTONS ONLY (GAMEPAD MODE)',
  'set.mode.strum': 'WITH STRUM (GUITAR)',
  'set.controls': 'CONTROLS',
  'set.controls.value': 'REMAP KEYS AND BUTTONS',
  'set.language': 'LANGUAGE',
  'set.background': 'BACKGROUND',
  'set.fullscreen': 'FULL SCREEN',
  'set.bg.stage': 'STAGE',
  'set.bg.static': 'STATIC',
  'set.bg.dark': 'DARK',
  'set.colorblind': 'COLORBLIND MODE',
  'set.on': 'ON',
  'set.off': 'OFF',
  'set.hint': '{nav} navigate · {adjust} adjust · {confirm} open · {del} default · {back} save & exit',
  'set.desc.calibration': 'Offset of judging against the audio. ← → changes by 5 ms, Enter runs automatic calibration (tap along with the clicks).',
  'set.desc.master': 'Volume of the whole game (music and menu sounds). Also adjustable with ← → in the pause menu.',
  'set.desc.music': 'Volume of songs and of the song select preview.',
  'set.desc.sfx': 'Volume of menu sounds.',
  'set.desc.speed': 'How fast notes travel. Faster = fewer notes on the highway at once, easier to read gaps.',
  'set.desc.autoUltra': 'Ultra starts by itself when the meter is full. Off: start it with the Ultra button (from half the meter).',
  'set.desc.mode': 'Buttons only: pressing a fret is the strike (keyboard, pad). With strum: hold the fret and strum (guitar).',
  'set.desc.controls': 'Remap keyboard keys and pad buttons for frets, strum, Ultra, whammy and pause.',
  'set.desc.language': 'Interface language.',
  'set.desc.fullscreen': 'Play on the whole screen. F11 works too. In the browser, hold Esc to leave full screen.',
  'set.desc.background': 'Stage: animated. Static: still stage. Dark: plain background, no stage.',
  'set.desc.colorblind': 'Fret colours that are easier to tell apart with colour vision deficiency.',

  'ctl.title': 'CONTROLS',
  'ctl.keyboard': 'KEYBOARD',
  'ctl.gamepad': 'PAD',
  'ctl.press': 'Press a key or pad button for: {action} (Esc cancels)',
  'ctl.reset': 'RESTORE DEFAULTS',
  'ctl.hint': '{nav} select · {confirm} change · {del} default · {back} back',
  'act.fret0': 'Green fret',
  'act.fret1': 'Red fret',
  'act.fret2': 'Yellow fret',
  'act.fret3': 'Blue fret',
  'act.fret4': 'Orange fret',
  'act.strumUp': 'Strum up',
  'act.strumDown': 'Strum down',
  'act.ultra': 'Ultra',
  'act.whammy': 'Whammy',
  'act.pause': 'Pause',

  'res.title': 'RESULTS: {title}',
  'res.total': 'TOTAL SCORE',
  'res.newBest': '(NEW HIGHSCORE!)',
  'res.maxCombo': 'MAX COMBO',
  'res.accuracy': 'ACCURACY',
  'res.stars': 'STARS',
  'res.ultra': 'ULTRA PHRASES',
  'res.top': 'YOUR BEST · {part}',
  'res.notSaved': 'Autoplay: score not saved.',
  'res.continue': 'CONTINUE',
  'res.replay': 'REPLAY',
  'res.hint': '{confirm} continue · {alt} replay',

  'pause.title': 'PAUSED',
  'pause.resume': 'RESUME',
  'pause.restart': 'RESTART',
  'pause.options': 'OPTIONS',
  'pause.songSelect': 'SONG SELECT',
  'pause.mainMenu': 'MAIN MENU',

  'hs.title': 'HIGH SCORES',
  'hs.empty': 'Nothing played yet. Scores are saved after every finished song.',
  'hs.hint': '{nav} scroll · {back} back',
  'cr.hint': '{nav} scroll · {back} back',

  'cr.title': 'ABOUT THE PROJECT',
  'cr.body':
    '<h3>What Ultra Hero is</h3>' +
    '<p>An open source rhythm guitar game in the browser: notes fall down the highway and you play them to the music. No install; play on a computer with a keyboard, a gamepad or a USB guitar seen as a gamepad.</p>' +
    '<h3>Principles</h3>' +
    '<ul>' +
    '<li><b>Your music:</b> the game reads Clone Hero songs (folder with notes.chart / notes.mid and song.ini, ZIP, .sng). Link your music folder or add songs to the browser.</li>' +
    '<li><b>Two play modes:</b> buttons only (gamepad mode, a fret press plays the note) or guitar-style strum (frets + strum).</li>' +
    '<li><b>Full mechanics:</b> chords, HOPOs and taps, open notes, sustains with whammy, combo and multiplier, Ultra (double points once charged by phrases), solos with a bonus.</li>' +
    '<li><b>Honest timing:</b> time comes from the audio clock, latency calibration, Perfect / Good / OK grades.</li>' +
    '<li><b>Mixed art style:</b> stage and logo in pixel art, highway and interface smooth and readable. Wide screens (21:9, 32:9) show more of the stage.</li>' +
    '<li><b>Local scores</b> in the browser; planned: a server (e.g. on ZimaOS in Docker) with a shared library and leaderboard, multiplayer, including two players on one keyboard.</li>' +
    '</ul>' +
    '<h3>Licences and credits</h3>' +
    '<p>Code: GPL-3.0-or-later. Own art and charts: CC BY-SA 4.0. Bundled music (CC0, OpenGameArt): Megasong — Emma_MA, Rock Theme Song — Umplix. Fonts: Exo 2 and VT323 (SIL OFL). Engine: three.js.</p>' +
    '<p>Code and full asset list (ASSETS.md): github.com/rideee/UltraHero</p>',

  'hud.muted': 'SOUND OFF (M)',
  'hud.mode.strum': 'STRUM MODE (T)',
  'hud.music': 'VOLUME',
  'ultra.ready': 'ULTRA READY',
  'solo.live': 'SOLO {hit} / {total}',
  'solo.done': 'SOLO {pct}%',
  'solo.perfect': 'PERFECT SOLO!',
  'solo.great': 'GREAT!',
  'solo.good': 'GOOD',
  'solo.ok': 'NOT BAD',
  'solo.bonus': 'BONUS +{bonus}',
  'hint.gamepad': 'Press a fret ({keys}) when the note reaches the ring. The purple bar across the highway (open note) is played with strum ({strum}).',
  'hint.strum': 'Hold a fret ({keys}) and strum ({strum}) when the note reaches the ring. Prefer frets only? Change the play mode in options.',
  'toast.loading': 'Loading “{title}”…',
  'toast.cannotLoad': 'Cannot load “{title}”: {msg}',

  'calib.title': 'CALIBRATION',
  'calib.instructions': "Don't look at the screen. Strum ({strum}) along with the clicks.",
  'calib.cancel': '{back} cancel',
  'calib.result': 'Result: <b>{ms} ms</b> (currently {current} ms)',
  'calib.resultHint': '{confirm} save · {alt} repeat · {back} cancel',
};

const DICT: Record<Language, Partial<Record<Key, string>>> = { pl, en };
let current: Language = 'pl';

export function defaultLanguage(): Language {
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'pl';
  return nav.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

export function setLanguage(lang: Language): void {
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function language(): Language {
  return current;
}

export type TKey = Key;

/** Czym gracz ostatnio sterował: od tego zależą podpowiedzi przycisków w menu. */
export type Device = 'keyboard' | 'gamepad';
let device: Device = 'keyboard';
export function setDevice(d: Device): void {
  device = d;
}
export function currentDevice(): Device {
  return device;
}

/** Nazwy przycisków menu podstawiane w tekstach jako {nav}, {adjust}, {confirm}, {back}, {alt}, {del}. */
const BUTTONS: Record<Device, Record<string, string>> = {
  keyboard: { nav: '↑ ↓', adjust: '← →', confirm: 'Enter', back: 'Backspace', alt: 'Tab', del: 'Del' },
  gamepad: { nav: '✚ ↑ ↓', adjust: '✚ ← →', confirm: 'Ⓐ', back: 'Ⓑ', alt: 'Ⓧ', del: 'Ⓨ' },
};

/** Przyciski bieżącego urządzenia; na klawiaturze „wróć” to też prawy przycisk myszy. */
function buttons(): Record<string, string> {
  if (device !== 'keyboard') return BUTTONS[device];
  return { ...BUTTONS.keyboard, back: `${BUTTONS.keyboard.back} / ${DICT[current]['btn.mouseBack'] ?? pl['btn.mouseBack']}` };
}

/** Nazwa przycisku menu dla bieżącego urządzenia. */
export function btn(name: string): string {
  return buttons()[name] ?? name;
}

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const raw = DICT[current][key] ?? pl[key] ?? key;
  const all: Record<string, string | number> = { ...buttons(), ...vars };
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in all ? String(all[name]) : m));
}

/** Klucze obecne tylko w jednym języku (do testu kompletności). */
export function missingKeys(lang: Language): string[] {
  return (Object.keys(pl) as Key[]).filter((k) => DICT[lang][k] === undefined);
}
