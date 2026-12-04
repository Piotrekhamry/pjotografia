# Testy Urbs

## Bot-tester (`bot.py`)

Gra jak niecierpliwy gracz: losowo wybiera narzędzia, klika i przeciąga po mapie, stuka w przyciski,
wystawia oddziały i wydaje im rozkazy, cofa, przełącza epoki, projektuje budynki, zapisuje i wczytuje miasto.
Co kilka kroków sprawdza zasady z `invariants.js`:

- budynki nie nachodzą na siebie, na drogę, wodę ani mury, a siatka zajętych pól się zgadza,
- woda leży tylko w dolinach,
- oddziały wykonują rozkazy (nie stoją 15 s z rozkazem marszu, rozbijają obóz po postoju),
- nic nie ma pozycji NaN, przechodnie są na sensownej wysokości,
- zapis i wczytanie nie gubią budynków,
- w konsoli nie ma błędów JavaScript.

Każde nowe naruszenie trafia do `out/raport.md` ze zrzutem ekranu (kamera ustawia się nad miejscem problemu)
i listą ostatnich kroków, które do niego doprowadziły.

```
pip install playwright && playwright install chromium
python3 urbs/tests/bot.py --steps 300                  # losowa mapa
python3 urbs/tests/bot.py --scenario rome --seed 7     # powtarzalny przebieg
python3 urbs/tests/bot.py --mobile --steps 150         # ekran telefonu
```

Ten sam `--seed` daje ten sam ciąg decyzji bota (choć sama gra ma też własną losowość).
Kod wyjścia 1 oznacza, że coś znaleziono.

## Zgłoszenia od graczy (`/api/urbs-bug`)

Menu › Wiedza i pomoc › 🐞 Zgłoś błąd wysyła opis, ostatnie akcje, błędy techniczne i zapis miasta
do funkcji `api/urbs-bug.js` na Vercelu, która zakłada zgłoszenie (Issue) z etykietą `urbs-bug`
w repozytorium na GitHubie. Wymaga zmiennej `GITHUB_TOKEN` w ustawieniach projektu na Vercelu.
Gdy wysyłka się nie uda, raport kopiuje się do schowka.
