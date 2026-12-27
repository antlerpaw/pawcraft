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
- Piston push rules (0.19.0): pistonPushClass/pistonCanPull,
  immovable and block entity holders stop the piston, fragile
  blocks break into drops, glazed terracotta push no pull,
  rails/carpets need support after the push, 12 limit with
  piston-blocked events, live demo.
- Thrown potion projectile (0.24.0): throwPotion,
  tickThrownPotion and advanceThrownPotion. Power 0.5 blocks per
  tick, 20 degrees above look pitch, triangular spread 0.0172275
  before scaling, thrower velocity added except Y on ground,
  gravity 0.05, drag 0.99, acceleration-drag-position tick order,
  0.25 bottle, block or entity impact (hitbox inflated 0.3)
  bursts into splash falloff or a lingering cloud, demo.
- Tipped arrows and Brick Pass cosmetics (0.23.0):
  craftTippedArrows (8 arrows around 1 lingering potion make 8),
  tippedArrowEffect (1/8 drinkable duration floor ticks, instant
  full, bow power ignored), createTippedArrow, tickTippedArrow
  (ground tip fades at 600 ticks), hitTippedArrow applies.
  Brick Pass: createBrickPass, awardBrickPassXp (play sources
  only, purchase and lootbox refused), claimBrickPassTier,
  brickPassCosmetics, equipCosmetic. 10 free tiers, own
  cosmetics only, gameplay:false, price:null, demo.
- Splash and lingering areas (0.22.0): splashPotionEffect,
  splashPotionTargets, createLingeringCloud, tickLingeringCloud
  and advanceLingeringCloud. Splash radius 4 with linear falloff
  to 0, direct hit full, closest hitbox point distance, 1/20 s
  rounding, 1 s floor, instant potency scaling. Lingering cloud
  wait 10 ticks, radius 3 to 0 over 600 ticks, reapply every 20
  ticks at 1/4 duration or half instant potency, 0.5 radius per
  use, gunpowder and dragon breath keep the effect id, demo.
- Brewing stand (0.21.0): createBrewingStand, tickBrewingStand
  and advanceBrewingStand, 400 ticks per brew, 3 bottles share
  1 ingredient, 20 fuel charges per blaze powder spent only on
  brew start, idle burns nothing, ingredient swap resets, demo.
- Slime and honey structures (0.20.0): pistonStructure and
  stickySticksTo, side blocks drag on push and sticky pull,
  chained through the same sticky block, slime and honey never
  stick to each other, glazed never sticks, immovable and
  fragile neighbours stay, blocked member or 13th member stops
  the whole structure, empty retract with blocker, live demo.

## Remaining, honest gaps
- Game wiring: Bedwars and Skyblock still own render raycast, chunk
  rendering and mob AI. Sprint, sneak, swimming and fall damage now
  have one shared tickMovement in core (0.9.0), vendored byte
  identical, but the games still need to call it in their own loops
  instead of their local speed constants.
- Hypixel rules differ: Bedwars hunger does not drain in matches,
  Skyblock hunger and XP are custom. Core hunger/XP is vanilla
  model, games opt in per mode.
- Redstone: no block update order parity, no 0-tick, no BUD beyond
  quasi-connectivity check, dust does not climb slopes, rails do
  not move carts, hopper item filtering and comparator reading of
  every special block are not done. Piston fragile breaking,
  immovable and block entity holders, glazed push no pull and
  rail support landed in 0.19.0 and slime/honey sticky
  structures in 0.20.0; still no entity pushing, launching or
  suffocation, 2 tick extension or 0-tick.
- Enchanting table offers are level math, not the full enchantment
  pool, weights and incompatibilities. Brewing stand timing and fuel landed in 0.21.0 and
  splash/lingering areas in 0.22.0, tipped arrows plus Brick
  Pass cosmetics in 0.23.0 and the thrown bottle projectile in
  0.24.0; a brewing screen is not done, games do not throw
  potions or shoot tipped arrows or
  show the Brick Pass track yet. Villager offer pools are a representative subset, not every wiki trade.
- Fluids: source creation (0.11.0), flow step (0.12.0), decay
  (0.13.0), hole seeking (0.14.0) and per-fluid tick scheduling
  in a fluid world (0.15.0, water 5 game ticks, lava 30
  overworld and 10 nether) and frame-loop wiring
  (advanceFluidWorld, 0.16.0: dt to 20 TPS, hitch cap, live in
  the demo page and the Skyblock generator loop; Bedwars maps
  have no fluid yet) and neighbour-update scheduling
  (0.17.0: notifyFluidNeighborUpdate, settled fluid schedules
  nothing, mining wakes neighbours, no periodic reschedule)
  are core rules, but there is no
  swimming physics beyond tickMovement and the Skyblock trough
  still inserts its lava reflow cell on the lava tick.
- Falling blocks (0.18.0): gravity blocks fall as entities
  (0.04 gravity, 0.02 drag), column cascade, torch landing
  drop, concrete powder solidifies in water, suspicious
  blocks break, anvil landing damage 2 per block after the
  first capped at 40 with helmet cut and stage degradation,
  dripstone 6 per block, 600 tick age and 100 tick void
  drops, frame-loop wiring and live demo. Gaps: scaffolding
  sideways fall, dragon egg teleport, stalactite chains,
  games do not wire gravity worlds into their maps yet.
  Fire has
  no block burn table in games.
  Weather has no rain rendering or lightning. Portals do not link
  dimensions. Mob spawning has no pack, biome or despawn rules.
- UI: HUD, hotbar, inventory, crafting, container and furnace
  screens exist in PawCraft UI. Enchanting, brewing, anvil, beacon and cartography screens are not built yet. Trading screen built in 0.6.0.

## Villagers 0.6.0, wiki sources
- https://minecraft.wiki/w/Villager https://minecraft.wiki/w/Trading
  https://minecraft.wiki/w/Gossip https://minecraft.wiki/w/Raid
  https://minecraft.wiki/w/Wandering_Trader
- Done: thirteen professions with workstations, nitwit, unemployed,
  levels novice to master XP 0/10/70/150/250, badges stone iron gold
  emerald diamond, offer pools, stock lock, restock twice per day,
  demand, gossip reputation and sharing, cure discount, Hero discount
  30 to 55 percent, breeding 12 food points plus free bed, cooldown
  6000 ticks, baby growth 24000 ticks, schedule, golem helper, zombie
  conversion by difficulty, cure weakness plus golden apple 3600 to
  6000 ticks, raid waves 3/5/7, wandering trader two llamas, design
  big nose unibrow robe profession plus biome arms crossed badge,
  trading UI, hmm synth.
- Gaps: villager AI pathfinding, bed and workstation claiming in
  world, panic, meeting point, raid spawning in games, full wiki
  trade catalog with random ranges. Blocks, items, biomes, structures
  catalogs remain per game subsets.

## Movement and Deep Freeze 0.9.0, wiki sources
- https://minecraft.wiki/w/Fourth_Drop_2026
  https://Minecraft.wiki/w/Freezing
- Done: Ctrl sprint key, tickMovement sprint, sneak with edge guard
  and eye height, swimming sink and swim up and sprint swim, fall
  damage on landing. Freezing effect ramp, damage, leather and fire
  nullify, immunities, 5x vulnerable, powder snow source, ice ball,
  Potion of Freezing brewing, frostbite descriptor, melee, drops and
  cold conversions, frost HUD. Per item status and remaining gaps:
  docs/deep-freeze-checklist.md (4 done core, 3 partial, 12 missing,
  1 N/A of 20).
