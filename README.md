# Tropical Land – One Page (szkielet)

## Co jest w środku
- Nowoczesny one-page w klimacie dżungli (ciemna zieleń + liście + akcenty).
- Przyciski z teksturą „drewna + liny” (SVG: `assets/ui/btn-wood.svg`).
- **10 miejsc na zdjęcia** w galerii (`assets/img/inside-01.jpg` ... `inside-10.jpg`).
- Podstawowe funkcje:
  - menu mobilne,
  - lightbox do galerii,
  - formularz kontaktowy w wersji demo (zapis do `localStorage`).

## Uruchomienie
1. Rozpakuj ZIP
2. Otwórz `index.html` w przeglądarce

## Podmiana zdjęć
Podmień pliki w `assets/img/` zachowując nazwy:
- `inside-01.jpg` ... `inside-10.jpg`

## Następne kroki (kiedy będziesz gotowy)
- podpięcie realnej wysyłki formularza (np. EmailJS, backend, CRM),
- osadzenie mapy Google (iframe) + godziny otwarcia,
- pakiety urodzinowe / cennik / regulamin,
- animacje i mikrointerakcje.


---

## Globalne statystyki (dla wszystkich odwiedzających)

Ta paczka ma gotowy licznik globalny na Cloudflare Workers + KV.

### 1) Cloudflare (Worker + KV)
1. Wejdź do Cloudflare → Workers & Pages.
2. Utwórz **KV namespace** o nazwie np. `tropical_stats`.
3. Utwórz Worker i wklej kod z `backend/cloudflare-worker.js`.
4. W ustawieniach Workera:
   - Dodaj binding KV: **STATS_KV** → (Twoje KV)
   - Dodaj zmienną środowiskową: **ADMIN_TOKEN** → np. `CHANGE_ME_ADMIN_TOKEN` (wymyśl swoje)
5. Podepnij domenę (np. `stats.twojadomena.pl`) albo użyj tej samej domeny co strona.

### 2) Frontend
W `script.js` eventy lecą na `/api/track`.
Jeśli Worker jest na innej domenie – zmień w `script.js`:
`fetch("/api/track"...` na `fetch("https://twoj-worker-domena/api/track"...`

### 3) Panel admina
Otwórz `admin.html`.
W pliku `admin.js` podmień:
`TOKEN = "CHANGE_ME_ADMIN_TOKEN"` na ten sam token co w Workerze (ADMIN_TOKEN).

### Uwaga
To jest prosty licznik (bez cookies i bez danych osobowych).
Jeśli chcesz bardziej rozbudowane analityki (źródła ruchu, urządzenia, miasta) – wtedy lepiej dodać Matomo/GA4.


## Promocja sterowana z panelu admina
Panel `admin.html` pozwala włączyć/wyłączyć i edytować promocję.
Na stronie głównej promo pojawia się automatycznie pod HERO.

Endpointy w Workerze:
- `GET /api/promo` (public)
- `GET /api/promo?token=...` (admin)
- `POST /api/promo?token=...` (admin)

## Promocja bez backendu (promo.json)

Ta wersja korzysta z pliku `promo.json`.

Aby zmienić promocję:
1. Otwórz plik `promo.json`
2. Edytuj treść (title, text, itp.)
3. Ustaw `"enabled": true` lub `false`
4. Odśwież stronę

Plik musi być serwowany przez HTTP (np. hosting lub Live Server),
nie przez file://
