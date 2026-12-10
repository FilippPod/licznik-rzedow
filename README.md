# Licznik rzędów

Apka na iPhone'a (Expo / React Native) do liczenia rzędów przy dzierganiu. Ma projekty, powtórzenia, cel, wzór na pełnym ekranie z pływającym licznikiem i linijką, notatki, sesje i statystyki tygodnia. Plan jest w `../Plan aplikacji licznik rzedow.md`.

## Uruchomienie na telefonie

1. Zainstaluj **Expo Go** z App Store.
2. Telefon i komputer muszą być w tej samej sieci Wi-Fi.
3. W tym folderze uruchom:

   ```
   npm install
   npx expo start
   ```

4. Zeskanuj kod QR aparatem iPhone'a.

Jeśli sieć blokuje połączenie, użyj `npx expo start --tunnel`.

## Komendy

| Komenda | Co robi |
|---|---|
| `npm test` | testy jednostkowe logiki (powtórzenia, statystyki, sesje) |
| `npm run typecheck` | sprawdzenie typów TypeScript |
| `npx expo lint` | lint |

## Struktura

```
src/
├── app/                 # ekrany (Expo Router)
│   ├── (tabs)/          # Home, Projekty, Ustawienia
│   └── project/         # nowy, licznik [id], wzór [id]/pattern, edycja [id]/edit
├── components/          # BigCounter, FloatingCounter, Ruler, ZoomableImage, ProjectForm…
├── db/                  # SQLite: migracje, repozytoria, backup
├── domain/              # czysta logika + testy (repeats, stats, session)
├── hooks/  lib/  store/ # akcje licznika, pliki, wibracje, ustawienia
└── theme/               # kolory (terakota / róż), tryb ciemny
```

## Ważne decyzje

- **Baza:** w SQLite zapisywane są ścieżki **względne** do zdjęć i wzorów (`media/…`). Absolutna ścieżka kontenera apki na iOS zmienia się po aktualizacji.
- **Sesja:** zaczyna się przy pierwszym +1. Kończy się po 10 minutach bez kliknięcia. Powrót do apki w ciągu 10 minut wznawia tę samą sesję.
- **Linijka przy wzorze:** wzór (PDF lub obraz) wyświetla strona czytnika w WebView (`src/viewer/viewerHtml.ts`). Linijka jest częścią tej strony, więc przewija się i przybliża razem ze wzorem. Pozycja i wysokość linijki są zapisane jako ułamek wysokości dokumentu. Wysokość paska to wysokość jednego rzędu. Domyślnie linijka stoi przy +1 i przesuwa się ją palcem. Na ekranie wzoru można przełączyć, żeby przy +1 szła o rząd w dół (wzory pisane) albo w górę (wykresy). Czytnik sam wykrywa rzędy wzoru: ciągłe poziome linie kratki wykresu w równych odstępach (drobny tekst nie jest brany za kratkę) albo linijki tekstu (pasy z wieloma znakami). Pasek ma zawsze wysokość jednego rzędu, przyciąga się do niego, a +1/−1 przeskakuje dokładnie o jeden – nawet przy nierównych odstępach. Gdzie nic nie wykryto, pasek ma stałą wysokość.
- **Wygląd:** motyw szklany w kolorze baby blue (`src/components/Glass.tsx`). Na iOS 26 to systemowe „liquid glass” (`expo-glass-effect`), na starszych systemach rozmyta półprzezroczysta warstwa (`expo-blur`). Pod ekranami leży wspólne tło z miękkimi plamami (`Backdrop`), a dolny pasek zakładek to pływająca szklana kapsuła.
- **PDF:** renderuje go pdf.js 3.11, pobierany raz z jsDelivr do katalogu apki (ok. 1,4 MB), potem działa offline. Bez internetu przy pierwszym otwarciu apka pokazuje zwykły podgląd bez linijki.
