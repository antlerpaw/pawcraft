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

## Nowości

- 2026-12-29: PawCraft 0.84.0, użycie item frame.
  itemFrameUse, createItemFrame, itemFrameBreak,
  itemFrameSignal i stałe ITEM_FRAME (wiki Item Frame,
  model Java): 8 patyków wokół skóry daje 1, stack 64;
  ramka plus glow ink sac daje glow item frame. Entity
  na dowolnej podpartej ścianie bloku, także podłodze
  i suficie. Utrata podparcia dropi ramkę i zawartość.
  Use wkłada jeden item, kolejne obracają go co 45 stopni
  w 8 pozycjach; mapa wizualnie obraca się o 90 stopni,
  wypełnia ramkę i pokazuje zielony znacznik. Comparator
  przez blok podparcia: pusta 0, pełna 1 do 8. Hit wyrzuca
  item, kolejny niszczy pustą ramkę; creative bez dropu.
  Eksplozja, ogień i lawa niszczą oba w tym modelu.
  Pick-block zwraca item. Glow wyświetla go jasno, bez
  obramowania i bez emisji światła; niewidoczność to flaga
  tylko z komend. Demo na stronie. Testy 215/215. Luki:
  rendering, dźwięki, mapa, podłączenie do świata, kopie
  w Bedwars i Skyblock czekają na sync, pełne 1:1 nie
  jest deklarowane.
- 2026-12-29: PawCraft 0.83.0, użycie armor stand.
  armorStandUse plus createArmorStand,
  armorStandBreak, armorStandSlotFor i stałe
  ARMOR_STAND (wiki Armor Stand, model Java):
  shaped 6 patyków plus 1 smooth stone slab,
  zwykły stone slab odrzucony, yield 1, stack
  16. Entity nie blok, 0.5 szeroki, 1.975
  wysoki, grawitacja, tłoki i woda go ruszają,
  kaktus nieszkodliwy. Facing snap do 8 kierunków.
  Java bez rąk domyślnie, ręce i pozy z komend;
  z rękami dowolny item w main hand. Use wearable
  zakłada i zamienia po slocie: głowy, carved
  pumpkin i bannery na head, elytra na chest,
  leggings, boots. Pusta ręka zdejmuje z celowanego
  slotu, dispenser zakłada tylko wearable, name
  tag zmienia nazwę, brak GUI. Pierwszy hit wobble,
  drugi szybki hit albo strzała łamie i dropi stand
  plus wszystko założone; eksplozja albo firework
  dropi tylko equipment. Demo na stronie PawCraft.
  Testy 214/214. Luki: 13 póz Bedrock, NBT komend
  poza flagą rąk, rendering, dźwięki, gry stawiające
  standy, vendored kopie w Bedwars i Skyblock dalej
  czekają na sync, pełne 1:1 nie jest deklarowane.
- 2026-12-29: PawCraft 0.82.0, użycie chest boat.
  chestBoatUse plus createChestBoat,
  chestBoatBreak, chestBoatItemId i stałe
  CHEST_BOAT (wiki Boat, model Java):
  shapeless 1 boat plus 1 chest daje 1 boat
  with chest z drewna boat, bamboo raft daje
  chest raft, mieści się w siatce 2x2. Stack
  1, szerokość 1.375, wysokość 0.5625,
  renewable, paliwo 60 s w furnace (30 s
  smoker albo blast furnace) do 6 itemów.
  Chest zajmuje drugie miejsce: 27 slotów jak
  pojedynczy chest i tylko 1 pasażer. Use
  wsiada, sneak-use z zewnątrz albo inventory
  podczas jazdy otwiera chest; otwarcie albo
  zniszczenie złości pobliskie pigliny.
  Hoppery nad, pod albo obok napełniają i
  opróżniają, jeden boat na 9 hopperach dzieli
  ładunek. Wiosłowanie, powierzchnie, tonięcie,
  lead, fall damage i zniszczenie przy damage
  ponad 40 jak zwykły boat. Zniszczenie dropi
  1 boat with chest plus całą zawartość,
  creative jeden hit bez dropu. Demo na
  stronie PawCraft. Testy 213/213. Braki:
  pętla fizyki świata, prądy, delfiny,
  dźwięki, loot tables, stawianie przez gry,
  vendored kopie w Bedwars i Skyblock nadal
  czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-29: PawCraft 0.81.0, użycie boat.
  boatUse plus createBoat, boatBreak, boatItemId
  i stałe BOAT (wiki Boat, model Java): 5
  pasujących Overworld planks w U daje 1 boat,
  bamboo raft, crimson i warped nie mogą.
  Stack 1, szerokość 1.375, wysokość 0.5625,
  renewable, paliwo 60 s w furnace (30 s smoker
  albo blast furnace) do 6 itemów. Mieści 2
  pasażerów, use wchodzi, sneak wychodzi, łuk
  patrzenia 210 stopni, brak głodu, fall damage
  zerowane. Moby węższe niż boat, nie aquatic
  ani ambient, wsiadają przy kolizji i nie mogą
  wyjść ani sterować; boat z graczem nie zbiera
  mobów. Lead działa tylko bez gracza. Ciąg
  0.04 bloku na tick kwadrat, wstecz jedna ósma,
  moment 1 stopień na tick kwadrat;
  slipperiness woda i powietrze 0.9, pod wodą
  0.45, ice 0.98, blue ice 0.989, ląd 0.6,
  prędkości woda 8, ice 40, blue ice około
  72.7, ląd 2 bloki na sekundę. Prąd w dół
  albo magma bubble column topi i wyrzuca,
  soul sand bubbles wypychają, pod wodą wszyscy
  wypadają, lily pady pękają. Bez health:
  damage plus 10 za HP, spada 1 na tick, ponad
  40 niszczy do itemu boat, creative jeden hit
  bez dropu. Demo na stronie PawCraft. Testy
  212/212. Braki: pętla fizyki świata, prądy,
  delfiny, dźwięki, loot tables, chest boat
  następny, stawianie przez gry, vendored kopie
  w Bedwars i Skyblock nadal czekają na sync,
  pełne 1:1 nie jest deklarowane.
- 2026-12-29: PawCraft 0.80.0, użycie spawner minecart.
  spawnerMinecartUse plus createSpawnerMinecart,
  spawnerMinecartBreak i stałe SPAWNER_MINECART
  (wiki Spawner Minecart, model Java): szerokość
  0.98, wysokość 0.7, 4 health. Nie da się
  craftować ani zdobyć jako item, nawet /give:
  tylko /summon albo zewnętrzne narzędzia.
  Stawiany na dowolnym rail, nie da się jechać.
  Spawner działa jak monster spawner na pozycji
  carta: aktywny tylko gdy gracz nie-spectator
  jest w RequiredPlayerRange (16), Delay liczy
  tylko w zasięgu, potem próbuje SpawnCount (4)
  spawnów w wolumenie 9x3x9 (SpawnRange 4). Przy
  MaxNearbyEntities (6) tego samego entity nic
  się nie spawnuje, a delay i tak się resetuje;
  bez ważnego miejsca próbuje co tick. Po
  spawnie delay resetuje się losowo do 200-799
  ticków; Delay -1 resetuje się po wejściu
  gracza w zasięg. Entity nie ustawia spawn egg,
  tylko komendy albo NBT; domyślnie pig.
  Zniszczenie dropi tylko 1 zwykły minecart,
  spawner ginie. Caller podaje dystans gracza,
  liczbę nearby i ważne miejsca; rng wstrzykiwalny.
  Demo na stronie PawCraft. Testy 211/211. Braki:
  pętla fizyki carta, zbocza, kolizje, szukanie
  pozycji spawnu, zasady światła, loot tables i
  stawianie cartów przez gry nie są modelowane,
  vendored kopie w Bedwars i Skyblock nadal
  czekają na sync, pełne 1:1 nie jest deklarowane.
- 2026-12-29: PawCraft 0.79.0, użycie command block minecart.
  commandBlockMinecartUse plus
  createCommandBlockMinecart,
  commandBlockMinecartBreak,
  commandBlockMinecartSignal i stałe
  COMMAND_BLOCK_MINECART (wiki Command Block
  Minecart, model Java): epic, stack 1,
  szerokość 0.98, wysokość 0.7, 4 health, nie
  odnawialny. Brak receptury, nawet minecart
  plus command block: tylko /give, /summon albo
  Operator Utilities przy włączonych cheatach.
  Stawiany na dowolnym rail, nie da się jechać.
  Wizualnie impulse, ale na zasilonym activator
  rail wykonuje komendę raz na 4 ticki gry na
  współrzędnych carta, aż zjedzie z raila;
  reszta ticków przechodzi między wywołaniami,
  niezasilony rail ją zeruje. Comparator przy
  detector rail czyta zapisany success count
  (sygnał najwyżej 15), aktualizowany tylko
  przy aktywacji. Modelowane są Command,
  LastOutput (zostaje też przy wyłączonym
  commandBlockOutput, ze znacznikiem czasu) i
  TrackOutput; edycja wymaga operatora.
  Zniszczenie dropi tylko 1 zwykły minecart,
  command block i komenda giną. Model nigdy nie
  wykonuje samej komendy: wynik podaje caller,
  jak host z własnym silnikiem komend. Demo na
  stronie PawCraft. Testy 210/210. Braki: pętla
  fizyki carta, zbocza, kolizje, język komend,
  GUI, loot tables i stawianie cartów przez gry
  nie są modelowane, vendored kopie w Bedwars i
  Skyblock nadal czekają na sync, pełne 1:1 nie
  jest deklarowane.
- 2026-12-29: PawCraft 0.78.0, użycie TNT minecart.
  tntMinecartUse plus createTntMinecart,
  tntMinecartBreak i stałe TNT_MINECART (wiki
  TNT Minecart, model Java): shapeless TNT plus
  minecart daje 1, stack 1, szerokość 0.98,
  wysokość 0.7, 4 health. Stawiany na dowolnym
  rail, nie da się jechać. Zasilony activator
  rail uzbraja go lontem 80 ticków (4 sekundy);
  ogień, lava, eksplozja albo zniszczenie w
  ruchu uzbrajają losowym opóźnieniem 0 do 39
  ticków. Natychmiastowa detonacja przy upadku
  ponad 3 bloki poza rail, szybkim zakręcie w
  solidny blok albo entity, wciśnięciu w blok
  albo entity z prędkością, albo płonącej
  strzale. Moc eksplozji to baza 4 plus losowy
  bonus do min(7.5, 1.5 razy prędkość), najwyżej
  11.5 przy prędkości 5 lub więcej; upadek
  używa dystansu przez 10, płonąca strzała
  prędkości strzały, activator i obrażenia
  prędkości poziomej. Detonacja z activator
  rail nie niszczy rail ani podpory. Zwykłe
  rozbicie dropi 1 TNT minecart, uzbrojony albo
  zdetonowany nie dropi nic. Odbija się od
  innych minecartów i nie łączy się z furnace
  minecart. Losowy lont i bonus przyjmują
  wstrzykiwalny rng. Demo na stronie PawCraft.
  Testy 209/209. Luki: fizyka cartów, zbocza,
  kształty kolizji, sama eksplozja i obrażenia
  bloków, loot tables i gry stawiające carty nie
  są modelowane, kopie vendored w Bedwars i
  Skyblock dalej czekają na sync, pełne 1:1 nie
  jest deklarowane.
- 2026-12-29: PawCraft 0.77.0, użycie hopper minecart.
  hopperMinecartUse plus createHopperMinecart,
  hopperMinecartBreak, hopperMinecartSignal i
  stałe HOPPER_MINECART (wiki Hopper Minecart,
  model Java): shapeless hopper plus minecart
  daje 1, stack 1, szerokość 0.98, wysokość
  0.7, 4 health. Stawiany na dowolnym rail,
  nie da się jechać, użycie otwiera 5 slotów
  jak hopper. Domyślnie włączony: zbiera
  upuszczone itemy, nad którymi przejeżdża lub
  obok (pickup box 1 blok poziomo, 1.5
  pionowo, pickup delay szanowany, ile się
  zmieści) i ciągnie 1 item na game tick z
  kontenera nad sobą, bez 8 tick cooldownu
  hoppera. Zasilony activator rail wyłącza go,
  aż niezasilony włączy z powrotem; wyłączony
  nie zbiera ani nie ciągnie, ale droppery
  dalej wstawiają, a hopper pod spodem dalej
  wyciąga. Comparator 0 pusty, inaczej 1 plus
  14 razy średnie zapełnienie 5 slotów, load
  drag jak chest minecart, rozbicie dropi 1
  hopper minecart plus zawartość. Demo na
  stronie PawCraft. Testy 208/208. Luki: fizyka
  cartów, zbocza, kolizje, zbieranie przez
  bloki nad sobą, loot tables i gry stawiające
  carty nie są modelowane, kopie w Bedwars i
  Skyblock czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-29: PawCraft 0.76.0, użycie furnace minecart.
  furnaceMinecartUse plus createFurnaceMinecart,
  furnaceMinecartBreak i stałe FURNACE_MINECART
  (wiki Minecart with Furnace, model Java):
  shapeless furnace plus minecart daje 1,
  stack 1, szerokość 0.98, wysokość 0.7, 4
  health, dropi 1 furnace minecart. Stawiany
  na dowolnym rail, nie da się jechać, brak
  GUI. Paliwo tylko coal albo charcoal, coal
  block i blaze rod odrzucane, zużywane od
  razu, ruch w klikniętym kierunku. Każde
  paliwo dodaje 3600 ticków (180 sekund),
  limit 32767 ticków. Prędkość stała 4 bloki
  na sekundę, 720 bloków na paliwo, nigdy
  szybciej z górki ani na powered rail,
  nigdy wolniej pod górkę ani ciągnąc carty;
  ciągnięcie maks. 4 carty. Demo na stronie
  PawCraft. Testy 207/207. Luki: fizyka
  cartów, zbocza, kolizje, łączenie pociągów
  i gry stawiające carty nie są modelowane,
  kopie w Bedwars i Skyblock czekają na sync,
  pełne 1:1 nie jest deklarowane.
- 2026-12-29: PawCraft 0.75.0, użycie chest minecart.
  chestMinecartUse plus createChestMinecart,
  chestMinecartBreak, chestMinecartSignal i
  stałe CHEST_MINECART (wiki Chest Minecart,
  model Java): shapeless chest plus minecart
  daje 1, stack 1, szerokość 0.98, wysokość
  0.7, 4 health. Stawiany na dowolnym rail,
  nie da się jechać, użycie otwiera 27
  slotów jak pojedynczy chest, nawet pod
  solid blokiem. Hopper pod spodem wyciąga
  1 item, dropper wstawia, comparator przez
  detector rail czyta pełność 0 pusty albo
  1 plus floor(14 razy średnia pełność),
  ładunek zwiększa utratę pędu. Rozbicie
  dropi 1 chest minecart plus zawartość.
  Demo na stronie PawCraft. Testy 206/206.
  Luki: fizyka cartów, zbocza, kolizje, loot
  tables i gry stawiające carty nie są
  modelowane, kopie w Bedwars i Skyblock
  czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-29: PawCraft 0.74.0, użycie minecart.
  minecartUse plus createMinecart,
  minecartBreak i stałe MINECART (wiki
  Minecart, model Java): crafting z 5 iron
  ingot w U, daje 1, stack 1, szerokość
  0.98, wysokość 0.7, dropi 1 minecart.
  Stawiany tylko na rail, jeden pasażer,
  max 8 bloków na sekundę na oś. Jeden hit
  pickaxe, sword albo axe dropi, cactus i
  strzały niszczą do dropu. Warianty chest,
  furnace, hopper i TNT z minecart plus
  blok, nie da się jechać. Demo na stronie
  PawCraft. Testy 205/205. Luki: fizyka
  cartów, zbocza, kolizje, dispenser w
  świecie i gry stawiające carty nie są
  modelowane, vendored kopie w Bedwars i
  Skyblock dalej czekają na sync, pełne
  1:1 nie jest twierdzone.
