# Buildy — jak urozmaicić walkę i rozwój postaci (propozycja, 2026-11-28)

Cel: namiastka elastyczności z Path of Exile — gracz może złożyć postać „po swojemu”, czasem absurdalnie,
i to działa. Bez drzewka na 1300 węzłów i bez gemów. Szkic do dyskusji, nic jeszcze nie wdrożone.

## 1. Diagnoza obecnego stanu
- 6 drzewek × 4 umiejętności (`src/data/skills.ts`) — prawie wszystkie to „+X do statystyki”. Brak decyzji:
  i tak bierze się wszystko po kolei, a postać z Blademastera gra tak samo jak z Bulwarka, tylko liczby są inne.
- Akcje w walce: quick / normal / power / charge, ruchy, blok, odpoczynek, prowokacja, sieć. Najlepsza tura jest
  zwykle oczywista (power, gdy jest energia; quick, gdy nie ma) → walka robi się powtarzalna.
- Mamy już dobre klocki, których nic nie łączy: statusy (torn, stunned, burning, soaked, feared, taped, slowed,
  netted), strefy trafienia, żywioły, tłum, kontry, tarcze z HP, odcięcie ręki, afiksy z `on-hit`.

**Co w PoE robi robotę** (i co bierzemy): (1) *reguły zamiast liczb* — keystone zmienia zasady gry,
(2) *wyzwalacze* — „gdy X, zrób Y”, (3) *konwersje* — jedna rzecz liczy się jak inna, (4) *unikaty*, wokół których
buduje się postać. Szalone buildy biorą się z łączenia tych czterech rzeczy, nie z wielkości drzewka.

## 2. Cztery warstwy (od najważniejszej)

### A. Śluby (keystones) — duże reguły z wadą
Zakon Siódmego Kroku uczy przez śluby. Slot na ślub odblokowuje się co fabularny „Krok”
(np. 1 slot na start ligi, max 3 w endgame). Każdy ślub coś łamie i coś zabiera. Zmiana u Trainera za opłatą.

| ślub (EN w grze) | zasada | cena |
|---|---|---|
| **Vow of Blood** | ataki kosztują HP zamiast energii | odpoczynek leczy o połowę mniej |
| **Vow of Fury** | +6% obrażeń za każde brakujące 10% HP | nie możesz blokować ani odpoczywać |
| **Vow of the Wall** | blok odbija 50% zablokowanych obrażeń, udany blok daje 1 ładunek „Wall” (power +20%/ładunek) | quick attack niedostępny |
| **Vow of the Crowd** | obrażenia skalują się z przychylnością tłumu zamiast z Might | przy tłumie < 30 zadajesz −30% |
| **Vow of Poverty** | bez zbroi tułowia: +15 uniku, +2 energii/turę | nie możesz nosić napierśnika |
| **Vow of the Coward** | każdy krok w tył / wycofanie leczy 3 HP i daje +10% do następnego ataku | tłum nie rośnie od ruchów do tyłu, spada szybciej |
| **Vow of Iron Grip** | Guard liczy się też jako Might (konwersja) | Agility daje połowę skoku |
| **Vow of the Gambler** | obrażenia losowe 0–250% zamiast stałych, krytyki ×3 | nie widzisz % szansy w menu |
| **Last Breath** | raz na walkę zamiast śmierci: 1 HP i 2 tury nietykalności | potem −50% max HP do końca walki |
| **Vow of Silence** | brak prowokacji i zaklęć; za każdą turę bez nich +3% obrażeń (kumuluje się, max 10) | tłum startuje od 0 |

Ślub pokazujemy na kukiełce (np. czerwona opaska, ogolona głowa, łańcuch) — widać build na pierwszy rzut oka.

### B. Grawerunki na broni (odpowiednik linków gemów)
Broń ma sloty na grawerunki zależnie od tieru (1–3: 1 slot, 4–7: 2, 8–10: 3). Grawerunek **przypinasz do
konkretnej akcji** (quick / normal / power / charge / block / taunt) — to jest ta decyzja jak w PoE „który gem do którego skilla”.
Grawerunki dropią z walk i od championów, kupuje się je u zaklinaczki.

