# Kronika Gierachów

Lokalna wersja robocza · 26 grudnia 2026

Interaktywne drzewo, widok osoby, prywatne dokumenty, moderator i kolejka wpisów. Ten katalog zawiera kod i ilustracje. Archiwum rodzinne oraz dane kont są poza repozytorium. CNAME zachowuje docelową domenę. Publiczne drzewo jest osobną wersją statyczną w gałęzi main. Wszystkie gałęzie są stale rozwinięte, a mapa pozwala zmieniać widok. Strona publiczna obsługuje kontakt e-mail. Lokalna edycja wymaga osobnej publikacji wybranych zmian.

## Jak uruchomić pustą kronikę

W tym katalogu, w nowym środowisku Pythona 3.12 lub 3.13, wykonaj kolejno poniższe polecenia.

```sh
python -m pip install -r requirements.txt
python start.py moderator
```

Skrypt uruchamia FastAPI na adresie [127.0.0.1](http://127.0.0.1:8726), a następnie otwiera jednorazowy link dla właściciela. Polecenie `python server.py` uruchamia sam serwer. Dostęp do uruchamiania skryptu oraz bazy musi mieć wyłącznie zaufany użytkownik komputera. Aplikacja zakłada prywatne konto w systemie lokalnym. Nie należy udostępniać portu ani katalogu w sieci.

Wybierz ikonę ołówka, ustaw hasło i dodaj pierwszą osobę. W nowym, prywatnym oknie przeglądarki można obejrzeć widok gościa. Pliki, portrety i uwagi badawcze pozostają dostępne tylko moderatorowi. Gość widzi wyłącznie profile oznaczone do udostępnienia. Potwierdzenie wspomnienia publikuje podpis i tekst. Poprawki oraz kontakt są prywatne.

## Dane i odzyskiwanie

Katalog `web` zawiera wyłącznie zasoby klienta. W środowisku lokalnym katalog danych wybiera zmienna `KRONIKA_DATA`. Domyślnie jest to katalog `prywatne` obok katalogu aplikacji. SQLite przechowuje wersje drzewa, pliki, wpisy, konto i sesje. Zmiany drzewa podlegają kontroli numeru wersji i cykli rodzicielskich. Wersje drzewa nie cofają niezależnych działań w kolejce wpisów.

1. W panelu pobierz pełną kopię SQLite. Zabezpiecz ją tak jak oryginał. Zawiera również dane uwierzytelniania.
2. Przy awarii zatrzymaj serwer. Zachowaj uszkodzony plik osobno. Wskaż nowy pusty katalog w KRONIKA_DATA i skopiuj do niego zaufaną kopię jako `kronika.db`.
3. Sprawdź w SQLite wynik `PRAGMA integrity_check`. Powinien wynosić `ok`. Usuń sesje z odtworzonej kopii poleceniem `DELETE FROM auth`. Dopiero wtedy uruchom serwer i porównaj profile, powiązania i pliki.
4. JSON zawiera dane i nazwy materiałów, GEDCOM jest uproszczonym eksportem wymiany. Do odtworzenia całości służy SQLite. Indeks oryginalnych dokumentów przechowuj osobno.

## Testy

Uruchom testy w oddzielnych procesach. Korzystają z fikcyjnych danych oraz tymczasowych katalogów. Test przeglądarkowy wymaga zainstalowanego Chrome. Test układu wymaga Node.js.

```sh
python -m pip install httpx playwright
python test_app.py
python test_browser.py
node test_layout.js
```

Opcjonalny OCR korzysta z tesserocr oraz plików pol.traineddata i rus.traineddata umieszczonych w katalogu tessdata obok prywatne. Odczyt jest pomocą przy ręcznej transkrypcji. Tekst wymaga sprawdzenia. Rozpoznawanie historycznego pisma i automatyczne wydobywanie danych z metryk są osobnymi zadaniami.

## Granice tej wersji

Wersja lokalna dla właściciela. Przed udostępnieniem serwera moderatora w Internecie trzeba osobno skonfigurować serwer z trwałym dyskiem i HTTPS, zweryfikować publikowane dane, wdrożyć kwarantannę i skanowanie załączników, ograniczenia zasobów, kopie poza hostem i testy środowiska docelowego. GitHub Pages nie wykonuje tego serwera Pythona. Pozostają także import GEDCOM, szczegółowe zgody na publikację zdjęć, niezależne cytowania przy każdym polu, automatyczna analiza aktów oraz obsługa nietypowych związków międzypokoleniowych. Motyw dwóch smoków jest współczesną ozdobą według pomysłu Drako.