- 2026-12-28: PawCraft 0.73.0, użycie rail.
  railUse plus createRail, railBreak,
  railCurved i stałe RAIL (wiki Rail, model
  Java): crafting z 6 iron ingot i 1 stick,
  daje 16, hardness 0.7, blast resistance
  0.7, stack 64, pickaxe poprawny ale każde
  narzędzie dropi. Tylko na górze pełnego
  bloku, prosta, skośna albo zakręt, tylko
  zwykła rail ma zakręty. Cart przejeżdża,
  tarcie go zwalnia, pusty bardziej. Krucha:
  utrata supportu, piston i woda dropią,
  lava niszczy. Demo na stronie PawCraft.
  Testy 204/204. Luki: auto łączenie szyn,
  fizyka cartów, wiring, świat i gry
  stawiające szyny nie są modelowane,
  vendored kopie w Bedwars i Skyblock dalej
  czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.72.0, użycie activator rail.
  activatorRailUse plus createActivatorRail,
  activatorRailBreak, activatorRailActive i
  stałe ACTIVATOR_RAIL (wiki Activator Rail,
  model Java): crafting z 6 iron ingot, 2
  stick i 1 redstone torch, daje 6, hardness
  0.7, blast resistance 0.7, stack 64,
  pickaxe poprawny ale każde narzędzie i ręka
  dropią. Tylko na górze pełnego bloku,
  prosta albo skośna, nigdy zakręt. Moc
  propaguje przez połączone activator rail do
  8 od źródła. Aktywna wyrzuca pasażerów,
  uzbraja TNT minecart z lontem 4 sekundy,
  wyłącza hopper minecart aż nieaktywna szyna
  go włączy, odpala command block minecart
  co 4 game ticki. Nieaktywna tylko włącza
  hopper minecart. Krucha: utrata supportu,
  piston i woda dropią, lava niszczy bez
  dropu. Demo na stronie PawCraft. Testy
  203/203. Luki: łączenie szyn, fizyka
  cartów, eksplozja, wiring, świat i gry
  stawiające szyny nie są tu modelowane,
  vendored kopie w Bedwars i Skyblock dalej
  czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.71.0, użycie detector rail.
  detectorRailUse plus createDetectorRail,
  detectorRailBreak, detectorRailSignal,
  detectorRailComparator i stałe DETECTOR_RAIL
  (wiki Detector Rail, model Java): crafting
  z 6 iron ingot, 1 stone pressure plate i
  1 redstone dust, daje 6, hardness 0.7,
  blast resistance 0.7, stack 64, pickaxe
  poprawny ale każde narzędzie i ręka dropią.
  Tylko na górze pełnego bloku, prosta albo
  skośna, nigdy zakręt. Minecart na niej daje
  sygnał 15 do sąsiadów i zasila sąsiednie
  powered i activator rails; bez carta 0.
  Comparator czyta cart-kontener: 0 pusty,
  inaczej 1 plus 14 razy wypełnienie.
  Support loss, piston i woda dropią, lava
  niszczy bez dropu. Demo na stronie PawCraft.
  Testy 202/202. Braki: łączenie rail, fizyka
  carta, wiring, świat i gry stawiające rail
  nie są tu modelowane, vendor sync owed,
  1:1 NIE.
- 2026-12-28: PawCraft 0.70.0, użycie powered rail.
  poweredRailUse plus createPoweredRail,
  poweredRailBreak, poweredRailActive i stałe
  POWERED_RAIL (wiki Powered Rail, model
  Java): crafting z 6 gold ingot, 1 sticka i
  1 redstone dust, daje 6, hardness 0.7,
  blast resistance 0.7, stack 64, pickaxe
  poprawny ale każde narzędzie i ręka dropią.
  Tylko na górze pełnego bloku, prosta albo
  skośna, nigdy zakręt. Zasilanie propaguje
  przez połączone powered rails do 8 od
  źródła, jedno źródło świeci do 17 w linii.
  Aktywna przyspiesza jadący minecart o 0.06
  na tick do 8 bloków na sekundę i startuje
  stojący od bloku naprzeciw; nieaktywna
  hamuje do stopu. Support loss, piston i
  woda dropią, lava niszczy bez dropu.
  Demo na stronie PawCraft. Testy 201/201.
  Braki: łączenie rail, fizyka carta,
  wiring, świat i gry stawiające rail nie są
  tu modelowane, vendor sync owed, 1:1 NIE.
- 2026-12-28: PawCraft 0.69.0, użycie tripwire hook.
  tripwireHookUse plus createTripwireHook,
  tickTripwireHook, tripwireHookBreak,
  tripwireHookSignal i stałe TRIPWIRE_HOOK
  (wiki Tripwire Hook, model Java): crafting
  z 1 iron ingot nad 1 stickiem nad 1 dowolną
  deską, daje 2, hardness 0, blast
  resistance 0, stack 64, instant break
  dowolnym narzędziem albo ręką. Z boku
  bloku, poziomy facing, support wymagany.
  Dwa hooki naprzeciw siebie na tym samym
  poziomie połączone prostą linią 1 do 40
  string uzbrajają obwód; gdy entity dotyka
  stringa oba hooki emitują 15, mocno
  zasilając bloki przyczepienia, sygnał
  znika gdy string jest czysty. Zerwanie
  stringa bez shears aktywuje hooki na 10
  game ticków, shears tną po cichu. Kruchy:
  utrata supportu, piston push/pull i woda
  upuszczają go, lava niszczy bez dropu,
  break dropi siebie. Demo na stronie
  PawCraft. Testy 200/200. Uczciwe braki:
  wiring, world placement i stawianie w
  grach nie są tu modelowane, vendored kopie
  w Bedwars i Skyblock dalej czekają na
  sync, pełne 1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.68.0, użycie redstone torch.
  redstoneTorchUse plus createRedstoneTorch,
  tickRedstoneTorch, redstoneTorchUpdate,
  redstoneTorchBreak, redstoneTorchSignal i
  stałe REDSTONE_TORCH (wiki Redstone Torch,
  model Java): crafting z 1 redstone dust nad
  1 stickiem, daje 1, hardness 0, blast
  resistance 0, stack 64, światło 7 zapalony
  i 0 zgaszony albo wypalony. Na górze bloku
  albo z boku, nigdy od spodu ani na suficie,
  support wymagany. Zapalony emituje 15,
  mocno blok nad sobą, słabo sąsiadów oprócz
  bloku przyczepienia. Zasilenie bloku
  przyczepienia gasi go po 1 redstone ticku
  (2 game ticki), zdjęcie zasilenia zapala
  z powrotem po tym samym delayu, trzymane
  wejście nie przełącza ponownie. Ponad 8
  przełączeń w 60 game ticków wypala go z
  fizz i dymem, wejście ignorowane aż block
  update zapali go przy niezasilonym bloku
  przyczepienia i wyczyści historię
  przełączeń. Kruchy: utrata supportu, piston
  push/pull i woda upuszczają go, lava
  niszczy bez dropu, break dropi siebie.
  Demo na stronie PawCraft. Testy 199/199.
  Uczciwe braki: wiring, world placement i
  stawianie w grach nie są tu modelowane,
  vendored kopie w Bedwars i Skyblock dalej
  czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.67.0, użycie pressure plate.
  pressurePlateUse plus createPressurePlate,
  tickPressurePlate, pressurePlateBreak,
  pressurePlateSignal i stałe PRESSURE_PLATE
  (wiki Pressure Plate, model Java): crafting
  z 2 tego samego materiału obok siebie (planki,
  stone, polished blackstone, gold ingot dla
  light weighted, iron ingot dla heavy
  weighted), hardness 0.5, blast resistance 0.5,
  stack 64, tylko na supporcie pod spodem.
  Non-solid, wysokość 1/16 nieaktywna i 1/32
  aktywna. Stone wykrywa tylko graczy, moby i
  armor standy; wooden i weighted wszystkie
  entity oprócz snowballi, spectatorów i
  markerów. Stone i wooden emitują 15, light
  weighted liczbę entity max 15, heavy weighted
  ceil(count/10) max 15, słabo sąsiadów, mocno
  blok pod spodem. Po odejściu ostatniego entity
  zwalnia po 20 game tickach, weighted po 10.
  Woda i lava go nie niszczą. Kruchy: piston
  push/pull i utrata supportu upuszczają go,
  break dropi siebie. Demo na stronie PawCraft.
  Testy 198/198. Uczciwe braki: wiring, world
  placement i stawianie w grach nie są tu
  modelowane, vendored kopie w Bedwars i
  Skyblock dalej czekają na sync, pełne 1:1
  nie jest deklarowane.
- 2026-12-28: PawCraft 0.66.0, użycie button.
  buttonUse oraz createButton, tickButton,
  buttonBreak, buttonSignal i stałe BUTTON (wiki
  Button, model Java): stone z 1 stone, wooden
  z 1 plank, polished blackstone z 1 polished
  blackstone, hardness 0.5, blast resistance 0.5,
  stack 64, przyczepia się do podłogi, ściany
  albo sufitu z poziomym kierunkiem i potrzebuje
  tego supportu. Prawy klik wciska: sygnał 15,
  mocno zasilając przyczepiony blok i słabo
  pozostałe sąsiednie, sam zwalnia po 10 game
  tick dla stone albo 15 dla wooden. Ponowne
  wciśnięcie w trakcie nic nie robi i nie
  przedłuża impulsu. Strzała albo trident wbite
  w wooden trzymają go wciśniętym aż znikną,
  stone ignoruje pociski, sneak-stawianie nie
  wciska. Wciśnięcie i zwolnienie to block update
  widziane przez observer. Kruchy: piston push
  albo pull dropi go zamiast ruszać, utrata
  supportu też go dropi, zniszczenie dropi
  siebie. Demo na stronie PawCraft. Testy
  197/197. Uczciwe braki: okablowanie redstone,
  stawianie w świecie i gry stawiające buttony
  nie są tu modelowane, vendored kopie w Bedwars
  i Skyblock nadal wymagają synchronizacji,
  pełne 1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.65.0, użycie lever.
  leverUse oraz createLever, leverBreak,
  leverSignal i stałe LEVER (wiki Lever, model
  Java): craftowany z 1 stick nad 1 cobblestone,
  hardness 0.5, blast resistance 0.5, każde
  narzędzie albo ręka kopie go i dropi siebie,
  stack 64, przyczepia się do podłogi, ściany
  albo sufitu z poziomym kierunkiem i potrzebuje
  tego bloku supportu. Prawy klik przełącza od
  razu, bez delay, i zostaje aż do kolejnego
  przełączenia: włączony emituje sygnał 15,
  wyłączony 0, mocno zasilając przyczepiony blok
  i słabo pozostałe sąsiednie bloki.
  Przełączenie to block update widziany przez
  observer, pociski go nie przełączają i
  sneak-stawianie też nie. Kruchy: piston push
  albo pull dropi go zamiast ruszać, a utrata
  supportu też go dropi, zniszczenie dropi
  siebie. Demo na stronie PawCraft. Testy
  196/196. Uczciwe braki: okablowanie redstone,
  stawianie w świecie i gry stawiające levery nie
  są tu modelowane, vendored kopie w Bedwars i
  Skyblock nadal wymagają synchronizacji, pełne
  1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.64.0, użycie redstone comparator.
  comparatorPower oraz createComparator,
  tickComparator, comparatorBreak, comparatorUse,
  comparatorSignal, comparatorOutputFor i stałe
  COMPARATOR (wiki Redstone Comparator, model
  Java): craftowany z 3 redstone torch, 1 nether
  quartz i 3 stone, hardness 0, blast resistance 0,
  pickaxe kopie go i dropi siebie, stack 64,
  patrzy w jeden z 4 poziomych kierunków i
  potrzebuje solidnego bloku pod sobą jako
  supportu. Model z wejściem wywołującego: sygnał
  z tyłu (albo sygnał kontenera z tyłu) i sygnały
  z boków, silniejszy bok wygrywa. Tryb compare
  emituje siłę tyłu gdy tył jest co najmniej jak
  bok, inaczej 0; tryb subtract emituje tył minus
  bok z podłogą 0; prawy klik przełącza tryb.
  Emituje tylko przód, a siła jest zachowana,
  nigdy odświeżana do 15. Zmiany wyjścia czekają
  1 redstone tick (2 game ticki). Kruchy: piston
  push albo pull dropi go zamiast ruszać, a utrata
  supportu pod spodem też go dropi, zniszczenie
  dropi siebie. Demo na stronie PawCraft. Testy
  195/195. Uczciwe braki: okablowanie redstone,
  stawianie w świecie, samo czytanie kontenera i
  gry stawiające comparatory nie są tu modelowane,
  vendored kopie w Bedwars i Skyblock nadal
  wymagają synchronizacji, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.63.0, użycie redstone repeater.
  repeaterPower oraz createRepeater, tickRepeater,
  repeaterBreak, repeaterUse, repeaterSignal i stałe
  REPEATER (wiki Redstone Repeater, model Java):
  craftowany z 3 stone, 2 redstone torch i
  1 redstone dust, hardness 0, blast resistance 0,
  pickaxe kopie go i dropi siebie, stack 64, patrzy
  w jeden z 4 poziomych kierunków i potrzebuje
  solidnego bloku pod sobą jako supportu. Model
  diody z wejściem wywołującego: emituje tylko
  przód, odświeżony do pełnej siły 15 niezależnie
  od słabości wejścia z tyłu, a moc z boków albo
  z przodu jest blokowana i nigdy go nie włącza.
  Delay to 1 do 4 redstone ticków (2 do 8 game
  ticków), prawy klik cykluje 1, 2, 3, 4, 1,
  włączenie i wyłączenie czekają delay, a impuls
  wejściowy krótszy niż delay jest przedłużany tak,
  że wyjście włącza się po delayu i zostaje
  włączone przez pełny delay. Locking: zasilony
  repeater albo comparator skierowany w bok blokuje
  bieżący stan wyjścia i czyści oczekującą zmianę,
  zmiany wejścia przy locku są ignorowane, a
  odblokowanie odczytuje bieżące wejście i planuje
  zmianę po delayu. Kruchy: piston push albo pull
  dropi go zamiast ruszać, a utrata supportu pod
  spodem też go dropi, zniszczenie dropi siebie.
  Demo na stronie PawCraft. Testy 194/194. Uczciwe
  braki: okablowanie redstone, stawianie w świecie
  i gry stawiające repeatery nie są tu modelowane
  (świat redstone okablowuje repeatery w komórkach),
  vendored kopie w Bedwars i Skyblock nadal
  wymagają synchronizacji, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.62.0, użycie piston.
  pistonPower oraz createPiston, tickPiston,
  pistonBreak i stałe PISTON (wiki Piston, model
  Java): craftowany z 3 planks, 4 cobblestone,
  1 iron ingot i 1 redstone dust, slimeball robi
  wariant sticky, hardness 1.5, blast resistance
  1.5, pickaxe kopie i dropi go, stack 64, patrzy
  w 6 kierunków. Model liniowy z wejściem
  wywołującego: rosnące zbocze wysuwa i pcha linię
  bloków przed sobą o jeden blok, maksymalnie
  12 ruchomych bloków, kruche bloki łamią się
  zamiast ruszać i nie liczą się do limitu,
  nieruchomy blok (obsidian, bedrock, wysunięty
  piston, posiadacze block entity) albo 13 ruchomy
  blok zatrzymuje wysunięcie bez ruchu czegokolwiek.
  Utrata mocy cofa; sticky ciągnie jeden ciągalny
  blok za głowicą z powrotem, zwykły nie ciągnie
  nic, glazed terracotta i zgłoszony przez
  wywołującego 1 tickowy krótki impuls zostają.
  Quasi-connectivity liczy moc z góry tylko
  z block update, a block update przy zasilaniu
  ponawia nieudane wysunięcie. Zniszczenie bazy
  albo wysuniętej głowicy dropi piston, narzędzie
  inne niż pickaxe nie dropi nic, inny piston rusza
  cofnięty piston, ale nigdy wysunięty. Demo na
  stronie PawCraft. Testy 193/193. Uczciwe braki:
  wysunięcie jest natychmiastowe w tym modelu,
  2 tickowa animacja moving_piston, entity,
  struktury slime i honey w tym modelu liniowym,
  okablowanie redstone, stawianie w świecie i gry
  stawiające pistony nie są tu modelowane (struktury
  pokrywa pistonStructure świata redstone), vendored
  kopie w Bedwars i Skyblock nadal wymagają
  synchronizacji, pełne 1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.61.0, użycie redstone lamp.
  redstoneLampPower oraz createRedstoneLamp,
  tickRedstoneLamp, redstoneLampBreak,
  redstoneLampLight, redstoneLampSignal i stałe
  REDSTONE_LAMP (wiki Redstone Lamp, model Java):
  craftowana z 4 redstone dust w plus wokół
  1 glowstone, hardness 0.3, blast resistance 0.3,
  dowolne narzędzie albo ręka dropi ją, stack 64,
  solidny nieprzezroczysty blok przewodzący moc.
  Dowolny sygnał 1 do 15 zapala ją od razu na
  pełne światło bloku 15, nigdy słabiej, a dust
  skierowany od niej jej nie aktywuje. Utrata mocy
  trzyma ją zapaloną przez 2 redstone ticki
  (4 ticki gry, 0.2 s), zanim zgaśnie; ponowne
  zasilenie w tym oknie anuluje wyłączenie. Piston
  może ją pchać i ciągnąć, comparator nic nie
  czyta, zniszczenie dropi ją. Demo na stronie
  PawCraft. Testy 192/192. Uczciwe braki: redstone
  i świat to wejścia wywołującego, gry nie stawiają
  jeszcze lamp, vendored kopie w Bedwars i Skyblock
  nadal wymagają synchronizacji, pełne 1:1 nie
  jest deklarowane.
