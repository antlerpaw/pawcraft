[English](README.md) · **Polski**

# PawCraft

Wspólny framework klonów Minecrafta dla gier Antler & Paw.
Pisany ręcznie, zero zależności, zero kopiowanych assetów, tekstur
i kodu Minecrafta. Mechaniki według publicznych opisów wiki
podlinkowanych w angielskim README.

Demo i szablon na żywo: https://antlerpaw.github.io/pawcraft/

Gry pochodne:

- Bedwars: https://antlerpaw.github.io/bedwars/ (repo `antlerpaw/bedwars`)
- PawBlock (Skyblock): https://antlerpaw.github.io/skyblock/ (repo `antlerpaw/skyblock`)

Sens: jedna wspólna baza, dzięki której każda gra pochodna dostaje
prawdziwy inventory ze slotami, stackowanie, crafting i upuszczane
item entities zamiast presetowego ekwipunku, a nowa gra to głównie
świat plus zasady.

Strona główna projektu: https://antlerpaw.github.io/

## Szybki start: model vendoringu

GitHub Pages jest statyczny, więc gry nie importują z tego repo
w runtime. Każda gra vendoruje identyczne kopie plików frameworka:

- `pawcraft.js` - logika core, jeden moduł ES, przeglądarka i Node
- `pawcraft-ui.js` - helpery UI hotbara i inventory
- `pawcraft.css` - szary styl slotów z bevel (UI wstrzykuje fallback)

To repo jest kanoniczne. Kopie vendorowane muszą być bajt-identyczne.
Synchronizacja i kontrola z checkoutu, przy którym leżą klony gier:

```sh
node tools/sync-to-games.mjs           # dry run, wypisuje hashe
node tools/sync-to-games.mjs --write   # kopiuje do ../bedwars i ../skyblock
node tools/check-vendored.mjs          # fail, gdy kopia się rozjechała
```

Potem używasz:

```js
import { createInventory, addItem, dropSelected } from './pawcraft.js';
import { createHotbarUI, createInventoryUI } from './pawcraft-ui.js';

const inventory = createInventory(); // pusty, zero presetowego eq
addItem(inventory, 'log', 4);
```

Testy: `node --test pawcraft.test.mjs`

## Układ slotów

41 slotów: `0..8` hotbar, `9..35` główny inventory (27), `36..39`
armor (hełm, napierśnik, nogawice, buty), `40` offhand.
Stack to `{ id, count, tier? }`, pusty slot to `null`.
Wybrany slot hotbara to ręka. Pusty slot znaczy pięść.

## Co jest w środku

- Inventory 1:1: stacki 64/16/1, E/1-9/wheel, klik lewy/prawy,
  shift-klik, podwójny klik zbiera stack, Q/Ctrl+Q wyrzuca,
  shift-klik zakłada armor i tarczę, sloty armora przyjmują tylko
  pasujący element.
- Crafting 2x2 w inventory i 3x3 na stole, przepisy shaped
  (przesuwane i lustrzane) oraz shapeless, recipe book z wyszukiwaniem
  i ghostem, shift-klik na output craftuje do wyczerpania składników
  albo miejsca.
- Item entities: pickup delay 0,5 s (drop) / 2 s (wyrzut gracza),
  merge w promieniu 0,75 bloku, despawn po 300 s, pickup box
  1 blok poziomo i 1,5 pionowo.
- Container (skrzynia 27 / podwójna 54) i furnace (10 s na sztukę,
  węgiel = 8 sztuk) z ekranami UI: transfery shift-klikiem w obie
  strony, output pieca tylko do zabrania, miernik płomienia
  i strzałka gotowania. Skrzynie są podpięte w Skyblock (osobny
  magazyn każdej postawionej skrzyni) i Bedwars (skrzynia drużynowa
  i ender przy sklepikarzach własnej bazy, lokalnie na mecz).
- Durability: `useHeldItem` zużywa/łamie trzymany stack,
  `blockWithOffhand` blokuje tylko prawdziwą tarczą w offhandzie
  (pula 336, axe disable 5 s, złamana tarcza czyści offhand).
- Fizyka voxeli, raycast DDA, stawianie bloków, kopanie z etapami
  pękania, villagerowie z profesjami, tradingiem, gossipem i raidami
  (własne nazwy i ręcznie rysowany design, liczby faktyczne z wiki).

Pełna tabela API, źródła mechanik i checklisty są w angielskim
[README.md](README.md) oraz `docs/mechanics-checklist.md`.
Pełne 1:1 nie jest jeszcze deklarowane; luki są wypisane wprost.

## Nowa gra pochodna w 15 minut

1. Skopiuj `template/` do nowego repo. Ma pusty hotbar, inventory
   pod E, give/drop/pickup i crafting desek/patyków/stołu.
2. Zvendoruj `pawcraft.js`, `pawcraft-ui.js`, `pawcraft.css` obok
   swojego `index.html` i popraw ścieżki importów.
3. Zdefiniuj itemy (`defs` z `maxStack`, gdzie trzeba), ikony,
   nazwy i przepisy.
4. Zbuduj świat i zasady. Sklepy i loot rób przez `addItem`
   i sprawdzaj leftover: pełny inventory blokuje zakup, nigdy
   nie kasuje itemów.
5. Spawnuj dropy przez `createItemEntity`, tickuj i zbieraj co klatkę.
6. Włącz GitHub Pages, wypuść grę i trzymaj kopie vendorowane
   w synchronizacji przez `tools/check-vendored.mjs`.

## Zasady

- Tylko ręcznie pisany kod i grafiki proceduralne/ręczne.
  Zero grafiki generowanej przez AI.
- Zero kopiowanych assetów, tekstur, dźwięków i kodu Minecrafta.
  Tylko mechaniki, ze źródeł wiki z angielskiego README.
- Kopie vendorowane zostają identyczne z tym kanonicznym repo.
