**English** · [Polski](README.pl.md)

# PawCraft

Common Minecraft clone framework for Antler & Paw derived games.
Hand coded, zero dependencies, no copied Minecraft assets, textures or code.
Mechanics follow the public wiki descriptions linked below.

Live demo and template: https://antlerpaw.github.io/pawcraft/

Derived games:

- Bedwars: https://antlerpaw.github.io/bedwars/ (repo `antlerpaw/bedwars`)
- PawBlock (Skyblock): https://antlerpaw.github.io/skyblock/ (repo `antlerpaw/skyblock`)

The point: one shared base so every Minecraft derived game gets a real slot
inventory, stacking, crafting and dropped item entities instead of preset
equipment, and a new derived game is mostly world plus rules.

## News

- 2026-12-29: PawCraft 0.84.0, item frame use.
  itemFrameUse, createItemFrame, itemFrameBreak,
  itemFrameSignal and ITEM_FRAME constants (wiki Item
  Frame, Java model): 8 sticks around leather yield 1,
  stack 64; frame plus glow ink sac yields a glow frame.
  Entity attached to any supported face, including floor
  and ceiling. Support loss drops frame and contents.
  Insert one item, then rotate in eight 45-degree steps;
  filled maps turn visually by 90 degrees per use, fill
  the face and show a green marker. Comparator through
  support reads 0 empty, otherwise 1 to 8. Hit pops the
  item, then breaks the empty frame; creative drops nothing.
  Explosion, fire and lava destroy both in this model.
  Pick-block returns the displayed item. Glow displays it
  full-bright with no border and emits no light; invisible
  is a command-only flag. Demo on the PawCraft page.
  Tests 215/215. Gaps: rendering, sounds, map rendering,
  world attachment wiring, vendored copies in Bedwars and
  Skyblock await sync; full 1:1 is not claimed.
- 2026-12-29: PawCraft 0.83.0, armor stand use.
  armorStandUse plus createArmorStand,
  armorStandBreak, armorStandSlotFor and the
  ARMOR_STAND constants (wiki Armor Stand page,
  Java model): shaped 6 sticks plus 1 smooth
  stone slab, plain stone slab refused, yield 1,
  stack 16. Entity not block, 0.5 wide, 1.975
  high, gravity, pistons and water move it,
  cactus harmless. Facing snaps to 8 directions.
  Java no arms by default, arms and poses from
  commands; with arms any item in main hand.
  Wearable use equips and swaps by slot: heads,
  carved pumpkin and banners on head, elytra on
  chest, leggings, boots. Empty-hand take by
  aimed slot, dispenser equips wearables only,
  name tag renames, no GUI. First hit wobbles,
  second quick hit or arrow breaks dropping the
  stand plus everything worn; explosion or
  firework drops equipment only. Demo on the
  PawCraft page. Tests 214/214. Gaps: Bedrock
  13 poses, command NBT beyond arms flag,
  rendering, sounds, games placing stands,
  vendored copies in Bedwars and Skyblock still
  await sync, full 1:1 is not claimed.
- 2026-12-29: PawCraft 0.82.0, chest boat use.
  chestBoatUse plus createChestBoat,
  chestBoatBreak, chestBoatItemId and the
  CHEST_BOAT constants (wiki Boat page, Java
  model): shapeless 1 boat plus 1 chest yield
  1 boat with chest of the boat wood, bamboo
  raft gives a chest raft, fits a 2x2 grid.
  Stack 1, 1.375 wide, 0.5625 high, renewable,
  fuel 60 s in a furnace (30 s smoker or blast
  furnace) for up to 6 items. The chest takes
  the second seat: 27 slots like a single
  chest and only 1 passenger. Use rides,
  sneak-use outside or the inventory key while
  riding opens the chest; opening or breaking
  angers nearby piglins. Hoppers above, below
  or beside fill and drain it, one boat across
  9 hoppers splits a load. Rowing, surfaces,
  sinking, leads, fall damage and the damage
  over 40 break follow plain boat rules.
  Breaking drops 1 boat with chest plus all
  contents, creative one hit with no drop.
  Demo on the PawCraft page. Tests 213/213.
  Gaps: world physics loop, currents,
  dolphins, sounds, loot tables, games placing
  chest boats, vendored copies in Bedwars and
  Skyblock still await sync, full 1:1 is not
  claimed.
- 2026-12-29: PawCraft 0.81.0, boat use.
  boatUse plus createBoat, boatBreak, boatItemId
  and the BOAT constants (wiki Boat page, Java
  model): 5 matching Overworld planks in a U
  yield 1 boat, bamboo a raft, crimson and
  warped cannot. Stack 1, 1.375 wide, 0.5625
  high, renewable, flammable, fuel 60 s in a
  furnace (30 s smoker or blast furnace) for
  up to 6 items. Holds 2 riders, use enters,
  sneak exits, look arc 210 degrees, no hunger
  drain, fall damage nullified. Mobs narrower
  than the boat, neither aquatic nor ambient,
  board on collision and cannot exit or steer;
  a player-ridden boat picks up no mob. Leads
  attach but do nothing while a player rides.
  Rowing thrust 0.04 blocks per tick squared,
  reverse one eighth, torque 1 degree per tick
  squared; slipperiness water and air 0.9,
  underwater 0.45, ice 0.98, blue ice 0.989,
  land 0.6, so top speeds water 8, ice 40,
  blue ice about 72.7, land 2 blocks a second.
  Downward flow or magma bubble columns sink
  it and expel riders, soul sand bubbles push
  it back up, underwater expels everyone, lily
  pads break on contact. No health: damage
  adds 10 per HP, decays 1 per tick, over 40
  destroys it into the boat item, creative
  breaks in one hit with no drop. Demo on the
  PawCraft page. Tests 212/212. Gaps: world
  physics loop, currents, dolphins, sounds,
  loot tables, chest boat next, games placing
  boats, vendored copies in Bedwars and
  Skyblock still await sync, full 1:1 is not
  claimed.
- 2026-12-29: PawCraft 0.80.0, spawner minecart use.
  spawnerMinecartUse plus createSpawnerMinecart,
  spawnerMinecartBreak and the SPAWNER_MINECART
  constants (wiki Spawner Minecart page, Java
  model): 0.98 wide, 0.7 high, 4 health. Cannot
  be crafted or obtained as an item, not even
  /give: only /summon or external tools. Placed
  on any rail, cannot be ridden. The spawner
  acts like a monster spawner block at the cart
  position: active only while a non-spectator
  player is within RequiredPlayerRange (16),
  Delay counts down in range only, then it
  attempts SpawnCount (4) spawns in a 9x3x9
  volume (SpawnRange 4). At MaxNearbyEntities
  (6) nearby of the same entity nothing spawns
  and the delay still resets; with no valid
  spot it retries every tick. After a spawn the
  delay resets randomly to 200 to 799 ticks
  (MinSpawnDelay to MaxSpawnDelay-1); Delay -1
  resets once a player is in range. The entity
  cannot be set with spawn eggs, only commands
  or NBT; default pig. Breaking drops only 1
  plain minecart, the spawner is lost. Caller
  supplies player distance, nearby count and
  valid spots; rng injectable. Demo on the
  PawCraft page. Tests 211/211. Gaps: cart
  physics loop, slopes, collisions, spawn
  position search, light rules, loot tables and
  games placing carts are not modeled, vendored
  copies in Bedwars and Skyblock still await
  sync, full 1:1 is not claimed.
- 2026-12-29: PawCraft 0.79.0, command block minecart use.
  commandBlockMinecartUse plus
  createCommandBlockMinecart,
  commandBlockMinecartBreak,
  commandBlockMinecartSignal and the
  COMMAND_BLOCK_MINECART constants (wiki Command
  Block Minecart page, Java model): epic, stack 1,
  0.98 wide, 0.7 high, 4 health, not renewable.
  No crafting recipe, not even minecart plus
  command block: only /give, /summon, or Operator
  Utilities with cheats on. Placed on any rail,
  cannot be ridden. Visually impulse, but on a
  powered activator rail it runs its command once
  every 4 game ticks at the cart coordinates
  until it leaves the rail; the tick remainder
  carries between calls and an unpowered rail
  resets it. A detector rail comparator reads the
  stored success count (signal capped at 15),
  which only updates on activator activation.
  Command, LastOutput (kept even when
  commandBlockOutput is off, with timestamp) and
  TrackOutput are modeled; editing needs an
  operator. Breaking drops only 1 plain minecart,
  the command block and command are lost. The
  model never executes the command string: the
  caller supplies the result per activation, like
  a host running its own command engine. Demo on
  the PawCraft page. Tests 210/210. Gaps: cart
  physics loop, slopes, collisions, the command
  language, GUI, loot tables and games placing
  carts are not modeled, vendored copies in
  Bedwars and Skyblock still await sync, full
  1:1 is not claimed.
- 2026-12-29: PawCraft 0.78.0, TNT minecart use.
  tntMinecartUse plus createTntMinecart,
  tntMinecartBreak and the TNT_MINECART
  constants (wiki TNT Minecart page, Java
  model): shapeless TNT plus minecart yields 1,
  stack 1, 0.98 wide, 0.7 high, 4 health. Placed
  on any rail, cannot be ridden. A powered
  activator rail primes it with an 80 tick (4
  second) fuse; fire, lava, an explosion or
  being destroyed while moving prime it with a
  random 0 to 39 tick delay. Instant detonation
  on a fall over 3 blocks landing off rails, a
  fast corner into a solid block or entity,
  being pressed into a block or entity with
  velocity, or a flaming arrow. Explosion power
  is base 4 plus a random bonus up to min(7.5,
  1.5 times velocity), at most 11.5 at speed 5
  or more; fall uses fall distance over 10, a
  flaming arrow uses arrow speed, activator and
  damage priming use horizontal velocity.
  Activator detonation does not destroy its rail
  or support. Normal break drops 1 TNT minecart,
  primed or exploded drops nothing. It bounces
  off other minecarts and cannot link to a
  furnace minecart. Random fuse and bonus take
  an injectable rng. Demo on the PawCraft page.
  Tests 209/209. Gaps: cart physics loop,
  slopes, collision shapes, the explosion itself
  and block damage, loot tables and games
  placing carts are not modeled, vendored copies
  in Bedwars and Skyblock still await sync, full
  1:1 is not claimed.
- 2026-12-29: PawCraft 0.77.0, hopper minecart use.
  hopperMinecartUse plus createHopperMinecart,
  hopperMinecartBreak, hopperMinecartSignal and
  the HOPPER_MINECART constants (wiki Hopper
  Minecart page, Java model): shapeless hopper
  plus minecart yields 1, stack 1, 0.98 wide,
  0.7 high, 4 health. Placed on any rail,
  cannot be ridden, use opens 5 slots like a
  hopper. Enabled by default: collects dropped
  items it passes over or near (pickup box 1
  block horizontal, 1.5 vertical, pickup delay
  respected, as much as fits) and pulls 1 item
  per game tick from the container above, no 8
  tick hopper cooldown. A powered activator
  rail disables it until an unpowered one
  enables it again; disabled it neither
  collects nor pulls, though droppers still
  insert and a hopper below still extracts.
  Comparator fullness 0 empty else 1 plus 14
  times average over 5 slots, load drag like a
  chest minecart, breaking drops 1 hopper
  minecart plus contents. Demo on the PawCraft
  page. Tests 208/208. Gaps: cart physics loop,
  slopes, collisions, collecting through blocks
  above, loot tables and games placing carts
  are not modeled, vendored copies in Bedwars
  and Skyblock still await sync, full 1:1 is
  not claimed.
- 2026-12-29: PawCraft 0.76.0, furnace minecart use.
  furnaceMinecartUse plus createFurnaceMinecart,
  furnaceMinecartBreak and the FURNACE_MINECART
  constants (wiki Minecart with Furnace page,
  Java model): shapeless furnace plus minecart
  yields 1, stack 1, 0.98 wide, 0.7 high, 4
  health, drops 1 furnace minecart. Placed on
  any rail, cannot be ridden, no GUI. Only
  coal or charcoal fuel it, coal block and
  blaze rod refused, consumed at once, moving
  in the clicked direction. Each fuel adds
  3600 ticks (180 seconds), cap 32767 ticks.
  Powered speed is a constant 4 blocks a
  second, 720 blocks per fuel, never faster
  downhill or on powered rails, never slower
  uphill or hauling carts; pulling caps at 4
  carts. Demo on the PawCraft page. Tests
  207/207. Gaps: cart physics loop, slopes,
  collisions, train coupling and games placing
  carts are not modeled, vendored copies in
  Bedwars and Skyblock still await sync, full
  1:1 is not claimed.
- 2026-12-29: PawCraft 0.75.0, chest minecart use.
  chestMinecartUse plus createChestMinecart,
  chestMinecartBreak, chestMinecartSignal and
  the CHEST_MINECART constants (wiki Chest
  Minecart page, Java model): shapeless chest
  plus minecart yields 1, stack 1, 0.98 wide,
  0.7 high, 4 health. Placed on any rail,
  cannot be ridden, use opens 27 slots like a
  single chest even with a solid block above.
  Hoppers below extract one item, droppers
  facing its space insert, a detector rail
  comparator reads fullness 0 empty else 1
  plus floor(14 times average slot fullness),
  and load raises momentum loss. Breaking
  drops 1 chest minecart plus contents. Demo
  on the PawCraft page. Tests 206/206. Gaps:
  cart physics loop, slopes, collisions, loot
  tables and games placing carts are not
  modeled, vendored copies in Bedwars and
  Skyblock still await sync, full 1:1 is not
  claimed.