- 2026-12-28: PawCraft 0.60.0, użycie observer.
  observerDetect oraz createObserver, tickObserver,
  observerMove, observerBreak, observerSignal i
  stałe OBSERVER (wiki Observer, model Java):
  craftowany z 6 cobblestone, 2 redstone dust i
  1 nether quartz, hardness 3.5, blast resistance
  3.5, pickaxe najszybszy, stack 64. Twarz patrzy
  na blok przed sobą w każdym z 6 kierunków, także
  w górę i w dół, a tył to wyjście: zmiana z przodu
  daje impuls o pełnej sile 15 po opóźnieniu
  1 redstone ticka (2 ticki gry), trwający
  1 redstone tick (2 ticki gry). Zmiany w trakcie
  oczekiwania i impulsu są ignorowane. Piston może
  go pchać i ciągnąć, inaczej niż hopper, a
  przesunięcie wyzwala detekcję jak zmiana
  z przodu. Comparator nic nie czyta. Zniszczenie
  dropi go. Demo na stronie PawCraft. Testy
  191/191. Uczciwe braki: redstone i świat to
  wejścia wywołującego, gry nie stawiają jeszcze
  observerów, vendored kopie w Bedwars i Skyblock
  dalej czekają na sync, pełne 1:1 nie jest
  deklarowane.
- 2026-12-28: PawCraft 0.59.0, użycie hopper.
  tickHopper oraz createHopper, hopperInsert,
  hopperPush, hopperPull, hopperPickup, hopperBreak,
  hopperSignal i stałe HOPPER (wiki Hopper, model
  Java): craftowany z 5 iron ingot wokół 1 chest,
  hardness 3, blast resistance 4.8, pickaxe najszybszy,
  stack 64, piston nie pcha i nie ciągnie. Pięć
  slotów, wyjście w dół albo w bok, nigdy w górę. Co
  8 ticków gry (0.4 s, 2.5 itemu na sekundę)
  odblokowany hopper pcha jeden item z pierwszego
  niepustego slotu do kontenera przed sobą i ciągnie
  jeden item z pierwszego niepustego slotu nad sobą,
  który się mieści, oraz zbiera item entities leżące
  na górze, tyle stacka ile się mieści. Sygnał
  redstone blokuje go: bez push, pull i pickup gdy
  zasilany, choć inni mogą dalej wkładać do niego.
  Comparator czyta zapełnienie jak chest na 5 slotach.
  Zniszczenie dropi go i wysypuje zawartość. Demo na
  stronie PawCraft. Testy 190/190. Uczciwe braki:
  kontenery, item entities i redstone to wejścia
  wywołującego, brak wiring świata i pistona, gry nie
  stawiają jeszcze hopperów, vendored kopie w Bedwars
  i Skyblock dalej czekają na sync, pełne 1:1 nie
  jest deklarowane.
- 2026-12-28: PawCraft 0.58.0, użycie dropper.
  dropperPulse oraz createDropper, dropperInsert,
  tickDropper, dropperFire, dropperBreak,
  dropperSignal i stałe DROPPER (wiki Dropper, model
  Java): craftowany z 7 cobblestone i 1 redstone
  dust, bez bow inaczej niż dispenser, hardness 3.5,
  blast resistance 3.5, pickaxe najszybszy, stack 64,
  piston nie pcha i nie ciągnie. Dziewięć slotów;
  rosnące zbocze redstone planuje jedną aktywację po
  4 tickach gry, trzymany sygnał nie powtarza, losowy
  niepusty slot i dokładnie jeden item wychodzi bez
  zachowań specjalnych: strzały, TNT, wiadra, armor
  i spawn egg po prostu wypadają z przodu albo idą
  do kontenera z przodu, skierowany w górę zasila
  windy itemów, pusty tylko klika. Hopper wkłada i
  wyjmuje, comparator czyta zapełnienie jak chest.
  Zniszczenie dropi go i wysypuje zawartość.
- 2026-12-28: PawCraft 0.57.0, użycie dispenser.
  dispenserPulse oraz createDispenser, dispenserInsert,
  tickDispenser, dispenserFire, dispenserBreak,
  dispenserSignal, dispenserBehavior i stałe DISPENSER
  (wiki Dispenser, model Java): craftowany z 7
  cobblestone, 1 bow i 1 redstone dust, hardness 3.5,
  blast resistance 3.5, pickaxe najszybszy, stack 64,
  piston nie pcha i nie ciągnie. Dziewięć slotów;
  rosnące zbocze redstone planuje jedną aktywację po
  4 tickach gry, trzymany sygnał nie powtarza, losowy
  niepusty slot, jeden item użyty: strzały, fire charge
  i wind charge strzelane, snowball, egg, splash i
  lingering potion oraz experience bottle rzucane, TNT
  podpalane, wiadra płynów stawiają płyn i zostawiają
  puste wiadro, puste wiadro zbiera płyn z przodu, bone
  meal nawozi, flint and steel podpala i shears strzyże
  zostając w środku, armor i głowy zakładane, boat i
  minecart stawiane jako entity, shulker box jako blok,
  spawn egg spawnuje, reszta wypada z przodu albo do
  kontenera z przodu, pusty tylko klika. Hopper wkłada
  i wyjmuje jak chest, comparator czyta zapełnienie jak
  chest. Break dropuje i wysypuje zawartość. Demo na
  stronie, testy 188/188.
- 2026-12-28: PawCraft 0.56.0, użycie crafter.
  crafterPulse oraz createCrafter, crafterToggleSlot,
  crafterInsert, tickCrafter, crafterBreak,
  crafterSignal i stałe CRAFTER (wiki Crafter, model
  Java): craftowany z 5 iron ingot, 1 crafting table,
  2 redstone dust i 1 dropper, hardness 1.5, blast
  resistance 3.5, pickaxe najszybszy, stack 64, piston
  go nie pcha ani nie ciągnie. 9 slotów w siatce 3x3;
  pusty slot przełącza się na wyłączony, wyłączone
  sloty nic nie trzymają, hopper i dropper nie mogą do
  nich wkładać i liczą się jako puste dla shaped
  recipes. Rosnące zbocze redstone craftuje raz,
  trzymany sygnał nigdy nie powtarza, z każdego
  zajętego slotu schodzi 1 item, wynik jest wyrzucany
  z przodu albo do kontenera przed nim, remainders też
  są wyrzucane, brak recipe nic nie zużywa, potem
  cooldown 4 ticki gry pozwala na maks. 5 craftów na
  sekundę. Wkładane itemy najpierw zapełniają puste
  włączone sloty w kolejności, potem najmniejszy
  pasujący stack. Comparator czyta zajęte plus
  wyłączone sloty, 0 do 9, rozmiar stacka bez
  znaczenia. Rozbicie dropi crafter i wysypuje
  zawartość. Demo na żywo na stronie PawCraft. Testy
  187/187. Uczciwe braki: recipes, kontener z przodu i
  redstone są danymi od wywołującego, brak wpięcia w
  świat, piston i hopper, gry jeszcze nie stawiają
  crafter, kopie vendored w Bedwars i Skyblock dalej
  wymagają sync, pełne 1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.55.0, użycie shulker box.
  shulkerBoxUse oraz createShulkerBox,
  shulkerBoxInsert, shulkerBoxTake, shulkerBoxBreak,
  shulkerBoxSignal, shulkerBoxDye, shulkerBoxWash,
  shulkerBoxId i stałe SHULKER_BOX (wiki Shulker
  Box, model Java): craftowany z 2 shulker shell
  wokół 1 chest, hardness 2, blast resistance 6,
  stack 1, nie świeci, piston go nie pcha ani nie
  ciągnie. 27 slotów jest zapisanych w bloku:
  rozbity dropi siebie jako jeden item z całą
  zawartością, a postawienie tego itemu przywraca
  zawartość, nic się nie wysypuje. Shulker box nie
  może wejść do innego shulker box. Otwiera się
  tylko z wolnym miejscem nad sobą, solidny blok
  nad nim blokuje pokrywę. Barwienie dowolnym z 16
  barwników zmienia kolor i zachowuje zawartość,
  mycie w cauldron usuwa kolor. Comparator czyta
  zapełnienie jak chest, a hopper może wkładać i
  wyjmować. Demo na żywo na stronie PawCraft.
  Testy 186/186. Uczciwe braki: miejsce nad pokrywą,
  barwnik i cauldron są danymi od wywołującego,
  brak wpięcia w świat, piston i hopper, gry
  jeszcze nie stawiają shulker box, kopie vendored
  w Bedwars i Skyblock dalej wymagają sync, pełne
  1:1 nie jest deklarowane.
- 2026-12-28: PawCraft 0.54.0, użycie ender chest.
  enderChestUse oraz createEnderChest,
  createEnderChestStore, enderChestInsert,
  enderChestTake, enderChestBreak, enderChestSignal
  i stałe ENDER_CHEST (wiki Ender Chest, model
  Java): craftowany z 8 obsidian wokół 1 eye of
  ender, hardness 22.5, blast resistance 600,
  pickaxe wymagany do kopania, stack 64, świeci
  światłem 7, piston go nie pcha ani nie ciągnie.
  Kopany pickaxe dropi 8 obsidian, pickaxe z Silk
  Touch dropi siebie, bez pickaxe nie dropi nic.
  27 slotów należy do gracza, nie do bloku: każdy
  ender chest w każdym wymiarze otwiera to samo
  inventory gracza, inny gracz widzi własne, a
  zawartość przeżywa rozbicie i nigdy się nie
  wysypuje. Inaczej niż zwykły chest otwiera się
  nawet z solidnym nieprzezroczystym blokiem nad
  sobą albo kotem na górze. Brak sygnału
  comparator, comparator czyta 0, a hopper nie
  może wkładać ani wyjmować. Demo na żywo na
  stronie PawCraft. Testy 185/185. Uczciwe braki:
  wspólny store i id graczy są danymi od
  wywołującego, brak wpięcia w świat, piston i
  hopper, gry jeszcze nie stawiają ender chest,
  kopie vendored w Bedwars i Skyblock dalej
- 2026-12-28: PawCraft 0.53.0, użycie beacon.
  beaconUse oraz createBeacon, beaconBreak,
  beaconEffects, beaconLevelFromLayers, beaconRange,
  beaconDurationTicks, beaconBeamColor, beaconActive,
  beaconSignal i stałe BEACON (wiki Beacon, model
  Java): craftowany z 5 glass, 1 nether star w środku
  i 3 obsidian na dole, hardness i blast resistance 3,
  kopany ręką albo dowolnym narzędziem i wtedy dropi
  siebie, eksplozja też zawsze go dropi, stack 64,
  transparentny, światło 15, w Javie nie waterloggable,
  piston go nie rusza. Aktywuje się tylko z widokiem
  na niebo, bloki transparentne i bedrock nad nim są
  dozwolone, więc działa pod sufitem Netheru, na
  piramidzie z bloków iron, gold, diamond, emerald
  albo netherite w dowolnym miksie: 3x3 to poziom 1
  z 9 blokami, potem 5x5 z 34, 7x7 z 83 i 9x9 z 164.
  Speed i haste od poziomu 1, resistance i jump boost
  od 2, strength od 3, a tylko pełna piramida poziomu
  4 dodaje secondary power: regeneration I albo
  primary jeszcze raz, podnosząc go do II, nigdy
  regeneration jako primary i bez regeneration II.
  Zatwierdzenie wyboru kosztuje dokładnie 1 iron
  ingot, gold ingot, emerald, diamond albo netherite
  ingot, każdy kupuje to samo, a odrzucony wybór nic
  nie zużywa. Zasięg 20, 30, 40 albo 50 na każdą
  stronę i w dół, oraz w górę do szczytu świata. Co
  80 ticków gracze w zasięgu dostają efekty znowu, na
  11 do 17 sekund, więc zostają chwilę po wyjściu;
  dostają je tylko gracze. Wiązka sięga wysokości
  2048, a stained glass albo pane nad nim ją barwią,
  pierwsze ustawia kolor dye, każde następne uśrednia
  swój kolor dye. Brak sygnału comparator, comparator
  czyta 0. Demo na żywo na stronie PawCraft. Testy
  183/183. Uczciwe luki: warstwy piramidy, widok na
  niebo i glass to wejścia od wywołującego, brak
  wiring świata i pistona, gry jeszcze nie stawiają
  beaconów, kopie vendored w Bedwars i Skyblock nadal
  czekają na sync, pełne 1:1 nie jest deklarowane.