| grawerunek | efekt na przypiętej akcji |
|---|---|
| **Echo** | akcja uderza 2× po 60% obrażeń (2× szansa na on-hit!) |
| **Chain** | po krytyku następna akcja w tej turze za darmo (raz na turę) |
| **Detonate** | zużywa wszystkie statusy na celu, każdy stack = +15% obrażeń |
| **Execution** | +80% obrażeń w cel ogłuszony / unieruchomiony |
| **Leech** | 20% zadanych obrażeń wraca jako HP |
| **Momentum** | +10% obrażeń za każde pole przebyte w tej i poprzedniej turze |
| **Spite** | akcja dostaje +1% obrażeń za każde 2 HP, które straciłeś w poprzedniej turze |
| **Showboat** | trafienie daje tłum ×2, chybienie też daje trochę tłumu |
| **Spread** | statusy z tej akcji nakładają się też na drugiego wroga (sfora, walki 2v1) |
| **Cast on Block** | udany blok rzuca przygotowane zaklęcie bez kosztu energii |

Ograniczenie: ten sam grawerunek raz na broń; tarcza też ma 1 slot (tylko block / shield bash).

### C. Reakcje statusów (combo, które nagradza myślenie)
Statusy przestają być tylko „−X HP na turę”, zaczynają ze sobą reagować:
- **soaked + burning** → *Scalded*: ogień gaśnie, ale cel traci 15% max HP od razu i dostaje −armour
- **torn + crush (młot)** → *Shattered*: krwawienie wybucha, wszystkie stacki naraz
- **stunned + power w głowę** → gwarantowany krytyk
- **feared + charge** → wróg ucieka poza arenę? nie — wpada na barierę, ogłuszony
- **netted + spear** → *Pinned*: 2 tury bez ruchu
- **taped (leczenie)** na wrogu + ogień → taśma się pali, leczenie zmienia się w obrażenia

Dzięki temu „dwa żywioły na jednej broni + grawerunek Detonate” to już build, nie tylko afiks.

### D. Unikaty z regułą (przedmioty, wokół których buduje się postać)
Jeden unikat na slot, z championów i zadań. Każdy łamie jedną zasadę:
- **Tavern Door** (tarcza): liczy się jako broń dwuręczna; power attack = rzut tarczą, tarcza wraca po 1 turze
- **Kamionka Pot** (hełm, easter egg): +100% obrażeń od uderzenia głową, ogłuszenie siebie na 1 turę
- **Runner's Sandals**: każdy ruch daje +2 tłumu, ale blok kosztuje 2× energii
- **Coward's Ring**: przy HP < 25% skok jest 2× dłuższy i darmowy
- **Butcher's Cleaver**: każde dobicie leczy do pełna; nie da się poddać walki
- **Borrowed Banner** (peleryna): tłum nigdy nie spada poniżej 40, ale nagroda złota −30%
- **Seventh Step** (buty, legendarne): co 7. akcja jest darmowa i ma +77% obrażeń

## 3. Przykładowe buildy (żeby sprawdzić, czy system je umożliwia)
1. **Kolczasty żółw** — Vow of the Wall + Iron Grip, tarcza z grawerunkiem *Cast on Block*, Bulwark.
   Prawie nie atakuje: blokuje, odbija, zaklęcie leci przy bloku, power raz na kilka tur z ładunkami.
2. **Krwawy showman** — Vow of Blood + Vow of Fury, sztylety z *Echo* na quick i *Showboat*, unikat Borrowed Banner.
   Gra na 20% HP, bukiety z trybun leczą, każde trafienie to podwójny tłum.
3. **Tchórz z włócznią** — Vow of the Coward, włócznia z *Momentum* na charge, Coward's Ring.
   Cofa się, leczy, potem szarża przez całą arenę.