- 2026-12-29: PawCraft 0.74.0, minecart use.
  minecartUse plus createMinecart,
  minecartBreak and the MINECART constants
  (wiki Minecart page, Java model): crafted
  from 5 iron ingots in a U, yields 1, stack
  1, 0.98 wide, 0.7 high, drops 1 minecart.
  Placed only on a rail, carries one rider,
  top speed 8 blocks a second per axis. One
  pickaxe, sword or axe hit drops it, cactus
  contact and arrows destroy it into a drop.
  Chest, furnace, hopper and TNT variants
  craft from minecart plus the block and
  cannot be ridden. Demo on the PawCraft
  page. Tests 205/205. Gaps: cart physics
  loop, slopes, collisions, dispenser
  placement in world and games placing carts
  are not modeled, vendored copies in
  Bedwars and Skyblock still await sync,
  full 1:1 is not claimed.
- 2026-12-28: PawCraft 0.73.0, rail use.
  railUse plus createRail, railBreak,
  railCurved and the RAIL constants (wiki
  Rail page, Java model): crafted from 6
  iron ingots and 1 stick, yields 16,
  hardness 0.7, blast resistance 0.7, stacks
  to 64, pickaxe correct but any tool drops
  it. Top of a solid block only, straight,
  slanted or curved, only regular rail
  curves. Cart passes, friction slows it,
  empty carts drag more. Fragile: support
  loss, piston and water drop it, lava
  destroys it. Demo on the PawCraft page.
  Tests 204/204. Gaps: auto rail joining,
  cart physics loop, wiring, world and games
  placing rails are not modeled, vendored
  copies in Bedwars and Skyblock still await
  sync, full 1:1 is not claimed.
- 2026-12-28: PawCraft 0.72.0, activator rail use.
  activatorRailUse plus createActivatorRail,
  activatorRailBreak, activatorRailActive and
  the ACTIVATOR_RAIL constants (wiki Activator
  Rail page, Java model): crafted from 6 iron
  ingots, 2 sticks and 1 redstone torch,
  yields 6, hardness 0.7, blast resistance
  0.7, stacks to 64, pickaxe is the correct
  tool but any tool or hand drops itself.
  Placed only on top of a full solid block,
  straight or slanted, never curved. Power
  propagates through connected activator
  rails up to 8 from the source. Active
  shakes and ejects riders, primes TNT
  minecarts with a 4 second fuse, disables
  hopper minecarts until an inactive rail
  enables them, runs command block minecarts
  every 4 game ticks. Inactive only enables
  hopper minecarts. Fragile: support loss,
  piston and water drop it, lava destroys it
  with no drop, breaking drops itself. Live
  demo on the PawCraft page. Tests 203/203.
  Honest gaps: rail joining, cart physics,
  explosion, redstone wiring, world placement
  and games placing rails are not modeled
  here, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not
  claimed.
- 2026-12-28: PawCraft 0.71.0, detector rail use.
  detectorRailUse plus createDetectorRail,
  detectorRailBreak, detectorRailSignal,
  detectorRailComparator and the DETECTOR_RAIL
  constants (wiki Detector Rail page, Java
  model): crafted from 6 iron ingots, 1 stone
  pressure plate and 1 redstone dust, yields 6,
  hardness 0.7, blast resistance 0.7, stacks
  to 64, pickaxe is the correct tool but any
  tool or hand drops itself. Placed only on
  top of a full solid block, straight or
  slanted, never curved. A minecart on it
  emits redstone 15 to adjacent blocks and
  powers adjacent powered and activator rails;
  no cart, signal 0. A comparator facing away
  reads a container cart: 0 empty, else 1 plus
  14 times the fullness fraction. Fragile:
  support loss, piston and water drop it, lava
  destroys it with no drop, breaking drops
  itself. Live demo on the PawCraft page.
  Tests 202/202.
  Honest gaps: rail joining, cart physics,
  redstone wiring, world placement and games
  placing rails are not modeled here,
  vendored copies in Bedwars and Skyblock
  still need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.70.0, powered rail use.
  poweredRailUse plus createPoweredRail,
  poweredRailBreak, poweredRailActive and the
  POWERED_RAIL constants (wiki Powered Rail
  page, Java model): crafted from 6 gold
  ingots, 1 stick and 1 redstone dust, yields
  6, hardness 0.7, blast resistance 0.7,
  stacks to 64, pickaxe is the correct tool
  but any tool or hand drops itself. Placed
  only on top of a full solid block, straight
  or slanted, never curved. Power propagates
  through connected powered rails up to 8
  away from the source, so one source lights
  up to 17 in a line. Active boosts a moving
  minecart by 0.06 per tick up to 8 blocks a
  second per axis and launches a still cart
  away from a facing solid block; inactive
  brakes it, usually to a stop within one
  block. Fragile: support loss, piston and
  water drop it, lava destroys it with no
  drop, breaking drops itself. Live demo on
  the PawCraft page. Tests 201/201.
  Honest gaps: rail joining, cart physics,
  redstone wiring, world placement and games
  placing rails are not modeled here,
  vendored copies in Bedwars and Skyblock
  still need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.69.0, tripwire hook use.
  tripwireHookUse plus createTripwireHook,
  tickTripwireHook, tripwireHookBreak,
  tripwireHookSignal and the TRIPWIRE_HOOK
  constants (wiki Tripwire Hook page, Java
  model): crafted from 1 iron ingot above 1
  stick above 1 any planks, yields 2,
  hardness 0, blast resistance 0, stacks to
  64, breaks instantly with any tool or
  hand. Attaches to the side of a block,
  horizontal facing, support required. Two
  hooks facing each other at the same level
  joined by a straight horizontal line of 1
  to 40 string arm the circuit; while any
  entity touches the string both hooks emit
  15, strongly powering their attachment
  blocks, and the signal stops when the
  string is clear. Breaking the string
  without shears activates the hooks for
  10 game ticks, shears cut it silently.
  Fragile: support loss, piston push or pull
  and water drop it, lava destroys it with
  no drop, breaking drops itself. Live demo
  on the PawCraft page. Tests 200/200.
  Honest gaps: redstone wiring, world
  placement and games placing hooks are not
  modeled here, vendored copies in Bedwars
  and Skyblock still need the sync, full 1:1
  not claimed.
- 2026-12-28: PawCraft 0.68.0, redstone torch use.
  redstoneTorchUse plus createRedstoneTorch,
  tickRedstoneTorch, redstoneTorchUpdate,
  redstoneTorchBreak, redstoneTorchSignal and
  the REDSTONE_TORCH constants (wiki Redstone
  Torch page, Java model): crafted from 1
  redstone dust above 1 stick, yields 1,
  hardness 0, blast resistance 0, stacks to
  64, light 7 lit and 0 unlit or burned out.
  Placed on top of a block or on its side,
  never underside or ceiling, support
  required. Lit emits 15, strongly powering
  the block above and weakly adjacent blocks
  except the attachment block. Attachment
  power turns it off after 1 redstone tick
  (2 game ticks), removing power turns it
  back on after the same delay, held input
  never retoggles. More than 8 toggles within
  60 game ticks burns it out with fizz and
  smoke, input ignored until a block update
  relights it while the attachment is
  unpowered and clears the toggle history.
  Fragile: support loss, piston push or pull
  and water drop it, lava destroys it with no
  drop, breaking drops itself. Live demo on
  the PawCraft page. Tests 199/199.
  Honest gaps: redstone wiring, world
  placement and games placing torches are not
  modeled here, vendored copies in Bedwars
  and Skyblock still need the sync, full 1:1
  not claimed.
- 2026-12-28: PawCraft 0.67.0, pressure plate use.
  pressurePlateUse plus createPressurePlate,
  tickPressurePlate, pressurePlateBreak,
  pressurePlateSignal and the PRESSURE_PLATE
  constants (wiki Pressure Plate page, Java
  model): crafted from 2 matching material side
  by side (planks, stone, polished blackstone,
  gold ingots for light weighted, iron ingots
  for heavy weighted), hardness 0.5, blast
  resistance 0.5, stacks to 64, sits only on
  top of a support block. Non-solid, 1/16 block
  high inactive and 1/32 active. Stone kinds
  detect only players, mobs and armor stands;
  wooden and weighted kinds detect all entities
  except snowballs, spectators and markers.
  Stone and wooden emit 15, light weighted
  emits the entity count capped at 15, heavy
  weighted emits ceil(count/10) capped at 15,
  weakly powering direct neighbors and strongly
  the block below. After the last entity leaves
  it releases after 20 game ticks, weighted
  after 10. Water and lava do not break it.
  Fragile: a piston push or pull and losing the
  support drop it, breaking drops itself. Live
  demo on the PawCraft page. Tests 198/198.
  Honest gaps: redstone wiring, world placement
  and games placing plates are not modeled here,
  vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.66.0, button use.
  buttonUse plus createButton, tickButton,
  buttonBreak, buttonSignal and the BUTTON
  constants (wiki Button page, Java model): stone
  from 1 stone, wooden from 1 plank, polished
  blackstone from 1 polished blackstone, hardness
  0.5, blast resistance 0.5, stacks to 64,
  attaches to floor, wall or ceiling with a
  horizontal facing and needs that support.
  Right-click presses: signal 15, strongly
  powering the attached block and weakly the
  other adjacent blocks, releasing itself after
  10 game ticks for stone kinds or 15 for wooden.
  Pressing again while pressed does nothing and
  does not extend the pulse. An arrow or trident
  stuck in a wooden button keeps it pressed until
  the projectile is gone, stone kinds ignore
  projectiles, sneak-placing does not press.
  Press and release are block updates an observer
  sees. Fragile: a piston push or pull drops it
  instead of moving it, losing the support drops
  it too, breaking drops itself. Live demo on the
  PawCraft page. Tests 197/197. Honest gaps:
  redstone wiring, world placement and games
  placing buttons are not modeled here, vendored
  copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.65.0, lever use.
  leverUse plus createLever, leverBreak,
  leverSignal and the LEVER constants (wiki Lever
  page, Java model): crafted from 1 stick over
  1 cobblestone, hardness 0.5, blast resistance
  0.5, any tool or hand mines it and it drops
  itself, stacks to 64, attaches to floor, wall or
  ceiling with a horizontal facing and needs that
  support block. Right-click toggles instantly, no
  delay, and stays until toggled again: on emits
  signal 15, off emits 0, strongly powering the
  attached block and weakly powering the other
  adjacent blocks. Toggling is a block update an
  observer sees, projectiles do not toggle it and
  sneak-placing does not either. Fragile: a piston
  push or pull drops it instead of moving it, and
  losing the support drops it too, breaking drops
  itself. Live demo on the PawCraft page. Tests
  196/196. Honest gaps: redstone wiring, world
  placement and games placing levers are not
  modeled here, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not
  claimed.
- 2026-12-28: PawCraft 0.64.0, redstone comparator use.
  comparatorPower plus createComparator,
  tickComparator, comparatorBreak, comparatorUse,
  comparatorSignal, comparatorOutputFor and the
  COMPARATOR constants (wiki Redstone Comparator
  page, Java model): crafted from 3 redstone
  torches, 1 nether quartz and 3 stone, hardness 0,
  blast resistance 0, a pickaxe mines it and it
  drops itself, stacks to 64, faces one of
  4 horizontal directions and needs a solid block
  below for support. Caller-input model: the rear
  signal (or a container signal from behind) and
  the side signals, the stronger side wins.
  Compare mode emits the rear strength when rear is
  at least the side, else 0; subtract mode emits
  rear minus side floored at 0; right-click toggles
  the mode. Only the front emits and strength is
  preserved, never refreshed to 15. Output changes
  wait 1 redstone tick (2 game ticks). Fragile:
  a piston push or pull drops it instead of moving
  it, and losing the support below drops it too,
  breaking drops itself. Live demo on the PawCraft
  page. Tests 195/195. Honest gaps: redstone
  wiring, world placement, reading a container
  itself and games placing comparators are not
  modeled here, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not
  claimed.