- 2026-12-28: PawCraft 0.52.0, użycie lodestone.
  lodestoneUse oraz createLodestone, lodestoneBreak,
  lodestoneSignal, lodestoneCompassPoint i stałe
  LODESTONE (wiki Lodestone, model Java 1.21):
  craftowany z 8 chiseled stone bricks wokół 1
  netherite ingot (iron ingot dopiero od 1.21.5, nie w
  tym modelu), hardness i blast resistance 3.5,
  pickaxe wymagany do kopania i wtedy dropi siebie,
  bez pickaxe nie dropi nic, stack 64, piston go nie
  pcha ani nie ciągnie. Użycie zwykłego compass na nim
  zmienia ten jeden compass w lodestone compass z
  enchantment glint, wskazujący ten lodestone zamiast
  world spawn, tak samo w Overworld, Nether i End;
  już połączony lodestone compass przepina się na nowy
  lodestone, recovery compass i każdy inny item
  odmawiają bez zużycia, a dowolna liczba compass może
  łączyć się z jednym lodestone. Igła działa tylko w
  poziomie: gdy lodestone jest rozbity albo compass
  jest w innym wymiarze niż jego lodestone, igła
  kręci się losowo zamiast wskazywać. Brak sygnału
  comparator, comparator czyta 0. Demo na żywo na
  stronie PawCraft. Testy 181/181. Uczciwe braki:
  pozycja i wymiar są danymi od wywołującego, brak
  wpięcia w świat i piston, gry jeszcze nie stawiają
  lodestone, kopie vendored w Bedwars i Skyblock
  dalej czekają na sync, pełne 1:1 nie jest
  deklarowane.

- 2026-12-28: PawCraft 0.51.0, użycie daylight detector.
  daylightDetectorUse oraz createDaylightDetector,
  tickDaylightDetector, daylightDetectorBreak,
  daylightDetectorPowerFor, daylightDetectorSignal,
  daylightDetectorBlockId i stałe DAYLIGHT_DETECTOR (wiki
  Daylight Detector, model Java): craftowany z 3 glass
  nad 3 nether quartz nad 3 dowolnymi wooden slab,
  hardness i blast resistance 0.2, kopany ręką i każdym
  narzędziem, axe najszybsza, stack 64, transparentny, w
  Javie nie waterloggable i niepalny, zapala się od lawy,
  wysoki na 3/8 bloku, piston go nie rusza, woda i lawa
  opływają go, paliwo w furnace na 1.5 itema. Użycie
  przełącza tryb inverted i od razu aktualizuje sygnał;
  inaczej sygnał aktualizuje się co 20 ticków gry. Aktywny
  daje słaby sygnał we wszystkie 6 kierunków. Tryb zwykły
  idzie za tabelą wiki przy sky light 15 dla clear, rain
  lub snow i thunder: clear szczyt 15 w południe, rain 12,
  thunder 10, wszystkie 0 od ticka 13670 do 22330, cień
  odejmuje brakujący sky light, a block light nigdy go
  nie aktywuje. Zwykły nigdy nie daje sygnału w Netherze
  i Endzie. Inverted to nie prosta inwersja: sygnał to 15
  minus wewnętrzny sky light, więc czysta północ pod
  niebem daje 11, pełne przykrycie zawsze 15, cień go
  podnosi, a w Javie inverted w Netherze zawsze daje 15.
  Rozbicie obu trybów dropi zwykły daylight detector,
  nigdy formę inverted. Demo na żywo na stronie PawCraft.
  Testy 179/179. Uczciwe braki: sky light i pogoda są
  danymi od wywołującego, brak wpięcia w świat, piston i
  redstone, gry jeszcze nie stawiają detectorów, kopie w
  Bedwars i Skyblock czekają na sync, pełne 1:1
  nieclaimowane.

- 2026-12-28: PawCraft 0.50.0, użycie cake.
  cakeUse oraz createCake, cakeBreak, cakeSignal,
  cakeBlockId, isCandle, CANDLES i stałe CAKE (wiki
  Cake, model Java): craftowane z 3 milk bucket, 2
  sugar, 1 egg i 3 wheat, hardness i blast resistance
  0.5, każde narzędzie i ręka, w Javie stack 1, szerokie
  na 7/8 i wysokie na 1/2 bloku, stawiane na solidnym
  bloku. Siedem kawałków, każde użycie zjada jeden od
  zachodu bez animacji, jeden na tick, przywraca 2
  hunger i 0.4 saturation, całe 14 i 2.8, saturation nie
  przekracza paska hunger; pełny hunger odmawia poza
  creative. Comparator czyta 14 za całe, minus 2 za
  kawałek. Po postawieniu nie da się go odzyskać, nawet
  Silk Touch: rozbicie, piston i utrata podpory nie
  dropią nic. Świeca każdego z 17 rodzajów na
  nietkniętym cake robi candle cake; flint and steel,
  fire charge i płonący pocisk zapalają ją na światło
  3, użycie zapalonej świecy gasi ją, zjedzenie kawałka
  dropi świecę, a candle cake zawsze dropi świecę przy
  rozbiciu. Niszczy spadające bloki jak torch. Demo na
  żywo na stronie PawCraft. Testy 177/177. Uczciwe
  braki: stawianie w świecie, piston, podpora i
  spadające bloki niewpięte, gry jeszcze nie stawiają
  cake, kopie w Bedwars i Skyblock czekają na sync,
  pełne 1:1 nieclaimowane.

- 2026-12-28: PawCraft 0.49.0, użycie flower pot.
  flowerPotUse oraz createFlowerPot, flowerPotBreak,
  flowerPotTick, flowerPotBlockId, isPottablePlant,
  POTTABLE_PLANTS i stałe FLOWER_POT (wiki Flower Pot,
  model Java): craftowana z 3 brick w kształcie V,
  hardness i blast resistance 0, kopana od razu każdym
  narzędziem i ręką, stack 64, transparentna, w Javie
  nie waterloggable, niepalna, wysoka na 3/8 bloku i da
  się na nią wejść, w Javie stawiana na każdym bloku i
  nad powietrzem. Trzyma jedną z 39 małych roślin:
  jednoblokowe kwiaty, saplings, ferns, dead bush,
  cactus, bamboo, azaleas, mangrove propagule, crimson
  i warped roots i fungi, mushrooms, eyeblossoms i
  golden dandelion; wysokie kwiaty i inne itemy są
  odrzucane. Użycie pustej doniczki z rośliną wkłada
  jedną, użycie pełnej wyjmuje roślinę do inventory,
  chyba że w ręce jest roślina do doniczki, wtedy nic
  się nie dzieje. Roślina w doniczce nigdy nie rośnie,
  cactus i wither rose w doniczce nie zadają obrażeń,
  warped fungus w doniczce odstrasza hoglins, a
  eyeblossoms w doniczce zamykają się w dzień i
  otwierają w nocy tylko na random tick i nigdy się nie
  komunikują. Rozbita, popchnięta pistonem albo zalana
  płynącą wodą dropi siebie i roślinę osobno; płynąca
  lawa niszczy ją bez dropów, a spadające bloki rozbija
  jak torch. Demo na żywo na stronie PawCraft. Testy
  175/175. Uczciwe braki: stawianie w świecie, piston,
  płyny i spadające bloki niewpięte, gry jeszcze nie
  stawiają doniczek, kopie w Bedwars i Skyblock czekają
  na sync, pełne 1:1 nieclaimowane.

- 2026-12-28: PawCraft 0.48.0, użycie chiseled bookshelf.
  chiseledBookshelfUse oraz createChiseledBookshelf,
  chiseledBookshelfInsert, chiseledBookshelfExtract,
  chiseledBookshelfBreak, chiseledBookshelfSignal,
  isBookshelfBook, BOOKSHELF_BOOKS i stałe
  CHISELED_BOOKSHELF (wiki Chiseled Bookshelf, model
  Java): craftowany z 6 dowolnych planks w górnym i
  dolnym rzędzie wokół 3 dowolnych wooden slab, hardness
  i blast resistance 1.5, siekiera najszybsza, ale każde
  narzędzie i ręka go łamią, stack 64, paliwo na 1.5
  itemu, zapala się od lawy, pistony go nie ruszają, zero
  mocy do enchanting table. Trzyma 6 książek, po jednej
  na slot, górny rząd sloty 1 do 3, dolny 4 do 6: tylko
  book, book and quill, written, enchanted i knowledge
  book, bez GUI. Użycie pustego slotu z książką wkłada
  jedną, użycie zajętego wyjmuje tę książkę. Comparator
  czyta ostatni użyty slot, 1 do 6, albo 0 przed pierwszą
  interakcją, nigdy liczbę książek; observer wykrywa
  każde włożenie i wyjęcie. Hopper i dropper wkładają do
  pierwszego pustego slotu, hopper bierze pierwszą
  książkę, która się mieści, a niepełny hopper, któremu
  nic się nie mieści, i tak wchodzi w interakcję z
  ostatnim niepustym slotem i przesuwa tam sygnał.
  Książki zawsze dropią przy rozbiciu, sam regał tylko z
  Silk Touch. Demo na żywo na stronie PawCraft. Testy
  173/173. Uczciwe braki: hopper, dropper i observer w
  świecie redstone niewpięte, gry jeszcze nie stawiają
  regałów, kopie w Bedwars i Skyblock czekają na sync,
  pełne 1:1 nieclaimowane.

- 2026-12-28: PawCraft 0.47.0, użycie decorated pot.
  decoratedPotUse oraz createDecoratedPot,
  decoratedPotExtract, decoratedPotBreak, decoratedPotSignal,
  isPotterySherd, POTTERY_SHERDS i stałe DECORATED_POT
  (wiki Decorated Pot, model Java): craftowany z 4 brick
  i/lub pottery sherd w romb, każdy item to jedna ściana,
  brick pusta, 23 wzory sherd, hardness i blast resistance
  0, kopany od razu nawet z Mining Fatigue, waterloggable,
  stack 64. Trzyma jeden slot jednego typu itemu do pełnego
  stacka, niestackowalny wypełnia od razu, bez GUI: prawy
  klik wkłada ile się mieści i kołysze (wibracja 11), inny
  item albo pełny garnek odmawia, wyjęcie tylko przez
  rozbicie albo hopper pod spodem, comparator czyta
  wypełnienie 0 do 15. Kopany kilofem, siekierą, łopatą,
  motyką, mieczem, mace albo trident bez Silk Touch rozpada
  się na 4 itemy ścian; ręka, cokolwiek innego albo Silk
  Touch dropi sam garnek ze ścianami, narzędzie nie traci
  durability. Strzały, trident, snowball, egg, fireball,
  wither skull, wind charge i inne wymienione pociski go
  rozbijają, tak samo zderzenie z elytrą na firework;
  piston i eksplozja dropią sam garnek, cracked zawsze się
  rozpada, zawartość zawsze dropi. Demo na żywo na stronie
  PawCraft. Testy 171/171. Uczciwe braki: hopper, dropper i
  crafter oraz loot trial chamber niewpięte, gry jeszcze nie
  stawiają garnków, kopie w Bedwars i Skyblock czekają na
  sync, pełne 1:1 nieclaimowane.

- 2026-12-28: PawCraft 0.46.0, użycie gąbki (sponge).
  spongeAbsorb oraz createSponge, spongeDry, spongeUse,
  spongeBreak i stałe SPONGE (wiki Sponge, model Java):
  niecraftowalna, mokre gąbki z ocean monument i elder
  guardian, hardness i blast resistance 0.6, motyka
  najszybsza, ale ręka też dropi, mokra dropi wet_sponge.
  Sucha gąbka przy wodzie od razu wchłania połączoną wodę
  source i flowing do taxicab 7, max 65 bloków, najpierw
  najbliższe, potem robi się mokra, kapie i więcej nie
  wchłania. Lawa i waterlogged nie są wchłaniane, woda za
  innymi blokami nieosiągalna; kelp i lily pad dropią,
  seagrass znika bez dropu. Suszenie: przetopienie w
  furnace (200 ticków, 0.15 XP, wiadro w fuel slot
  napełnia się wodą, inaczej paruje) albo postawienie w
  Netherze, gdzie schnie od razu; w Overworld zostaje
  mokra. Prawy klik nic nie robi. Demo na żywo na stronie
  PawCraft. Testy 169/169. Uczciwe braki: brak wpięcia w
  symulację wody świata, ocean monument i elder guardian
  niemodelowane, gry jeszcze nie stawiają gąbek, kopie w
  Bedwars i Skyblock czekają na sync, pełne 1:1
  nieclaimowane.

- 2026-12-28: PawCraft 0.45.0, użycie tarczy (target).
  targetHit oraz createTarget, tickTarget, targetUse,
  targetBreak, targetSignal, targetPowerForOffset,
  TARGET_PROJECTILES i stałe TARGET (wiki Target, model
  Java): craftowana z 4 redstone dust w plus wokół hay
  bale, hardness i blast resistance 0.5, palna, hoe
  najszybsza ale ręka i każde narzędzie ją upuszczają.
  Trafienie pociskiem daje tymczasowy sygnał redstone od 1
  do 15, silniejszy im bliżej środka ściany, przy krawędzi
  najsłabszy; strzały i trójzęby trzymają go 20 ticków gry
  (1 sekunda), większość innych pocisków (egg, snowball,
  splash i lingering potion, fire charge, firework rocket,
  experience bottle, ender pearl, shulker bullet, llama
  spit) 8 ticków (0.4 sekundy). Nowe trafienie podmienia
  moc i restartuje timer. Nie-pociski są odrzucane, a
  prawy klik nic nie robi i nic nie zużywa. Zmiana mocy to
  block update dla observera, sąsiedni redstone dust
  przekierowuje się w stronę tarczy, a blok przewodzi.
  Demo na stronie PawCraft. Testy 167/167. Szczere braki:
  lot pocisków i wykrywanie trafień oraz okablowanie
  observera i dustu w świecie nie podpięte, gry nie
  stawiają jeszcze tarcz, kopie vendored w Bedwars i
  Skyblock czekają na sync, pełne 1:1 nieogłoszone.