4. **Ugotowany** — topór z wodą + ogniem, *Detonate* na power. Kilka tur nakładania, potem jeden wielki cios.
5. **Mnich hazardzista** — Vow of Poverty + Vow of the Gambler, bez zbroi, sam unik i krytyki ×3. Wygrywa albo ginie w 3 tury.
6. **Kowadło** — młot, *Execution* na power, *Chain*: trafienie w głowę ogłusza → gwarantowany krytyk → darmowy cios.

Każdy z nich powinien dać się złożyć w regionie 1–2 w wersji „słabej” i rozkręcić później.

## 4. Żeby walka sama w sobie była mniej nudna (niezależnie od buildów)
- **Zapowiedzi wroga**: AI czasem „telegrafuje” (podnosi młot nad głowę → następna tura power). Gracz ma powód do bloku/odskoku.
- **Rytm zamiast spamu**: powtórzenie tej samej akcji 3× pod rząd = −tłum i −10% obrażeń; różnorodność już jest w tłumie, wzmocnić ją.
- **Pozycja ma znaczenie**: przy barierze areny nie da się cofnąć, odrzut w barierę = ogłuszenie. Daje sens charge/wind.
- **Championi z buildami**: każdy champion to gotowy, nazwany build (ślub + grawerunki + unikat), który potem można zdobyć.
  Gracz uczy się systemu, przegrywając z nim.

## 5. Jak to wpiąć w kod (bez przebudowy całości)
- `SkillBonus` ma już `kind: 'rule'` — śluby to nowe reguły + nowy rodzaj „wada”.
- Nowy moduł `src/core/triggers.ts`: zdarzenia walki już są (`CombatEvent`: attack, move, status, block…);
  wyzwalacze subskrybują zdarzenia (`onHit`, `onCrit`, `onBlock`, `onMove`, `onTurnStart`, `onLowHealth`, `onKill`)
  i dopisują efekty. Grawerunki, śluby i unikaty to wtedy tylko dane w `src/data/`.
- Tagi akcji (`melee`, `quick`, `power`, `move`, `defence`, `spell`, `fire`…), żeby grawerunki i unikaty pytały o tag, a nie o konkretną akcję.
- Reakcje statusów: jedna tabela par w `status.ts`.
- Balans: symulator z `BALANS.md` puszcza każdy z buildów z sekcji 3 przeciw drabince ligi — żaden nie może mieć > 75% ani < 25% wygranych na swoim poziomie.
- Trainer: tani respec umiejętności i ślubów w regionie 1 (zachęca do eksperymentów), droższy później.

## 6. Proponowana kolejność
1. Tagi akcji + `triggers.ts` (fundament, bez nowej treści)
2. 4 śluby (Blood, Fury, Wall, Coward) + slot ślubu na kukiełce i u Trainera
3. Grawerunki: 6 sztuk, sloty na broni, UI przypinania do akcji
4. 3 reakcje statusów (Scalded, Shattered, Pinned)
5. 4 unikaty u championów regionu 1
6. Zapowiedzi wroga i bariera areny
7. Przerobić obecne 24 umiejętności: co drugą zamienić na małą regułę zamiast „+X”

---

## 7. Sprzęt z atrybutami (ustalone z Mateuszem 2026-11-28)

Decyzje: **łup z walk + towar dnia w sklepie**, **liczby + rzadkie reguły** (reguły tylko na Epic/Legendary),
**komplety z bonusem za 3 i 5 części**. Punkt wyjścia w kodzie: `rollLoot` / `RARITIES` / `AFFIXES` w `src/core/items.ts`
i `src/data/affixes.ts` już istnieją, ale gra ich nie używa — rozbudowujemy je zamiast pisać od nowa.

### 7.1 Skąd się biorą
- **Po wygranej**: szansa na łup 35% (zwykła walka), 100% od championa (min. Rare). Przedmiot z tieru, który postać
  może nosić (jak w `rollLoot`: najwyższy dostępny tier lub o jeden niżej). Pokazuje się na zwoju nagrody.