- 2026-12-28: PawCraft 0.63.0, redstone repeater use.
  repeaterPower plus createRepeater, tickRepeater,
  repeaterBreak, repeaterUse, repeaterSignal and
  the REPEATER constants (wiki Redstone Repeater
  page, Java model): crafted from 3 stone,
  2 redstone torches and 1 redstone dust, hardness
  0, blast resistance 0, a pickaxe mines it and it
  drops itself, stacks to 64, faces one of
  4 horizontal directions and needs a solid block
  below for support. Caller-input diode model:
  only the front emits, refreshed to full strength
  15 however weak the back input, and power from
  the sides or the front is blocked and never
  turns it on. The delay is 1 to 4 redstone ticks
  (2 to 8 game ticks), right-click cycles it
  1, 2, 3, 4, 1, turning on and off both wait the
  delay, and an input pulse shorter than the delay
  is extended so the output still turns on after
  the delay and stays on for a full delay. Locking:
  a powered repeater or comparator pointing into a
  side locks the current output state and clears
  any pending change, input changes while locked
  are ignored, and unlocking re-reads the current
  input and schedules the change after the delay.
  Fragile: a piston push or pull drops it instead
  of moving it, and losing the support below drops
  it too, breaking drops itself. Live demo on the
  PawCraft page. Tests 194/194. Honest gaps:
  redstone wiring, world placement and games
  placing repeaters are not modeled here (the
  redstone world wires repeaters in cells),
  vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.62.0, piston use.
  pistonPower plus createPiston, tickPiston,
  pistonBreak and the PISTON constants (wiki Piston
  page, Java model): crafted from 3 planks,
  4 cobblestone, 1 iron ingot and 1 redstone dust,
  a slimeball makes the sticky variant, hardness
  1.5, blast resistance 1.5, a pickaxe mines and
  drops it, stacks to 64, faces any of 6 directions.
  Caller-input line model: a rising edge extends and
  pushes the contiguous line in front by one block,
  at most 12 movable blocks, fragile blocks break
  instead of moving and do not count, an immovable
  block (obsidian, bedrock, an extended piston,
  block entity holders) or a 13th movable block
  stops the extension with nothing moved. Losing
  power retracts; sticky pulls the one pullable
  block behind its head back, normal pulls nothing,
  glazed terracotta and a caller-reported 1 tick
  short pulse stay behind. Quasi-connectivity counts
  power above only with a block update, and a block
  update while powered retries a failed extension.
  Breaking the base or the extended head drops the
  piston, a non-pickaxe tool drops nothing, another
  piston moves a retracted piston but never an
  extended one. Live demo on the PawCraft page.
  Tests 193/193. Honest gaps: extension is instant
  in this model, the 2 tick moving_piston animation,
  entities, slime and honey structures in this line
  model, redstone wiring, world placement and games
  placing pistons are not modeled here (the redstone
  world pistonStructure covers structures), vendored
  copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.61.0, redstone lamp use.
  redstoneLampPower plus createRedstoneLamp,
  tickRedstoneLamp, redstoneLampBreak,
  redstoneLampLight, redstoneLampSignal and the
  REDSTONE_LAMP constants (wiki Redstone Lamp page,
  Java model): crafted from 4 redstone dust in a
  plus around 1 glowstone, hardness 0.3, blast
  resistance 0.3, any tool or hand drops it, stacks
  to 64, solid opaque block that conducts power.
  Any signal 1 to 15 lights it instantly at full
  block light 15, never dimmer, and adjacent dust
  pointing away does not activate it. Losing power
  keeps it lit for 2 redstone ticks (4 game ticks,
  0.2 s) before it goes dark; repowering inside
  that window cancels the switch-off. Pistons can
  push and pull it, a comparator reads nothing,
  breaking drops it. Live demo on the PawCraft
  page. Tests 192/192. Honest gaps: redstone and
  world wiring are caller inputs, games do not
  place lamps yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not
  claimed.
- 2026-12-28: PawCraft 0.60.0, observer use.
  observerDetect plus createObserver, tickObserver,
  observerMove, observerBreak, observerSignal and
  the OBSERVER constants (wiki Observer page, Java
  model): crafted from 6 cobblestone, 2 redstone
  dust and 1 nether quartz, hardness 3.5, blast
  resistance 3.5, pickaxe fastest, stacks to 64.
  The face watches the block in front in any of 6
  directions, up and down included, and the back
  is the output: a change in front emits a full
  strength 15 pulse after a delay of 1 redstone
  tick (2 game ticks), lasting 1 redstone tick
  (2 game ticks). Changes while a pulse is pending
  or running are ignored. Pistons can push and
  pull it, unlike a hopper, and being moved
  triggers a detection like a change in front. A
  comparator reads nothing. Breaking drops it.
  Live demo on the PawCraft page. Tests 191/191.
  Honest gaps: redstone and world wiring are caller
  inputs, games do not place observers yet,
  vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.59.0, hopper use.
  tickHopper plus createHopper, hopperInsert,
  hopperPush, hopperPull, hopperPickup, hopperBreak,
  hopperSignal and the HOPPER constants (wiki Hopper
  page, Java model): crafted from 5 iron ingots around
  1 chest, hardness 3, blast resistance 4.8, pickaxe
  fastest, stacks to 64, pistons cannot push or pull
  it. Five slots, the output faces down or sideways,
  never up. Every 8 game ticks (0.4 s, 2.5 items a
  second) an unlocked hopper pushes one item from its
  first non-empty slot into the container it faces and
  pulls one item from the first non-empty slot above
  that fits, and it picks up item entities resting on
  top, as much of the stack as fits. A redstone signal
  locks it: no push, pull or pickup while powered,
  though others can still insert into it. A comparator
  reads fullness like a chest over the 5 slots.
  Breaking drops it and spills contents. Live demo on
  the PawCraft page. Tests 190/190. Honest gaps:
  containers, item entities and redstone are caller
  inputs, no world or piston wiring, games do not place
  hoppers yet, vendored copies in Bedwars and Skyblock
  still need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.58.0, dropper use.
  dropperPulse plus createDropper, dropperInsert,
  tickDropper, dropperFire, dropperBreak,
  dropperSignal and the DROPPER constants (wiki
  Dropper page, Java model): crafted from 7
  cobblestone and 1 redstone dust, no bow unlike the
  dispenser, hardness 3.5, blast resistance 3.5,
  pickaxe fastest, stacks to 64, pistons cannot push
  or pull it. Nine slots; a redstone rising edge
  schedules one activation after a 4 game tick delay,
  a held signal never repeats, one random non-empty
  slot is chosen and exactly one item leaves it with
  no special behaviours: arrows, TNT, buckets, armor
  and spawn eggs are simply dropped in front or
  inserted into a facing container, facing up it
  feeds item elevators, empty only clicks. Hoppers
  insert and take, comparator reads fullness like a
  chest. Breaking drops it and spills contents.
- 2026-12-28: PawCraft 0.57.0, dispenser use.
  dispenserPulse plus createDispenser, dispenserInsert,
  tickDispenser, dispenserFire, dispenserBreak,
  dispenserSignal, dispenserBehavior and the DISPENSER
  constants (wiki Dispenser page, Java model): crafted
  from 7 cobblestone, 1 bow and 1 redstone dust,
  hardness 3.5, blast resistance 3.5, pickaxe fastest,
  stacks to 64, pistons cannot push or pull it. Nine
  slots; a redstone rising edge schedules one activation
  after a 4 game tick delay, a held signal never
  repeats, one random non-empty slot is chosen and one
  item used: arrows, fire charges and wind charges
  shot, snowballs, eggs, splash and lingering potions
  and experience bottles thrown, TNT primed, fluid
  buckets placed leaving an empty bucket, empty bucket
  collects fluid in front, bone meal fertilizes, flint
  and steel ignites and shears shear while staying
  inside, armor and heads equip, boats and minecarts
  placed as entities, shulker boxes placed as blocks,
  spawn eggs spawn, anything else drops in front or
  into a facing container, empty only clicks. Hoppers
  insert and take like a chest, comparator reads
  fullness like a chest. Breaking drops it and spills
  contents. Demo on the page, tests 188/188.
- 2026-12-28: PawCraft 0.56.0, crafter use.
  crafterPulse plus createCrafter, crafterToggleSlot,
  crafterInsert, tickCrafter, crafterBreak,
  crafterSignal and the CRAFTER constants (wiki Crafter
  page, Java model): crafted from 5 iron ingots, 1
  crafting table, 2 redstone dust and 1 dropper,
  hardness 1.5, blast resistance 3.5, pickaxe fastest,
  stacks to 64, pistons cannot push or pull it. Nine
  slots in a 3x3 grid; an empty slot toggles disabled,
  disabled slots hold nothing, hoppers and droppers
  cannot insert into them, and they count as blank for
  shaped recipes. A redstone rising edge crafts once, a
  held signal never repeats, one item is consumed from
  every occupied slot, the result is ejected from the
  front or into a facing container, crafting remainders
  are ejected too, no matching recipe consumes nothing,
  then a 4 game tick cooldown allows at most 5 crafts a
  second. Inserted items fill empty enabled slots first
  in slot order, then top up the smallest matching
  stack. A comparator reads occupied plus disabled
  slots, 0 to 9, stack size does not matter. Breaking
  drops the crafter and spills its contents. Live demo
  on the PawCraft page. Tests 187/187. Honest gaps:
  recipes, front container and redstone are caller
  inputs, no world, piston or hopper wiring, games do
  not place crafters yet, vendored copies in Bedwars
  and Skyblock still need the sync, full 1:1 not
  claimed.
- 2026-12-28: PawCraft 0.55.0, shulker box use.
  shulkerBoxUse plus createShulkerBox,
  shulkerBoxInsert, shulkerBoxTake, shulkerBoxBreak,
  shulkerBoxSignal, shulkerBoxDye, shulkerBoxWash,
  shulkerBoxId and the SHULKER_BOX constants (wiki
  Shulker Box page, Java model): crafted from 2
  shulker shells around 1 chest, hardness 2, blast
  resistance 6, stacks to 1, no light, pistons cannot
  push or pull it. The 27 slots are stored in the
  block: broken, it drops itself as one item keeping
  every slot, and placing that item restores the
  contents, so nothing spills. A shulker box cannot
  be put inside another shulker box. It opens only
  with space above, a solid block above blocks the
  lid. Dyeing with any of the 16 dyes recolours it
  and keeps the contents, washing in a cauldron
  removes the colour. A comparator reads container
  fullness like a chest, and hoppers can insert into
  it and take from it. Live demo on the PawCraft
  page. Tests 186/186. Honest gaps: lid space, dye
  and cauldron are caller inputs, no world, piston
  or hopper wiring, games do not place shulker boxes
  yet, vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.54.0, ender chest use.
  enderChestUse plus createEnderChest,
  createEnderChestStore, enderChestInsert,
  enderChestTake, enderChestBreak, enderChestSignal
  and the ENDER_CHEST constants (wiki Ender Chest
  page, Java model): crafted from 8 obsidian around
  1 eye of ender, hardness 22.5, blast resistance
  600, a pickaxe is required to mine it, stacks to
  64, emits light level 7, pistons cannot push or
  pull it. Mined with a pickaxe it drops 8 obsidian,
  with a Silk Touch pickaxe it drops itself, without
  a pickaxe it drops nothing. The 27 slots belong to
  the player, not the block: every ender chest in
  every dimension opens the same per-player
  inventory, a different player sees their own, and
  the contents survive breaking and never spill.
  Unlike a regular chest it opens even with a solid
  opaque block above it or a cat sitting on top.
  No comparator output, a comparator reads 0, and
  hoppers cannot insert into it or take from it.
  Live demo on the PawCraft page. Tests 185/185.
  Honest gaps: the shared store and player ids are
  caller inputs, no world, piston or hopper wiring,
  games do not place ender chests yet, vendored
  copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.
- 2026-12-28: PawCraft 0.53.0, beacon use.
  beaconUse plus createBeacon, beaconBreak,
  beaconEffects, beaconLevelFromLayers, beaconRange,
  beaconDurationTicks, beaconBeamColor, beaconActive,
  beaconSignal and the BEACON constants (wiki Beacon
  page, Java model): crafted from 5 glass, 1 nether
  star in the centre and 3 obsidian along the bottom,
  hardness and blast resistance 3, mined by hand or
  any tool and then it drops itself, an explosion
  always drops it too, stacks to 64, transparent,
  light 15, not waterloggable in Java, pistons cannot
  move it. It activates only with an unobstructed view
  of the sky, transparent blocks and bedrock above
  allowed so it works under the Nether ceiling, on a
  pyramid of iron, gold, diamond, emerald or netherite
  blocks in any mix: 3x3 is level 1 with 9 blocks,
  then 5x5 with 34, 7x7 with 83 and 9x9 with 164.
  Speed and haste unlock at level 1, resistance and
  jump boost at 2, strength at 3, and only a full
  level 4 pyramid adds a secondary power: regeneration
  I, or the primary again raising it to II, never
  regeneration as a primary and no regeneration II.
  Confirming a choice costs exactly 1 iron ingot, gold
  ingot, emerald, diamond or netherite ingot, any of
  them buys the same thing, and a refused choice
  consumes nothing. Range is 20, 30, 40 or 50 to each
  side and downward, and up to the top of the world.
  Every 80 ticks players in range get the effects
  again, lasting 11 to 17 seconds, so they linger a
  few seconds after leaving; only players get them.
  The beam rises to height 2048 and stained glass or
  panes above tint it, the first setting the dye
  colour and each next averaging its dye colour in.
  No comparator output, a comparator reads 0. Live
  demo on the PawCraft page. Tests 183/183. Honest
  gaps: pyramid layers, sky view and glass are caller
  inputs, no world or piston wiring, games do not
  place beacons yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.52.0, lodestone use.
  lodestoneUse plus createLodestone, lodestoneBreak,
  lodestoneSignal, lodestoneCompassPoint and the
  LODESTONE constants (wiki Lodestone page, Java 1.21
  model): crafted from 8 chiseled stone bricks around 1
  netherite ingot (iron ingot only from 1.21.5, not this
  model), hardness and blast resistance 3.5, a pickaxe
  is required to mine it and then it drops itself,
  mined without a pickaxe it drops nothing, stacks to
  64, pistons cannot push or pull it. Using a regular
  compass on it turns that one compass into a lodestone
  compass with an enchantment glint, pointing at this
  lodestone instead of world spawn, in the Overworld,
  the Nether and the End alike; an already linked
  lodestone compass relinks to the new lodestone, a
  recovery compass and every other item refuse with
  nothing consumed, and any number of compasses can
  link to one lodestone. The needle is horizontal only:
  if the lodestone is broken, or the compass is in a
  different dimension than its lodestone, it spins
  randomly instead of pointing. No comparator output,
  a comparator reads 0. Live demo on the PawCraft page.
  Tests 181/181. Honest gaps: position and dimension
  are caller inputs, no world or piston wiring, games
  do not place lodestones yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1
  not claimed.