- 2026-12-28: PawCraft 0.44.0, użycie wędzarni (smoker).
  smokerUse oraz createSmoker, tickSmoker, smokerClaim,
  smokerBreak, smokerTakeOutput, smokerRecipeFor,
  smokerLight, SMOKER_RECIPES i stałe SMOKER (wiki Smoker,
  model Java; miejsce pracy butchera): craftowana z 4 logów
  dowolnego rodzaju wokół furnace, hardness i blast
  resistance 3.5, pickaxe wymagany żeby wypadła, zniszczenie
  ręką wysypuje tylko zawartość. Gotuje tylko 9 potraw (raw
  beef, chicken, rabbit, porkchop, mutton, cod, salmon,
  potato, kelp), dwa razy szybciej niż furnace, 5 sekund na
  item, ale paliwo też pali się dwa razy szybciej, więc
  jeden coal nadal gotuje 8 itemów, w 40 sekund zamiast 80.
  Rudy, sand, cobblestone, logi i stone są odrzucane przy
  wkładaniu i nigdy jej nie zapalają. Zapalona daje światło
  13. XP z receptury jest magazynowane i wypłacane
  zaokrąglone w dół przy zabraniu outputu, ułamek zostaje.
  Niezajęta wędzarnia zamienia pobliskiego bezrobotnego
  dorosłego villagera z ważną ścieżką w butchera z ofertami
  butchera; dzieci, nitwici, zatrudnieni i handlujący
  villagerzy nigdy jej nie przejmują, drugi villager nie
  weźmie zajętej wędzarni. Zniszczenie wysypuje input,
  paliwo i output oraz odclaimowuje: butcher bez handlu
  traci profesję i oferty, handlujący trzyma zablokowaną
  profesję i traci tylko miejsce pracy. Demo na stronie
  PawCraft. Testy 165/165. Szczere braki: hoppery, sygnał
  comparatora i pathfinding villagerów nie podpięte, gry nie
  stawiają jeszcze smokerów, kopie vendored w Bedwars i
  Skyblock czekają na sync, pełne 1:1 nieogłoszone.

- 2026-12-28: PawCraft 0.43.0, użycie wielkiego pieca
  (blast furnace). blastFurnaceUse oraz createBlastFurnace,
  tickBlastFurnace, blastFurnaceClaim, blastFurnaceBreak,
  blastFurnaceTakeOutput, blastFurnaceRecipeFor,
  blastFurnaceLight, BLAST_RECIPES i stałe BLAST (wiki Blast
  Furnace, model Java; miejsce pracy armorera): craftowany z
  5 iron ingot wokół furnace nad 3 smooth stone, hardness i
  blast resistance 3.5, pickaxe wymagany żeby wypadł,
  zniszczenie ręką wysypuje tylko zawartość. Przetapia tylko
  rudy, surowe metale, ancient debris oraz metalowe narzędzia
  i zbroje, dwa razy szybciej niż furnace, 5 sekund na item,
  ale paliwo też pali się dwa razy szybciej, więc jeden coal
  nadal przetapia 8 itemów, w 40 sekund zamiast 80. Jedzenie,
  sand, cobblestone, logi i clay są odrzucane przy wkładaniu
  i nigdy go nie zapalają. Zapalony daje światło 13. XP z
  receptury jest magazynowane i wypłacane zaokrąglone w dół
  przy zabraniu outputu, ułamek zostaje. Niezajęty piec
  zamienia pobliskiego bezrobotnego dorosłego villagera z
  ważną ścieżką w armorera z ofertami armorera; dzieci,
  nitwici, zatrudnieni i handlujący villagerzy nigdy go nie
  przejmują, drugi villager nie weźmie zajętego pieca.
  Zniszczenie wysypuje input, paliwo i output oraz
  odclaimowuje: armorer bez handlu traci profesję i oferty,
  handlujący trzyma zablokowaną profesję i traci tylko
  miejsce pracy. Demo na stronie PawCraft. Testy 163/163.
  Szczere braki: hoppery, sygnał comparatora i pathfinding
  villagerów nie podpięte, gry nie stawiają jeszcze blast
  furnace, kopie vendored w Bedwars i Skyblock czekają na
  sync, pełne 1:1 nieogłoszone.

- 2026-12-28: PawCraft 0.42.0, użycie stołu płatnerskiego
  (fletching table). fletchingTableUse oraz
  createFletchingTable, fletchingTableClaim,
  fletchingTableBreak i stałe FLETCHING (wiki Fletching
  Table, model Java; miejsce pracy fletchera): craftowany z 2
  flint nad 2x2 dowolnych planks, hardness i blast resistance
  2.5, siekiera najszybsza, ale dropi siebie zniszczony ręką
  i każdym narzędziem. Uczciwie nie ma jeszcze GUI gracza ani
  funkcji prawego kliku, więc użycie dowolnym itemem nic nie
  zużywa i nic nie otwiera; strzały nadal robi się na
  crafting table. Jako paliwo pieca pali się 15 sekund,
  przetapiając 1.5 itema. Niezajęty stół zamienia pobliskiego
  bezrobotnego dorosłego villagera z ważną ścieżką we
  fletchera z ofertami fletchera; dzieci, nitwici, zatrudnieni
  i handlujący villagerzy nigdy go nie przejmują, drugi
  villager nie weźmie zajętego stołu. Zniszczenie dropi stół i
  odclaimowuje: fletcher bez handlu traci profesję i oferty,
  handlujący trzyma zablokowaną profesję i traci tylko
  miejsce pracy. Demo na stronie PawCraft. Testy 161/161.
  Szczere braki: pathfinding villagerów i timing claimu nie
  podpięte, gry nie stawiają jeszcze stołów płatnerskich,
  kopie vendored w Bedwars i Skyblock czekają na sync, pełne
  1:1 nieogłoszone.

- 2026-12-28: PawCraft 0.41.0, użycie ula i gniazda pszczół
  (beehive, bee nest). beehiveUse oraz createBeehive,
  beehiveSignal, beehiveAddHoney, beehiveAddBee, beehiveBreak
  i stałe BEEHIVE (wiki Beehive i Bee Nest, model Java):
  honey_level 0 do 5, komparator czyta poziom. Pszczoła
  wracająca z nektarem dodaje 1, z szansą 1 procent 2, maks
  5. Zebrać można tylko pełny ul na poziomie 5: szklana
  butelka daje 1 honey bottle, nożyce dropią 3 honeycomb i
  tracą 1 durability, każde zeruje poziom, więc jedno
  napełnienie nigdy nie daje obu. Zbiór ręką złości pszczoły
  w środku i w pobliżu, chyba że lit campfire (soul też) stoi
  maks 5 bloków prosto pod ulem z wolnym dymem; dispenser
  nigdy nie złości, jego honey bottle zostaje w dispenserze,
  a honeycomb dropi na ziemię. Żądło truje 10 sekund na
  Normal, 18 na Hard. Zniszczenie bee nest bez Silk Touch nie
  dropi nic i rojem atakuje mimo ogniska; crafted beehive
  zawsze dropi siebie, ale bez dymu pszczoły się złoszczą.
  Silk Touch trzyma pszczoły w dropniętym bloku, nikt się nie
  złości. Maks 3 pszczoły na ul. Demo na stronie PawCraft.
  Testy 159/159. Szczere braki: brak AI pszczół, lotów po
  kwiaty, walki żądłem i cząsteczek kapiącego miodu, gry nie
  stawiają jeszcze uli, kopie vendored w Bedwars i Skyblock
  czekają na sync, pełne 1:1 nieogłoszone.

- 2026-12-28: PawCraft 0.40.0, użycie dzwonu (bell).
  bellUse oraz createBell, bellPower, bellClaim, bellBreak,
  bellSupportLost i stałe BELL (wiki Bell, model Java):
  mocowania floor, ceiling, single_wall, double_wall, kierunki
  north, south, east, west. Dzwoni ręką na samym dzwonie
  (rama i zły kąt nie dzwonią), pociskiem, przez villagera na
  przejętym dzwonie z co najmniej 2 bloków, albo raz na
  rosnącym zboczu redstone; trzymane zasilanie nie dzwoni
  ponownie, observer widzi powered w obie strony, wibracja
  sculk 11. Villagerzy w 32 blokach budzą się i biegną do
  najbliższego łóżka w 32 blokach. Raid mob (pillager,
  vindicator, evoker, witch, ravager) w sferze 32 bloków
  sprawia, że każdy raid mob w 48 blokach świeci 3 sekundy,
  raid czy nie. Villager przejmuje dzwon w 6 blokach taxicab
  z ważną ścieżką, baby nigdy, przejęty dzwon to gathering
  site. Utrata wsparcia (zniszczone, przesunięte, otwarty
  trapdoor, piston) albo wykopanie upuszcza dzwon. Demo na
  stronie PawCraft. Testy 157/157. Uczciwe braki: brak syntezy
  dźwięku i timingu kołysania, pathfinding villagerów do łóżek
  i dzwonów nie wpięty, gry nie wpinają jeszcze dzwonu w mapy,
  kopie vendored w Bedwars i Skyblock czekają na sync, pełne
  1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.39.0, użycie kotwicy odrodzenia
  (respawn anchor). respawnAnchorUse oraz
  createRespawnAnchor, respawnAnchorRespawn,
  respawnAnchorLight, respawnAnchorSignal i
  respawnAnchorBreak (wiki Respawn Anchor, model Java):
  świeżo zrobiona jest pusta, blok glowstone (nie pył) dodaje
  jeden ładunek do 4 w każdym wymiarze. Światło i sygnał
  komparatora czyta 0, 3, 7, 11, 15 dla 0 do 4 ładunków.
  Użycie naładowanej kotwicy w Netherze ustawia punkt
  odrodzenia i nic wtedy nie zużywa; każde prawdziwe
  odrodzenie zużywa jeden ładunek, zablokowana albo pusta
  odpada. Użycie naładowanej kotwicy poza Netherem niszczy ją
  wybuchem o mocy 5, który podpala; pusta kotwica nic nie
  robi nigdzie, a pełna użyta z glowstone przechodzi do
  zwykłego użycia. Wykopanie upuszcza kotwicę z ładunkami
  zresetowanymi. Demo na stronie PawCraft. Testy 155/155.
  Uczciwe braki: brak szukania bezpiecznego miejsca wokół
  kotwicy, brak ładowania dispenserem, gry nie wpinają
  jeszcze kotwicy w mapy, kopie vendored w Bedwars i
  Skyblock czekają na sync, pełne 1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.38.0, użycie szafy grającej (jukebox).
  jukeboxUse oraz createJukebox, tickJukebox, jukeboxSignal,
  jukeboxBreak, jukeboxDiscInfo i JUKEBOX_DISCS (wiki Jukebox,
  model Java): trzyma jedną z 19 płyt muzycznych. Użycie z płytą
  wkłada ją i zaczyna odtwarzanie, użycie zajętej szafy wyrzuca
  płytę i zatrzymuje grę, nie-płyty są odrzucane. Odtwarzanie
  trwa długość płyty w tickach (20 na sekundę, cat 185 s,
  mellohi 96 s), potem staje z płytą w środku. Komparator czyta
  płytę: pusto 0, 13 to 1, cat 2, wait 12, pigstep 13,
  otherside 14, 5 i nowsze 15. Rozbicie upuszcza najpierw płytę,
  potem szafę. Demo na stronie PawCraft. Testy 153/153. Uczciwe
  braki: brak prawdziwej syntezy muzyki, brak papug i allayów,
  hopper nieobsłużony, gry nie wpinają jeszcze szafy w mapy,
  kopie vendored w Bedwars i Skyblock czekają na sync, pełne
  1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.37.0, użycie bloku nutowego (note block).
  noteBlockUse oraz createNoteBlock, noteBlockPlay, noteBlockPower,
  noteBlockBreak, noteBlockInstrument, noteBlockPitch,
  NOTE_BLOCK_MAX i NOTE_NAMES (wiki Note Block, model Java):
  25 nut od F#3 (nuta 0) do F#5 (nuta 24), wysokość
  2^((nuta - 12) / 12). Użycie stroi o półton w górę i gra nową
  nutę, zawijając 24 z powrotem do 0. Atak albo rosnące zbocze
  redstone gra bez strojenia, trzymane zasilanie nie gra ponownie.
  Instrument bierze się z bloku poniżej (bass na drewnie, snare
  na piasku i żwirze, hat na szkle, bass drum na kamieniu, bell
  na złocie, flute na glinie, chime na packed ice, guitar na
  wełnie, xylophone na kości, iron xylophone na żelazie, cow bell
  na soul sand, didgeridoo na dyni, bit na emeraldzie, banjo na
  sianie, pling na glowstone, inaczej harp). Blok bezpośrednio
  nad nim wycisza grę, strojenie nadal działa. Rozbicie upuszcza
  blok nutowy. Demo na stronie PawCraft. Testy 151/151. Uczciwe
  braki: brak prawdziwej syntezy dźwięku, brak cząsteczek nut,
  gry nie wpinają jeszcze bloku nutowego w mapy, kopie vendored
  w Bedwars i Skyblock czekają na sync, pełne 1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.36.0, użycie pulpitu (lectern).
  lecternUse oraz createLectern, lecternTurnPage, tickLectern,
  lecternTake, lecternBreak, lecternSignal, LECTERN_BOOKS,
  LECTERN_MAX_PAGES i LECTERN_FACINGS (wiki Lectern, model Java;
  stanowisko bibliotekarza): trzyma jedną książkę z piórem
  (writable_book) albo napisaną książkę, którą wielu graczy czyta
  naraz, zwykła i zaklęta książka są odrzucane. Postawienie
  zużywa jedną książkę, użycie zajętego pulpitu czyta otwartą
  stronę, zabranie oddaje książkę bez zmian, książka ma najwyżej
  100 stron. Obrócenie strony wysyła puls redstone pełnej siły
  na jeden tick gry. Komparator czyta otwartą stronę: brak
  książki 0, książka jednostronicowa 15, inaczej
  floor(1 + 14 * (strona - 1) / (strony - 1)), więc książka
  15 stron idzie co 1 od 1 do 15. Rozbicie upuszcza najpierw
  książkę, potem pulpit. Demo na stronie PawCraft. Testy
  149/149. Uczciwe braki: brak ekranu pulpitu w PawCraft UI,
  dźwięk strony niemodelowany, gry nie wpinają jeszcze pulpitu
  w mapy, kopie vendored w Bedwars i Skyblock czekają na sync,
  pełne 1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.35.0, użycie beczki (barrel).
  barrelUse oraz createBarrel, barrelClose, barrelSignal,
  barrelBreak, BARREL_SIZE i BARREL_FACINGS (wiki Barrel, model
  Java; stanowisko rybaka): kontener 27 slotów jak pojedyncza
  skrzynia, nigdy nie łączy się w podwójny i otwiera się nawet
  pod pełnym blokiem albo z kotem na górze, gdzie wieko skrzyni
  jest zablokowane. Wieko w 6 kierunkach, waterlogging zapisany,
  otwieranie liczy widzów i stan wieka. Stan ma kształt
  kontenera, więc containerAdd, containerRemove, transfery
  i hoppery działają wprost. Komparator czyta zapełnienie:
  pusta 0, inaczej 1 plus floor(14 razy średnie zapełnienie
  slotów), pełna 15. Rozbicie wysypuje każdy stack i beczkę,
  z zachowaniem własnej nazwy na upuszczonej beczce. Demo na
  stronie PawCraft. Testy 147/147. Uczciwe braki: brak ekranu
  beczki w PawCraft UI, animacja wieka i dźwięki niemodelowane,
  gry nie wpinają jeszcze beczki w mapy, kopie vendored
  w Bedwars i Skyblock czekają na sync, pełne 1:1 niezgłaszane.