- **Sklep — towar dnia**: płatnerz i kowal mają co dzień (`calendar.ts`) jeden przedmiot Fine–Epic, losowany z dnia
  (ten sam seed = ten sam towar). Cena = cena bazowa × (1,5 Fine / 2,5 Rare / 4 Epic). Reszta półek bez zmian.
- Sprzedaż jak dotąd 30% ceny (z afiksami liczonej jak w sklepie). Kuźnia (+1…+10) i zaklinanie działają dalej na takim przedmiocie.

### 7.2 Rzadkość (jest już w `RARITIES`)
| rzadkość | szansa | afiksy | w tym reguła |
|---|---|---|---|
| Common | 65% | 0 | — |
| Fine | 23% | 1 | — |
| Rare | 9% | 2 | — |
| Epic | 2,5% | 3 | 1 z 3 może być regułą (50%) |
| Legendary | 0,5% | 3 + 1 reguła zawsze | 1 |

### 7.3 Afiksy liczbowe
Wartość rośnie z tierem przedmiotu: mnożnik `k` = 1 (tier 1–3), 2 (4–6), 3 (7–8), 4 (9–10). Atrybut bazowy postaci to 5,
więc +1…+4 jest odczuwalne, ale nie łamie gry. Na jednym przedmiocie afiksy się nie powtarzają.

| afiks (EN w grze) | daje | gdzie |
|---|---|---|
| **of the Bull** | +1×k Might | każdy |
| **of the Cat** | +1×k Agility | każdy |
| **of the Hawk** | +1×k Precision | każdy |
| **of the Tortoise** | +1×k Guard | zbroja, tarcza |
| **of the Ox** | +1×k Vitality | zbroja |
| **of the Mule** | +1×k Stamina | zbroja |
| **of the Herald** | +1×k Charm | hełm, zbroja |
| **of the Scribe** | +1×k Arcana | hełm, broń |
| **Keen** | +2×k % krytyka | broń, rękawice* |
| **Steady** | +3×k % bloku | tarcza, naramienniki |
| **Nimble** | +3×k uniku | buty, nagolenniki |
| **Hale** | +5×k max HP | zbroja, hełm |
| **Tireless** | +3×k max energii, +1 regeneracji energii | buty, zbroja |
| **Crowd-pleasing** | +3×k % przychylności tłumu z akcji | hełm, naramienniki |
| **Gilded** | +5×k % złota z walki | każdy |
| obecne: Jagged/Tempered (atak), Reinforced/Laminated (pancerz), Glued/of Mending (regeneracja), of Kindling/of Tearing (on-hit) | bez zmian | |

*rękawic jako slotu jeszcze nie ma — na razie pomijamy.

### 7.4 Afiksy-reguły (Epic/Legendary, max 1 na przedmiocie)
To z nich mają się rodzić dziwne buildy. Każda reguła to wyzwalacz w walce (`core/triggers.ts` z sekcji 5).

| reguła | efekt | slot |
|---|---|---|
| **Stunning Blows** | krytyk ogłusza na 1 turę | broń |
| **Third Time Lucky** | co trzecie trafienie z rzędu to krytyk | broń |
| **Butcher's Due** | dobicie / pokonanie leczy 25% max HP | broń |
| **Thirsty Edge** | 15% zadanych obrażeń wraca jako HP | broń |
| **Mending Guard** | udany blok leczy 4 HP | tarcza, naramienniki |
| **Spiked Rim** | blok oddaje napastnikowi 30% zablokowanych obrażeń | tarcza |
| **Last Stand** | poniżej 30% HP: +25% obrażeń | zbroja |
| **Coiled Spring** | krok w tył: następny cios +20% | buty, nagolenniki |
| **Featherstep** | skok nie kosztuje energii | buty |
| **Showboat** | prowokacja odnawia 4 energii | hełm |
| **Iron Skin** | pierwszy cios w każdej walce zadaje 0 | zbroja |
| **Sore Loser** | gdy dostajesz krytyk, wróg dostaje torn | zbroja, hełm |

