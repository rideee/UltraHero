# Ultra Hero — instrukcje dla Codex

Rozmawiaj z autorem po polsku. Codex i Claude korzystają ze wspólnej dokumentacji w repozytorium. Zapisuj istotne ustalenia na bieżąco, aby można było wznowić pracę na innym komputerze bez historii rozmowy.

Blendera używaj tylko w tle (`--background`). Autor chce dostawać podglądy efektów w rozmowie. Testy toru uruchamiaj w ukrytym oknie z `--check`.

## Początek pracy

1. Sprawdź bieżącą gałąź, stan katalogu i indeksu (`git status -sb`, `git diff`, `git diff --cached`) oraz ostatnie commity. Zapamiętaj, które zmiany zastałeś.
2. Przeczytaj najpierw `docs/projekt-gry.md`, następnie `CLAUDE.md` w całości, w razie potrzeby partiami. Stosuj opisane tam decyzje autora, zasady pracy, wersjonowania, testów i wydań również w Codex.
3. Przeczytaj `docs/status.md`, jeśli istnieje, oraz najnowsze wpisy w `CHANGELOG.md`. Porównaj je z kodem, wersją w `package.json` i historią Git. Odróżniaj plany od wdrożonych funkcji i lokalną wersję od ostatniego wydania.
4. Przy kampanii sięgnij do `docs/kampania.md`, przy grafice do `docs/grafiki.md`, a przy cudzych zasobach do `ASSETS.md`. Prywatne ustawienia wdrożenia w `CLAUDE.local.md` są lokalne. Nie zapisuj sekretów ani prywatnych danych w repozytorium.

## Wspólna pamięć projektu

- Po każdym etapie aktualizuj decyzje i plany w `docs/projekt-gry.md`. Uzupełniaj odpowiednie dokumenty tematyczne oraz mapę kodu, zasady i znane braki w `CLAUDE.md`, gdy się zmieniają. Unikaj powielania tych informacji w osobnych notatkach Codex.
- Przy pierwszym przekazaniu prac utwórz `docs/status.md`, jeśli go brakuje. Po zakończeniu etapu lub przed przerwaniem zadania zapisz aktualną wersję, co ukończono, co jest w toku, decyzje czekające na wdrożenie, znane problemy, wykonane i pominięte testy oraz konkretny następny krok. Zachowaj otwarte sprawy innych osób i agentów. Nie wpisuj domysłów jako ustaleń autora.
- Po ukończonej zmianie gry wykonaj `npm version patch --no-git-tag-version` i dodaj wpis na górze obu części `CHANGELOG.md` po angielsku i polsku. Sprawdź oba README i pliki pakietu. Uwzględnij wersję i opis w tym samym commicie co zmiana. Większe wersje i wydania wymagają zgody autora.
- Dobierz testy według sekcji „Testy (role)” w `CLAUDE.md`. Podaj rzeczywiste wyniki i zaznacz, co pozostaje do sprawdzenia.

## Własność zmian i Git

- Domyślnie każdy agent odpowiada za własne zmiany, commity i push. Bez wyraźnego polecenia autora nie edytuj, nie cofaj, nie chowaj w stashu, nie dodawaj do indeksu, nie commituj ani nie wysyłaj cudzych zmian. Dotyczy to również dokumentacji i plików wersji.
- Sprawdź stan ponownie przed zapisem i commitem. Jeśli w pliku są cudze poprawki, ogranicz edycję i staging do własnych, wyraźnie rozdzielnych fragmentów. Gdy nie da się ich bezpiecznie oddzielić, pozostaw sporny zakres bez zmian i uzgodnij go z autorem.
- Dodawaj tylko konkretne pliki lub fragmenty. Przejrzyj cały diff planowanego commita. Zachowaj cudze wpisy w indeksie poza swoim commitem. Nie używaj zbiorczego `git add .`, `git add -A` ani `git commit -a`.
- Zachowaj autora skonfigurowanego w Git. W każdym commicie zawierającym pracę Codex dodaj po pustej linii dokładnie jeden podpis współautora. Nie podpisuj się za Claude’a.

  ```text
  Co-Authored-By: Codex <codex@openai.com>
  ```

- Przed pushem odśwież informacje o zdalnej gałęzi i sprawdź wszystkie wychodzące commity oraz ich zmiany względem celu. Jeśli push objąłby cudze nieopublikowane commity albo nie możesz ustalić ich pochodzenia, wstrzymaj push i poinformuj autora. Nie przepisuj cudzej historii.
- Przy przekazaniu pracy rozróżnij zmiany lokalne, zapisane w commitach i wysłane na GitHuba. Na innym komputerze po pobraniu gałęzi będą dostępne tylko wysłane zmiany.