- 2026-12-28: PawCraft 0.34.0, uzycie cauldron.
  cauldronUse plus createCauldron, cauldronCollect, cauldronDouse,
  cauldronBreak, cauldronSignal, cauldronLightLevel i
  cauldronWashable (strona wiki Cauldron, model Java; stanowisko
  leatherworker): trzyma wode, lave albo powder snow, woda i
  powder snow maja 3 poziomy, lava zawsze pelna i swiatlo 15.
  Pelne wiadro napelnia za jednym razem (woda dolewa tez do
  niepelnej wody) i oddaje puste wiadro; puste wiadro czerpie
  tylko z calkiem pelnego cauldron. Glass bottle zabiera 1 poziom
  wody jako water bottle, water bottle oddaje 1 poziom. Pranie
  farbowanej leather albo wolf armor albo dyed shulker box usuwa
  barwnik, pranie banner usuwa tylko gorna warstwe wzoru, kazde
  pranie kosztuje 1 poziom wody, a niefarbowane itemy sa
  odrzucane. Deszcz i dripstone water zbieraja 1 poziom wody,
  snieg 1 poziom powder snow, dripstone lava napelnia pusty
  cauldron; moment collect wybiera wywolujacy. Gaszenie palacej
  sie istoty kosztuje 1 poziom, a reszta powder snow zamienia sie
  w wode. Sygnal comparator to poziom, 0 do 3. Demo na zywo na
  stronie PawCraft. Testy 146/146. Uczciwe luki: brak ekranu
  cauldron w UI PawCraft, timing i prawdopodobienstwa collect nie
  wpiete, dyed water i potion storage z Bedrock nie modelowane,
  gry nie wpinaja jeszcze cauldron w mapy, kopie vendored w
  Bedwars i Skyblock nadal czekaja na sync, pelne 1:1 nie jest
  twierdzone.

- 2026-12-28: PawCraft 0.33.0, gotowanie na campfire.
  campfireUse plus createCampfire, tickCampfire, campfireLight,
  campfireExtinguish, campfireLightLevel, campfireSmokeHeight,
  campfirePacifiesBees, campfireBreak, campfireRecipeFor i
  CAMPFIRE_RECIPES (strona wiki Campfire, model Java): do 4
  itemow jedzenia gotuje sie naraz, po 600 tickow (30 s), bez
  zadnego paliwa, wobec 10 s furnace i 5 s smoker na jeden item.
  Gotuje sie tylko 9 campfire foods (raw beef, chicken, rabbit,
  porkchop, mutton, cod, salmon, potato, kelp), gotowe itemy
  odskakuja ze swoim cooking XP (0.35, kelp 0.1). Jedzenie moze
  lezec na zgaszonym campfire; bez ognia progress cofa sie o 2
  ticki na tick, nigdy ponizej 0. Domyslnie zapalony, swiatlo 15
  (soul campfire 10), dym 10 blokow albo 24 nad hay bale, bees
  uspokojone do 5 blokow przy czystym powietrzu. Flint and steel
  albo fire charge zapala, shovel albo woda gasi, rozbicie
  upuszcza jedzenie z niego plus 2 charcoal, albo sam campfire
  z Silk Touch. Demo na zywo na stronie PawCraft. Testy 144/144.
  Uczciwe luki: brak ekranu campfire w UI PawCraft, damage za
  stanie i hopper pull-through nie wpiete, gry nie wpinaja
  jeszcze campfire w mapy, kopie vendored w Bedwars i Skyblock
  nadal czekaja na sync, pelne 1:1 nie jest twierdzone.

- 2026-12-28: PawCraft 0.32.0, uzycie composter.
  composterUse plus createComposter, tickComposter,
  composterSignal, compostChance, compostItemsPerBoneMeal i
  COMPOST_CHANCES (strona wiki Composter, model Java): jeden
  compostable item zawsze jest zuzywany i doklada jeden poziom
  compostu z szansa itemu w pieciu tierach (30, 50, 65, 85 i 100
  procent, nasiona i liscie nisko, cake i pumpkin pie na pewno).
  Pierwszy item do pustego compostera zawsze doklada poziom 1,
  nieudany rzut tez zjada item. Na poziomie 7 wiecej nie wchodzi;
  po 20 tickach robi sie poziom 8 ready, a uzycie zbiera dokladnie
  jeden bone meal, oproznia do 0 i nie zuzywa trzymanego itemu.
  Comparator czyta sam poziom, 0 pusty do 8 ready. Meat, fish,
  bamboo, dead bush, poisonous potato i chorus sa odrzucane bez
  zuzycia. Srednio itemow na bone meal to 1 + 6 / szansa (7 cake,
  21 wheat seeds). Demo na zywo na stronie PawCraft. Testy 142/142.
  Uczciwe luki: brak ekranu composter w UI PawCraft, hopper
  feeding i extraction nie wpiete, gry nie wpinaja jeszcze
  compostera w mapy, kopie vendored w Bedwars i Skyblock nadal
  czekaja na sync, pelne 1:1 nie jest twierdzone.

- 2026-12-28: PawCraft 0.31.0, uzycie loom.
  loomUse plus loomPatterns, LOOM_PATTERNS, LOOM_MAX_LAYERS i
  BANNER_COLORS (strony wiki Loom i Banner Pattern, model Java):
  banner plus jeden dye plus wybrany wzor doklada jedna warstwe w
  kolorze dye na wierzch poprzednich, koszt 0, banner i jeden dye
  zuzyte przy odebraniu wyjscia, wejscia nigdy nie mutowane. Kolor
  bazowy to sam item banner i w loom sie nie zmienia, nazwa jedzie
  dalej. 32 z 42 wzorow potrzebuje tylko dye; 10 potrzebuje swojego
  banner pattern item w trzecim slocie (field masoned i bordure
  indented dolaczyly w 1.21.2), a ten item nigdy nie jest zuzywany.
  Loom doklada najwyzej 6 warstw, siodma jest odrzucana. Demo na
  zywo na stronie PawCraft. Testy 140/140. Uczciwe luki: brak
  ekranu loom w UI PawCraft, gry nie wpinaja jeszcze loom w mapy,
  kopie vendored w Bedwars i Skyblock nadal czekaja na sync, pelne
  1:1 nie jest twierdzone.

- 2026-12-28: PawCraft 0.30.0, uzycie stonecutter.
  stonecutterUse plus stonecutterOutputs i STONECUTTER_RECIPES
  (38 wejsc, strona wiki Stonecutter, model Java): jeden blok
  kamienny wchodzi, jeden wybrany cut wychodzi, koszt 0, dokladnie
  jedno wejscie zuzyte przy odebraniu wyjscia, wejscia nigdy nie
  mutowane. Slaby wychodza po 2 z bloku, schody, sciany, cegly,
  chiseled i polished po 1, wiec schody sa 1:1 zamiast craftingu
  6 blokow na 4 schody. Rodziny stone, cobblestone, granite,
  diorite, andesite, sandstone, quartz, nether brick, blackstone,
  deepslate, end stone brick, prismarine, purpur, brick, mud brick
  i tuff; drewno w Java nie jest ciete. Demo na zywo na stronie
  PawCraft. Testy 138/138. Uczciwe luki: brak ekranu stonecutter w
  UI PawCraft, gry nie wpinaja jeszcze stonecutter w mapy, kopie
  vendored w Bedwars i Skyblock nadal czekaja na sync, pelne 1:1
  nie jest twierdzone.

- 2026-12-27: PawCraft 0.29.0, uzycie cartography table.
  cartographyUse plus cartographyOperations, mapScaleSize,
  mapBlocksPerPixel, mapCenterFor, MAP_MAX_SCALE i
  CARTOGRAPHY_ADDITIONS (strony wiki Map i Cartography Table,
  model Java): wypelniona mapa plus jeden dodatek, koszt 0
  poziomow, jedna mapa i jeden dodatek zuzywane przy wzieciu
  wyniku, wejscia nigdy nie sa mutowane. Papier oddala o jeden
  poziom skali (0 do 4, rozmiar 128 * 2^scale blokow, 2^scale
  blokow na piksel), czyszczac rysunek i przyciagajac srodek do
  siatki nowej skali, zeby mapy tej samej skali skladaly sie w
  sciane. Pusta mapa klonuje sie w dwie polaczone kopie o tym
  samym id mapy, z blokada i nazwa wlacznie. Zwykla szyba blokuje
  swieza kopie, ktora juz nigdy sie nie aktualizuje; zablokowanej
  mapy nie da sie oddalic, barwione szyby nie blokuja, a blokowanie
  juz zablokowanej mapy i oddalanie poza skale 4 nie daje wyniku.
  Oddalanie i blokowanie tworza nowa mape (opts.newMapId, inaczej
  id nadaje gra). Demo na zywo na stronie PawCraft. Testy 136/136.
  Uczciwe luki: brak renderowania map i sledzenia eksploracji w
  PawCraft, brak ekranu cartography w UI PawCraft, gry nie wpinaja
  jeszcze cartography table w mapy, kopie vendored w Bedwars i
  Skyblock czekaja na sync, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.28.0, uzycie enchanting table.
  enchantingTableUse plus enchantabilityFor, modifiedEnchantLevel,
  enchantmentsConflict, ENCHANTABILITY_BY_MATERIAL,
  TABLE_ENCHANTMENT_WEIGHTS i TREASURE_ENCHANTMENTS (strona wiki
  Enchanting mechanics, model Java): wybor jednego z trzech slotow
  enchantingOffers, slot 1/2/3 kosztuje tyle poziomow i lapis
  lazuli, poziom gracza musi osiagnac wymagany poziom oferty,
  creative nie potrzebuje zadnego. Modified level to base + 1 +
  dwa rzuty 0..floor(enchantability/4) (ksiazka i luk 1, stone 5,
  turtle 9, diamond 10, chainmail 12, copper 13/8 zbroja, iron
  14/9 zbroja, wooden, leather, netherite i mace 15, golden 22/25
  zbroja), skalowany trojkatnie 0.85..1.15 i zaokraglany, minimum
  1. Kandydaci to wpisy gry { id, level, weight?, minModified?,
  maxModified? }: enchanty treasure nigdy nie wychodza ze stolu,
  okna filtruja po modified level, nakladajace sie okna zostawiaja
  najwyzszy poziom per id, pierwszy wybor jest wazony wagami wiki,
  dodatkowe wybory powtarzaja sie z szansa (modified + 1) / 50,
  usuwajac konflikty (damage, protection, silk touch vs fortune,
  riptide, multishot vs piercing i spolka) i dzielac modified
  level na pol za kazdym razem. Ksiazka z kilkoma enchantami traci
  jeden losowo i staje sie enchanted book, juz enchantowany item
  jest odrzucany, wejscia nigdy nie sa mutowane. Demo na zywo na
  stronie PawCraft. Testy 133/133. Uczciwe luki: pelna tabela
  okien poziomow per enchant i listy kandydatow per item zostaja
  po stronie gry, brak ekranu enchanting w UI PawCraft, gry nie
  wpinaja jeszcze enchanting table w mapy, kopie vendored w
  Bedwars i Skyblock czekaja na sync, pelne 1:1 nie jest
  deklarowane.

- 2026-12-27: PawCraft 0.27.0, uzycie smithing table.
  smithingUse plus smithingTemplateKind, NETHERITE_UPGRADES,
  NETHERITE_MAX_DURABILITY, SMITHING_TRIM_PATTERNS i
  SMITHING_TRIM_MATERIALS (strony wiki Smithing Table, Netherite
  Upgrade i Armor Trim, model Java): trzy sloty template + base +
  addition, koszt 0 poziomow, wszystkie trzy wejscia zuzywane po 1
  przy odbiorze outputu, wejscia nigdy nie sa mutowane. Template
  netherite upgrade zamienia jeden z 9 diamentowych narzedzi, broni
  i czesci zbroi plus jeden netherite ingot w wersje netherite,
  zachowujac enchanty, nazwe, trim, kare prior work i liczbe
  utraconych punktow durability; rosnie tylko max durability
  (narzedzia 2031, chestplate 592, helmet 407, leggings 555, boots
  481). Template trimu (18 wzorow wiki) wybija wzor na jednej czesci
  zbroi w kolorze materialu z addition (quartz, iron, netherite,
  redstone, copper, gold, emerald, diamond, lapis, amethyst, resin),
  tylko kosmetycznie, reszta zostaje, a identyczny trim nie daje
  outputu. Zly template, base albo addition odrzucany z lista
  dozwolonych. Demo na zywo na stronie PawCraft. Testy 130/130.
  Uczciwe luki: brak ekranu smithing w UI PawCraft, duplikowanie
  template nie jest modelowane, gry nie wpinaja jeszcze smithing
  table w mapy, kopie vendored w Bedwars i Skyblock czekaja na
  sync, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.26.0, uzycie grindstone.
  grindstoneUse plus grindstoneXp i isCurseEnchantment (strona wiki
  Grindstone, model Java): jeden enchantowany item traci enchanty,
  klatwy, nazwa i durability zostaja, enchanted book wraca jako
  zwykla ksiazka, a kara prior work resetuje sie do 0. Dwa itemy o
  tym samym id naprawiaja sie przez laczenie: obie pozostale
  durability plus floor(5% max), z limitem max, enchanty poza
  klatwami zdejmowane z obu wejsc, nazwa i trim gornego itemu
  zostaja, koszt 0 poziomow. Zwrot XP to losowa liczba calkowita od
  ceil(polowy) do sumy minimum modified levels zdjetych enchantow
  (Sharpness V placi 23-45, Mending 13-25); mala zweryfikowana
  tabela jest w kodzie, reszte gra wycenia przez
  opts.enchantmentXp. Brak outputu dla zwyklego albo tylko
  przekletego itemu i dla dwoch enchanted books, wejscia nigdy nie
  sa mutowane, gra zuzywa je przy odbiorze outputu. Demo na zywo na
  stronie PawCraft. Testy 127/127. Uczciwe luki: brak ekranu
  grindstone w UI PawCraft, pelna tabela minimum modified levels
  zostaje w hooku gry, gry nie wpinaja jeszcze grindstone w mapy,
  kopie vendored w Bedwars i Skyblock czekaja na sync, pelne 1:1
  nie jest deklarowane.