- 2026-12-28: PawCraft 0.51.0, daylight detector use.
  daylightDetectorUse plus createDaylightDetector,
  tickDaylightDetector, daylightDetectorBreak,
  daylightDetectorPowerFor, daylightDetectorSignal,
  daylightDetectorBlockId and the DAYLIGHT_DETECTOR
  constants (wiki Daylight Detector page, Java model):
  crafted from 3 glass over 3 nether quartz over 3 any
  wooden slabs, hardness and blast resistance 0.2, mined
  by hand or any tool with an axe quickest, stacks to 64,
  transparent, not waterloggable or flammable in Java,
  catches fire from lava, 3/8 block high, pistons cannot
  move it, water and lava flow around it, furnace fuel
  for 1.5 items. Using it toggles inverted mode and
  manually updates the output; otherwise output updates
  every 20 game ticks. Active it emits weak power in all
  six directions. Non-inverted power follows the wiki
  table at sky light 15 for clear, rain or snow and
  thunder: clear peaks 15 at noon, rain 12, thunder 10,
  all 0 from tick 13670 to 22330, shade subtracts the
  missing sky light and block light never activates it.
  Non-inverted never signals in the Nether or the End.
  Inverted is not a plain inversion: power is 15 minus
  the internal sky light level, so clear midnight exposed
  gives 11, fully covered gives 15 always, shade raises
  it, and in Java inverted always gives 15 in the Nether.
  Breaking either mode drops a regular daylight detector,
  never the inverted form. Live demo on the PawCraft
  page. Tests 179/179. Honest gaps: sky light and weather
  are caller inputs, no world, piston or redstone wiring,
  games do not place detectors yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1 not
  claimed.

- 2026-12-28: PawCraft 0.50.0, cake use.
  cakeUse plus createCake, cakeBreak, cakeSignal,
  cakeBlockId, isCandle, CANDLES and the CAKE constants
  (wiki Cake page, Java model): crafted from 3 milk
  buckets, 2 sugar, 1 egg and 3 wheat, hardness and
  blast resistance 0.5, any tool or hand, Java stack 1,
  7/8 wide and 1/2 high, placed on a solid block. Seven
  slices, each use eats one from the west with no
  animation, one per tick, restoring 2 hunger and 0.4
  saturation, 14 and 2.8 for the whole cake, saturation
  capped by the hunger bar; full hunger refuses unless
  creative. A comparator reads 14 whole, minus 2 per
  slice. Once placed it cannot be recollected, even
  with Silk Touch: breaking, a piston or losing support
  drops nothing. A candle of any of the 17 kinds on an
  uneaten cake makes a candle cake; flint and steel, a
  fire charge or a flaming projectile lights it at light
  3, using the lit candle itself puts it out, eating a
  slice drops the candle, and candle cakes always drop
  their candle when broken. It destroys falling blocks
  like a torch. Live demo on the PawCraft page. Tests
  177/177. Honest gaps: world placement, piston, support
  and falling block wiring not wired, games do not place
  cakes yet, vendored copies in Bedwars and Skyblock
  still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.49.0, flower pot use.
  flowerPotUse plus createFlowerPot, flowerPotBreak,
  flowerPotTick, flowerPotBlockId, isPottablePlant,
  POTTABLE_PLANTS and the FLOWER_POT constants (wiki
  Flower Pot page, Java model): crafted from 3 bricks in
  a V, hardness and blast resistance 0, mined instantly
  with any tool or hand, stacks to 64, transparent, not
  waterloggable in Java, not flammable, 3/8 of a block
  high and steppable, placed on any block or over air in
  Java. It holds one of 39 small plants: one-block
  flowers, saplings, ferns, dead bush, cactus, bamboo,
  azaleas, mangrove propagule, crimson and warped roots
  and fungi, mushrooms, eyeblossoms and golden
  dandelion; tall flowers and other items refuse. Using
  an empty pot with a plant inserts one, using a filled
  pot takes the plant back into the inventory unless a
  pottable plant is held, in which case nothing happens.
  A potted plant never grows, a potted cactus or wither
  rose deals no damage, potted warped fungus repels
  hoglins, and potted eyeblossoms close by day and open
  by night only on a random tick and never communicate.
  Broken, pushed by a piston or washed by flowing water
  it drops itself and the plant separately; flowing lava
  destroys it with no drops, and it breaks falling
  blocks like a torch. Live demo on the PawCraft page.
  Tests 175/175. Honest gaps: world placement, piston,
  fluid and falling block wiring not wired, games do not
  place flower pots yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.48.0, chiseled bookshelf use.
  chiseledBookshelfUse plus createChiseledBookshelf,
  chiseledBookshelfInsert, chiseledBookshelfExtract,
  chiseledBookshelfBreak, chiseledBookshelfSignal,
  isBookshelfBook, BOOKSHELF_BOOKS and the
  CHISELED_BOOKSHELF constants (wiki Chiseled Bookshelf
  page, Java model): crafted from 6 any planks in the top
  and bottom rows around 3 any wooden slabs, hardness and
  blast resistance 1.5, axe fastest but any tool or hand
  breaks it, stacks to 64, fuel for 1.5 items, catches
  fire from lava, pistons cannot move it, no enchanting
  table power. It holds 6 books, one per slot, top row
  slots 1 to 3 and bottom row 4 to 6: book, book and
  quill, written, enchanted and knowledge books only,
  with no GUI. Using an empty slot with a book inserts
  one, using an occupied slot takes that book out. A
  comparator reads the last slot interacted with, 1 to 6,
  or 0 before any interaction, never the fill count; an
  observer detects each add and remove. Hoppers and
  droppers insert into the first empty slot, hoppers take
  the first book that fits, and a not-full hopper that
  fits no book still interacts with the last non-empty
  slot, moving the signal there. Books always drop on
  break, the shelf itself only with Silk Touch. Live demo
  on the PawCraft page. Tests 173/173. Honest gaps:
  hopper, dropper and observer wiring in the redstone
  world not wired, games do not place bookshelves yet,
  vendored copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.47.0, decorated pot use.
  decoratedPotUse plus createDecoratedPot,
  decoratedPotExtract, decoratedPotBreak, decoratedPotSignal,
  isPotterySherd, POTTERY_SHERDS and the DECORATED_POT
  constants (wiki Decorated Pot page, Java model): crafted
  from 4 bricks and/or pottery sherds in a diamond, each item
  is one side face, brick blank, 23 sherd patterns, hardness
  and blast resistance 0, mined instantly even with Mining
  Fatigue, waterloggable, stacks to 64. It stores one slot of
  one item type up to a full stack, an unstackable fills it at
  once, with no GUI: right-click inserts what fits and
  wobbles (vibration 11), a different item or a full pot
  refuses, only breaking or a hopper below retrieves, a
  comparator reads the fill 0 to 15. Mined with a pickaxe,
  axe, shovel, hoe, sword, mace or trident without Silk Touch
  it shatters into the 4 face items; hand, anything else or
  Silk Touch drops the pot itself with faces kept, no tool
  loses durability. Arrows, tridents, snowballs, eggs,
  fireballs, wither skulls, wind charges and the other listed
  projectiles shatter it, as does a firework-boosted elytra
  collision; a piston push or explosion drops it itself, a
  cracked pot always shatters, stored items always drop.
  Live demo on the PawCraft page. Tests 171/171. Honest gaps:
  hopper, dropper and crafter wiring and trial chamber loot
  not wired, games do not place pots yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1 not
  claimed.

- 2026-12-28: PawCraft 0.46.0, sponge use.
  spongeAbsorb plus createSponge, spongeDry, spongeUse,
  spongeBreak and the SPONGE constants (wiki Sponge page,
  Java model): not craftable, wet sponges come from ocean
  monuments and elder guardians, hardness and blast
  resistance 0.6, a hoe is fastest but hand or any tool
  drops it, wet drops wet_sponge. A dry sponge next to
  water instantly absorbs connected source and flowing
  water out to taxicab distance 7, at most 65 blocks,
  nearest first, then turns wet, drips and absorbs no
  more. Lava and waterlogged blocks are not absorbed and
  water behind other blocks is unreachable; kelp and lily
  pads in absorbed water drop as items, seagrass is
  destroyed with no drop. Drying: smelt in a furnace
  (200 ticks, 0.15 XP, a bucket in the fuel slot fills
  with water, otherwise it evaporates) or place it in the
  Nether, where it dries instantly; Overworld placement
  stays wet. Right-click does nothing. Live demo on the
  PawCraft page. Tests 169/169. Honest gaps: no world
  water simulation wiring, ocean monument generation and
  elder guardians not modelled, games do not place
  sponges yet, vendored copies in Bedwars and Skyblock
  still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.45.0, target block use.
  targetHit plus createTarget, tickTarget, targetUse,
  targetBreak, targetSignal, targetPowerForOffset,
  TARGET_PROJECTILES and the TARGET constants (wiki Target
  page, Java model): crafted from 4 redstone dust in a plus
  around a hay bale, hardness and blast resistance 0.5,
  flammable, a hoe is fastest but hand or any tool drops
  it. A projectile hit emits a temporary redstone signal
  from 1 to 15, stronger the closer to the centre of the
  face, edge weakest; arrows and tridents hold it 20 game
  ticks (1 second), most other projectiles (egg, snowball,
  splash and lingering potion, fire charge, firework
  rocket, experience bottle, ender pearl, shulker bullet,
  llama spit) 8 ticks (0.4 seconds). A fresh hit replaces
  the power and restarts the timer. Non-projectiles are
  refused and right-click does nothing, consuming nothing.
  The power change is a block update an observer can
  detect, adjacent redstone dust redirects toward the
  target and the block is conductive. Live demo on the
  PawCraft page. Tests 167/167. Honest gaps: projectile
  flight and hit detection, observer and dust wiring in a
  world not wired, games do not place targets yet, vendored
  copies in Bedwars and Skyblock still need the sync, full
  1:1 not claimed.

- 2026-12-28: PawCraft 0.44.0, smoker use.
  smokerUse plus createSmoker, tickSmoker, smokerClaim,
  smokerBreak, smokerTakeOutput, smokerRecipeFor, smokerLight,
  SMOKER_RECIPES and the SMOKER constants (wiki Smoker page,
  Java model; butcher job site): crafted from 4 logs of any
  kind around a furnace, hardness and blast resistance 3.5,
  a pickaxe is required to drop it, hand break spills only
  the contents. It cooks only the 9 foods (raw beef, chicken,
  rabbit, porkchop, mutton, cod, salmon, potato, kelp), twice
  as fast as a furnace at 5 seconds per item, but fuel burns
  twice as fast too, so one coal still cooks 8 items, in 40
  seconds instead of 80. Ores, sand, cobblestone, logs and
  stone are refused when slotted and never light it. Lit it
  emits light level 13. Recipe XP is stored and paid floored
  when the output is taken, the fraction stays stored. An
  unclaimed smoker turns a nearby unemployed adult villager
  with a valid path into a butcher with butcher offers;
  babies, nitwits, employed and traded villagers never claim
  it, nor does a second villager take a claimed smoker.
  Breaking spills input, fuel and output and unclaims: an
  untraded butcher loses profession and offers, a traded one
  keeps the locked profession and loses only the site. Live
  demo on the PawCraft page. Tests 165/165. Honest gaps:
  hopper feeding, comparator signal and villager pathfinding
  not wired, games do not place smokers yet, vendored copies
  in Bedwars and Skyblock still need the sync, full 1:1 not
  claimed.

- 2026-12-28: PawCraft 0.43.0, blast furnace use.
  blastFurnaceUse plus createBlastFurnace, tickBlastFurnace,
  blastFurnaceClaim, blastFurnaceBreak,
  blastFurnaceTakeOutput, blastFurnaceRecipeFor,
  blastFurnaceLight, BLAST_RECIPES and the BLAST constants
  (wiki Blast Furnace page, Java model; armorer job site):
  crafted from 5 iron ingots around a furnace over 3 smooth
  stone, hardness and blast resistance 3.5, a pickaxe is
  required to drop it, hand break spills only the contents.
  It smelts only ores, raw metals, ancient debris and metal
  tools or armor, twice as fast as a furnace at 5 seconds
  per item, but fuel burns twice as fast too, so one coal
  still smelts 8 items, in 40 seconds instead of 80. Food,
  sand, cobblestone, logs and clay are refused when slotted
  and never light it. Lit it emits light level 13. Recipe XP
  is stored and paid floored when the output is taken, the
  fraction stays stored. An unclaimed furnace turns a nearby
  unemployed adult villager with a valid path into an armorer
  with armorer offers; babies, nitwits, employed and traded
  villagers never claim it, nor does a second villager take a
  claimed furnace. Breaking spills input, fuel and output
  and unclaims: an untraded armorer loses profession and
  offers, a traded one keeps the locked profession and loses
  only the site. Live demo on the PawCraft page. Tests
  163/163. Honest gaps: hopper feeding, comparator signal and
  villager pathfinding not wired, games do not place blast
  furnaces yet, vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.42.0, fletching table use.
  fletchingTableUse plus createFletchingTable,
  fletchingTableClaim, fletchingTableBreak and the FLETCHING
  constants (wiki Fletching Table page, Java model; fletcher
  job site): crafted from 2 flint over a 2x2 of any planks,
  hardness and blast resistance 2.5, axe fastest but it drops
  itself broken by hand or any tool. It honestly has no
  player GUI and no right-click function yet, so using it with
  any item consumes nothing and opens nothing; arrows still
  come from a crafting table. As furnace fuel it burns 15
  seconds, smelting 1.5 items. An unclaimed table turns a
  nearby unemployed adult villager with a valid path into a
  fletcher with fletcher offers; babies, nitwits, employed and
  traded villagers never claim it, nor does a second villager
  take a claimed table. Breaking it drops the table and
  unclaims: an untraded fletcher loses profession and offers,
  a traded one keeps the locked profession and loses only the
  site. Live demo on the PawCraft page. Tests 161/161. Honest
  gaps: villager pathfinding and claim timing not wired, games
  do not place fletching tables yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1 not
  claimed.