### 7.5 Komplety (każdy z 10 zestawów dostaje charakter)
Liczy się, ile części tego samego tieru masz założonych (5 slotów). Bonus za 3 części + osobny za 5.
Dzięki temu słabszy komplet bywa lepszy niż mieszanka mocniejszych części, a łup z afiksami kusi, żeby komplet rozbić.

| tier / zestaw | 3 części | 5 części |
|---|---|---|
| 1 Beggar's Rags | +10% złota | tłum startuje od 15 („underdog”) |
| 2 Scrap Leather | +1 Agility | krok w przód/tył o 1 energii taniej |
| 3 Padded Linen | +8 max HP | regeneracja +1 HP na turę |
| 4 Studded Hide | +5 uniku | po uniku następny cios +15% |
| 5 Bronze Recruit | +1 Guard | blok +8% |
| 6 Iron Scale | +2 pancerza | odporność na torn 50% |
| 7 Chain Veteran | +3% krytyka | krytyk nakłada torn |
| 8 Legion Plate | +3 pancerza | nie da się cię odrzucić (knockback) |
| 9 Champion's Bronze | +5% tłumu (już jest w `BONUS`) | wysoki tłum (≥ 70) daje +10% obrażeń |
| 10 Gilded Legend | +3 Charm, +10% tłumu (już jest) | bukiety z trybun leczą podwójnie |

### 7.6 Jak to zapisać w kodzie
- Identyfikator przedmiotu niesie afiksy, tak jak kuźnia i zaklinanie niosą swoje: np. `armor5~rare~bull2.ox2`
  (baza ~ rzadkość ~ afiksy z wartością). Parser obok `readForgedItem`. Ekwipunek (`Inventory`) dalej trzyma stringi —
  zapisy gry się nie psują, stare przedmioty to po prostu Common.
- `deriveStats` dostaje sumę: atrybuty z afiksów dodawane do atrybutów, statystyki do statystyk, reguły jako lista do `Fighter`.
- UI: ramka w kolorze rzadkości (`frameColor` już jest), tooltip z afiksami, porównanie z założonym przedmiotem.
- Balans: symulator z `BALANS.md` puszcza drabinkę ligi z łupem włączonym; cel: Legendary to ~+20–25% siły, nie +100%.

### 7.7 Kolejność (każdy krok = osobne Issue, od razu merge do main)
1. ✅ Afiksy liczbowe + zapis w id + `deriveStats` (#339). Jeszcze bez: Crowd-pleasing, Gilded (przyjdą z łupem, krok 2), regeneracja i on-hit w walce (krok 6); świątynia leczy do max HP bez sprzętu
2. ✅ Łup po walce na zwoju nagrody + plecak + skup w sklepie ×rzadkość (#342). Na razie nie wypadają afiksy bez działania w walce (regeneracja, on-hit) i nie ma dwóch afiksów tego samego rodzaju na jednym przedmiocie
3. ✅ Ramka rzadkości, afiksy i porównanie z założonym na ekranie Gear, karty i opis sprzedawcy w zakładce Sell (#346). Przy okazji: założona zbroja trzyma afiksy w `SavedCharacter.armourLoot`
4. ✅ Bonusy kompletów 3/5 (#349): `data/sets.ts`, `core/sets.ts`; ekran Gear pokazuje komplet i co da następna część, porównanie mówi, czy przedmiot domknie albo rozbije komplet. Przeciwnicy też je dostają
5. ✅ Towar dnia u płatnerza i kowala (#353): zakładka „Today” w sklepie, `dailySpecial` w `core/shop.ts` (dzień z `story.day`, Fine 60% / Rare 30% / Epic 10%, cena ×1,5 / 2,5 / 4)
6. ✅ Afiksy-reguły (#356): 12 reguł z 7.4 w `data/affixes.ts` (`GEAR_RULES`), Epic 50% / Legendary zawsze; działają w `combat.ts` (`hasRule`, `gearAfterAttack`) bez osobnego `triggers.ts`. Wróciły regeneracja i on-hit
