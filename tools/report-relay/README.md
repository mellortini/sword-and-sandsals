# Pośrednik zgłoszeń (#412)

Przycisk **Report** w grze (`src/ui/reportButton.ts`) wysyła zgłoszenie (błąd albo sugestia, opis, do 3 obrazków,
dane techniczne) do tego małego Cloudflare Workera. Gra jest statyczną stroną na GitHub Pages, więc nie może trzymać
tokenu GitHuba — trzyma go Worker. Dla każdego zgłoszenia:

1. obrazki zapisuje na gałęzi **`player-reports`** (osobna, bez historii `main`, bez CI) w `reports/RRRR-MM/`,
2. zakłada issue z labelami **`player-report`** i `bug` / `enhancement`, z obrazkami i tabelką „Game info”
   (adres, widok, wersja gry, przeglądarka, ekran, język, ostatnie błędy z konsoli).

Ochrona: przyjmuje tylko strony z `ALLOWED_ORIGINS` (+ localhost do testów), najwyżej 5 zgłoszeń na minutę z jednego
adresu (`[[ratelimits]]` w `wrangler.toml`), limity rozmiaru, `@nick` z tekstu gracza nikogo nie pinguje.
Gdy pośrednik nie odpowiada, gra pokazuje link do gotowego formularza „New issue” na GitHubie.

## Pierwsze uruchomienie (raz)

Potrzebne: darmowe konto Cloudflare i token GitHuba. W PowerShellu z tego folderu (`npx.cmd`, bo zwykłe `npx`
blokuje ExecutionPolicy):

```powershell
cd D:\animacje\game\tools\report-relay
npx.cmd wrangler@4.163.0 login          # przeglądarka: zaloguj się do Cloudflare i zezwól
npx.cmd wrangler@4.163.0 deploy         # wypisze adres https://folded-glory-reports.<konto>.workers.dev
```

Token GitHuba: <https://github.com/settings/personal-access-tokens/new>
- Token name: `folded-glory-reports`, Expiration: najdłużej, jak się da (po wygaśnięciu — nowy token, krok niżej),
- Repository access: **Only select repositories** → `sword-and-sandsals`,
- Permissions → Repository: **Issues: Read and write**, **Contents: Read and write** (reszta bez dostępu).

```powershell
npx.cmd wrangler@4.163.0 secret put GITHUB_TOKEN   # wklej token, Enter
```

Adres Workera wpisz w `DEPLOYED_RELAY` w `src/ui/reportRules.ts`. Gałąź `player-reports` i label `player-report`
już są w repo (gdyby zniknęły: gałąź = dowolny commit z README, label = `gh label create player-report`).

## Zmiany i testy

- Kod: `worker.ts`, testy: `worker.test.ts` (idą w `npm test`, GitHub jest w nich podstawiony).
- Lokalnie bez prawdziwego GitHuba: `npx.cmd wrangler@4.163.0 dev --var GITHUB_API:http://127.0.0.1:<port>
  --var GITHUB_TOKEN:x` z własnym udawanym serwerem API, a grę uruchom z `VITE_REPORT_URL=http://127.0.0.1:8787`
  (np. w `.env.development.local`, który nie trafia do git).
- Po zmianie kodu: `npx.cmd wrangler@4.163.0 deploy`. Logi na żywo: `npx.cmd wrangler@4.163.0 tail`.
- Inne repo albo strona: `REPO`, `MEDIA_BRANCH`, `ALLOWED_ORIGINS` w `wrangler.toml`.