- 2026-12-28: PawCraft 0.41.0, beehive and bee nest use.
  beehiveUse plus createBeehive, beehiveSignal,
  beehiveAddHoney, beehiveAddBee, beehiveBreak and the
  BEEHIVE constants (wiki Beehive and Bee Nest pages, Java
  model): honey_level 0 to 5, a comparator reads the level.
  A bee coming home with nectar adds 1, with a 1 percent
  chance of 2, capped at 5. Only a full hive at level 5 can
  be harvested: a glass bottle gives 1 honey bottle, shears
  drop 3 honeycomb and take 1 durability, either resets the
  level to 0 so one fill never gives both. Harvesting by hand
  angers the bees inside and nearby unless a lit campfire
  (soul counts) sits within 5 blocks directly below with the
  smoke unobstructed; a dispenser harvest never angers, its
  honey bottle stays in the dispenser while honeycomb drops.
  A sting poisons 10 seconds on Normal, 18 on Hard. Breaking
  a bee nest without Silk Touch drops nothing and swarms
  regardless of campfire; a crafted beehive always drops
  itself but its bees anger without smoke. Silk Touch keeps
  the bees inside the dropped block, nobody angry. At most 3
  bees per hive. Live demo on the PawCraft page. Tests
  159/159. Honest gaps: no bee AI, flower trips, sting combat
  or honey dripping particles wired, games do not place hives
  yet, vendored copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.40.0, bell use.
  bellUse plus createBell, bellPower, bellClaim, bellBreak,
  bellSupportLost and the BELL constants (wiki Bell page, Java
  model): attachments floor, ceiling, single_wall, double_wall,
  facings north, south, east, west. Rung by hand on the bell
  itself (the frame and wrong angles do not ring), by any
  projectile, by a villager on a claimed bell at least 2 blocks
  away, or once on a redstone rising edge; held power never
  retriggers, observers see powered flip both ways, sculk
  vibration frequency 11. Villagers within 32 blocks wake and
  run to the nearest bed within 32 blocks. If a raid mob
  (pillager, vindicator, evoker, witch, ravager) is within a
  32 block sphere, every raid mob within 48 blocks glows for
  3 seconds, raid or not. A villager claims the bell within
  6 blocks taxicab distance with a valid path, babies never
  claim, a claimed bell is the gathering site. Losing the
  support (broken, moved, trapdoor opened, piston push) or
  mining drops the bell. Live demo on the PawCraft page. Tests
  157/157. Honest gaps: no bell sound synthesis or sway
  animation timing, villager pathfinding to beds and bells not
  wired, games do not wire a bell into their maps yet, vendored
  copies in Bedwars and Skyblock still need the sync, full 1:1
  not claimed.

- 2026-12-28: PawCraft 0.39.0, respawn anchor use.
  respawnAnchorUse plus createRespawnAnchor,
  respawnAnchorRespawn, respawnAnchorLight,
  respawnAnchorSignal and respawnAnchorBreak (wiki Respawn
  Anchor page, Java model): crafted empty, a glowstone block
  (not dust) adds one charge up to 4 in any dimension. Light
  and comparator signal both read 0, 3, 7, 11, 15 for 0 to 4
  charges. Using a charged anchor in the Nether sets the
  respawn point and spends nothing then; each actual respawn
  spends one charge, obstructed or empty falls back. Using a
  charged anchor outside the Nether destroys it in a power 5
  explosion that sets fire; an empty anchor does nothing
  anywhere, and a full anchor used with glowstone falls
  through to the plain use. Mining drops the anchor with
  charges reset. Live demo on the PawCraft page. Tests
  155/155. Honest gaps: no safe-spawn search around the
  anchor, no dispenser charging, games do not wire an anchor
  into their maps yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.38.0, jukebox use.
  jukeboxUse plus createJukebox, tickJukebox, jukeboxSignal,
  jukeboxBreak, jukeboxDiscInfo and JUKEBOX_DISCS (wiki Jukebox
  page, Java model): holds one of 19 music discs. Using it with a
  disc inserts and starts playing, using an occupied jukebox
  ejects the disc and stops, non-discs are refused. Playback runs
  the disc length in ticks (20 per second, cat 185 s, mellohi
  96 s), then stops with the disc still inside. A comparator
  reads the disc: empty 0, 13 is 1, cat 2, blocks 3, chirp 4,
  far 5, mall 6, mellohi 7, stal 8, strad 9, ward 10, 11 is 11,
  wait 12, pigstep 13, otherside 14, 5 and newer discs 15.
  Breaking drops the disc first, then the jukebox. Live demo on
  the PawCraft page. Tests 153/153. Honest gaps: no real music
  synthesis yet, no parrot or allay behaviour, hopper insert and
  eject not modelled, games do not wire a jukebox into their maps
  yet, vendored copies in Bedwars and Skyblock still need the
  sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.37.0, note block use.
  noteBlockUse plus createNoteBlock, noteBlockPlay, noteBlockPower,
  noteBlockBreak, noteBlockInstrument, noteBlockPitch,
  NOTE_BLOCK_MAX and NOTE_NAMES (wiki Note Block page, Java
  model): 25 notes from F#3 (note 0) to F#5 (note 24), pitch
  2^((note - 12) / 12). Using it tunes one semitone up and plays
  the new note, wrapping 24 back to 0. Attacking it or a redstone
  rising edge plays without tuning, held power never retriggers.
  The instrument comes from the block below (bass on wood, snare
  on sand and gravel, hat on glass, bass drum on stone, bell on
  gold, flute on clay, chime on packed ice, guitar on wool,
  xylophone on bone, iron xylophone on iron, cow bell on soul
  sand, didgeridoo on pumpkin, bit on emerald, banjo on hay,
  pling on glowstone, harp otherwise). A block directly above
  silences it while tuning still happens. Breaking drops the note
  block. Live demo on the PawCraft page. Tests 151/151. Honest
  gaps: no real sound synthesis yet, no note particles, games do
  not wire a note block into their maps yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.36.0, lectern use.
  lecternUse plus createLectern, lecternTurnPage, tickLectern,
  lecternTake, lecternBreak, lecternSignal, LECTERN_BOOKS,
  LECTERN_MAX_PAGES and LECTERN_FACINGS (wiki Lectern page, Java
  model; librarian job site): holds one book and quill
  (writable_book) or written book that many players can read at
  once, plain and enchanted books are refused. Placing consumes
  one book, using an occupied lectern reads the open page, taking
  returns the book untouched, books keep at most 100 pages.
  Turning a page emits a full strength redstone pulse for one
  game tick. Comparator reads the open page: no book 0, one page
  book 15, otherwise floor(1 + 14 * (page - 1) / (pages - 1)), so
  a 15 page book steps 1 per page from 1 to 15. Breaking drops
  the book first, then the lectern. Live demo on the PawCraft
  page. Tests 149/149. Honest gaps: no lectern screen in PawCraft
  UI yet, page turn sound not modelled, games do not wire a
  lectern into their maps yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.35.0, barrel use.
  barrelUse plus createBarrel, barrelClose, barrelSignal,
  barrelBreak, BARREL_SIZE and BARREL_FACINGS (wiki Barrel page,
  Java model; fisherman job site): a 27 slot container like a
  single chest that never pairs into a double container and opens
  even with a solid block or a cat on top, where a chest lid is
  blocked. Lid faces any of 6 directions, waterlogging is stored,
  opening tracks viewers and the open lid. State is container
  shaped, so containerAdd, containerRemove, transfers and hoppers
  work directly. Comparator reads fullness: empty 0, otherwise
  1 plus floor(14 times average slot fullness), full is 15.
  Breaking spills every stack plus the barrel, keeping a custom
  name on the dropped barrel. Live demo on the PawCraft page.
  Tests 147/147. Honest gaps: no barrel screen in PawCraft UI yet,
  lid animation and sounds not modelled, games do not wire a
  barrel into their maps yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.34.0, cauldron use.
  cauldronUse plus createCauldron, cauldronCollect, cauldronDouse,
  cauldronBreak, cauldronSignal, cauldronLightLevel and
  cauldronWashable (wiki Cauldron page, Java model; leatherworker
  job site): holds water, lava or powder snow, water and powder
  snow in 3 levels, lava always full with light 15. A filled
  bucket fills it in one go (water also tops part-full water up)
  and hands back an empty bucket; an empty bucket only scoops a
  completely full cauldron. A glass bottle takes 1 water level out
  as a water bottle, a water bottle puts 1 level back. Washing
  dyed leather or wolf armor or a dyed shulker box removes the
  dye, washing a banner removes only its top pattern layer, each
  wash costs 1 water level and undyed items are refused. Rain and
  dripstone water collect 1 water level, snowfall 1 powder snow
  level, dripstone lava fills an empty cauldron; the caller
  decides when a collect event happens. Dousing a burning entity
  costs 1 level and leftover powder snow turns into water.
  Comparator signal is the level, 0 to 3. Live demo on the
  PawCraft page. Tests 146/146. Honest gaps: no cauldron screen in
  PawCraft UI yet, collect timing and probabilities not wired,
  Bedrock dyed water and potion storage not modelled, games do
  not wire a cauldron into their maps yet, vendored copies in
  Bedwars and Skyblock still need the sync, full 1:1 not claimed.

- 2026-12-28: PawCraft 0.33.0, campfire cooking.
  campfireUse plus createCampfire, tickCampfire, campfireLight,
  campfireExtinguish, campfireLightLevel, campfireSmokeHeight,
  campfirePacifiesBees, campfireBreak, campfireRecipeFor and
  CAMPFIRE_RECIPES (wiki Campfire page, Java model): up to 4 food
  items cook at the same time, 600 ticks (30 s) each, no fuel of
  any kind, against 10 s for a furnace and 5 s for a smoker on
  one item. Only the 9 campfire foods cook (raw beef, chicken,
  rabbit, porkchop, mutton, cod, salmon, potato, kelp), finished
  items pop off with their cooking XP (0.35, kelp 0.1). Food can
  sit on an unlit campfire; while unlit the progress counts back
  down at 2 ticks per tick, never below 0. Lit by default, light
  15 (soul campfire 10), smoke 10 blocks or 24 over a hay bale,
  bees pacified within 5 blocks with clear air. Flint and steel
  or a fire charge lights it, a shovel or water puts it out,
  breaking it drops the food still on it plus 2 charcoal, or the
  campfire itself with Silk Touch. Live demo on the PawCraft
  page. Tests 144/144. Honest gaps: no campfire screen in
  PawCraft UI yet, standing damage and hopper pull-through not
  wired, games do not wire a campfire into their maps yet,
  vendored copies in Bedwars and Skyblock still need the sync,
  full 1:1 is not claimed.

- 2026-12-28: PawCraft 0.32.0, composter use.
  composterUse plus createComposter, tickComposter,
  composterSignal, compostChance, compostItemsPerBoneMeal and
  COMPOST_CHANCES (wiki Composter page, Java model): feeding one
  compostable item always consumes it and adds one compost level
  with the item chance in five tiers (30, 50, 65, 85 and 100
  percent, seeds and leaves low, cake and pumpkin pie certain).
  The first item into an empty composter always adds level 1, a
  failed roll still eats the item. At level 7 no more items go
  in; after 20 ticks it becomes level 8 ready, and using it
  collects exactly one bone meal, empties back to 0 and does not
  consume the held item. A comparator reads the level itself, 0
  empty to 8 ready. Meat, fish, bamboo, dead bush, poisonous
  potato and chorus are refused without consuming. Average items
  per bone meal is 1 + 6 / chance (7 cakes, 21 wheat seeds).
  Live demo on the PawCraft page. Tests 142/142. Honest gaps: no
  composter screen in PawCraft UI yet, hopper feeding and
  extraction not wired, games do not wire a composter into their
  maps yet, vendored copies in Bedwars and Skyblock still need
  the sync, full 1:1 is not claimed.

- 2026-12-28: PawCraft 0.31.0, loom use.
  loomUse plus loomPatterns, LOOM_PATTERNS, LOOM_MAX_LAYERS and
  BANNER_COLORS (wiki Loom and Banner Pattern pages, Java model):
  a banner plus one dye plus a chosen pattern adds one layer in the
  dye colour on top of the layers before it, no experience cost,
  the banner and one dye consumed when the output is taken, inputs
  never mutated. The base colour is the banner item itself and
  never changes in the loom, the name rides along. 32 of the 42
  patterns need only a dye; 10 need their banner pattern item in
  the third slot (field masoned and bordure indented joined them
  in 1.21.2) and that item is never consumed. A loom applies at
  most 6 layers, the seventh is refused. Live demo on the PawCraft
  page. Tests 140/140. Honest gaps: no loom screen in PawCraft UI
  yet, games do not wire a loom into their maps yet, vendored
  copies in Bedwars and Skyblock still need the sync, full 1:1 is
  not claimed.

