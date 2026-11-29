# Balans Folded Glory

## Pomiar

Symulator używa faktycznego silnika walki, profili AI, katalogu sprzętu i cen sklepowych. Raport obejmuje 4 000 pojedynków na czterech poziomach w wersji silnika z ochroną przed serią pudeł (#158, baza e29df70). Każde zestawienie składa się z 250 par z zamianą stron, aby pierwszy ruch nie faworyzował jednego uczestnika. Pojedynek ma limit 300 akcji. W badaniu żaden nie doszedł do tego limitu.

Raport generuje polecenie PowerShell:

```powershell
npm test -- src/core/balance.test.ts --silent=false
```

## Walka

Porównanie AI używa takiego samego kompletnego wyposażenia po obu stronach. Porównanie pancerza używa dwóch agresorów z takimi samymi atrybutami i mieczami. Jeden ma pełny komplet, drugi zaczyna bez pancerza.

| Poziom | Tier | Wygrane agresora z obrońcą | Śr. akcji | Wygrane kompletu z brakiem pancerza | Śr. akcji |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 52,6% | 37,1 | 70,0% | 33,1 |
| 5 | 3 | 52,6% | 29,0 | 81,6% | 22,4 |
| 12 | 6 | 52,8% | 24,8 | 96,2% | 14,3 |
| 25 | 9 | 54,6% | 24,8 | 99,6% | 10,9 |

Stan po #282 (przed nim agresor wygrywał 59,6 / 58,6 / 55,4 / 59,0%).

Przewaga pełnej zbroi szybko rośnie w tych scenariuszach. Kolejny pomiar powinien porównać sąsiednie tiery i mieszane zestawy, bliższe rzeczywistej ścieżce gracza.

## Złoto i ceny

Cena obejmuje pięć części kompletu i miecz jednego tieru przy Charm 5. Tabela poniżej to pomiar sprzed #163, z bazową wypłatą `15 + 5 × poziom przeciwnika` (obecna formuła: sekcja „Krzywa ekonomii”) oraz rzeczywistymi premiami i monetami od tłumu. Wiersze używają wyników agresora przeciw obrońcy z takim samym sprzętem. Liczby walk odpowiadają startowi od zera i wydaniu wszystkich wpływów na sprzęt. Kampania może też zapewniać łup, stan początkowy złota, leczenie i inne koszty.

| Poziom | Cena zestawu | Złoto na wygraną | Złoto na próbę | Wygrane do zakupu | Próby do zakupu |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 59 | 23,9 | 12,9 | 3 | 5 |
| 5 | 415 | 45,6 | 24,1 | 10 | 18 |
| 12 | 3 445 | 84,3 | 44,6 | 41 | 78 |
| 25 | 19 975 | 162,5 | 89,0 | 123 | 225 |

Stan po #282: agresor wygrywa rzadziej, więc na próbę przypada mniej złota (zakup zestawu wymaga więcej prób).

Ceny rosną szybciej niż wpływy z samych walk. Przed strojeniem późnych lig trzeba określić, ile wyposażenia zapewniają nagrody i jaki udział ma mieć zakup.

## Następne pomiary

- Wpływ pancerza przy sąsiednich tierach. [#164](https://github.com/mellortini/sword-and-sandsals/issues/164)
- Krzywa cen i nagród w wyższych ligach: sekcja „Krzywa ekonomii” (#163).

## Sąsiednie tiery i mieszane zestawy (#164)

Powtórzyłem pomiar na bazie `5839fd0`. W każdej komórce jest odsetek wygranych zawodnika w pełnym wyższym komplecie oraz średnia liczba akcji. Każdy wariant to 250 par z zamianą stron. Obaj zawodnicy mają ten sam profil, atrybuty i miecz. Łącznie odbyło się 12 000 walk, każda poniżej limitu 300 akcji.

- **Sąsiedni** — rywal nosi pełny komplet o tier niżej.
- **Mieszany** — rywal ma napierśnik i nagolenniki z wyższego tieru, a hełm, naramienniki i buty z niższego.
- **Tylko komplet** — obaj mają te same części. Rywal zachowuje bazowy pancerz tych części i ich ciężar. Odejmuje się od jego ochrony zaokrągloną premię +10%.
- **Tylko ciężar** — obaj mają tę samą ochronę. Rywal ma ciężar mniejszy o 4 jednostki.

| Tiers | AI | Sąsiedni | Mieszany | Tylko komplet | Tylko ciężar |
| --- | --- | ---: | ---: | ---: | ---: |
| 3 / 2 | Agresor | 59,6% / 24,2 | 55,4% / 25,0 | 53,2% / 25,2 | 50,0% / 25,8 |
| 3 / 2 | Obrońca | 61,8% / 29,6 | 60,4% / 30,3 | 56,0% / 31,0 | 50,0% / 31,9 |
| 6 / 5 | Agresor | 64,0% / 20,0 | 62,8% / 20,4 | 57,6% / 21,0 | 50,0% / 21,7 |
| 6 / 5 | Obrońca | 63,0% / 25,0 | 61,0% / 25,3 | 54,2% / 26,1 | 50,0% / 26,7 |
| 9 / 8 | Agresor | 63,8% / 20,5 | 63,8% / 20,5 | 60,4% / 21,2 | 50,0% / 22,2 |
| 9 / 8 | Obrońca | 64,2% / 26,0 | 64,2% / 26,0 | 59,4% / 26,7 | 50,0% / 27,9 |

| Tiers | Wyższy komplet | Baza wyższego | Niższy komplet | Mieszany |
| --- | ---: | ---: | ---: | ---: |
| 3 / 2 | 11 | 10 | 7 | 9 |
| 6 / 5 | 31 | 28 | 23 | 25 |
| 9 / 8 | 61 | 55 | 50 | 50 |

Sam bonus kompletu daje 53,2–60,4% wygranych. Zmiana tieru dodaje jeszcze różnicę w bazowym pancerzu. Na tierach 9 i 8 dwa warianty rywala mają po 50 pancerza i dają identyczny wynik przy tych samych ziarnach. Sam ciężar daje dokładnie 50,0% w każdej kontroli, bo obecny silnik i AI nie używają ciężaru do rozstrzygania akcji.

```powershell
npm test -- src/core/armourBalance.test.ts --silent=false
```

## Tarcza z HP (#273)

Tarcza jest przedmiotem drugiej ręki (`shield1..10`, płatnerz). HP: 24, 32, 42, 56, 72, 92, 112, 138, 168, 204. Udany blok
nadal daje 0 obrażeń, ale zabiera tarczy surową siłę ciosu: `attackPower × moc ataku` (quick 0,7, normal 1, power 1,6, charge 1,2),
bez pancerza i krytyka. Przy 0 HP tarcza pęka do końca walki. W tym kroku szansa bloku się nie zmienia.

Symulator (`npm test -- src/core/balance.test.ts --silent=false`) ma dwa nowe zestawienia: ta sama postać z tarczą swojego tieru
przeciw postaci bez tarczy, raz jako obrońca, raz jako agresor. Oba dają dokładnie 50,0% wygranych na każdym poziomie, a
dotychczasowe tabele się nie zmieniły (cena zestawu liczy tylko pięć części zbroi). Tarcza zaczyna wpływać na wynik dopiero
razem ze słabszym blokiem bez tarczy (#274).

Dodatkowa próba (400 walk na wiersz, tarcza przeciw agresorowi bez tarczy):

| Poziom | Tier | Udane bloki tarczą na walkę (obrońca) | Walki z pękniętą tarczą (obrońca) | Bloki do pęknięcia |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 0,41 | 2,0% | 2,5 |
| 5 | 3 | 0,36 | 0,5% | 3,0 |
| 12 | 6 | 0,30 | 0,0% | — |
| 25 | 9 | 0,43 | 0,3% | 3,0 |

AI blokuje rzadko (agresor ~0,07 udanego bloku na walkę), więc tarcza pęka głównie graczowi, który często blokuje.
Wytrzymałość 2–3 mocnych bloków trzeba sprawdzić ponownie w #274, gdy blok bez tarczy osłabnie, a AI zacznie liczyć się z tarczą.

## Słabszy blok bez tarczy (#274)

Bez całej tarczy (brak, pęknięta, broń dwuręczna) blok ma `PARRY_SHARE = 0,5` szansy z tarczą
(`blockChance` w `core/combat.ts`). Przy Guard 10: 65% z tarczą, 33% samym ostrzem. AI waży blok proporcjonalnie do tej szansy.
Karta Blok pokazuje teraz szansę bloku tak jak ataki procent trafienia.

Pomiar (250 par na wiersz, ten sam symulator):

| Poziom | Tier | Agresor z obrońcą (przed → po) | Tarcza: obrońca | Tarcza: agresor |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 59,6% → 61,2% | 50,0% | 50,6% |
| 5 | 3 | 58,6% → 62,0% | 49,4% | 49,2% |
| 12 | 6 | 55,4% → 58,8% | 48,4% | 48,6% |
| 25 | 9 | 59,0% → 59,8% | 50,2% | 49,6% |

Obrońca bez tarczy słabnie o 1–3 punkty. Tarcza w rękach AI nadal nie zmienia wyniku (różnice w granicach szumu),
bo AI blokuje rzadko, a blok zabiera całą turę: lepsza szansa bloku nie zwraca straconego ataku. Dla gracza, który
blokuje świadomie, różnica jest duża (dwa razy więcej udanych bloków i kontr). Żeby tarcza liczyła się także dla AI,
trzeba osobno podnieść wartość bloku (np. tańszy blok albo częstsze kontry) — poza zakresem #274.
Tabela „Walka” wyżej pokazuje stan sprzed #274.

## Odcięcie ręki z tarczą (#275)

`severChance` w `core/combat.ts`: tylko mocny cios albo szarża, tylko gdy obrońca **nie blokował w chwili ataku**, tylko
w całą tarczę i tylko przy przewadze Might napastnika: 0,5 pkt procentowego za punkt przewagi, topór ×1,5, maksymalnie 5%.
Skutek: tarcza na 0 (blok samym ostrzem, #274) i stan `torn`. Rzut losuje się tylko przy szansie > 0, więc walki bez
tych warunków (w tym cały symulator, który ma równe Might) losują dokładnie jak wcześniej i tabele wyżej się nie zmieniają.
Test: przy przewadze 20 Might około 5% trafionych mocnych ciosów odcina rękę; przy bloku 0 na 3000 ciosów.

## Tempo: agresor kontra obrońca bliżej 50/50 (#282)

Analiza (2000 walk na wariant, agresor kontra obrońca, równy sprzęt bez tarcz, start: agresor 60,5%):

| Strategia | Agresor wygrywa |
| --- | ---: |
| Darmowy blok | 60,4% |
| Blok odnawia 4 energii | 60,0% |
| Nieudany blok połowi obrażenia | 59,5% |
| Częstsze kontry | 60,3% |
| Udany blok zabiera napastnikowi 5 energii | 60,1% |
| Droższa szarża (14) | 60,0% |
| Obrońca w AI mniej pasywny | 55,8% |
| Mocny cios droższy (11) | 56,9% |
| Mocny cios mniej celny (48) | 56,6% |
| AI obrońcy + mocny cios 11 + celność 48 | 52,9% |

Zmiany bloku nic nie dają: udanych bloków jest 0,11 na walkę. O wyniku decyduje tempo: mocny cios zadaje najwięcej
obrażeń na turę (agresor ~8,5 HP na użycie wobec ~6 HP szybkiego), a energia rzadko go hamuje; agresor zadaje pierwszy
cios w 60% walk. Wdrożone: profil `defender` w AI mniej pasywny (więcej ataków, blok 1,2 → 1,0), mocny cios kosztuje
11 energii (było 8) i ma celność 48 (było 55). Wynik w pełnym symulatorze: 52,6 / 52,6 / 52,8 / 54,6% (średnio 53,2%),
obrońca z tarczą przeciw agresorowi bez tarczy 46–51%. Dotyczy to też gracza: mocny cios jest teraz droższy i mniej pewny.

## Rytm i Siódmy Krok (#294)

Rytm 0–100 rośnie od dobrych decyzji i spada od powtarzania (`src/core/rhythm.ts`): inna akcja niż poprzednia +5,
ta sama −10, darmowa kontra +20, krok/skok zmieniający dystans +6, cios z obrażeniami +6, unik (cios przeciwnika
chybił) +12, przyjęty krytyk −15. Przy 100 następny atak nie może chybić (blok nadal działa), a po nim Rytm spada do 0.
Ruch obu stron, pomiar w pełnym symulatorze (250 par z zamianą stron na wiersz):

| Poziom | Tier | Agresor z obrońcą: z Rytmem | bez Rytmu | Z Rytmem przeciw bez (agresorzy) | (obrońcy) | Siódmych Kroków na walkę |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 53,8% | 52,6% | 56,8% | 54,8% | 1,74 |
| 5 | 3 | 54,4% | 52,6% | 53,0% | 53,2% | 1,21 |
| 12 | 6 | 52,6% | 52,8% | 53,6% | 53,2% | 0,88 |
| 25 | 9 | 55,6% | 54,6% | 55,2% | 53,0% | 0,65 |

Siódme Kroki liczone dla obu stron razem (agresor kontra obrońca, 300 walk na tier). Rytm daje temu, kto go ma,
3–7 pkt procentowych przewagi i jest rzadszy na wyższych poziomach (krótsze walki). Balans profili prawie się nie
zmienia (+0–1,8 pkt dla agresora). Wiersze `profilesPlain`, `rhythmAggressor`, `rhythmDefender` w `tools/balance.ts`;
`FighterSetup.rhythm: false` wyłącza Rytm.

## Techniki Mistrzów (#295)
Cztery akcje płacone energią i Rytmem (`core/techniques.ts`): Feint Step 6 EN + 25 Rytmu (krok i cios bez możliwości bloku),
Stone Guard 3 + 20 (blok z pewną kontrą), Sand Veil 4 + 20 (pół kroku w tył, −25 pkt trafienia w ciebie, pudło oślepia
atakującego na turę: −30 pkt), Burning Edge 7 + 35 (cios podpala). Koszt w Rytmie zabiera Siódmy Krok — technika nigdy nie trafia „na pewno”.

Pomiar (1000 walk AI kontra AI, poziom 10, równy sprzęt, jedna strona zna wszystkie cztery):

| ze znajomością technik | przeciwnik | wygrane | technik na walkę |
|---|---|---|---|
| aggressor | aggressor | 52,2% | 0,84 |
| defender | defender | 53,2% | 0,93 |
| aggressor | defender | 55,6% (bez technik 53,2%) | 0,87 |
| defender | aggressor | 51,5% (bez technik 46,8%) | 0,93 |

Przewaga 2–5 pkt: technika pomaga, ale nie rozstrzyga walki sama. AI używa jej zwykle raz na walkę, bo Rytm rośnie powoli.

## Krzywa ekonomii (#163)

Model kariery liga po lidze: `tools/economy.ts` (raport: `careerEconomy()`, test pilnujący krzywej: `src/core/economy.test.ts`).
Liczy złoto startowe (50), wypłatę za wygraną z premią tłumu, leczenie w świątyni po każdej walce (także po przegranej),
odsprzedaż kluczowego sprzętu poprzedniej ligi (30%) i miecza championa, oraz to, że przegrana nic nie płaci. **Wpisowego w grze
nie ma** (w modelu 0). Odsetek wygranych, premia tłumu i rany pochodzą z prawdziwych walk rdzenia i AI (200 na poziom).

**Kluczowy sprzęt ligi** = pełny zestaw zbroi najwyższego tieru ligi + miecz tego tieru (Charm 5). **Wygrane ligi** = wygrane z
równymi rywalami potrzebne (XP), by przejść od pierwszego poziomu ligi do poziomu championa.

**Docelowa krzywa:** kluczowy sprzęt ligi do kupienia po ok. 50–70% wygranych ligi (gracz walczy z championem już w nim),
krótka liga Bronze (8 wygranych) — przed jej końcem.

| Liga | Poziomy | Tier | Sprzęt | Wygrane ligi | Przed: zakup po | Po: zakup po wygranych (walkach) | Po: % ligi | Złoto/wygraną | Leczenie/walkę |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bronze | 1–4 | 2 | 174 | 8 | — | 7 (14) | 88% | 55,1 | 13,7 |
| Silver | 4–10 | 4 | 904 | 30 | — | 17 (33) | 57% | 107,1 | 15,6 |
| Gold | 10–16 | 6 | 3 445 | 48 | 44 | 23 (44) | 48% | 164,7 | 17,0 |
| Champion | 16–22 | 8 | 11 297 | 68 | — | 44 (84) | 65% | 230,1 | 19,3 |
| Legend | 22–32 | 10 | 34 439 | 159 | — | 105 (206) | 66% | 345,2 | 21,0 |

„—” = sprzętu nie da się kupić w trakcie ligi. Przed zmianą ceny rosły z tierem wykładniczo (×1,8–2,4), a wypłata liniowo, a
leczenie zjadało ~40% przychodu w Bronze. Gold wychodzi niżej, bo przychodzi z oszczędnościami z Silver.

**Wdrożone:** wypłata `victoryGold(poziom) = 25 + 5 × poziom + 0,45 × cena_zestawu(poziom)^0,55` (`src/core/rewards.ts`), gdzie
`setPriceAtLevel` (`src/data/equipment.ts`) to cena zestawu najwyższego tieru dostępnego na tym poziomie, rosnąca płynnie do
następnego tieru. Ceny sklepów, leczenia i XP bez zmian.

| Poziom przeciwnika | 1 | 2 | 4 | 7 | 10 | 13 | 16 | 19 | 22 | 27 | 32 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Było | 20 | 25 | 35 | 50 | 65 | 80 | 95 | 110 | 125 | 150 | 175 |
| Jest | 33 | 41 | 55 | 78 | 101 | 126 | 152 | 179 | 207 | 259 | 303 |

**Sprzęt startowy:** 50 złota kupuje zestaw tier 1 (40) albo miecz tier 1 (19), oba razem (59) — dopiero po pierwszej wygranej.
Pierwsza walka nowego gladiatora jest łatwa (#324), więc to wystarcza.

Poza modelem: nagrody tłumu w przedmiotach, materiały kuźni (bez wartości w złocie), zaklęcia i ulepszenia kuźni, tarcze.


## Próby Mistrzów (#296)
Zasady prób (`core/trials.ts`) nakłada się na gracza: **No Retreat** (Old Hask: bez kroku w tył i bez Sand Veil),
**Sandstorm** (Sefa: −15 pkt trafienia dla obu stron), **No Healing** (Sefa: bez tonika, zszywek, taśmy i bukietu; HP przechodzi
między trzema walkami serii), **Burning Blade** (Kindler: każdy trafiony cios podpala przeciwnika i niosącego). Próba Branna to loch (#307).
Przeciwnik próby rośnie z poziomem bohatera: kształt atrybutów z `data/masters.ts` × punkty gladiatora tego poziomu × `edge`.

Pomiar (300 prób na wiersz, bez sprzętu, bohater ze skupionymi atrybutami, agresor; cała seria dla Sefy):

| próba | edge | poziom 5 | poziom 12 | poziom 20 |
|---|---:|---:|---:|---:|
| Old Hask (1 walka, No Retreat) | 1,08 | 60% | 54% | 47% |
| Sefa (3 walki, Sandstorm + No Healing) | 0,85 | 33% | 52% | 90% |
| Kindler (1 walka, Burning Blade) | 1,15 | 52% | 54% | 58% |

Próg Księgi (10 / 50 / 70) otwiera je mniej więcej na poziomach 4–6, 14–16 i 19–22, gdzie szansa wynosi ok. 50–65%.
Przy `edge` 1,25 szanse spadają poniżej 20%, przy 0,9 rosną powyżej 90% — wartości są wrażliwe, zmieniajcie po 0,03.

## Ludus i Ledger Day (#300)
`core/ludus.ts`: 7 pomieszczeń × poziomy 1–3, dług u Mother Vesk 800 złota, rata 40 co 7 dni; niezapłacona rata wraca na dług z +25%,
druga z rzędu zabiera poziom pomieszczenia (najpierw Show Arena). Koszty tygodnia: wikt 6 na podopiecznego, utrzymanie 3 za każdy
poziom każdego pomieszczenia. Przychód bez podopiecznych: Show Arena (15 / 35 / 60) + 1 złota za punkt Sławy.

Tydzień = 5 wygranych walk gracza (`victoryGold`) kontra ludus **bez wygranych podopiecznych** (#301 jeszcze nie ma):

| poziom gracza | pomieszczenia | Sława | podopieczni | walki gracza / tydzień | ludus netto (z ratą) |
|---:|---:|---:|---:|---:|---:|
| 10 | 1 | 10 | 2 | 505 | −48 |
| 15 | 2 | 30 | 4 | 715 | −41 |
| 22 | 3 | 50 | 6 | 1035 | −29 |

Sam ludus kosztuje ~5–10% przychodu z walk; cel 30–40% przychodu (SCENARIUSZ 5.3) mają dać wygrane podopiecznych i czesne:
❗ dla #301 — przy poziomie 15 to ok. 250–330 złota tygodniowo z `wardWinnings` + `otherIncome`, przy 22 ok. 350–450.

## Sprzęt z afiksami, reguły i komplety (#358)

Pomiar: `tools/gearBalance.ts`, uruchamiany przez
`$env:GEAR_PAIRS=200; $env:GEAR_KITS=8; npm test -- src/core/gearBalance.test.ts --silent=false`.
Każda liczba to procent wygranych gladiatora w danym sprzęcie przeciw takiemu samemu gladiatorowi w zwykłym sprzęcie
tego samego tieru (pary z zamianą stron, pół walk dwóch agresorów, pół dwóch obrońców). Atrybuty jak w grze:
5 pkt na poziom rozłożone po równo na 6 atrybutów walki (`tools/balance.ts` rośnie wolniej, co zawyża każdy sprzęt).

**Punkty odniesienia** — te pojedynki są bardzo czułe, więc wynik czytamy w „poziomach przewagi”:

| poziom | +1 Might | +1 poziom | komplet o tier wyżej | +3 poziomy |
|---:|---:|---:|---:|---:|
| 5 | 56% | 81% | 81% | 95% |
| 12 | 53% | 77% | 73% | 92% |
| 25 | 53% | 50%* | 75% | 93% |

*na 25 poziomie jeden poziom nie zmienił jeszcze żadnego atrybutu (5 pkt / 6 atrybutów, zaokrąglenie w dół).

**Rzadkość** (po strojeniu #358; w nawiasie przed):

| poziom / tier | Fine broń | Rare broń | Epic broń | Legendary broń | cały komplet Fine | cały komplet Rare |
|---|---:|---:|---:|---:|---:|---:|
| 5 / 3 | 60% (73) | 69% (76) | 72% (74) | 70% (82) | 90% (93) | 96% (100) |
| 12 / 6 | 60% (60) | 66% (68) | 75% (78) | 82% (84) | 94% (95) | 100% (100) |
| 25 / 9 | 52% (52) | 69% (72) | 74% (79) | 80% (86) | 96% (97) | 100% (100) |

Czyli: pojedynczy Fine ≈ ¼ poziomu, Rare ≈ ½, Epic/Legendary ≈ 1 poziom; cały komplet Fine ≈ 2–3 poziomy, Rare ≈ 3–4.
Komplety Epic/Legendary na wszystkich 6 slotach wygrywają ~100% — to cel na długą grę, nie stan po kilku walkach.

**Reguły** (jedna reguła na jednym przedmiocie, poziom 12): Stunning Blows 62%, Thirsty Edge 61% (było 65% przy 15%),
Iron Skin 59% (było 64% przy pełnym pochłonięciu), Third Time Lucky 58%, Last Stand 57%, Sore Loser 56%,
Spiked Rim 52%, Featherstep 51%, Showboat 51%, Coiled Spring 50%, Mending Guard 50%, Butcher's Due 50%.
Uwaga: AI rzadko się cofa, prowokuje, skacze i blokuje, więc reguły „od zachowania” wypadają tu blisko 50% — gracz,
który gra pod nie, wyciągnie więcej. Butcher's Due działa po walce (zdrowie w karierze), w pojedynku nic nie zmienia.

**Komplety, 5 części** (pełny komplet przeciw 4 częściom + buty tier niżej): Beggar's Rags 61% (było 64%),
Scrap Leather 49%, Padded Linen 62% (było 69%), Studded Hide 62%, Bronze Recruit 57%, Iron Scale 55%,
Chain Veteran 63%, Legion Plate 57%, Champion's Bronze 64%, Gilded Legend 61% — każdy ≤ ½ poziomu.
Bonusy za 3 części mieszczą się w szumie pomiaru (46–57%).

**Zmiany #358**: skala z tierem 1/1/1/1/2/2/2/2/3/3 (było do ×4); Jagged/Tempered/Reinforced/Laminated zaczynają od
+1/+2 i rosną o 1 na stopień skali; regeneracja z afiksu zawsze +1; podpalenie/rozdarcie przy trafieniu 15% (było 25%);
Thirsty Edge 10%; Iron Skin połowa pierwszego ciosu; Beggar's Rags tłum +10 (było +15); Padded Linen regeneruje tylko
poniżej połowy zdrowia; Champion's Bronze +6% (było +10%).

**Otwarte**: przeciwnicy nie mają afiksów, więc gracz z łupem będzie z czasem odjeżdżał drabince ligi.
Do decyzji: dać przeciwnikom z wyższych lig afiksy (np. Fine od Silver, Rare od Gold) albo przyspieszyć ich poziomy.

### Walki podopiecznych (#303)
Podopieczny walczy raz dziennie, gdy zmęczenie < 50 (walka +25, dzień odpoczynku −10, tydzień w ludusie −40) i nie ma ciężkiej rany:
ok. **3 walki tygodniowo**. Rywal: zawodnik ligi o poziom wyżej (`wardOpponent`). Wygrana = 55% wypłaty gracza za ten poziom
(`WARD_PURSE_SHARE`), wypłacana w Ledger Day. Symulacja 4 tygodni × 6 przebiegów, rekruci z targu:

| poziom | podopieczni | pomieszczenia / Sława | wygrane | sakiewki / tydzień | Ledger netto / tydzień | walki gracza / tydzień | udział szkoły |
|---:|---:|---|---:|---:|---:|---:|---:|
| 10 | 2 | 1 / 10 | 34% | 100 | +52 | 505 | 9% |
| 15 | 4 | 2 / 30 | 38% | 330 | +288 | 715 | 29% |
| 22 | 6 | 3 / 50 | 37% | 709 | +680 | 1035 | 40% |

Cel z SCENARIUSZ 5.3 (30–40% w środku gry, nigdy więcej niż walki gracza) spełniony od poziomu ~15. Test pilnuje widełek (`wardFights.test.ts`).

## Myślące AI i dalsze testy (#360)

AI agresora i obrońcy próbuje każdy legalny ruch prawdziwym silnikiem i wybiera po ocenie stanu (`core/ai.ts`).
Wagi: agresor atak 1,15 / obrona 1,0 / gust 0,3; obrońca 0,9 / 1,2 / 0,8. Nowe AI wygrywa ze starym ok. 66–73%.
Z pierwszymi wagami roboczymi agresor wygrywał z obrońcą tylko 42–47%.

**Profile i pancerz** (250 par na wiersz). Starsze tabele wyżej liczono starym AI.

| poziom / tier | agresor z obrońcą | komplet z brakiem pancerza | tarcza: obrońca | tarcza: agresor |
|---|---:|---:|---:|---:|
| 1 / 1 | 52,4% | 75,8% | 43,8% | 48,2% |
| 5 / 3 | 49,0% | 88,4% | 49,6% | 49,6% |
| 12 / 6 | 50,0% | 96,0% | 48,0% | 50,2% |
| 25 / 9 | 50,2% | 99,0% | 46,6% | 48,2% |

Sąsiedni tier wygrywa 61–62% na 6/5 i 9/8 (jak wcześniej 61–64%), ale na 3/2 już 75–76% (było 60–62%).
Sam ciężar nadal daje 50,0%: silnik go nie używa.

**Sprzęt z afiksami** (`GEAR_PAIRS=200 GEAR_KITS=8`), poziomy 5 / 12 / 25, nowe AI:
Fine broń 60 / 60 / 60%, Rare 64 / 62 / 70%, Epic 67 / 71 / 70%, Legendary 71 / 79 / 76%; cały komplet Fine 87 / 91 / 95%,
Rare 97–100%, Epic i Legendary 100%. Reguły 47,5–60,5% (Thirsty Edge 60,5, Last Stand 58,5, Spiked Rim 47,5).
Komplety 5-częściowe 51–66%. Wartości z #358 zostają bez zmian.

## Drabinka, bronie i atrybuty (#360)

`tools/ladderBalance.ts`; pełny przebieg:
`$env:LADDER_BOUTS=400; $env:LADDER_PAIRS=300; npm test -- src/core/ladderBalance.test.ts --silent=false`.

**Drabinka (36 walk, 400 na walkę).** Bohater ma poziom przeciwnika, punkty jak w grze (10 + 5 na poziom, równo w 6 bojowych)
i miecz; steruje nim AI agresora, rusza pierwszy.

| wariant | wynik bohatera |
|---|---|
| komplet i miecz tieru przeciwnika | 99–100% we wszystkich 36 walkach |
| tier niżej | 96–100% |
| bez pancerza | 90–100% |
| komplet tieru przeciwnika, atrybuty rosnące tak wolno jak u przeciwników | 95% → 0% (championi: 29, 11, 6, 0,5, 3, 0%) |

Przyczyna: `leagueContender` daje przeciwnikowi bazę `5 + floor((poziom − 1) / 4)` na atrybut (ok. +2 punkty na poziom razem),
gracz dostaje 5 punktów na poziom. Na poziomie 32 to ok. 12 wobec 30 na atrybut. Kragmoor ma stałe atrybuty 11–21 przy
poziomach 33–40. `tools/economy.ts` mierzy walki z równym sobie, więc zaniża odsetek wygranych na drabince.

**Próba na sucho** (gra bez zmian): przeciwnik dostaje tę samą pulę punktów bojowych co bohater × `edge`, w proporcjach
swojego obecnego kształtu, 300 walk na szczebel. Średnia wygranych bohatera, ten sam tier (w nawiasie tier niżej):

| edge | Bronze | Silver | Gold | Champion | Legend | Kragmoor |
|---:|---:|---:|---:|---:|---:|---:|
| 0,85 | 93 (80) | 90 (68) | 96 (92) | 99 (97) | 100 (99) | 98 (96) |
| 0,90 | 86 (68) | 81 (56) | 90 (82) | 95 (88) | 98 (95) | 94 (90) |
| 1,00 | 71 (48) | 49 (24) | 61 (47) | 65 (46) | 76 (64) | 65 (52) |

Przy 1,00 rozrzut między szczeblami to 24–97%, więc po wspólnym `edge` trzeba dostroić pojedynczych przeciwników.

**Rodziny broni** (te same atrybuty i pancerz, 300 par na zestawienie, średnia przeciw pozostałym czterem):

| tier | młot | topór | trójząb | miecz | włócznia |
|---|---:|---:|---:|---:|---:|
| 3 | 71% | 63% | 37% | 40% | 38% |
| 6 | 65% | 55% | 45% | 43% | 42% |
| 9 | 68% | 53% | 45% | 42% | 42% |

**Atrybuty:** +6 w jeden atrybut przeciw +1 w każdy z sześciu bojowych (wygrane skupionego, 500 par):

| poziom | Guard | Precision | Agility | Might | Vitality | Stamina |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 59% | 58% | 47% | 52% | 46% | 30% |
| 12 | 68% | 65% | 53% | 42% | 48% | 30% |
| 25 | 65% | 70% | 57% | 30% | 32% | 21% |

**Próby Mistrzów** (400 prób, bohater równo rozwinięty, obie strony w pancerzu tieru; inna metoda niż w tabeli #296,
więc liczb nie należy porównywać wprost), poziomy 5 / 12 / 20: Old Hask 77 / 79 / 75%, Sefa 44 / 77 / 94%, Kindler 61 / 80 / 83%.

**Do decyzji:** (1) przeskalowanie drabinki i docelowa krzywa, (2) osłabienie młota i topora albo wzmocnienie reszty,
(3) wzmocnienie Staminy, a na wyższych poziomach Might i Vitality.

## Przeskalowana drabinka (#379)

Zastępuje wynik „Drabinka” z #360. Każdy zawodnik drabinki (36 walk) dostaje pulę punktów bojowych bohatera swojego
poziomu (`40 + 5 × (poziom − 1)`) × własny `edge` (`data/ladderEdges.ts`, 0,81–1,09) w proporcjach swojego dawnego
kształtu (`core/rivals.ts`; Might nie spada poniżej wymagań broni; Charm i Arcana bez zmian). Sprzęt bez zmian.

**Cele** (bohater: punkty równo w 6 bojowych, miecz, AI agresora): Bronze w tierze niżej 90 / 85 / 82 / 78 / 75%,
champion 60%; Silver–Kragmoor w tierze przeciwnika 80 / 78 / 75 / 72 / 70%, champion 57%.

**Kontrola na innych losowaniach niż kalibracja** (600 walk na szczebel; Z = zwykli, średnia; C = champion):

| liga | tier celu Z / C | cały komplet tieru przeciwnika Z / C | tier niżej Z / C | bez pancerza, średnia | z młotem (tier celu) Z / C |
|---|---:|---:|---:|---:|---:|
| Bronze | 82 / 59 | 91* / 87 | 78* / 59 | 71 | 95 / 82 |
| Silver | 75 / 58 | 75 / 58 | 42* / 27 | 27 | 86 / 76 |
| Gold | 76 / 60 | 76 / 60 | 57* / 37 | 22 | 86 / 78 |
| Champion | 77 / 60 | 77 / 60 | 56* / 48 | 10 | 85 / 75 |
| Legend | 74 / 59 | 74 / 59 | 53* / 35 | 7 | 84 / 75 |
| Kragmoor | 75 / 55 | 75 / 55 | 56* / 42 | 13 | 83 / 73 |

\* średnia całej ligi razem z championem.

- Młot nadal daje ok. +10 pkt zwykłym i +18–23 pkt championom: to osobny problem rodzin broni.
- Cele liczone są bez umiejętności, technik i afiksów gracza; z nimi walki będą łatwiejsze. Człowiek może grać lepiej lub gorzej niż AI.
- Przestrojenie po zmianie walki lub broni (ok. 25 min): `$env:LADDER_CALIBRATE=1; npm test -- src/core/ladderBalance.test.ts --silent=false -t calibrates`.
- `tools/economy.ts` nadal liczy walki z równym sobie, nie z drabinką.

## Rodziny broni (#404)

Zmienione wartości (`data/weapons.ts`, `core/weapons.ts`); premia do obrażeń ponad bazę tieru:

| | miecz | topór | włócznia | młot | trójząb |
|---|---:|---:|---:|---:|---:|
| było | 0 | +2 | 0 | +4 | 0 |
| jest | +1 | 0 | +2 | 0 | +1 |

Mocny cios młotem omija teraz 10% pancerza (było 35%) i nadal ogłusza. Rozdarcie topora i odepchnięcie włóczni bez zmian.

**Pomiar** (jak w „Rodziny broni” wyżej: te same atrybuty i pancerz, 300 par, średnia przeciw pozostałym; pierwsza trójka
w nawiasie to wynik sprzed zmiany):

| tier | miecz | topór | włócznia | młot | trójząb |
|---|---:|---:|---:|---:|---:|
| 3 | 47% (40) | 54% (63) | 54% (38) | 50% (71) | 46% (37) |
| 6 | 49% (43) | 48% (55) | 51% (42) | 52% (65) | 52% (45) |
| 9 | 47% (42) | 51% (53) | 49% (42) | 54% (68) | 50% (45) |

Miecz i topór z tarczą swojego tieru przeciw młotowi i włóczni: 43–61% (300 par na zestawienie).

**Drabinka po ponownej kalibracji** (45 walk, nowe `data/ladderEdges.ts`). Kontrola na innych losowaniach (600 walk,
miecz, tier celu): zwykli 74–83% średnio w lidze (Bronze 83% tier niżej), championi 58–61%; każda walka ok. ±5 pkt od celu.
Cała drabinka z każdą bronią (300 walk na szczebel; zwykli / championi): miecz 78 / 60, topór 79 / 64, włócznia 79 / 61,
młot 79 / 65, trójząb 78 / 61.

**Progi:** w brygadziście Kragmoor, półfinale i finale turnieju jeden punkt atrybutu zmieniał wynik o 20–60 punktów
(np. Corvin: 96% → 70% → 29% przy edge 1,148 → 1,15 → 1,168), więc sam `edge` nie trafiał w cel. Te trzy dostały dodatkową
Vitality (`LADDER_VITALITY`: 11 / 14 / 7), która zmienia wynik płynnie. Po zmianie walki lub broni trzeba je sprawdzić osobno:
`calibrateLadder` zachowuje te punkty, ale ich nie dobiera.

Ceny i wymagania Might broni bez zmian (młot nadal najdroższy, miecz najtańszy). Tabele sprzętu, atrybutów i Prób
wyżej liczono przed tą zmianą.

## Role broni i Stamina (#406)

Zastępuje wartości z „Rodziny broni”: rodziny mają różnić się w grze, a nie tylko rysunkiem.

| | miecz | trójząb | włócznia | topór | młot |
|---|---|---|---|---|---|
| energia: szybki / zwykły / mocny / szarża | 3/5/11/10 | 3/5/11/10 | 3/6/12/11 | 4/7/14/12 | 5/8/15/13 |
| obrażenia: mnożnik tieru + premia | ×1 + 1 | ×1 + 1 | ×1,08 + 1 | ×1,1 + 0 | ×1,34 + 0 |
| obrażenia, tier 9 | 34 | 34 | 37 | 36 | 44 |
| Might, tier 9 | 14 | 15 | 15 | 27 | 29 |

Might topora i młota w tierach 3–10 to mniej więcej punkty bohatera rozdającego równo na poziomie tieru (topór) i o 2–3
więcej (młot, od tieru 6 o 2). Tiery 1–2 bez zmian: prolog daje młot na starcie.

**Rodziny** (500 par, tiery 3 / 6 / 9, średnia przeciw pozostałym; bohater z Might wymaganym przez broń, brakujące punkty
zabrane po kolei z pozostałych pięciu — `wielderAttributes`): miecz 49 / 50 / 45%, trójząb 47 / 50 / 48%,
włócznia 50 / 48 / 50%, topór 51 / 50 / 54%, młot 52 / 53 / 53%. Miecz i topór z tarczą przeciw włóczni i młotowi: 47–60%.

**Stamina:** każdy punkt daje też +1 celności i +1 uniku (przy równej Staminie się znoszą). +6 w jeden atrybut przeciw
+1 w każdy z sześciu (500 par, miecz), poziomy 5 / 12 / 25:

| Guard | Precision | Agility | Stamina | Vitality | Might |
|---|---|---|---|---|---|
| 56 / 64 / 65% | 56 / 64 / 69% | 42 / 49 / 52% | 48 / 51 / 60% (było 31 / 30 / 20) | 44 / 39 / 30% | 44 / 37 / 25% |

Samo zdrowie, większy zapas energii, mocniejszy odpoczynek i odnawianie energii co turę podnosiły Staminę najwyżej o kilka
punktów: na poziomie 25 energii przed zmianą brakowało tylko w 1,4% tur. Might i Vitality zostają słabe (osobny temat).

**Drabinka po ponownej kalibracji** (45 walk). Kontrola na innych losowaniach niż kalibracja (miecz 600 walk, reszta 300;
zwykli / championi): miecz 77 / 58, topór 78 / 64, włócznia 77 / 60, trójząb 77 / 61, **młot 81 / 72**. Z mieczem każda
walka mieści się w 6 pkt od celu (ponad 5: trzy zwykłe w Kragmoor +5–6, finał turnieju −6).
`LADDER_VITALITY` (zastępuje wartości z „Rodziny broni”): foreman 11, półfinał 14, finał 15, kraftmoor-layer 5,
redsands-lina 5.

Otwarte: młot pokonuje championów drabinki o ok. 14 pkt częściej niż miecz, choć w walce rodzin ma 52–53%. Osłabienie
młota wymaga ponownej kalibracji walk z przeciwnikami, którzy sami noszą młot. Tabele sprzętu i Prób liczono przed tą
zmianą.