- 2026-12-27: PawCraft 0.25.0, uzycie kowadla.
  anvilUse plus priorWorkPenalty i repairMaterialsFor (strony wiki
  Anvil mechanics i Repair material, model Java): sama zmiana nazwy
  kosztuje 1 poziom plus kara prior work, z limitem 39, nazwy do 50
  znakow, a sama zmiana nazwy nie dodaje uzycia kowadla. Jednostki
  materialu naprawczego przywracaja floor(25% max durability) kazda
  za 1 poziom za faktycznie potrzebna jednostke, material wedlug
  wiki dla prefiksu itemu (iron ingot, diamond, planks, leather i
  podobne), zly material odrzucany bez mutacji. Laczenie ofiary o
  tym samym id dodaje obie pozostale durability plus floor(12%
  max) za 2 poziomy, laczy enchanty (wyzszy wygrywa, rowne ida o 1
  w gore, opcjonalny limit per id i hook kosztu wnoszonych
  enchantow) i liczy kary obu itemow. Kara to 2^uses - 1 (0, 1, 3,
  7, 15, 31), praca za 40+ poziomow jest too expensive poza
  creative, a kazda ukonczona praca ma 12% szansy zdegradowac
  kowadlo o jeden etap az damaged peknie. Demo na zywo na stronie
  PawCraft. Testy 123/123. Uczciwe luki: brak ekranu kowadla w UI
  PawCraft, pary konfliktow enchantow i tabela kosztow per enchant
  zostaja w hooku gry, gry nie wpinaja jeszcze kowadla w mapy,
  kopie vendored w Bedwars i Skyblock czekaja na sync, pelne 1:1
  nie jest deklarowane.

- 2026-12-27: PawCraft 0.24.0, rzucona butelka potion.
  throwPotion plus tickThrownPotion i petla klatek
  advanceThrownPotion (strony wiki Projectile i Splash Potion,
  model Java): rzut gracza leci z moca 0,5 bloku na tick, 20
  stopni nad kierunek patrzenia, kazda os dostaje trojkatny
  rozrzut do 0,0172275 przed skala mocy, a predkosc rzucajacego
  dodaje sie oprocz skladowej Y na ziemi. Lot tickuje
  przyspieszenie, opor, pozycje: grawitacja 0,05, opor 0,99,
  butelka 0,25 bloku. Uderzenie w blok albo byt (hitbox
  powiekszony o 0,3) rozbija ja: splash naklada falloff 4 blokow
  w punkcie uderzenia z pelnym trafieniem bezposrednim, lingering
  zostawia tam chmure o promieniu 3. Plaski rzut z wysokosci oczu
  laduje 5,28 bloku dalej w 12 tickow. Demo na zywo na stronie
  PawCraft. Testy 118/118. Uczciwe luki: brak ekranu warzenia w
  UI PawCraft, gry nie rzucaja jeszcze potion ani nie strzelaja
  strzalami tipped na swoich mapach, kopie vendored w Bedwars i
  Skyblock czekaja na sync, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.23.0, strzaly tipped i kosmetyki
  Brick Pass. craftTippedArrows plus tippedArrowEffect,
  createTippedArrow, tickTippedArrow i hitTippedArrow (strona
  wiki Tipped Arrow, model Java): 8 zwyklych strzal wokol 1
  lingering potion daje 8 strzal tipped tego efektu, trafienie
  naklada 1/8 czasu wersji do picia w zaokragleniu w dol do
  calych tickow (Speed 180 s daje 22,5 s, Poison 45 s daje 112
  tickow), efekty natychmiastowe wchodza na pelna sile, sila
  luku nic nie zmienia, rozne efekty to rozne id itemow wiec
  nigdy sie nie stackuja, a strzala wbita w ziemie traci grot
  po 600 tickach. Brick Pass: createBrickPass plus
  awardBrickPassXp, claimBrickPassTier, brickPassCosmetics i
  equipCosmetic, darmowa sciezka kosmetyczna 10 tierow tylko za
  granie (wlasne traile, czapki, koce na lozko, aury, bannery,
  emotki) wspolna dla gier pochodnych, kazda nagroda
  gameplay:false i price:null, XP tylko z grania, zrodla zakupu
  i lootboxa odrzucane, zero premium. Demo na zywo na stronie
  PawCraft. Zvendorowane bajt w bajt do Bedwars i Skyblock.
  Testy 113/113. Uczciwe braki: brak ekranu brewing w UI
  PawCraft, brak rzucanej butelki jako pocisku, gry nie
  strzelaja jeszcze strzalami tipped ani nie pokazuja sciezki
  Brick Pass na mapach, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.22.0, obszary splash i lingering.
  splashPotionEffect plus splashPotionTargets oraz
  createLingeringCloud z tickLingeringCloud i advanceLingeringCloud
  w petli klatek (strony wiki Splash Potion i Lingering Potion,
  model Java): splash trafia w promieniu 4 blokow od uderzenia
  (najblizszy punkt hitboxa), trafienie bezposrednie jest pelne,
  inaczej czas albo sila efektu natychmiastowego spada liniowo
  do 0 przy 4 blokach, w zaokragleniu do 1/20 sekundy, a wynik
  1 sekundy albo mniej nie jest nakladany. Chmura lingering
  czeka 10 tickow, zaczyna od promienia 3, znika w 600 tickow,
  naklada efekt co 20 tickow na 1/4 czasu (natychmiastowe na
  polowe sily) i traci 0,5 promienia za kazde uzycie. Gunpowder
  i dragon breath zachowuja teraz id efektu (splash_swiftness,
  lingering_swiftness). Demo na zywo na stronie PawCraft.
  Zvendorowane bajt w bajt do Bedwars i Skyblock. Testy 108/108.
  Uczciwe luki: brak ekranu warzenia w PawCraft UI, brak
  rzucanej butelki i tipped arrows, gry nie rzucaja jeszcze
  mikstur na mapach, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.21.0, czas i paliwo stojaka
  alchemicznego. createBrewingStand plus tickBrewingStand i
  advanceBrewingStand w petli klatek (model wiki Brewing
  Stand): jedno warzenie trwa 400 tickow gry (20 sekund), do
  3 butelek dzieli 1 skladnik, 1 proszek blaze daje 20
  ladunkow paliwa, ladunek znika tylko przy starcie warzenia,
  a stojak w spoczynku nic nie pali. Zmiana albo wyjecie
  skladnika zeruje postep bez zwrotu ladunku. Demo na zywo na
  stronie PawCraft. Zvendorowane bajt w bajt do Bedwars i
  Skyblock. Testy 104/104. Uczciwe luki: brak ekranu warzenia
  w PawCraft UI, brak obszarow splash i lingering, gry nie
  wpinaja jeszcze stojaka w mapy, pelne 1:1 nie jest
  deklarowane.

- 2026-12-27: PawCraft 0.20.0, lepkie struktury slime i
  honey. pistonStructure plus stickySticksTo (model Java):
  ruszony blok slime albo honey ciągnie każdy sąsiedni blok,
  który lepki tłok mógłby pociągnąć, w łańcuchu przez kolejne
  bloki tego samego rodzaju, przy pchaniu i przy cofaniu.
  Slime i honey nigdy nie kleją się do siebie, glazurowana
  terakota nigdy się nie klei, sąsiedzi niemobilni i kruchli
  są ignorowani i zostają, normalny blok pchnięty obok slime
  nic nie ciągnie, ruszone bloki pchają to, co mają przed
  sobą (kruche się łamie, niemobilne zatrzymuje całą
  strukturę), cofnięcie, które nie może ruszyć, wraca puste
  ze zgłoszonym blokerem, a limit 12 liczy całą strukturę.
  Demo na żywo na stronie PawCraft. Zvendorowane bajt w bajt
  do Bedwars i Skyblock. Testy 101/101. Uczciwe luki: brak
  pchania i wyrzucania encji oraz duszenia, brak animacji
  wysuwania 2 ticki i 0-tick, gry nie wpinają jeszcze
  światów redstone w mapy, pełne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.19.0, zasady pchania tłoka.
  pistonPushClass plus pistonCanPull (model Java): bloki
  niemobilne zatrzymują tłok (bedrock, obsydian, płaczący
  obsydian, kotwica odrodzenia, wzmocniony łupek, rama
  portalu kresu, wysunięty tłok, statyczne kowadło i
  posiadacze block entity jak skrzynia, piec, lejek,
  dozownik, beczka, stojak alchemiczny), bloki kruche łamią
  się w drop zamiast się ruszać (pochodnia, pył, przekaźnik,
  komparator, dźwignia, uprawy, kwiaty, drzwi, łóżka, znaki,
  rusztowanie, smocze jajo, skrzynia shulkera i koledzy),
  glazurowana terakota daje się pchnąć, ale lepki tłok nie
  pociągnie jej z powrotem, tory i dywany pchają się tylko
  na podporę i łamią nad dziurą, limit pchania zostaje 12,
  a zablokowany tłok zgłasza piston-blocked z blokerem.
  Demo na żywo na stronie PawCraft. Zvendorowane
  bajt-identycznie do Bedwars i Skyblock. Testy 97/97.
  Uczciwe luki: brak lepkich struktur ze slime i miodu,
  brak pchania encji i duszenia, brak animacji wysuwu
  2 ticki i 0-tick, gry nie wpinają jeszcze światów
  redstone w mapy, pełne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.18.0, spadające bloki.
  createGravityWorld plus tickGravityWorld i pętlowe
  advanceGravityWorld: piasek, czerwony piasek, żwir,
  podejrzany piasek i żwir, smocze jajo, kowadła i każdy
  betonowy proszek spadają, gdy blok pod spodem jest
  zastępowalny, jako encje z grawitacją 0.04 i oporem 0.02,
  kolumny kaskadują jeden blok na tick i układają się z
  powrotem, lądowanie na pochodni łamie blok w drop itemu,
  proszek dotykający wody twardnieje w beton, podejrzane
  bloki łamią się przy lądowaniu, spadające kowadło rani
  komórkę lądowania za 2 HP na blok po pierwszym, maks. 40
  (hełm ścina ćwierć) i może zdegradować się o stopień,
  spiczasty naciek zadaje 6 na blok, a encje starsze niż
  600 ticków albo 100 ticków w pustce wypadają jako itemy.
  Demo na żywo na stronie PawCraft. Zvendorowane
  bajt-identycznie do Bedwars i Skyblock. Testy 93/93.
  Uczciwe luki: brak bocznego spadania rusztowań, teleportu
  smoczego jaja i łańcuchów stalaktytów, gry nie wpinają
  jeszcze światów grawitacji w mapy, pełne 1:1 nie jest
  deklarowane.

- 2026-12-27: PawCraft 0.17.0, aktualizacje sąsiadów płynów.
  Planowanie napędzają aktualizacje bloków, nie okresowy
  timer: komórka płynu planuje się tylko przy postawieniu,
  gdy ona lub sąsiad się zmienił (popłynął, zanikł, utworzył
  blok, stał się źródłem), albo gdy gra zgłosi zmianę
  solidnego bloku obok przez notifyFluidNeighborUpdate(world,
  x, y, z), co budzi sześciu sąsiadów jedno tempo później i
  nigdy nie opóźnia oczekującego ticka. Uspokojony basen nic
  nie planuje i nie kosztuje ticków, dopóki coś obok się nie
  zmieni, wykopanie ściany albo bruku generatora budzi płyn,
  a usunięcie źródła budzi jego ślad, więc zaczyna się
  zanikanie. Podpięte w przycisk kopania demo i w kopanie
  generatora Skyblock. Zvendorowane bajt-identycznie do
  Bedwars i Skyblock. Testy 89/89. Uczciwe luki: brak
  parytetu kolejności aktualizacji w jednym ticku, gra sama
  musi zgłaszać zmiany solidnych bloków obok płynu, koryto
  Skyblock nadal wstawia komórkę powrotu lawy na ticku lawy,
  pełne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.16.0, podpięcie płynów w pętlę gry.
  advanceFluidWorld(world, dtSeconds) woła renderowana klatka:
  czas klatki staje się całymi tickami gry przy 20 TPS z
  przenoszoną resztą, zacięcie robi najwyżej 5 ticków i
  odrzuca resztę, więc woda trzyma tempo 5 ticków, a lawa 30
  przy każdym fps. Podpięte na żywo w generatorze strony demo
  (requestAnimationFrame, wykop bruk i lawa wraca na własnym
  zegarze) i w pętli Skyblock, gdzie świat generatora ticka
  per klatka, a woda naprawdę wpływa w środkową komórkę.
  Mapy Bedwars nie mają płynu, więc tam świata płynów jeszcze
  nie ma. Zvendorowane bajt-identycznie do Bedwars i Skyblock.
  Testy 86/86. Uczciwe luki: koryto Skyblock nadal traktuje
  komórkę płynącej lawy jako barierę i wstawia komórkę
  powrotu na ticku lawy, komórki planują się okresowo zamiast
  tylko na aktualizacje sąsiadów, pełne 1:1 nie jest
  deklarowane.
- 2026-12-27: PawCraft 0.15.0, planowanie ticków płynów w
  świecie. createFluidWorld i tickFluidWorld idą jeden tick
  gry naraz: woda działa co 5 ticków gry, lawa co 30 w
  overworldzie i co 10 w netherze, każda komórka na własnym
  zaplanowanym ticku od postawienia (setFluidCell), więc
  front przepływu idzie jedną komórkę na tempo, a zanikanie
  i tworzenie źródeł nieskończonej wody też krokują per
  tempo, nigdy per tick gry. Kontakt rozwiązuje się na
  ticku działającego płynu. Zvendorowane bajt-identycznie
  do Bedwars i Skyblock. Testy 83/83. Uczciwe luki: komórki
  planują się okresowo zamiast tylko na aktualizacje
  sąsiadów, podpięcie świata płynów w światach gier jest
  otwarte, pełne 1:1 nie jest deklarowane.
- 2026-12-27: PawCraft 0.14.0, szukanie dziur przez płyny.
  tickFluidFlow ocenia teraz każdy kierunek na boki najkrótszą
  ścieżką, za rogami i ścianami, do dziury (komórki bez
  solidnego podparcia ani tego samego płynu pod spodem). Woda
  patrzy 4 bloki do przodu, lawa 2 w overworldzie i 4 w
  netherze, a płyn dostają tylko kierunki remisujące na
  najbliższą dziurę, więc strumień skręca do spadku i spada
  przez niego zamiast rozlewać się równo; bez dziury w zasięgu
  rozchodzi się na każdą otwartą stronę. Zasady kontaktu
  cobblestone, obsydian i kamień bez zmian. Zvendorowane
  bajt-identycznie do Bedwars i Skyblock. Testy 80/80.
  Uczciwe luki: osobne tempa ticków płynów i podpięcie
  przepływu w światach gier są otwarte, pełne 1:1 nie jest
  deklarowane.
- 2026-12-27: PawCraft 0.13.0, zanikanie płynów. tickFluidFlow
  cofa teraz niepodparty przepływ: płynąca komórka bez zasilania
  (brak tego samego płynu nad nią i brak silniejszego sąsiada
  tego samego płynu) słabnie o jeden poziom na tick i wysycha
  po przekroczeniu maksymalnego poziomu, więc odcięcie źródła
  usuwa ślad zamiast zostawiać go na zawsze. Źródła nigdy nie
  zanikają, kolumny spadające zasilane z góry zostają, pętle
  równych poziomów nie zasilają się nawzajem, a lawa spadająca
  na wodę nadal daje kamień. Tick zwraca listę decayed obok
  formed i flowed. Zvendorowane bajt-identycznie do Bedwars
  i Skyblock. Testy 77/77. Uczciwe luki: brak szukania dziur,
  osobne tempa ticków płynów i podpięcie przepływu w światach
  gier są otwarte, pełne 1:1 nie jest deklarowane.