- 2026-12-28: PawCraft 0.30.0, stonecutter use.
  stonecutterUse plus stonecutterOutputs and STONECUTTER_RECIPES
  (38 inputs, wiki Stonecutter page, Java model): one stone-like
  block in, one chosen cut out, no experience cost, exactly one
  input consumed when the output is taken, inputs never mutated.
  Slabs come out two per block, stairs, walls, bricks, chiseled and
  polished variants one per block, so stairs are 1:1 instead of the
  6 blocks to 4 stairs crafting ratio. Stone, cobblestone, granite,
  diorite, andesite, sandstone, quartz, nether brick, blackstone,
  deepslate, end stone brick, prismarine, purpur, brick, mud brick
  and tuff families included; wood is not cuttable in Java. Live
  demo on the PawCraft page. Tests 138/138. Honest gaps: no
  stonecutter screen in PawCraft UI yet, games do not wire a
  stonecutter into their maps yet, vendored copies in Bedwars and
  Skyblock still need the sync, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.29.0, cartography table use.
  cartographyUse plus cartographyOperations, mapScaleSize,
  mapBlocksPerPixel, mapCenterFor, MAP_MAX_SCALE and
  CARTOGRAPHY_ADDITIONS (wiki Map and Cartography Table pages, Java
  model): a filled map plus one addition, no experience cost, one
  map and one addition consumed when the output is taken, inputs
  never mutated. Paper zooms out one scale level (0 to 4, size
  128 * 2^scale blocks, 2^scale blocks per pixel), wiping the
  drawing and snapping the centre to the new scale grid so
  same-scale maps tile a wall. An empty map clones into two linked
  copies sharing the map id, lock and name included. A plain glass
  pane locks a fresh copy that never updates again; locked maps
  cannot zoom out, stained glass panes do not lock, and locking an
  already locked map or zooming past scale 4 gives no output.
  Zooming and locking create a new map (opts.newMapId, else the
  game assigns the id). Live demo on the PawCraft page. Tests
  136/136. Honest gaps: no map rendering or exploration tracking in
  PawCraft yet, no cartography screen in PawCraft UI yet, games do
  not wire a cartography table into their maps yet, vendored copies
  in Bedwars and Skyblock still need the sync, full 1:1 is not
  claimed.

- 2026-12-27: PawCraft 0.28.0, enchanting table use.
  enchantingTableUse plus enchantabilityFor, modifiedEnchantLevel,
  enchantmentsConflict, ENCHANTABILITY_BY_MATERIAL,
  TABLE_ENCHANTMENT_WEIGHTS and TREASURE_ENCHANTMENTS (wiki
  Enchanting mechanics page, Java model): pick one of the three
  enchantingOffers slots, slot 1/2/3 costs that many levels and
  lapis lazuli, player level must reach the offer required level,
  creative needs neither. Modified level is base + 1 + two rolls of
  0..floor(enchantability/4) (book and bow 1, stone 5, turtle 9,
  diamond 10, chainmail 12, copper 13/8 armor, iron 14/9 armor,
  wooden, leather, netherite and mace 15, golden 22/25 armor),
  scaled by a triangular 0.85..1.15 and rounded, minimum 1.
  Candidates are game supplied { id, level, weight?, minModified?,
  maxModified? } entries: treasure enchantments never come from
  the table, windows filter by modified level, overlapping windows
  keep the highest level per id, the first pick is weighted by the
  wiki weights, extra picks repeat with (modified + 1) / 50 chance
  removing conflicts (damage, protection, silk touch vs fortune,
  riptide, multishot vs piercing and friends) and halving the
  modified level each time. A book rolling several enchantments
  loses one at random and becomes an enchanted book, an already
  enchanted item is refused, inputs are never mutated. Live demo
  on the PawCraft page. Tests 133/133. Honest gaps: the full
  per-enchantment level window table and per-item candidate lists
  are left to the game hook, no enchanting screen in PawCraft UI
  yet, games do not wire an enchanting table into their maps yet,
  vendored copies in Bedwars and Skyblock still need the sync,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.27.0, smithing table use.
  smithingUse plus smithingTemplateKind, NETHERITE_UPGRADES,
  NETHERITE_MAX_DURABILITY, SMITHING_TRIM_PATTERNS and
  SMITHING_TRIM_MATERIALS (wiki Smithing Table, Netherite Upgrade and
  Armor Trim pages, Java model): three slots template + base +
  addition, no experience cost, all three inputs consumed by one
  when the output is taken, inputs never mutated. The netherite
  upgrade template turns one of the 9 diamond tools, weapons and
  armor pieces plus one netherite ingot into its netherite version,
  keeping enchantments, custom name, trim, prior work penalty and
  the number of durability points lost; only max durability grows
  (tools 2031, chestplate 592, helmet 407, leggings 555, boots 481).
  A trim template (18 wiki patterns) stamps its pattern onto one
  armor piece in the addition material colour (quartz, iron,
  netherite, redstone, copper, gold, emerald, diamond, lapis,
  amethyst, resin), cosmetic only, everything else kept, and the
  exact trim already present gives no output. Wrong template, base
  or addition is refused with the allowed list. Live demo on the
  PawCraft page. Tests 130/130. Honest gaps: no smithing screen in
  PawCraft UI yet, template duplication crafting is not modelled,
  games do not wire a smithing table into their maps yet, vendored
  copies in Bedwars and Skyblock still need the sync, full 1:1 is
  not claimed.

- 2026-12-27: PawCraft 0.26.0, grindstone use.
  grindstoneUse plus grindstoneXp and isCurseEnchantment (wiki
  Grindstone page, Java model): one enchanted item disenchants,
  keeping curses, the custom name and the durability, an enchanted
  book comes back as a plain book and the prior work penalty resets
  to 0. Two same-id items repair by combining: both remaining
  durabilities plus floor(5% of max), capped at max, non-curse
  enchantments stripped from both inputs, the top item name and trim
  kept, no level cost. The XP refund is a uniform integer from
  ceil(half) to the sum of the removed enchantments minimum modified
  levels (Sharpness V pays 23-45, Mending 13-25); a small verified
  table ships and games price the rest via opts.enchantmentXp. No
  output for a plain or curse-only single item or two enchanted
  books, inputs are never mutated, the caller consumes them when it
  takes the output. Live demo on the PawCraft page. Tests 127/127.
  Honest gaps: no grindstone screen in PawCraft UI yet, the full
  per-enchantment minimum modified level table is left to the game
  hook, games do not wire a grindstone into their maps yet, vendored
  copies in Bedwars and Skyblock still need the sync, full 1:1 is
  not claimed.

- 2026-12-27: PawCraft 0.25.0, anvil use.
  anvilUse plus priorWorkPenalty and repairMaterialsFor (wiki Anvil
  mechanics and Repair material pages, Java model): rename alone
  costs 1 level plus the prior work penalty, capped at 39, names cap
  at 50 chars and renaming alone adds no anvil use. Repair material
  units restore floor(25% of max durability) each for 1 level per
  unit actually needed, with the wiki material per item prefix
  (iron ingot, diamond, planks, leather and friends) and wrong
  material refused without mutating. Combining a same-id sacrifice
  adds both remaining durabilities plus floor(12% of max) for 2
  levels, merges enchantments (higher wins, equal goes one up,
  optional per-id cap and brought-in cost hook) and charges both
  items' penalties. Penalty is 2^uses - 1 (0, 1, 3, 7, 15, 31), a
  job costing 40+ levels is too expensive outside creative, and each
  completed job has a 12% chance to degrade the anvil one stage
  until a damaged anvil breaks. Live demo on the PawCraft page.
  Tests 123/123. Honest gaps: no anvil screen in PawCraft UI yet,
  enchantment conflict pairs and the per-enchantment level table are
  left to the game hook, games do not wire an anvil into their maps
  yet, vendored copies in Bedwars and Skyblock still need the sync,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.24.0, thrown potion projectile.
  throwPotion plus tickThrownPotion and the frame-loop
  advanceThrownPotion (wiki Projectile and Splash Potion pages,
  Java model): a player throw leaves at power 0.5 blocks per
  tick aimed 20 degrees above the look pitch, each axis gets a
  triangular nudge within 0.0172275 before the power scale, and
  the thrower velocity is added except its Y part on the ground.
  Flight ticks acceleration, drag, position: gravity 0.05, drag
  0.99, bottle 0.25 blocks. Impact with a solid cell or an entity
  (hitbox inflated 0.3) bursts it: splash applies the 4 block
  falloff at the impact point with a full direct hit, lingering
  leaves a radius 3 cloud there. A flat throw from eye height
  lands 5.28 blocks out in 12 ticks. Live demo on the PawCraft
  page. Tests 118/118. Honest gaps: no brewing screen in PawCraft
  UI yet, games do not throw potions or shoot tipped arrows in
  their maps yet, vendored copies in Bedwars and Skyblock still
  need the sync, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.23.0, tipped arrows and Brick Pass
  cosmetics. craftTippedArrows plus tippedArrowEffect,
  createTippedArrow, tickTippedArrow and hitTippedArrow (wiki
  Tipped Arrow page, Java model): 8 plain arrows around 1
  lingering potion craft 8 tipped arrows of that effect, a hit
  applies 1/8 of the drinkable duration rounded down to whole
  ticks (Speed 180 s gives 22.5 s, Poison 45 s gives 112 ticks),
  instant effects land at full potency, bow power changes
  nothing, different effects are different item ids so they never
  stack together, and an arrow stuck in the ground loses its tip
  after 600 ticks. Brick Pass: createBrickPass plus
  awardBrickPassXp, claimBrickPassTier, brickPassCosmetics and
  equipCosmetic, a free earn-only 10 tier cosmetic track (own
  trails, hats, bed blankets, auras, banners, emotes) shared by
  the derived games, every reward gameplay:false and price:null,
  XP only from playing, purchase and lootbox sources refused, no
  premium lane. Live demo on the PawCraft page. Vendored byte
  identical to Bedwars and Skyblock. Tests 113/113. Honest gaps:
  no brewing screen in PawCraft UI yet, no thrown bottle
  projectile, games do not shoot tipped arrows or show the Brick
  Pass track in their maps yet, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.22.0, splash and lingering areas.
  splashPotionEffect plus splashPotionTargets and
  createLingeringCloud with tickLingeringCloud and the frame-loop
  advanceLingeringCloud (wiki Splash Potion and Lingering Potion
  pages, Java model): splash hits within 4 blocks of the impact
  (closest hitbox point), a direct hit is full, otherwise the
  duration or instant potency falls linearly to 0 at 4 blocks,
  rounded to the nearest 1/20 second, and 1 second or less is
  not applied. A lingering cloud waits 10 ticks, starts at
  radius 3, shrinks to 0 over 600 ticks, reapplies every 20
  ticks at 1/4 duration (instant effects at half potency) and
  loses 0.5 radius per use. Gunpowder and dragon breath brewing
  now keep the effect id (splash_swiftness, lingering_swiftness).
  Live demo on the PawCraft page. Vendored byte identical to
  Bedwars and Skyblock. Tests 108/108. Honest gaps: no brewing
  screen in PawCraft UI yet, no thrown bottle projectile or
  tipped arrows, games do not throw potions in their maps yet,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.21.0, brewing stand timing and fuel.
  createBrewingStand plus tickBrewingStand and the frame-loop
  advanceBrewingStand (wiki Brewing Stand model): one brew takes
  400 game ticks (20 seconds), up to 3 bottles share 1 ingredient,
  1 blaze powder gives 20 fuel charges, a charge is spent only
  when a brew starts and an idle stand burns nothing. Swapping or
  removing the ingredient resets progress without refunding the
  charge. Live demo on the PawCraft page. Vendored byte identical
  to Bedwars and Skyblock. Tests 104/104. Honest gaps: no brewing
  screen in PawCraft UI yet, splash and lingering areas are not
  modelled, games do not wire a stand into their maps yet, full
  1:1 is not claimed.

- 2026-12-27: PawCraft 0.20.0, slime and honey sticky
  structures. pistonStructure plus stickySticksTo (Java model):
  a moved slime or honey block drags every adjacent block a
  sticky piston could pull, chained through more of the same
  sticky block, on push and on sticky pull. Slime and honey
  never stick to each other, glazed terracotta never sticks,
  immovable and fragile neighbours are ignored and stay, a
  normal block pushed beside slime drags nothing, moved blocks
  push what is in front of them (fragile breaks, immovable
  stops the whole structure), a pull that cannot move
  retracts empty with the blocker reported, and the 12 limit
  counts the whole structure. Live demo on the PawCraft page.
  Vendored byte identical to Bedwars and Skyblock. Tests
  101/101. Honest gaps: no entity pushing, launching or
  suffocation, no 2 tick extension animation or 0-tick, games
  do not wire redstone worlds into their maps yet, full 1:1
  is not claimed.

