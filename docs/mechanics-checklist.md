# PawCraft mechanics checklist

Numbers follow the public wiki model. Own names, own hand drawn
assets, no copied assets, code or text beyond short factual numbers.
Sources: https://minecraft.wiki/w/Tutorial:Hunger_management
https://minecraft.wiki/w/Saturation https://minecraft.wiki/w/Power_component
plus the wiki pages for experience, health, armor, effects, enchanting,
brewing, fluid, fire, TNT, pistons, hoppers, repeaters and comparators
on minecraft.wiki. Full 1:1 is not claimed until every row is done
and wired into a game, not only present as core helpers.

## Done in core, tested
- Inventory 27+9, armor, offhand, stacks, click/shift/drag/gather,
  crafting 2x2 and 3x3, recipe book, item entities, containers,
  furnace (0.2.0 to 0.4.0).
- Movement speeds walk/sprint/sneak/swim/fly, fall damage, shield
  block and axe disable, durability and Unbreaking, chunk store,
  shared pick raycast (0.5.0).
- Health, hunger 20, saturation, exhaustion, eating values, sprint
  blocked at 6 or below, regen at 18+, fast regen at full hunger,
  starvation by difficulty, breath 300 ticks and drowning (0.5.0).
- XP curve three bands, level from points, spend levels, death drop
  cap 100, orb splitting, enchanting offers 1/2/3 levels and lapis.
- Armor points/toughness sets and Java reduction formula, status
  effects apply/tick, brewing graph, villager trade stock/demand,
  day cycle 24000 ticks and sleeping window, weather helper, mob
  spawn light/cap/distance rules, tool tiers and mining levels,
  block hardness/blast table, fluid level flow, fire spread chance,
  TNT fuse 80 ticks and explosion falloff, bed respawn, portal size.
- Redstone: power 0-15, dust decay 1 per block, strong and weak
  power, repeater delay 1-4 redstone ticks, refresh to 15, side
  locking, comparator compare/subtract and container reading,
  torch inversion and burnout, piston and sticky piston push 12,
  observer pulse, hopper 8 tick transfer and powered lock,
  dispenser/dropper/note/TNT rising edge triggers, lamp, door,
  trapdoor and powered/activator/detector rail powered state,
  quasi-connectivity for pistons/dispensers/droppers (Java model).

## Remaining, honest gaps
- Game wiring: Bedwars and Skyblock still own render raycast,
  sprint/sneak input, swimming, chunk rendering and mob AI. Core
  helpers are vendored and re-exported, full in-game use is staged.
- Hypixel rules differ: Bedwars hunger does not drain in matches,
  Skyblock hunger and XP are custom. Core hunger/XP is vanilla
  model, games opt in per mode.
- Redstone: no block update order parity, no 0-tick, no BUD beyond
  quasi-connectivity check, dust does not climb slopes, rails do
  not move carts, hopper item filtering and comparator reading of
  every special block are not done, piston does not move tile
  entities or break fragile blocks.
- Enchanting table offers are level math, not the full enchantment
  pool, weights and incompatibilities. Brewing has no stand timing,
  fuel or splash/lingering areas. Trading has no villager AI,
  professions, gossip or curing discounts.
- Fluids have no source creation rules, lava/water interaction or
  swimming physics in games. Fire has no block burn table in games.
  Weather has no rain rendering or lightning. Portals do not link
  dimensions. Mob spawning has no pack, biome or despawn rules.
- UI: HUD, hotbar, inventory, crafting, container and furnace
  screens exist in PawCraft UI. Enchanting, brewing, trading,
  anvil, beacon and cartography screens are not built yet.