- 2026-12-27: PawCraft 0.12.0, krok symulacji przepływu płynów.
  tickFluidFlow rozlewa wodę do poziomu 7 i lawę do poziomu 3
  w overworldzie (7 w netherze), najpierw spada w dół, potem
  rozchodzi się na boki, respektuje solidne bloki, wzmacnia
  słabsze komórki tego samego płynu, a wejście w przeciwny płyn
  daje cobblestone, obsydian albo kamień według zasad kontaktu,
  więc wykopana komórka generatora zalewa się znowu. Jeden tick
  na snapshot. Zvendorowane bajt-identycznie do Bedwars
  i Skyblock. Testy 75/75. Uczciwe luki: brak szukania dziur,
  brak zanikania niepodpartego przepływu, osobne tempa ticków
  płynów i podpięcie przepływu w światach gier są otwarte,
  pełne 1:1 nie jest deklarowane.
- 2026-12-27: PawCraft 0.11.0, tworzenie źródeł płynów.
  tickFluidSources robi zasadę nieskończonej wody: płynąca woda
  z co najmniej dwoma sąsiednimi źródłami wody w poziomie, na
  solidnym podparciu albo źródle wody, sama staje się źródłem,
  jeden tick snapshot naraz; lawa nigdy nie tworzy tak źródeł.
  Zvendorowane bajt-identycznie do Bedwars i Skyblock.
  Testy 72/72. Uczciwe luki: gry nadal nie mają symulacji
  przepływu płynów, pełne 1:1 nie jest deklarowane.
- 2026-12-27: PawCraft 0.10.1, osłona przed ujemnym dt. Nieaktualny
  znacznik requestAnimationFrame po wolnym ładowaniu robił ujemne dt
  klatki w Skyblock i tickMovement teleportował gracza pod wyspę,
  w śmierć w voidzie. stepPhysics i tickMovement traktują teraz
  dt <= 0 jako pusty tick, z testem regresji. Zvendorowane
  bajt-identycznie do Bedwars i Skyblock. Testy 71/71.
- 2026-12-27: PawCraft 0.10.0, kontakt płynów i ruch w grach.
  fluidContact i tickFluidInteractions robią zasady generatora
  cobblestone'a: płynąca lawa spotykająca wodę daje cobblestone
  i zostawia źródło lawy, woda na źródle lawy daje obsydian, lawa
  spływająca na wodę daje kamień. tickMovement dostał step assist
  (opts.stepHeight) i jest wołany przez pętle Bedwars i Skyblock:
  sprint, sneak ze strażą krawędzi, pływanie tam, gdzie jest woda,
  i obrażenia od upadku. Skyblock ma działający generator cobble
  na prywatnej wyspie. Testy 70/70. Uczciwe luki: brak symulacji
  przepływu płynów w grach (kanały generatora są stałe), Bedwars
  nie ma wody do pływania, pełne 1:1 nie jest deklarowane.
- 2026-12-27: PawCraft 0.9.0, podpięcie ruchu i pierwszy kawałek
  Deep Freeze (głosowania DAO ruchu i Deep Freeze, 4/4). Ruch:
  sprint na Ctrl w createKeyState, tickMovement zamienia input
  w prędkość (sprint z zasadą głodu i exhaustion, sneak z prędkością
  z wiki, niższą wysokością oczu i strażą krawędzi w stylu Bedrock,
  pływanie z opadaniem, wypływaniem i sprint swim oraz obrażenia od
  upadku liczone od szczytu upadku, z feather falling i miękkim
  lądowaniem). Deep Freeze 26.4, pierwszy kawałek: efekt Freezing
  z rampą 140 ticków do połowy prędkości, niższym skokiem, 1,5 HP
  co 2 sekundy po rampie, skórzanym armorem albo ogniem zerującym
  bez zdejmowania efektu, odpornościami undeadów, śnieżnych golemów,
  niedźwiedzi polarnych i smoków endu, 5x obrażeń dla blaze'a, magma
  cube'a i stridera, zamarzaniem w powder snow przez tickSurvival,
  rzutem lodową kulą (obrażenia od prędkości, cap 4, brak cooldownu),
  Potion of Freezing w grafie warzenia (45 s, lingering 11 s, strzała
  5 s), deskryptorem frostbite (melee Freezing 3 s, szansa ranged,
  dropy, timery konwersji z zimna). Frost HUD z własnymi, ręcznie
  rysowanymi płatkami śniegu i cyjanowymi sercami, demo na żywo na
  stronie PawCraft. Testy 66/66. Checklista:
  docs/deep-freeze-checklist.md. Uczciwe luki: brak lodowych jaskiń,
  zestawów bloków, AI i spawnowania frostbite'a, playlist jukeboxa
  i dźwięków lodu; gry pochodne muszą jeszcze wołać tickMovement
  w swoich pętlach. Pełne 1:1 nie jest jeszcze deklarowane.
- 2026-12-26: PawCraft 0.6.0, kawałek villager NPC (krok PawCraft 1.0
  Stable). Rdzeń villagera według publicznych opisów wiki (Villager,
  Trading, Gossip, Raid, Wandering Trader), tylko liczby faktyczne,
  własne nazwy i ręcznie rysowany design, zero kopiowanych assetów,
  kodu i tekstu. Trzynaście profesji ze stacjami pracy, nitwit
  i bezrobotny, poziomy tradingu novice–master z XP 0/10/70/150/250
  i odznakami kamień/żelazo/złoto/szmaragd/diament, pule ofert per
  profesja, blokada stocku, restock maks. dwa razy dziennie przy
  stacji, ruch cen od popytu, reputacja gossip, zniżka za wyleczenie,
  zniżka Hero of the Village 30–55%, rozmnażanie za 12 punktów
  jedzenia i wolne łóżko, wzrost dziecka 24000 ticków, plan dnia
  praca/zbieranie/sen, helper przywołania iron golema, konwersja
  w zombie zależna od trudności i leczenie weakness + złotym jabłkiem,
  fale raidów 3/5/7, wandering trader z dwiema lamami. Deskryptor
  designu i UI tradingu: wielki nos, monobrew, szata profesji na
  szacie biomu, skrzyżowane ręce, odznaka poziomu, ekran tradingu
  z paskiem XP, animacje kręcenia i kiwania głową, syntezowane hmm
  bez sampli. Sklepikarze Bedwars (ITEM SHOP, TEAM UPGRADES) oraz
  Merchant, Banker, Market Broker i Guide Pawa w Skyblock są podpięci
  pod profesje villagerów. Testy 55/55. Checklista i uczciwe luki:
  docs/mechanics-checklist.md. Pełne 1:1 nie jest jeszcze deklarowane.
- 2026-12-26: PawCraft 0.5.0, kawałek survival i redstone (krok
  PawCraft 1.0 Stable). Prędkości ruchu Java, obrażenia od upadku,
  durability, tarcza i wyłączanie toporem, chunk store, wspólny
  raycast kopania, zdrowie, głód, saturation, exhaustion, jedzenie,
  regen, głodowanie, oddech, krzywa XP i koszty leveli enchantingu,
  punkty armora i toughness, efekty statusu, graf warzenia, podstawy
  tradingu, cykl dnia, helper pogody, zasady spawnu mobów, tiery
  narzędzi, twardość bloków i tabela wybuchów, przepływ płynów,
  ogień, TNT, łóżka i portale. Silnik redstone: moc 0–15, zanik
  dustu, moc silna i słaba, opóźnienie i blokowanie repeatera,
  comparator compare/subtract z czytaniem kontenerów, inwersja
  i wypalanie torcha, pistony, observery, hoppery, dispensery,
  droppery, note blocki, lampy, drzwi, trapdoory, szyny,
  quasi-connectivity. HUD z sercami, pałkami głodu, ikonami armora,
  bąbelkami oddechu, paskiem XP i celownikiem, własne ręcznie
  rysowane kształty pikselowe. Testy 50/50. Checklista i uczciwe
  luki: docs/mechanics-checklist.md. Pełne 1:1 nie jest jeszcze
  deklarowane.
- 2026-12-26: PawCraft 0.4.0, silnik kontenerów i pieca (krok PawCraft
  1.0 Stable). Kontenery to siatki slotów (skrzynia 27, podwójna 54)
  z merge-first add, count, remove i transferami w stylu shift-klika
  do i z inventory gracza; armor i offhand nigdy nie transferują.
  Piec wytapia jedną sztukę na 10 sekund, póki paliwo się pali
  (jeden węgiel = 8 sztuk), zapala paliwo tylko, gdy coś naprawdę
  może się wytopić, traci postęp gotowania przy wymianie/usunięciu
  wsadu i staje bez zjadania wsadu, gdy output jest zablokowany.
  Domyślne tabele wytopu i paliw są w silniku; gry podają własne
  przepisy i paliwa do tickFurnace. Testy 44/44. Pex i senis, jak
  każe prawo DAO.
- 2026-12-26: PawCraft 0.3.0, wspólna fizyka, raycast i helpery
  kopania (DAO #431). Ciało gracza 0,6 szerokości i 1,8 wysokości,
  oczy na 1,62, zasięg 3,0 w stylu survival i 4,5 w stylu creative.
  Nowe eksporty: playerAABB, blockAABB, aabbIntersects, eyePosition,
  lookDirection, voxelRaycast (trawers DDA siatki: komórka, normalna
  ściany, dystans, punkt trafienia), canPlaceBlock (cel stawiania
  pusty i poza ciałem gracza), stepPhysics (kolizja voxeli rozdzielona
  na osie, grawitacja, wykrywanie ziemi i blokowanie ścian),
  miningSeconds, breakStage (etap pękania 0–9), createMiningState
  i tickMining (zmiana celu resetuje postęp). Niszczenie w Bedwars
  oraz stawianie i zasięg w Skyblock chodzą na tych helperach,
  a kopie vendorowane są zsynchronizowane bajt-identycznie. Uczciwe
  limity: to wspólna warstwa helperów, nie pełny ruch 1:1. Gry nadal
  mają własny raycast renderu, prędkości sprint/sneak, pływanie,
  obrażenia od upadku i chunk storage; to przechodzi w kolejnych
  kawałkach.
- 2026-12-25: PawCraft 0.2.1, poprawki core 1:1. removeItem dotyka
  tylko storage, więc armor i offhand nigdy nie są wydawane (countItem
  już tak robił). canFit jest świadome tieru i dokładnie pasuje do
  miejsca addItem. Shift-klik zakłada armor i tarczę po sufiksie id
  (hełm, napierśnik, nogawice, buty, tarcza do offhanda), zamieniając
  z noszonym/trzymanym elementem; mapper armorSlotFor gry może dodać
  własne id. clickSlot odmawia czegokolwiek poza pasującym elementem
  w slocie armora. Shift-klik na output craftingu nie ma sztucznego
  capa jednego stacka: craftuje, aż skończą się składniki albo miejsce
  w storage, a craft, którego cały output się nie mieści, nigdy nie
  jest konsumowany, więc resztki składników zostają w siatce. Pudło
  pickupu jest spójne: PICKUP_BOX to 1 blok poziomo i 1,5 bloku
  pionowo i pickupItemEntities używa dokładnie tego pudła. Uczciwe
  limity: wykrywanie ekwipunku to zasady sufiksów plus opcjonalny
  mapper, nie pełny katalog itemów, a gry pochodne chodzą jeszcze na
  vendorowanych kopiach 0.2.0 do następnej synchronizacji.
- 2026-12-25: PawCraft 0.2.0, audyt według Minecraft Wiki. Rdzeń
  recipe booka (klik wypełnia jeden zestaw, shift-klik wszystkie
  dostępne zestawy, brakujące materiały zwracają ghost layout),
  dystrybucja przeciągania (lewy dzieli równo z resztą na kursorze,
  prawy kładzie po jednym na slot), shift-klik na output capowany do
  jednego pełnego stacka outputu, shift-klik do siatki craftingu,
  F zamienia ręce i slot pod kursorem z offhandem, wzory shaped
  z pustym paddingiem się przesuwają, napełnione wiadra stackują się
  do 1, a count/remove dotykają tylko storage, więc armor i offhand
  nigdy nie są wydawane. Helper UI używa układu Java: kolumna armora,
  podgląd gracza, offhand pod podglądem, przycisk recipe booka
  z wyszukiwaniem, pusty slot outputu, ciągłe sloty oraz ekran stołu
  craftingu bez armora i podglądu. Audyt według stron craftingu,
  inventory, sterowania i recipe booka minecraft.wiki
  i minecraft.fandom.com. Uczciwe limity: katalog przepisów jest per
  gra, nie cały Minecraft, a elementy armora to jeden item napierśnika
  w obu grach.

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
- Ruch 0.9.0–0.12.0: sprint, sneak ze strażą krawędzi, pływanie,
  obrażenia od upadku, step assist, kontakt i przepływ płynów, generator
  cobblestone'a i nieskończona woda, Deep Freeze (Freezing, lodowa kula, Potion of
  Freezing, frostbite) z frost HUD-em oraz osłona przed ujemnym dt.
  Wersja API: `PAWCRAFT_VERSION` to `'0.12.0'`.
- Ręcznie rysowane pikselowe ikony itemów 0.8.0 w `pawcraft-ui.js`
  (`itemIconHTML`, `drawItemIcon`, `hasItemIcon`, `itemIconPixels`):
  własne mapy sprite'ów 16x16 dla narzędzi, armora i jedzenia
  w każdym tierze materiału, zero emoji jako grafiki itemów,
  nieznane id wracają do ikon bloków gry.

Pełna tabela API, źródła mechanik i checklisty są w angielskim
[README.md](README.md) oraz `docs/mechanics-checklist.md`.
Pełne 1:1 nie jest jeszcze deklarowane; luki są wypisane wprost.

## Roadmapa

- 0.1.0: inventory, stacki, klik/shift/zbieranie, crafting 2x2 i 3x3,
  item entities, UI hotbara i inventory, gra szablonowa.
- 0.3.0: fizyka, voxel raycast, helpery stawiania i kopania.
- 0.4.0: silnik kontenerów i pieca z transferami i wytapianiem.
- Ekrany kontenera i pieca w `pawcraft-ui.js` (DAO #576 krok 2),
  przyciski demo na stronie PawCraft, zvendorowane do obu gier.
- 0.7.0: hooki durability (`useHeldItem` zużywa/łamie trzymany stack,
  `blockWithOffhand` blokuje tylko prawdziwą tarczą w offhandzie,
  pula 336, axe disable 5 s, złamana tarcza czyści offhand),
  DAO #576 krok 3.
- 0.8.0: ręcznie rysowane pikselowe ikony itemów w `pawcraft-ui.js`
  (własne mapy 16x16, narzędzia/armor/jedzenie w każdym tierze,
  zero emoji), zvendorowane bajt-identycznie do Bedwars i PawBlock
  (Skyblock).
- 0.9.0–0.12.0: podpięcie ruchu i Deep Freeze, kontakt i przepływ
  płynów, generator cobblestone'a, nieskończona woda, osłona
  przed ujemnym dt.
- Następne: podpięcie ekranów skrzyni/pieca w grach, sterowanie
  dotykowe inventory, wspólne helpery chunków voxeli, gdy Bedwars
  i PawBlock uzgodnią format.
- Później: bindingi PawLang, żeby gry pochodne mogły skryptować
  zasady w PawLang.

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