- 2026-12-27: PawCraft 0.19.0, piston push rules.
  pistonPushClass plus pistonCanPull (Java model): immovable
  blocks stop the piston (bedrock, obsidian, crying obsidian,
  respawn anchor, reinforced deepslate, end portal frame,
  extended piston, static anvil and block entity holders like
  chest, furnace, hopper, dispenser, barrel, brewing stand),
  fragile blocks break into a drop instead of moving (torch,
  dust, repeater, comparator, lever, crops, flowers, doors,
  beds, signs, scaffolding, dragon egg, shulker box and
  friends), glazed terracotta pushes but a sticky piston
  cannot pull it back, rails and carpets push only onto
  support and break over a gap, push limit stays 12 and a
  blocked piston reports piston-blocked with the blocker.
  Live demo on the PawCraft page. Vendored byte identical to
  Bedwars and Skyblock. Tests 97/97. Honest gaps: no slime or
  honey sticky structures, no entity pushing or suffocation,
  no 2 tick extension animation or 0-tick, games do not wire
  redstone worlds into their maps yet, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.18.0, falling blocks.
  createGravityWorld plus tickGravityWorld and the frame-loop
  advanceGravityWorld: sand, red sand, gravel, suspicious
  sand/gravel, dragon egg, anvils and every concrete powder
  fall when the block below is replaceable, as entities with
  0.04 gravity and 0.02 drag, columns cascade one block per
  tick and restack, landing on a torch breaks into an item
  drop, concrete powder touching water solidifies into
  concrete, suspicious blocks break on landing, a falling
  anvil hurts the landing cell for 2 HP per block after the
  first capped at 40 (helmet cuts a quarter) and may degrade
  a stage, pointed dripstone deals 6 per block, and entities
  over 600 ticks old or 100 ticks in the void drop as items.
  Live demo on the PawCraft page. Vendored byte identical to
  Bedwars and Skyblock. Tests 93/93. Honest gaps: no
  scaffolding sideways fall, dragon egg teleport or
  stalactite chains, games do not wire gravity worlds into
  their maps yet, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.17.0, fluid neighbour updates.
  Scheduling is driven by block updates, not a periodic
  timer: a fluid cell is scheduled only when placed, when it
  or a neighbour changed (flowed, decayed, formed a block,
  became a source), or when the game reports a solid block
  change beside it via notifyFluidNeighborUpdate(world, x, y,
  z), which wakes the six neighbours one rate later and never
  delays a pending tick. A settled pool schedules nothing and
  costs no ticks until something beside it changes, mining a
  wall or the generator cobble wakes the fluid, and removing
  a source wakes its trail so decay starts. Wired in the demo
  mine button and in Skyblock generator mining. Vendored byte
  identical to Bedwars and Skyblock. Tests 89/89. Honest
  gaps: no update order parity inside one tick, the game must
  report solid block changes beside fluid itself, the
  Skyblock trough still inserts its lava reflow cell on the
  lava tick, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.16.0, fluid game-loop wiring.
  advanceFluidWorld(world, dtSeconds) is what a rendered frame
  calls: frame time becomes whole game ticks at 20 TPS with
  the sub-tick remainder carried, a hitch runs at most 5 ticks
  and drops the rest, so water keeps its 5 tick pace and lava
  its 30 tick pace at any frame rate. Wired live in the demo
  page generator (requestAnimationFrame, mine the cobble and
  lava reflows on its own clock) and in the Skyblock loop,
  where the cobble generator world now ticks per frame and
  water really flows into the middle cell. Bedwars maps have
  no fluid, so no fluid world there yet. Vendored byte
  identical to Bedwars and Skyblock. Tests 86/86. Honest gaps:
  the Skyblock trough still treats its flowing-lava cell as a
  barrier and inserts the reflow cell on the lava tick, due
  cells reschedule periodically instead of only on neighbour
  updates, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.15.0, fluid tick scheduling in a
  world. createFluidWorld plus tickFluidWorld run one game
  tick at a time: water acts every 5 game ticks, lava every
  30 in the overworld and every 10 in the nether, each cell
  on its own scheduled tick from placement (setFluidCell),
  so a flow front advances one cell per rate and decay and
  infinite-water source creation also step per rate, never
  per game tick. Contact rules resolve on the acting fluid
  tick. Vendored byte identical to Bedwars and Skyblock.
  Tests 83/83. Honest gaps: due cells reschedule
  periodically instead of only on neighbour updates, wiring
  the fluid world into the game worlds is still open, full
  1:1 is not claimed.

- 2026-12-27: PawCraft 0.14.0, fluid hole seeking.
  tickFluidFlow now scores each sideways direction by the
  shortest path, around corners and walls, to a hole (a cell
  with no solid or same-fluid support below). Water looks 4
  blocks ahead, lava 2 in the overworld and 4 in the nether,
  and only directions tied for the closest hole receive fluid,
  so a stream bends toward a drop and falls through it instead
  of spreading evenly; with no hole in range it spreads to
  every open side. Cobblestone, obsidian and stone contact
  rules are unchanged. Vendored byte identical to Bedwars and
  Skyblock. Tests 80/80. Honest gaps: per-fluid tick rates and
  wiring the flow into the game worlds are still open, full
  1:1 is not claimed.

- 2026-12-27: PawCraft 0.13.0, fluid decay. tickFluidFlow now
  recedes unsupported flow: a flowing cell with no feeder (no
  same fluid above, no stronger same-fluid neighbour) weakens
  one level per tick and dries up past its max level, so cutting
  a source makes the trail disappear instead of staying
  forever. Sources never decay, falling columns fed from above
  stay, equal level loops cannot feed each other, and lava
  falling onto water still forms stone. The tick returns a
  decayed list beside formed and flowed. Vendored byte
  identical to Bedwars and Skyblock. Tests 77/77. Honest gaps:
  no hole seeking, per-fluid tick rates and wiring the flow
  into the game worlds are still open, full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.12.0, fluid flow simulation step.
  tickFluidFlow spreads water to level 7 and lava to level 3 in
  the overworld (7 in the nether), falls before spreading
  sideways, respects solid blocks, improves weaker same-fluid
  cells, and entering the opposite fluid forms cobblestone,
  obsidian or stone by the contact rules, so a mined generator
  cell reflows. One snapshot tick at a time. Vendored byte
  identical to Bedwars and Skyblock. Tests 75/75. Honest gaps:
  no hole seeking, no decay of unsupported flow, per-fluid tick
  rates and wiring the flow into the game worlds are still open,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.11.0, fluid source creation.
  tickFluidSources implements the infinite water rule: flowing
  water with at least two horizontally adjacent water sources on
  solid or water source support becomes a source, one snapshot
  tick at a time; lava never creates sources this way. Vendored
  byte identical to Bedwars and Skyblock. Tests 72/72. Honest
  gaps: games still have no fluid flow simulation, full 1:1 is
  not claimed.

- 2026-12-27: PawCraft 0.10.1, negative dt guard. A stale
  requestAnimationFrame timestamp after a slow load made the
  Skyblock frame dt negative and tickMovement teleported the
  player under the island to a void death. stepPhysics and
  tickMovement now treat dt <= 0 as a no-op tick, with a
  regression test. Vendored byte identical to Bedwars and
  Skyblock. Tests 71/71.

- 2026-12-27: PawCraft 0.10.0, fluid contact plus movement in the
  games. fluidContact and tickFluidInteractions implement the
  cobblestone generator rules: flowing lava meeting water makes
  cobblestone and keeps the lava source, water on a lava source
  makes obsidian, lava flowing down onto water makes stone.
  tickMovement gained step assist (opts.stepHeight) and is now
  called by the Bedwars and Skyblock game loops for sprint, sneak
  with edge guard, swimming where water exists and fall damage.
  Skyblock has a working cobble generator on the private island.
  Vendored byte identical to Bedwars and Skyblock. Tests 70/70.
  Honest gaps: no fluid flow simulation in the games yet (the
  generator channels are fixed), Bedwars has no water to swim in,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.9.0, movement wiring plus Deep Freeze first
  slice (DAO movement and Deep Freeze votes, 4/4). Movement: sprint on
  Ctrl in createKeyState, tickMovement turns input into velocity for
  sprint with the hunger rule and exhaustion, sneak at wiki speed with
  lower eye height and a Bedrock style edge guard, swimming with sink,
  swim up and sprint swim, and fall damage tracked from the fall peak
  and applied on landing with feather falling and soft landing hooks.
  Deep Freeze 26.4 first slice: Freezing effect with the 140 tick ramp
  to half speed, lower jump, 1.5 HP every 2 seconds after the ramp,
  leather armor or fire nullifying without removing the effect,
  immunities for undead, snow golems, polar bears and ender dragons,
  5x damage for blaze, magma cube and strider, powder snow freezing
  through tickSurvival, ice ball throw with speed scaled damage capped
  at 4 and no cooldown, Potion of Freezing in the brewing graph
  (45 s, lingering 11 s, arrow 5 s), frostbite descriptor with melee
  Freezing for 3 s, ranged chance, drops, and cold conversion timers.
  Frost HUD with own hand drawn snowflakes and cyan hearts, live demo
  on the PawCraft page. Vendored byte identical to Bedwars and
  Skyblock. Tests 66/66. Checklist: docs/deep-freeze-checklist.md.
  Honest gaps: no ice caves, block sets, frostbite AI or spawning,
  jukebox playlists or ice sounds yet, and the derived games still
  need to call tickMovement in their own loops. Full 1:1 is not
  claimed yet.

- 2026-12-26: PawCraft 0.6.0, villager NPC slice (DAO PawCraft 1.0
  Stable step, Jan: NPC like Minecraft villager, copy design,
  everything). Villager core following https://minecraft.wiki/w/Villager
  https://minecraft.wiki/w/Trading https://minecraft.wiki/w/Gossip
  https://minecraft.wiki/w/Raid and
  https://minecraft.wiki/w/Wandering_Trader with factual numbers only,
  own names and hand drawn design, no copied assets, code or text.
  Thirteen professions with workstations, nitwit and unemployed,
  trading levels novice to master with XP totals 0/10/70/150/250 and
  stone/iron/gold/emerald/diamond badges, offer pools per profession,
  stock lock, restock at most twice per day at the workstation, demand
  price moves, gossip reputation, cure discount, Hero of the Village
  discount 30 to 55 percent, breeding with 12 food points and a free
  bed, baby growth 24000 ticks, schedule work/gather/sleep, iron golem
  summon helper, zombie conversion by difficulty and curing with
  weakness plus golden apple, raid waves 3/5/7, wandering trader with
  two llamas. Design descriptor and trading UI: big nose, unibrow,
  robe by profession over biome robe, arms crossed, level badge,
  trading screen layout with XP bar, head shake and nod animation,
  hmm sound synth with no samples. Bedwars ITEM SHOP and TEAM UPGRADES
  and Skyblock Merchant, Banker, Market Broker and Guide Pawa are
  wired to villager professions. Tests 55/55. Checklist and honest
  gaps: docs/mechanics-checklist.md. Full 1:1 is not claimed yet.

- 2026-12-26: PawCraft 0.5.0, survival and redstone slice (DAO
  PawCraft 1.0 Stable step). Java movement speeds, fall damage,
  durability, shield and axe disable, chunk store, shared pick
  raycast, health, hunger, saturation, exhaustion, eating, regen,
  starvation, breath, XP curve and enchanting level costs, armor
  points and toughness, status effects, brewing graph, trading
  basics, day cycle, weather helper, mob spawn rules, tool tiers,
  block hardness and blast table, fluid flow, fire, TNT, beds and
  portals. Redstone engine: power 0-15, dust decay, strong and
  weak power, repeater delay and locking, comparator compare and
  subtract with container reading, torch inversion and burnout,
  pistons, observers, hoppers, dispensers, droppers, note blocks,
  lamps, doors, trapdoors, rails, quasi-connectivity. HUD UI with
  hearts, hunger drumsticks, armor icons, breath bubbles, XP bar
  and crosshair, own hand drawn pixel shapes. Tests 50/50.
  Checklist and honest gaps: docs/mechanics-checklist.md.
  Full 1:1 is not claimed yet.

- 2026-12-26: PawCraft 0.4.0, container and furnace engine (DAO PawCraft
  1.0 Stable step). Containers are plain slot grids (chest 27, double
  chest 54) with merge-first add, count, remove and shift-click style
  transfers to and from the player inventory; armor and offhand never
  transfer. The furnace smelts one item per 10 seconds while fuel
  burns (one coal smelts 8), lights fuel only when an item can
  actually smelt, loses cook progress when the input is swapped or
  removed, and stops without eating the input when the output is
  blocked. Default smelt and fuel tables ship in the engine; games
  pass their own recipes and fuels to tickFurnace. Tests 44/44.
  Pex i senis, as DAO law demands.
- 2026-12-26: PawCraft 0.3.0, common physics, raycast and mining
  helpers (DAO #431). Player body constants are 0.6 wide and 1.8 tall
  with a 1.62 eye height, reach constants are 3.0 survival style and
  4.5 creative style. New exports: playerAABB, blockAABB,
  aabbIntersects, eyePosition, lookDirection, voxelRaycast (DDA grid
  traversal returning cell, face normal, distance and hit point),
  canPlaceBlock (placement face target must be empty and outside the
  player body), stepPhysics (axis separated voxel collision with
  gravity, ground detection and wall blocking), miningSeconds,
  breakStage (crack stage 0 to 9), createMiningState and tickMining
  (switching target resets progress). Bedwars breaking and Skyblock
  placing and reach now run on these helpers, and the vendored copies
  are synced byte identical. Honest limits: this is the shared helper
  layer, not full 1:1 movement yet. Games still own their render
  raycast, sprint and sneak speeds, swimming, fall damage and chunk
  storage, and those move over in later slices.
- 2026-12-25: PawCraft 0.2.1, core 1:1 fixes. removeItem now only
  touches storage, so armor and offhand are never spent (countItem
  already did). canFit is tier aware and matches addItem room exactly.
  Shift click equips armor and shield by id suffix (helmet, chestplate,
  leggings, boots, shield to offhand), swapping with the piece already
  worn or held; a game armorSlotFor mapper can add extra ids. clickSlot
  refuses anything but the matching piece in an armor slot. Shift click
  crafting output has no artificial one stack cap: it crafts until the
  grid ingredients or the storage space run out, and a craft whose whole
  output does not fit is never consumed, so leftover ingredients stay in
  the grid. The pickup box is consistent: PICKUP_BOX is 1 block
  horizontal and 1.5 blocks vertical, and pickupItemEntities uses
  exactly that box. Honest limits: equipment detection is suffix rules
  plus the optional mapper, not a full item catalog, and the derived
  games still run the vendored 0.2.0 copies until the next sync.
- 2026-12-25: PawCraft 0.2.0, Minecraft Wiki audit pass. Recipe book core
  (click fills one set, shift click fills every available set, missing
  materials return a ghost layout), drag distribution (left divides
  equally with the remainder on the cursor, right places one per slot),
  shift click output capped at one full output stack, shift click into
  the crafting grid, F swap hands and hovered slot with offhand, shaped
  patterns with empty padding slide, filled buckets stack to 1, and
  count/remove only touch storage so armor and offhand are never spent.
  The UI helper now uses the Java layout: armor column, player preview,
  offhand under the preview, recipe book button with search, blank
  output slot, contiguous slots, and a crafting table screen with no
  armor or preview. Audited against minecraft.wiki and
  minecraft.fandom.com crafting, inventory, controls and recipe book
  pages. Honest limits: the recipe catalog is per game, not all of
  Minecraft, and armor pieces are one chestplate item in both games.

## Quick start: vendored sync model

GitHub Pages is static, so games do not import from this repo at runtime.
Each game vendors identical copies of the framework files:

- `pawcraft.js` - core logic, single ES module, browser and Node
- `pawcraft-ui.js` - hotbar and inventory UI helpers
- `pawcraft.css` - gray bevel slot style (UI also injects a fallback)

This repo is canonical. Vendored copies must stay byte identical. Sync and
check from a checkout with the game clones next to it:

```sh
node tools/sync-to-games.mjs           # dry run, prints hashes
node tools/sync-to-games.mjs --write   # copy into ../bedwars and ../skyblock
node tools/check-vendored.mjs          # fail if a vendored copy drifted
```

Then use it:

```js
import { createInventory, addItem, dropSelected } from './pawcraft.js';
import { createHotbarUI, createInventoryUI } from './pawcraft-ui.js';

const inventory = createInventory(); // empty, no preset equipment
addItem(inventory, 'log', 4);
```

Run tests: `node --test pawcraft.test.mjs`

## Slot layout

41 slots: `0..8` hotbar, `9..35` main inventory (27), `36..39` armor
(helmet, chestplate, leggings, boots), `40` offhand.
A stack is `{ id, count, tier? }`, an empty slot is `null`.
The selected hotbar slot is the hand. Empty slot means fist.

## API

| Export | What it does |
| --- | --- |
| `PAWCRAFT_VERSION` | `'0.15.0'` |
| `maxStack(id, defs)` | Stack limit 64, 16 or 1. `defs` (object, Map or array of `{id, maxStack}`) overrides per game. |
| `createInventory(selected)` | Empty inventory, selected hotbar slot 0 to 8. |
| `addItem(inv, id, count, meta)` | Merge existing stacks, then empty hotbar, then main. Returns leftover that did not fit. `meta` may be `{defs, tier}`. |
| `removeItem(inv, id, count)` | Remove up to count from storage only (hotbar, then main), never armor or offhand. Returns removed amount. |
| `countItem(inv, id)` | Total count in storage only (hotbar plus main), armor and offhand excluded. |
| `canFit(inv, id, count, meta)` | True when count fits in storage. Tier aware: same id and tier stack room plus empty slots. `meta` may be defs or `{defs, tier}`. |
| `equipmentSlotFor(id, armorSlotFor)` | Equipment slot by id suffix: helmet 36, chestplate 37, leggings 38, boots 39, shield 40 (offhand), else -1. Optional mapper returns a relative armor slot 0 to 3 for extra ids. |
| `clickSlot(inv, index, button, cursor, defs, armorSlotFor)` | Left (0): pick whole stack, place all, merge, swap. Right (2): split half (odd leaves smaller half), place one, merge one, swap. Armor slots only accept the matching piece, anything else is refused unchanged. Returns new cursor. |
| `shiftClick(inv, index, defs, armorSlotFor)` | Armor and shield in storage equip to their slot, swapping with the worn or held piece. Other stacks move hotbar to main or main to hotbar, armor/offhand back to storage. Returns moved count. |
| `gatherStack(inv, index, cursor)` | Double click gather same id up to a full stack. Returns cursor. |
| `dropSelected(inv, wholeStack)` | Q drops one, Ctrl+Q the whole stack. Returns dropped stack or null. |
| `selectSlot(inv, i)` / `cycleHotbar(inv, delta)` | 1-9 keys and mouse wheel selection, wraps. |
| `matchRecipe(grid, size, recipes)` | First matching recipe or null. Shaped slides and mirrors, shapeless anywhere. |
| `craftFromGrid(grid, size, recipes)` | Consume one per occupied cell, return output stack or null. |
| `createItemEntity(id, count, pos, opts)` | Dropped item. `opts.thrown` sets 2s pickup delay, plain drop 0.5s. |
| `mergeItemEntities(list, defs)` | Merge same id within 0.75 block, capped at max stack. |
| `tickItemEntities(list, dt, opts)` | Age, pickup delay countdown, gravity, `groundY(pos)` floor callback, despawn at 300s. `opts.merge` also merges. |
| `pickupItemEntities(list, playerPos, inv, defs)` | Pick up ready items inside PICKUP_BOX (1 horizontal, 1.5 vertical), partial when full, leftover stays in world. Returns picked count. |
| `PICKUP_BOX` | `{ horizontal: 1, vertical: 1.5 }`, the exact box pickupItemEntities uses. |
| `PICKUP_DELAY_DROP` / `PICKUP_DELAY_THROW` | `0.5` / `2` seconds. |
| `ITEM_DESPAWN_SECONDS` / `ITEM_MERGE_RADIUS` | `300` / `0.75`. |
| `blockKey` / `parseBlockKey` / `neighbors6` | Voxel map keys and neighbours. |
| `placementTarget(hit)` / `scaffoldTarget(feet, dir)` | Block placement and bridging cells. |
| `PLAYER_WIDTH` / `PLAYER_HEIGHT` / `PLAYER_EYE_HEIGHT` | `0.6` / `1.8` / `1.62`. |
| `REACH_SURVIVAL` / `REACH_CREATIVE` | `3.0` / `4.5` blocks. |
| `playerAABB(pos)` / `blockAABB(cell)` / `aabbIntersects(a, b)` | Body and block boxes, feet-center body, cell corner block. Touching faces do not intersect. |
| `eyePosition(pos)` / `lookDirection(yaw, pitch)` | Eye point and unit look vector, yaw 0 faces -Z. |
| `voxelRaycast(origin, dir, maxDist, isSolid)` | DDA grid traversal. Returns cell, face normal, distance and point, or null past maxDist. |
| `canPlaceBlock(hit, isSolid, bodyPos)` | Placement target empty and outside the player body. |
| `stepPhysics(body, dt, isSolid, opts)` | Axis separated voxel collision, gravity, ground and wall blocking. Body is `{pos, vel, onGround}`, pos at feet. |
| `miningSeconds(hardness, toolSpeed, canHarvest)` / `breakStage(progress)` | Break time and crack stage 0 to 9. |
| `createMiningState()` / `tickMining(state, key, dt, seconds)` | Mining progress, switching target resets, returns progress, stage and done. |
| `portraitBlocked(w, h)` | True when portrait, show a rotate block. |
| `createKeyState()` / `pointerLockHelper(el)` | WASD state and pointer lock. |
| `createHotbarUI({inventory, iconFor, nameFor, onSelect})` | 9 slot hotbar, 1-9 and wheel. Returns `{el, update, destroy}`. |
| `createInventoryUI({inventory, iconFor, nameFor, craftSize, recipes, onChange, onDrop, armorSlotFor, preview})` | Java layout inventory or crafting table screen, inventory search by display name or ID and sort by name/count, recipe book with search and ghost, drag distribution, shift/right/double click, number/F/Q hover keys. E toggles, Esc closes, click outside drops cursor via `onDrop`. |
| `fillRecipeGrid(inv, grid, size, recipe, {all})` | Recipe book fill, ghost layout and missing counts when materials are short. |
| `takeCraftOutput(inv, grid, size, recipes, {shift, cursor})` | Output click; shift crafts into storage until ingredients or space run out, no one stack cap, partial output never consumed. |
| `dragDistribute(cursor, refs, button, defs)` | Left drag equal split, right drag one per slot. |
| `moveStackToGrid(inv, index, grid, defs, size)` | Shift click a storage stack into the crafting grid. |
| `swapHands(inv)` / `swapWithOffhand(inv, index)` | F key swaps. |
| `createContainer(size)` | Slot grid container, chest 27 or double chest 54. |
| `containerAdd(c, id, count, meta)` / `containerCount(c, id)` / `containerRemove(c, id, count)` | Merge-first add with leftover, count, remove across stacks. |
| `transferToContainer(inv, index, c, defs)` / `transferToInventory(c, index, inv, defs)` | Shift-click style stack transfer, partial when the other side is full, armor/offhand excluded. |
| `createFurnace()` / `tickFurnace(f, dt, {recipes, fuels, defs})` | Smelt one item per 10s while fuel burns; returns `{smelted, lit, burning}`. |
| `SMELT_RECIPES` / `FUEL_SECONDS` / `smeltRecipeFor(id)` / `fuelSeconds(id)` | Default smelt and fuel tables, overridable per game. |
| `createContainerUI({container, inventory, iconFor, nameFor, title, onChange, onDrop, defs})` | Chest screen (27 or 54) over the player inventory: cursor clicks, right-click half/one, shift-click whole-stack transfers both ways, Esc and 48px close button, cursor returns on close. |
| `createFurnaceUI({furnace, inventory, iconFor, nameFor, title, recipes, fuels, onChange, onDrop, defs})` | Furnace screen: input over fuel with flame meter, cook arrow, take-only output, shift-click routes smeltables to input and fuel to fuel. Game ticks with `tickFurnace` and calls `update()`. |

Recipes:

```js
const RECIPES = [
  { output: { id: 'planks', count: 4 }, ingredients: ['log'] },            // shapeless
  { output: { id: 'stick', count: 4 }, pattern: ['X', 'X'], key: { X: 'planks' } },
  { output: { id: 'crafting_table', count: 1 }, pattern: ['XX', 'XX'], key: { X: 'planks' } },
  { output: { id: 'pickaxe', count: 1 }, pattern: ['XXX', ' S ', ' S '], key: { X: 'planks', S: 'stick' } },
];
```

## Mechanics and sources

Implemented from public wiki descriptions, not from game code or assets:

- Inventory and stacks: https://minecraft.fandom.com/wiki/Stack
  4 armor, 27 main, 9 hotbar, 1 offhand. E opens inventory, 1-9 and wheel
  select hotbar. Stacks of 64, 16 (snowballs, eggs, signs, ender pearls)
  and 1 (durability items, filled buckets, potions). Left click whole
  stack, right click split half with odd leaving the smaller half, right
  click places one, shift click hotbar to main, double click gathers,
  Q drops one, Ctrl+Q drops the stack. Shift click equips armor and
  shield, swapping with the worn or held piece, and armor slots only
  accept the matching piece. Shift click crafting output crafts until
  ingredients or space run out. Count and remove only touch storage.
- Crafting table: https://minecraft.fandom.com/wiki/Crafting_Table
  2x2 crafting in inventory, 3x3 at a table, table crafted from 4 planks.
  Shaped recipes slide and mirror horizontally, shapeless go anywhere.
- Item entity: https://minecraft.fandom.com/wiki/Item_(entity)
  Pickup delay 0.5s for drops, 2s for player thrown. Same items merge
  within 0.75 block. Despawn after 300s. Pickup box 1 block horizontal
  and 1.5 blocks vertical from the player position (PICKUP_BOX).

Game specific rules stay in the games: Bedwars permanent armor and death
downgrades, PawBlock skills, collections, minions, market and bank all sit
on top of this inventory, they do not replace it.

## Make a derived game in 15 minutes

1. Copy `template/` into a new repo. It already has an empty hotbar,
   E inventory, give/drop/pickup and planks/sticks/table crafting.
2. Vendor `pawcraft.js`, `pawcraft-ui.js`, `pawcraft.css` next to your
   `index.html` and fix import paths.
3. Define items (`defs` with `maxStack` where needed), icons, names, recipes.
4. Build your world and rules. Use `addItem` for shops and loot and check
   the leftover: full inventory blocks a purchase, it never deletes items.
5. Spawn drops with `createItemEntity`, tick and pick up every frame.
6. Enable GitHub Pages, ship, then keep vendored copies in sync with
   `tools/check-vendored.mjs`.

## Roadmap

- 0.1.0: inventory, stacks, click/shift/gather, 2x2 and 3x3 crafting,
  item entities, hotbar and inventory UI, template game.
- 0.3.0: physics, voxel raycast, placement and mining helpers.
- 0.4.0: container and furnace engine with transfers and smelting.
- Container and furnace screens in `pawcraft-ui.js` (DAO #576 step 2),
  demo buttons on the PawCraft page, vendored to both games.
- 0.7.0: durability hooks (`useHeldItem` wears/breaks the held stack,
  `blockWithOffhand` blocks only with a real offhand shield, 336 pool,
  axe disable 5 s, broken shield empties the offhand), DAO #576 step 3.
- 0.8.0: hand drawn pixel item icons in `pawcraft-ui.js`
  (`itemIconHTML(id, stack)`, `drawItemIcon(ctx, id, size, stack)`,
  `hasItemIcon(id, stack)`, `itemIconPixels(id, stack)`): own 16x16
  sprite maps for tools, armor and food in every material tier, no
  emoji item art, unknown ids fall back to the game's own block icons.
  Vendored byte-identical into Bedwars and PawBlock (Skyblock).
- Next: wiring chest/furnace screens into the games,
  touch controls for inventory,
  shared voxel chunk helpers once Bedwars and PawBlock agree on a format.
- Later: PawLang bindings so derived games can script rules in PawLang.

## Rules

- Hand coded and procedural graphics only. No AI generated graphics.
- No copied Minecraft assets, textures, sounds or code. Mechanics only,
  from the wiki sources above.
- Vendored copies stay identical to this canonical repo.
