import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportGameSave, importGameSave, loadLocalGame, saveLocalGame, LOCAL_SAVE_KEY, MAX_GAME_SAVE_BYTES } from './template/save.js';
import {
  PAWCRAFT_VERSION, PICKUP_DELAY_DROP, PICKUP_DELAY_THROW,
  ITEM_DESPAWN_SECONDS, ITEM_MERGE_RADIUS, PICKUP_BOX,
  canFit, equipmentSlotFor,
  maxStack, createInventory, addItem, removeItem, countItem,
  clickSlot, shiftClick, gatherStack, dropSelected, cycleHotbar,
  matchRecipe, craftFromGrid, createItemEntity, mergeItemEntities,
  tickItemEntities, pickupItemEntities, blockKey, parseBlockKey,
  placementTarget, scaffoldTarget, portraitBlocked,
  PLAYER_WIDTH, PLAYER_HEIGHT, PLAYER_EYE_HEIGHT,
  REACH_SURVIVAL, REACH_CREATIVE, playerAABB, blockAABB, aabbIntersects,
  eyePosition, lookDirection, voxelRaycast, canPlaceBlock, stepPhysics,
  miningSeconds, breakStage, createMiningState, tickMining,
  CONTAINER_SIZE, DOUBLE_CONTAINER_SIZE, FURNACE_COOK_SECONDS,
  createContainer, containerAdd, containerCount, containerRemove,
  transferToContainer, transferToInventory,
  SMELT_RECIPES, FUEL_SECONDS, smeltRecipeFor, fuelSeconds,
  createFurnace, tickFurnace,
  parseSaveData, normalizeStack, normalizeInventory,
  exportInventoryBackup, importInventoryBackup, MAX_INVENTORY_BACKUP_BYTES,
  searchSortInventory,
} from './pawcraft.js';

test('inventory search and sort filters by display name or id without changing slots', () => {
  const inventory = createInventory();
  inventory.slots[0] = stack('oak_log', 3);
  inventory.slots[2] = stack('birch_log', 8);
  inventory.slots[10] = stack('stone', 8);
  const names = { oak_log: 'Dąb', birch_log: 'Brzoza', stone: 'Kamień' };
  const nameFor = (id) => names[id] ?? id;
  assert.deepEqual(searchSortInventory(inventory, { query: 'dąb', nameFor }).map((v) => v.index), [0]);
  assert.deepEqual(searchSortInventory(inventory, { query: 'BIRCH', nameFor }).map((v) => v.index), [2]);
  assert.deepEqual(searchSortInventory(inventory, { by: 'name', nameFor }).map((v) => v.stack.id),
    ['birch_log', 'oak_log', 'stone']);
  assert.deepEqual(searchSortInventory(inventory, { by: 'count', direction: 'desc', nameFor }).map((v) => v.index),
    [2, 10, 0]);
  assert.equal(inventory.slots[0].id, 'oak_log');
  assert.equal(inventory.slots[2].id, 'birch_log');
});

test('save and input normalization rejects corrupt JSON and clamps hostile values', () => {
  assert.deepEqual(parseSaveData('{oops'), { version: 0, data: {}, valid: false });
  assert.equal(parseSaveData('{"inventory":[]}').version, 0);
  assert.equal(parseSaveData('{"version":999,"x":1}').data.x, 1);
  assert.equal(normalizeStack({ id: 'stone', count: Infinity }), null);
  assert.deepEqual(normalizeStack({ id: 'stone', count: 1e100 }), { id: 'stone', count: 1_000_000 });
  assert.equal(normalizeStack({ id: {}, count: 2 }), null);
  const inv = normalizeInventory({ selected: Infinity, slots: [
    { id: 'stone', count: -2 }, { id: 'dirt', count: 4 },
  ] });
  assert.equal(inv.selected, 0);
  assert.equal(inv.slots[0], null);
  assert.deepEqual(inv.slots[1], stack('dirt', 4));
  assert.equal(inv.slots.length, 41);
});

test('inventory backup round-trips and rejects oversized, incompatible or malformed files atomically', () => {
  const original = createInventory(4);
  original.slots[0] = stack('stone', 63);
  original.slots[36] = stack('iron_helmet', 1);
  original.slots[40] = stack('torch', 8);
  const encoded = exportInventoryBackup(original);
  const restored = importInventoryBackup(encoded);
  assert.equal(restored.valid, true);
  assert.deepEqual(restored.inventory, normalizeInventory(original));
  assert.equal(importInventoryBackup('{oops').reason, 'json');
  assert.equal(importInventoryBackup(' '.repeat(MAX_INVENTORY_BACKUP_BYTES + 1)).reason, 'size');
  assert.equal(importInventoryBackup(JSON.stringify({ format: 'pawcraft-inventory', version: 2,
    inventory: original })).reason, 'structure');
  const malformed = JSON.parse(encoded);
  malformed.inventory.slots[0] = { id: 'stone', count: 0 };
  assert.equal(importInventoryBackup(JSON.stringify(malformed)).reason, 'stack');
  const shortSlots = JSON.parse(encoded);
  shortSlots.inventory.slots.pop();
  assert.equal(importInventoryBackup(JSON.stringify(shortSlots)).reason, 'structure');
});

test('inventory save normalization caps and coalesces duplicate stacks without loss', () => {
  const slots = new Array(41).fill(null);
  slots[0] = stack('stone', 100);
  slots[1] = stack('stone', 20);
  slots[2] = stack('snowball', 100);
  slots[36] = stack('iron_helmet', 9);
  const inv = normalizeInventory({ slots });
  assert.deepEqual(inv.slots.slice(0, 3), [stack('stone', 64), stack('stone', 56), stack('snowball', 16)]);
  assert.deepEqual(inv.slots[3], stack('snowball', 16));
  assert.deepEqual(inv.slots[4], stack('snowball', 16));
  assert.deepEqual(inv.slots[5], stack('snowball', 16));
  assert.deepEqual(inv.slots[6], stack('snowball', 16));
  assert.deepEqual(inv.slots[36], stack('iron_helmet', 1));
  assert.equal(countItem(inv, 'stone'), 120);
  assert.equal(countItem(inv, 'snowball'), 100);
  assert.equal(inv.slots.some((s) => s && s.count > maxStack(s.id)), false);
});

test('maxStack ignores non-finite and bounds huge custom definitions', () => {
  assert.equal(maxStack('custom', { custom: { maxStack: Infinity } }), 64);
  assert.equal(maxStack('custom', { custom: { maxStack: 1e100 } }), 1_000_000);
  const inv = normalizeInventory({ slots: [stack('custom', 9)] }, { custom: { maxStack: 4 } });
  assert.deepEqual(inv.slots[0], stack('custom', 4));
  assert.deepEqual(inv.slots[1], stack('custom', 4));
  assert.deepEqual(inv.slots[2], stack('custom', 1));
});

test('entity, container and furnace inputs stay finite and bounded', () => {
  assert.equal(createItemEntity('', 2), null);
  assert.equal(createItemEntity('stone', Infinity), null);
  const e = createItemEntity('stone', 2, { x: NaN, y: 1e200 }, { age: -Infinity, pickupDelay: Infinity });
  assert.deepEqual(e.pos, { x: 0, y: 1e9, z: 0 });
  assert.equal(e.age, 0);
  assert.equal(e.pickupDelay, 0.5);
  const list = [e];
  tickItemEntities(list, Infinity);
  assert.ok(Object.values(e.pos).every(Number.isFinite));
  assert.equal(createContainer(Infinity).slots.length, 27);
  const furnace = createFurnace();
  furnace.input = { id: 'raw_iron', count: Infinity };
  furnace.burnLeft = NaN;
  tickFurnace(furnace, Infinity);
  assert.equal(furnace.input, null);
  assert.equal(furnace.burnLeft, 0);
});

const RECIPES = [
  { output: { id: 'planks', count: 4 }, ingredients: ['log'] },
  { output: { id: 'stick', count: 4 }, pattern: ['X', 'X'], key: { X: 'planks' } },
  { output: { id: 'crafting_table', count: 1 }, pattern: ['XX', 'XX'], key: { X: 'planks' } },
  { output: { id: 'pickaxe', count: 1 }, pattern: ['XXX', ' S ', ' S '], key: { X: 'planks', S: 'stick' } },
  { output: { id: 'torch', count: 4 }, pattern: ['C', 'S'], key: { C: 'coal', S: 'stick' } },
];
const stack = (id, count) => ({ id, count });

test('version and constants', () => {
  assert.equal(PAWCRAFT_VERSION, '0.84.0');
  assert.equal(PICKUP_DELAY_DROP, 0.5);
  assert.equal(PICKUP_DELAY_THROW, 2);
  assert.equal(ITEM_DESPAWN_SECONDS, 300);
  assert.equal(ITEM_MERGE_RADIUS, 0.75);
});

test('maxStack 64/16/1 and defs override', () => {
  assert.equal(maxStack('stone'), 64);
  assert.equal(maxStack('snowball'), 16);
  assert.equal(maxStack('ender_pearl'), 16);
  assert.equal(maxStack('iron_sword'), 1);
  assert.equal(maxStack('potion'), 1);
  assert.equal(maxStack('iron', { iron: { maxStack: 16 } }), 16);
  assert.equal(maxStack('iron', [{ id: 'iron', maxStack: 8 }]), 8);
});

test('inventory shape: 9 hotbar + 27 main + 4 armor + offhand, empty', () => {
  const inv = createInventory();
  assert.equal(inv.slots.length, 41);
  assert.ok(inv.slots.every((s) => s === null));
  assert.equal(inv.selected, 0);
  assert.equal(createInventory(4).selected, 4);
});

test('addItem merges existing, then hotbar, then main, returns leftover', () => {
  const inv = createInventory();
  assert.equal(addItem(inv, 'stone', 70), 0);
  assert.deepEqual(inv.slots[0], stack('stone', 64));
  assert.deepEqual(inv.slots[1], stack('stone', 6));
  assert.equal(addItem(inv, 'stone', 60), 0);
  assert.deepEqual(inv.slots[1], stack('stone', 64));
  assert.deepEqual(inv.slots[2], stack('stone', 2));
  // Fill everything, then leftover comes back.
  const full = createInventory();
  assert.equal(addItem(full, 'stone', 36 * 64 + 5), 5);
  assert.equal(countItem(full, 'stone'), 36 * 64);
  assert.equal(full.slots[36], null); // armor never auto filled
  assert.equal(full.slots[40], null); // offhand never auto filled
});

test('removeItem and countItem', () => {
  const inv = createInventory();
  addItem(inv, 'iron', 100);
  assert.equal(countItem(inv, 'iron'), 100);
  assert.equal(removeItem(inv, 'iron', 70), 70);
  assert.equal(countItem(inv, 'iron'), 30);
  assert.equal(removeItem(inv, 'iron', 999), 30);
  assert.equal(countItem(inv, 'iron'), 0);
});

test('clickSlot left: pick whole, place all, merge, swap', () => {
  const inv = createInventory();
  inv.slots[0] = stack('stone', 30);
  let cursor = clickSlot(inv, 0, 0, null);
  assert.deepEqual(cursor, stack('stone', 30));
  assert.equal(inv.slots[0], null);
  cursor = clickSlot(inv, 9, 'left', cursor);
  assert.equal(cursor, null);
  assert.deepEqual(inv.slots[9], stack('stone', 30));
  inv.slots[10] = stack('stone', 50);
  cursor = clickSlot(inv, 10, 0, stack('stone', 30));
  assert.deepEqual(inv.slots[10], stack('stone', 64));
  assert.deepEqual(cursor, stack('stone', 16));
  cursor = clickSlot(inv, 9, 0, stack('dirt', 5));
  assert.deepEqual(inv.slots[9], stack('dirt', 5));
  assert.deepEqual(cursor, stack('stone', 30));
});

test('clickSlot right: split half odd leaves smaller, place one', () => {
  const inv = createInventory();
  inv.slots[0] = stack('stone', 7);
  let cursor = clickSlot(inv, 0, 2, null);
  assert.deepEqual(inv.slots[0], stack('stone', 3)); // smaller half stays
  assert.deepEqual(cursor, stack('stone', 4));
  cursor = clickSlot(inv, 1, 'right', cursor);
  assert.deepEqual(inv.slots[1], stack('stone', 1));
  assert.deepEqual(cursor, stack('stone', 3));
  cursor = clickSlot(inv, 1, 2, cursor);
  assert.deepEqual(inv.slots[1], stack('stone', 2));
  assert.deepEqual(cursor, stack('stone', 2));
});

test('shiftClick hotbar <-> main', () => {
  const inv = createInventory();
  inv.slots[0] = stack('stone', 20);
  inv.slots[9] = stack('stone', 60);
  assert.equal(shiftClick(inv, 0), 20);
  assert.equal(inv.slots[0], null);
  assert.deepEqual(inv.slots[9], stack('stone', 64));
  assert.deepEqual(inv.slots[10], stack('stone', 16));
  assert.equal(shiftClick(inv, 10), 16);
  assert.deepEqual(inv.slots[0], stack('stone', 16));
  assert.equal(shiftClick(inv, 5), 0); // empty slot
});

test('gatherStack double click gathers to full stack', () => {
  const inv = createInventory();
  inv.slots[0] = stack('stone', 10);
  inv.slots[9] = stack('stone', 40);
  inv.slots[10] = stack('stone', 40);
  inv.slots[11] = stack('dirt', 40);
  const cursor = gatherStack(inv, 0, null);
  assert.deepEqual(cursor, stack('stone', 64));
  assert.equal(inv.slots[9], null);
  assert.deepEqual(inv.slots[10], stack('stone', 26));
  assert.deepEqual(inv.slots[11], stack('dirt', 40));
});

test('dropSelected Q one, Ctrl+Q whole, wheel wraps', () => {
  const inv = createInventory(2);
  inv.slots[2] = stack('stone', 5);
  assert.deepEqual(dropSelected(inv), stack('stone', 1));
  assert.deepEqual(inv.slots[2], stack('stone', 4));
  assert.deepEqual(dropSelected(inv, true), stack('stone', 4));
  assert.equal(inv.slots[2], null);
  assert.equal(dropSelected(inv), null);
  assert.equal(cycleHotbar(inv, 1), 3);
  inv.selected = 8;
  assert.equal(cycleHotbar(inv, 1), 0);
  assert.equal(cycleHotbar(inv, -1), 8);
});

test('recipes: shapeless, shaped slide, mirror, 2x2 vs 3x3', () => {
  // log -> 4 planks anywhere in 2x2
  let grid = [null, null, null, stack('log', 3)];
  assert.equal(matchRecipe(grid, 2, RECIPES).output.id, 'planks');
  assert.deepEqual(craftFromGrid(grid, 2, RECIPES), { id: 'planks', count: 4 });
  assert.deepEqual(grid[3], stack('log', 2));
  // sticks: vertical pair slid to right column
  grid = [null, stack('planks', 1), null, stack('planks', 1)];
  assert.deepEqual(craftFromGrid(grid, 2, RECIPES), { id: 'stick', count: 4 });
  // crafting table from 4 planks in 2x2
  grid = [stack('planks', 1), stack('planks', 1), stack('planks', 1), stack('planks', 1)];
  assert.deepEqual(craftFromGrid(grid, 2, RECIPES), { id: 'crafting_table', count: 1 });
  // pickaxe needs 3x3, fails in 2x2
  grid = new Array(4).fill(null);
  assert.equal(matchRecipe(grid, 2, RECIPES), null);
  const g3 = [
    stack('planks', 1), stack('planks', 1), stack('planks', 1),
    null, stack('stick', 1), null,
    null, stack('stick', 1), null,
  ];
  assert.deepEqual(craftFromGrid(g3, 3, RECIPES), { id: 'pickaxe', count: 1 });
  assert.ok(g3.every((c) => c === null));
  // torch is shaped: coal over stick
  const torch = [stack('coal', 1), null, stack('stick', 1), null];
  assert.deepEqual(craftFromGrid(torch, 2, RECIPES), { id: 'torch', count: 4 });
  const bad = [stack('stick', 1), stack('stone', 1), null, stack('coal', 1)];
  assert.equal(matchRecipe(bad, 2, RECIPES), null);
  // mirror: asymmetric shaped recipe matches mirrored
  const recipes = [{ output: { id: 'hook', count: 1 }, pattern: ['X ', 'XX'], key: { X: 'planks' } }];
  const mirrored = [null, stack('planks', 1), stack('planks', 1), stack('planks', 1)];
  assert.equal(matchRecipe(mirrored, 2, recipes).output.id, 'hook');
});

test('item entities: delays, merge radius and cap, despawn, gravity', () => {
  const drop = createItemEntity('stone', 10, { x: 0, y: 1, z: 0 });
  assert.equal(drop.pickupDelay, 0.5);
  const thrown = createItemEntity('stone', 1, { x: 0, y: 1, z: 0 }, { thrown: true });
  assert.equal(thrown.pickupDelay, 2);

  const list = [
    createItemEntity('stone', 60, { x: 0, y: 0, z: 0 }),
    createItemEntity('stone', 10, { x: 0.5, y: 0, z: 0 }),
    createItemEntity('stone', 5, { x: 5, y: 0, z: 0 }),
    createItemEntity('dirt', 5, { x: 0.2, y: 0, z: 0 }),
  ];
  mergeItemEntities(list);
  assert.equal(list.length, 4); // capped merge leaves a remainder entity
  assert.equal(list[0].count, 64);
  assert.equal(list.find((e) => e.pos.x === 0.5).count, 6);

  const falling = [createItemEntity('stone', 1, { x: 0, y: 5, z: 0 })];
  tickItemEntities(falling, 0.5, { groundY: () => 0 });
  assert.ok(falling[0].pos.y < 5);
  assert.equal(falling[0].pickupDelay, 0);
  tickItemEntities(falling, 2, { groundY: () => 0 });
  assert.equal(falling[0].pos.y, 0);

  const old = [createItemEntity('stone', 1, { x: 0, y: 0, z: 0 }, { age: 299 })];
  tickItemEntities(old, 0.5, { gravity: 0 });
  assert.equal(old.length, 1);
  tickItemEntities(old, 0.6, { gravity: 0 });
  assert.equal(old.length, 0); // despawned at 300s
});

test('pickup: delay blocks, partial when inventory nearly full', () => {
  const inv = createInventory();
  const list = [createItemEntity('stone', 10, { x: 0.5, y: 0, z: 0 })];
  assert.equal(pickupItemEntities(list, { x: 0, y: 0, z: 0 }, inv), 0);
  tickItemEntities(list, 0.5, { gravity: 0 });
  assert.equal(pickupItemEntities(list, { x: 0, y: 0, z: 0 }, inv), 10);
  assert.equal(list.length, 0);
  assert.equal(countItem(inv, 'stone'), 10);

  const nearlyFull = createInventory();
  addItem(nearlyFull, 'stone', 36 * 64 - 3);
  const rest = [createItemEntity('stone', 10, { x: 0, y: 0, z: 0 }, { pickupDelay: 0 })];
  assert.equal(pickupItemEntities(rest, { x: 0, y: 0, z: 0 }, nearlyFull), 3);
  assert.equal(rest.length, 1);
  assert.equal(rest[0].count, 7); // leftover stays in the world
  // too far away: no pickup
  assert.equal(pickupItemEntities(rest, { x: 10, y: 0, z: 0 }, createInventory()), 0);
});

test('voxel and portrait helpers', () => {
  assert.equal(blockKey(1, 2, 3), '1,2,3');
  assert.equal(blockKey(2 ** 31, -(2 ** 31), 3.9), '2147483648,-2147483648,3');
  assert.equal(blockKey(Infinity, NaN, -Infinity), '0,0,0');
  assert.equal(blockKey(2 ** 53, -(2 ** 53), 0), '9007199254740991,-9007199254740991,0');
  assert.deepEqual(parseBlockKey('-4,5,6'), { x: -4, y: 5, z: 6 });
  assert.deepEqual(parseBlockKey('2147483648,-2147483648,3'), { x: 2147483648, y: -2147483648, z: 3 });
  for (const malformed of ['1,2', '1,2,3,4', '1x,2,3', '1,,3', '1e2,2,3', '9007199254740992,0,0', null])
    assert.deepEqual(parseBlockKey(malformed), { x: 0, y: 0, z: 0 }, String(malformed));
  assert.deepEqual(
    placementTarget({ x: 1, y: 2, z: 3, normal: { x: 0, y: 1, z: 0 } }),
    { x: 1, y: 3, z: 3 },
  );
  assert.deepEqual(scaffoldTarget({ x: 0.5, y: 3, z: 0.5 }, { x: 1, z: 0 }), { x: 1, y: 2, z: 0 });
  assert.equal(portraitBlocked(400, 800), true);
  assert.equal(portraitBlocked(800, 400), false);
});

import {
  recipeLayout, fillRecipeGrid, availableRecipeSets,
  takeCraftOutput as pcTakeCraftOutput, moveStackToGrid,
  dragDistribute, swapHands, swapWithOffhand, OFFHAND_SLOT as OFF,
} from './pawcraft.js';

test('recipe book: layout, ghost on missing, fill one and shift fill all', () => {
  const inv = createInventory();
  const grid = Array(4).fill(null);
  const stick = RECIPES[1];
  assert.deepEqual(recipeLayout(stick, 2), ['planks', null, 'planks', null]);
  let r = fillRecipeGrid(inv, grid, 2, stick);
  assert.equal(r.filled, 0);
  assert.deepEqual(r.missing, { planks: 2 });
  assert.deepEqual(r.layout, ['planks', null, 'planks', null]); // ghost
  assert.ok(grid.every((c) => c === null)); // nothing consumed
  addItem(inv, 'planks', 10);
  assert.equal(availableRecipeSets(inv, stick), 5);
  r = fillRecipeGrid(inv, grid, 2, stick);
  assert.equal(r.filled, 1);
  assert.deepEqual(grid[0], stack('planks', 1));
  assert.deepEqual(grid[2], stack('planks', 1));
  assert.equal(countItem(inv, 'planks'), 8);
  // shift click in the book: all available sets back into the grid
  r = fillRecipeGrid(inv, grid, 2, stick, { all: true });
  assert.equal(r.filled, 5);
  assert.deepEqual(grid[0], stack('planks', 5));
  assert.equal(countItem(inv, 'planks'), 0);
  // shapeless layout fills left to right
  assert.deepEqual(recipeLayout(RECIPES[4], 2), ['coal', null, 'stick', null]); // torch: coal over stick
  assert.equal(recipeLayout(RECIPES[3], 2), null); // pickaxe needs 3x3
});

test('shift click output crafts until ingredients run out, no one stack cap', () => {
  const inv = createInventory();
  const grid = [stack('planks', 64), null, stack('planks', 64), null];
  const r = pcTakeCraftOutput(inv, grid, 2, RECIPES, { shift: true });
  assert.equal(r.crafted, 64); // every set: 64 crafts x 4 sticks, 4 stacks
  assert.equal(countItem(inv, 'stick'), 256);
  assert.ok(grid.every((c) => c === null));
  // normal click goes to cursor and merges
  const grid2 = [stack('log', 2), null, null, null];
  let t = pcTakeCraftOutput(inv, grid2, 2, RECIPES, {});
  assert.deepEqual(t.cursor, stack('planks', 4));
  t = pcTakeCraftOutput(inv, grid2, 2, RECIPES, { cursor: t.cursor });
  assert.deepEqual(t.cursor, stack('planks', 8));
});

test('shift click into crafting grid fills left to right', () => {
  const inv = createInventory();
  inv.slots[9] = stack('planks', 10);
  const grid = Array(9).fill(null);
  grid[4] = stack('planks', 60);
  assert.equal(moveStackToGrid(inv, 9, grid), 10);
  assert.deepEqual(grid[4], stack('planks', 64)); // merge first
  assert.deepEqual(grid[0], stack('planks', 6)); // then first empty
  assert.equal(inv.slots[9], null);
});

test('drag distribute: left divides equally, right places one each', () => {
  const slots = Array(9).fill(null);
  slots[1] = stack('dirt', 5); // different item: skipped
  const refs = [0, 1, 2, 3].map((index) => ({ slots, index, key: 's' + index }));
  let cursor = dragDistribute(stack('stone', 10), refs, 0);
  assert.deepEqual(slots[0], stack('stone', 3));
  assert.deepEqual(slots[2], stack('stone', 3));
  assert.deepEqual(slots[3], stack('stone', 3));
  assert.deepEqual(cursor, stack('stone', 1)); // remainder stays on cursor
  const slots2 = Array(9).fill(null);
  cursor = dragDistribute(stack('stone', 10),
    [0, 1, 2].map((index) => ({ slots: slots2, index, key: 't' + index })), 2);
  assert.deepEqual(slots2.slice(0, 3), [stack('stone', 1), stack('stone', 1), stack('stone', 1)]);
  assert.deepEqual(cursor, stack('stone', 7));
});

test('F swap hands and hovered with offhand', () => {
  const inv = createInventory();
  inv.slots[0] = stack('sword', 1);
  inv.slots[OFF] = stack('torch', 12);
  swapHands(inv);
  assert.deepEqual(inv.slots[0], stack('torch', 12));
  assert.deepEqual(inv.slots[OFF], stack('sword', 1));
  inv.slots[9] = stack('stone', 3);
  swapWithOffhand(inv, 9);
  assert.deepEqual(inv.slots[9], stack('sword', 1));
  assert.deepEqual(inv.slots[OFF], stack('stone', 3));
});

test('wiki details: filled bucket stacks 1, padded pattern slides', () => {
  assert.equal(maxStack('water_bucket'), 1);
  assert.equal(maxStack('bucket'), 16);
  const recipes = [{ output: { id: 'stick', count: 4 }, pattern: [' X ', ' X '], key: { X: 'planks' } }];
  const grid = [stack('planks',1),null,null, stack('planks',1),null,null, null,null,null];
  assert.equal(matchRecipe(grid, 3, recipes).output.id, 'stick');
});

test('removeItem and countItem never spend armor or offhand', () => {
  const inv = createInventory();
  addItem(inv, 'iron', 10);
  inv.slots[37] = stack('iron', 5); // worn slot, same id on purpose
  inv.slots[40] = stack('iron', 7); // offhand, same id on purpose
  assert.equal(countItem(inv, 'iron'), 10);
  assert.equal(removeItem(inv, 'iron', 999), 10); // storage only
  assert.equal(countItem(inv, 'iron'), 0);
  assert.deepEqual(inv.slots[37], stack('iron', 5));
  assert.deepEqual(inv.slots[40], stack('iron', 7));
});

test('canFit is tier aware and matches addItem room', () => {
  const inv = createInventory();
  for (let i = 0; i < 36; i++) inv.slots[i] = { id: 'stone', count: 64, tier: 1 };
  inv.slots[0] = { id: 'stone', count: 60, tier: 1 }; // 4 room, tier 1 only
  assert.equal(canFit(inv, 'stone', 4, { tier: 1 }), true);
  assert.equal(canFit(inv, 'stone', 5, { tier: 1 }), false);
  assert.equal(canFit(inv, 'stone', 1, { tier: 2 }), false); // wrong tier stack is not room
  assert.equal(canFit(inv, 'stone', 1, undefined, 2), false); // tier as last argument
  assert.equal(canFit(inv, 'dirt', 1), false); // no empty slot
  inv.slots[1] = null;
  assert.equal(canFit(inv, 'stone', 64, { tier: 2 }), true); // empty slot fits any tier
  assert.equal(canFit(inv, 'stone', 69, { tier: 2 }), false); // 64 empty + 0 merge room
  assert.equal(canFit(inv, 'stone', 68, { tier: 1 }), true); // 64 empty + 4 merge room
});

test('equipmentSlotFor suffix rules and custom mapper', () => {
  assert.equal(equipmentSlotFor('iron_helmet'), 36);
  assert.equal(equipmentSlotFor('diamond_chestplate'), 37);
  assert.equal(equipmentSlotFor('leather_leggings'), 38);
  assert.equal(equipmentSlotFor('golden_boots'), 39);
  assert.equal(equipmentSlotFor('shield'), 40);
  assert.equal(equipmentSlotFor('iron_shield'), 40);
  assert.equal(equipmentSlotFor('stone'), -1);
  assert.equal(equipmentSlotFor('helmeted_statue'), -1); // suffix, not substring
  const mapper = (id) => (id === 'iron_armor' ? 1 : -1);
  assert.equal(equipmentSlotFor('iron_armor', mapper), 37);
  assert.equal(equipmentSlotFor('iron_helmet', mapper), 36); // suffix fallback
});

test('shiftClick equips armor and shield, swapping the worn piece', () => {
  const inv = createInventory();
  inv.slots[0] = { id: 'iron_helmet', count: 1, tier: 1 };
  assert.equal(shiftClick(inv, 0), 1);
  assert.equal(inv.slots[0], null);
  assert.deepEqual(inv.slots[36], { id: 'iron_helmet', count: 1, tier: 1 });
  // Second helmet shift clicked from main swaps with the worn one.
  inv.slots[9] = { id: 'diamond_helmet', count: 1, tier: 2 };
  assert.equal(shiftClick(inv, 9), 1);
  assert.deepEqual(inv.slots[36], { id: 'diamond_helmet', count: 1, tier: 2 });
  assert.deepEqual(inv.slots[9], { id: 'iron_helmet', count: 1, tier: 1 });
  // Chestplate, leggings, boots land in their own slots.
  inv.slots[1] = stack('iron_chestplate', 1);
  inv.slots[2] = stack('iron_leggings', 1);
  inv.slots[3] = stack('iron_boots', 1);
  shiftClick(inv, 1); shiftClick(inv, 2); shiftClick(inv, 3);
  assert.deepEqual(inv.slots[37], stack('iron_chestplate', 1));
  assert.deepEqual(inv.slots[38], stack('iron_leggings', 1));
  assert.deepEqual(inv.slots[39], stack('iron_boots', 1));
  // Shield equips to offhand, swapping what was held there.
  inv.slots[40] = stack('torch', 12);
  inv.slots[10] = stack('shield', 1);
  assert.equal(shiftClick(inv, 10), 1);
  assert.deepEqual(inv.slots[40], stack('shield', 1));
  assert.deepEqual(inv.slots[10], stack('torch', 12));
  // Shift clicking worn armor unequips it back to storage.
  assert.equal(shiftClick(inv, 39), 1);
  assert.equal(inv.slots[39], null);
  assert.equal(countItem(inv, 'iron_boots'), 1);
  // Custom mapper id equips too.
  const mapper = (id) => (id === 'iron_armor' ? 1 : -1);
  inv.slots[11] = stack('iron_armor', 1);
  assert.equal(shiftClick(inv, 11, undefined, mapper), 1);
  assert.deepEqual(inv.slots[37], stack('iron_armor', 1));
  assert.deepEqual(inv.slots[11], stack('iron_chestplate', 1)); // swapped out
});

test('clickSlot armor slots only accept the matching piece', () => {
  const inv = createInventory();
  // Wrong item into an empty armor slot: refused, nothing changes.
  let cursor = clickSlot(inv, 36, 0, stack('dirt', 5));
  assert.deepEqual(cursor, stack('dirt', 5));
  assert.equal(inv.slots[36], null);
  // Helmet into the chestplate slot: refused.
  cursor = clickSlot(inv, 37, 0, stack('iron_helmet', 1));
  assert.deepEqual(cursor, stack('iron_helmet', 1));
  assert.equal(inv.slots[37], null);
  // Shield into an armor slot: refused. Into the offhand: fine.
  cursor = clickSlot(inv, 36, 0, stack('shield', 1));
  assert.deepEqual(cursor, stack('shield', 1));
  assert.equal(clickSlot(inv, 40, 0, cursor), null);
  assert.deepEqual(inv.slots[40], stack('shield', 1));
  // Matching piece goes in, and swaps with the worn piece.
  assert.equal(clickSlot(inv, 36, 0, stack('iron_helmet', 1)), null);
  cursor = clickSlot(inv, 36, 0, stack('diamond_helmet', 1));
  assert.deepEqual(inv.slots[36], stack('diamond_helmet', 1));
  assert.deepEqual(cursor, stack('iron_helmet', 1));
  // Dirt onto a worn helmet does not swap it out.
  cursor = clickSlot(inv, 36, 0, stack('dirt', 5));
  assert.deepEqual(cursor, stack('dirt', 5));
  assert.deepEqual(inv.slots[36], stack('diamond_helmet', 1));
  // Picking worn armor up with an empty cursor always works.
  cursor = clickSlot(inv, 36, 0, null);
  assert.deepEqual(cursor, stack('diamond_helmet', 1));
  assert.equal(inv.slots[36], null);
});

test('shift craft stops at space limit, leftover ingredients stay', () => {
  const inv = createInventory();
  for (let i = 0; i < 36; i++) inv.slots[i] = stack('dirt', 64);
  inv.slots[0] = stack('stick', 60); // room for exactly one craft of 4
  const grid = [stack('planks', 64), null, stack('planks', 64), null];
  const r = pcTakeCraftOutput(inv, grid, 2, RECIPES, { shift: true });
  assert.equal(r.crafted, 1);
  assert.deepEqual(inv.slots[0], stack('stick', 64));
  assert.deepEqual(grid[0], stack('planks', 63)); // no partial craft consumed
  assert.deepEqual(grid[2], stack('planks', 63));
});

test('shift craft respects output tier when checking space', () => {
  const recipes = [{ output: { id: 'stick', count: 4, tier: 2 }, ingredients: ['planks'] }];
  const inv = createInventory();
  for (let i = 0; i < 36; i++) inv.slots[i] = stack('dirt', 64);
  inv.slots[0] = { id: 'stick', count: 60, tier: 1 }; // room, but wrong tier
  const grid = [stack('planks', 10), null, null, null];
  const r = pcTakeCraftOutput(inv, grid, 2, recipes, { shift: true });
  assert.equal(r.crafted, 0);
  assert.deepEqual(grid[0], stack('planks', 10)); // nothing consumed, nothing lost
});

test('pickup box: PICKUP_BOX matches the vertical and horizontal reach', () => {
  assert.deepEqual(PICKUP_BOX, { horizontal: 1, vertical: 1.5 });
  const at = (x, y, z) => [createItemEntity('stone', 1, { x, y, z }, { pickupDelay: 0 })];
  const player = { x: 0, y: 0, z: 0 };
  assert.equal(pickupItemEntities(at(1, 0, 0), player, createInventory()), 1);
  assert.equal(pickupItemEntities(at(1.01, 0, 0), player, createInventory()), 0);
  assert.equal(pickupItemEntities(at(0, 1.5, 0), player, createInventory()), 1);
  assert.equal(pickupItemEntities(at(0, 1.51, 0), player, createInventory()), 0);
  assert.equal(pickupItemEntities(at(0, -1.5, 0), player, createInventory()), 1);
  assert.equal(pickupItemEntities(at(0, -1.51, 0), player, createInventory()), 0);
  // Explicit override still works.
  assert.equal(pickupItemEntities(at(0, 2, 0), player, createInventory(), { vertical: 2 }), 1);
});


test('physics constants and player AABB 0.6x1.8', () => {
  assert.equal(PLAYER_WIDTH, 0.6);
  assert.equal(PLAYER_HEIGHT, 1.8);
  assert.equal(PLAYER_EYE_HEIGHT, 1.62);
  assert.equal(REACH_SURVIVAL, 3.0);
  assert.equal(REACH_CREATIVE, 4.5);
  const box = playerAABB({ x: 10, y: 64, z: -3 });
  assert.ok(Math.abs(box.min.x - 9.7) < 1e-9);
  assert.ok(Math.abs(box.max.x - 10.3) < 1e-9);
  assert.equal(box.min.y, 64);
  assert.ok(Math.abs(box.max.y - 65.8) < 1e-9);
  assert.deepEqual(eyePosition({ x: 0, y: 64, z: 0 }), { x: 0, y: 65.62, z: 0 });
  assert.equal(aabbIntersects(blockAABB({ x: 0, y: 64, z: 0 }), box), false);
  assert.equal(aabbIntersects(blockAABB({ x: 10, y: 64, z: -3 }), box), true);
  // Touching faces do not intersect, so standing on a block is legal.
  assert.equal(aabbIntersects(blockAABB({ x: 10, y: 63, z: -3 }), box), false);
});

test('lookDirection yaw pitch unit vector', () => {
  const fwd = lookDirection(0, 0);
  assert.ok(Math.abs(fwd.x) < 1e-9 && Math.abs(fwd.z + 1) < 1e-9);
  const up = lookDirection(0, Math.PI / 2);
  assert.ok(Math.abs(up.y - 1) < 1e-9);
  const d = lookDirection(1.1, 0.4);
  assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9);
});

test('voxelRaycast DDA hit, normal, distance, miss, reach limit', () => {
  const solid = (x, y, z) => x === 3 && y === 0 && z === 0;
  const hit = voxelRaycast({ x: 0.5, y: 0.5, z: 0.5 }, { x: 1, y: 0, z: 0 }, REACH_CREATIVE, solid);
  assert.deepEqual({ x: hit.x, y: hit.y, z: hit.z }, { x: 3, y: 0, z: 0 });
  assert.deepEqual(hit.normal, { x: -1, y: 0, z: 0 });
  assert.ok(Math.abs(hit.distance - 2.5) < 1e-9);
  assert.deepEqual(placementTarget(hit), { x: 2, y: 0, z: 0 });
  assert.equal(voxelRaycast({ x: 0.5, y: 0.5, z: 0.5 }, { x: 1, y: 0, z: 0 }, REACH_SURVIVAL - 1, solid), null);
  assert.equal(voxelRaycast({ x: 0.5, y: 0.5, z: 0.5 }, { x: 0, y: 1, z: 0 }, 4.5, solid), null);
  const down = voxelRaycast({ x: 0.5, y: 3.5, z: 0.5 }, { x: 0, y: -1, z: 0 }, 4.5,
    (x, y, z) => y === 0);
  assert.deepEqual(down.normal, { x: 0, y: 1, z: 0 });
  assert.equal(down.y, 0);
  const inside = voxelRaycast({ x: 3.2, y: 0.5, z: 0.5 }, { x: 1, y: 0, z: 0 }, 4.5, solid);
  assert.equal(inside.distance, 0);
});

test('voxelRaycast rejects malformed numeric inputs without calling the world', () => {
  let calls = 0;
  const solid = () => { calls++; return false; };
  const origin = { x: 0.5, y: 0.5, z: 0.5 };
  const dir = { x: 1, y: 0, z: 0 };
  for (const args of [
    [{ x: NaN, y: 0, z: 0 }, dir, 4],
    [origin, { x: Infinity, y: 0, z: 0 }, 4],
    [origin, { x: 0, y: 0, z: 0 }, 4],
    [origin, dir, Infinity],
    [origin, dir, -1],
  ]) assert.equal(voxelRaycast(...args, solid), null);
  assert.equal(calls, 0);
  assert.equal(voxelRaycast(origin, dir, 4, null), null);
});

test('canPlaceBlock refuses occupied cell and player body', () => {
  const hit = { x: 3, y: 0, z: 0, normal: { x: -1, y: 0, z: 0 } };
  assert.equal(canPlaceBlock(hit, () => false, { x: 0.5, y: 0, z: 0.5 }), true);
  assert.equal(canPlaceBlock(hit, (x) => x === 2, null), false);
  assert.equal(canPlaceBlock(hit, () => false, { x: 2.5, y: 0, z: 0.5 }), false);
  assert.equal(canPlaceBlock(null, () => false, null), false);
});

test('stepPhysics falls, lands on ground, walls block sideways', () => {
  const floor = (x, y, z) => y < 0;
  const body = { pos: { x: 0.5, y: 2, z: 0.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: false };
  for (let i = 0; i < 60 && !body.onGround; i++) stepPhysics(body, 1 / 60, floor);
  assert.equal(body.onGround, true);
  assert.equal(body.pos.y, 0);
  assert.equal(body.vel.y, 0);
  const wall = (x, y, z) => y < 0 || x >= 2;
  const runner = { pos: { x: 0.5, y: 0, z: 0.5 }, vel: { x: 4, y: 0, z: 0 }, onGround: false };
  for (let i = 0; i < 60; i++) { runner.vel.x = 4; stepPhysics(runner, 1 / 60, wall); }
  assert.ok(runner.pos.x <= 2 - PLAYER_WIDTH / 2 + 1e-9);
  assert.equal(runner.pos.y, 0);
});

test('stepPhysics and tickMovement ignore negative dt (stale rAF timestamp)', () => {
  const floor = (x, y, z) => y < 0;
  const body = { pos: { x: 0.5, y: 0, z: 0.5 }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
  stepPhysics(body, -1.7, floor);
  assert.deepEqual(body.pos, { x: 0.5, y: 0, z: 0.5 });
  const r = tickMovement(body, { z: -1 }, -1.7, floor, {});
  assert.deepEqual(body.pos, { x: 0.5, y: 0, z: 0.5 });
  assert.equal(r.fallDamage, 0);
});

test('mining helpers: seconds, crack stage, target switch reset', () => {
  assert.equal(miningSeconds(0), 0);
  assert.ok(Math.abs(miningSeconds(1.5, 1, true) - 2.25) < 1e-9);
  assert.ok(miningSeconds(1.5, 1, false) > miningSeconds(1.5, 1, true));
  assert.ok(miningSeconds(1.5, 6, true) < miningSeconds(1.5, 1, true));
  assert.equal(breakStage(0), -1);
  assert.equal(breakStage(0.05), 0);
  assert.equal(breakStage(0.95), 9);
  const st = createMiningState();
  let r = tickMining(st, '1,2,3', 0.5, 2);
  assert.equal(r.done, false);
  assert.ok(Math.abs(r.progress - 0.25) < 1e-9);
  r = tickMining(st, '9,9,9', 0.5, 2); // switching target resets
  assert.ok(Math.abs(r.progress - 0.25) < 1e-9);
  r = tickMining(st, '9,9,9', 2, 2);
  assert.equal(r.done, true);
  assert.equal(st.key, null);
  assert.equal(tickMining(st, null, 1, 2).done, false);
});


// ------------------------------------------------- containers and furnace

test('container shape: chest 27, double chest 54, empty', () => {
  assert.equal(createContainer().slots.length, CONTAINER_SIZE);
  assert.equal(createContainer(DOUBLE_CONTAINER_SIZE).slots.length, 54);
  assert.ok(createContainer().slots.every((s) => s === null));
});

test('containerAdd merges, caps at maxStack, returns leftover', () => {
  const c = createContainer(2);
  assert.equal(containerAdd(c, 'stone', 70), 0);
  assert.deepEqual(c.slots[0], stack('stone', 64));
  assert.deepEqual(c.slots[1], stack('stone', 6));
  assert.equal(containerAdd(c, 'stone', 100), 42);
  assert.equal(containerCount(c, 'stone'), 128);
  assert.equal(containerAdd(c, 'snowball', 20), 20); // full, 16-cap never overflows
});

test('containerRemove takes across stacks', () => {
  const c = createContainer();
  containerAdd(c, 'iron', 100);
  assert.equal(containerRemove(c, 'iron', 70), 70);
  assert.equal(containerCount(c, 'iron'), 30);
  assert.equal(containerRemove(c, 'iron', 999), 30);
  assert.equal(containerCount(c, 'iron'), 0);
});

test('transfer inventory <-> container moves whole or partial stack', () => {
  const inv = createInventory();
  const c = createContainer(1);
  addItem(inv, 'stone', 64);
  containerAdd(c, 'stone', 60);
  assert.equal(transferToContainer(inv, 0, c), 4); // only room for 4
  assert.deepEqual(inv.slots[0], stack('stone', 60));
  assert.equal(transferToContainer(inv, 36, c), 0); // armor never transfers
  const inv2 = createInventory();
  assert.equal(transferToInventory(c, 0, inv2), 64);
  assert.equal(c.slots[0], null);
  assert.equal(countItem(inv2, 'stone'), 64);
});

test('smelt and fuel tables: coal smelts 8, unknown ids are inert', () => {
  assert.equal(smeltRecipeFor('raw_iron').output.id, 'iron_ingot');
  assert.equal(smeltRecipeFor('stone'), null);
  assert.equal(fuelSeconds('coal'), FURNACE_COOK_SECONDS * 8);
  assert.equal(fuelSeconds('stone'), 0);
  assert.ok(SMELT_RECIPES.length >= 8);
  assert.ok(FUEL_SECONDS.lava_bucket > FUEL_SECONDS.coal);
});

test('furnace smelts one item per 10s while fuel burns', () => {
  const f = createFurnace();
  f.input = stack('raw_iron', 3);
  f.fuel = stack('coal', 1);
  let r = tickFurnace(f, 10);
  assert.equal(r.smelted, 1);
  assert.equal(r.lit, true);
  assert.deepEqual(f.output, stack('iron_ingot', 1));
  assert.equal(f.input.count, 2);
  assert.equal(f.fuel, null); // coal consumed when lit
  r = tickFurnace(f, 25);
  assert.equal(r.smelted, 2);
  assert.equal(f.input, null);
  assert.deepEqual(f.output, stack('iron_ingot', 3));
  assert.equal(f.burnLeft, 45); // 80 - 10 - 25, still burning
});

test('furnace does not light fuel with nothing smeltable', () => {
  const f = createFurnace();
  f.input = stack('stone', 1);
  f.fuel = stack('coal', 1);
  const r = tickFurnace(f, 30);
  assert.equal(r.smelted, 0);
  assert.equal(r.lit, false);
  assert.deepEqual(f.fuel, stack('coal', 1));
  assert.equal(f.burnLeft, 0);
});

test('furnace blocked output stops cooking, input kept', () => {
  const f = createFurnace();
  f.input = stack('raw_iron', 1);
  f.fuel = stack('coal', 1);
  f.output = stack('glass', 1);
  const r = tickFurnace(f, 30);
  assert.equal(r.smelted, 0);
  assert.deepEqual(f.input, stack('raw_iron', 1));
  assert.deepEqual(f.fuel, stack('coal', 1)); // never lit
});

test('furnace swapping input loses cook progress', () => {
  const f = createFurnace();
  f.input = stack('raw_iron', 1);
  f.fuel = stack('coal', 1);
  tickFurnace(f, 6);
  assert.equal(f.cookProgress, 6);
  f.input = stack('sand', 1);
  const r = tickFurnace(f, 6);
  assert.equal(r.smelted, 0); // restarted from zero, needs full 10s
  assert.equal(f.cookProgress, 6);
  assert.equal(tickFurnace(f, 4).smelted, 1);
  assert.deepEqual(f.output, stack('glass', 1));
});

test('furnace custom recipes and fuels from the game', () => {
  const f = createFurnace();
  f.input = stack('paw_ore', 2);
  f.fuel = stack('ember', 1);
  const r = tickFurnace(f, 20, {
    recipes: [{ input: 'paw_ore', output: { id: 'paw_ingot', count: 2 } }],
    fuels: { ember: 25 },
  });
  assert.equal(r.smelted, 2);
  assert.deepEqual(f.output, stack('paw_ingot', 4));
});

// PawCraft 0.5.0 survival, hunger, XP, redstone
import { movementSpeed, fallDamage, damageDurability, shieldBlock, createChunkStore,
  createPlayerStats, eatFood, addExhaustion, canSprint, tickSurvival, xpForLevel,
  xpToNextLevel, levelFromXp, addXp, spendLevels, splitXpOrbs, enchantingOffers,
  armorReducedDamage, applyEffect, brewPotion, createTrade, doTrade, timeOfDay,
  canMobSpawn, canHarvest, fluidFlow, explosionDamage, portalFrameValid,
  createRedstone, rsSet, rsGet, rsTick, rsPower, containerSignal } from './pawcraft.js';

test('0.5.0 movement, fall, durability, shield, chunks', () => {
  assert.equal(movementSpeed({}), 4.317);
  assert.equal(movementSpeed({ sprint: true }), 5.612);
  assert.ok(movementSpeed({ sneaking: true }) < 1.3);
  assert.equal(fallDamage(3), 0); assert.equal(fallDamage(4), 1); assert.equal(fallDamage(10), 7);
  const pick = { id: 'iron_pickaxe', tier: 'iron', count: 1 };
  assert.equal(damageDurability(pick, 10).left, 240);
  assert.equal(shieldBlock(8, { blocking: true }).damage, 0);
  assert.equal(shieldBlock(8, { blocking: true, axe: true }).disabledSeconds, 5);
  const store = createChunkStore(); store.set(17, 64, -1, 'stone');
  assert.equal(store.get(17, 64, -1), 'stone'); assert.equal(store.chunkCount(), 1);
});

test('chunk save loading filters corrupt records and invalid coordinates safely', () => {
  const store = createChunkStore();
  store.set(1, 2, 3, 'dirt');
  assert.equal(store.load(null), false);
  assert.equal(store.get(1, 2, 3), 'dirt'); // invalid top level is non-destructive
  assert.equal(store.load([
    ['1,-1', [['17,64,-1', 'stone'], ['NaN,64,-1', 'lava'], ['18,64,-1', ''],
      ['1,2,3,4', 'sand'], ['17,64,-1', { id: 'bad' }], null]],
    ['NaN,0', [['0,0,0', 'gold']]],
    ['0,0', [['-1,0,0', 'dirt'], ['0,0,0', 'grass'], ['0,0,0', 'water']]],
    ['9007199254740992,0', [['0,0,0', 'stone']]],
    ['bad-record'],
  ]), true);
  assert.equal(store.get(17, 64, -1), 'stone');
  assert.equal(store.get(0, 0, 0), 'water');
  assert.equal(store.get(-1, 0, 0), null); // block cannot be placed in another chunk's record
  assert.equal(store.get(1, 2, 3), null); // successful load replaces prior world
  assert.equal(store.chunkCount(), 2);
});

test('0.5.0 hunger saturation exhaustion regen starvation', () => {
  const s = createPlayerStats(); s.hunger = 10; s.saturation = 0;
  assert.equal(eatFood(s, 'bread'), true); assert.equal(s.hunger, 15); assert.equal(s.saturation, 6);
  addExhaustion(s, 4); assert.equal(s.saturation, 5);
  s.hunger = 6; assert.equal(canSprint(s), false);
  s.hunger = 18; s.saturation = 0; s.health = 10; tickSurvival(s, 4);
  assert.equal(s.health, 11);
  s.hunger = 0; s.health = 5; tickSurvival(s, 4); assert.equal(s.health, 4);
  const b = createPlayerStats(); tickSurvival(b, 16, { underwater: true });
  assert.ok(b.health < 20);
});

test('0.5.0 xp curve levels enchanting orbs', () => {
  assert.equal(xpForLevel(30), 1395); assert.equal(xpToNextLevel(0), 7);
  assert.equal(xpToNextLevel(16), 42); assert.equal(xpToNextLevel(31), 121);
  const s = createPlayerStats(); const r = addXp(s, 1395);
  assert.equal(r.level, 30); assert.equal(spendLevels(s, 3), true);
  assert.equal(levelFromXp(s.xp).level, 27);
  assert.equal(splitXpOrbs(100).reduce((a,b)=>a+b,0), 100);
  assert.equal(enchantingOffers(30, 15, () => 0.5)[2].costLevels, 3);
});

test('0.5.0 armor effects brewing trading world helpers', () => {
  assert.ok(armorReducedDamage(10, 20, 8) < 3.01);
  const s = createPlayerStats(); s.health = 10; applyEffect(s, 'regeneration', 10, 0);
  tickSurvival(s, 2.5); assert.ok(s.health > 10);
  assert.equal(brewPotion('water', 'nether_wart'), 'awkward');
  assert.equal(brewPotion('awkward', 'sugar'), 'swiftness');
  const trade = createTrade({ cost: 5, give: 'bread' }); assert.equal(doTrade(trade).give, 'bread');
  assert.equal(timeOfDay(13000).phase, 'night');
  assert.equal(canMobSpawn({ hostile: true, light: 15 }), false);
  assert.equal(canHarvest('obsidian', 'iron'), false);
  assert.equal(canHarvest('obsidian', 'diamond'), true);
  assert.ok(fluidFlow(new Map([['0,64,0', 0]])).size > 1);
  assert.ok(explosionDamage(1) > explosionDamage(5));
  assert.equal(portalFrameValid(2, 3), true);
});

test('0.5.0 redstone dust decay repeater delay lock comparator torch', () => {
  const w = createRedstone();
  rsSet(w, 0, 0, 0, 'lever', { on: true });
  for (let x = 1; x <= 16; x++) rsSet(w, x, 0, 0, 'dust');
  assert.equal(rsPower(w, 1, 0, 0), 15);
  assert.equal(rsPower(w, 15, 0, 0), 1);
  assert.equal(rsPower(w, 16, 0, 0), 0);
  const w2 = createRedstone();
  rsSet(w2, 0, 0, 0, 'lever', { on: true });
  rsSet(w2, 1, 0, 0, 'repeater', { facing: 'east', delay: 4 });
  rsSet(w2, 2, 0, 0, 'lamp');
  rsTick(w2, 4); assert.equal(rsGet(w2, 2, 0, 0).powered, false);
  rsTick(w2, 6); assert.equal(rsGet(w2, 2, 0, 0).powered, true);
  const w3 = createRedstone();
  rsSet(w3, 0, 0, 0, 'container', { container: { slots: [{ id: 'stone', count: 64 }] } });
  rsSet(w3, 1, 0, 0, 'comparator', { facing: 'east', mode: 'subtract' });
  rsSet(w3, 2, 0, 0, 'dust');
  assert.equal(containerSignal({ slots: [{ id: 'stone', count: 64 }] }), 15);
  rsTick(w3, 4); assert.equal(rsPower(w3, 2, 0, 0), 15);
  const w4 = createRedstone();
  rsSet(w4, 0, 0, 0, 'solid');
  rsSet(w4, 1, 0, 0, 'torch', { facing: 'east' });
  rsSet(w4, 2, 0, 0, 'dust');
  rsTick(w4, 4); assert.equal(rsPower(w4, 2, 0, 0), 15);
});

test('0.5.0 redstone piston sticky hopper observer quasi', () => {
  const w = createRedstone();
  rsSet(w, 0, 0, 0, 'lever', { on: true });
  rsSet(w, 1, 0, 0, 'sticky_piston', { facing: 'east' });
  rsSet(w, 2, 0, 0, 'solid');
  rsTick(w, 2); assert.equal(rsGet(w, 1, 0, 0).extended, true);
  assert.ok(rsGet(w, 3, 0, 0));
  rsGet(w, 0, 0, 0).on = false; rsTick(w, 2);
  assert.ok(rsGet(w, 2, 0, 0));
  const h = createRedstone();
  rsSet(h, 0, 1, 0, 'hopper', { facing: 'down', items: ['apple'] });
  rsSet(h, 0, 0, 0, 'container', { items: [] });
  rsTick(h, 2); assert.deepEqual(rsGet(h, 0, 0, 0).items, ['apple']);
  const q = createRedstone();
  rsSet(q, 0, 1, 0, 'lever', { on: true });
  rsSet(q, 1, 1, 0, 'dust');
  rsSet(q, 1, 0, 0, 'piston', { facing: 'east' });
  rsTick(q, 2); assert.equal(rsGet(q, 1, 0, 0).extended, true);
});

import {
  createVillager, villagerClaimWorkstation, villagerLoseWorkstation,
  villagerTrade, villagerRestock, villagerOfferPrice, villagerGossip,
  villagerShareGossip, villagerReputation, villagerFeed, villagerBreed,
  villagerCanBreed, tickVillager, villagerSchedule, villageCanSummonGolem,
  villagerZombieConvert, villagerCure, raidWaves, heroDiscount,
  createWanderingTrader, villagerDesign, villagerBadge, VILLAGER_PROFESSIONS,
} from './pawcraft.js';

test('0.6.0 villager professions workstations nitwit', () => {
  assert.equal(PAWCRAFT_VERSION, '0.84.0');
  assert.equal(Object.keys(VILLAGER_PROFESSIONS).length, 13);
  const v = createVillager();
  assert.equal(villagerClaimWorkstation(v, 'composter'), true);
  assert.equal(v.profession, 'farmer');
  assert.ok(v.offers.length > 5);
  assert.equal(villagerLoseWorkstation(v), true);
  assert.equal(v.profession, 'none');
  const n = createVillager({ profession: 'nitwit' });
  assert.equal(villagerClaimWorkstation(n, 'lectern'), false);
  const baby = createVillager({ baby: true });
  assert.equal(villagerClaimWorkstation(baby, 'lectern'), false);
});

test('0.6.0 villager trading levels restock demand', () => {
  const v = createVillager({ profession: 'librarian' });
  const breadIdx = v.offers.findIndex((o) => o.level === 5);
  assert.equal(villagerTrade(v, breadIdx), null); // master locked at novice
  const idx = v.offers.findIndex((o) => o.give === 'bookshelf');
  const first = villagerTrade(v, idx);
  assert.equal(first.give, 'bookshelf');
  assert.equal(v.traded, true);
  assert.equal(villagerLoseWorkstation(v), false); // locked after trade
  v.offers[idx].uses = v.offers[idx].maxUses;
  assert.equal(villagerTrade(v, idx), null);
  assert.equal(villagerRestock(v, 1), true);
  assert.equal(v.offers[idx].uses, 0);
  assert.equal(villagerRestock(v, 1), true);
  assert.equal(villagerRestock(v, 1), false); // twice per day max
  assert.equal(villagerRestock(v, 2), true);
  const rich = createVillager({ profession: 'farmer', xp: 250 });
  assert.equal(rich.level, 5);
  assert.equal(villagerBadge(rich), 'diamond');
});

test('0.6.0 villager gossip cure hero prices', () => {
  const v = createVillager({ profession: 'farmer' });
  const offer = { level: 1, cost: 20, give: 'x', giveCount: 1, maxUses: 12, uses: 0, demand: 0 };
  assert.equal(villagerOfferPrice(v, offer), 20);
  villagerGossip(v, 'player', 'major_negative', 10);
  assert.ok(villagerOfferPrice(v, offer) > 20);
  const v2 = createVillager({ profession: 'farmer' });
  villagerGossip(v2, 'player', 'major_positive', 20);
  assert.ok(villagerOfferPrice(v2, offer) < 20);
  assert.ok(villagerOfferPrice(v2, offer, { heroLevel: 5 }) <=
    villagerOfferPrice(v2, offer, { heroLevel: 1 }));
  assert.equal(Math.round(heroDiscount(1) * 100), 30);
  assert.equal(Math.round(heroDiscount(5) * 100), 55);
  const other = createVillager({ profession: 'farmer' });
  villagerShareGossip(v2, other, 'player');
  assert.ok(villagerReputation(other, 'player') > 0);
});

test('0.6.0 villager breeding baby golem schedule', () => {
  const a = createVillager({ profession: 'farmer' });
  const b = createVillager();
  assert.equal(villagerFeed(a, 'bread', 3), true);
  assert.equal(villagerFeed(b, 'carrot', 12), true);
  assert.equal(villagerCanBreed(a, b, 0), false); // no free bed
  const baby = villagerBreed(a, b, 1, () => 0.9);
  assert.ok(baby && baby.baby);
  assert.equal(villagerBreed(a, b, 1), null); // cooldown
  assert.equal(tickVillager(baby, 24000), 'grew_up');
  assert.equal(villagerSchedule(3000), 'work');
  assert.equal(villagerSchedule(10000), 'gather');
  assert.equal(villagerSchedule(15000), 'sleep');
  const village = [a, b, createVillager()].map((v) => ({ ...v, sleptRecently: true }));
  assert.equal(villageCanSummonGolem(village), true);
});

test('0.6.0 villager zombie cure raid wandering design', () => {
  const v = createVillager({ profession: 'cleric' });
  assert.equal(villagerZombieConvert(v, 'hard', () => 0.1), true);
  assert.equal(v.zombie, true);
  assert.equal(villagerCure(v, {}), null);
  const cured = villagerCure(v, { weakness: true, goldenApple: true, rng: () => 0 });
  assert.equal(cured.cureTicks, 3600);
  assert.equal(v.zombie, false);
  assert.equal(raidWaves('easy'), 3);
  assert.equal(raidWaves('hard', 2), 8);
  const wt = createWanderingTrader();
  assert.equal(wt.llamas, 2);
  assert.ok(wt.offers.length >= 5);
  const d = villagerDesign(createVillager({ profession: 'farmer', biome: 'desert' }));
  assert.equal(d.nose, 'big');
  assert.equal(d.unibrow, true);
  assert.equal(d.arms, 'crossed');
  assert.equal(d.hat, 'straw');
});

import {
  containerRows, furnaceShiftTarget, clickFurnaceSlot, shiftClickToFurnace,
} from './pawcraft-ui.js';

test('container/furnace screens: pure routing helpers (#576 step 2)', () => {
  assert.equal(containerRows(27), 3);
  assert.equal(containerRows(54), 6);
  assert.equal(containerRows(1), 1);
  const f = createFurnace();
  assert.equal(furnaceShiftTarget(stack('raw_iron', 3), f), 'input');
  assert.equal(furnaceShiftTarget(stack('coal', 3), f), 'fuel');
  assert.equal(furnaceShiftTarget(stack('dirt', 3), f), null);
  assert.equal(furnaceShiftTarget(null, f), null);
  // Input occupied by another smeltable: second kind has nowhere to go.
  f.input = stack('sand', 1);
  assert.equal(furnaceShiftTarget(stack('raw_iron', 3), f), null);
  assert.equal(furnaceShiftTarget(stack('sand', 3), f), 'input');
  // Log is both smeltable (charcoal) and fuel: input wins, documented.
  f.input = null;
  assert.equal(furnaceShiftTarget(stack('log', 3), f), 'input');
});

test('container/furnace screens: shift-click and output take-only', () => {
  const inv = createInventory();
  addItem(inv, 'raw_iron', 70);
  addItem(inv, 'coal', 10);
  addItem(inv, 'dirt', 5);
  const f = createFurnace();
  assert.equal(shiftClickToFurnace(inv, 0, f), 64);
  assert.equal(f.input.count, 64);
  assert.equal(shiftClickToFurnace(inv, 1, f), 0); // input full at 64, rest stays
  assert.equal(shiftClickToFurnace(inv, 2, f), 10);
  assert.equal(f.fuel.id, 'coal');
  assert.equal(shiftClickToFurnace(inv, 3, f), 0); // dirt stays
  // Output: take-only.
  f.output = stack('iron_ingot', 5);
  assert.deepEqual(clickFurnaceSlot(f, 'output', 0, stack('dirt', 1)), stack('dirt', 1));
  assert.equal(f.output.count, 5);
  const held = clickFurnaceSlot(f, 'output', 0, null);
  assert.equal(held.count, 5);
  assert.equal(f.output, null);
  assert.deepEqual(clickFurnaceSlot(f, 'output', 0, stack('iron_ingot', 2)),
    stack('iron_ingot', 2)); // cannot place back into empty output
  // Input slot behaves like a normal slot, right click halves.
  f.input = stack('raw_iron', 7);
  const half = clickFurnaceSlot(f, 'input', 2, null);
  assert.equal(half.count, 4);
  assert.equal(f.input.count, 3);
});

import { useHeldItem, blockWithOffhand, SHIELD_DURABILITY, OFFHAND_SLOT } from './pawcraft.js';
test('0.7.0 durability hooks: useHeldItem wears and breaks, offhand shield blocks', () => {
  const inv = { slots: Array(41).fill(null) };
  inv.slots[0] = { id: 'iron_pickaxe', count: 1, tier: 'iron' };
  let r = useHeldItem(inv, 0, 10);
  assert.equal(r.broken, false); assert.equal(r.left, 240);
  r = useHeldItem(inv, 0, 240);
  assert.equal(r.broken, true); assert.equal(inv.slots[0], null);
  inv.slots[1] = { id: 'dirt', count: 64 };
  r = useHeldItem(inv, 1, 5);
  assert.equal(r.broken, false); assert.equal(inv.slots[1].count, 64);
  assert.equal(useHeldItem(inv, 2).empty, true);
  // No shield in offhand: no block even when "blocking".
  assert.equal(blockWithOffhand(inv, 8, { blocking: true }).damage, 8);
  inv.slots[OFFHAND_SLOT] = { id: 'shield', count: 1 };
  r = blockWithOffhand(inv, 8, { blocking: true, now: 100 });
  assert.equal(r.damage, 0); assert.equal(r.blocked, 8);
  assert.equal(inv.slots[OFFHAND_SLOT].damage, 9); // floor(8)+1
  assert.equal(inv.slots[OFFHAND_SLOT].maxDurability, SHIELD_DURABILITY);
  // Axe disables for 5 s; inside the window the shield does not block.
  r = blockWithOffhand(inv, 8, { blocking: true, axe: true, now: 100 });
  assert.equal(r.disabledSeconds, 5);
  assert.equal(blockWithOffhand(inv, 8, { blocking: true, now: 103 }).damage, 8);
  assert.equal(blockWithOffhand(inv, 8, { blocking: true, now: 106 }).damage, 0);
  // Worn shield breaks and empties the offhand.
  inv.slots[OFFHAND_SLOT].damage = SHIELD_DURABILITY - 2;
  r = blockWithOffhand(inv, 8, { blocking: true, now: 200 });
  assert.equal(r.broken, true); assert.equal(inv.slots[OFFHAND_SLOT], null);
});

import { itemIconPixels, hasItemIcon, drawItemIcon, itemIconHTML } from './pawcraft-ui.js';
test('0.8.0 hand drawn pixel icons: tools, armor, food, tiers, fallback', () => {
  const ids = ['wooden_sword','stone_pickaxe','iron_axe','diamond_shovel','golden_hoe',
    'netherite_sword','paw_pickaxe','bow','arrow','shield','shears','fishing_rod',
    'flint_and_steel','stick','leather_helmet','chainmail_chestplate','iron_leggings',
    'diamond_boots','leaf_cap','leaf_wrap','stone_plates','iron_greaves','bread','apple',
    'golden_apple','carrot','golden_carrot','potato','baked_potato','beetroot','melon_slice',
    'sweet_berries','cookie','cake','pumpkin_pie','mushroom_stew','rabbit_stew','beetroot_soup',
    'dried_kelp','honey_bottle','cooked_beef','beef','cooked_porkchop','cooked_chicken',
    'chicken','cooked_cod','salmon','rotten_flesh','egg','heal','kb'];
  for (const id of ids) {
    const p = itemIconPixels(id);
    assert.ok(p, id + ' has an icon');
    assert.equal(p.rows.length, 16, id);
    for (const row of p.rows) assert.equal(row.length, 16, id + ' row ' + row);
    for (const row of p.rows) for (const ch of row)
      if (ch !== '.') assert.match(p.palette[ch] || '', /^#[0-9a-f]{6}$/i, id + ' ' + ch);
  }
  assert.notEqual(itemIconPixels('wooden_sword').palette.M, itemIconPixels('diamond_sword').palette.M);
  assert.equal(itemIconPixels('sword', { tier: 1 }).material, 'wooden');
  assert.equal(itemIconPixels('sword', { tier: 4 }).material, 'diamond');
  assert.equal(itemIconPixels('pick', { tier: 3 }).material, 'iron');
  assert.equal(itemIconPixels('armor', { tier: 0 }).material, 'leather');
  assert.equal(itemIconPixels('armor', { tier: 3 }).material, 'diamond');
  assert.equal(itemIconPixels('heal').palette.A, itemIconPixels('golden_apple').palette.A);
  assert.equal(hasItemIcon('wool'), false);
  assert.equal(itemIconPixels('nope_xyz'), null);
  assert.equal(itemIconHTML('nope_xyz'), '');
  const painted = [];
  const g = { fillStyle: '', fillRect: (x, y, w, h) => painted.push([x, y, w, h, g.fillStyle]) };
  assert.equal(drawItemIcon(g, 'iron_sword', 32), true);
  assert.ok(painted.length > 40 && painted.every(([, , w, h]) => w === 2 && h === 2));
  assert.equal(drawItemIcon(g, 'wool', 32), false);
});

import { tickMovement, tickEffects, createKeyState, freezingProgress, freezingJumpMultiplier,
  isFreezingImmune, throwIceBall, iceBallDamage, ICE_BALL,
  createFrostbite, frostbiteMelee, frostbiteDrops, tickColdConversion,
  FREEZING_POTION_SECONDS, SPEED_WALK, SPEED_SPRINT, SPEED_SNEAK, SPEED_SWIM,
} from './pawcraft.js';

const flatGround = (x, y, z) => y < 0;
function bodyAt(x = 0.5, y = 0, z = 0.5) {
  return { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, onGround: true };
}

test('0.9.0 movement: sprint key, speed, hunger rule, exhaustion', () => {
  const ks = createKeyState(null);
  ks.keys.add('ControlLeft'); ks.keys.add('KeyW'); ks.keys.add('ShiftLeft');
  assert.equal(ks.axis().sprint, true);
  assert.equal(ks.axis().sneak, true);
  const stats = createPlayerStats();
  const b = bodyAt();
  let r = tickMovement(b, { z: -1, sprint: true }, 0.1, flatGround, { stats });
  assert.equal(r.sprinting, true);
  assert.equal(r.speed, SPEED_SPRINT);
  assert.ok(b.pos.z < 0.5 - 0.5); // moved forward about 0.56 blocks
  assert.ok(stats.exhaustion > 0);
  stats.hunger = 6;
  r = tickMovement(bodyAt(), { z: -1, sprint: true }, 0.1, flatGround, { stats });
  assert.equal(r.sprinting, false);
  assert.equal(r.speed, SPEED_WALK);
});

test('0.9.0 movement: sneak speed, eye height, edge guard', () => {
  const b = bodyAt();
  const r = tickMovement(b, { z: -1, sneak: true }, 0.1, flatGround, {});
  assert.equal(r.sneaking, true);
  assert.equal(r.speed, SPEED_SNEAK);
  assert.equal(r.eyeHeight, 1.27);
  // Platform only under z >= 0: sneaking forward must not walk off.
  const platform = (x, y, z) => y < 0 && z >= 0;
  const edge = bodyAt(0.5, 0, 0.35);
  for (let i = 0; i < 30; i++)
    tickMovement(edge, { z: -1, sneak: true }, 0.05, platform, {});
  assert.ok(edge.pos.z > 0, `edge guard held at z=${edge.pos.z}`);
  assert.equal(edge.pos.y, 0);
  // Without sneak the same walk falls off the edge.
  const walker = bodyAt(0.5, 0, 0.35);
  for (let i = 0; i < 30; i++)
    tickMovement(walker, { z: -1 }, 0.05, platform, {});
  assert.ok(walker.pos.y < 0);
});

test('0.9.0 movement: swimming sink, swim up, sprint swim, no fall damage', () => {
  const b = bodyAt(0.5, 5, 0.5); b.onGround = false; b.peakY = 20;
  let r = tickMovement(b, { z: -1 }, 0.1, () => false, { inWater: true });
  assert.equal(r.speed, SPEED_SWIM);
  assert.equal(r.fallDamage, 0);
  const up = bodyAt(0.5, 5, 0.5); up.onGround = false;
  for (let i = 0; i < 10; i++)
    tickMovement(up, { jump: true }, 0.05, () => false, { inWater: true });
  assert.ok(up.pos.y > 5, `swam up to ${up.pos.y}`);
  const sink = bodyAt(0.5, 5, 0.5); sink.onGround = false;
  for (let i = 0; i < 20; i++)
    tickMovement(sink, {}, 0.05, () => false, { inWater: true });
  assert.ok(sink.pos.y < 5 && sink.vel.y >= -1.7);
  r = tickMovement(bodyAt(), { z: -1, sprint: true }, 0.1, flatGround,
    { inWater: true });
  assert.equal(r.swimming, true);
  assert.equal(r.speed, SPEED_SPRINT);
});

test('0.9.0 movement: fall damage on landing, safe fall, feather falling', () => {
  const drop = (height, opts = {}) => {
    const b = bodyAt(0.5, height, 0.5); b.onGround = false; b.peakY = height;
    let r = { fallDamage: 0 };
    for (let i = 0; i < 200 && !b.onGround; i++)
      r = tickMovement(b, {}, 0.05, flatGround, opts);
    return r;
  };
  assert.equal(drop(3).fallDamage, 0);
  assert.equal(drop(4).fallDamage, 1);
  assert.equal(drop(10).fallDamage, 7);
  assert.equal(drop(10, { featherFalling: 4 }).fallDamage, 3);
  assert.equal(drop(10, { softLanding: true }).fallDamage, 0);
});

test('0.9.0 deep freeze: freezing ramp, damage, leather and fire nullify', () => {
  const s = createPlayerStats();
  applyEffect(s, 'freezing', 60);
  tickEffects(s, 3.5);
  assert.ok(Math.abs(freezingProgress(s) - 0.5) < 0.01);
  assert.equal(s.health, 20); // no damage during the 7 s ramp
  assert.ok(freezingJumpMultiplier(s) < 1);
  tickEffects(s, 3.5);
  assert.equal(freezingProgress(s), 1);
  assert.equal(movementSpeed({ freezing: 1 }), SPEED_WALK / 2);
  tickEffects(s, 2);
  assert.equal(s.health, 18.5); // 1.5 HP every 2 s after the ramp
  // Leather nullifies: no more damage, frost fades, effect stays.
  tickEffects(s, 4, { leatherArmor: true });
  assert.equal(s.health, 18.5);
  assert.ok(freezingProgress(s) < 1);
  assert.ok(s.effects.freezing);
  // Fire nullifies the same way.
  const s2 = createPlayerStats(); applyEffect(s2, 'freezing', 60);
  tickEffects(s2, 20, { onFire: true });
  assert.equal(s2.health, 20);
  assert.equal(freezingProgress(s2), 0);
});

test('0.9.0 deep freeze: immunities, vulnerable 5x, powder snow source', () => {
  assert.equal(isFreezingImmune('frostbite'), true);
  assert.equal(isFreezingImmune('zombie'), true);
  assert.equal(isFreezingImmune('player'), false);
  const zombie = createPlayerStats({ entityType: 'zombie' });
  applyEffect(zombie, 'freezing', 60);
  tickEffects(zombie, 30);
  assert.equal(zombie.health, 20);
  const blaze = createPlayerStats({ entityType: 'blaze' });
  applyEffect(blaze, 'freezing', 60);
  tickEffects(blaze, 9); // 7 s ramp + 2 s
  assert.equal(blaze.health, 12.5); // 7.5 HP, five times 1.5
  const snow = createPlayerStats();
  tickSurvival(snow, 9, { inPowderSnow: true });
  assert.equal(snow.health, 18.5);
});

test('0.9.0 deep freeze: ice ball, brewing, frostbite, conversions', () => {
  assert.equal(ICE_BALL.stackSize, 16);
  assert.equal(ICE_BALL.cooldownSeconds, 0);
  assert.equal(iceBallDamage(0), 0);
  assert.equal(iceBallDamage(16), 4);
  assert.ok(iceBallDamage(8) < iceBallDamage(16));
  const thrown = throwIceBall({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, 16);
  assert.equal(thrown.damage, 4);
  assert.equal(thrown.vel.z, -16);
  assert.equal(brewPotion('awkward', 'ice_ball'), 'freezing');
  assert.equal(FREEZING_POTION_SECONDS, 45);
  const fb = createFrostbite({ rng: () => 0.1 });
  assert.equal(fb.health, 24);
  assert.equal(fb.ranged, true);
  const victim = createPlayerStats();
  const hit = frostbiteMelee(victim, 'hard');
  assert.equal(hit.damage, 4.5);
  assert.equal(victim.health, 15.5);
  assert.equal(victim.effects.freezing.seconds, 3);
  const drops = frostbiteDrops(() => 0.99, 0);
  assert.deepEqual(drops, [{ id: 'rotten_flesh', count: 2 },
    { id: 'ice_ball', count: 3 }]);
  const z = { type: 'zombie', convertTicks: 0 };
  assert.equal(tickColdConversion(z, { inPowderSnow: true, leatherArmor: true }, 30), null);
  assert.equal(tickColdConversion(z, { inPowderSnow: true }, 7), null);
  assert.equal(z.shaking, true);
  assert.equal(tickColdConversion(z, { inPowderSnow: true }, 15), 'frostbite');
  assert.equal(tickColdConversion(z, { underwater: true }, 30), 'zombie');
  const husk = { type: 'husk', convertTicks: 0 };
  assert.equal(tickColdConversion(husk, { inPowderSnow: true }, 30), 'zombie');
});

import { fluidContact, tickFluidInteractions, tickFluidSources } from './pawcraft.js';

test('0.10.0 fluid: cobble, obsidian and stone contact rules', () => {
  // Flowing lava meets water: cobblestone, the generator rule.
  assert.equal(fluidContact({ type: 'lava', source: false }, 'water'), 'cobblestone');
  assert.equal(fluidContact('water', { type: 'lava', source: false }), 'cobblestone');
  // Water onto a lava source: obsidian, source is consumed.
  assert.equal(fluidContact({ type: 'lava', source: true }, 'water'), 'obsidian');
  assert.equal(fluidContact({ type: 'lava', source: true }, 'water', { fromAbove: true }), 'obsidian');
  // Lava flowing down onto water from above: stone.
  assert.equal(fluidContact('water', { type: 'lava', source: false }, { fromAbove: true }), 'stone');
  // Same fluid never reacts.
  assert.equal(fluidContact('water', 'water'), null);
  assert.equal(fluidContact('lava', 'lava'), null);
});

test('0.10.0 fluid: generator tick keeps the lava source, reflows after mining', () => {
  // Classic generator row: lava source, flowing lava, water source.
  const cells = new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: false }],
    [blockKey(2, 0, 0), { type: 'water', source: true }],
  ]);
  let r = tickFluidInteractions(cells);
  assert.deepEqual(r.formed, [{ x: 1, y: 0, z: 0, id: 'cobblestone', rule: 'flowing-lava-meets-water' }]);
  assert.equal(r.cells.get(blockKey(0, 0, 0)).source, true); // source kept
  assert.equal(r.cells.has(blockKey(1, 0, 0)), false); // cobble mined away
  // Lava reflows into the empty cell and forms cobble again.
  r.cells.set(blockKey(1, 0, 0), { type: 'lava', source: false });
  r = tickFluidInteractions(r.cells);
  assert.equal(r.formed[0].id, 'cobblestone');
  // Water directly on the source is obsidian, lava above water is stone.
  const obs = tickFluidInteractions(new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }],
    [blockKey(1, 0, 0), { type: 'water', source: false }],
  ]));
  assert.equal(obs.formed[0].id, 'obsidian');
  const stone = tickFluidInteractions(new Map([
    [blockKey(0, 1, 0), { type: 'lava', source: false }],
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]));
  assert.deepEqual(stone.formed, [{ x: 0, y: 0, z: 0, id: 'stone', rule: 'lava-from-above-on-water' }]);
});

test('0.10.0 movement: step assist climbs one block, wall still blocks', () => {
  const ledge = (x, y, z) => y < 0 || (z < 0 && y < 1);
  const b = bodyAt(0.5, 0, 0.6);
  for (let i = 0; i < 20; i++)
    tickMovement(b, { z: -1 }, 0.05, ledge, { stepHeight: 1.02 });
  assert.ok(b.pos.z < -0.5 && b.pos.y >= 0.99, `stepped up to y=${b.pos.y} z=${b.pos.z}`);
  const wall = (x, y, z) => y < 0 || (z < 0 && y < 3);
  const w = bodyAt(0.5, 0, 0.6);
  for (let i = 0; i < 20; i++)
    tickMovement(w, { z: -1 }, 0.05, wall, { stepHeight: 1.02 });
  assert.ok(w.pos.z > -0.2 && w.pos.y === 0, `wall held at z=${w.pos.z}`);
});

test('0.10.0 movement: external knockback velocity adds to input', () => {
  const b = bodyAt();
  tickMovement(b, {}, 0.1, flatGround, { externalVel: { x: 6.5, z: 0 } });
  assert.ok(b.pos.x > 1.1, `knocked to x=${b.pos.x}`);
});

test('0.11.0 fluid: two adjacent sources make infinite water, lava never', () => {
  const W = (source) => ({ type: 'water', source });
  // Classic 2x2 infinite pool corner: flowing cell between two
  // sources on a solid floor becomes a source, input untouched.
  const pool = new Map([
    [blockKey(0, 0, 0), W(true)], [blockKey(1, 0, 0), W(false)],
    [blockKey(0, 0, 1), W(false)], [blockKey(1, 0, 1), W(true)],
  ]);
  const solid = new Set([0, 1].flatMap((x) => [0, 1].map((z) => blockKey(x, -1, z))));
  const r = tickFluidSources(pool, { solid });
  assert.deepEqual(r.formed.map((f) => [f.x, f.z, f.id, f.rule]),
    [[1, 0, 'water_source', 'two-adjacent-sources'],
     [0, 1, 'water_source', 'two-adjacent-sources']]);
  assert.equal(r.cells.get(blockKey(1, 0, 0)).source, true);
  assert.equal(pool.get(blockKey(1, 0, 0)).source, false);
  // One source only, or no support below: stays flowing.
  const one = new Map([[blockKey(0, 0, 0), W(true)], [blockKey(1, 0, 0), W(false)]]);
  assert.equal(tickFluidSources(one, { solid }).formed.length, 0);
  const air = new Map([
    [blockKey(0, 5, 0), W(true)], [blockKey(1, 5, 0), W(false)],
    [blockKey(2, 5, 0), W(true)],
  ]);
  assert.equal(tickFluidSources(air).formed.length, 0);
  // A water source below supports it too; predicate form works.
  air.set(blockKey(1, 4, 0), W(true));
  assert.equal(tickFluidSources(air, { solid: () => false }).formed.length, 1);
  // Lava between two lava sources never becomes a source.
  const lava = new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: false }],
    [blockKey(2, 0, 0), { type: 'lava', source: true }],
  ]);
  assert.equal(tickFluidSources(lava, { solid: () => true }).formed.length, 0);
  // Snapshot tick: a chain fills one cell per tick, not all at once.
  const row = new Map([
    [blockKey(0, 0, 0), W(true)], [blockKey(1, 0, 0), W(false)],
    [blockKey(2, 0, 0), W(false)], [blockKey(3, 0, 0), W(true)],
    [blockKey(1, 0, 1), W(true)], [blockKey(2, 0, 1), W(false)],
  ]);
  const step1 = tickFluidSources(row, { solid: () => true });
  assert.deepEqual(step1.formed.map((f) => [f.x, f.z]), [[1, 0]]);
  const step2 = tickFluidSources(step1.cells, { solid: () => true });
  assert.ok(step2.formed.length >= 1);
  assert.equal(step2.cells.get(blockKey(2, 0, 0)).source, true);
});

import { tickFluidFlow } from './pawcraft.js';

test('0.12.0 fluid flow: water spreads one cell per tick to level 7, wall blocks', () => {
  const floor = (x, y) => y < 0 || x === -1;
  let cells = new Map([[blockKey(0, 0, 0), { type: 'water', source: true }]]);
  let r = tickFluidFlow(cells, { solid: floor });
  assert.equal(cells.size, 1); // input intact, snapshot tick
  assert.equal(r.cells.get(blockKey(1, 0, 0)).level, 1);
  assert.equal(r.cells.has(blockKey(2, 0, 0)), false);
  assert.equal(r.cells.has(blockKey(-1, 0, 0)), false); // solid wall
  cells = r.cells;
  for (let i = 0; i < 9; i++) cells = tickFluidFlow(cells, { solid: floor }).cells;
  assert.equal(cells.get(blockKey(7, 0, 0)).level, 7);
  assert.equal(cells.has(blockKey(8, 0, 0)), false); // max reach
  // A weaker flowing cell next to a source improves to level 1.
  const weak = new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'water', source: false, level: 5 }],
  ]);
  assert.equal(tickFluidFlow(weak, { solid: floor }).cells.get(blockKey(1, 0, 0)).level, 1);
});

test('0.12.0 fluid flow: falls before spreading, lava reach 3 overworld 7 nether', () => {
  const air = new Map([[blockKey(0, 5, 0), { type: 'water', source: true }]]);
  const fell = tickFluidFlow(air);
  assert.deepEqual(fell.flowed, [{ x: 0, y: 4, z: 0, type: 'water', level: 1 }]);
  assert.equal(fell.cells.get(blockKey(0, 4, 0)).falling, true);
  const floor = (x, y) => y < 0;
  for (const [opts, reach] of [[{}, 3], [{ dimension: 'nether' }, 7]]) {
    let cells = new Map([[blockKey(0, 0, 0), { type: 'lava', source: true }]]);
    for (let i = 0; i < 9; i++)
      cells = tickFluidFlow(cells, { solid: floor, ...opts }).cells;
    assert.equal(cells.get(blockKey(reach, 0, 0)).level, reach);
    assert.equal(cells.has(blockKey(reach + 1, 0, 0)), false);
  }
});

test('0.12.0 fluid flow: contact forms cobble, obsidian, stone; generator reflows', () => {
  const floor = (x, y) => y < 0;
  // Water spreading into flowing lava: cobblestone in the lava cell.
  let r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: false, level: 1 }],
  ]), { solid: floor });
  assert.ok(r.formed.some((f) => f.id === 'cobblestone' && f.x === 1));
  assert.equal(r.cells.has(blockKey(1, 0, 0)), false);
  // Water spreading into a lava source: obsidian, source consumed.
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: true }],
  ]), { solid: floor });
  assert.ok(r.formed.some((f) => f.id === 'obsidian' && f.x === 1));
  // Lava falling onto water: stone in the water cell.
  r = tickFluidFlow(new Map([
    [blockKey(0, 1, 0), { type: 'lava', source: false, level: 1 }],
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: floor });
  assert.deepEqual(r.formed, [{ x: 0, y: 0, z: 0, id: 'stone', rule: 'lava-from-above-on-water' }]);
  // Generator: mined cobble cell is empty, lava source reflows in.
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }],
    [blockKey(2, 0, 0), { type: 'water', source: true }],
  ]), { solid: floor });
  assert.equal(r.cells.get(blockKey(1, 0, 0)).type, 'lava');
  assert.equal(r.cells.get(blockKey(1, 0, 0)).level, 1);
});

test('0.13.0 fluid decay: cutting the source makes the trail recede and dry up', () => {
  const floor = (x, y) => y < 0;
  let cells = new Map([[blockKey(0, 0, 0), { type: 'water', source: true }]]);
  for (let i = 0; i < 9; i++) cells = tickFluidFlow(cells, { solid: floor }).cells;
  assert.equal(cells.get(blockKey(7, 0, 0)).level, 7);
  cells.delete(blockKey(0, 0, 0)); // source cut
  let r = tickFluidFlow(cells, { solid: floor });
  // Only the four cells that lost their feeder weaken this tick,
  // and a decaying cell does not spread further.
  assert.equal(r.decayed.length, 4);
  assert.ok(r.decayed.every((d) => d.level === 2));
  assert.ok(r.decayed.some((d) => d.x === 1 && d.z === 0));
  assert.equal(r.cells.has(blockKey(8, 0, 0)), false);
  cells = r.cells;
  for (let i = 0; i < 40 && cells.size; i++)
    cells = tickFluidFlow(cells, { solid: floor }).cells;
  assert.equal(cells.size, 0); // whole trail dried up
  // A lone weakest cell is removed outright, level null.
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: false, level: 7 }],
  ]), { solid: floor });
  assert.deepEqual(r.decayed, [{ x: 0, y: 0, z: 0, type: 'water', level: null }]);
  assert.equal(r.cells.size, 0);
  // Lava dries at its own max: orphan level 3 overworld is gone.
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: false, level: 3 }],
  ]), { solid: floor });
  assert.equal(r.cells.size, 0);
});

test('0.13.0 fluid decay: fed flow, falling column and sources never decay', () => {
  const floor = (x, y) => y < 0;
  // Chain still attached to its source: no decay entries.
  let cells = new Map([[blockKey(0, 0, 0), { type: 'water', source: true }]]);
  for (let i = 0; i < 9; i++) {
    const r = tickFluidFlow(cells, { solid: floor });
    assert.equal(r.decayed.length, 0);
    cells = r.cells;
  }
  // Falling column fed from above stays; orphan falling dries.
  const column = new Map([
    [blockKey(0, 2, 0), { type: 'water', source: true }],
    [blockKey(0, 1, 0), { type: 'water', source: false, level: 1, falling: true }],
    [blockKey(0, 0, 0), { type: 'water', source: false, level: 1, falling: true }],
  ]);
  assert.equal(tickFluidFlow(column, { solid: floor }).decayed.length, 0);
  const orphan = new Map([
    [blockKey(0, 0, 0), { type: 'water', source: false, level: 1, falling: true }],
  ]);
  assert.equal(tickFluidFlow(orphan, { solid: floor }).cells
    .get(blockKey(0, 0, 0)).level, 2);
  // Equal level neighbours cannot feed each other forever.
  let loop = new Map([
    [blockKey(0, 0, 0), { type: 'water', source: false, level: 3 }],
    [blockKey(1, 0, 0), { type: 'water', source: false, level: 3 }],
  ]);
  for (let i = 0; i < 20 && loop.size; i++)
    loop = tickFluidFlow(loop, { solid: floor }).cells;
  assert.equal(loop.size, 0);
});

test('0.14.0 hole seeking: water bends to a drop within 4, ignores farther', () => {
  // Floor at y<0 with a hole in the floor under x=3: the cell at
  // (3,0,0) is a hole 3 steps east of the source, so only east
  // receives water, not west, north or south.
  const holeAt3 = (x, y, z) => y < 0 && !(x === 3 && z === 0);
  let r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: holeAt3 });
  assert.deepEqual(r.flowed, [{ x: 1, y: 0, z: 0, type: 'water', level: 1 }]);
  // The stream keeps seeking: next tick only east again, then the
  // hole cell itself, then it falls through the hole.
  let cells = r.cells;
  cells = tickFluidFlow(cells, { solid: holeAt3 }).cells;
  assert.equal(cells.get(blockKey(2, 0, 0)).level, 2);
  assert.equal(cells.has(blockKey(1, 0, 1)), false);
  cells = tickFluidFlow(cells, { solid: holeAt3 }).cells;
  assert.equal(cells.get(blockKey(3, 0, 0)).level, 3);
  cells = tickFluidFlow(cells, { solid: holeAt3 }).cells;
  assert.equal(cells.get(blockKey(3, -1, 0)).falling, true);
  // A hole 5 steps away is out of the 4 block seek range: water
  // spreads to every open side again.
  const holeAt5 = (x, y, z) => y < 0 && !(x === 5 && z === 0);
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: holeAt5 });
  assert.equal(r.flowed.length, 4);
  // A hole exactly 4 steps away still counts.
  const holeAt4 = (x, y, z) => y < 0 && !(x === 4 && z === 0);
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: holeAt4 });
  assert.deepEqual(r.flowed, [{ x: 1, y: 0, z: 0, type: 'water', level: 1 }]);
});

test('0.14.0 hole seeking: closest hole wins, ties share, walls route around', () => {
  // Holes east at step 3 and west at step 2: only west spreads.
  const both = (x, y, z) => y < 0 && !((x === 3 || x === -2) && z === 0);
  let r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: both });
  assert.deepEqual(r.flowed, [{ x: -1, y: 0, z: 0, type: 'water', level: 1 }]);
  // Equidistant holes east and west: both directions spread,
  // north and south do not.
  const tied = (x, y, z) => y < 0 && !(Math.abs(x) === 2 && z === 0);
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: tied });
  assert.deepEqual(r.flowed.map((f) => f.x).sort(), [-1, 1]);
  // Wall directly east at (1,0,0), hole beyond it at (2,0,0): the
  // search routes around the wall via north or south, so the
  // side cells spread and the walled east cell stays dry.
  const walled = (x, y, z) => (y < 0 && !(x === 2 && z === 0)) ||
    (x === 1 && y === 0 && z === 0);
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: walled });
  assert.equal(r.cells.has(blockKey(1, 0, 0)), false);
  assert.ok(r.cells.has(blockKey(0, 0, 1)) && r.cells.has(blockKey(0, 0, -1)));
  assert.equal(r.cells.has(blockKey(-1, 0, 0)), false);
});

test('0.14.0 hole seeking: lava seeks 2 overworld, 4 nether; contact rules hold', () => {
  const holeAt3 = (x, y, z) => y < 0 && !(x === 3 && z === 0);
  const lava = () => new Map([[blockKey(0, 0, 0), { type: 'lava', source: true }]]);
  // Overworld lava only looks 2 ahead: hole at 3 is unseen, all sides.
  assert.equal(tickFluidFlow(lava(), { solid: holeAt3 }).flowed.length, 4);
  // Nether lava looks 4 ahead like water: only east.
  assert.deepEqual(
    tickFluidFlow(lava(), { solid: holeAt3, dimension: 'nether' }).flowed,
    [{ x: 1, y: 0, z: 0, type: 'lava', level: 1 }]);
  // opts.holeSeek overrides per fluid.
  assert.deepEqual(
    tickFluidFlow(lava(), { solid: holeAt3, holeSeek: { lava: 4 } }).flowed,
    [{ x: 1, y: 0, z: 0, type: 'lava', level: 1 }]);
  // Contact rules unchanged on flat floor, no hole in range:
  // flowing lava + water = cobblestone, water + lava source =
  // obsidian, lava falling onto water = stone.
  const floor = (x, y) => y < 0;
  let r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: false, level: 1 }],
  ]), { solid: floor });
  assert.ok(r.formed.some((f) => f.id === 'cobblestone' && f.x === 1));
  r = tickFluidFlow(new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: true }],
  ]), { solid: floor });
  assert.ok(r.formed.some((f) => f.id === 'obsidian' && f.x === 1));
  r = tickFluidFlow(new Map([
    [blockKey(0, 1, 0), { type: 'lava', source: false, level: 1 }],
    [blockKey(0, 0, 0), { type: 'water', source: true }],
  ]), { solid: floor });
  assert.deepEqual(r.formed,
    [{ x: 0, y: 0, z: 0, id: 'stone', rule: 'lava-from-above-on-water' }]);
});

import { FLUID_TICK_RATES, fluidTickRate, createFluidWorld,
  setFluidCell, tickFluidWorld } from './pawcraft.js';

test('0.15.0 fluid tick rates: water 5, lava 30 overworld, 10 nether', () => {
  assert.deepEqual(FLUID_TICK_RATES, { water: 5, lava: 30, lavaNether: 10 });
  assert.equal(fluidTickRate('water'), 5);
  assert.equal(fluidTickRate('lava'), 30);
  assert.equal(fluidTickRate('lava', { dimension: 'nether' }), 10);
  assert.equal(fluidTickRate('water', { dimension: 'nether' }), 5);
  assert.equal(fluidTickRate('lava', { tickRate: { lava: 7 } }), 7);
  const floor = (x, y) => y < 0;
  // Water waits 4 game ticks, spreads on the 5th, front one
  // cell per 5 ticks after that.
  const w = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }]]) });
  assert.equal(tickFluidWorld(w, { ticks: 4 }).flowed.length, 0);
  assert.equal(w.cells.size, 1);
  assert.equal(tickFluidWorld(w).flowed.length, 4);
  assert.equal(w.cells.get(blockKey(1, 0, 0)).level, 1);
  assert.equal(tickFluidWorld(w, { ticks: 4 }).flowed.length, 0);
  tickFluidWorld(w);
  assert.equal(w.cells.get(blockKey(2, 0, 0)).level, 2);
  // Lava overworld: nothing for 29 ticks, spreads on the 30th.
  const l = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }]]) });
  assert.equal(tickFluidWorld(l, { ticks: 29 }).flowed.length, 0);
  assert.equal(tickFluidWorld(l).flowed.length, 4);
  assert.equal(l.cells.get(blockKey(1, 0, 0)).type, 'lava');
  // Nether lava races at 10.
  const n = createFluidWorld({ solid: floor, dimension: 'nether',
    cells: new Map([[blockKey(0, 0, 0), { type: 'lava', source: true }]]) });
  assert.equal(tickFluidWorld(n, { ticks: 9 }).flowed.length, 0);
  assert.equal(tickFluidWorld(n).flowed.length, 4);
});

test('0.15.0 fluid world: mixed rates, placement phase, contact timing', () => {
  const floor = (x, y) => y < 0;
  // Water and lava in one world keep their own clocks.
  const w = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(20, 0, 0), { type: 'lava', source: true }]]) });
  const r = tickFluidWorld(w, { ticks: 29 });
  assert.ok(r.flowed.every((f) => f.type === 'water'));
  assert.equal(w.cells.has(blockKey(21, 0, 0)), false);
  tickFluidWorld(w);
  assert.equal(w.cells.get(blockKey(21, 0, 0)).type, 'lava');
  // Placement schedules from the placement tick, not a global
  // phase: placed at tick 3, water first spreads at tick 8.
  const p = createFluidWorld({ solid: floor });
  tickFluidWorld(p, { ticks: 3 });
  setFluidCell(p, 0, 0, 0, { type: 'water', source: true });
  assert.equal(tickFluidWorld(p, { ticks: 4 }).flowed.length, 0);
  assert.equal(tickFluidWorld(p).flowed.length, 4);
  assert.equal(p.tick, 8);
  // Contact resolves on the acting fluid tick: water beside a
  // lava source makes obsidian at tick 5, not before.
  const c = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: true }]]) });
  assert.equal(tickFluidWorld(c, { ticks: 4 }).formed.length, 0);
  const hit = tickFluidWorld(c);
  assert.deepEqual(hit.formed,
    [{ x: 1, y: 0, z: 0, id: 'obsidian', rule: 'water-on-lava-source' }]);
  assert.equal(c.cells.has(blockKey(1, 0, 0)), false);
});

test('0.15.0 fluid world: decay steps per rate, infinite water on water tick', () => {
  const floor = (x, y) => y < 0;
  // Cut the source: the trail recedes one decay step per 5
  // game ticks, never per game tick.
  const w = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }]]) });
  tickFluidWorld(w, { ticks: 10 });
  assert.equal(w.cells.get(blockKey(2, 0, 0)).level, 2);
  setFluidCell(w, 0, 0, 0, null);
  assert.equal(tickFluidWorld(w, { ticks: 4 }).decayed.length, 0);
  const r = tickFluidWorld(w);
  assert.ok(r.decayed.length > 0);
  assert.equal(w.cells.get(blockKey(1, 0, 0)).level, 2);
  // Infinite water: flowing cell between two sources becomes a
  // source on the water tick.
  const inf = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'water', source: false, level: 1 }],
    [blockKey(2, 0, 0), { type: 'water', source: true }]]) });
  assert.equal(tickFluidWorld(inf, { ticks: 4 }).sources.length, 0);
  const made = tickFluidWorld(inf);
  assert.deepEqual(made.sources,
    [{ x: 1, y: 0, z: 0, id: 'water_source', rule: 'two-adjacent-sources' }]);
  assert.equal(inf.cells.get(blockKey(1, 0, 0)).source, true);
});

import { GAME_TICKS_PER_SECOND, advanceFluidWorld } from './pawcraft.js';

test('0.16.0 fluid loop: frame dt becomes 20 TPS, remainder carried', () => {
  assert.equal(GAME_TICKS_PER_SECOND, 20);
  const floor = (x, y) => y < 0;
  const w = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }]]) });
  // 60 fps frames: no tick most frames, water spreads only
  // once 0.25 s of frame time (5 game ticks) has accumulated.
  let flowed = 0;
  for (let f = 0; f < 14; f++) flowed += advanceFluidWorld(w, 1 / 60).flowed.length;
  assert.equal(flowed, 0);
  assert.equal(w.tick, 4);
  const hit = advanceFluidWorld(w, 1 / 60);
  assert.equal(hit.ticks, 1);
  assert.equal(hit.flowed.length, 4);
  assert.equal(w.cells.get(blockKey(1, 0, 0)).level, 1);
  // Sub-tick frames accumulate instead of rounding away.
  const before = w.tick;
  assert.equal(advanceFluidWorld(w, 0.01).ticks, 0);
  assert.equal(advanceFluidWorld(w, 0.01).ticks, 0);
  assert.equal(advanceFluidWorld(w, 0.04).ticks, 1);
  assert.equal(w.tick, before + 1);
});

test('0.16.0 fluid loop: hitch cap, bad dt, lava keeps 1.5 s pace', () => {
  const floor = (x, y) => y < 0;
  const l = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }]]) });
  assert.equal(advanceFluidWorld(l, -1).ticks, 0);
  assert.equal(advanceFluidWorld(l, NaN).ticks, 0);
  // A 10 s hitch runs only the 5 tick cap and drops the rest,
  // so the next normal frame is not still catching up.
  assert.equal(advanceFluidWorld(l, 10).ticks, 5);
  assert.equal(advanceFluidWorld(l, 0.05).ticks, 1);
  assert.equal(l.cells.size, 1);
  // 24 more ticks at 20 TPS (1.2 s) reach lava tick 30.
  let r;
  for (let f = 0; f < 24; f++) r = advanceFluidWorld(l, 0.05);
  assert.equal(l.tick, 30);
  assert.equal(r.flowed.length, 4);
  // opts.maxTicks raises the cap for slow-motion catch-up.
  assert.equal(advanceFluidWorld(l, 1, { maxTicks: 20 }).ticks, 20);
});

test('0.16.0 fluid loop: generator channel forms cobble, sources survive', () => {
  // Wide trough, water source west, lava source east: water
  // maxes out at level 7, lava flows beside it on its own
  // 30 tick clock and cobblestone forms in the flowing lava
  // cell, like a real generator. Driven only by frame dt,
  // as a game loop does.
  const trough = (x, y, z) => y < 0 || z !== 0 || x < 0 || x > 9;
  const w = createFluidWorld({ solid: trough, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(9, 0, 0), { type: 'lava', source: true }]]) });
  const formed = [];
  for (let f = 0; f < 60 * 4 && !formed.length; f++)
    formed.push(...advanceFluidWorld(w, 1 / 60).formed);
  assert.deepEqual(formed.map((x) => [x.x, x.id]), [[8, 'cobblestone']]);
  assert.equal(w.cells.get(blockKey(0, 0, 0)).source, true);
  assert.equal(w.cells.get(blockKey(9, 0, 0)).source, true);
});

import { notifyFluidNeighborUpdate } from './pawcraft.js';

test('0.17.0 fluid neighbour updates: settled pool goes quiet, wall removal wakes it', () => {
  const wall = new Set([blockKey(1, 0, 0)]);
  const solid = (x, y, z) => y < 0 || wall.has(blockKey(x, y, z));
  const w = createFluidWorld({ solid, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }]]) });
  // Let the pool settle fully: nothing stays scheduled and
  // further ticks act on nothing, no periodic reschedule.
  tickFluidWorld(w, { ticks: 200 });
  assert.equal(w.scheduled.size, 0);
  const cellsBefore = w.cells.size;
  assert.equal(tickFluidWorld(w, { ticks: 50 }).due.length, 0);
  assert.equal(w.cells.size, cellsBefore);
  assert.equal(w.cells.has(blockKey(1, 0, 0)), false);
  // Mining the wall without telling the fluid changes nothing.
  wall.clear();
  assert.equal(tickFluidWorld(w, { ticks: 50 }).flowed.length, 0);
  assert.equal(w.cells.has(blockKey(1, 0, 0)), false);
  // The block update wakes the source one water rate later.
  const woke = notifyFluidNeighborUpdate(w, 1, 0, 0);
  assert.ok(woke.some((c) => c.x === 0 && c.z === 0 && c.type === 'water'));
  assert.ok(woke.every((c) => c.at === w.tick + 5));
  assert.equal(tickFluidWorld(w, { ticks: 4 }).flowed.length, 0);
  tickFluidWorld(w);
  assert.equal(w.cells.get(blockKey(1, 0, 0)).level, 1);
});

test('0.17.0 fluid neighbour updates: pending tick kept, removal wakes trail', () => {
  const floor = (x, y) => y < 0;
  const w = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }]]) });
  // Already scheduled for tick 5: a neighbour update at tick 0
  // neither duplicates nor delays it.
  assert.deepEqual(notifyFluidNeighborUpdate(w, 1, 0, 0), []);
  assert.equal(w.scheduled.get(blockKey(0, 0, 0)), 5);
  // Empty neighbourhood schedules nothing.
  assert.deepEqual(notifyFluidNeighborUpdate(w, 40, 0, 40), []);
  // Settle, then cut the source: removal is a block update, so
  // the level 1 trail wakes and decays one rate later, and the
  // whole trail eventually dries and goes quiet on its own.
  tickFluidWorld(w, { ticks: 200 });
  assert.equal(w.scheduled.size, 0);
  setFluidCell(w, 0, 0, 0, null);
  assert.ok(w.scheduled.size > 0);
  assert.equal(tickFluidWorld(w, { ticks: 4 }).decayed.length, 0);
  assert.ok(tickFluidWorld(w).decayed.length > 0);
  tickFluidWorld(w, { ticks: 500 });
  assert.equal(w.cells.size, 0);
  assert.equal(w.scheduled.size, 0);
});

test('0.17.0 fluid neighbour updates: formed block wakes neighbours, lava stays quiet', () => {
  const floor = (x, y) => y < 0;
  // Water beside a lava source: obsidian forms on the water
  // tick and the formed block wakes the water beside it.
  const c = createFluidWorld({ solid: floor, cells: new Map([
    [blockKey(0, 0, 0), { type: 'water', source: true }],
    [blockKey(1, 0, 0), { type: 'lava', source: true }]]) });
  const hit = tickFluidWorld(c, { ticks: 5 });
  assert.deepEqual(hit.formed,
    [{ x: 1, y: 0, z: 0, id: 'obsidian', rule: 'water-on-lava-source' }]);
  assert.equal(c.scheduled.get(blockKey(0, 0, 0)), 10);
  // Boxed lava with nowhere to flow acts once, then goes
  // quiet instead of waking every 30 ticks forever.
  const box = (x, y, z) => y < 0 || (y === 0 && Math.abs(x) + Math.abs(z) === 1);
  const l = createFluidWorld({ solid: box, cells: new Map([
    [blockKey(0, 0, 0), { type: 'lava', source: true }]]) });
  assert.equal(tickFluidWorld(l, { ticks: 29 }).due.length, 0);
  assert.equal(tickFluidWorld(l).due.length, 1);
  assert.equal(l.scheduled.size, 0);
  assert.equal(tickFluidWorld(l, { ticks: 90 }).due.length, 0);
  // A block update beside it wakes it one lava rate later.
  assert.deepEqual(notifyFluidNeighborUpdate(l, 1, 0, 0),
    [{ x: 0, y: 0, z: 0, type: 'lava', at: l.tick + 30 }]);
});

import { isGravityBlock, fallingBlockDamage, anvilAfterFall,
  createGravityWorld, tickGravityWorld, advanceGravityWorld }
  from './pawcraft.js';

test('0.18.0 falling blocks: support, column cascade, torch drop', () => {
  assert.equal(isGravityBlock('sand'), true);
  assert.equal(isGravityBlock('pink_concrete_powder'), true);
  assert.equal(isGravityBlock('stone'), false);
  const floor = (x, y) => y < 0;
  // Supported sand stays a block; a floating column cascades
  // one block per tick and restacks on the floor in order.
  const w = createGravityWorld({ solid: floor, blocks: new Map([
    [blockKey(0, 0, 0), 'sand'],
    [blockKey(2, 3, 0), 'gravel'], [blockKey(2, 4, 0), 'sand']]) });
  const first = tickGravityWorld(w);
  assert.deepEqual(first.spawned, [{ id: 'gravel', x: 2, y: 3, z: 0 }]);
  const r = tickGravityWorld(w, { ticks: 60 });
  assert.equal(w.blocks.get(blockKey(0, 0, 0)), 'sand');
  assert.equal(w.blocks.get(blockKey(2, 0, 0)), 'gravel');
  assert.equal(w.blocks.get(blockKey(2, 1, 0)), 'sand');
  assert.equal(w.falling.length, 0);
  assert.equal(r.landed.length, 2);
  // Landing on a torch breaks the block into an item drop.
  const t = createGravityWorld({ solid: floor, blocks: new Map([
    [blockKey(0, 0, 0), 'torch'], [blockKey(0, 3, 0), 'sand']]) });
  const tr = tickGravityWorld(t, { ticks: 60 });
  assert.deepEqual(tr.dropped.map((d) => [d.id, d.rule]),
    [['sand', 'non-full-landing']]);
  assert.equal(t.blocks.has(blockKey(0, 0, 0)), true); // torch stays
});

test('0.18.0 falling blocks: anvil damage, helmet, degrade, cap', () => {
  assert.equal(fallingBlockDamage('anvil', 1), 0);
  assert.equal(fallingBlockDamage('anvil', 4), 6);
  assert.equal(fallingBlockDamage('anvil', 100), 40);
  assert.equal(fallingBlockDamage('anvil', 5, { helmet: true }), 6);
  assert.equal(fallingBlockDamage('pointed_dripstone', 4), 18);
  assert.equal(fallingBlockDamage('sand', 30), 0);
  assert.deepEqual(anvilAfterFall('anvil', 1, () => 0),
    { id: 'anvil', degraded: false, broke: false });
  assert.equal(anvilAfterFall('anvil', 5, () => 0).id, 'chipped_anvil');
  assert.equal(anvilAfterFall('anvil', 5, () => 0.99).id, 'anvil');
  assert.equal(anvilAfterFall('damaged_anvil', 5, () => 0).broke, true);
  // Live fall of 5 blocks onto a player: 8 HP, anvil degrades.
  const w = createGravityWorld({ solid: (x, y) => y < 0,
    blocks: new Map([[blockKey(0, 5, 0), 'anvil']]) });
  const player = { x: 0.5, y: 0, z: 0.5, health: 20 };
  const bystander = { x: 3.5, y: 0, z: 0.5, health: 20 };
  const r = tickGravityWorld(w,
    { ticks: 60, entities: [player, bystander], rng: () => 0 });
  assert.equal(player.health, 12);
  assert.equal(bystander.health, 20);
  assert.deepEqual(r.hurt.map((h) => [h.damage, h.by]), [[8, 'anvil']]);
  assert.equal(w.blocks.get(blockKey(0, 0, 0)), 'chipped_anvil');
});

test('0.18.0 falling blocks: concrete powder water, suspicious breaks', () => {
  const floor = (x, y) => y < 0;
  // Powder falling into water solidifies in the water cell;
  // dry powder lands as powder.
  const w = createGravityWorld({ solid: floor,
    water: new Set([blockKey(0, 1, 0)]),
    blocks: new Map([[blockKey(0, 4, 0), 'pink_concrete_powder'],
      [blockKey(2, 4, 0), 'pink_concrete_powder']]) });
  const r = tickGravityWorld(w, { ticks: 60 });
  assert.equal(w.blocks.get(blockKey(0, 1, 0)), 'pink_concrete');
  assert.equal(w.blocks.get(blockKey(2, 0, 0)), 'pink_concrete_powder');
  assert.deepEqual(r.solidified.map((s) => s.id), ['pink_concrete']);
  // Suspicious gravel breaks on landing, no block, no drop.
  const s = createGravityWorld({ solid: floor,
    blocks: new Map([[blockKey(0, 3, 0), 'suspicious_gravel']]) });
  const sr = tickGravityWorld(s, { ticks: 60 });
  assert.deepEqual(sr.broken.map((b) => [b.id, b.rule]),
    [['suspicious_gravel', 'suspicious-landing']]);
  assert.equal(s.blocks.size, 0);
  assert.equal(sr.dropped.length, 0);
});

test('0.18.0 falling blocks: age and void drops, frame wiring', () => {
  // Endless shaft: over 600 ticks the entity drops as an item.
  const shaft = createGravityWorld({ solid: () => false,
    voidY: -100000,
    blocks: new Map([[blockKey(0, 10, 0), 'sand']]) });
  const r = tickGravityWorld(shaft, { ticks: 700 });
  assert.deepEqual(r.dropped.map((d) => [d.id, d.rule]),
    [['sand', 'age']]);
  assert.equal(shaft.falling.length, 0);
  // Into the void it drops after 100 void ticks instead.
  const pit = createGravityWorld({ solid: () => false, voidY: 0,
    blocks: new Map([[blockKey(0, 2, 0), 'gravel']]) });
  const pr = tickGravityWorld(pit, { ticks: 300 });
  assert.deepEqual(pr.dropped.map((d) => [d.id, d.rule]),
    [['gravel', 'void']]);
  // Frame dt wiring matches the fluid loop contract.
  const w = createGravityWorld({ solid: (x, y) => y < 0,
    blocks: new Map([[blockKey(0, 3, 0), 'sand']]) });
  assert.equal(advanceGravityWorld(w, -1).ticks, 0);
  assert.equal(advanceGravityWorld(w, 0.01).ticks, 0);
  assert.equal(advanceGravityWorld(w, 0.04).ticks, 1);
  assert.equal(advanceGravityWorld(w, 10).ticks, 5); // hitch cap
  for (let f = 0; f < 120; f++) advanceGravityWorld(w, 1 / 60);
  assert.equal(w.blocks.get(blockKey(0, 0, 0)), 'sand');
  assert.equal(w.falling.length, 0);
});

import { pistonPushClass, pistonCanPull, PISTON_IMMOVABLE }
  from './pawcraft.js';

function pistonWorld(blocks, sticky = false) {
  const w = createRedstone();
  rsSet(w, 0, 0, 0, 'lever', { on: true });
  rsSet(w, 1, 0, 0, sticky ? 'sticky_piston' : 'piston', { facing: 'east' });
  blocks.forEach((id, i) => { if (id) rsSet(w, 2 + i, 0, 0, id); });
  return w;
}

test('0.19.0 piston classes: immovable, fragile, glazed, rails', () => {
  assert.equal(pistonPushClass('obsidian'), 'immovable');
  assert.equal(pistonPushClass('chest'), 'immovable'); // block entity, Java
  assert.equal(pistonPushClass('hopper'), 'immovable');
  assert.equal(pistonPushClass('anvil'), 'immovable'); // static anvil
  assert.equal(pistonPushClass('torch'), 'break');
  assert.equal(pistonPushClass('wheat'), 'break');
  assert.equal(pistonPushClass('oak_door'), 'break');
  assert.equal(pistonPushClass('white_glazed_terracotta'), 'push-no-pull');
  assert.equal(pistonCanPull('white_glazed_terracotta'), false);
  assert.equal(pistonPushClass('powered_rail'), 'push-supported');
  assert.equal(pistonPushClass('stone'), 'push');
  assert.equal(pistonPushClass('piston', { extended: true }), 'immovable');
  assert.equal(pistonPushClass('piston', { extended: false }), 'push');
  assert.ok(PISTON_IMMOVABLE.has('respawn_anchor'));
});

test('0.19.0 piston: immovable stops it, fragile breaks as drop', () => {
  // Stone against obsidian: piston does not extend, nothing moves.
  const w = pistonWorld(['stone', 'obsidian']);
  const ev = rsTick(w, 2);
  assert.equal(rsGet(w, 1, 0, 0).extended, false);
  assert.equal(rsGet(w, 2, 0, 0).type, 'stone');
  assert.ok(ev.some((e) => e.type === 'piston-blocked' && e.blocker === 'obsidian'));
  // Chest right in front also blocks (block entity, Java model).
  const c = pistonWorld(['chest']);
  rsTick(c, 2);
  assert.equal(rsGet(c, 1, 0, 0).extended, false);
  assert.equal(rsGet(c, 2, 0, 0).type, 'chest');
  // Stone pushed into a torch: torch breaks into a drop, stone moves.
  const t = pistonWorld(['stone', 'torch', 'stone']);
  const tev = rsTick(t, 2);
  assert.equal(rsGet(t, 1, 0, 0).extended, true);
  assert.equal(rsGet(t, 3, 0, 0).type, 'stone');
  assert.equal(rsGet(t, 4, 0, 0).type, 'stone'); // far stone untouched
  const ext = tev.find((e) => e.type === 'piston-extend');
  assert.deepEqual(ext.broken.map((b) => [b.id, b.drop]), [['torch', 'torch']]);
  // Torch right in front: breaks, block behind it stays.
  const f = pistonWorld(['torch', 'stone']);
  rsTick(f, 2);
  assert.equal(rsGet(f, 1, 0, 0).extended, true);
  assert.equal(rsGet(f, 2, 0, 0), null);
  assert.equal(rsGet(f, 3, 0, 0).type, 'stone');
});

test('0.19.0 piston: 12 limit, glazed push no pull, sticky pull', () => {
  const full = pistonWorld(Array(12).fill('stone'));
  rsTick(full, 2);
  assert.equal(rsGet(full, 1, 0, 0).extended, true);
  assert.equal(rsGet(full, 14, 0, 0).type, 'stone');
  const over = pistonWorld(Array(13).fill('stone'));
  const oev = rsTick(over, 2);
  assert.equal(rsGet(over, 1, 0, 0).extended, false);
  assert.ok(oev.some((e) => e.type === 'piston-blocked' && e.blocker === 'push-limit-12'));
  // 12 stone into a torch still extends and breaks the torch.
  const edge = pistonWorld([...Array(12).fill('stone'), 'torch']);
  rsTick(edge, 2);
  assert.equal(rsGet(edge, 1, 0, 0).extended, true);
  assert.equal(rsGet(edge, 14, 0, 0).type, 'stone');
  // Glazed terracotta pushes forward but sticky cannot pull it back.
  const g = pistonWorld(['white_glazed_terracotta'], true);
  rsTick(g, 2);
  assert.equal(rsGet(g, 3, 0, 0).type, 'white_glazed_terracotta');
  rsGet(g, 0, 0, 0).on = false;
  const gev = rsTick(g, 2);
  assert.equal(rsGet(g, 3, 0, 0).type, 'white_glazed_terracotta');
  assert.equal(gev.find((e) => e.type === 'piston-retract').pulled, null);
  // Plain stone pulls back as before.
  const s = pistonWorld(['stone'], true);
  rsTick(s, 2); rsGet(s, 0, 0, 0).on = false; rsTick(s, 2);
  assert.equal(rsGet(s, 2, 0, 0).type, 'stone');
});

test('0.19.0 piston: rail and carpet need support after push', () => {
  // Rail pushed with support below the destination stays.
  const w = pistonWorld(['rail']);
  rsSet(w, 3, -1, 0, 'stone');
  rsTick(w, 2);
  assert.equal(rsGet(w, 3, 0, 0).type, 'rail');
  // Rail pushed over a gap breaks into a drop.
  const g = pistonWorld(['rail']);
  const gev = rsTick(g, 2);
  assert.equal(rsGet(g, 3, 0, 0), null);
  assert.deepEqual(gev.find((e) => e.type === 'piston-extend')
    .broken.map((b) => b.id), ['rail']);
  // Carpet the same.
  const c = pistonWorld(['red_carpet']);
  rsTick(c, 2);
  assert.equal(rsGet(c, 3, 0, 0), null);
});

import { stickySticksTo, pistonStructure, STICKY_BLOCKS } from './pawcraft.js';

test('0.20.0 sticky: slime and honey stick rules', () => {
  assert.ok(STICKY_BLOCKS.has('slime_block'));
  assert.equal(stickySticksTo('slime_block', 'stone'), true);
  assert.equal(stickySticksTo('slime_block', 'slime_block'), true);
  assert.equal(stickySticksTo('honey_block', 'honey_block'), true);
  assert.equal(stickySticksTo('slime_block', 'honey_block'), false);
  assert.equal(stickySticksTo('honey_block', 'slime_block'), false);
  assert.equal(stickySticksTo('slime_block', 'white_glazed_terracotta'), false);
  assert.equal(stickySticksTo('slime_block', 'obsidian'), false);
  assert.equal(stickySticksTo('slime_block', 'chest'), false);
  assert.equal(stickySticksTo('slime_block', 'torch'), false);
  assert.equal(stickySticksTo('stone', 'stone'), false);
});

test('0.20.0 sticky: slime drags side stone, ignores obsidian and glazed', () => {
  const w = pistonWorld(['slime_block'], true);
  rsSet(w, 2, 0, 1, 'stone'); // side stone sticks
  rsSet(w, 2, 1, 0, 'white_glazed_terracotta'); // glazed stays
  rsSet(w, 2, -1, 0, 'obsidian'); // immovable neighbour ignored
  rsSet(w, 2, 0, -1, 'torch'); // fragile neighbour stays, no break
  const ev = rsTick(w, 2);
  assert.equal(rsGet(w, 1, 0, 0).extended, true);
  assert.equal(rsGet(w, 3, 0, 0).type, 'slime_block');
  assert.equal(rsGet(w, 3, 0, 1).type, 'stone');
  assert.equal(rsGet(w, 2, 0, 1), null);
  assert.equal(rsGet(w, 2, 1, 0).type, 'white_glazed_terracotta');
  assert.equal(rsGet(w, 2, -1, 0).type, 'obsidian');
  assert.equal(rsGet(w, 2, 0, -1).type, 'torch');
  assert.equal(ev.find((e) => e.type === 'piston-extend').pushed, 2);
  // Pull brings slime and its stone back together.
  rsGet(w, 0, 0, 0).on = false;
  const rev = rsTick(w, 2);
  assert.equal(rsGet(w, 2, 0, 0).type, 'slime_block');
  assert.equal(rsGet(w, 2, 0, 1).type, 'stone');
  assert.equal(rev.find((e) => e.type === 'piston-retract').pulledCount, 2);
});

test('0.20.0 sticky: slime and honey split, normal block drags nothing', () => {
  // Sticky piston pushes slime into honey: both move east, but on
  // retract only the slime comes back, honey is left behind.
  const w = pistonWorld(['slime_block', 'honey_block'], true);
  rsTick(w, 2);
  assert.equal(rsGet(w, 3, 0, 0).type, 'slime_block');
  assert.equal(rsGet(w, 4, 0, 0).type, 'honey_block');
  rsGet(w, 0, 0, 0).on = false; rsTick(w, 2);
  assert.equal(rsGet(w, 2, 0, 0).type, 'slime_block');
  assert.equal(rsGet(w, 4, 0, 0).type, 'honey_block');
  // Honey side by side with slime: honey does not follow the slime.
  const s = pistonWorld(['slime_block'], true);
  rsSet(s, 2, 0, 1, 'honey_block');
  rsTick(s, 2);
  assert.equal(rsGet(s, 3, 0, 0).type, 'slime_block');
  assert.equal(rsGet(s, 2, 0, 1).type, 'honey_block');
  // A normal block pushed beside slime does not drag the slime.
  const n = pistonWorld(['stone']);
  rsSet(n, 2, 0, 1, 'slime_block');
  rsTick(n, 2);
  assert.equal(rsGet(n, 3, 0, 0).type, 'stone');
  assert.equal(rsGet(n, 2, 0, 1).type, 'slime_block');
});

test('0.20.0 sticky: blocked member and 12 limit stop whole structure', () => {
  // Side stone backed by obsidian in the push direction: the
  // slime cannot move either, piston stays retracted.
  const w = pistonWorld(['slime_block'], true);
  rsSet(w, 2, 0, 1, 'stone');
  rsSet(w, 3, 0, 1, 'obsidian');
  const ev = rsTick(w, 2);
  assert.equal(rsGet(w, 1, 0, 0).extended, false);
  assert.equal(rsGet(w, 2, 0, 0).type, 'slime_block');
  assert.ok(ev.some((e) => e.type === 'piston-blocked' &&
    e.blocker === 'obsidian'));
  // 12 slime in a row move, the 13th member breaks the limit.
  const full = pistonWorld(Array(12).fill('slime_block'), true);
  rsTick(full, 2);
  assert.equal(rsGet(full, 1, 0, 0).extended, true);
  assert.equal(rsGet(full, 14, 0, 0).type, 'slime_block');
  const over = pistonWorld(Array(12).fill('slime_block'), true);
  rsSet(over, 2, 0, 1, 'stone'); // 13th structure member
  const oev = rsTick(over, 2);
  assert.equal(rsGet(over, 1, 0, 0).extended, false);
  assert.ok(oev.some((e) => e.type === 'piston-blocked' &&
    e.blocker === 'push-limit-12'));
  // Pull that cannot move retracts empty and reports the blocker:
  // slime structure whose side stone would land on glazed.
  const p = pistonWorld(['slime_block'], true);
  rsSet(p, 2, 0, 1, 'stone');
  rsTick(p, 2); // slime 3,0,0 stone 3,0,1
  rsSet(p, 2, 0, 1, 'white_glazed_terracotta');
  rsGet(p, 0, 0, 0).on = false;
  const pev = rsTick(p, 2);
  const ret = pev.find((e) => e.type === 'piston-retract');
  assert.equal(ret.pulled, null);
  assert.equal(ret.blocker, 'white_glazed_terracotta');
  assert.equal(rsGet(p, 3, 0, 0).type, 'slime_block');
  // Direct structure query agrees with the stroke.
  const q = pistonWorld(['honey_block'], true);
  rsSet(q, 2, 1, 0, 'stone');
  const st = pistonStructure(q, rsGet(q, 2, 0, 0), [1, 0, 0],
    { exclude: rsGet(q, 1, 0, 0) });
  assert.equal(st.ok, true);
  assert.equal(st.moving.length, 2);
});

import { createBrewingStand, brewingStandCanBrew, tickBrewingStand,
  advanceBrewingStand, BREW_TICKS, BREW_FUEL_PER_POWDER,
  BREW_BOTTLE_SLOTS } from './pawcraft.js';

test('0.21.0 brewing stand: 400 ticks, 3 bottles, 1 ingredient', () => {
  assert.equal(BREW_TICKS, 400);
  assert.equal(BREW_FUEL_PER_POWDER, 20);
  assert.equal(BREW_BOTTLE_SLOTS, 3);
  const s = createBrewingStand({ bottles: ['water', 'water', null],
    ingredient: { id: 'nether_wart', count: 2 },
    fuel: { id: 'blaze_powder', count: 1 } });
  assert.equal(brewingStandCanBrew(s), true);
  const mid = tickBrewingStand(s, 399);
  assert.equal(mid.brewing, true);
  assert.equal(mid.brewTicks, 399);
  assert.deepEqual(s.bottles, ['water', 'water', null]);
  const done = tickBrewingStand(s, 1);
  assert.equal(done.brewed, 1);
  assert.deepEqual(s.bottles, ['awkward', 'awkward', null]);
  assert.equal(s.ingredient.count, 1); // one wart for both bottles
  // Second wart cannot brew awkward further: no start, no fuel spent.
  const idle = tickBrewingStand(s, 400);
  assert.equal(idle.started, 0);
  assert.equal(idle.fuelCharges, 19);
});

test('0.21.0 brewing stand: fuel only on start, 20 brews per powder', () => {
  // Idle fueled stand burns nothing.
  const idle = createBrewingStand({ bottles: ['water'],
    fuel: { id: 'blaze_powder', count: 1 } });
  tickBrewingStand(idle, 1000);
  assert.equal(idle.fuel.count, 1);
  assert.equal(idle.fuelCharges, 0);
  // No fuel, no brew.
  const dry = createBrewingStand({ bottles: ['water'],
    ingredient: { id: 'nether_wart', count: 1 } });
  assert.equal(tickBrewingStand(dry, 400).brewed, 0);
  assert.deepEqual(dry.bottles, ['water', null, null]);
  // 20 charges from one powder, second powder only after they end.
  const s = createBrewingStand({ fuelCharges: 1,
    fuel: { id: 'blaze_powder', count: 1 } });
  for (let i = 0; i < 2; i++) {
    s.bottles = ['water', null, null];
    s.ingredient = { id: 'nether_wart', count: 1 };
    assert.equal(tickBrewingStand(s, 400).brewed, 1);
  }
  assert.equal(s.fuel, null); // second powder taken on second brew
  assert.equal(s.fuelCharges, 19);
  // Wrong fuel item does not burn.
  const wrong = createBrewingStand({ bottles: ['water'],
    ingredient: { id: 'nether_wart', count: 1 },
    fuel: { id: 'coal', count: 1 } });
  assert.equal(tickBrewingStand(wrong, 400).brewed, 0);
});

test('0.21.0 brewing stand: swap resets, chain and frame loop', () => {
  const s = createBrewingStand({ bottles: ['awkward'],
    ingredient: { id: 'sugar', count: 1 },
    fuel: { id: 'blaze_powder', count: 1 } });
  tickBrewingStand(s, 200);
  s.ingredient = { id: 'blaze_powder', count: 1 }; // swap mid brew
  const r = tickBrewingStand(s, 1);
  assert.equal(r.brewTicks, 1); // restarted as strength, charge spent
  assert.equal(r.fuelCharges, 18);
  assert.equal(tickBrewingStand(s, 399).brewed, 1);
  assert.deepEqual(s.bottles, ['strength', null, null]);
  // Removing the ingredient resets progress.
  const t = createBrewingStand({ bottles: ['water'],
    ingredient: { id: 'nether_wart', count: 1 },
    fuel: { id: 'blaze_powder', count: 1 } });
  tickBrewingStand(t, 100); t.ingredient = null;
  assert.equal(tickBrewingStand(t, 10).brewTicks, 0);
  // Frame loop: 0.25 s at 20 TPS is 5 ticks, hitch is capped.
  const f = createBrewingStand({ bottles: ['water'],
    ingredient: { id: 'nether_wart', count: 1 },
    fuel: { id: 'blaze_powder', count: 1 } });
  assert.equal(advanceBrewingStand(f, 0.25).ticks, 5);
  assert.equal(f.brewTicks, 5);
  assert.equal(advanceBrewingStand(f, 60).ticks, 5);
  assert.equal(f.brewTicks, 10);
});

import { SPLASH_RADIUS, LINGERING_RADIUS, LINGERING_TICKS,
  splashPotionEffect, splashPotionTargets, entityDistanceTo,
  createLingeringCloud, tickLingeringCloud, advanceLingeringCloud }
  from './pawcraft.js';

test('0.22.0 splash: 4 block falloff, direct hit, 1 s floor', () => {
  assert.equal(SPLASH_RADIUS, 4);
  const speed = { id: 'speed', seconds: 180, amplifier: 0 };
  assert.equal(splashPotionEffect(speed, 0).seconds, 180);
  assert.equal(splashPotionEffect(speed, 2).seconds, 90);
  assert.equal(splashPotionEffect(speed, 3).seconds, 45);
  assert.equal(splashPotionEffect(speed, 4), null);
  assert.equal(splashPotionEffect(speed, 9), null);
  // Direct hit is full even at range, amplifier is kept.
  const direct = splashPotionEffect({ ...speed, amplifier: 1 }, 3.9,
    { directHit: true });
  assert.equal(direct.seconds, 180); assert.equal(direct.amplifier, 1);
  // Rounded to the nearest 1/20 s; 1 s or less is not applied.
  assert.equal(splashPotionEffect({ id: 'x', seconds: 10 }, 3.5).seconds, 1.25);
  assert.equal(splashPotionEffect({ id: 'x', seconds: 4 }, 3), null);
  // Instant effects scale potency instead of duration.
  const heal = { id: 'healing', instant: true, potency: 4 };
  assert.equal(splashPotionEffect(heal, 0).potency, 4);
  assert.equal(splashPotionEffect(heal, 2).potency, 2);
  assert.equal(splashPotionEffect(heal, 4), null);
  // Gunpowder and dragon breath keep the effect id.
  assert.equal(brewPotion('swiftness', 'gunpowder'), 'splash_swiftness');
  assert.equal(brewPotion('splash_swiftness', 'dragon_breath'),
    'lingering_swiftness');
  assert.equal(brewPotion('swiftness', 'dragon_breath'), 'swiftness');
  assert.equal(brewPotion('splash_swiftness', 'gunpowder'),
    'splash_swiftness');
});

test('0.22.0 splash targets: closest hitbox point distance', () => {
  const tall = { id: 'tall', box: { min: { x: 2, y: 0, z: -0.3 },
    max: { x: 2.6, y: 1.8, z: 0.3 } } };
  assert.equal(entityDistanceTo({ x: 0, y: 1, z: 0 }, tall), 2);
  const hits = splashPotionTargets({ x: 0, y: 0, z: 0 }, [
    { id: 'near', pos: { x: 1, y: 0, z: 0 } }, tall,
    { id: 'far', pos: { x: 5, y: 0, z: 0 } },
    { id: 'direct', pos: { x: 3.5, y: 0, z: 0 }, directHit: true },
  ], { id: 'speed', seconds: 180 });
  assert.deepEqual(hits.map((h) => h.entity.id),
    ['near', 'tall', 'direct']);
  assert.equal(hits[0].effect.seconds, 135);
  assert.equal(hits[1].effect.seconds, 90);
  assert.equal(hits[2].effect.seconds, 180);
});

test('0.22.0 lingering cloud: wait, quarter duration, shrink on use', () => {
  assert.equal(LINGERING_RADIUS, 3);
  assert.equal(LINGERING_TICKS, 600);
  const cloud = createLingeringCloud({ id: 'speed', seconds: 180 },
    { x: 0, y: 0, z: 0 });
  const inside = [{ id: 'a', pos: { x: 1, y: 0, z: 0 } },
    { id: 'out', pos: { x: 9, y: 0, z: 0 } }];
  // Nothing during the 10 tick wait.
  assert.equal(tickLingeringCloud(cloud, 10, inside).applications.length, 0);
  const first = tickLingeringCloud(cloud, 1, inside);
  assert.equal(first.applications.length, 1);
  assert.equal(first.applications[0].entity.id, 'a');
  assert.equal(first.applications[0].effect.seconds, 45); // 180 / 4
  assert.ok(Math.abs(first.radius - 2.495) < 1e-9); // tick + 0.5 use
  // Reapply only after 20 ticks, each use cuts another 0.5.
  assert.equal(tickLingeringCloud(cloud, 19, inside).applications.length, 0);
  const again = tickLingeringCloud(cloud, 1, inside);
  assert.equal(again.applications.length, 1);
  assert.ok(Math.abs(again.radius - 1.895) < 1e-9);
  // Instant cloud: half potency.
  const healCloud = createLingeringCloud(
    { id: 'healing', instant: true, potency: 4 }, { x: 0, y: 0, z: 0 });
  const heal = tickLingeringCloud(healCloud, 11,
    [{ id: 'a', pos: { x: 0, y: 0, z: 0 } }]);
  assert.equal(heal.applications[0].effect.potency, 2);
});

test('0.22.0 lingering cloud: expiry and frame loop', () => {
  // Empty cloud shrinks to 0 over 600 ticks after the wait.
  const empty = createLingeringCloud({ id: 'speed', seconds: 180 });
  const done = tickLingeringCloud(empty, 700, []);
  assert.equal(done.expired, true);
  assert.equal(done.radius, 0);
  assert.ok(done.ageTicks <= 611);
  // A crowd uses the cloud up faster: 6 uses eat the whole radius.
  const crowd = createLingeringCloud({ id: 'speed', seconds: 180 });
  const many = Array.from({ length: 8 }, (_, i) =>
    ({ id: 'e' + i, pos: { x: 0, y: 0, z: 0 } }));
  const used = tickLingeringCloud(crowd, 11, many);
  assert.equal(used.expired, true);
  assert.ok(used.applications.length <= 6);
  // Frame loop: 0.25 s is 5 ticks, hitch capped at 5.
  const f = createLingeringCloud({ id: 'speed', seconds: 180 });
  assert.equal(advanceLingeringCloud(f, 0.25, []).ticks, 5);
  assert.equal(advanceLingeringCloud(f, 60, []).ticks, 5);
  assert.equal(f.ageTicks, 10);
});

import { TIPPED_ARROW_COUNT, TIPPED_ARROW_GROUND_TICKS, tippedArrowId,
  tippedArrowEffect, craftTippedArrows, createTippedArrow,
  tickTippedArrow, hitTippedArrow, BRICK_PASS_TIERS,
  BRICK_PASS_XP_SOURCES, createBrickPass, brickPassTier,
  awardBrickPassXp, claimBrickPassTier, brickPassCosmetics,
  equipCosmetic, unequipCosmetic } from './pawcraft.js';

test('0.23.0 tipped arrows: 8 arrows around lingering craft 8', () => {
  assert.equal(TIPPED_ARROW_COUNT, 8);
  assert.equal(tippedArrowId('lingering_swiftness'),
    'tipped_arrow_swiftness');
  assert.equal(tippedArrowId('splash_swiftness'), null);
  assert.equal(tippedArrowId('swiftness'), null);
  const made = craftTippedArrows('lingering_swiftness', 12);
  assert.deepEqual(made, { id: 'tipped_arrow_swiftness', count: 8,
    consumedArrows: 8, consumedPotion: 1, effectId: 'swiftness' });
  assert.equal(craftTippedArrows('lingering_swiftness', 7), null);
  assert.equal(craftTippedArrows('splash_swiftness', 8), null);
  const grid = Array(9).fill('arrow'); grid[4] = 'lingering_poison';
  assert.equal(craftTippedArrows(grid).id, 'tipped_arrow_poison');
  grid[0] = 'stick'; assert.equal(craftTippedArrows(grid), null);
  // Different effects never share an item id, so never stack.
  assert.notEqual(tippedArrowId('lingering_poison'),
    tippedArrowId('lingering_swiftness'));
});
test('0.23.0 tipped arrows: 1/8 duration floor, instant full', () => {
  const speed = { id: 'speed', seconds: 180, amplifier: 0 };
  assert.equal(tippedArrowEffect(speed).seconds, 22.5);
  // Poison 45 s: 900 ticks / 8 = 112 ticks, rounded down.
  assert.equal(tippedArrowEffect({ id: 'poison', seconds: 45 }).ticks, 112);
  // Freezing 45 s arrow shows 0:05 on the wiki, 5.6 s exact ticks.
  assert.equal(tippedArrowEffect({ id: 'freezing', seconds: 45 }).seconds, 5.6);
  // Bow power does not change the effect.
  assert.equal(tippedArrowEffect(speed, { bowPower: 5 }).seconds, 22.5);
  const harm = tippedArrowEffect({ id: 'harming', instant: true, potency: 6 });
  assert.equal(harm.potency, 6); assert.equal(harm.scale, 1);
});
test('0.23.0 tipped arrows: hit applies, ground tip fades at 600', () => {
  const arrow = createTippedArrow({ id: 'speed', seconds: 180 });
  const stats = { effects: {} };
  const applied = hitTippedArrow(arrow, stats);
  assert.equal(applied.seconds, 22.5);
  assert.equal(stats.effects.speed.seconds, 22.5);
  assert.equal(TIPPED_ARROW_GROUND_TICKS, 600);
  assert.equal(tickTippedArrow(arrow, 1000).effectLost, false);
  arrow.inGround = true;
  assert.equal(tickTippedArrow(arrow, 599).effectLost, false);
  assert.equal(tickTippedArrow(arrow, 1).effectLost, true);
  assert.equal(arrow.effect, null);
  assert.equal(hitTippedArrow(arrow, stats), null);
});
test('0.23.0 Brick Pass: earn, claim, equip, no pay no lootbox', () => {
  const pass = createBrickPass();
  assert.equal(brickPassTier(pass), 1);
  assert.equal(claimBrickPassTier(pass, 1).id, 'brick_trail_spark');
  assert.equal(claimBrickPassTier(pass, 1), null); // no double claim
  assert.equal(claimBrickPassTier(pass, 2), null); // locked at 0 xp
  assert.equal(equipCosmetic(pass, 'paw_cap_brick'), null);
  assert.equal(equipCosmetic(pass, 'brick_trail_spark').slot, 'trail');
  const r = awardBrickPassXp(pass, 'match_won');
  assert.equal(r.gained, 50); assert.equal(r.tier, 1);
  const r2 = awardBrickPassXp(pass, 'match_won');
  assert.equal(r2.tier, 2);
  assert.deepEqual(r2.unlocked, ['paw_cap_brick']);
  // Buying or gambling XP is refused, nothing is granted.
  for (const bad of ['purchase', 'lootbox', 'premium', 'gems']) {
    const refused = awardBrickPassXp(pass, bad);
    assert.equal(refused.gained, 0); assert.equal(refused.refused, true);
  }
  assert.equal(pass.xp, 100);
  claimBrickPassTier(pass, 2);
  equipCosmetic(pass, 'paw_cap_brick');
  assert.equal(pass.equipped.hat, 'paw_cap_brick');
  assert.equal(unequipCosmetic(pass, 'hat'), 'paw_cap_brick');
  assert.equal(pass.equipped.hat, undefined);
});
test('0.23.0 Brick Pass: every reward cosmetic only, own, free', () => {
  assert.equal(BRICK_PASS_TIERS.length, 10);
  const ids = new Set();
  let lastXp = -1;
  for (const t of BRICK_PASS_TIERS) {
    assert.ok(t.xp > lastXp); lastXp = t.xp;
    assert.equal(t.cosmetic.gameplay, false);
    assert.equal(t.cosmetic.price, null);
    assert.equal(t.cosmetic.own, true);
    assert.ok(!ids.has(t.cosmetic.id)); ids.add(t.cosmetic.id);
  }
  assert.ok(Object.keys(BRICK_PASS_XP_SOURCES).length >= 5);
  const full = createBrickPass({ xp: 99999 });
  assert.equal(brickPassTier(full), 10);
  for (const t of BRICK_PASS_TIERS) claimBrickPassTier(full, t.tier);
  const list = brickPassCosmetics(full);
  assert.equal(list.filter((c) => c.claimed).length, 10);
  equipCosmetic(full, 'trail_pawprints_glow');
  assert.equal(full.equipped.trail, 'trail_pawprints_glow');
  assert.equal(list.find((c) => c.id === 'brick_trail_spark').unlocked, true);
});

import { POTION_THROW_POWER, POTION_THROW_PITCH_DEG,
  POTION_THROW_SPREAD, POTION_GRAVITY, POTION_DRAG, POTION_SIZE,
  throwPotion, tickThrownPotion, advanceThrownPotion }
  from './pawcraft.js';

test('0.24.0 thrown potion: power 0.5, pitch up 20, spread', () => {
  assert.equal(POTION_THROW_POWER, 0.5);
  assert.equal(POTION_THROW_PITCH_DEG, 20);
  assert.equal(POTION_THROW_SPREAD, 0.0172275);
  assert.equal(POTION_GRAVITY, 0.05);
  assert.equal(POTION_DRAG, 0.99);
  assert.equal(POTION_SIZE, 0.25);
  // Flat look, no spread: velocity is 0.5 along 20 degrees up.
  const p = throwPotion({ id: 'speed', seconds: 180 },
    { pos: { x: 0, y: 1.62, z: 0 }, spread: false });
  assert.ok(Math.abs(p.vel.y - 0.5 * Math.sin(Math.PI / 9)) < 1e-12);
  assert.ok(Math.abs(p.vel.z + 0.5 * Math.cos(Math.PI / 9)) < 1e-12);
  assert.equal(p.vel.x, 0);
  // Spread is triangular and bounded by the wiki nudge, pre-scale.
  const seq = [1, 1, 0, 0, 0.5, 0.5];
  const q = throwPotion(null, { rng: () => seq.shift() });
  assert.ok(Math.abs(q.vel.x - POTION_THROW_SPREAD * 0.5) < 1e-12);
  assert.ok(q.vel.y < 0.5 * Math.sin(Math.PI / 9));
});

test('0.24.0 thrown potion: thrower velocity, ground Y ignored', () => {
  const tv = { x: 0.2, y: 0.3, z: -0.1 };
  const ground = throwPotion(null,
    { spread: false, throwerVel: tv, onGround: true });
  assert.ok(Math.abs(ground.vel.x - 0.2) < 1e-12);
  assert.ok(Math.abs(ground.vel.y -
    0.5 * Math.sin(Math.PI / 9)) < 1e-12);
  const air = throwPotion(null,
    { spread: false, throwerVel: tv, onGround: false });
  assert.ok(Math.abs(air.vel.y - ground.vel.y - 0.3) < 1e-12);
});

test('0.24.0 thrown potion: gravity, drag, position tick order', () => {
  const p = throwPotion({ id: 'speed', seconds: 180 },
    { pos: { x: 0, y: 10, z: 0 }, spread: false });
  const vy0 = p.vel.y, vz0 = p.vel.z;
  const r = tickThrownPotion(p, 1, { isSolid: () => false });
  // Acceleration first, then drag, then the move.
  assert.ok(Math.abs(p.vel.y - (vy0 - 0.05) * 0.99) < 1e-12);
  assert.ok(Math.abs(p.vel.z - vz0 * 0.99) < 1e-12);
  assert.ok(Math.abs(p.pos.y - (10 + p.vel.y)) < 1e-12);
  assert.ok(Math.abs(p.pos.z - p.vel.z) < 1e-12);
  assert.equal(r.done, false); assert.equal(r.impact, null);
  // Frame loop: 0.25 s is 5 ticks, a hitch is capped at 5.
  assert.equal(advanceThrownPotion(p, 0.25,
    { isSolid: () => false }).ticks, 5);
  assert.equal(advanceThrownPotion(p, 60,
    { isSolid: () => false }).ticks, 5);
});

test('0.24.0 thrown potion: block burst splashes, lingering clouds', () => {
  const ground = (x, y) => y < 0;
  const p = throwPotion({ id: 'speed', seconds: 180 },
    { pos: { x: 0, y: 1.62, z: 0 }, spread: false });
  const near = { id: 'near', pos: { x: 1, y: 0, z: -5 } };
  const far = { id: 'far', pos: { x: 0, y: 0, z: -12 } };
  const r = tickThrownPotion(p, 100,
    { isSolid: ground, entities: [near, far] });
  assert.equal(r.done, true);
  assert.equal(r.impact.type, 'block');
  assert.equal(r.ageTicks, 12);
  assert.ok(Math.abs(r.pos.z + 5.28) < 0.01); // flat throw range
  assert.deepEqual(r.hits.map((h) => h.entity.id), ['near']);
  assert.ok(r.hits[0].effect.seconds > 90);
  // A done bottle never ticks again.
  assert.equal(tickThrownPotion(p, 10, { isSolid: ground }).ticks, 0);
  // Lingering leaves a cloud at the impact point instead.
  const l = throwPotion({ id: 'speed', seconds: 180 },
    { kind: 'lingering', pos: { x: 0, y: 1.62, z: 0 },
      spread: false });
  const lr = tickThrownPotion(l, 100, { isSolid: ground });
  assert.equal(lr.cloud.radius, 3);
  assert.equal(lr.cloud.pos.z, lr.pos.z);
  assert.equal(lr.hits.length, 0);
});

test('0.24.0 thrown potion: entity hit is a full direct hit', () => {
  const target = { id: 'mob', box: { min: { x: -0.3, y: 0, z: -3.3 },
    max: { x: 0.3, y: 1.8, z: -2.7 } } };
  const bystander = { id: 'by', pos: { x: 2, y: 0, z: -3 } };
  const p = throwPotion({ id: 'speed', seconds: 180 },
    { pos: { x: 0, y: 1.62, z: 0 }, spread: false });
  const r = tickThrownPotion(p, 100,
    { isSolid: (x, y) => y < 0, entities: [target, bystander] });
  assert.equal(r.impact.type, 'entity');
  assert.equal(r.impact.entity, target);
  const hit = r.hits.find((h) => h.entity === target);
  assert.equal(hit.effect.seconds, 180); // direct hit, no falloff
  const by = r.hits.find((h) => h.entity === bystander);
  assert.ok(by.effect.seconds < 180);
});

import { ANVIL_MAX_COST, ANVIL_DEGRADE_CHANCE, ANVIL_REPAIR_FRACTION,
  ANVIL_COMBINE_BONUS, priorWorkPenalty, repairMaterialsFor, anvilUse }
  from './pawcraft.js';

test('0.25.0 anvil: prior work penalty 0,1,3,7,15,31', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(priorWorkPenalty),
    [0, 1, 3, 7, 15, 31]);
  assert.equal(ANVIL_MAX_COST, 39);
  assert.equal(ANVIL_DEGRADE_CHANCE, 0.12);
  assert.equal(ANVIL_REPAIR_FRACTION, 0.25);
  assert.equal(ANVIL_COMBINE_BONUS, 0.12);
  assert.deepEqual(repairMaterialsFor('iron_pickaxe'), ['iron_ingot']);
  assert.deepEqual(repairMaterialsFor('diamond_sword'), ['diamond']);
  assert.equal(repairMaterialsFor('bow'), null);
});

test('0.25.0 anvil: rename alone 1+penalty, capped 39, no use', () => {
  const sword = { id: 'iron_sword', count: 1, anvilUses: 2 };
  const r = anvilUse(sword, { name: 'Pawfang', rng: () => 0.99 });
  assert.equal(r.ok, true); assert.equal(r.cost, 4); // 1 + penalty 3
  assert.equal(sword.name, 'Pawfang');
  assert.equal(sword.anvilUses, 2); // rename adds no use
  assert.equal(r.degraded, false); assert.equal(r.anvil, 'anvil');
  const old = { id: 'iron_sword', count: 1, anvilUses: 6 }; // penalty 63
  const capped = anvilUse(old, { name: 'x'.repeat(60), rng: () => 0.99 });
  assert.equal(capped.cost, 39); // rename-only cap, still allowed
  assert.equal(old.name.length, 50);
  assert.equal(anvilUse(sword, { name: 'Pawfang' }).reason, 'no-op');
});

test('0.25.0 anvil: material repair 25% per unit, 1 level each', () => {
  // Iron pickaxe max 250: one ingot restores floor(62.5) = 62.
  const pick = { id: 'iron_pickaxe', count: 1, tier: 'iron', damage: 200 };
  const r = anvilUse(pick, { material: { id: 'iron_ingot', count: 5 },
    rng: () => 0.99 });
  assert.equal(r.ok, true);
  assert.equal(r.unitsUsed, 4); // ceil(200 / 62), never over-consume
  assert.equal(r.materialLeft, 1);
  assert.equal(pick.damage, 0);
  assert.equal(r.cost, 4);
  assert.equal(pick.anvilUses, 1); assert.equal(pick.repairCost, 1);
  const wrong = { id: 'iron_pickaxe', count: 1, tier: 'iron', damage: 10 };
  assert.equal(anvilUse(wrong, { material: { id: 'diamond', count: 1 } })
    .reason, 'wrong-material');
  assert.equal(wrong.damage, 10); // refusal never mutates
});

test('0.25.0 anvil: combine durability +12%, enchant merge, uses', () => {
  const a = { id: 'diamond_sword', count: 1, maxDurability: 100,
    damage: 60, anvilUses: 1, enchantments: { sharpness: 4, looting: 2 } };
  const b = { id: 'diamond_sword', count: 1, maxDurability: 100,
    damage: 70, anvilUses: 3,
    enchantments: { sharpness: 4, unbreaking: 3 } };
  const r = anvilUse(a, { sacrifice: b, name: 'Fang', rng: () => 0.99,
    enchantmentMax: { sharpness: 5 } });
  assert.equal(r.ok, true);
  // Remaining 40 + 30 + floor(12) = 82, so damage 18.
  assert.equal(a.damage, 18);
  assert.deepEqual(a.enchantments,
    { sharpness: 5, looting: 2, unbreaking: 3 }); // equal goes one up
  assert.equal(r.cost, 2 + 1 + 1 + 7); // combine + rename + penalties
  assert.equal(a.anvilUses, 4); // max(1, 3) + 1
  assert.equal(a.repairCost, 15);
  assert.equal(anvilUse(a, { sacrifice: { id: 'iron_sword' } }).reason,
    'wrong-sacrifice');
});

test('0.25.0 anvil: too expensive at 40, creative bypass, degrade 12%', () => {
  const tired = { id: 'iron_pickaxe', count: 1, tier: 'iron',
    damage: 100, anvilUses: 5 }; // penalty 31, 2 units: 33, fine
  assert.equal(anvilUse({ ...tired },
    { material: { id: 'iron_ingot', count: 2 }, rng: () => 0.99 }).cost, 33);
  const worn = { ...tired, anvilUses: 6 }; // penalty 63
  const no = anvilUse(worn, { material: { id: 'iron_ingot', count: 1 },
    rng: () => 0 });
  assert.equal(no.ok, false); assert.equal(no.reason, 'too-expensive');
  assert.equal(no.cost, 64); assert.equal(worn.damage, 100);
  const yes = anvilUse(worn, { material: { id: 'iron_ingot', count: 1 },
    creative: true, anvil: 'damaged_anvil', rng: () => 0 });
  assert.equal(yes.ok, true); assert.equal(yes.degraded, true);
  assert.equal(yes.anvil, null); assert.equal(yes.anvilBroke, true);
  const chip = anvilUse({ id: 'stone', count: 1 },
    { name: 'Rock', rng: () => 0.11 });
  assert.equal(chip.anvil, 'chipped_anvil'); // rng under 0.12 degrades
});

import { GRINDSTONE_REPAIR_BONUS, isCurseEnchantment, grindstoneXp,
  grindstoneUse } from './pawcraft.js';

test('0.26.0 grindstone: disenchant keeps curse, name, damage, resets penalty', () => {
  const sword = { id: 'diamond_sword', count: 1, name: 'Pawfang',
    damage: 300, maxDurability: 1561, anvilUses: 4, repairCost: 15,
    enchantments: { sharpness: 5, binding_curse: 1 } };
  const r = grindstoneUse(sword, { rng: () => 0 });
  assert.equal(r.ok, true); assert.equal(r.cost, 0);
  assert.equal(r.output.name, 'Pawfang');
  assert.equal(r.output.damage, 300); // durability unchanged
  assert.deepEqual(r.output.enchantments, { binding_curse: 1 });
  assert.deepEqual(r.removed, [{ id: 'sharpness', level: 5 }]);
  assert.equal(r.output.anvilUses, 0); assert.equal(r.output.repairCost, 0);
  // Sharpness V wiki range 23-45, rng 0 takes the low end.
  assert.equal(r.xpBase, 45); assert.equal(r.xpMin, 23);
  assert.equal(r.xpMax, 45); assert.equal(r.xp, 23);
  assert.equal(sword.enchantments.sharpness, 5); // inputs never mutate
  assert.equal(isCurseEnchantment('vanishing_curse'), true);
  assert.equal(isCurseEnchantment('mending'), false);
});

test('0.26.0 grindstone: XP refund uniform ceil(half) to sum', () => {
  const removed = [{ id: 'mending', level: 1 },
    { id: 'unbreaking', level: 3 }];
  assert.deepEqual(grindstoneXp(removed, { rng: () => 0 }),
    { base: 46, min: 23, max: 46, xp: 23 });
  assert.equal(grindstoneXp(removed, { rng: () => 0.999 }).xp, 46);
  // Game hook prices enchantments outside the verified table.
  const hooked = grindstoneXp([{ id: 'looting', level: 3 }],
    { rng: () => 0, enchantmentXp: () => 21 });
  assert.deepEqual(hooked, { base: 21, min: 11, max: 21, xp: 11 });
  assert.deepEqual(grindstoneXp([], {}),
    { base: 0, min: 0, max: 0, xp: 0 });
});

test('0.26.0 grindstone: combine repair plus 5%, strips both, top name', () => {
  assert.equal(GRINDSTONE_REPAIR_BONUS, 0.05);
  const top = { id: 'iron_pickaxe', count: 1, tier: 'iron', name: 'Top',
    damage: 100, enchantments: { efficiency: 5 } };
  const second = { id: 'iron_pickaxe', count: 1, tier: 'iron',
    name: 'Spare', damage: 150,
    enchantments: { unbreaking: 3, vanishing_curse: 1 } };
  const r = grindstoneUse(top, { second, rng: () => 0.999 });
  assert.equal(r.ok, true); assert.equal(r.repaired, true);
  // Remaining 150 + 100 + floor(5% of 250) = 262, capped at 250.
  assert.equal(r.bonus, 12);
  assert.equal(r.output.damage, 0);
  assert.equal(r.output.name, 'Top'); // top slot name wins
  assert.deepEqual(r.output.enchantments, { vanishing_curse: 1 });
  assert.equal(r.xpBase, 41 + 21); // both inputs refund
  assert.equal(r.xp, 62);
  const worn = grindstoneUse(
    { id: 'iron_pickaxe', count: 1, tier: 'iron', damage: 200 },
    { second: { id: 'iron_pickaxe', count: 1, tier: 'iron',
      damage: 200 } });
  assert.equal(worn.output.damage, 250 - (50 + 50 + 12));
  assert.equal(worn.xp, 0); // plain repair pays nothing, costs nothing
});

test('0.26.0 grindstone: book, no-output and refusal cases', () => {
  const book = { id: 'enchanted_book', count: 1,
    enchantments: { mending: 1 } };
  const r = grindstoneUse(book, { rng: () => 0 });
  assert.equal(r.output.id, 'book');
  assert.equal(r.output.enchantments, undefined);
  assert.equal(r.xp, 13); // Mending wiki range 13-25
  assert.equal(grindstoneUse(book, { second: { ...book } }).reason,
    'two-books');
  assert.equal(grindstoneUse({ id: 'iron_sword', count: 1 }).reason,
    'no-output'); // plain single item
  assert.equal(grindstoneUse({ id: 'iron_sword', count: 1,
    enchantments: { vanishing_curse: 1 } }).reason, 'no-output');
  assert.equal(grindstoneUse({ id: 'iron_sword', count: 1,
    unbreakable: true }).reason, 'no-output');
  assert.equal(grindstoneUse(null).reason, 'no-input');
  assert.equal(grindstoneUse({ id: 'iron_sword', count: 1 },
    { second: { id: 'iron_axe', count: 1 } }).reason, 'wrong-second');
  // Two undamaged plain items have nothing to repair or strip.
  const fresh = { id: 'iron_pickaxe', count: 1, tier: 'iron' };
  assert.equal(grindstoneUse(fresh, { second: { ...fresh } }).reason,
    'no-output');
});

import { SMITHING_NETHERITE_TEMPLATE, NETHERITE_UPGRADES,
  SMITHING_TRIM_PATTERNS, SMITHING_TRIM_MATERIALS,
  smithingTemplateKind, smithingUse } from './pawcraft.js';

test('0.27.0 smithing: netherite upgrade keeps name, enchants, trim, penalty, damage points', () => {
  const base = { id: 'diamond_chestplate', count: 1, tier: 'diamond',
    name: 'Pawplate', damage: 200, maxDurability: 528, anvilUses: 3,
    repairCost: 7, enchantments: { protection: 4, mending: 1 },
    trim: { pattern: 'sentry', material: 'gold' } };
  const r = smithingUse(
    { id: SMITHING_NETHERITE_TEMPLATE, count: 2 }, base,
    { id: 'netherite_ingot', count: 3 });
  assert.equal(r.ok, true); assert.equal(r.cost, 0);
  assert.equal(r.mode, 'netherite-upgrade');
  assert.equal(r.output.id, 'netherite_chestplate');
  assert.equal(r.output.tier, 'netherite');
  assert.equal(r.output.name, 'Pawplate');
  assert.deepEqual(r.output.enchantments, { protection: 4, mending: 1 });
  assert.deepEqual(r.output.trim, { pattern: 'sentry', material: 'gold' });
  assert.equal(r.output.anvilUses, 3); assert.equal(r.output.repairCost, 7);
  // Damage points lost stay 200, only the max grows 528 to 592.
  assert.equal(r.output.damage, 200);
  assert.equal(r.output.maxDurability, 592);
  assert.deepEqual(r.consumed, { template: 1, base: 1, addition: 1 });
  assert.equal(base.id, 'diamond_chestplate'); // inputs never mutate
  assert.equal(Object.keys(NETHERITE_UPGRADES).length, 9);
  const pick = smithingUse({ id: SMITHING_NETHERITE_TEMPLATE, count: 1 },
    { id: 'diamond_pickaxe', count: 1, damage: 1560 },
    { id: 'netherite_ingot', count: 1 });
  assert.equal(pick.output.maxDurability, 2031);
  assert.equal(pick.output.damage, 1560);
});

test('0.27.0 smithing: armor trim stamps pattern and material, cosmetic only', () => {
  assert.equal(SMITHING_TRIM_PATTERNS.length, 18);
  assert.deepEqual(smithingTemplateKind(
    { id: 'wild_armor_trim_smithing_template' }),
    { kind: 'armor-trim', pattern: 'wild' });
  assert.deepEqual(smithingTemplateKind(SMITHING_NETHERITE_TEMPLATE),
    { kind: 'netherite-upgrade' });
  assert.equal(smithingTemplateKind({ id: 'stick' }), null);
  const boots = { id: 'iron_boots', count: 1, damage: 40,
    enchantments: { feather_falling: 4 } };
  const r = smithingUse(
    { id: 'coast_armor_trim_smithing_template', count: 1 }, boots,
    { id: 'amethyst_shard', count: 1 });
  assert.equal(r.ok, true); assert.equal(r.mode, 'armor-trim');
  assert.deepEqual(r.output.trim, { pattern: 'coast', material: 'amethyst' });
  assert.equal(r.output.id, 'iron_boots');
  assert.equal(r.output.damage, 40);
  assert.deepEqual(r.output.enchantments, { feather_falling: 4 });
  assert.equal(boots.trim, undefined); // inputs never mutate
  // Every wiki trim material item maps to its material name.
  for (const [item, material] of Object.entries(SMITHING_TRIM_MATERIALS)) {
    const t = smithingUse({ id: 'rib_armor_trim_smithing_template', count: 1 },
      { id: 'leather_helmet', count: 1 }, { id: item, count: 1 });
    assert.equal(t.output.trim.material, material, item);
  }
  // Re-trimming over an old trim replaces it, same trim is no output.
  const over = smithingUse(
    { id: 'eye_armor_trim_smithing_template', count: 1 }, r.output,
    { id: 'emerald', count: 1 });
  assert.deepEqual(over.output.trim, { pattern: 'eye', material: 'emerald' });
  assert.equal(smithingUse(
    { id: 'coast_armor_trim_smithing_template', count: 1 }, r.output,
    { id: 'amethyst_shard', count: 1 }).reason, 'same-trim');
});

test('0.27.0 smithing: refusal cases consume and mutate nothing', () => {
  const up = { id: SMITHING_NETHERITE_TEMPLATE, count: 1 };
  const ingot = { id: 'netherite_ingot', count: 1 };
  assert.equal(smithingUse(null, { id: 'diamond_sword', count: 1 },
    ingot).reason, 'no-template');
  assert.equal(smithingUse(up, null, ingot).reason, 'no-base');
  assert.equal(smithingUse(up, { id: 'diamond_sword', count: 1 },
    null).reason, 'no-addition');
  assert.equal(smithingUse({ id: 'stick', count: 1 },
    { id: 'diamond_sword', count: 1 }, ingot).reason, 'wrong-template');
  // Iron gear cannot jump straight to netherite, diamond needs ingot.
  assert.equal(smithingUse(up, { id: 'iron_sword', count: 1 },
    ingot).reason, 'wrong-base');
  assert.equal(smithingUse(up, { id: 'netherite_sword', count: 1 },
    ingot).reason, 'wrong-base');
  assert.equal(smithingUse(up, { id: 'diamond_sword', count: 1 },
    { id: 'iron_ingot', count: 1 }).reason, 'wrong-addition');
  const trimT = { id: 'tide_armor_trim_smithing_template', count: 1 };
  assert.equal(smithingUse(trimT, { id: 'diamond_sword', count: 1 },
    { id: 'diamond', count: 1 }).reason, 'wrong-base');
  assert.equal(smithingUse(trimT, { id: 'golden_leggings', count: 1 },
    { id: 'stick', count: 1 }).reason, 'wrong-addition');
  const no = smithingUse(up, { id: 'diamond_sword', count: 1 },
    { id: 'netherite_ingot', count: 0 });
  assert.equal(no.reason, 'empty-slot');
  assert.deepEqual(no.consumed, { template: 0, base: 0, addition: 0 });
  assert.equal(no.output, null);
});

import { ENCHANTABILITY_BY_MATERIAL, TABLE_ENCHANTMENT_WEIGHTS,
  TREASURE_ENCHANTMENTS, enchantabilityFor, modifiedEnchantLevel,
  enchantmentsConflict, enchantingTableUse } from './pawcraft.js';

const seq = (vals) => { let i = 0;
  return () => vals[Math.min(i++, vals.length - 1)]; };

test('0.28.0 enchanting: enchantability table and modified level', () => {
  assert.equal(enchantabilityFor('book'), 1);
  assert.equal(enchantabilityFor('bow'), 1);
  assert.equal(enchantabilityFor('trident'), 1);
  assert.equal(enchantabilityFor('stone_pickaxe'), 5);
  assert.equal(enchantabilityFor('turtle_helmet'), 9);
  assert.equal(enchantabilityFor('diamond_sword'), 10);
  assert.equal(enchantabilityFor('chainmail_chestplate'), 12);
  assert.equal(enchantabilityFor('copper_sword'), 13);
  assert.equal(enchantabilityFor('copper_chestplate'), 8);
  assert.equal(enchantabilityFor('iron_sword'), 14);
  assert.equal(enchantabilityFor('iron_chestplate'), 9);
  assert.equal(enchantabilityFor('wooden_axe'), 15);
  assert.equal(enchantabilityFor('leather_boots'), 15);
  assert.equal(enchantabilityFor('netherite_pickaxe'), 15);
  assert.equal(enchantabilityFor('mace'), 15);
  assert.equal(enchantabilityFor('golden_sword'), 22);
  assert.equal(enchantabilityFor('golden_chestplate'), 25);
  assert.equal(enchantabilityFor('dirt'), null);
  assert.equal(ENCHANTABILITY_BY_MATERIAL.golden_armor, 25);
  // Diamond (E 10) at base 30: rolls 2+2, k 35, neutral scale.
  assert.equal(modifiedEnchantLevel(30, 10,
    seq([0.99, 0.99, 0.5, 0.5])), 35);
  // Bow (E 1) at base 30: k 31, scale 0.85 gives 26, 1.15 gives 36.
  assert.equal(modifiedEnchantLevel(30, 1, seq([0, 0, 0, 0])), 26);
  assert.equal(modifiedEnchantLevel(30, 1,
    seq([0.99, 0.99, 0.99, 0.99])), 36);
  assert.equal(modifiedEnchantLevel(1, 1, seq([0, 0, 0, 0])), 2);
  assert.equal(TABLE_ENCHANTMENT_WEIGHTS.sharpness, 10);
  assert.equal(TABLE_ENCHANTMENT_WEIGHTS.silk_touch, 1);
  assert.ok(TREASURE_ENCHANTMENTS.includes('mending'));
  assert.equal(enchantmentsConflict('sharpness', 'smite'), true);
  assert.equal(enchantmentsConflict('protection', 'fire_protection'),
    true);
  assert.equal(enchantmentsConflict('silk_touch', 'fortune'), true);
  assert.equal(enchantmentsConflict('riptide', 'loyalty'), true);
  assert.equal(enchantmentsConflict('loyalty', 'channeling'), false);
  assert.equal(enchantmentsConflict('efficiency', 'unbreaking'), false);
  assert.equal(enchantmentsConflict('efficiency', 'efficiency'), true);
});

test('0.28.0 enchanting: slot 3 use, weighted pick, extra, conflicts', () => {
  const sword = { id: 'diamond_sword', count: 1, damage: 12 };
  const r = enchantingTableUse(sword, { slot: 3, requiredLevel: 30,
    playerLevel: 30, lapis: { id: 'lapis_lazuli', count: 5 },
    candidates: [
      { id: 'sharpness', level: 5 }, { id: 'smite', level: 5 },
      { id: 'knockback', level: 2 }, { id: 'mending', level: 1 },
      { id: 'unbreaking', level: 3 }],
    // modified 33, pick sharpness, extra roll passes, smite is
    // conflict-removed, pick unbreaking, next extra roll stops.
    rng: seq([0.5, 0.5, 0.5, 0.5, 0, 0.1, 0.9, 0.9]) });
  assert.equal(r.ok, true);
  assert.equal(r.modifiedLevel, 33);
  assert.equal(r.costLevels, 3); assert.equal(r.lapisUsed, 3);
  assert.deepEqual(r.consumed, { item: 1, lapis: 3 });
  assert.deepEqual(r.enchantments, { sharpness: 5, unbreaking: 3 });
  assert.equal(r.output.damage, 12);
  assert.equal(sword.enchantments, undefined); // inputs never mutate
  // Window filter plus highest overlapping level per id.
  const pick = enchantingTableUse({ id: 'diamond_pickaxe', count: 1 },
    { slot: 3, requiredLevel: 30, playerLevel: 34, lapis: 3,
      candidates: [
        { id: 'efficiency', level: 1, minModified: 1, maxModified: 10 },
        { id: 'efficiency', level: 5, minModified: 21, maxModified: 61 },
        { id: 'silk_touch', level: 1, minModified: 25, maxModified: 61 },
        { id: 'fortune', level: 3, minModified: 44, maxModified: 81 }],
      rng: seq([0.5, 0.5, 0.5, 0.5, 0.99, 0.99]) });
  assert.deepEqual(pick.enchantments, { silk_touch: 1 });
  // Book rolls three, loses one at random, becomes enchanted book.
  const book = enchantingTableUse({ id: 'book', count: 1 },
    { slot: 3, requiredLevel: 30, playerLevel: 30, lapis: 3,
      candidates: [{ id: 'protection', level: 4 },
        { id: 'unbreaking', level: 3 }, { id: 'thorns', level: 1 }],
      rng: seq([0.5, 0.5, 0.5, 0.5, 0, 0.1, 0, 0.1, 0, 0.99, 0]) });
  assert.equal(book.output.id, 'enchanted_book');
  assert.deepEqual(book.enchantments, { unbreaking: 3, thorns: 1 });
});

test('0.28.0 enchanting: refusal cases and creative bypass', () => {
  const sword = { id: 'diamond_sword', count: 1 };
  const cand = [{ id: 'sharpness', level: 4 }];
  const base = { slot: 3, requiredLevel: 30, playerLevel: 30,
    lapis: 3, candidates: cand, rng: () => 0.5 };
  assert.equal(enchantingTableUse(null, base).reason, 'no-item');
  assert.equal(enchantingTableUse(sword,
    { ...base, slot: 4 }).reason, 'bad-slot');
  assert.equal(enchantingTableUse(sword,
    { slot: 3, lapis: 3, candidates: cand }).reason, 'no-offer');
  assert.equal(enchantingTableUse(
    { ...sword, enchantments: { sharpness: 1 } }, base).reason,
    'already-enchanted');
  assert.equal(enchantingTableUse({ id: 'dirt', count: 1 },
    base).reason, 'not-enchantable');
  assert.equal(enchantingTableUse(sword,
    { ...base, playerLevel: 29 }).reason, 'level-too-low');
  assert.equal(enchantingTableUse(sword,
    { ...base, lapis: 2 }).reason, 'not-enough-lapis');
  assert.equal(enchantingTableUse(sword,
    { ...base, lapis: { id: 'iron_ingot', count: 9 } }).reason,
    'wrong-lapis');
  assert.equal(enchantingTableUse(sword, { ...base,
    candidates: [{ id: 'mending', level: 1 }] }).reason,
    'no-candidates'); // treasure never comes from the table
  const noOut = enchantingTableUse(sword, { ...base,
    candidates: [{ id: 'sharpness', level: 5, minModified: 44 }] });
  assert.equal(noOut.reason, 'no-output');
  assert.deepEqual(noOut.consumed, { item: 0, lapis: 0 });
  // Creative needs no levels and no lapis.
  const free = enchantingTableUse(sword, { ...base, creative: true,
    playerLevel: 0, lapis: 0, rng: seq([0.5, 0.5, 0.5, 0.5, 0, 0.99]) });
  assert.equal(free.ok, true);
  assert.equal(free.costLevels, 0); assert.equal(free.lapisUsed, 0);
  assert.deepEqual(free.enchantments, { sharpness: 4 });
});

import { MAP_MAX_SCALE, mapScaleSize, mapBlocksPerPixel,
  mapCenterFor, cartographyOperations, cartographyUse }
  from './pawcraft.js';

test('0.29.0 cartography: scale sizes, pixels and centre snap', () => {
  assert.equal(MAP_MAX_SCALE, 4);
  assert.deepEqual([0, 1, 2, 3, 4].map(mapScaleSize),
    [128, 256, 512, 1024, 2048]);
  assert.deepEqual([0, 1, 2, 3, 4].map(mapBlocksPerPixel),
    [1, 2, 4, 8, 16]);
  assert.equal(mapScaleSize(9), 2048); // clamped
  assert.deepEqual(mapCenterFor(0, 0, 0), { x: 0, z: 0 });
  assert.deepEqual(mapCenterFor(100, -100, 0), { x: 128, z: -128 });
  assert.deepEqual(mapCenterFor(128, -128, 1), { x: 64, z: -192 });
});

test('0.29.0 cartography: clone, zoom out and lock', () => {
  const map = { id: 'filled_map', count: 1, mapId: 7, scale: 1,
    name: 'Base', center: { x: 64, z: -192 }, explored: true,
    markers: [{ type: 'banner', x: 10, z: 20 }] };
  const clone = cartographyUse(map, { id: 'empty_map', count: 3 });
  assert.equal(clone.ok, true);
  assert.equal(clone.operation, 'clone');
  assert.equal(clone.output.count, 2);
  assert.equal(clone.output.mapId, 7); // linked copies share the id
  assert.equal(clone.output.name, 'Base');
  assert.deepEqual(clone.consumed, { map: 1, addition: 1 });
  assert.equal(clone.costLevels, 0);
  clone.output.markers[0].x = 99;
  assert.equal(map.markers[0].x, 10); // inputs never mutate
  const zoom = cartographyUse(map, 'paper', { newMapId: 8 });
  assert.equal(zoom.operation, 'zoom-out');
  assert.equal(zoom.output.scale, 2);
  assert.equal(zoom.size, 512);
  assert.equal(zoom.output.mapId, 8); // zooming breaks the link
  assert.equal(zoom.output.explored, false); // drawing wiped
  assert.deepEqual(zoom.output.center, { x: 192, z: -320 });
  assert.equal(map.scale, 1);
  const lock = cartographyUse(map, { id: 'glass_pane', count: 1 });
  assert.equal(lock.operation, 'lock');
  assert.equal(lock.output.locked, true);
  assert.equal(lock.output.mapId, undefined); // fresh map, game ids it
  assert.equal(lock.output.explored, true); // picture kept
  assert.equal(map.locked, undefined);
  // A locked map still clones, into locked copies.
  const lockedClone = cartographyUse(lock.output, 'empty_map');
  assert.equal(lockedClone.output.count, 2);
  assert.equal(lockedClone.output.locked, true);
  assert.deepEqual(cartographyOperations(map).map((o) => o.operation),
    ['clone', 'zoom-out', 'lock']);
  assert.deepEqual(
    cartographyOperations(lock.output).map((o) => o.operation),
    ['clone']);
});

test('0.29.0 cartography: refusal cases', () => {
  const map = { id: 'filled_map', count: 1, scale: 0 };
  assert.equal(cartographyUse(null, 'paper').reason, 'no-map');
  assert.equal(cartographyUse({ ...map, count: 0 }, 'paper').reason,
    'empty-slot');
  assert.equal(cartographyUse({ id: 'empty_map', count: 1 },
    'paper').reason, 'not-filled-map');
  assert.equal(cartographyUse(map, null).reason, 'no-addition');
  assert.equal(cartographyUse(map,
    { id: 'paper', count: 0 }).reason, 'empty-addition');
  const wrong = cartographyUse(map, 'compass'); // Java model
  assert.equal(wrong.reason, 'wrong-addition');
  assert.deepEqual(wrong.allowed, ['paper', 'empty_map', 'glass_pane']);
  assert.deepEqual(wrong.consumed, { map: 0, addition: 0 });
  assert.equal(cartographyUse(map, 'red_stained_glass_pane').reason,
    'stained-glass-pane');
  assert.equal(cartographyUse({ ...map, locked: true },
    'paper').reason, 'locked');
  assert.equal(cartographyUse({ ...map, locked: true },
    'glass_pane').reason, 'already-locked');
  assert.equal(cartographyUse({ ...map, scale: 4 },
    'paper').reason, 'max-scale');
  assert.deepEqual(cartographyOperations({ ...map, scale: 4 })
    .map((o) => o.operation), ['clone', 'lock']);
  assert.deepEqual(cartographyOperations(null), []);
});

import { stonecutterUse, stonecutterOutputs,
  STONECUTTER_RECIPES } from './pawcraft.js';

test('0.30.0 stonecutter: slabs x2, stairs/wall/bricks x1, cost 0', () => {
  const stone = { id: 'stone', count: 64 };
  assert.deepEqual(stonecutterOutputs(stone).map((o) => o.id),
    ['stone_slab', 'stone_stairs', 'stone_wall', 'stone_bricks',
      'chiseled_stone_bricks']);
  const slab = stonecutterUse(stone, 'stone_slab');
  assert.deepEqual(slab.output, { id: 'stone_slab', count: 2 });
  assert.deepEqual(slab.consumed, { input: 1 });
  assert.equal(slab.costLevels, 0);
  assert.equal(stone.count, 64); // inputs never mutate
  // Stairs are 1:1 here, unlike 6 blocks to 4 stairs crafting.
  assert.deepEqual(stonecutterUse(stone, 'stone_stairs').output,
    { id: 'stone_stairs', count: 1 });
  assert.deepEqual(
    stonecutterUse({ id: 'deepslate', count: 1 },
      'deepslate_tiles').output,
    { id: 'deepslate_tiles', count: 1 });
  assert.deepEqual(
    stonecutterUse({ id: 'quartz_block', count: 3 },
      { id: 'quartz_pillar' }).output,
    { id: 'quartz_pillar', count: 1 });
  // Every recipe output slab count is 2, everything else 1.
  for (const outs of Object.values(STONECUTTER_RECIPES))
    for (const o of outs)
      assert.equal(o.count, o.id.endsWith('_slab') ? 2 : 1, o.id);
});

test('0.30.0 stonecutter: refusal cases', () => {
  assert.equal(stonecutterUse(null, 'stone_slab').reason, 'no-input');
  assert.equal(stonecutterUse({ id: 'stone', count: 0 },
    'stone_slab').reason, 'empty-slot');
  const wood = stonecutterUse({ id: 'oak_planks', count: 1 },
    'oak_slab');
  assert.equal(wood.reason, 'not-cuttable'); // no wood in Java
  assert.deepEqual(wood.consumed, { input: 0 });
  assert.equal(stonecutterUse({ id: 'stone', count: 1 }, null).reason,
    'no-output-chosen');
  const wrong = stonecutterUse({ id: 'stone', count: 1 },
    'cobblestone_wall');
  assert.equal(wrong.reason, 'wrong-output');
  assert.equal(wrong.outputs.length, 5);
  assert.deepEqual(stonecutterOutputs({ id: 'dirt', count: 1 }), []);
  assert.deepEqual(stonecutterOutputs(null), []);
});


import { loomUse, loomPatterns, LOOM_PATTERNS, LOOM_MAX_LAYERS,
  BANNER_COLORS } from './pawcraft.js';

test('0.31.0 loom: dye layer on top, cost 0, pattern item kept', () => {
  const banner = { id: 'white_banner', count: 3, name: 'Paw',
    patterns: [{ pattern: 'border', color: 'red' }] };
  const dye = { id: 'blue_dye', count: 5 };
  const r = loomUse(banner, dye, 'cross');
  assert.equal(r.ok, true);
  assert.deepEqual(r.output, { id: 'white_banner', count: 1,
    name: 'Paw', patterns: [{ pattern: 'border', color: 'red' },
      { pattern: 'cross', color: 'blue' }] });
  assert.deepEqual(r.consumed, { banner: 1, dye: 1, patternItem: 0 });
  assert.equal(r.costLevels, 0);
  assert.equal(banner.patterns.length, 1); // inputs never mutate
  assert.equal(dye.count, 5);
  // 42 patterns: 32 dye only, 10 gated by a pattern item.
  const needs = Object.values(LOOM_PATTERNS);
  assert.equal(needs.length, 42);
  assert.equal(needs.filter((n) => !n).length, 32);
  assert.equal(needs.filter(Boolean).length, 10);
  assert.equal(loomPatterns({ id: 'red_banner', count: 1 }).length, 32);
  assert.equal(loomPatterns({ id: 'red_banner', count: 1 },
    { id: 'creeper_banner_pattern', count: 1 }).length, 33);
  const gated = loomUse({ id: 'black_banner', count: 1 },
    { id: 'lime_dye', count: 1 }, 'creeper',
    { id: 'creeper_banner_pattern', count: 1 });
  assert.deepEqual(gated.layer, { pattern: 'creeper', color: 'lime' });
  assert.equal(gated.consumed.patternItem, 0); // never consumed
  for (const c of BANNER_COLORS)
    assert.equal(loomUse({ id: c + '_banner', count: 1 },
      { id: c + '_dye', count: 1 }, 'gradient').ok, true, c);
});

test('0.31.0 loom: refusal cases, 6 layer ceiling', () => {
  const b = { id: 'white_banner', count: 1 };
  const d = { id: 'red_dye', count: 1 };
  assert.equal(loomUse(null, d, 'cross').reason, 'no-banner');
  assert.equal(loomUse({ id: 'white_wool', count: 1 }, d, 'cross')
    .reason, 'not-banner');
  assert.equal(loomUse({ ...b, count: 0 }, d, 'cross').reason,
    'empty-slot');
  assert.equal(loomUse(b, null, 'cross').reason, 'no-dye');
  assert.equal(loomUse(b, { id: 'stick', count: 1 }, 'cross').reason,
    'not-dye');
  assert.equal(loomUse(b, d, null).reason, 'no-pattern-chosen');
  assert.equal(loomUse(b, d, 'paw').reason, 'unknown-pattern');
  const need = loomUse(b, d, 'bricks');
  assert.equal(need.reason, 'pattern-item-required');
  assert.equal(need.patternItem, 'field_masoned_banner_pattern');
  assert.equal(loomUse(b, d, 'curly_border',
    { id: 'creeper_banner_pattern', count: 1 }).reason,
    'wrong-pattern-item');
  let cur = b;
  for (let i = 0; i < LOOM_MAX_LAYERS; i++)
    cur = loomUse(cur, d, 'stripe_bottom').output;
  assert.equal(cur.patterns.length, 6);
  const seventh = loomUse(cur, d, 'cross');
  assert.equal(seventh.reason, 'max-layers');
  assert.deepEqual(seventh.consumed,
    { banner: 0, dye: 0, patternItem: 0 });
  assert.deepEqual(loomPatterns(cur), []);
  assert.deepEqual(loomPatterns(null), []);
});


import { composterUse, tickComposter, createComposter,
  composterSignal, compostChance, compostItemsPerBoneMeal,
  COMPOST_CHANCES, COMPOST_READY_TICKS } from './pawcraft.js';

test('0.32.0 composter: tiers, first item always, consume on fail', () => {
  assert.equal(compostChance('wheat_seeds'), 0.3);
  assert.equal(compostChance('oak_leaves'), 0.3);
  assert.equal(compostChance('sugar_cane'), 0.5);
  assert.equal(compostChance('flowering_azalea_leaves'), 0.5);
  assert.equal(compostChance('carrot'), 0.65);
  assert.equal(compostChance('bread'), 0.85);
  assert.equal(compostChance('cake'), 1);
  assert.equal(compostChance('pumpkin_pie'), 1);
  for (const bad of ['beef', 'cod', 'bamboo', 'dead_bush',
    'poisonous_potato', 'chorus_fruit', 'bone', 'grass_block'])
    assert.equal(compostChance(bad), 0, bad);
  assert.deepEqual([...new Set(Object.values(COMPOST_CHANCES))]
    .sort((a, b) => a - b), [0.3, 0.5, 0.65, 0.85, 1]);
  assert.equal(compostItemsPerBoneMeal('cake'), 7);
  assert.equal(compostItemsPerBoneMeal(0.3), 21);
  const c = createComposter();
  // Empty: even a 30 percent item always lands, rng never consulted.
  const first = composterUse(c, { id: 'wheat_seeds', count: 9 },
    () => { throw new Error('rng on first'); });
  assert.equal(first.added, true); assert.equal(c.level, 1);
  assert.deepEqual(first.consumed, { item: 1 });
  // Failed roll still consumes the item, level stays.
  const miss = composterUse(c, { id: 'wheat_seeds', count: 8 },
    () => 0.99);
  assert.equal(miss.ok, true); assert.equal(miss.added, false);
  assert.equal(c.level, 1); assert.deepEqual(miss.consumed, { item: 1 });
  const hit = composterUse(c, { id: 'carrot', count: 1 }, () => 0.64);
  assert.equal(hit.added, true); assert.equal(c.level, 2);
  assert.equal(composterSignal(c), 2);
});

test('0.32.0 composter: level 7 waits 20 ticks, collect bone meal', () => {
  const c = createComposter({ level: 6 });
  const r = composterUse(c, { id: 'cake', count: 1 }, () => 0.99);
  assert.equal(r.added, true); assert.equal(c.level, 7);
  assert.equal(c.readyIn, COMPOST_READY_TICKS);
  assert.equal(composterSignal(c), 7);
  const full = composterUse(c, { id: 'cake', count: 1 });
  assert.equal(full.reason, 'full-not-ready');
  assert.deepEqual(full.consumed, { item: 0 });
  tickComposter(c, 19); assert.equal(c.level, 7);
  tickComposter(c, 1); assert.equal(c.level, 8);
  assert.equal(composterSignal(c), 8);
  // Collecting does not consume the held item.
  const got = composterUse(c, { id: 'cake', count: 1 });
  assert.deepEqual(got.output, { id: 'bone_meal', count: 1 });
  assert.deepEqual(got.consumed, { item: 0 });
  assert.equal(c.level, 0); assert.equal(composterSignal(c), 0);
  // Refusals consume nothing.
  assert.equal(composterUse(c, null).reason, 'no-item');
  assert.equal(composterUse(c, { id: 'beef', count: 1 }).reason,
    'not-compostable');
  assert.equal(composterUse(c, { id: 'carrot', count: 0 }).reason,
    'empty-slot');
  assert.equal(c.level, 0);
});


import { createCampfire, campfireUse, tickCampfire, campfireLight,
  campfireExtinguish, campfireLightLevel, campfireSmokeHeight,
  campfirePacifiesBees, campfireBreak, campfireRecipeFor,
  CAMPFIRE_RECIPES, CAMPFIRE_COOK_TICKS } from './pawcraft.js';

test('0.33.0 campfire: 4 foods at once, 600 ticks, no fuel', () => {
  assert.equal(Object.keys(CAMPFIRE_RECIPES).length, 9);
  assert.equal(CAMPFIRE_COOK_TICKS, 600);
  assert.equal(campfireRecipeFor('raw_beef').output, 'cooked_beef');
  assert.equal(campfireRecipeFor('potato').output, 'baked_potato');
  assert.equal(campfireRecipeFor('kelp').xp, 0.1);
  for (const bad of ['bread', 'apple', 'iron_ore', 'cooked_beef',
    'rotten_flesh', 'sweet_berries'])
    assert.equal(campfireRecipeFor(bad), null, bad);
  const c = createCampfire();
  assert.equal(c.lit, true);
  for (const id of ['beef', 'chicken', 'potato', 'kelp']) {
    const r = campfireUse(c, { id, count: 3 });
    assert.equal(r.ok, true, id);
    assert.deepEqual(r.consumed, { item: 1 });
  }
  const full = campfireUse(c, { id: 'cod', count: 1 });
  assert.equal(full.reason, 'full');
  assert.deepEqual(full.consumed, { item: 0 });
  assert.equal(campfireUse(c, { id: 'bread', count: 1 }).reason,
    'not-campfire-food');
  tickCampfire(c, 599);
  assert.equal(c.slots.filter(Boolean).length, 4);
  const done = tickCampfire(c, 1);
  assert.deepEqual(done.done.map((d) => d.id),
    ['cooked_beef', 'cooked_chicken', 'baked_potato', 'dried_kelp']);
  assert.ok(Math.abs(done.xp - 1.15) < 1e-9);
  assert.equal(done.cooking, 0);
});

test('0.33.0 campfire: unlit holds food, progress runs back, light', () => {
  const c = createCampfire({ signal: true });
  assert.equal(campfireLightLevel(c), 15);
  assert.equal(campfireSmokeHeight(c), 24);
  assert.equal(campfirePacifiesBees(c, 5), true);
  assert.equal(campfirePacifiesBees(c, 6), false);
  assert.equal(campfirePacifiesBees(c, 3, true), false);
  campfireUse(c, { id: 'salmon', count: 1 });
  tickCampfire(c, 300);
  assert.equal(c.slots[0].progress, 300);
  const out = campfireExtinguish(c, { id: 'iron_shovel' });
  assert.equal(out.ok, true); assert.deepEqual(out.consumed, { item: 0 });
  assert.equal(campfireLightLevel(c), 0);
  assert.equal(campfireSmokeHeight(c), 0);
  // Unlit: progress counts back at 2 per tick, floor 0.
  tickCampfire(c, 100); assert.equal(c.slots[0].progress, 100);
  tickCampfire(c, 100); assert.equal(c.slots[0].progress, 0);
  // Food still goes on an unlit campfire, it just does not cook.
  assert.equal(campfireUse(c, { id: 'mutton', count: 1 }).ok, true);
  tickCampfire(c, 600);
  assert.equal(c.slots.filter(Boolean).length, 2);
  assert.equal(campfireLight(c, { id: 'stick' }).reason, 'cannot-light');
  const lit = campfireLight(c, { id: 'fire_charge' });
  assert.equal(lit.ok, true); assert.deepEqual(lit.consumed, { item: 1 });
  assert.equal(campfireLight(c, 'flint_and_steel').reason, 'already-lit');
  // Breaking drops the raw food plus 2 charcoal, silk touch itself.
  const broken = campfireBreak(c);
  assert.deepEqual(broken.drops, [{ id: 'salmon', count: 1 },
    { id: 'mutton', count: 1 }, { id: 'charcoal', count: 2 }]);
  const soul = createCampfire({ soul: true });
  assert.equal(campfireLightLevel(soul), 10);
  assert.equal(campfireSmokeHeight(soul), 10);
  assert.deepEqual(campfireBreak(soul, { silkTouch: true }).drops,
    [{ id: 'soul_campfire', count: 1 }]);
});


import { createCauldron, cauldronUse, cauldronCollect, cauldronDouse,
  cauldronBreak, cauldronSignal, cauldronLightLevel, cauldronWashable,
  CAULDRON_MAX_LEVEL } from './pawcraft.js';

test('0.34.0 cauldron: buckets only full, bottles one level', () => {
  assert.equal(CAULDRON_MAX_LEVEL, 3);
  const c = createCauldron();
  assert.equal(cauldronSignal(c), 0);
  assert.equal(cauldronUse(c, { id: 'bucket', count: 1 }).reason, 'empty');
  // Water bottle in: +1 level, glass bottle back.
  let r = cauldronUse(c, { id: 'water_bottle', count: 1 });
  assert.equal(r.ok, true); assert.equal(r.level, 1);
  assert.deepEqual(r.output, { id: 'glass_bottle', count: 1 });
  assert.equal(cauldronSignal(c), 1);
  // Empty bucket cannot scoop a part-full cauldron.
  r = cauldronUse(c, { id: 'bucket', count: 1 });
  assert.equal(r.reason, 'not-full');
  assert.deepEqual(r.consumed, { item: 0 }); assert.equal(c.level, 1);
  // Water bucket tops part-full water up to full, empty bucket back.
  r = cauldronUse(c, { id: 'water_bucket', count: 1 });
  assert.equal(r.ok, true); assert.equal(r.level, 3);
  assert.deepEqual(r.output, { id: 'bucket', count: 1 });
  assert.equal(cauldronUse(c, { id: 'water_bottle', count: 1 }).reason,
    'full');
  // Glass bottles take one level each: 3, 2, 1, then empty.
  for (const lvl of [2, 1, 0]) {
    r = cauldronUse(c, { id: 'glass_bottle', count: 1 });
    assert.deepEqual(r.output, { id: 'water_bottle', count: 1 });
    assert.equal(r.level, lvl);
  }
  assert.equal(c.contents, null);
  assert.equal(cauldronUse(c, { id: 'glass_bottle', count: 1 }).reason,
    'no-water');
  // Full scoop returns the filled bucket and empties it.
  cauldronUse(c, { id: 'powder_snow_bucket', count: 1 });
  assert.equal(cauldronUse(c, { id: 'water_bucket', count: 1 }).reason,
    'already-filled');
  r = cauldronUse(c, { id: 'bucket', count: 1 });
  assert.deepEqual(r.output, { id: 'powder_snow_bucket', count: 1 });
  assert.equal(c.contents, null); assert.equal(cauldronSignal(c), 0);
});

test('0.34.0 cauldron: wash dye and banner top, lava, collect, douse', () => {
  const c = createCauldron({ contents: 'water', level: 3 });
  assert.equal(cauldronWashable({ id: 'leather_boots' }), null);
  assert.equal(cauldronUse(c, { id: 'leather_boots', count: 1 }).reason,
    'not-dyed');
  assert.equal(c.level, 3);
  let r = cauldronUse(c, { id: 'leather_chestplate', count: 1,
    dyed: true, color: 123 });
  assert.equal(r.ok, true); assert.equal(r.washed, 'dye');
  assert.equal(r.level, 2); assert.deepEqual(r.consumed, { item: 0 });
  assert.equal(r.output.color, undefined);
  r = cauldronUse(c, { id: 'red_shulker_box', count: 1 });
  assert.equal(r.output.id, 'shulker_box'); assert.equal(r.level, 1);
  // Banner wash removes only the top pattern layer.
  r = cauldronUse(c, { id: 'white_banner', count: 1,
    patterns: ['stripe', 'cross'] });
  assert.equal(r.washed, 'banner-pattern');
  assert.deepEqual(r.output.patterns, ['stripe']);
  assert.equal(c.contents, null);
  assert.equal(cauldronUse(c, { id: 'white_banner', count: 1,
    patterns: [] }).reason, 'no-pattern');
  // Rain, snow and dripstone collect one level at a time.
  assert.equal(cauldronCollect(c, 'rain').level, 1);
  assert.equal(cauldronCollect(c, 'snow').reason, 'already-filled');
  assert.equal(cauldronCollect(c, 'drip_water').level, 2);
  const d = cauldronDouse(c);
  assert.equal(d.extinguished, true); assert.equal(d.level, 1);
  // Snowfall builds powder snow; dousing turns the rest to water.
  const s = createCauldron();
  cauldronCollect(s, 'snow'); cauldronCollect(s, 'snow');
  assert.equal(s.contents, 'powder_snow'); assert.equal(s.level, 2);
  const ds = cauldronDouse(s);
  assert.equal(ds.contents, 'water'); assert.equal(ds.level, 1);
  // Dripstone lava fills an empty cauldron: light 15, signal 3.
  const l = createCauldron();
  assert.equal(cauldronCollect(l, 'drip_lava').ok, true);
  assert.equal(l.level, 3); assert.equal(cauldronSignal(l), 3);
  assert.equal(cauldronLightLevel(l), 15);
  assert.equal(cauldronDouse(l).extinguished, false);
  assert.equal(cauldronUse(l, { id: 'glass_bottle', count: 1 }).reason,
    'no-water');
  r = cauldronUse(l, { id: 'bucket', count: 1 });
  assert.deepEqual(r.output, { id: 'lava_bucket', count: 1 });
  assert.equal(cauldronLightLevel(l), 0);
  assert.deepEqual(cauldronBreak(l).drops,
    [{ id: 'cauldron', count: 1 }]);
});

import { createBarrel, barrelUse, barrelClose, barrelSignal,
  barrelBreak, BARREL_SIZE, BARREL_FACINGS } from './pawcraft.js';

test('0.35.0 barrel: 27 slots, opens under a block, signal', () => {
  const b = createBarrel({ facing: 'north', name: 'Ryby' });
  assert.equal(BARREL_SIZE, 27);
  assert.equal(b.slots.length, 27); assert.equal(b.size, 27);
  assert.equal(b.facing, 'north'); assert.equal(b.open, false);
  assert.equal(createBarrel({ facing: 'sideways' }).facing, 'up');
  assert.deepEqual(BARREL_FACINGS,
    ['down', 'up', 'north', 'south', 'east', 'west']);
  assert.equal(barrelSignal(b), 0);
  // Container helpers work directly on barrel state.
  assert.equal(containerAdd(b, 'cod', 64), 0);
  assert.equal(containerCount(b, 'cod'), 64);
  // One full slot of 27: 1 + floor(14 / 27) = 1.
  assert.equal(barrelSignal(b), 1);
  // Solid block and cat above never block the lid.
  let r = barrelUse(b, { solidAbove: true, catAbove: true });
  assert.equal(r.ok, true); assert.equal(r.open, true);
  assert.equal(r.viewers, 1); assert.equal(r.blockedAbove, true);
  assert.equal(barrelUse(b).viewers, 2);
  assert.equal(barrelClose(b).open, true);
  r = barrelClose(b);
  assert.equal(r.open, false); assert.equal(r.viewers, 0);
  assert.equal(barrelClose(b).viewers, 0);
  assert.equal(barrelUse(null).reason, 'no-barrel');
  // Half full everywhere: 1 + floor(14 * 0.5) = 8.
  const half = createBarrel();
  half.slots.fill(null);
  for (let i = 0; i < 27; i++) half.slots[i] = stack('cod', 32);
  assert.equal(barrelSignal(half), 8);
  // Completely full reads 15, unstackables count as full slots.
  const full = createBarrel();
  for (let i = 0; i < 27; i++) full.slots[i] = stack('cod', 64);
  assert.equal(barrelSignal(full), 15);
  full.slots[0] = stack('diamond_sword', 1);
  assert.equal(barrelSignal(full), 15);
  // Overflow stays leftover, no double barrel pairing.
  assert.equal(containerAdd(full, 'cod', 10), 10);
  // Breaking spills contents plus the named barrel, then empties.
  barrelUse(b);
  const drops = barrelBreak(b).drops;
  assert.deepEqual(drops, [{ id: 'cod', count: 64 },
    { id: 'barrel', count: 1, name: 'Ryby' }]);
  assert.equal(containerCount(b, 'cod'), 0);
  assert.equal(b.open, false); assert.equal(barrelSignal(b), 0);
});

import { createLectern, lecternUse, lecternTurnPage, tickLectern,
  lecternTake, lecternBreak, lecternSignal, LECTERN_BOOKS,
  LECTERN_MAX_PAGES, LECTERN_MAX_PAGE_CHARS, LECTERN_MAX_BOOK_CHARS,
  LECTERN_FACINGS } from './pawcraft.js';

test('0.36.0 lectern: place, read, page pulse, signal, take', () => {
  const l = createLectern({ facing: 'east' });
  assert.equal(l.facing, 'east'); assert.equal(lecternSignal(l), 0);
  assert.equal(createLectern({ facing: 'up' }).facing, 'north');
  assert.deepEqual(LECTERN_FACINGS, ['north', 'south', 'east', 'west']);
  assert.deepEqual(LECTERN_BOOKS, ['writable_book', 'written_book']);
  // Plain and enchanted books are refused, nothing consumed.
  for (const id of ['book', 'enchanted_book', 'paper'])
    assert.equal(lecternUse(l, { id, count: 1 }).reason,
      'cannot-hold');
  assert.equal(lecternUse(l).reason, 'no-book');
  assert.equal(lecternTurnPage(l, 2).reason, 'no-book');
  // A 15 page written book: signal steps exactly 1 per page.
  const pages = Array.from({ length: 15 }, (_, i) => 'p' + (i + 1));
  let r = lecternUse(l, { id: 'written_book', count: 1,
    title: 'Paw', author: 'cwel', pages });
  assert.equal(r.ok, true); assert.equal(r.placed, true);
  assert.deepEqual(r.consumed, { item: 1 });
  assert.equal(r.page, 1); assert.equal(r.signal, 1);
  // Using an occupied lectern reads the open page.
  r = lecternUse(l);
  assert.equal(r.reading, true); assert.equal(r.text, 'p1');
  // Turning emits a 1 tick full pulse and moves the signal.
  r = lecternTurnPage(l, { delta: 7 });
  assert.equal(r.turned, true); assert.equal(r.page, 8);
  assert.equal(r.signal, 8); assert.equal(r.pulse, 15);
  assert.equal(l.powered, true);
  assert.equal(tickLectern(l).powered, false);
  // Same page: no turn, no pulse. Past the end clamps to last.
  r = lecternTurnPage(l, 8);
  assert.equal(r.turned, false); assert.equal(r.pulse, 0);
  r = lecternTurnPage(l, 99);
  assert.equal(r.page, 15); assert.equal(r.signal, 15);
  assert.equal(lecternTurnPage(l, -3).page, 1);
  assert.equal(lecternSignal(l), 1);
  // Taking returns the book untouched and empties the lectern.
  r = lecternTake(l);
  assert.equal(r.output.title, 'Paw');
  assert.equal(r.output.pages.length, 15);
  assert.equal(lecternSignal(l), 0); assert.equal(l.page, 0);
  assert.equal(lecternTake(l).reason, 'no-book');
});

test('0.36.0 lectern: one page is 15, page cap, break drops', () => {
  // One page book reads maximum, two pages read 1 then 15.
  const one = createLectern({ book: { id: 'writable_book',
    count: 1, pages: ['hi'] } });
  assert.equal(lecternSignal(one), 15);
  const two = createLectern({ book: { id: 'written_book',
    count: 1, pageCount: 2 } });
  assert.equal(lecternSignal(two), 1);
  assert.equal(lecternTurnPage(two, 2).signal, 15);
  // Java cap: at most 100 pages are kept.
  assert.equal(LECTERN_MAX_PAGES, 100);
  const big = createLectern();
  lecternUse(big, { id: 'written_book', count: 1,
    pages: Array.from({ length: 140 }, () => 'x') });
  assert.equal(big.book.pages.length, 100);
  assert.equal(lecternTurnPage(big, 100).signal, 15);
  // Breaking drops the book first, then the lectern, then empties.
  assert.deepEqual(lecternBreak(big).drops.map((d) => d.id),
    ['written_book', 'lectern']);
  assert.equal(big.book, null); assert.equal(lecternSignal(big), 0);
  assert.deepEqual(lecternBreak(createLectern()).drops,
    [{ id: 'lectern', count: 1 }]);
  assert.equal(lecternUse(null, { id: 'written_book' }).reason,
    'no-lectern');
});

test('lectern book input is bounded and accepts only textual pages', () => {
  assert.equal(LECTERN_MAX_PAGE_CHARS, 1024);
  assert.equal(LECTERN_MAX_BOOK_CHARS, 102400);
  const l = createLectern();
  assert.equal(lecternUse(l, { id: {}, count: 1 }).reason, 'cannot-hold');
  assert.equal(lecternUse(l, { id: 'written_book', count: 1,
    pageCount: -10 }).book.pages.length, 1);
  lecternTake(l);
  assert.equal(lecternUse(l, { id: 'written_book', count: 1,
    pageCount: 1e100 }).book.pages.length, LECTERN_MAX_PAGES);
  lecternTake(l);
  const pages = [new String('object payload'), 'x'.repeat(2048),
    ...Array.from({ length: 98 }, () => 'y'.repeat(1024))];
  const result = lecternUse(l, { id: 'written_book', count: 1, pages });
  assert.equal(result.book.pages.length, LECTERN_MAX_PAGES);
  assert.equal(result.book.pages[0], '');
  assert.equal(result.book.pages[1].length, LECTERN_MAX_PAGE_CHARS);
  assert.equal(result.book.pages.reduce((n, page) => n + page.length, 0),
    LECTERN_MAX_BOOK_CHARS - LECTERN_MAX_PAGE_CHARS);
  assert.equal(result.book.pages[2].length, LECTERN_MAX_PAGE_CHARS);
});

import { createNoteBlock, noteBlockUse, noteBlockPlay,
  noteBlockPower, noteBlockBreak, noteBlockInstrument,
  noteBlockPitch, NOTE_BLOCK_MAX, NOTE_NAMES } from './pawcraft.js';
test('0.37.0 note block: tune wraps, pitch, instruments', () => {
  assert.equal(NOTE_BLOCK_MAX, 24);
  assert.equal(NOTE_NAMES.length, 25);
  assert.equal(NOTE_NAMES[0], 'F#3');
  assert.equal(NOTE_NAMES[24], 'F#5');
  assert.equal(noteBlockPitch(12), 1);
  assert.equal(noteBlockPitch(24), 2);
  assert.equal(noteBlockPitch(0), 0.5);
  const n = createNoteBlock({ below: 'oak_planks' });
  let r = noteBlockUse(n);
  assert.equal(r.note, 1); assert.equal(r.name, 'G3');
  assert.equal(r.instrument, 'bass'); assert.equal(r.played, true);
  // Tuning past the top wraps 24 back to 0.
  const top = createNoteBlock({ note: 24 });
  r = noteBlockUse(top);
  assert.equal(r.note, 0); assert.equal(r.name, 'F#3');
  // Instrument comes from the block below, harp by default.
  assert.equal(noteBlockInstrument('sand'), 'snare');
  assert.equal(noteBlockInstrument('white_concrete_powder'), 'snare');
  assert.equal(noteBlockInstrument('glass'), 'hat');
  assert.equal(noteBlockInstrument('stone'), 'bass_drum');
  assert.equal(noteBlockInstrument('gold_block'), 'bell');
  assert.equal(noteBlockInstrument('clay'), 'flute');
  assert.equal(noteBlockInstrument('packed_ice'), 'chime');
  assert.equal(noteBlockInstrument('red_wool'), 'guitar');
  assert.equal(noteBlockInstrument('bone_block'), 'xylophone');
  assert.equal(noteBlockInstrument('iron_block'), 'iron_xylophone');
  assert.equal(noteBlockInstrument('soul_sand'), 'cow_bell');
  assert.equal(noteBlockInstrument('pumpkin'), 'didgeridoo');
  assert.equal(noteBlockInstrument('emerald_block'), 'bit');
  assert.equal(noteBlockInstrument('hay_block'), 'banjo');
  assert.equal(noteBlockInstrument('glowstone'), 'pling');
  assert.equal(noteBlockInstrument('dirt'), 'harp');
  assert.equal(noteBlockInstrument(null), 'harp');
});
test('0.37.0 note block: play, redstone edge, blocked, break', () => {
  const n = createNoteBlock({ note: 12, below: 'dirt' });
  // Attack plays without tuning.
  let r = noteBlockPlay(n);
  assert.equal(r.played, true); assert.equal(r.note, 12);
  assert.equal(r.name, 'F#4'); assert.equal(n.plays, 1);
  // Redstone rising edge plays once, held power never retriggers.
  r = noteBlockPower(n, true);
  assert.equal(r.played, true); assert.equal(n.plays, 2);
  r = noteBlockPower(n, true);
  assert.equal(r.played, false);
  assert.equal(r.reason, 'already-powered');
  r = noteBlockPower(n, false);
  assert.equal(r.played, false); assert.equal(r.reason, 'falling-edge');
  r = noteBlockPower(n, true);
  assert.equal(r.played, true); assert.equal(n.plays, 3);
  // A block above silences play but tuning still happens.
  const m = createNoteBlock({ note: 5, blockedAbove: true });
  r = noteBlockUse(m);
  assert.equal(r.note, 6); assert.equal(r.played, false);
  assert.equal(r.reason, 'blocked-above'); assert.equal(m.plays, 0);
  r = noteBlockPlay(m, { blockedAbove: false });
  assert.equal(r.played, true); assert.equal(m.plays, 1);
  assert.deepEqual(noteBlockBreak(m).drops,
    [{ id: 'note_block', count: 1 }]);
  assert.equal(noteBlockUse(null).reason, 'no-note-block');
  assert.equal(noteBlockPower(null, true).reason, 'no-note-block');
});

import { createJukebox, jukeboxUse, tickJukebox, jukeboxSignal,
  jukeboxBreak, jukeboxDiscInfo, JUKEBOX_DISCS } from './pawcraft.js';
test('0.38.0 jukebox: insert, signal, eject, refuse non-disc', () => {
  const j = createJukebox();
  assert.equal(jukeboxSignal(j), 0);
  let r = jukeboxUse(j, { id: 'diamond', count: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'not-a-disc');
  r = jukeboxUse(j, { id: 'music_disc_cat', count: 1 });
  assert.equal(r.ok, true); assert.equal(r.playing, true);
  assert.equal(r.signal, 2); assert.equal(r.consumed, 1);
  assert.equal(j.plays, 1);
  // Comparator strength is per disc, 1 to 15.
  assert.equal(jukeboxDiscInfo('music_disc_13').signal, 1);
  assert.equal(jukeboxDiscInfo('music_disc_wait').signal, 12);
  assert.equal(jukeboxDiscInfo('music_disc_pigstep').signal, 13);
  assert.equal(jukeboxDiscInfo('music_disc_otherside').signal, 14);
  assert.equal(jukeboxDiscInfo('music_disc_5').signal, 15);
  assert.equal(Object.keys(JUKEBOX_DISCS).length, 19);
  // Using an occupied jukebox ejects and stops.
  r = jukeboxUse(j, { id: 'music_disc_13', count: 1 });
  assert.equal(r.ejected, true);
  assert.deepEqual(r.output, { id: 'music_disc_cat', count: 1 });
  assert.equal(r.playing, false); assert.equal(r.signal, 0);
  assert.equal(jukeboxUse(null, 'music_disc_cat').reason,
    'no-jukebox');
});
test('0.38.0 jukebox: playback ticks, end stops, break drops', () => {
  const j = createJukebox();
  jukeboxUse(j, 'music_disc_mellohi'); // 96 s = 1920 ticks
  let r = tickJukebox(j, 1919);
  assert.equal(r.playing, true); assert.equal(r.ticksPlayed, 1919);
  r = tickJukebox(j, 50);
  assert.equal(r.playing, false); assert.equal(r.ticksPlayed, 1920);
  assert.equal(r.disc.id, 'music_disc_mellohi');
  assert.deepEqual(jukeboxBreak(j).drops,
    [{ id: 'music_disc_mellohi', count: 1 },
     { id: 'jukebox', count: 1 }]);
  assert.deepEqual(jukeboxBreak(createJukebox()).drops,
    [{ id: 'jukebox', count: 1 }]);
  assert.equal(tickJukebox(null).reason, 'no-jukebox');
});

import { createRespawnAnchor, respawnAnchorUse,
  respawnAnchorRespawn, respawnAnchorLight, respawnAnchorSignal,
  respawnAnchorBreak, RESPAWN_ANCHOR_MAX_CHARGES,
  RESPAWN_ANCHOR_EXPLOSION_POWER } from './pawcraft.js';
test('0.39.0 respawn anchor: charge, light, signal, set spawn', () => {
  const a = createRespawnAnchor();
  assert.equal(RESPAWN_ANCHOR_MAX_CHARGES, 4);
  assert.equal(respawnAnchorLight(a), 0);
  assert.equal(respawnAnchorSignal(a), 0);
  // Empty anchor does nothing, dust does not charge.
  let r = respawnAnchorUse(a);
  assert.equal(r.ok, false); assert.equal(r.reason, 'no-charge');
  r = respawnAnchorUse(a, { id: 'glowstone_dust', count: 1 });
  assert.equal(r.ok, false); assert.equal(a.charges, 0);
  // Glowstone charges in any dimension, 1 per block.
  const seen = [];
  for (let i = 0; i < 4; i++) {
    r = respawnAnchorUse(a, { id: 'glowstone', count: 1 },
      { dimension: 'overworld' });
    assert.equal(r.ok, true); assert.equal(r.charged, true);
    assert.equal(r.consumed, 1); assert.equal(r.explodes, false);
    seen.push([r.light, r.signal]);
  }
  assert.deepEqual(seen, [[3, 3], [7, 7], [11, 11], [15, 15]]);
  // Full anchor with glowstone falls through to plain use.
  const player = {};
  r = respawnAnchorUse(a, 'glowstone',
    { dimension: 'nether', player, pos: { x: 1, y: 64, z: -2 } });
  assert.equal(r.ok, true); assert.equal(r.spawnSet, true);
  assert.equal(r.consumed, 0); assert.equal(r.charges, 4);
  assert.deepEqual(player.spawn,
    { x: 1, y: 64, z: -2, dimension: 'nether', anchor: true });
  assert.equal(respawnAnchorUse(null).reason, 'no-respawn-anchor');
});
test('0.39.0 respawn anchor: respawn spends, wrong dim explodes', () => {
  const a = createRespawnAnchor({ charges: 2 });
  let r = respawnAnchorRespawn(a, { obstructed: true });
  assert.equal(r.ok, false); assert.equal(r.reason, 'obstructed');
  assert.equal(a.charges, 2);
  r = respawnAnchorRespawn(a);
  assert.equal(r.ok, true); assert.equal(r.charges, 1);
  assert.equal(a.respawns, 1);
  r = respawnAnchorRespawn(a);
  assert.equal(r.charges, 0);
  r = respawnAnchorRespawn(a);
  assert.equal(r.ok, false); assert.equal(r.reason, 'no-charge');
  // Empty anchor is safe outside the Nether, charged explodes.
  const b = createRespawnAnchor();
  r = respawnAnchorUse(b, null, { dimension: 'overworld' });
  assert.equal(r.explodes, false); assert.equal(b.destroyed, false);
  respawnAnchorUse(b, 'glowstone', { dimension: 'overworld' });
  r = respawnAnchorUse(b, null, { dimension: 'the_end' });
  assert.equal(r.ok, false); assert.equal(r.explodes, true);
  assert.equal(r.power, RESPAWN_ANCHOR_EXPLOSION_POWER);
  assert.equal(r.power, 5); assert.equal(r.setsFire, true);
  assert.equal(b.destroyed, true); assert.equal(r.charges, 0);
  assert.deepEqual(respawnAnchorBreak(b).drops, []);
  // Mining a live anchor drops it with charges reset.
  const c = createRespawnAnchor({ charges: 9 });
  assert.equal(c.charges, 4);
  assert.deepEqual(respawnAnchorBreak(c).drops,
    [{ id: 'respawn_anchor', count: 1 }]);
  assert.equal(c.charges, 0);
});

import { createBell, bellUse, bellPower, bellClaim, bellBreak,
  bellSupportLost, BELL_ATTACHMENTS, BELL_GLOW_TICKS,
  BELL_VIBRATION_FREQUENCY } from './pawcraft.js';
test('0.40.0 bell: hand, frame, villager, redstone edge', () => {
  const b = createBell({ attachment: 'double_wall',
    facing: 'east' });
  assert.deepEqual(BELL_ATTACHMENTS,
    ['floor', 'ceiling', 'single_wall', 'double_wall']);
  assert.equal(b.attachment, 'double_wall');
  assert.equal(createBell({ attachment: 'x' }).attachment,
    'floor');
  // Frame and wrong angle do not ring.
  let r = bellUse(b, { hit: 'frame' });
  assert.equal(r.ok, false); assert.equal(r.reason, 'wrong-angle');
  assert.equal(b.rings, 0);
  // Villagers within 32 wake and run to beds, farther do not.
  const near = { kind: 'villager', distance: 32,
    sleeping: true };
  const far = { kind: 'villager', distance: 33,
    sleeping: true };
  r = bellUse(b, { hit: 'bell', entities: [near, far] });
  assert.equal(r.rang, true); assert.equal(b.rings, 1);
  assert.equal(r.vibration, BELL_VIBRATION_FREQUENCY);
  assert.equal(r.vibration, 11);
  assert.deepEqual(r.alerted, [near]);
  assert.deepEqual(r.woken, [near]);
  assert.equal(near.sleeping, false);
  assert.equal(near.target, 'bed'); assert.equal(near.bedRadius, 32);
  assert.equal(far.sleeping, true); assert.equal(far.alerted,
    undefined);
  // Projectile rings, villager needs claimed and 2+ blocks.
  assert.equal(bellUse(b, { via: 'projectile' }).rang, true);
  assert.equal(bellUse(b, { via: 'villager', distance: 5 })
    .reason, 'unclaimed');
  assert.equal(bellClaim(b, { distance: 7, path: true }).reason,
    'too-far');
  assert.equal(bellClaim(b, { distance: 6, path: false }).reason,
    'no-path');
  assert.equal(bellClaim(b, { distance: 6, path: true,
    baby: true }).reason, 'baby');
  r = bellClaim(b, { distance: 6, path: true });
  assert.equal(r.ok, true); assert.equal(r.gatheringSite, true);
  assert.equal(bellUse(b, { via: 'villager', distance: 1 })
    .reason, 'too-close');
  assert.equal(bellUse(b, { via: 'villager', distance: 2 })
    .rang, true);
  // Redstone rings once on the rising edge only.
  const before = b.rings;
  r = bellPower(b, true);
  assert.equal(r.rang, true); assert.equal(r.observerPulse, true);
  r = bellPower(b, true);
  assert.equal(r.rang, false); assert.equal(r.observerPulse,
    false);
  r = bellPower(b, false);
  assert.equal(r.rang, false); assert.equal(r.observerPulse,
    true);
  assert.equal(b.rings, before + 1);
  assert.equal(bellUse(null).reason, 'no-bell');
});
test('0.40.0 bell: raid glow 32 trigger, 48 reach, support drop',
  () => {
  const b = createBell();
  const near = { kind: 'pillager', distance: 32 };
  const mid = { kind: 'witch', distance: 48 };
  const far = { kind: 'ravager', distance: 49 };
  const cow = { kind: 'cow', distance: 10 };
  let r = bellUse(b, { entities: [near, mid, far, cow] });
  assert.deepEqual(r.glowing, [near, mid]);
  assert.equal(r.glowTicks, 60);
  assert.equal(BELL_GLOW_TICKS, 60);
  assert.equal(mid.glowingTicks, 60);
  assert.equal(far.glowingTicks, undefined);
  // No raid mob inside 32 means nobody glows, even inside 48.
  const lone = { kind: 'evoker', distance: 40 };
  r = bellUse(b, { entities: [lone] });
  assert.deepEqual(r.glowing, []);
  assert.equal(lone.glowingTicks, undefined);
  // Positions work too, spherical distance.
  const pos = { kind: 'vindicator', pos: { x: 0, y: 32, z: 0 } };
  r = bellUse(b, { entities: [pos] });
  assert.deepEqual(r.glowing, [pos]);
  // Support loss and mining both drop the bell, once.
  const c = createBell({ claimed: true });
  r = bellSupportLost(c, 'trapdoor-opened');
  assert.deepEqual(r.drops, [{ id: 'bell', count: 1 }]);
  assert.equal(r.cause, 'trapdoor-opened');
  assert.equal(c.claimed, false); assert.equal(c.broken, true);
  assert.deepEqual(bellBreak(c).drops, []);
  assert.equal(bellUse(c).reason, 'no-bell');
  assert.deepEqual(bellBreak(createBell()).drops,
    [{ id: 'bell', count: 1 }]);
});

import { createBeehive, beehiveSignal, beehiveAddHoney,
  beehiveAddBee, beehiveUse, beehiveBreak, BEEHIVE_MAX_HONEY,
  BEEHIVE_MAX_BEES, BEE_STING_POISON_TICKS } from './pawcraft.js';
test('0.41.0 beehive: honey level, harvest, campfire calm', () => {
  const h = createBeehive({ kind: 'bee_nest', bees: 3 });
  assert.equal(h.kind, 'bee_nest');
  assert.equal(createBeehive({ kind: 'x' }).kind, 'beehive');
  assert.equal(createBeehive({ honey: 9, bees: 9 }).honey, 5);
  assert.equal(createBeehive({ honey: 9, bees: 9 }).bees, 3);
  assert.equal(BEEHIVE_MAX_HONEY, 5);
  assert.equal(BEEHIVE_MAX_BEES, 3);
  // Nectar trips add 1, 1 percent add 2, capped at 5.
  let r = beehiveAddHoney(h, { roll: 0.5 });
  assert.equal(r.gained, 1); assert.equal(h.honey, 1);
  r = beehiveAddHoney(h, { roll: 0.005 });
  assert.equal(r.gained, 2); assert.equal(h.honey, 3);
  beehiveAddHoney(h, { roll: 0.5 });
  r = beehiveAddHoney(h, { roll: 0.005 });
  assert.equal(r.gained, 1); assert.equal(h.honey, 5);
  assert.equal(r.full, true);
  assert.equal(beehiveSignal(h), 5);
  // Wrong item refuses and keeps the honey.
  r = beehiveUse(h, 'stick');
  assert.equal(r.ok, false); assert.equal(r.reason, 'wrong-item');
  assert.equal(h.honey, 5);
  // Shears over a lit campfire 5 below: 3 honeycomb, calm bees.
  const near = { kind: 'bee' };
  r = beehiveUse(h, { id: 'shears' },
    { campfireLit: true, campfireDistance: 5,
      nearby: [near] });
  assert.equal(r.harvested, true);
  assert.deepEqual(r.drops, [{ id: 'honeycomb', count: 3 }]);
  assert.equal(r.shearsDamage, 1);
  assert.equal(r.angered, false); assert.equal(r.angeredBees, 0);
  assert.equal(near.angry, undefined);
  assert.equal(h.honey, 0); assert.equal(beehiveSignal(h), 0);
  // Not full refuses bottle and shears alike.
  assert.equal(beehiveUse(h, 'glass_bottle').reason, 'not-full');
  assert.equal(beehiveUse(h, 'shears').reason, 'not-full');
  // Bottle by hand with no smoke angers inside plus nearby.
  h.honey = 5;
  r = beehiveUse(h, 'glass_bottle', { nearby: [near] });
  assert.deepEqual(r.output, { id: 'honey_bottle', count: 1 });
  assert.equal(r.intoDispenser, false);
  assert.equal(r.angered, true);
  assert.equal(r.angeredBees, 4);
  assert.equal(near.angry, true);
  assert.equal(BEE_STING_POISON_TICKS.normal, 200);
  assert.equal(BEE_STING_POISON_TICKS.hard, 360);
  // Obstructed or too far campfire does not calm.
  h.honey = 5;
  r = beehiveUse(h, 'shears', { campfireLit: true,
    campfireDistance: 3, obstructed: true });
  assert.equal(r.angered, true);
  h.honey = 5;
  r = beehiveUse(h, 'shears', { campfireLit: true,
    campfireDistance: 6 });
  assert.equal(r.angered, true);
  // Dispenser harvest never angers; bottle stays inside it,
  // honeycomb still drops.
  h.honey = 5;
  r = beehiveUse(h, 'glass_bottle', { via: 'dispenser' });
  assert.equal(r.angered, false);
  assert.equal(r.intoDispenser, true);
  assert.deepEqual(r.drops, []);
  h.honey = 5;
  r = beehiveUse(h, 'shears', { via: 'dispenser' });
  assert.equal(r.angered, false);
  assert.deepEqual(r.drops, [{ id: 'honeycomb', count: 3 }]);
  assert.equal(h.harvests, 6);
});
test('0.41.0 beehive: break, silk touch, bee cap', () => {
  // Bee cap 3.
  const h = createBeehive({ bees: 2 });
  assert.equal(beehiveAddBee(h).ok, true);
  assert.equal(beehiveAddBee(h).reason, 'full');
  assert.equal(h.bees, 3);
  // Nest without Silk Touch: no drop, swarm even over smoke.
  const nest = createBeehive({ kind: 'bee_nest', honey: 5,
    bees: 2 });
  let r = beehiveBreak(nest, { campfireLit: true,
    campfireDistance: 2 });
  assert.deepEqual(r.drops, []);
  assert.equal(r.angered, true); assert.equal(r.angeredBees, 2);
  assert.equal(nest.broken, true); assert.equal(nest.bees, 0);
  assert.equal(beehiveUse(nest, 'shears').reason, 'no-hive');
  assert.equal(beehiveSignal(nest), 0);
  assert.deepEqual(beehiveBreak(nest).drops, []);
  // Crafted beehive drops itself; smoke keeps its bees calm,
  // no smoke angers them.
  const calm = createBeehive({ honey: 5, bees: 3 });
  r = beehiveBreak(calm, { campfireLit: true,
    campfireDistance: 5 });
  assert.deepEqual(r.drops, [{ id: 'beehive', count: 1 }]);
  assert.equal(r.angered, false);
  const mad = createBeehive({ honey: 5, bees: 3 });
  r = beehiveBreak(mad);
  assert.deepEqual(r.drops, [{ id: 'beehive', count: 1 }]);
  assert.equal(r.angered, true); assert.equal(r.angeredBees, 3);
  // Silk Touch keeps bees inside the dropped nest, no anger.
  const silk = createBeehive({ kind: 'bee_nest', honey: 4,
    bees: 3 });
  r = beehiveBreak(silk, { silkTouch: true });
  assert.deepEqual(r.drops, [{ id: 'bee_nest', count: 1 }]);
  assert.equal(r.beesInside, 3);
  assert.equal(r.angered, false);
  assert.equal(silk.bees, 3); assert.equal(silk.honey, 4);
  assert.equal(beehiveAddHoney(null).reason, 'no-hive');
  assert.equal(beehiveAddBee(null).reason, 'no-hive');
});

import { createFletchingTable, fletchingTableUse,
  fletchingTableClaim, fletchingTableBreak,
  FLETCHING_RECIPE, FLETCHING_FUEL_SECONDS,
  FLETCHING_HARDNESS } from './pawcraft.js';
test('0.42.0 fletching table: no GUI, fletcher job site', () => {
  const t = createFletchingTable();
  assert.equal(FLETCHING_HARDNESS, 2.5);
  assert.deepEqual(FLETCHING_RECIPE, { flint: 2, planks: 4 });
  // Right-click honestly does nothing, any item, none consumed.
  let r = fletchingTableUse(t, { id: 'arrow', count: 64 });
  assert.equal(r.ok, true); assert.equal(r.reason, 'no-function');
  assert.equal(r.gui, null); assert.equal(r.consumed, 0);
  assert.equal(r.output, null);
  r = fletchingTableUse(t);
  assert.equal(r.uses, 2); assert.equal(r.item, null);
  // Unemployed adult with a path becomes a fletcher with offers.
  const v = createVillager({ profession: 'none' });
  r = fletchingTableClaim(t, v, { path: true });
  assert.equal(r.ok, true); assert.equal(r.profession, 'fletcher');
  assert.equal(v.profession, 'fletcher');
  assert.equal(v.workstation, 'fletching_table');
  assert.ok(v.offers.length > 0);
  assert.equal(r.claimedBy, v.id);
  // A second villager cannot take a claimed table.
  const w = createVillager({ profession: 'none' });
  assert.equal(fletchingTableClaim(t, w).reason, 'claimed');
  assert.equal(w.profession, 'none');
  // Fuel: 15 s, smelts 1.5 items.
  assert.equal(FLETCHING_FUEL_SECONDS, 15);
  assert.equal(fuelSeconds('fletching_table'), 15);
});
test('0.42.0 fletching table: claim refusals and break', () => {
  const t = createFletchingTable();
  const baby = createVillager({ profession: 'none', baby: true });
  assert.equal(fletchingTableClaim(t, baby).reason, 'baby');
  const nitwit = createVillager({ profession: 'nitwit' });
  assert.equal(fletchingTableClaim(t, nitwit).reason, 'nitwit');
  const farmer = createVillager({ profession: 'farmer' });
  assert.equal(fletchingTableClaim(t, farmer).reason, 'employed');
  const lost = createVillager({ profession: 'none' });
  assert.equal(fletchingTableClaim(t, lost,
    { path: false }).reason, 'no-path');
  assert.equal(lost.profession, 'none');
  assert.equal(fletchingTableClaim(t, null).reason, 'no-villager');
  assert.equal(fletchingTableClaim(null, lost).reason, 'no-table');
  // Break by hand drops itself; untraded fletcher loses the job.
  const v = createVillager({ profession: 'none' });
  fletchingTableClaim(t, v);
  let r = fletchingTableBreak(t, { tool: 'hand' });
  assert.deepEqual(r.drops, [{ id: 'fletching_table', count: 1 }]);
  assert.equal(r.unclaimed, true);
  assert.equal(r.lostProfession, true);
  assert.equal(v.profession, 'none'); assert.equal(v.workstation, null);
  assert.deepEqual(v.offers, []);
  assert.equal(fletchingTableUse(t, 'flint').reason, 'no-table');
  assert.deepEqual(fletchingTableBreak(t).drops, []);
  // Traded fletcher keeps the locked profession, loses the site.
  const t2 = createFletchingTable();
  const pro = createVillager({ profession: 'none' });
  fletchingTableClaim(t2, pro); pro.traded = true;
  r = fletchingTableBreak(t2, { tool: 'iron_axe' });
  assert.equal(r.lostProfession, false);
  assert.equal(pro.profession, 'fletcher');
  assert.equal(pro.workstation, null);
  assert.equal(fletchingTableClaim(createFletchingTable(), pro)
    .reason, 'traded');
});

import { createBlastFurnace, blastFurnaceUse, tickBlastFurnace,
  blastFurnaceClaim, blastFurnaceBreak, blastFurnaceTakeOutput,
  blastFurnaceRecipeFor, blastFurnaceLight, BLAST_RECIPES,
  BLAST_RECIPE, BLAST_COOK_SECONDS, BLAST_HARDNESS }
  from './pawcraft.js';
test('0.43.0 blast furnace: 2x metal only, same fuel per item', () => {
  const b = createBlastFurnace();
  assert.equal(BLAST_HARDNESS, 3.5);
  assert.equal(BLAST_COOK_SECONDS, 5);
  assert.deepEqual(BLAST_RECIPE,
    { iron_ingot: 5, furnace: 1, smooth_stone: 3 });
  assert.ok(BLAST_RECIPES.length >= 50);
  assert.equal(blastFurnaceRecipeFor('ancient_debris')
    .output.id, 'netherite_scrap');
  assert.equal(blastFurnaceRecipeFor('iron_chestplate')
    .output.id, 'iron_nugget');
  assert.equal(blastFurnaceRecipeFor('beef'), null);
  // Use slots input and fuel, refuses food and sand untouched.
  let r = blastFurnaceUse(b, { id: 'raw_iron', count: 8 });
  assert.equal(r.slot, 'input'); assert.equal(r.consumed, 8);
  r = blastFurnaceUse(b, { id: 'coal', count: 1 });
  assert.equal(r.slot, 'fuel'); assert.equal(r.consumed, 1);
  r = blastFurnaceUse(b, { id: 'beef', count: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'not-smeltable');
  assert.equal(r.consumed, 0);
  assert.equal(blastFurnaceUse(b, 'sand').reason, 'not-smeltable');
  assert.equal(blastFurnaceUse(b).gui, 'blast_furnace');
  // One coal: 8 items in 40 s, lit light 13 while burning.
  r = tickBlastFurnace(b, 5);
  assert.equal(r.smelted, 1); assert.equal(r.burning, true);
  assert.equal(blastFurnaceLight(b), 13);
  assert.deepEqual(b.output, { id: 'iron_ingot', count: 1 });
  r = tickBlastFurnace(b, 35);
  assert.equal(r.smelted, 7); assert.equal(r.burning, false);
  assert.equal(b.output.count, 8); assert.equal(b.input, null);
  assert.equal(blastFurnaceLight(b), 0);
  // Stored XP 8 x 0.7 = 5.6, floored on take, fraction stays.
  const take = blastFurnaceTakeOutput(b);
  assert.deepEqual(take.output, { id: 'iron_ingot', count: 8 });
  assert.equal(take.xp, 5);
  assert.ok(Math.abs(b.storedXp - 0.6) < 1e-9);
});
test('0.43.0 blast furnace: claim refusals and break', () => {
  const b = createBlastFurnace();
  const baby = createVillager({ profession: 'none', baby: true });
  assert.equal(blastFurnaceClaim(b, baby).reason, 'baby');
  const nitwit = createVillager({ profession: 'nitwit' });
  assert.equal(blastFurnaceClaim(b, nitwit).reason, 'nitwit');
  const farmer = createVillager({ profession: 'farmer' });
  assert.equal(blastFurnaceClaim(b, farmer).reason, 'employed');
  const lost = createVillager({ profession: 'none' });
  assert.equal(blastFurnaceClaim(b, lost,
    { path: false }).reason, 'no-path');
  assert.equal(blastFurnaceClaim(b, null).reason, 'no-villager');
  assert.equal(blastFurnaceClaim(null, lost).reason, 'no-furnace');
  const v = createVillager({ profession: 'none' });
  const r = blastFurnaceClaim(b, v, { path: true });
  assert.equal(r.ok, true); assert.equal(r.profession, 'armorer');
  assert.equal(v.workstation, 'blast_furnace');
  assert.ok(v.offers.length > 0);
  const w = createVillager({ profession: 'none' });
  assert.equal(blastFurnaceClaim(b, w).reason, 'claimed');
  // Hand break: no block drop, contents spill, job lost.
  blastFurnaceUse(b, { id: 'raw_gold', count: 2 });
  blastFurnaceUse(b, { id: 'coal', count: 1 });
  let br = blastFurnaceBreak(b, { tool: 'hand' });
  assert.deepEqual(br.drops, [{ id: 'raw_gold', count: 2 },
    { id: 'coal', count: 1 }]);
  assert.equal(br.unclaimed, true);
  assert.equal(br.lostProfession, true);
  assert.equal(v.profession, 'none'); assert.equal(v.workstation, null);
  assert.equal(blastFurnaceUse(b, 'raw_iron').reason, 'no-furnace');
  assert.deepEqual(blastFurnaceBreak(b).drops, []);
  // Pickaxe break drops itself; traded armorer keeps profession.
  const b2 = createBlastFurnace();
  const pro = createVillager({ profession: 'none' });
  blastFurnaceClaim(b2, pro); pro.traded = true;
  br = blastFurnaceBreak(b2, { tool: 'stone_pickaxe' });
  assert.deepEqual(br.drops, [{ id: 'blast_furnace', count: 1 }]);
  assert.equal(br.lostProfession, false);
  assert.equal(pro.profession, 'armorer');
  assert.equal(pro.workstation, null);
  assert.equal(blastFurnaceClaim(createBlastFurnace(), pro)
    .reason, 'traded');
});

import { createSmoker, smokerUse, tickSmoker,
  smokerClaim, smokerBreak, smokerTakeOutput,
  smokerRecipeFor, smokerLight, SMOKER_RECIPES,
  SMOKER_RECIPE, SMOKER_COOK_SECONDS, SMOKER_HARDNESS }
  from './pawcraft.js';
test('0.44.0 smoker: 2x food only, same fuel per item', () => {
  const s = createSmoker();
  assert.equal(SMOKER_HARDNESS, 3.5);
  assert.equal(SMOKER_COOK_SECONDS, 5);
  assert.deepEqual(SMOKER_RECIPE, { log: 4, furnace: 1 });
  assert.equal(SMOKER_RECIPES.length, 9);
  assert.equal(smokerRecipeFor('beef').output.id, 'cooked_beef');
  assert.equal(smokerRecipeFor('kelp').output.id, 'dried_kelp');
  assert.equal(smokerRecipeFor('kelp').xp, 0.1);
  assert.equal(smokerRecipeFor('raw_iron'), null);
  // Use slots input and fuel, refuses ore and sand untouched.
  let r = smokerUse(s, { id: 'beef', count: 8 });
  assert.equal(r.slot, 'input'); assert.equal(r.consumed, 8);
  r = smokerUse(s, { id: 'coal', count: 1 });
  assert.equal(r.slot, 'fuel'); assert.equal(r.consumed, 1);
  r = smokerUse(s, { id: 'raw_iron', count: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'not-food');
  assert.equal(r.consumed, 0);
  assert.equal(smokerUse(s, 'sand').reason, 'not-food');
  assert.equal(smokerUse(s).gui, 'smoker');
  // One coal: 8 items in 40 s, lit light 13 while burning.
  r = tickSmoker(s, 5);
  assert.equal(r.smelted, 1); assert.equal(r.burning, true);
  assert.equal(smokerLight(s), 13);
  assert.deepEqual(s.output, { id: 'cooked_beef', count: 1 });
  r = tickSmoker(s, 35);
  assert.equal(r.smelted, 7); assert.equal(r.burning, false);
  assert.equal(s.output.count, 8); assert.equal(s.input, null);
  assert.equal(smokerLight(s), 0);
  // Stored XP 8 x 0.35 = 2.8, floored on take, fraction stays.
  const take = smokerTakeOutput(s);
  assert.deepEqual(take.output, { id: 'cooked_beef', count: 8 });
  assert.equal(take.xp, 2);
  assert.ok(Math.abs(s.storedXp - 0.8) < 1e-9);
});
test('0.44.0 smoker: claim refusals and break', () => {
  const s = createSmoker();
  const baby = createVillager({ profession: 'none', baby: true });
  assert.equal(smokerClaim(s, baby).reason, 'baby');
  const nitwit = createVillager({ profession: 'nitwit' });
  assert.equal(smokerClaim(s, nitwit).reason, 'nitwit');
  const farmer = createVillager({ profession: 'farmer' });
  assert.equal(smokerClaim(s, farmer).reason, 'employed');
  const lost = createVillager({ profession: 'none' });
  assert.equal(smokerClaim(s, lost,
    { path: false }).reason, 'no-path');
  assert.equal(smokerClaim(s, null).reason, 'no-villager');
  assert.equal(smokerClaim(null, lost).reason, 'no-smoker');
  const v = createVillager({ profession: 'none' });
  const r = smokerClaim(s, v, { path: true });
  assert.equal(r.ok, true); assert.equal(r.profession, 'butcher');
  assert.equal(v.workstation, 'smoker');
  assert.ok(v.offers.length > 0);
  const w = createVillager({ profession: 'none' });
  assert.equal(smokerClaim(s, w).reason, 'claimed');
  // Hand break: no block drop, contents spill, job lost.
  smokerUse(s, { id: 'porkchop', count: 2 });
  smokerUse(s, { id: 'coal', count: 1 });
  let br = smokerBreak(s, { tool: 'hand' });
  assert.deepEqual(br.drops, [{ id: 'porkchop', count: 2 },
    { id: 'coal', count: 1 }]);
  assert.equal(br.unclaimed, true);
  assert.equal(br.lostProfession, true);
  assert.equal(v.profession, 'none'); assert.equal(v.workstation, null);
  assert.equal(smokerUse(s, 'beef').reason, 'no-smoker');
  assert.deepEqual(smokerBreak(s).drops, []);
  // Pickaxe break drops itself; traded butcher keeps profession.
  const s2 = createSmoker();
  const pro = createVillager({ profession: 'none' });
  smokerClaim(s2, pro); pro.traded = true;
  br = smokerBreak(s2, { tool: 'stone_pickaxe' });
  assert.deepEqual(br.drops, [{ id: 'smoker', count: 1 }]);
  assert.equal(br.lostProfession, false);
  assert.equal(pro.profession, 'butcher');
  assert.equal(pro.workstation, null);
  assert.equal(smokerClaim(createSmoker(), pro)
    .reason, 'traded');
});

import { createTarget, targetHit, tickTarget, targetUse,
  targetBreak, targetSignal, targetPowerForOffset,
  TARGET_PROJECTILES, TARGET_RECIPE, TARGET_HARDNESS,
  TARGET_TICKS_ARROW, TARGET_TICKS_OTHER }
  from './pawcraft.js';
test('0.45.0 target: centre 15, edge 1, arrow holds 20 ticks', () => {
  const t = createTarget();
  assert.equal(TARGET_HARDNESS, 0.5);
  assert.deepEqual(TARGET_RECIPE, { redstone: 4, hay_block: 1 });
  assert.equal(TARGET_TICKS_ARROW, 20);
  assert.equal(TARGET_TICKS_OTHER, 8);
  assert.ok(TARGET_PROJECTILES.includes('ender_pearl'));
  assert.ok(TARGET_PROJECTILES.includes('llama_spit'));
  assert.equal(targetPowerForOffset({ x: 0, y: 0 }), 15);
  assert.equal(targetPowerForOffset({ x: 0.5, y: 0 }), 1);
  assert.equal(targetPowerForOffset({ x: 0.25, y: -0.1 }), 8);
  assert.equal(targetPowerForOffset({ x: 9, y: 9 }), 1);
  assert.equal(targetSignal(t), 0);
  // Right-click does nothing; a held item is not a projectile.
  assert.equal(targetUse(t, 'arrow').reason, 'no-function');
  assert.equal(targetUse(t, 'arrow').consumed, 0);
  let r = targetHit(t, 'stone', { x: 0, y: 0 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-projectile');
  assert.equal(targetSignal(t), 0);
  // Bullseye arrow: power 15 for 20 ticks, block update.
  r = targetHit(t, 'arrow', { x: 0, y: 0 });
  assert.equal(r.ok, true); assert.equal(r.power, 15);
  assert.equal(r.durationTicks, 20);
  assert.equal(r.blockUpdate, true);
  assert.equal(r.redirectsDust, true);
  assert.equal(r.conductive, true);
  r = tickTarget(t, 19);
  assert.equal(r.expired, false); assert.equal(r.power, 15);
  assert.equal(r.ticksLeft, 1);
  r = tickTarget(t, 1);
  assert.equal(r.expired, true); assert.equal(r.power, 0);
  assert.equal(r.blockUpdate, true);
  assert.equal(tickTarget(t, 5).expired, false);
});
test('0.45.0 target: snowball 8 ticks, rehit restarts, break', () => {
  const t = createTarget();
  let r = targetHit(t, 'snowball', { x: 0.5, y: 0.5 });
  assert.equal(r.power, 1); assert.equal(r.durationTicks, 8);
  tickTarget(t, 7);
  assert.equal(targetSignal(t), 1);
  // A trident rehit replaces power and restarts at 20 ticks.
  r = targetHit(t, { id: 'trident' }, { x: 0.1, y: 0 });
  assert.equal(r.power, 12); assert.equal(r.ticksLeft, 20);
  assert.equal(t.hits, 2); assert.equal(t.lastProjectile, 'trident');
  tickTarget(t, 20);
  assert.equal(targetSignal(t), 0);
  // Any tool or hand drops it; hoe is fastest.
  const br = targetBreak(t, { tool: 'hand' });
  assert.deepEqual(br.drops, [{ id: 'target', count: 1 }]);
  assert.equal(br.fastestTool, 'hoe');
  assert.equal(targetHit(t, 'arrow').reason, 'no-target');
  assert.equal(targetUse(t).reason, 'no-target');
  assert.deepEqual(targetBreak(t).drops, []);
  assert.equal(targetSignal(null), 0);
});

import { createSponge, spongeAbsorb, spongeDry, spongeUse,
  spongeBreak, SPONGE_HARDNESS, SPONGE_RANGE,
  SPONGE_MAX_ABSORB, SPONGE_DRY_XP, SPONGE_CRAFTABLE }
  from './pawcraft.js';
const waterLine = (n) => Array.from({ length: n },
  (_, i) => ({ x: i + 1, y: 0, z: 0, type: 'water' }));
test('0.46.0 sponge: absorbs connected water to taxicab 7', () => {
  const s = createSponge();
  assert.equal(SPONGE_HARDNESS, 0.6);
  assert.equal(SPONGE_RANGE, 7);
  assert.equal(SPONGE_MAX_ABSORB, 65);
  assert.equal(SPONGE_CRAFTABLE, false);
  assert.equal(spongeUse(s, 'bucket').reason, 'no-function');
  assert.equal(spongeUse(s).consumed, 0);
  // No touching water: stays dry. Lava is not absorbed.
  let r = spongeAbsorb(s, [{ x: 3, y: 0, z: 0 }]);
  assert.equal(r.reason, 'no-water'); assert.equal(s.wet, false);
  r = spongeAbsorb(s, [{ x: 1, y: 0, z: 0, type: 'lava' }]);
  assert.equal(r.reason, 'no-water'); assert.equal(s.wet, false);
  // Line of 10: only taxicab distance 7 and under goes.
  r = spongeAbsorb(s, waterLine(10));
  assert.equal(r.ok, true); assert.equal(r.absorbedCount, 7);
  assert.equal(s.wet, true); assert.equal(r.id, 'wet_sponge');
  assert.equal(r.drips, true);
  // Wet absorbs no more.
  r = spongeAbsorb(s, waterLine(3));
  assert.equal(r.reason, 'already-wet');
  assert.equal(r.absorbed.length, 0);
});
test('0.46.0 sponge: 65 cap, plants, drying, break', () => {
  // Big connected pool: capped at 65, nearest first.
  const pool = [];
  for (let x = -7; x <= 7; x++)
    for (let y = -7; y <= 7; y++)
      for (let z = -7; z <= 7; z++)
        if (x || y || z) pool.push({ x, y, z, type: 'water' });
  const s = createSponge();
  let r = spongeAbsorb(s, pool);
  assert.equal(r.absorbedCount, 65);
  assert.ok(r.absorbed.every((c) =>
    Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.z) <= 7));
  // Overworld placement stays wet; Nether dries instantly.
  assert.equal(spongeDry(s, { dimension: 'overworld' })
    .reason, 'stays-wet');
  r = spongeDry(s, { dimension: 'nether' });
  assert.equal(r.ok, true); assert.equal(r.ticks, 0);
  assert.equal(s.wet, false);
  assert.equal(spongeDry(s, { dimension: 'nether' })
    .reason, 'already-dry');
  // Kelp and lily pad drop, seagrass does not; flowing
  // water counts, waterlogged blocks block the chain.
  const s2 = createSponge({ wet: true });
  assert.equal(s2.id, 'wet_sponge');
  r = spongeDry(s2, { via: 'furnace', fuelSlot: 'bucket' });
  assert.equal(r.xp, SPONGE_DRY_XP);
  assert.deepEqual(r.fuelSlotOutput,
    { id: 'water_bucket', count: 1 });
  assert.deepEqual(r.output, { id: 'sponge', count: 1 });
  r = spongeAbsorb(s2, [
    { x: 1, y: 0, z: 0, type: 'flowing_water', plant: 'kelp' },
    { x: 2, y: 0, z: 0, type: 'water', plant: 'seagrass' },
    { x: 3, y: 0, z: 0, type: 'water', plant: 'lily_pad' },
    { x: 0, y: 1, z: 0, type: 'waterlogged_slab' },
    { x: 0, y: 2, z: 0, type: 'water' }]);
  assert.equal(r.absorbedCount, 3);
  assert.deepEqual(r.drops.map((d) => d.id),
    ['kelp', 'lily_pad']);
  // Wet break drops wet_sponge; hoe fastest, hand works.
  const br = spongeBreak(s2, { tool: 'hand' });
  assert.deepEqual(br.drops, [{ id: 'wet_sponge', count: 1 }]);
  assert.equal(br.fastestTool, 'hoe');
  assert.equal(spongeAbsorb(s2, waterLine(1)).reason,
    'no-sponge');
  assert.deepEqual(spongeBreak(s2).drops, []);
  // Furnace without a bucket: water evaporates.
  const s3 = createSponge({ wet: true });
  assert.equal(spongeDry(s3, { via: 'furnace' })
    .fuelSlotOutput, null);
});

import { createDecoratedPot, decoratedPotUse,
  decoratedPotExtract, decoratedPotBreak, decoratedPotSignal,
  isPotterySherd, POTTERY_SHERDS, DECORATED_POT_HARDNESS,
  DECORATED_POT_VIBRATION, DECORATED_POT_PROJECTILES }
  from './pawcraft.js';
test('0.47.0 decorated pot: one stack, no GUI, signal', () => {
  const pot = createDecoratedPot({ faces:
    ['blade_pottery_sherd', 'brick', 'nonsense',
     'heart_pottery_sherd'] });
  assert.equal(DECORATED_POT_HARDNESS, 0);
  assert.equal(POTTERY_SHERDS.length, 23);
  assert.equal(isPotterySherd('flow_pottery_sherd'), true);
  assert.equal(isPotterySherd('brick'), false);
  // Invalid face falls back to blank brick.
  assert.deepEqual(pot.faces, ['blade_pottery_sherd',
    'brick', 'brick', 'heart_pottery_sherd']);
  // Empty-hand use only wobbles, vibration 11, no GUI.
  let r = decoratedPotUse(pot);
  assert.equal(r.reason, 'wobble'); assert.equal(r.gui, null);
  assert.equal(r.vibration, DECORATED_POT_VIBRATION);
  assert.equal(decoratedPotSignal(pot), 0);
  // Insert caps at one full stack, rest stays in hand.
  r = decoratedPotUse(pot, { id: 'brick', count: 100 });
  assert.equal(r.consumed, 64); assert.equal(r.remaining, 36);
  assert.equal(r.signal, 15);
  assert.equal(decoratedPotUse(pot, 'brick').reason, 'full');
  assert.equal(decoratedPotUse(pot, 'dirt').reason,
    'different-item');
  // Hopper below pulls out; half a stack reads 8.
  r = decoratedPotExtract(pot, 32);
  assert.deepEqual(r.taken, { id: 'brick', count: 32 });
  assert.equal(decoratedPotSignal(pot), 8);
  decoratedPotExtract(pot, 99);
  assert.equal(pot.stored, null);
  assert.equal(decoratedPotExtract(pot).reason, 'empty');
  // An unstackable fills the pot at once.
  r = decoratedPotUse(pot, { id: 'diamond_sword', count: 1 });
  assert.equal(r.consumed, 1); assert.equal(r.signal, 15);
  assert.equal(decoratedPotUse(pot, 'diamond_sword').reason,
    'full');
});
test('0.47.0 decorated pot: shatter vs drop itself', () => {
  const faces = ['blade_pottery_sherd', 'brick', 'brick',
    'heart_pottery_sherd'];
  // Pickaxe without Silk Touch shatters into the face items,
  // stored items drop too, no tool durability is lost.
  let pot = createDecoratedPot({ faces,
    stored: { id: 'emerald', count: 3 } });
  let r = decoratedPotBreak(pot, { tool: 'diamond_pickaxe' });
  assert.equal(r.shattered, true); assert.equal(r.instant, true);
  assert.equal(r.toolDurabilityLoss, 0);
  assert.deepEqual(r.drops, [{ id: 'emerald', count: 3 },
    { id: 'blade_pottery_sherd', count: 1 },
    { id: 'brick', count: 2 },
    { id: 'heart_pottery_sherd', count: 1 }]);
  assert.deepEqual(decoratedPotBreak(pot).drops, []);
  assert.equal(decoratedPotUse(pot, 'brick').reason, 'no-pot');
  // Hand and Silk Touch drop the pot itself, faces kept.
  for (const opts of [{ tool: 'hand' },
      { tool: 'iron_axe', silkTouch: true },
      { tool: 'shears' }, { piston: true },
      { explosion: true }]) {
    pot = createDecoratedPot({ faces,
      stored: { id: 'emerald', count: 1 } });
    r = decoratedPotBreak(pot, opts);
    assert.equal(r.shattered, false, JSON.stringify(opts));
    assert.deepEqual(r.drops[1], { id: 'decorated_pot',
      count: 1, faces });
  }
  // Listed projectiles and elytra collision shatter; an
  // unlisted projectile alone does not.
  assert.ok(DECORATED_POT_PROJECTILES.includes('wind_charge'));
  pot = createDecoratedPot({ faces });
  assert.equal(decoratedPotBreak(pot,
    { projectile: 'arrow' }).shattered, true);
  pot = createDecoratedPot({ faces });
  assert.equal(decoratedPotBreak(pot,
    { projectile: 'ender_pearl' }).shattered, false);
  pot = createDecoratedPot({ faces });
  assert.equal(decoratedPotBreak(pot,
    { elytraFirework: true }).shattered, true);
  // Cracked always shatters, even by hand or explosion.
  pot = createDecoratedPot({ faces, cracked: true });
  assert.equal(decoratedPotBreak(pot,
    { explosion: true }).shattered, true);
});

import { createChiseledBookshelf, chiseledBookshelfUse,
  chiseledBookshelfInsert, chiseledBookshelfExtract,
  chiseledBookshelfBreak, chiseledBookshelfSignal,
  isBookshelfBook, BOOKSHELF_BOOKS,
  CHISELED_BOOKSHELF_HARDNESS, CHISELED_BOOKSHELF_FUEL_TICKS,
  CHISELED_BOOKSHELF_ENCHANTING_POWER,
  CHISELED_BOOKSHELF_PISTON_MOVABLE } from './pawcraft.js';
test('0.48.0 chiseled bookshelf: 6 slots, last slot signal', () => {
  const shelf = createChiseledBookshelf({ books:
    ['book', 'dirt', null, 'enchanted_book'] });
  assert.equal(CHISELED_BOOKSHELF_HARDNESS, 1.5);
  assert.equal(CHISELED_BOOKSHELF_FUEL_TICKS, 300);
  assert.equal(CHISELED_BOOKSHELF_ENCHANTING_POWER, 0);
  assert.equal(CHISELED_BOOKSHELF_PISTON_MOVABLE, false);
  assert.equal(BOOKSHELF_BOOKS.length, 5);
  assert.equal(isBookshelfBook('writable_book'), true);
  assert.equal(isBookshelfBook('knowledge_book'), true);
  assert.equal(isBookshelfBook('paper'), false);
  // Non-book starting content is refused, signal starts 0.
  assert.deepEqual(shelf.books.map((b) => b?.id ?? null),
    ['book', null, null, 'enchanted_book', null, null]);
  assert.equal(chiseledBookshelfSignal(shelf), 0);
  // Empty slot plus a book inserts one; signal is the slot,
  // top row 1 to 3, bottom row 4 to 6, not the fill count.
  let r = chiseledBookshelfUse(shelf, 6,
    { id: 'written_book', count: 3 });
  assert.equal(r.reason, 'inserted'); assert.equal(r.gui, null);
  assert.equal(r.consumed, 1); assert.equal(r.signal, 6);
  assert.equal(r.observerUpdate, true);
  assert.equal(shelf.books[5].count, 1);
  // Occupied slot takes its book out, signal follows it.
  r = chiseledBookshelfUse(shelf, 1, 'book');
  assert.equal(r.reason, 'removed');
  assert.deepEqual(r.taken, { id: 'book', count: 1 });
  assert.equal(r.signal, 1); assert.equal(r.consumed, 0);
  // Refusals leave the last slot and signal untouched.
  assert.equal(chiseledBookshelfUse(shelf, 2).reason,
    'empty-slot');
  assert.equal(chiseledBookshelfUse(shelf, 2, 'dirt').reason,
    'not-a-book');
  assert.equal(chiseledBookshelfUse(shelf, 7, 'book').reason,
    'bad-slot');
  assert.equal(chiseledBookshelfUse(shelf, 0, 'book').reason,
    'bad-slot');
  assert.equal(chiseledBookshelfSignal(shelf), 1);
});
test('0.48.0 chiseled bookshelf: hopper order, break drops', () => {
  const shelf = createChiseledBookshelf({ books:
    [null, 'book', null, null, 'enchanted_book'] });
  // Hopper and dropper insert into the first empty slot.
  let r = chiseledBookshelfInsert(shelf, 'knowledge_book');
  assert.equal(r.slot, 1); assert.equal(r.signal, 1);
  assert.equal(chiseledBookshelfInsert(shelf, 'dirt').reason,
    'not-a-book');
  // Hopper takes the first book that fits.
  r = chiseledBookshelfExtract(shelf,
    { fits: (b) => b.id === 'enchanted_book' });
  assert.equal(r.slot, 5);
  assert.deepEqual(r.taken, { id: 'enchanted_book', count: 1 });
  // Not full but nothing fits: still interacts with the
  // last non-empty slot, comparator moves there, no take.
  r = chiseledBookshelfExtract(shelf, { fits: () => false });
  assert.equal(r.reason, 'no-room'); assert.equal(r.taken, null);
  assert.equal(r.interaction, true); assert.equal(r.signal, 2);
  // A full hopper does not interact at all.
  r = chiseledBookshelfExtract(shelf,
    { fits: () => false, hopperFull: true });
  assert.equal(r.reason, 'hopper-full');
  assert.equal(r.interaction, false); assert.equal(r.signal, 2);
  // Fill it, then inserts refuse as full.
  for (const id of ['book', 'writable_book', 'written_book',
      'enchanted_book', 'knowledge_book'])
    chiseledBookshelfInsert(shelf, id);
  assert.equal(chiseledBookshelfInsert(shelf, 'book').reason,
    'full');
  assert.equal(chiseledBookshelfSignal(shelf), 6);
  // Break: books always drop in slot order, the shelf
  // itself only with Silk Touch; axe is fastest.
  r = chiseledBookshelfBreak(shelf, { tool: 'diamond_axe' });
  assert.equal(r.fastestTool, 'axe');
  assert.deepEqual(r.drops.map((d) => d.id),
    ['knowledge_book', 'book', 'book', 'writable_book',
     'written_book', 'enchanted_book']);
  assert.deepEqual(chiseledBookshelfBreak(shelf).drops, []);
  assert.equal(chiseledBookshelfUse(shelf, 1, 'book').reason,
    'no-bookshelf');
  const shelf2 = createChiseledBookshelf(
    { books: ['book'] });
  r = chiseledBookshelfBreak(shelf2,
    { tool: 'hand', silkTouch: true });
  assert.deepEqual(r.drops, [{ id: 'book', count: 1 },
    { id: 'chiseled_bookshelf', count: 1 }]);
  const shelf3 = createChiseledBookshelf();
  assert.equal(chiseledBookshelfExtract(shelf3).reason,
    'empty');
});

import { createFlowerPot, flowerPotUse, flowerPotBreak,
  flowerPotTick, flowerPotBlockId, isPottablePlant,
  POTTABLE_PLANTS, FLOWER_POT_HARDNESS,
  FLOWER_POT_BLAST_RESISTANCE, FLOWER_POT_HEIGHT,
  FLOWER_POT_WATERLOGGABLE } from './pawcraft.js';
test('0.49.0 flower pot: plant, refuse, take back', () => {
  assert.equal(FLOWER_POT_HARDNESS, 0);
  assert.equal(FLOWER_POT_BLAST_RESISTANCE, 0);
  assert.equal(FLOWER_POT_HEIGHT, 3 / 8);
  assert.equal(FLOWER_POT_WATERLOGGABLE, false);
  assert.equal(POTTABLE_PLANTS.length, 39);
  assert.equal(isPottablePlant('cactus'), true);
  assert.equal(isPottablePlant('wither_rose'), true);
  assert.equal(isPottablePlant('sunflower'), false);
  assert.equal(isPottablePlant('dirt'), false);
  const pot = createFlowerPot({ plant: 'dirt' });
  assert.equal(pot.plant, null);
  assert.equal(flowerPotBlockId(pot), 'flower_pot');
  assert.equal(flowerPotUse(pot).reason, 'empty-pot');
  assert.equal(flowerPotUse(pot, 'sunflower').reason,
    'not-pottable');
  let r = flowerPotUse(pot, { id: 'cactus', count: 5 });
  assert.equal(r.reason, 'planted'); assert.equal(r.gui, null);
  assert.equal(r.consumed, 1); assert.equal(r.damage, 0);
  assert.equal(r.grows, false);
  assert.equal(r.blockId, 'potted_cactus');
  // Holding another pottable plant: nothing happens.
  r = flowerPotUse(pot, 'poppy');
  assert.equal(r.ok, false); assert.equal(r.reason, 'occupied');
  assert.equal(pot.plant, 'cactus');
  // Empty hand or a non-plant takes it back to inventory.
  r = flowerPotUse(pot, 'dirt');
  assert.equal(r.reason, 'removed');
  assert.deepEqual(r.taken, { id: 'cactus', count: 1 });
  assert.equal(r.toInventory, true); assert.equal(pot.plant, null);
  // Azalea block ids carry the bush suffix.
  flowerPotUse(pot, 'flowering_azalea');
  assert.equal(flowerPotBlockId(pot),
    'potted_flowering_azalea_bush');
});
test('0.49.0 flower pot: eyeblossom, hoglin, break drops', () => {
  const pot = createFlowerPot({ plant: 'warped_fungus' });
  assert.equal(flowerPotTick(pot,
    { randomTick: true, daytime: true }).repelsHoglins, true);
  const eye = createFlowerPot({ plant: 'open_eyeblossom' });
  // No random tick, no change; day closes, night opens.
  assert.equal(flowerPotTick(eye, { daytime: true }).changed,
    false);
  let r = flowerPotTick(eye,
    { randomTick: true, daytime: true });
  assert.equal(r.changed, true);
  assert.equal(r.plant, 'closed_eyeblossom');
  assert.equal(r.communicates, false);
  r = flowerPotTick(eye, { randomTick: true, daytime: false });
  assert.equal(r.plant, 'open_eyeblossom');
  // A sapling never grows in the pot.
  const sap = createFlowerPot({ plant: 'oak_sapling' });
  assert.equal(flowerPotTick(sap,
    { randomTick: true }).changed, false);
  // Falling block breaks on it, pot stays.
  r = flowerPotBreak(sap, { fallingBlock: 'sand' });
  assert.deepEqual(r.drops, [{ id: 'sand', count: 1 }]);
  assert.equal(sap.broken, false);
  // Break, piston and water drop pot and plant separately.
  for (const opts of [{ tool: 'hand' }, { piston: true },
      { water: true }]) {
    const p2 = createFlowerPot({ plant: 'poppy' });
    r = flowerPotBreak(p2, opts);
    assert.deepEqual(r.drops.map((d) => d.id),
      ['flower_pot', 'poppy']);
    assert.equal(r.instantMine, true);
  }
  // Lava destroys it with no drops.
  const p3 = createFlowerPot({ plant: 'poppy' });
  r = flowerPotBreak(p3, { lava: true });
  assert.deepEqual(r.drops, []); assert.equal(r.destroyed, true);
  assert.equal(flowerPotUse(p3, 'poppy').reason, 'no-pot');
  assert.deepEqual(flowerPotBreak(p3).drops, []);
});

import { createCake, cakeUse, cakeBreak, cakeSignal,
  cakeBlockId, isCandle, CANDLES, CAKE_HARDNESS,
  CAKE_BLAST_RESISTANCE, CAKE_SLICES, CAKE_STACK,
  CAKE_HEIGHT, CAKE_LIT_LIGHT } from './pawcraft.js';
test('0.50.0 cake: slices, hunger, comparator', () => {
  assert.equal(CAKE_HARDNESS, 0.5);
  assert.equal(CAKE_BLAST_RESISTANCE, 0.5);
  assert.equal(CAKE_SLICES, 7); assert.equal(CAKE_STACK, 1);
  assert.equal(CAKE_HEIGHT, 1 / 2);
  const cake = createCake();
  assert.equal(cakeSignal(cake), 14);
  // Full hunger refuses, creative still eats.
  let r = cakeUse(cake, null, { hunger: 20 });
  assert.equal(r.ok, false); assert.equal(r.reason,
    'full-hunger'); assert.equal(cake.bites, 0);
  r = cakeUse(cake, null,
    { hunger: 10, saturation: 1 });
  assert.equal(r.reason, 'slice-eaten');
  assert.equal(r.hunger, 12);
  assert.equal(r.saturation, 1.4);
  assert.equal(r.hungerRestored, 2);
  assert.equal(r.saturationRestored, 0.4);
  assert.equal(r.animationTicks, 0);
  assert.equal(r.slicesLeft, 6); assert.equal(r.width, 6 / 8);
  assert.equal(cakeSignal(cake), 12);
  // Saturation never passes the hunger bar.
  r = cakeUse(cake, null, { hunger: 19, saturation: 19 });
  assert.equal(r.hunger, 20); assert.equal(r.saturation, 19.4);
  // Eat the rest: signal 2 on the last slice, then gone.
  const rest = createCake({ bites: 6 });
  assert.equal(cakeSignal(rest), 2);
  r = cakeUse(rest, null, { hunger: 0 });
  assert.equal(r.slicesLeft, 0); assert.equal(r.signal, 0);
  assert.equal(rest.broken, true);
  assert.equal(cakeUse(rest).reason, 'no-cake');
  const creative = createCake();
  assert.equal(cakeUse(creative, null,
    { hunger: 20, creative: true }).ok, true);
});
test('0.50.0 cake: candle, light, break drops', () => {
  assert.equal(CANDLES.length, 17);
  assert.equal(isCandle('red_candle'), true);
  assert.equal(isCandle('torch'), false);
  // Candle only on an uneaten cake.
  const bitten = createCake({ bites: 1, candle: 'candle' });
  assert.equal(bitten.candle, null);
  assert.equal(cakeUse(bitten, 'candle').reason,
    'candle-needs-uneaten');
  const cake = createCake();
  assert.equal(cakeUse(cake, 'flint_and_steel').reason,
    'no-candle');
  let r = cakeUse(cake, { id: 'red_candle', count: 3 });
  assert.equal(r.reason, 'candle-added');
  assert.equal(r.consumed, 1);
  assert.equal(cakeBlockId(cake), 'red_candle_cake');
  assert.equal(cakeUse(cake, 'candle').reason,
    'already-candle');
  r = cakeUse(cake, 'flint_and_steel');
  assert.equal(r.reason, 'lit');
  assert.equal(r.light, CAKE_LIT_LIGHT);
  assert.equal(cakeUse(cake, 'fire_charge').reason,
    'already-lit');
  // Using the lit candle itself puts it out, no slice.
  r = cakeUse(cake, null, { target: 'candle' });
  assert.equal(r.reason, 'extinguished');
  assert.equal(r.light, 0); assert.equal(cake.bites, 0);
  cakeUse(cake, null, { flamingProjectile: true });
  assert.equal(cake.lit, true);
  // Eating drops the candle and takes a slice.
  r = cakeUse(cake, null, { hunger: 5 });
  assert.deepEqual(r.drops, [{ id: 'red_candle', count: 1 }]);
  assert.equal(cake.candle, null); assert.equal(cake.bites, 1);
  // Break, piston, support loss, Silk Touch: no cake back.
  for (const opts of [{ tool: 'hand' }, { piston: true },
      { supportLost: true }, { silkTouch: true }]) {
    const c2 = createCake({ candle: 'candle' });
    r = cakeBreak(c2, opts);
    assert.deepEqual(r.drops, [{ id: 'candle', count: 1 }]);
    assert.equal(r.recollected, false);
    assert.equal(cakeBlockId(c2), null);
  }
  const plain = createCake();
  assert.deepEqual(cakeBreak(plain, { piston: true }).drops,
    []);
  // Falling block breaks on it, cake stays.
  const c3 = createCake();
  r = cakeBreak(c3, { fallingBlock: 'sand' });
  assert.deepEqual(r.drops, [{ id: 'sand', count: 1 }]);
  assert.equal(c3.broken, false);
});

import { createDaylightDetector, daylightDetectorUse,
  tickDaylightDetector, daylightDetectorBreak,
  daylightDetectorPowerFor, daylightDetectorSignal,
  daylightDetectorBlockId, DAYLIGHT_DETECTOR_HARDNESS,
  DAYLIGHT_DETECTOR_HEIGHT, DAYLIGHT_DETECTOR_STACK,
  DAYLIGHT_DETECTOR_UPDATE_TICKS } from './pawcraft.js';
test('0.51.0 daylight detector: wiki power table', () => {
  assert.equal(DAYLIGHT_DETECTOR_HARDNESS, 0.2);
  assert.equal(DAYLIGHT_DETECTOR_HEIGHT, 3 / 8);
  assert.equal(DAYLIGHT_DETECTOR_STACK, 64);
  assert.equal(DAYLIGHT_DETECTOR_UPDATE_TICKS, 20);
  // Clear: dawn 7, noon peak 15, night 0, pre-dawn climbs.
  assert.equal(daylightDetectorPowerFor(0), 7);
  assert.equal(daylightDetectorPowerFor(6000), 15);
  assert.equal(daylightDetectorPowerFor(18000), 0);
  assert.equal(daylightDetectorPowerFor(22331), 1);
  assert.equal(daylightDetectorPowerFor(23961), 7);
  assert.equal(daylightDetectorPowerFor(24000), 7);
  // Rain peaks 12, thunder peaks 10, both 0 at midnight.
  assert.equal(daylightDetectorPowerFor(6000,
    { weather: 'rain' }), 12);
  assert.equal(daylightDetectorPowerFor(6000,
    { weather: 'snow' }), 12);
  assert.equal(daylightDetectorPowerFor(6000,
    { weather: 'thunder' }), 10);
  assert.equal(daylightDetectorPowerFor(18000,
    { weather: 'thunder' }), 0);
  // Shade subtracts missing sky light, block light ignored.
  assert.equal(daylightDetectorPowerFor(6000,
    { skyLight: 10, blockLight: 15 }), 10);
  assert.equal(daylightDetectorPowerFor(6000,
    { skyLight: 0 }), 0);
  // Non-inverted never signals in Nether or End.
  for (const dimension of ['nether', 'the_end'])
    assert.equal(daylightDetectorPowerFor(6000,
      { dimension }), 0);
});
test('0.51.0 daylight detector: inverted, tick, break', () => {
  // Inverted: 15 minus internal sky light, not plain flip.
  assert.equal(daylightDetectorPowerFor(18000,
    { inverted: true, internalSkyLight: 4 }), 11);
  assert.equal(daylightDetectorPowerFor(6000,
    { inverted: true, internalSkyLight: 0 }), 15);
  assert.equal(daylightDetectorPowerFor(6000,
    { inverted: true, internalSkyLight: 15 }), 0);
  assert.equal(daylightDetectorPowerFor(6000,
    { inverted: true, dimension: 'nether' }), 15);
  const d = createDaylightDetector();
  // Scheduled update only every 20 gametime ticks.
  let r = tickDaylightDetector(d,
    { gametime: 21, timeOfDay: 6000 });
  assert.equal(r.updated, false); assert.equal(d.power, 0);
  r = tickDaylightDetector(d,
    { gametime: 40, timeOfDay: 6000 });
  assert.equal(r.updated, true); assert.equal(r.power, 15);
  assert.equal(r.weakPowerDirections, 6);
  // Use toggles inverted and updates immediately.
  r = daylightDetectorUse(d,
    { timeOfDay: 18000, internalSkyLight: 4 });
  assert.equal(r.reason, 'inverted'); assert.equal(r.power, 11);
  assert.equal(daylightDetectorBlockId(d),
    'daylight_detector_inverted');
  r = daylightDetectorUse(d, { timeOfDay: 18000 });
  assert.equal(r.reason, 'regular'); assert.equal(r.power, 0);
  assert.equal(daylightDetectorSignal(d), 0);
  // Piston cannot move it, fluids flow around it.
  daylightDetectorUse(d, { internalSkyLight: 4 });
  r = daylightDetectorBreak(d, { piston: true });
  assert.deepEqual(r.drops, []); assert.equal(d.broken, false);
  r = daylightDetectorBreak(d, { water: true });
  assert.deepEqual(r.drops, []); assert.equal(d.broken, false);
  // Breaking inverted drops a regular detector.
  r = daylightDetectorBreak(d, { tool: 'hand' });
  assert.deepEqual(r.drops,
    [{ id: 'daylight_detector', count: 1 }]);
  assert.equal(daylightDetectorUse(d).reason, 'no-detector');
  assert.deepEqual(daylightDetectorBreak(d).drops, []);
});

import { createLodestone, lodestoneUse, lodestoneBreak,
  lodestoneSignal, lodestoneCompassPoint, LODESTONE_HARDNESS,
  LODESTONE_BLAST_RESISTANCE, LODESTONE_STACK }
  from './pawcraft.js';
test('0.52.0 lodestone: compass link and relink', () => {
  assert.equal(LODESTONE_HARDNESS, 3.5);
  assert.equal(LODESTONE_BLAST_RESISTANCE, 3.5);
  assert.equal(LODESTONE_STACK, 64);
  const l = createLodestone({ x: 10, y: 70, z: -4,
    dimension: 'nether' });
  assert.equal(lodestoneSignal(l), 0);
  // One compass of a stack links, the rest stays.
  let r = lodestoneUse(l, { id: 'compass', count: 3 });
  assert.equal(r.ok, true); assert.equal(r.reason, 'linked');
  assert.deepEqual(r.consumed, { item: 1 });
  assert.equal(r.remaining, 2);
  assert.equal(r.output.id, 'lodestone_compass');
  assert.equal(r.output.glint, true);
  assert.deepEqual(r.output.lodestone,
    { x: 10, y: 70, z: -4, dimension: 'nether' });
  // Any number of compasses link to one lodestone.
  assert.equal(lodestoneUse(l, 'compass').ok, true);
  assert.equal(l.linked, 2);
  // Relink an already linked compass to another lodestone.
  const l2 = createLodestone({ x: 0, y: 64, z: 0 });
  r = lodestoneUse(l2, r.output);
  assert.equal(r.reason, 'relinked');
  assert.deepEqual(r.output.lodestone,
    { x: 0, y: 64, z: 0, dimension: 'overworld' });
  // Recovery compass, other items and empty hand refuse.
  for (const [item, reason] of [
      ['recovery_compass', 'recovery-compass'],
      ['stick', 'not-compass'], [null, 'no-compass'],
      [{ id: 'compass', count: 0 }, 'empty-slot']]) {
    const f = lodestoneUse(l, item);
    assert.equal(f.ok, false); assert.equal(f.reason, reason);
    assert.deepEqual(f.consumed, { item: 0 });
  }
  assert.equal(lodestoneUse(null, 'compass').reason,
    'no-lodestone');
});
test('0.52.0 lodestone: needle spin, break rules', () => {
  const l = createLodestone({ x: 3, y: 64, z: 4,
    dimension: 'the_end' });
  const c = lodestoneUse(l, 'compass').output;
  // Same dimension points, horizontal distance and angle.
  let p = lodestoneCompassPoint(c,
    { x: 0, z: 0, dimension: 'end', state: l });
  assert.equal(p.pointing, true); assert.equal(p.spinning,
    false); assert.equal(p.distance, 5);
  assert.ok(Math.abs(p.angle - Math.atan2(4, 3)) < 1e-9);
  // Different dimension spins, broken lodestone spins.
  p = lodestoneCompassPoint(c,
    { x: 0, z: 0, dimension: 'overworld', state: l });
  assert.equal(p.spinning, true);
  assert.equal(p.reason, 'different-dimension');
  // Piston cannot move it, hand break drops nothing.
  let r = lodestoneBreak(l, { piston: true });
  assert.deepEqual(r.drops, []); assert.equal(l.broken, false);
  r = lodestoneBreak(l, { tool: 'hand' });
  assert.deepEqual(r.drops, []); assert.equal(r.cause,
    'no-pickaxe'); assert.equal(l.broken, true);
  p = lodestoneCompassPoint(c,
    { x: 0, z: 0, dimension: 'the_end', state: l });
  assert.equal(p.spinning, true);
  assert.equal(p.reason, 'lodestone-broken');
  assert.equal(lodestoneUse(l, 'compass').reason,
    'no-lodestone');
  assert.deepEqual(lodestoneBreak(l).drops, []);
  // Pickaxe drops the lodestone itself.
  const l2 = createLodestone();
  r = lodestoneBreak(l2, { tool: 'wooden_pickaxe' });
  assert.deepEqual(r.drops, [{ id: 'lodestone', count: 1 }]);
  // Plain compass has no lodestone target.
  assert.equal(lodestoneCompassPoint({ id: 'compass' })
    .reason, 'not-linked');
});

import { createBeacon, beaconUse, beaconBreak,
  beaconEffects, beaconLevelFromLayers, beaconRange,
  beaconDurationTicks, beaconBeamColor, beaconSignal,
  BEACON_HARDNESS, BEACON_BLAST_RESISTANCE, BEACON_STACK,
  BEACON_LIGHT, BEACON_PYRAMID_BLOCKS }
  from './pawcraft.js';
test('0.53.0 beacon: pyramid, payment, powers', () => {
  assert.equal(BEACON_HARDNESS, 3);
  assert.equal(BEACON_BLAST_RESISTANCE, 3);
  assert.equal(BEACON_STACK, 64);
  assert.equal(BEACON_LIGHT, 15);
  assert.deepEqual(BEACON_PYRAMID_BLOCKS,
    [0, 9, 34, 83, 164]);
  // Mixed mineral layers count, a gap stops the count.
  const layer = (n, id) => Array(n).fill(id);
  assert.equal(beaconLevelFromLayers([
    layer(9, 'iron_block'), layer(25, 'gold_block'),
    layer(49, 'diamond_block'),
    layer(81, 'netherite_block')]), 4);
  assert.equal(beaconLevelFromLayers([
    layer(9, 'iron_block'),
    [...layer(24, 'iron_block'), 'stone']]), 1);
  assert.equal(beaconLevelFromLayers([
    layer(8, 'iron_block')]), 0);
  // No pyramid or blocked sky refuses, nothing consumed.
  let b = createBeacon();
  assert.equal(beaconSignal(b), 0);
  let r = beaconUse(b, 'iron_ingot',
    { primary: 'speed' });
  assert.equal(r.reason, 'no-pyramid');
  assert.deepEqual(r.consumed, { payment: 0 });
  b = createBeacon({ level: 1, skyClear: false });
  assert.equal(beaconUse(b, 'iron_ingot',
    { primary: 'speed' }).reason, 'sky-blocked');
  // Level locks: strength needs 3, secondary needs 4,
  // regeneration is never a primary.
  b = createBeacon({ level: 2 });
  assert.equal(beaconUse(b, 'diamond',
    { primary: 'strength' }).reason, 'primary-locked');
  assert.equal(beaconUse(b, 'diamond',
    { primary: 'regeneration' }).reason,
    'regeneration-not-primary');
  assert.equal(beaconUse(b, 'diamond',
    { primary: 'haste', secondary: 'regeneration' })
    .reason, 'secondary-needs-level-4');
  // Bad or missing payment refuses; 1 of a stack pays.
  assert.equal(beaconUse(b, 'copper_ingot',
    { primary: 'haste' }).reason, 'bad-payment');
  assert.equal(beaconUse(b, null,
    { primary: 'haste' }).reason, 'no-payment');
  r = beaconUse(b, { id: 'emerald', count: 5 },
    { primary: 'jump_boost' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.consumed, { payment: 1 });
  assert.equal(r.remaining, 4);
  assert.equal(r.range, 30);
  assert.equal(r.durationTicks, 260);
  // Full pyramid: primary II or regeneration, not both.
  const full = createBeacon({ level: 4 });
  r = beaconUse(full, 'netherite_ingot',
    { primary: 'haste', secondary: 'haste' });
  assert.equal(r.ok, true); assert.equal(r.range, 50);
  assert.deepEqual(beaconEffects(full).effects,
    [{ id: 'haste', amplifier: 1 }]);
  beaconUse(full, 'iron_ingot',
    { primary: 'speed', secondary: 'regeneration' });
  assert.deepEqual(beaconEffects(full).effects,
    [{ id: 'speed', amplifier: 0 },
     { id: 'regeneration', amplifier: 0 }]);
  assert.equal(beaconUse(full, 'iron_ingot',
    { primary: 'speed', secondary: 'strength' }).reason,
    'unknown-secondary');
});
test('0.53.0 beacon: range box, beam colour, break', () => {
  assert.equal(beaconRange(1), 20);
  assert.equal(beaconRange(4), 50);
  assert.equal(beaconDurationTicks(1), 220);
  assert.equal(beaconDurationTicks(4), 340);
  const b = createBeacon({ level: 1,
    glass: ['red_stained_glass',
      'blue_stained_glass_pane'] });
  beaconUse(b, 'gold_ingot', { primary: 'speed' });
  // Range to each side and down, unlimited up.
  assert.equal(beaconEffects(b,
    { dx: 20, dy: -20, dz: -20 }).inRange, true);
  assert.equal(beaconEffects(b,
    { dx: 21 }).inRange, false);
  assert.equal(beaconEffects(b,
    { dy: -21 }).inRange, false);
  assert.equal(beaconEffects(b,
    { dy: 500 }).inRange, true);
  assert.equal(beaconEffects(b).refreshTicks, 80);
  // First glass sets dye colour, next averages into it.
  assert.deepEqual(beaconBeamColor(
    ['red_stained_glass']), [176, 46, 38]);
  assert.deepEqual(beaconBeamColor(b.glass),
    [118, 57, 104]);
  assert.equal(beaconBeamColor([]), null);
  assert.equal(beaconBeamColor(['glass']), null);
  // Piston cannot move it, hand break drops itself,
  // effects stop once broken.
  let r = beaconBreak(b, { piston: true });
  assert.deepEqual(r.drops, []);
  assert.equal(b.broken, false);
  r = beaconBreak(b, { tool: 'hand' });
  assert.deepEqual(r.drops, [{ id: 'beacon', count: 1 }]);
  assert.equal(beaconEffects(b).inRange, false);
  assert.deepEqual(beaconBreak(b).drops, []);
  // Explosion always drops the beacon too.
  const b2 = createBeacon({ level: 4 });
  r = beaconBreak(b2, { explosion: true });
  assert.deepEqual(r.drops, [{ id: 'beacon', count: 1 }]);
  assert.equal(r.cause, 'explosion');
});

import { createEnderChest, createEnderChestStore,
  enderChestUse, enderChestInsert, enderChestTake,
  enderChestBreak, enderChestSignal,
  ENDER_CHEST_HARDNESS, ENDER_CHEST_BLAST_RESISTANCE,
  ENDER_CHEST_STACK, ENDER_CHEST_LIGHT,
  ENDER_CHEST_SLOTS } from './pawcraft.js';
test('0.54.0 ender chest: shared per-player 27 slots', () => {
  assert.equal(ENDER_CHEST_HARDNESS, 22.5);
  assert.equal(ENDER_CHEST_BLAST_RESISTANCE, 600);
  assert.equal(ENDER_CHEST_STACK, 64);
  assert.equal(ENDER_CHEST_LIGHT, 7);
  assert.equal(ENDER_CHEST_SLOTS, 27);
  const store = createEnderChestStore();
  const a = createEnderChest({ store });
  const b = createEnderChest({ store,
    dimension: 'nether' });
  assert.equal(enderChestSignal(a), 0);
  // Solid block above and cat on top never block it.
  let r = enderChestUse(a, { playerId: 'jan',
    solidAbove: true, catOnTop: true });
  assert.equal(r.ok, true); assert.equal(r.reason, 'opened');
  assert.equal(r.opensWithBlockAbove, true);
  assert.equal(r.slots.length, 27);
  assert.equal(r.light, 7); assert.equal(r.signal, 0);
  // Insert via one chest, see it via another dimension.
  r = enderChestInsert(a, { id: 'diamond', count: 70 },
    { playerId: 'jan' });
  assert.equal(r.inserted, 70); assert.equal(r.remaining, 0);
  assert.deepEqual(r.slots[0], { id: 'diamond', count: 64 });
  assert.deepEqual(r.slots[1], { id: 'diamond', count: 6 });
  r = enderChestUse(b, { playerId: 'jan' });
  assert.deepEqual(r.slots[0], { id: 'diamond', count: 64 });
  // A different player sees a different, empty inventory.
  r = enderChestUse(b, { playerId: 'sara' });
  assert.equal(r.slots.every((s) => s === null), true);
  // Take part of a stack back through the other chest.
  r = enderChestTake(b, 1, { playerId: 'jan', count: 4 });
  assert.deepEqual(r.output, { id: 'diamond', count: 4 });
  assert.deepEqual(r.slots[1], { id: 'diamond', count: 2 });
  assert.equal(enderChestTake(b, 5,
    { playerId: 'jan' }).reason, 'empty-slot');
  assert.equal(enderChestTake(b, 27,
    { playerId: 'jan' }).reason, 'bad-slot');
  assert.equal(enderChestInsert(a, null,
    { playerId: 'jan' }).reason, 'no-item');
});
test('0.54.0 ender chest: break drops, contents survive', () => {
  const store = createEnderChestStore();
  const a = createEnderChest({ store });
  enderChestInsert(a, { id: 'elytra', count: 1 },
    { playerId: 'jan' });
  // Piston cannot move it, hand break drops nothing.
  let r = enderChestBreak(a, { piston: true });
  assert.deepEqual(r.drops, []); assert.equal(a.broken, false);
  r = enderChestBreak(a, { tool: 'hand' });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'no-pickaxe');
  assert.equal(enderChestUse(a, 'jan').reason,
    'no-ender-chest');
  // Contents survive in the store, next chest opens them.
  const b = createEnderChest({ store, dimension: 'the_end' });
  r = enderChestUse(b, { playerId: 'jan' });
  assert.deepEqual(r.slots[0], { id: 'elytra', count: 1 });
  // Pickaxe drops 8 obsidian, contents still kept.
  r = enderChestBreak(b, { tool: 'iron_pickaxe',
    playerId: 'jan' });
  assert.deepEqual(r.drops, [{ id: 'obsidian', count: 8 }]);
  assert.equal(r.contentsKept, true);
  assert.deepEqual(r.slots[0], { id: 'elytra', count: 1 });
  // Silk Touch pickaxe drops the chest itself.
  const c = createEnderChest({ store });
  r = enderChestBreak(c, { tool: 'diamond_pickaxe',
    silkTouch: true });
  assert.deepEqual(r.drops, [{ id: 'ender_chest', count: 1 }]);
  assert.equal(r.cause, 'silk-touch');
  assert.deepEqual(enderChestBreak(c).drops, []);
  // Full inventory refuses the overflow, keeps the rest.
  const d = createEnderChest({ store });
  r = enderChestInsert(d, { id: 'stone', count: 27 * 64 + 5 },
    { playerId: 'full' });
  assert.equal(r.inserted, 27 * 64);
  assert.equal(r.remaining, 5); assert.equal(r.reason, 'partial');
  r = enderChestInsert(d, { id: 'dirt', count: 1 },
    { playerId: 'full' });
  assert.equal(r.ok, false); assert.equal(r.reason, 'full');
});

import { createShulkerBox, shulkerBoxUse,
  shulkerBoxInsert, shulkerBoxTake, shulkerBoxBreak,
  shulkerBoxSignal, shulkerBoxDye, shulkerBoxWash,
  shulkerBoxId, SHULKER_BOX_HARDNESS,
  SHULKER_BOX_BLAST_RESISTANCE, SHULKER_BOX_STACK,
  SHULKER_BOX_SLOTS, SHULKER_BOX_COLORS }
  from './pawcraft.js';
test('0.55.0 shulker box: contents ride in the item', () => {
  assert.equal(SHULKER_BOX_HARDNESS, 2);
  assert.equal(SHULKER_BOX_BLAST_RESISTANCE, 6);
  assert.equal(SHULKER_BOX_STACK, 1);
  assert.equal(SHULKER_BOX_SLOTS, 27);
  assert.equal(SHULKER_BOX_COLORS.length, 16);
  assert.equal(shulkerBoxId(null), 'shulker_box');
  assert.equal(shulkerBoxId('red'), 'red_shulker_box');
  const a = createShulkerBox();
  assert.equal(shulkerBoxSignal(a), 0);
  let r = shulkerBoxUse(a);
  assert.equal(r.ok, true); assert.equal(r.reason, 'opened');
  assert.equal(r.slotCount, 27); assert.equal(r.itemCount, 0);
  r = shulkerBoxUse(a, { blockedAbove: true });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'blocked-above');
  r = shulkerBoxInsert(a, { id: 'diamond', count: 70 });
  assert.equal(r.inserted, 70); assert.equal(r.remaining, 0);
  assert.equal(r.slots[0].count, 64);
  assert.equal(r.slots[1].count, 6);
  assert.ok(shulkerBoxSignal(a) >= 1);
  // No shulker box inside a shulker box, dyed or not.
  r = shulkerBoxInsert(a, { id: 'shulker_box', count: 1 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'shulker-in-shulker');
  r = shulkerBoxInsert(a, { id: 'pink_shulker_box', count: 1 });
  assert.equal(r.reason, 'shulker-in-shulker');
  r = shulkerBoxTake(a, 1, { count: 4 });
  assert.deepEqual(r.output, { id: 'diamond', count: 4 });
  assert.equal(shulkerBoxTake(a, 27).reason, 'bad-slot');
  assert.equal(shulkerBoxTake(a, 5).reason, 'empty-slot');
  assert.equal(shulkerBoxInsert(a, null).reason, 'no-item');
  // Dye and wash keep contents.
  r = shulkerBoxDye(a, 'purple');
  assert.equal(r.ok, true); assert.equal(r.id, 'purple_shulker_box');
  assert.equal(r.itemCount, 66);
  assert.equal(shulkerBoxDye(a, 'plaid').reason, 'bad-color');
  assert.equal(shulkerBoxDye(a, 'purple').color, 'purple');
  // Piston cannot move it; break drops itself + contents.
  r = shulkerBoxBreak(a, { piston: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'piston-immovable');
  r = shulkerBoxBreak(a);
  assert.equal(r.cause, 'break');
  assert.equal(r.contentsKept, true);
  assert.equal(r.drops.length, 1);
  assert.equal(r.drops[0].id, 'purple_shulker_box');
  assert.equal(r.drops[0].count, 1);
  assert.equal(r.drops[0].slots[0].count, 64);
  assert.equal(r.drops[0].slots[1].count, 2);
  assert.equal(shulkerBoxUse(a).reason, 'no-shulker-box');
  assert.deepEqual(shulkerBoxBreak(a).drops, []);
  // Placing the dropped item restores colour + contents.
  const b = createShulkerBox(r.drops[0]);
  const v = shulkerBoxUse(b);
  assert.equal(v.id, 'purple_shulker_box');
  assert.equal(v.itemCount, 66);
  r = shulkerBoxWash(b);
  assert.equal(r.ok, true); assert.equal(r.id, 'shulker_box');
  assert.equal(r.itemCount, 66);
  assert.equal(shulkerBoxWash(b).reason, 'not-dyed');
  // Full box refuses overflow, keeps the rest outside.
  const c = createShulkerBox({ color: 'cyan' });
  r = shulkerBoxInsert(c, { id: 'stone', count: 27 * 64 + 5 });
  assert.equal(r.inserted, 27 * 64);
  assert.equal(r.remaining, 5); assert.equal(r.reason, 'partial');
  assert.equal(shulkerBoxSignal(c), 15);
  r = shulkerBoxInsert(c, { id: 'dirt', count: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'full');
});

import { createCrafter, crafterToggleSlot, crafterInsert,
  crafterPulse, tickCrafter, crafterBreak, crafterSignal,
  CRAFTER_HARDNESS, CRAFTER_BLAST_RESISTANCE,
  CRAFTER_COOLDOWN_TICKS } from './pawcraft.js';

test('crafter use: disabled slots, rising edge, signal 0-9', () => {
  assert.equal(CRAFTER_HARDNESS, 1.5);
  assert.equal(CRAFTER_BLAST_RESISTANCE, 3.5);
  assert.equal(CRAFTER_COOLDOWN_TICKS, 4);
  const a = createCrafter();
  assert.equal(crafterSignal(a), 0);
  // Torch shape: coal over stick in column 1. Disable
  // the other 7 slots so automation cannot break shape.
  for (const i of [0, 2, 3, 5, 6, 7, 8])
    assert.equal(crafterToggleSlot(a, i).reason, 'disabled');
  assert.equal(crafterSignal(a), 7);
  assert.equal(crafterToggleSlot(a, 9).reason, 'bad-slot');
  // Loaded grid: 3 coal over 2 sticks, signal 9.
  a.slots[1] = { id: 'coal', count: 3 };
  a.slots[4] = { id: 'stick', count: 2 };
  let r = crafterInsert(a, { id: 'coal', count: 1 });
  assert.equal(r.inserted, 1);
  assert.equal(a.slots[1].count, 4);
  a.slots[1].count = 3;
  assert.equal(crafterSignal(a), 9);
  assert.equal(crafterToggleSlot(a, 1).reason,
    'slot-occupied');
  // No signal, then rising edge crafts 4 torches.
  assert.equal(crafterPulse(a, RECIPES).reason, 'no-signal');
  r = crafterPulse(a, RECIPES, { powered: true });
  assert.equal(r.ok, true); assert.equal(r.reason, 'crafted');
  assert.deepEqual(r.output, { id: 'torch', count: 4 });
  assert.equal(r.destination, 'eject');
  assert.equal(a.slots[1].count, 2);
  assert.equal(a.slots[4].count, 1);
  assert.equal(r.cooldown, 4); assert.equal(r.crafts, 1);
  // Held signal never repeats.
  assert.equal(crafterPulse(a, RECIPES,
    { powered: true }).reason, 'held-signal');
  crafterPulse(a, RECIPES, { powered: false });
  // Rising edge inside cooldown crafts nothing.
  r = crafterPulse(a, RECIPES, { powered: true });
  assert.equal(r.reason, 'cooldown');
  assert.equal(a.slots[1].count, 2);
  crafterPulse(a, RECIPES, { powered: false });
  tickCrafter(a, 4);
  r = crafterPulse(a, RECIPES,
    { powered: true, frontContainer: true });
  assert.equal(r.ok, true);
  assert.equal(r.destination, 'container');
  assert.equal(a.slots[4], null);
  // Invalid grid: nothing consumed.
  const b = createCrafter({ slots: [{ id: 'dirt', count: 5 }] });
  r = crafterPulse(b, RECIPES, { powered: true });
  assert.equal(r.reason, 'no-recipe');
  assert.equal(b.slots[0].count, 5);
  // Remainder: milk bucket leaves a bucket.
  const cake = [{ output: { id: 'cake', count: 1 },
    ingredients: ['milk_bucket'],
    remainder: { milk_bucket: 'bucket' } }];
  const c = createCrafter({
    slots: [{ id: 'milk_bucket', count: 1 }] });
  r = crafterPulse(c, cake, { powered: true });
  assert.deepEqual(r.remainders, [{ id: 'bucket', count: 1 }]);
  // Insert: empty slots first, then smallest matching.
  const d = createCrafter();
  crafterInsert(d, { id: 'iron_ingot', count: 9 });
  for (let i = 0; i < 9; i++)
    assert.equal(d.slots[i].count, 1);
  crafterInsert(d, { id: 'iron_ingot', count: 2 });
  assert.equal(d.slots[0].count, 2);
  assert.equal(d.slots[1].count, 2);
  assert.equal(d.slots[2].count, 1);
  // All disabled: nothing goes in, signal 9.
  const e = createCrafter({
    disabled: Array(9).fill(true) });
  r = crafterInsert(e, { id: 'stone', count: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'full');
  assert.equal(crafterSignal(e), 9);
  // Break spills contents, piston cannot move it.
  r = crafterBreak(d, { piston: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'piston-immovable');
  r = crafterBreak(d);
  assert.equal(r.cause, 'break');
  assert.equal(r.drops[0].id, 'crafter');
  assert.equal(r.drops.length, 10);
  assert.equal(crafterSignal(d), 0);
  assert.equal(crafterPulse(d, RECIPES,
    { powered: true }).reason, 'no-crafter');
});

import { createDispenser, dispenserInsert,
  dispenserPulse, tickDispenser, dispenserFire,
  dispenserBreak, dispenserSignal, dispenserBehavior,
  DISPENSER_HARDNESS, DISPENSER_BLAST_RESISTANCE,
  DISPENSER_DELAY_TICKS } from './pawcraft.js';

test('dispenser use: delay, random slot, behaviors', () => {
  assert.equal(DISPENSER_HARDNESS, 3.5);
  assert.equal(DISPENSER_BLAST_RESISTANCE, 3.5);
  assert.equal(DISPENSER_DELAY_TICKS, 4);
  assert.equal(dispenserBehavior('arrow'), 'shoot-arrow');
  assert.equal(dispenserBehavior('tnt'), 'prime-tnt');
  assert.equal(dispenserBehavior('water_bucket'),
    'place-fluid');
  assert.equal(dispenserBehavior('iron_helmet'), 'equip');
  assert.equal(dispenserBehavior('oak_boat'),
    'place-entity');
  assert.equal(dispenserBehavior('stone'), 'drop');
  const a = createDispenser();
  assert.equal(dispenserSignal(a), 0);
  // Empty: rising edge schedules, fires as a click.
  assert.equal(dispenserPulse(a).reason, 'no-signal');
  let r = dispenserPulse(a, { powered: true });
  assert.equal(r.reason, 'scheduled');
  assert.equal(r.pending, 4);
  assert.equal(dispenserPulse(a,
    { powered: true }).reason, 'held-signal');
  r = tickDispenser(a, 3);
  assert.equal(r.fired, false); assert.equal(r.pending, 1);
  r = tickDispenser(a, 1);
  assert.equal(r.fired, true);
  assert.equal(r.reason, 'empty-click');
  dispenserPulse(a, { powered: false });
  // Loaded: arrows shot, one per activation, rng picks.
  dispenserInsert(a, { id: 'arrow', count: 10 });
  dispenserInsert(a, { id: 'stone', count: 64 });
  assert.equal(a.slots[0].count, 10);
  assert.equal(a.slots[1].count, 64);
  assert.ok(dispenserSignal(a) > 0);
  dispenserPulse(a, { powered: true });
  r = tickDispenser(a, 4, { rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.behavior, 'shoot-arrow');
  assert.equal(a.slots[0].count, 9);
  dispenserPulse(a, { powered: false });
  dispenserPulse(a, { powered: true });
  r = tickDispenser(a, 4,
    { rng: () => 0.99, frontContainer: true });
  assert.equal(r.behavior, 'drop');
  assert.equal(r.destination, 'container');
  assert.equal(a.slots[1].count, 63);
  // Bucket swap and tool stays.
  const b = createDispenser({
    slots: [{ id: 'water_bucket', count: 1 }] });
  r = dispenserFire(b);
  assert.equal(r.behavior, 'place-fluid');
  assert.deepEqual(b.slots[0], { id: 'bucket', count: 1 });
  r = dispenserFire(b, { frontFluid: 'lava' });
  assert.equal(r.behavior, 'collect-fluid');
  assert.deepEqual(b.slots[0],
    { id: 'lava_bucket', count: 1 });
  const c = createDispenser({
    slots: [{ id: 'flint_and_steel', count: 1 }] });
  r = dispenserFire(c);
  assert.equal(r.behavior, 'ignite');
  assert.equal(r.destination, 'stays');
  assert.equal(c.slots[0].count, 1);
  // Full signal and insert overflow.
  const d = createDispenser();
  r = dispenserInsert(d, { id: 'stone', count: 9 * 64 + 5 });
  assert.equal(r.inserted, 9 * 64);
  assert.equal(r.remaining, 5); assert.equal(r.reason, 'partial');
  assert.equal(dispenserSignal(d), 15);
  // Break spills, piston cannot move it.
  r = dispenserBreak(d, { piston: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'piston-immovable');
  r = dispenserBreak(d);
  assert.equal(r.cause, 'break');
  assert.equal(r.drops[0].id, 'dispenser');
  assert.equal(r.drops.length, 10);
  assert.equal(dispenserSignal(d), 0);
  assert.equal(dispenserPulse(d,
    { powered: true }).reason, 'no-dispenser');
});

import { createDropper, dropperInsert, dropperPulse,
  tickDropper, dropperFire, dropperBreak,
  dropperSignal } from './pawcraft.js';
test('dropper use: delay, random slot, plain drop only', () => {
  const a = createDropper();
  assert.equal(dropperSignal(a), 0);
  assert.equal(dropperPulse(a).reason, 'no-signal');
  let r = dropperPulse(a, { powered: true });
  assert.equal(r.reason, 'scheduled');
  assert.equal(r.pending, 4);
  assert.equal(dropperPulse(a,
    { powered: true }).reason, 'held-signal');
  r = tickDropper(a, 3);
  assert.equal(r.fired, false);
  r = tickDropper(a, 1);
  assert.equal(r.fired, true);
  assert.equal(r.reason, 'empty-click');
  dropperPulse(a, { powered: false });
  dropperInsert(a, { id: 'arrow', count: 10 });
  dropperInsert(a, { id: 'tnt', count: 3 });
  assert.ok(dropperSignal(a) > 0);
  dropperPulse(a, { powered: true });
  r = tickDropper(a, 4, { rng: () => 0 });
  assert.equal(r.ok, true);
  assert.equal(r.item.id, 'arrow');
  assert.equal(r.behavior, 'drop');
  assert.equal(r.destination, 'front');
  assert.equal(r.slots[0].count, 9);
  dropperPulse(a, { powered: false });
  dropperPulse(a, { powered: true });
  r = tickDropper(a, 4,
    { rng: () => 0.99, frontContainer: true });
  assert.equal(r.item.id, 'tnt');
  assert.equal(r.behavior, 'drop');
  assert.equal(r.destination, 'container');
  const d = createDropper();
  r = dropperInsert(d, { id: 'stone', count: 9 * 64 + 5 });
  assert.equal(r.inserted, 9 * 64);
  assert.equal(r.remaining, 5);
  assert.equal(dropperSignal(d), 15);
  r = dropperBreak(d, { piston: true });
  assert.equal(r.cause, 'piston-immovable');
  r = dropperBreak(d);
  assert.equal(r.drops[0].id, 'dropper');
  assert.equal(r.drops.length, 10);
  assert.equal(dropperSignal(d), 0);
  assert.equal(dropperPulse(d,
    { powered: true }).reason, 'no-dropper');
  assert.equal(dropperFire(d).reason, 'no-dropper');
});

import { createHopper, hopperInsert, hopperPush,
  hopperPull, hopperPickup, tickHopper, hopperBreak,
  hopperSignal } from './pawcraft.js';
test('hopper use: 8 tick transfer, lock, pickup', () => {
  const a = createHopper({ facing: 'up' });
  assert.equal(a.facing, 'down');
  assert.equal(hopperSignal(a), 0);
  hopperInsert(a, { id: 'stone', count: 70 });
  assert.equal(a.slots[0].count, 64);
  assert.equal(a.slots[1].count, 6);
  const dest = [];
  const insert = (item) => {
    dest.push(item); return 0; };
  let r = tickHopper(a, 1,
    { insert, sourceSlots: [{ id: 'dirt', count: 3 }] });
  assert.equal(r.ok, true);
  assert.equal(r.pushed.id, 'stone');
  assert.equal(r.pulled.id, 'dirt');
  assert.equal(r.cooldown, 8);
  assert.equal(dest.length, 1);
  r = tickHopper(a, 7, { insert });
  assert.equal(r.reason, 'cooldown');
  assert.equal(dest.length, 1);
  r = tickHopper(a, 1, { insert });
  assert.equal(r.ok, true);
  assert.equal(dest.length, 2);
  // Locked: no push, pull or pickup, insert still works.
  const b = createHopper({ powered: true });
  hopperInsert(b, { id: 'iron_ingot', count: 5 });
  assert.equal(hopperPush(b, { insert }).reason,
    'locked');
  assert.equal(hopperPull(b,
    [{ id: 'dirt', count: 1 }]).reason, 'locked');
  assert.equal(hopperPickup(b,
    { id: 'dirt', count: 1 }).reason, 'locked');
  assert.equal(tickHopper(b, 8, { insert }).reason,
    'locked');
  assert.equal(hopperInsert(b,
    { id: 'gold_ingot', count: 2 }).ok, true);
  r = tickHopper(b, 1, { insert, powered: false });
  assert.equal(r.ok, true);
  // Pickup takes as much as fits, rest stays.
  const c = createHopper();
  hopperInsert(c, { id: 'stone', count: 5 * 64 - 4 });
  r = hopperPickup(c, { id: 'stone', count: 10 });
  assert.equal(r.inserted, 4);
  assert.equal(r.remaining, 6);
  assert.equal(hopperSignal(c), 15);
  assert.equal(hopperPickup(c,
    { id: 'dirt', count: 1 }).reason, 'full');
  // Pull skips a source item that cannot fit.
  const d = createHopper();
  hopperInsert(d, { id: 'stone', count: 5 * 64 - 1 });
  const src = [{ id: 'dirt', count: 2 },
    { id: 'stone', count: 2 }];
  r = hopperPull(d, src);
  assert.equal(r.item.id, 'stone');
  assert.equal(src[0].count, 2);
  assert.equal(src[1].count, 1);
  // Full destination keeps the item.
  const e = createHopper();
  hopperInsert(e, { id: 'stone', count: 3 });
  r = hopperPush(e, { insert: () => 1 });
  assert.equal(r.reason, 'destination-full');
  assert.equal(e.slots[0].count, 3);
  r = hopperBreak(e, { piston: true });
  assert.equal(r.cause, 'piston-immovable');
  r = hopperBreak(e);
  assert.equal(r.drops[0].id, 'hopper');
  assert.equal(r.drops.length, 2);
  assert.equal(hopperSignal(e), 0);
  assert.equal(tickHopper(e, 8).reason, 'no-hopper');
});

import { createObserver, observerDetect, tickObserver,
  observerMove, observerBreak, observerSignal,
  OBSERVER_DELAY_TICKS, OBSERVER_PULSE_TICKS,
  OBSERVER_FACINGS } from './pawcraft.js';
test('observer use: detect, delay, pulse, move', () => {
  const a = createObserver();
  assert.equal(a.facing, 'north');
  assert.equal(a.powered, false);
  assert.equal(observerSignal(a), 0);
  for (const f of OBSERVER_FACINGS)
    assert.equal(createObserver({ facing: f }).facing, f);
  assert.equal(createObserver({ facing: 'sideways' })
    .facing, 'north');
  assert.equal(OBSERVER_DELAY_TICKS, 2);
  assert.equal(OBSERVER_PULSE_TICKS, 2);
  // No change in front: nothing scheduled.
  let r = observerDetect(a, { blockChanged: false });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'no-change');
  assert.equal(r.pending, 0);
  // Change: pulse after 2 ticks, on for 2 ticks.
  r = observerDetect(a);
  assert.equal(r.ok, true);
  assert.equal(r.reason, 'detected');
  assert.equal(r.pending, 2);
  assert.equal(r.detections, 1);
  // Cooldown: changes while pending are ignored.
  r = observerDetect(a);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'cooldown');
  assert.equal(a.detections, 1);
  r = tickObserver(a, 1);
  assert.equal(r.reason, 'pending');
  assert.equal(r.powered, false);
  assert.equal(observerSignal(a), 0);
  r = tickObserver(a, 1);
  assert.equal(r.reason, 'powered');
  assert.equal(r.powered, true);
  assert.equal(r.pulseLeft, 2);
  assert.equal(observerSignal(a), 15);
  // Cooldown: changes during the pulse are ignored.
  assert.equal(observerDetect(a).reason, 'cooldown');
  assert.equal(a.detections, 1);
  r = tickObserver(a, 1);
  assert.equal(r.powered, true);
  assert.equal(r.pulseLeft, 1);
  r = tickObserver(a, 1);
  assert.equal(r.reason, 'idle');
  assert.equal(r.powered, false);
  assert.equal(observerSignal(a), 0);
  // Idle ticks and a fresh detection after the pulse.
  assert.equal(tickObserver(a, 5).reason, 'idle');
  assert.equal(observerDetect(a).ok, true);
  assert.equal(a.detections, 2);
  r = tickObserver(a, 4);
  assert.equal(r.reason, 'idle');
  assert.equal(r.powered, false);
  // Piston move: not immovable, move triggers detect.
  const b = createObserver({ facing: 'up' });
  r = observerMove(b);
  assert.equal(r.ok, true);
  assert.equal(r.moved, true);
  assert.equal(r.detected, true);
  assert.equal(r.facing, 'up');
  assert.equal(r.pending, 2);
  r = observerMove(b);
  assert.equal(r.moved, true);
  assert.equal(r.detected, false);
  assert.equal(r.reason, 'moved-cooldown');
  r = observerBreak(b, { piston: true });
  assert.equal(r.cause, 'piston-move');
  assert.equal(r.drops.length, 0);
  assert.equal(b.broken, false);
  // Break drops itself; broken observer is a no-op.
  r = observerBreak(b);
  assert.equal(r.cause, 'break');
  assert.equal(r.drops.length, 1);
  assert.equal(r.drops[0].id, 'observer');
  assert.equal(r.drops[0].count, 1);
  assert.equal(observerSignal(b), 0);
  assert.equal(observerDetect(b).reason, 'no-observer');
  assert.equal(tickObserver(b, 4).reason, 'no-observer');
  assert.equal(observerMove(b).reason, 'no-observer');
  assert.equal(observerMove(b).moved, false);
  assert.equal(observerBreak(b).drops.length, 0);
});

import { createRedstoneLamp, redstoneLampPower,
  tickRedstoneLamp, redstoneLampBreak,
  redstoneLampLight, redstoneLampSignal,
  REDSTONE_LAMP_OFF_DELAY_TICKS,
  REDSTONE_LAMP_LIGHT } from './pawcraft.js';
test('redstone lamp use: instant on, delayed off', () => {
  const a = createRedstoneLamp();
  assert.equal(a.lit, false);
  assert.equal(redstoneLampLight(a), 0);
  assert.equal(REDSTONE_LAMP_LIGHT, 15);
  assert.equal(REDSTONE_LAMP_OFF_DELAY_TICKS, 4);
  assert.equal(redstoneLampSignal(a), 0);
  // Dust pointing away does not activate it.
  let r = redstoneLampPower(a,
    { signal: 11, dustPointsAway: true });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'dust-away');
  assert.equal(a.lit, false);
  // Weakest signal still lights fully, instantly.
  r = redstoneLampPower(a, { signal: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.reason, 'lit');
  assert.equal(r.lit, true);
  assert.equal(r.light, 15);
  assert.equal(r.observerUpdate, true);
  assert.equal(redstoneLampLight(a), 15);
  // Power removed: stays lit 4 game ticks, then dark.
  r = redstoneLampPower(a, { signal: 0 });
  assert.equal(r.reason, 'off-pending');
  assert.equal(r.offPending, 4);
  assert.equal(r.lit, true);
  r = tickRedstoneLamp(a, 3);
  assert.equal(r.reason, 'off-pending');
  assert.equal(r.lit, true);
  assert.equal(r.light, 15);
  r = tickRedstoneLamp(a, 1);
  assert.equal(r.reason, 'dark');
  assert.equal(r.lit, false);
  assert.equal(r.light, 0);
  assert.equal(r.observerUpdate, true);
  // Repowering inside the window cancels switch-off.
  redstoneLampPower(a, { powered: true });
  redstoneLampPower(a, { signal: 0 });
  tickRedstoneLamp(a, 2);
  r = redstoneLampPower(a, { signal: 15 });
  assert.equal(r.reason, 'lit');
  assert.equal(r.offPending, 0);
  r = tickRedstoneLamp(a, 10);
  assert.equal(r.reason, 'lit');
  assert.equal(r.lit, true);
  // Piston moves it, break drops itself, then no-op.
  r = redstoneLampBreak(a, { piston: true });
  assert.equal(r.cause, 'piston-move');
  assert.equal(r.drops.length, 0);
  assert.equal(a.broken, false);
  r = redstoneLampBreak(a);
  assert.equal(r.cause, 'break');
  assert.equal(r.drops[0].id, 'redstone_lamp');
  assert.equal(redstoneLampLight(a), 0);
  assert.equal(redstoneLampPower(a, { signal: 15 })
    .reason, 'no-lamp');
  assert.equal(tickRedstoneLamp(a, 4).reason, 'no-lamp');
  assert.equal(redstoneLampBreak(a).drops.length, 0);
  // Created powered starts lit.
  assert.equal(createRedstoneLamp({ signal: 3 }).lit,
    true);
});

import { createPiston, pistonPower, tickPiston,
  pistonBreak, PISTON_PUSH_LIMIT, PISTON_HARDNESS,
  PISTON_FACINGS } from './pawcraft.js';
test('piston use: push 12, limit, sticky pull', () => {
  assert.equal(PISTON_PUSH_LIMIT, 12);
  assert.equal(PISTON_HARDNESS, 1.5);
  assert.equal(PISTON_FACINGS.length, 6);
  const line = (n, id = 'stone') =>
    Array.from({ length: n }, () => id);
  // 12 blocks push, head takes the first slot.
  let p = createPiston({ facing: 'up',
    front: line(12) });
  assert.equal(p.facing, 'up');
  let r = pistonPower(p, { signal: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.reason, 'extended');
  assert.equal(r.pushed, 12);
  assert.equal(r.extended, true);
  assert.equal(r.front[0], 'piston_head');
  assert.equal(r.front.length, 13);
  // Held signal never repeats, ticks only age it.
  r = pistonPower(p, { signal: 15 });
  assert.equal(r.reason, 'held-extended');
  r = tickPiston(p, 3);
  assert.equal(r.extendedTicks, 3);
  // Normal piston pulls nothing back.
  r = pistonPower(p, { signal: 0 });
  assert.equal(r.reason, 'retracted');
  assert.equal(r.pulled, null);
  assert.equal(r.front[0], null);
  assert.equal(r.front[1], 'stone');
  // 13 movable blocks: fail, nothing moves.
  p = createPiston({ front: line(13) });
  r = pistonPower(p, { signal: 15 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'push-limit-12');
  assert.equal(r.extended, false);
  assert.equal(r.front.length, 13);
  assert.equal(r.front[0], 'stone');
  // Blocker removed plus block update retries.
  r = pistonPower(p, { signal: 15,
    front: line(2), blockUpdate: true });
  assert.equal(r.reason, 'extended');
  assert.equal(r.pushed, 2);
  // Immovable stops it: obsidian, bedrock and an
  // extended piston alike, nothing moves.
  for (const bad of ['obsidian', 'bedrock',
      { id: 'piston', extended: true }]) {
    p = createPiston({ front: ['stone', bad] });
    r = pistonPower(p, { powered: true });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'immovable');
    assert.equal(r.extended, false);
    assert.equal(r.front[0], 'stone');
  }
  // Fragile breaks instead of counting to the limit.
  p = createPiston({ front: ['torch', ...line(12)] });
  r = pistonPower(p, { signal: 15 });
  assert.equal(r.ok, true);
  assert.equal(r.pushed, 12);
  assert.deepEqual(r.brokenBlocks, ['torch']);
  // Sticky pulls one block back, normal does not,
  // glazed terracotta and a short pulse stay.
  p = createPiston({ sticky: true,
    front: ['stone', 'dirt'] });
  pistonPower(p, { signal: 15 });
  r = pistonPower(p, { signal: 0 });
  assert.equal(r.reason, 'retracted-pulled');
  assert.equal(r.pulled, 'stone');
  assert.equal(r.front[0], 'stone');
  assert.equal(r.front[1], null);
  p = createPiston({ sticky: true,
    front: ['glazed_terracotta'] });
  pistonPower(p, { signal: 15 });
  r = pistonPower(p, { signal: 0 });
  assert.equal(r.pulled, null);
  assert.equal(r.front[1], 'glazed_terracotta');
  p = createPiston({ sticky: true,
    front: ['stone'] });
  pistonPower(p, { signal: 15 });
  r = pistonPower(p, { signal: 0, shortPulse: true });
  assert.equal(r.pulled, null);
  assert.equal(r.front[1], 'stone');
  // Quasi-connectivity needs a block update.
  p = createPiston({ front: [] });
  r = pistonPower(p, { signal: 0, quasiSignal: 15,
    blockUpdate: false });
  assert.equal(r.reason, 'quasi-no-update');
  assert.equal(r.extended, false);
  r = pistonPower(p, { signal: 0, quasiSignal: 15 });
  assert.equal(r.reason, 'extended');
  // Break drops itself, sticky drops sticky, head
  // break drops it too, wrong tool drops nothing,
  // extended piston is immovable to another piston.
  p = createPiston({ sticky: true, front: ['stone'] });
  pistonPower(p, { signal: 15 });
  r = pistonBreak(p, { piston: true });
  assert.equal(r.cause, 'piston-immovable');
  assert.equal(r.moved, false);
  r = pistonBreak(p, { head: true });
  assert.equal(r.cause, 'head-break');
  assert.equal(r.drops[0].id, 'sticky_piston');
  assert.equal(pistonPower(p, { signal: 15 })
    .reason, 'no-piston');
  assert.equal(tickPiston(p).reason, 'no-piston');
  assert.equal(pistonBreak(p).drops.length, 0);
  p = createPiston({});
  r = pistonBreak(p, { piston: true });
  assert.equal(r.cause, 'piston-move');
  assert.equal(r.moved, true);
  r = pistonBreak(p, { tool: 'iron_pickaxe' });
  assert.equal(r.drops[0].id, 'piston');
  p = createPiston({});
  r = pistonBreak(p, { tool: 'hand' });
  assert.equal(r.drops.length, 0);
  assert.equal(r.broken, true);
});

import { createRepeater, repeaterPower, tickRepeater,
  repeaterBreak, repeaterUse, repeaterSignal,
  repeaterDelayTicks, REPEATER_HARDNESS,
  REPEATER_BLAST_RESISTANCE, REPEATER_OUTPUT,
  REPEATER_DELAYS, REPEATER_FACINGS }
  from './pawcraft.js';
test('repeater use: delay, diode, lock, pulse', () => {
  assert.equal(REPEATER_HARDNESS, 0);
  assert.equal(REPEATER_BLAST_RESISTANCE, 0);
  assert.equal(REPEATER_OUTPUT, 15);
  assert.deepEqual(REPEATER_DELAYS, [1, 2, 3, 4]);
  assert.equal(REPEATER_FACINGS.length, 4);
  assert.deepEqual([1, 2, 3, 4].map(repeaterDelayTicks),
    [2, 4, 6, 8]);
  // Weak input refreshes to 15 after the delay,
  // front only: sides and back emit nothing.
  let a = createRepeater({ facing: 'east' });
  let r = repeaterPower(a, { signal: 1 });
  assert.equal(r.reason, 'pending');
  assert.equal(r.output, 0);
  r = tickRepeater(a, 1);
  assert.equal(r.powered, false);
  r = tickRepeater(a, 1);
  assert.equal(r.reason, 'on');
  assert.equal(r.output, 15);
  assert.equal(r.observerUpdate, true);
  assert.equal(repeaterSignal(a), 15);
  assert.equal(repeaterSignal(a,
    { direction: 'east' }), 15);
  assert.equal(repeaterSignal(a,
    { direction: 'north' }), 0);
  assert.equal(repeaterSignal(a,
    { direction: 'west' }), 0);
  // Off also waits the delay.
  repeaterPower(a, { signal: 0 });
  r = tickRepeater(a, 1);
  assert.equal(r.powered, true);
  r = tickRepeater(a, 1);
  assert.equal(r.reason, 'off');
  assert.equal(r.output, 0);
  // Diode: side and front power never activate it.
  a = createRepeater({});
  r = repeaterPower(a,
    { signal: 0, sideSignal: 15, frontSignal: 15 });
  assert.equal(r.diodeBlocked, true);
  assert.equal(r.pending, 0);
  r = tickRepeater(a, 10);
  assert.equal(r.powered, false);
  // Right-click cycles delay 1, 2, 3, 4, 1.
  assert.equal(a.delay, 1);
  for (const d of [2, 3, 4, 1]) {
    r = repeaterUse(a);
    assert.equal(r.delay, d);
    assert.equal(r.delayTicks, d * 2);
  }
  // Short pulse is extended to a full delay:
  // delay 4, input on for 2 ticks only, output
  // turns on at tick 8 and off at tick 16.
  a = createRepeater({ delay: 4 });
  repeaterPower(a, { signal: 15 });
  tickRepeater(a, 2);
  repeaterPower(a, { signal: 0 });
  r = tickRepeater(a, 5);
  assert.equal(r.powered, false);
  r = tickRepeater(a, 1);
  assert.equal(r.powered, true);
  assert.equal(r.output, 15);
  r = tickRepeater(a, 7);
  assert.equal(r.powered, true);
  r = tickRepeater(a, 1);
  assert.equal(r.powered, false);
  // Locking holds the state: locked on ignores
  // input off, unlocking re-reads the input.
  a = createRepeater({ delay: 2, powered: true });
  r = repeaterPower(a,
    { signal: 0, lockSignal: 15 });
  assert.equal(r.reason, 'locked');
  assert.equal(r.locked, true);
  r = tickRepeater(a, 20);
  assert.equal(r.powered, true);
  assert.equal(r.output, 15);
  r = repeaterPower(a,
    { signal: 0, lockSignal: 0 });
  assert.equal(r.reason, 'unlocked');
  r = tickRepeater(a, 3);
  assert.equal(r.powered, true);
  r = tickRepeater(a, 1);
  assert.equal(r.powered, false);
  // Locked off ignores input on until unlocked.
  r = repeaterPower(a,
    { signal: 15, lockSignal: 15 });
  assert.equal(r.locked, true);
  r = tickRepeater(a, 20);
  assert.equal(r.powered, false);
  repeaterPower(a, { signal: 15, lockSignal: 0 });
  r = tickRepeater(a, 4);
  assert.equal(r.powered, true);
  // Fragile: piston push or pull drops it, losing
  // support drops it, breaking drops itself.
  a = createRepeater({ powered: true });
  r = repeaterBreak(a, { piston: true });
  assert.equal(r.cause, 'piston-drop');
  assert.equal(r.drops[0].id, 'repeater');
  assert.equal(r.broken, true);
  assert.equal(repeaterSignal(a), 0);
  assert.equal(repeaterPower(a, { signal: 15 })
    .reason, 'no-repeater');
  assert.equal(tickRepeater(a).reason, 'no-repeater');
  assert.equal(repeaterUse(a).reason, 'no-repeater');
  assert.equal(repeaterBreak(a).drops.length, 0);
  a = createRepeater({});
  r = repeaterPower(a,
    { signal: 15, support: false });
  assert.equal(r.reason, 'support-loss');
  assert.equal(r.drops[0].id, 'repeater');
  assert.equal(a.broken, true);
  a = createRepeater({});
  r = repeaterBreak(a, { tool: 'iron_pickaxe' });
  assert.equal(r.cause, 'break');
  assert.equal(r.drops[0].id, 'repeater');
  assert.equal(r.drops[0].count, 1);
});

import { createComparator, comparatorPower,
  tickComparator, comparatorBreak, comparatorUse,
  comparatorSignal, comparatorOutputFor,
  COMPARATOR_HARDNESS, COMPARATOR_BLAST_RESISTANCE,
  COMPARATOR_STACK, COMPARATOR_DELAY_TICKS,
  COMPARATOR_MODES, COMPARATOR_FACINGS }
  from './pawcraft.js';
test('comparator use: compare, subtract, delay', () => {
  assert.equal(COMPARATOR_HARDNESS, 0);
  assert.equal(COMPARATOR_BLAST_RESISTANCE, 0);
  assert.equal(COMPARATOR_STACK, 64);
  assert.equal(COMPARATOR_DELAY_TICKS, 2);
  assert.deepEqual(COMPARATOR_MODES,
    ['compare', 'subtract']);
  assert.equal(COMPARATOR_FACINGS.length, 4);
  assert.equal(comparatorOutputFor(12, 5, 'compare'), 12);
  assert.equal(comparatorOutputFor(12, 12, 'compare'), 12);
  assert.equal(comparatorOutputFor(5, 12, 'compare'), 0);
  assert.equal(comparatorOutputFor(12, 5, 'subtract'), 7);
  assert.equal(comparatorOutputFor(5, 12, 'subtract'), 0);
  assert.equal(comparatorOutputFor(99, -3, 'compare'), 15);
  // Compare: rear passes at full rear strength, but
  // only after the 2 game tick delay, front only.
  let a = createComparator({ facing: 'east' });
  let r = comparatorPower(a,
    { signal: 12, sideSignal: 5 });
  assert.equal(r.target, 12);
  assert.equal(r.output, 0);
  r = tickComparator(a, 1);
  assert.equal(r.output, 0);
  r = tickComparator(a, 1);
  assert.equal(r.output, 12);
  assert.equal(r.powered, true);
  assert.equal(comparatorSignal(a,
    { direction: 'east' }), 12);
  assert.equal(comparatorSignal(a,
    { direction: 'west' }), 0);
  assert.equal(comparatorSignal(a,
    { direction: 'north' }), 0);
  // Stronger side wins and blocks compare output.
  r = comparatorPower(a, { leftSignal: 3,
    rightSignal: 13 });
  assert.equal(r.side, 13);
  assert.equal(r.target, 0);
  r = tickComparator(a, 2);
  assert.equal(r.output, 0);
  // Right-click toggles to subtract: 12 - 13 floors
  // at 0, weaker side gives 12 - 5 = 7.
  r = comparatorUse(a);
  assert.equal(r.mode, 'subtract');
  assert.equal(r.target, 0);
  comparatorPower(a, { sideSignal: 5 });
  r = tickComparator(a, 2);
  assert.equal(r.output, 7);
  // Toggle back to compare: rear 12 >= side 5.
  r = comparatorUse(a);
  assert.equal(r.mode, 'compare');
  assert.equal(r.target, 12);
  r = tickComparator(a, 2);
  assert.equal(r.output, 12);
  // Container behind: caller signal passes through.
  let b = createComparator(
    { containerSignal: 9, mode: 'subtract' });
  comparatorPower(b, { sideSignal: 4 });
  r = tickComparator(b, 2);
  assert.equal(r.output, 5);
  // Clamping and unreported inputs keep last values.
  r = comparatorPower(b, { signal: 99 });
  assert.equal(r.rear, 15);
  assert.equal(r.side, 4);
  assert.equal(r.target, 11);
  // Fragile: piston and support loss drop it,
  // breaking drops itself, broken emits nothing.
  let c = createComparator({ signal: 15 });
  tickComparator(c, 2);
  r = comparatorBreak(c, { piston: true });
  assert.deepEqual(r.drops,
    [{ id: 'comparator', count: 1 }]);
  assert.equal(r.cause, 'piston-drop');
  assert.equal(comparatorSignal(c), 0);
  let d = createComparator({ signal: 15 });
  r = comparatorPower(d, { support: false });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'support-loss');
  assert.equal(r.drops.length, 1);
  let e = createComparator({});
  r = comparatorBreak(e);
  assert.deepEqual(r.drops,
    [{ id: 'comparator', count: 1 }]);
  assert.equal(comparatorUse(e).ok, false);
});

import { createLever, leverUse, leverBreak,
  leverSignal, LEVER_HARDNESS,
  LEVER_BLAST_RESISTANCE, LEVER_STACK,
  LEVER_SIGNAL, LEVER_FACES, LEVER_FACINGS }
  from './pawcraft.js';
test('lever use: toggle, strong and weak, fragile', () => {
  assert.equal(LEVER_HARDNESS, 0.5);
  assert.equal(LEVER_BLAST_RESISTANCE, 0.5);
  assert.equal(LEVER_STACK, 64);
  assert.equal(LEVER_SIGNAL, 15);
  assert.deepEqual(LEVER_FACES,
    ['floor', 'wall', 'ceiling']);
  assert.equal(LEVER_FACINGS.length, 4);
  let a = createLever({ face: 'floor',
    facing: 'north' });
  assert.equal(a.on, false);
  assert.equal(leverSignal(a), 0);
  let r = leverUse(a);
  assert.equal(r.ok, true);
  assert.equal(r.reason, 'on');
  assert.equal(r.output, 15);
  assert.equal(r.strongSignal, 15);
  assert.equal(r.weakSignal, 15);
  assert.equal(r.observerUpdate, true);
  assert.equal(leverSignal(a), 15);
  r = leverUse(a);
  assert.equal(r.reason, 'off');
  assert.equal(r.output, 0);
  assert.equal(r.toggles, 2);
  // Starts on, bad face and facing fall back.
  let b = createLever({ on: true, face: 'side',
    facing: 'up' });
  assert.equal(b.face, 'wall');
  assert.equal(b.facing, 'east');
  assert.equal(leverSignal(b), 15);
  // Projectile and sneak-place never toggle.
  r = leverUse(b, { projectile: true });
  assert.equal(r.ok, false);
  assert.equal(b.on, true);
  r = leverUse(b, { sneaking: true,
    placing: true });
  assert.equal(r.reason, 'placing');
  assert.equal(b.on, true);
  // Fragile: piston and support loss drop it,
  // breaking drops itself, broken emits nothing.
  r = leverBreak(b, { piston: true });
  assert.deepEqual(r.drops,
    [{ id: 'lever', count: 1 }]);
  assert.equal(r.cause, 'piston-drop');
  assert.equal(leverSignal(b), 0);
  assert.equal(leverUse(b).ok, false);
  let c = createLever({ on: true });
  r = leverUse(c, { support: false });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'support-loss');
  assert.equal(r.drops.length, 1);
  let d = createLever({});
  r = leverBreak(d);
  assert.deepEqual(r.drops,
    [{ id: 'lever', count: 1 }]);
  assert.equal(r.cause, 'break');
});

import { createButton, buttonUse, tickButton,
  buttonBreak, buttonSignal, BUTTON_KINDS,
  BUTTON_HARDNESS, BUTTON_BLAST_RESISTANCE,
  BUTTON_STACK, BUTTON_SIGNAL }
  from './pawcraft.js';
test('button use: pulse ticks, arrow, fragile', () => {
  assert.equal(BUTTON_HARDNESS, 0.5);
  assert.equal(BUTTON_BLAST_RESISTANCE, 0.5);
  assert.equal(BUTTON_STACK, 64);
  assert.equal(BUTTON_SIGNAL, 15);
  assert.equal(BUTTON_KINDS.stone.ticks, 10);
  assert.equal(BUTTON_KINDS.wood.ticks, 15);
  assert.equal(
    BUTTON_KINDS.polished_blackstone.ticks, 10);
  // Stone: 15 for exactly 10 ticks, no extend.
  let a = createButton({ face: 'floor',
    facing: 'north' });
  assert.equal(a.id, 'stone_button');
  assert.equal(buttonSignal(a), 0);
  let r = buttonUse(a);
  assert.equal(r.ok, true);
  assert.equal(r.output, 15);
  assert.equal(r.strongSignal, 15);
  assert.equal(r.weakSignal, 15);
  assert.equal(r.ticksLeft, 10);
  assert.equal(r.observerUpdate, true);
  r = buttonUse(a);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'already-pressed');
  assert.equal(a.ticksLeft, 10);
  for (let i = 0; i < 9; i++) tickButton(a);
  assert.equal(buttonSignal(a), 15);
  r = tickButton(a);
  assert.equal(r.reason, 'released');
  assert.equal(r.observerUpdate, true);
  assert.equal(buttonSignal(a), 0);
  assert.equal(tickButton(a).ok, false);
  // Stone ignores projectiles, wood is held by one.
  r = buttonUse(a, { projectile: true });
  assert.equal(r.reason, 'projectile');
  assert.equal(a.pressed, false);
  let b = createButton({ kind: 'wood' });
  assert.equal(b.id, 'oak_button');
  r = buttonUse(b);
  assert.equal(r.ticksLeft, 15);
  for (let i = 0; i < 15; i++) tickButton(b);
  assert.equal(b.pressed, false);
  r = buttonUse(b, { projectile: true });
  assert.equal(r.reason, 'arrow-pressed');
  for (let i = 0; i < 30; i++) tickButton(b);
  assert.equal(buttonSignal(b), 15);
  r = tickButton(b, { arrowStuck: false });
  assert.equal(r.reason, 'released');
  assert.equal(buttonSignal(b), 0);
  // Sneak-place, bad kind fallback, fragile drops.
  r = buttonUse(b, { sneaking: true,
    placing: true });
  assert.equal(r.reason, 'placing');
  let c = createButton({ kind: 'nope',
    face: 'side', facing: 'up' });
  assert.equal(c.kind, 'stone');
  assert.equal(c.face, 'wall');
  r = buttonBreak(c, { piston: true });
  assert.deepEqual(r.drops,
    [{ id: 'stone_button', count: 1 }]);
  assert.equal(buttonUse(c).ok, false);
  let d = createButton({ kind: 'wood' });
  buttonUse(d);
  r = buttonUse(d, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'oak_button', count: 1 }]);
  assert.equal(buttonSignal(d), 0);
});

import { createPressurePlate, pressurePlateUse,
  tickPressurePlate, pressurePlateBreak,
  pressurePlateSignal, PRESSURE_PLATE_KINDS,
  PRESSURE_PLATE_HARDNESS,
  PRESSURE_PLATE_BLAST_RESISTANCE,
  PRESSURE_PLATE_STACK }
  from './pawcraft.js';
test('pressure plate: detect, weighted, release', () => {
  assert.equal(PRESSURE_PLATE_HARDNESS, 0.5);
  assert.equal(PRESSURE_PLATE_BLAST_RESISTANCE, 0.5);
  assert.equal(PRESSURE_PLATE_STACK, 64);
  assert.deepEqual(PRESSURE_PLATE_KINDS.light_weighted.craft,
    ['gold_ingot', 2]);
  assert.deepEqual(PRESSURE_PLATE_KINDS.heavy_weighted.craft,
    ['iron_ingot', 2]);
  // Stone: living only, 15, 20 tick release.
  let a = createPressurePlate({});
  assert.equal(a.id, 'stone_pressure_plate');
  let r = pressurePlateUse(a,
    { entities: ['item', 'arrow'] });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'no-entity');
  r = pressurePlateUse(a,
    { entities: ['item', 'player'] });
  assert.equal(r.output, 15);
  assert.equal(r.strongSignal, 15);
  assert.equal(r.weakSignal, 15);
  assert.equal(r.entities, 1);
  assert.equal(r.height, 0.03125);
  assert.equal(r.observerUpdate, true);
  for (let i = 0; i < 19; i++)
    tickPressurePlate(a, { entities: [] });
  assert.equal(pressurePlateSignal(a), 15);
  r = tickPressurePlate(a, { entities: [] });
  assert.equal(r.reason, 'released');
  assert.equal(pressurePlateSignal(a), 0);
  assert.equal(r.height, 0.0625);
  // Wood: items count, snowballs never do.
  let b = createPressurePlate({ kind: 'wood' });
  r = pressurePlateUse(b, { entities: ['snowball'] });
  assert.equal(r.ok, false);
  r = pressurePlateUse(b, { entities: ['item'] });
  assert.equal(r.output, 15);
  // Weighted: count and ceil(count/10), cap 15,
  // 10 tick release, signal change is an update.
  let c = createPressurePlate(
    { kind: 'light_weighted' });
  r = pressurePlateUse(c, { count: 3 });
  assert.equal(r.output, 3);
  r = tickPressurePlate(c, { count: 20 });
  assert.equal(r.output, 15);
  assert.equal(r.observerUpdate, true);
  for (let i = 0; i < 9; i++)
    tickPressurePlate(c, { count: 0 });
  assert.equal(pressurePlateSignal(c), 15);
  r = tickPressurePlate(c, { count: 0 });
  assert.equal(r.reason, 'released');
  let d = createPressurePlate(
    { kind: 'heavy_weighted' });
  assert.equal(pressurePlateUse(d,
    { count: 10 }).output, 1);
  assert.equal(pressurePlateUse(d,
    { count: 11 }).output, 2);
  assert.equal(pressurePlateUse(d,
    { count: 141 }).output, 15);
  // Fluids safe, piston and support loss drop.
  r = pressurePlateBreak(d, { water: true });
  assert.deepEqual(r.drops, []);
  assert.equal(d.broken, false);
  r = pressurePlateBreak(d, { piston: true });
  assert.deepEqual(r.drops,
    [{ id: 'heavy_weighted_pressure_plate',
      count: 1 }]);
  let e = createPressurePlate({ kind: 'nope' });
  assert.equal(e.kind, 'stone');
  pressurePlateUse(e, { entities: ['mob'] });
  r = pressurePlateUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.equal(pressurePlateSignal(e), 0);
});

import { createRedstoneTorch, redstoneTorchUse,
  tickRedstoneTorch, redstoneTorchUpdate,
  redstoneTorchBreak, redstoneTorchSignal,
  REDSTONE_TORCH_ID, REDSTONE_TORCH_CRAFT,
  REDSTONE_TORCH_YIELD, REDSTONE_TORCH_HARDNESS,
  REDSTONE_TORCH_BLAST_RESISTANCE,
  REDSTONE_TORCH_STACK, REDSTONE_TORCH_SIGNAL,
  REDSTONE_TORCH_LIGHT_LIT,
  REDSTONE_TORCH_LIGHT_UNLIT,
  REDSTONE_TORCH_DELAY_TICKS,
  REDSTONE_TORCH_BURNOUT_TOGGLES,
  REDSTONE_TORCH_BURNOUT_WINDOW }
  from './pawcraft.js';
test('redstone torch: invert, delay, burnout', () => {
  assert.equal(REDSTONE_TORCH_ID,
    'redstone_torch');
  assert.deepEqual(REDSTONE_TORCH_CRAFT,
    ['redstone_dust', 'stick']);
  assert.equal(REDSTONE_TORCH_YIELD, 1);
  assert.equal(REDSTONE_TORCH_HARDNESS, 0);
  assert.equal(REDSTONE_TORCH_BLAST_RESISTANCE, 0);
  assert.equal(REDSTONE_TORCH_STACK, 64);
  assert.equal(REDSTONE_TORCH_SIGNAL, 15);
  assert.equal(REDSTONE_TORCH_LIGHT_LIT, 7);
  assert.equal(REDSTONE_TORCH_LIGHT_UNLIT, 0);
  assert.equal(REDSTONE_TORCH_DELAY_TICKS, 2);
  assert.equal(REDSTONE_TORCH_BURNOUT_TOGGLES, 8);
  assert.equal(REDSTONE_TORCH_BURNOUT_WINDOW, 60);
  // Ceiling and missing support refuse.
  let bad = createRedstoneTorch(
    { face: 'ceiling' });
  assert.equal(bad.placed, false);
  assert.equal(redstoneTorchSignal(bad), 0);
  assert.equal(redstoneTorchUse(bad,
    { attachmentPowered: false }).reason,
    'ceiling-refused');
  bad = createRedstoneTorch({ support: false });
  assert.equal(bad.placed, false);
  assert.equal(redstoneTorchUse(bad, {}).reason,
    'no-support');
  // Lit: 15 strong above, weak sides, never
  // the attachment block, light 7.
  let a = createRedstoneTorch({ face: 'side' });
  let r = redstoneTorchUse(a,
    { attachmentPowered: false });
  assert.equal(r.reason, 'held');
  assert.equal(r.lit, true);
  assert.equal(r.output, 15);
  assert.equal(r.strongSignal, 15);
  assert.equal(r.weakSignal, 15);
  assert.equal(r.attachmentSignal, 0);
  assert.equal(r.light, 7);
  assert.equal(r.observerUpdate, false);
  // Attachment power: off after exactly 2
  // game ticks, not before; held input does
  // not retoggle or extend the delay.
  r = redstoneTorchUse(a,
    { attachmentPowered: true });
  assert.equal(r.reason, 'scheduled');
  assert.equal(r.pendingTicks, 2);
  r = tickRedstoneTorch(a,
    { attachmentPowered: true });
  assert.equal(r.reason, 'pending');
  assert.equal(r.lit, true);
  assert.equal(redstoneTorchSignal(a), 15);
  r = redstoneTorchUse(a,
    { attachmentPowered: true });
  assert.equal(r.reason, 'pending');
  assert.equal(r.pendingTicks, 1);
  r = tickRedstoneTorch(a);
  assert.equal(r.reason, 'turned-off');
  assert.equal(r.lit, false);
  assert.equal(r.output, 0);
  assert.equal(r.light, 0);
  assert.equal(r.observerUpdate, true);
  assert.equal(r.toggles, 1);
  for (let i = 0; i < 5; i++)
    tickRedstoneTorch(a,
      { attachmentPowered: true });
  assert.equal(a.totalToggles, 1);
  assert.equal(a.lit, false);
  // Power removed: back on after 2 ticks.
  redstoneTorchUse(a, { attachmentPowered: false });
  tickRedstoneTorch(a);
  assert.equal(a.lit, false);
  r = tickRedstoneTorch(a);
  assert.equal(r.reason, 'turned-on');
  assert.equal(r.output, 15);
  assert.equal(r.light, 7);
  // Burnout: the 9th toggle inside 60 ticks.
  let b = createRedstoneTorch({});
  let powered = false;
  for (let i = 0; i < 9; i++) {
    powered = !powered;
    redstoneTorchUse(b,
      { attachmentPowered: powered });
    tickRedstoneTorch(b);
    r = tickRedstoneTorch(b);
  }
  assert.equal(r.reason, 'burned-out');
  assert.equal(b.burnedOut, true);
  assert.equal(b.fizz, true);
  assert.equal(b.lit, false);
  assert.equal(redstoneTorchSignal(b), 0);
  assert.equal(r.light, 0);
  assert.equal(r.toggles, 9);
  // Input ignored while burned out; a block
  // update while powered does not recover it.
  assert.equal(b.attachmentPowered, true);
  r = redstoneTorchUpdate(b,
    { attachmentPowered: true });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'burned-out-powered');
  assert.equal(b.burnedOut, true);
  r = redstoneTorchUse(b,
    { attachmentPowered: false });
  assert.equal(r.reason, 'burned-out');
  assert.equal(b.lit, false);
  // Block update unpowered relights, clears
  // the toggle history.
  r = redstoneTorchUpdate(b,
    { attachmentPowered: false });
  assert.equal(r.reason, 'recovered');
  assert.equal(r.lit, true);
  assert.equal(r.output, 15);
  assert.equal(r.light, 7);
  assert.equal(r.toggles, 0);
  assert.equal(r.fizz, false);
  assert.equal(r.observerUpdate, true);
  // Drops: piston, water, support loss and
  // break drop itself; lava destroys, no drop.
  let c = createRedstoneTorch({});
  r = redstoneTorchBreak(c, { piston: true });
  assert.deepEqual(r.drops,
    [{ id: 'redstone_torch', count: 1 }]);
  assert.equal(redstoneTorchSignal(c), 0);
  assert.equal(r.output, 0);
  c = createRedstoneTorch({});
  r = redstoneTorchBreak(c, { water: true });
  assert.deepEqual(r.drops,
    [{ id: 'redstone_torch', count: 1 }]);
  c = createRedstoneTorch({});
  r = redstoneTorchUse(c, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'redstone_torch', count: 1 }]);
  assert.equal(redstoneTorchSignal(c), 0);
  c = createRedstoneTorch({});
  r = redstoneTorchBreak(c, {});
  assert.deepEqual(r.drops,
    [{ id: 'redstone_torch', count: 1 }]);
  c = createRedstoneTorch({});
  r = redstoneTorchBreak(c, { lava: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'lava-destroyed');
  assert.equal(redstoneTorchSignal(c), 0);
});

import { createTripwireHook, tripwireHookUse,
  tickTripwireHook, tripwireHookBreak,
  tripwireHookSignal, TRIPWIRE_HOOK_ID,
  TRIPWIRE_HOOK_CRAFT, TRIPWIRE_HOOK_YIELD,
  TRIPWIRE_HOOK_HARDNESS,
  TRIPWIRE_HOOK_BLAST_RESISTANCE,
  TRIPWIRE_HOOK_STACK, TRIPWIRE_HOOK_SIGNAL,
  TRIPWIRE_HOOK_MIN_STRING,
  TRIPWIRE_HOOK_MAX_STRING,
  TRIPWIRE_HOOK_BREAK_PULSE_TICKS }
  from './pawcraft.js';
test('tripwire hook: arm, trigger, shears', () => {
  assert.equal(TRIPWIRE_HOOK_ID, 'tripwire_hook');
  assert.deepEqual(TRIPWIRE_HOOK_CRAFT,
    ['iron_ingot', 'stick', 'planks']);
  assert.equal(TRIPWIRE_HOOK_YIELD, 2);
  assert.equal(TRIPWIRE_HOOK_HARDNESS, 0);
  assert.equal(TRIPWIRE_HOOK_BLAST_RESISTANCE, 0);
  assert.equal(TRIPWIRE_HOOK_STACK, 64);
  assert.equal(TRIPWIRE_HOOK_SIGNAL, 15);
  assert.equal(TRIPWIRE_HOOK_MIN_STRING, 1);
  assert.equal(TRIPWIRE_HOOK_MAX_STRING, 40);
  assert.equal(TRIPWIRE_HOOK_BREAK_PULSE_TICKS, 10);
  // No support: not placed, no signal.
  let bad = createTripwireHook(
    { support: false });
  assert.equal(tripwireHookSignal(bad), 0);
  assert.equal(tripwireHookUse(bad,
    { stringLength: 3 }).reason, 'no-support');
  // Circuit validity: 1..40 string, facing
  // pair, straight, same level.
  let a = createTripwireHook({ facing: 'east' });
  for (const opts of [{ stringLength: 0 },
      { stringLength: 41 },
      { stringLength: 3, oppositeFacing: false },
      { stringLength: 3, straight: false },
      { stringLength: 3, sameLevel: false }]) {
    const r = tripwireHookUse(a, opts);
    assert.equal(r.reason, 'invalid-circuit');
    assert.equal(r.armed, false);
    assert.equal(r.output, 0);
  }
  let r = tripwireHookUse(a, { stringLength: 40 });
  assert.equal(r.reason, 'armed');
  assert.equal(r.output, 0);
  // Touch triggers 15, held stays, clear stops.
  r = tripwireHookUse(a, { entityTouching: true });
  assert.equal(r.reason, 'triggered');
  assert.equal(r.output, 15);
  assert.equal(r.strongSignal, 15);
  assert.equal(tripwireHookSignal(a), 15);
  r = tripwireHookUse(a, { entityTouching: true });
  assert.equal(r.reason, 'held');
  assert.equal(r.observerUpdate, false);
  r = tripwireHookUse(a, { entityTouching: false });
  assert.equal(r.reason, 'released');
  assert.equal(r.output, 0);
  // Unarmed touch does nothing.
  let b = createTripwireHook({});
  r = tripwireHookUse(b, { entityTouching: true });
  assert.equal(r.reason, 'not-armed');
  assert.equal(r.output, 0);
  // String broken without shears: 10 tick
  // pulse, then disarmed.
  tripwireHookUse(b, { stringLength: 1 });
  r = tripwireHookUse(b, { stringBroken: true });
  assert.equal(r.reason, 'string-broken-pulse');
  assert.equal(r.output, 15);
  assert.equal(r.armed, false);
  for (let i = 0; i < 9; i++) {
    r = tickTripwireHook(b);
    assert.equal(r.output, 15);
  }
  r = tickTripwireHook(b);
  assert.equal(r.reason, 'pulse-ended');
  assert.equal(r.output, 0);
  // Shears cut silently, even while triggered.
  let c = createTripwireHook({});
  tripwireHookUse(c, { stringLength: 5 });
  tripwireHookUse(c, { entityTouching: true });
  r = tripwireHookUse(c,
    { stringBroken: true, shears: true });
  assert.equal(r.reason, 'disarmed-shears');
  assert.equal(r.output, 0);
  assert.equal(r.armed, false);
  // Drops: piston, water, support, break drop
  // itself; lava destroys, no drop, no signal.
  for (const opts of [{ piston: true },
      { water: true }, {}]) {
    const d = createTripwireHook({});
    tripwireHookUse(d, { stringLength: 2 });
    tripwireHookUse(d, { entityTouching: true });
    r = tripwireHookBreak(d, opts);
    assert.deepEqual(r.drops,
      [{ id: 'tripwire_hook', count: 1 }]);
    assert.equal(r.output, 0);
    assert.equal(tripwireHookSignal(d), 0);
  }
  const e = createTripwireHook({});
  r = tripwireHookUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'tripwire_hook', count: 1 }]);
  const f = createTripwireHook({});
  r = tripwireHookBreak(f, { lava: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'lava-destroyed');
});

import { createPoweredRail, poweredRailUse,
  poweredRailBreak, poweredRailActive,
  POWERED_RAIL_ID, POWERED_RAIL_YIELD,
  POWERED_RAIL_HARDNESS,
  POWERED_RAIL_PROPAGATION } from './pawcraft.js';
test('powered rail: power, boost, brake', () => {
  assert.equal(POWERED_RAIL_ID, 'powered_rail');
  assert.equal(POWERED_RAIL_YIELD, 6);
  assert.equal(POWERED_RAIL_HARDNESS, 0.7);
  assert.equal(POWERED_RAIL_PROPAGATION, 8);
  const bad = createPoweredRail(
    { support: false });
  assert.equal(poweredRailActive(bad), false);
  assert.equal(poweredRailUse(bad,
    { power: true }).reason, 'no-support');
  const a = createPoweredRail({});
  let r = poweredRailUse(a,
    { cartSpeed: 0.2 });
  assert.equal(r.reason, 'braked');
  assert.equal(r.cartSpeed, 0);
  r = poweredRailUse(a, { signal: 15 });
  assert.equal(r.reason, 'powered');
  assert.equal(r.active, true);
  r = poweredRailUse(a, { cartSpeed: 0.2 });
  assert.equal(r.reason, 'boosted');
  assert.ok(Math.abs(r.cartSpeed - 0.26) < 1e-9);
  r = poweredRailUse(a, { cartSpeed: -0.39 });
  assert.ok(Math.abs(r.cartSpeed + 0.4) < 1e-9);
  r = poweredRailUse(a, { cartSpeed: 0 });
  assert.equal(r.reason, 'still-no-block');
  r = poweredRailUse(a,
    { cartSpeed: 0, facingBlock: true,
      awayDir: -1 });
  assert.equal(r.reason, 'launched');
  assert.ok(r.cartSpeed < 0);
  const b = createPoweredRail({});
  r = poweredRailUse(b, { propagatedFrom: 8 });
  assert.equal(r.reason, 'propagated');
  r = poweredRailUse(b, { propagatedFrom: 9 });
  assert.equal(r.reason, 'unpowered');
  assert.equal(r.active, false);
  const s = createPoweredRail(
    { slanted: true });
  poweredRailUse(s, { power: true });
  r = poweredRailUse(s,
    { cartSpeed: 0, downhillDir: 1 });
  assert.equal(r.reason, 'launched');
  for (const opts of [{ piston: true },
      { water: true }, {}]) {
    const d = createPoweredRail({});
    poweredRailUse(d, { power: true });
    r = poweredRailBreak(d, opts);
    assert.deepEqual(r.drops,
      [{ id: 'powered_rail', count: 1 }]);
    assert.equal(poweredRailActive(d), false);
  }
  const e = createPoweredRail({});
  r = poweredRailUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'powered_rail', count: 1 }]);
  const f = createPoweredRail({});
  r = poweredRailBreak(f, { lava: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'lava-destroyed');
});

import { createDetectorRail, detectorRailUse,
  detectorRailBreak, detectorRailSignal,
  detectorRailComparator, DETECTOR_RAIL_ID,
  DETECTOR_RAIL_YIELD, DETECTOR_RAIL_HARDNESS }
  from './pawcraft.js';
test('detector rail: cart signal, comparator', () => {
  assert.equal(DETECTOR_RAIL_ID, 'detector_rail');
  assert.equal(DETECTOR_RAIL_YIELD, 6);
  assert.equal(DETECTOR_RAIL_HARDNESS, 0.7);
  const bad = createDetectorRail(
    { support: false });
  assert.equal(detectorRailSignal(bad), 0);
  assert.equal(detectorRailUse(bad,
    { cart: true }).reason, 'no-support');
  const a = createDetectorRail({});
  let r = detectorRailUse(a, {});
  assert.equal(r.signal, 0);
  r = detectorRailUse(a, { cart: true });
  assert.equal(r.reason, 'cart-detected');
  assert.equal(r.signal, 15);
  assert.equal(r.powersAdjacentRails, true);
  assert.equal(r.observerUpdate, true);
  assert.equal(r.comparator, 0);
  r = detectorRailUse(a, { cartFullness: 0.5 });
  assert.equal(r.comparator, 8);
  assert.equal(detectorRailComparator(a), 8);
  r = detectorRailUse(a, { cartFullness: 1 });
  assert.equal(r.comparator, 15);
  r = detectorRailUse(a, { cart: false });
  assert.equal(r.reason, 'cart-left');
  assert.equal(r.signal, 0);
  assert.equal(r.comparator, 0);
  for (const opts of [{ piston: true },
      { water: true }, {}]) {
    const d = createDetectorRail({});
    detectorRailUse(d, { cart: true });
    r = detectorRailBreak(d, opts);
    assert.deepEqual(r.drops,
      [{ id: 'detector_rail', count: 1 }]);
    assert.equal(detectorRailSignal(d), 0);
  }
  const e = createDetectorRail({});
  r = detectorRailUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'detector_rail', count: 1 }]);
  const f = createDetectorRail({});
  r = detectorRailBreak(f, { lava: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'lava-destroyed');
});

import { createActivatorRail, activatorRailUse,
  activatorRailBreak, activatorRailActive,
  ACTIVATOR_RAIL_ID, ACTIVATOR_RAIL_YIELD,
  ACTIVATOR_RAIL_CRAFT_COUNTS }
  from './pawcraft.js';
test('activator rail: eject, prime, hopper, command', () => {
  assert.equal(ACTIVATOR_RAIL_ID, 'activator_rail');
  assert.equal(ACTIVATOR_RAIL_YIELD, 6);
  assert.deepEqual(ACTIVATOR_RAIL_CRAFT_COUNTS,
    { iron_ingot: 6, stick: 2, redstone_torch: 1 });
  const bad = createActivatorRail({ support: false });
  assert.equal(activatorRailUse(bad,
    { power: true }).reason, 'no-support');
  const a = createActivatorRail({});
  let r = activatorRailUse(a,
    { cartType: 'minecart', rider: true });
  assert.equal(r.reason, 'inactive-pass');
  assert.equal(r.ejected, false);
  r = activatorRailUse(a,
    { cartType: 'hopper_minecart',
      hopperEnabled: false });
  assert.equal(r.reason, 'hopper-enabled');
  assert.equal(r.hopperEnabled, true);
  r = activatorRailUse(a, { propagatedFrom: 8 });
  assert.equal(r.reason, 'propagated');
  assert.equal(activatorRailActive(a), true);
  assert.equal(activatorRailUse(a,
    { propagatedFrom: 9 }).reason, 'unpowered');
  activatorRailUse(a, { power: true });
  r = activatorRailUse(a,
    { cartType: 'minecart', rider: true });
  assert.equal(r.reason, 'rider-ejected');
  assert.equal(r.ejected, true);
  r = activatorRailUse(a,
    { cartType: 'tnt_minecart' });
  assert.equal(r.primed, true);
  assert.equal(r.fuseTicks, 80);
  r = activatorRailUse(a,
    { cartType: 'hopper_minecart' });
  assert.equal(r.hopperEnabled, false);
  r = activatorRailUse(a,
    { cartType: 'command_block_minecart' });
  assert.equal(r.commandRuns, true);
  assert.equal(r.commandIntervalTicks, 4);
  for (const opts of [{ piston: true },
      { water: true }, {}]) {
    const d = createActivatorRail({});
    activatorRailUse(d, { power: true });
    r = activatorRailBreak(d, opts);
    assert.deepEqual(r.drops,
      [{ id: 'activator_rail', count: 1 }]);
    assert.equal(activatorRailActive(d), false);
  }
  const e = createActivatorRail({});
  r = activatorRailUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops,
    [{ id: 'activator_rail', count: 1 }]);
  const f = createActivatorRail({});
  r = activatorRailBreak(f, { lava: true });
  assert.deepEqual(r.drops, []);
  assert.equal(r.cause, 'lava-destroyed');
});

import { createRail, railUse, railBreak, railCurved,
  RAIL_ID, RAIL_YIELD, RAIL_CRAFT_COUNTS } from './pawcraft.js';
test('rail: curve, cart friction, fragile', () => {
  assert.equal(RAIL_ID, 'rail');
  assert.equal(RAIL_YIELD, 16);
  assert.deepEqual(RAIL_CRAFT_COUNTS, { iron_ingot: 6, stick: 1 });
  assert.equal(railUse(createRail({ support: false }),
    { speed: 1 }).reason, 'no-support');
  const a = createRail({ shape: 'south-east' });
  assert.equal(railCurved(a), true);
  let r = railUse(a, { cartType: 'minecart', rider: true, speed: 8 });
  assert.equal(r.reason, 'cart-pass');
  assert.ok(r.nextSpeed < 8 && r.nextSpeed > 7.9);
  r = railUse(a, { cartType: 'minecart', speed: 8 });
  assert.ok(r.nextSpeed < 7.7);
  assert.equal(railUse(a, { speed: 0 }).reason, 'cart-stopped');
  assert.equal(railUse(a, { shape: 'ascending-north' }).reason, 'reshaped');
  assert.equal(railCurved(a), false);
  assert.equal(railUse(a, { shape: 'loop' }).reason, 'bad-shape');
  for (const opts of [{ piston: true }, { water: true }, {}]) {
    const d = createRail({});
    assert.deepEqual(railBreak(d, opts).drops, [{ id: 'rail', count: 1 }]);
  }
  const e = createRail({});
  r = railUse(e, { support: false });
  assert.equal(r.reason, 'support-loss');
  assert.deepEqual(r.drops, [{ id: 'rail', count: 1 }]);
  assert.deepEqual(railBreak(createRail({}), { lava: true }).drops, []);
});

import { createMinecart, minecartUse, minecartBreak,
  MINECART_ID, MINECART_STACK, MINECART_MAX_SPEED,
  MINECART_CRAFT_COUNTS, MINECART_VARIANTS }
  from './pawcraft.js';
test('minecart: place on rail, ride, cap, drop', () => {
  assert.equal(MINECART_ID, 'minecart');
  assert.equal(MINECART_STACK, 1);
  assert.equal(MINECART_MAX_SPEED, 8);
  assert.deepEqual(MINECART_CRAFT_COUNTS, { iron_ingot: 5 });
  assert.equal(MINECART_VARIANTS.tnt, 'tnt_minecart');
  const a = createMinecart({});
  assert.equal(minecartUse(a, { place: true }).reason,
    'needs-rail');
  assert.equal(minecartUse(a, { ride: 'jan' }).reason,
    'not-placed');
  let r = minecartUse(a, { place: true, onRail: true });
  assert.equal(r.reason, 'placed');
  r = minecartUse(a, { ride: 'jan' });
  assert.equal(r.reason, 'riding');
  assert.equal(minecartUse(a, { ride: 'mob' }).reason,
    'occupied');
  r = minecartUse(a, { speed: 99 });
  assert.equal(r.speed, 8);
  r = minecartUse(a, { speed: -99 });
  assert.equal(r.speed, -8);
  assert.equal(minecartUse(a, { dismount: true }).reason,
    'dismounted');
  const v = createMinecart({ variant: 'chest', onRail: true });
  assert.equal(v.id, 'chest_minecart');
  assert.equal(minecartUse(v, { ride: 'jan' }).reason,
    'variant-not-rideable');
  assert.deepEqual(minecartBreak(v, { cactus: true }).drops,
    [{ id: 'chest_minecart', count: 1 }]);
  assert.deepEqual(minecartBreak(createMinecart(
    { onRail: true }), { arrow: true }).drops,
    [{ id: 'minecart', count: 1 }]);
  assert.deepEqual(minecartBreak(createMinecart(
    { onRail: true }), { creative: true }).drops, []);
});

import { createChestMinecart, chestMinecartUse,
  chestMinecartBreak, chestMinecartSignal,
  CHEST_MINECART_ID, CHEST_MINECART_CRAFT,
  CHEST_MINECART_SLOTS, CHEST_MINECART_STACK }
  from './pawcraft.js';
test('chest minecart: 27 slots, signal, spill', () => {
  assert.equal(CHEST_MINECART_ID, 'chest_minecart');
  assert.deepEqual(CHEST_MINECART_CRAFT,
    ['chest', 'minecart']);
  assert.equal(CHEST_MINECART_SLOTS, 27);
  assert.equal(CHEST_MINECART_STACK, 1);
  const a = createChestMinecart({});
  assert.equal(chestMinecartUse(a, { open: true }).reason,
    'not-placed');
  assert.equal(chestMinecartUse(a, { place: true }).reason,
    'needs-rail');
  assert.equal(chestMinecartUse(a,
    { place: true, onRail: true }).reason, 'placed');
  assert.equal(chestMinecartUse(a, { ride: 'jan' }).reason,
    'not-rideable');
  assert.equal(chestMinecartSignal(a), 0);
  let r = chestMinecartUse(a,
    { insert: { id: 'cobblestone', count: 64 } });
  assert.equal(r.reason, 'inserted');
  assert.equal(r.signal, 1);
  r = chestMinecartUse(a,
    { dropperInsert: { id: 'cobblestone', count: 64 } });
  assert.equal(r.slots[1].count, 64);
  r = chestMinecartUse(a, { hopperExtract: true });
  assert.deepEqual(r.taken,
    { id: 'cobblestone', count: 1, maxStack: 64 });
  assert.equal(r.slots[0].count, 63);
  assert.equal(chestMinecartUse(a, { open: true }).reason,
    'opened');
  const full = createChestMinecart({ onRail: true,
    slots: Array(27).fill({ id: 'stone', count: 64 }) });
  assert.equal(chestMinecartSignal(full), 15);
  assert.ok(chestMinecartUse(full, { speed: 8 }).speed <
    chestMinecartUse(createChestMinecart(
      { onRail: true }), { speed: 8 }).speed);
  assert.deepEqual(chestMinecartBreak(a).drops,
    [{ id: 'chest_minecart', count: 1 },
     { id: 'cobblestone', count: 63 },
     { id: 'cobblestone', count: 64 }]);
});

import { createFurnaceMinecart, furnaceMinecartUse,
  furnaceMinecartBreak, FURNACE_MINECART_ID,
  FURNACE_MINECART_CRAFT, FURNACE_MINECART_FUEL_TICKS,
  FURNACE_MINECART_FUEL_MAX, FURNACE_MINECART_SPEED }
  from './pawcraft.js';
test('furnace minecart: coal only, 3600 ticks, 4 m/s', () => {
  assert.equal(FURNACE_MINECART_ID, 'furnace_minecart');
  assert.deepEqual(FURNACE_MINECART_CRAFT,
    ['furnace', 'minecart']);
  assert.equal(FURNACE_MINECART_FUEL_TICKS, 3600);
  assert.equal(FURNACE_MINECART_SPEED, 4);
  const a = createFurnaceMinecart({});
  assert.equal(furnaceMinecartUse(a,
    { fuel: 'coal' }).reason, 'not-placed');
  assert.equal(furnaceMinecartUse(a,
    { place: true }).reason, 'needs-rail');
  assert.equal(furnaceMinecartUse(a,
    { place: true, onRail: true }).reason, 'placed');
  assert.equal(furnaceMinecartUse(a,
    { ride: 'jan' }).reason, 'not-rideable');
  assert.equal(furnaceMinecartUse(a,
    { open: true }).reason, 'no-gui');
  assert.equal(furnaceMinecartUse(a,
    { fuel: 'coal_block' }).reason, 'invalid-fuel');
  assert.equal(furnaceMinecartUse(a,
    { fuel: 'blaze_rod' }).reason, 'invalid-fuel');
  let r = furnaceMinecartUse(a,
    { fuel: 'charcoal', direction: 'west' });
  assert.equal(r.reason, 'fueled');
  assert.equal(r.fuelTicks, 3600);
  assert.equal(r.speed, 4);
  assert.equal(r.direction, 'west');
  r = furnaceMinecartUse(a, { speed: 8, terrain: 'downhill' });
  assert.equal(r.speed, 4);
  r = furnaceMinecartUse(a, { pullCarts: 9, pushCarts: 2 });
  assert.equal(r.pulled, 4);
  assert.equal(r.pushed, 2);
  r = furnaceMinecartUse(a, { tick: 3600 });
  assert.equal(r.reason, 'fuel-empty');
  assert.equal(r.distance, 720);
  assert.equal(r.speed, 0);
  const full = createFurnaceMinecart({ onRail: true,
    fuelTicks: FURNACE_MINECART_FUEL_MAX });
  assert.equal(furnaceMinecartUse(full,
    { fuel: 'coal' }).fuelTicks, 32767);
  assert.deepEqual(furnaceMinecartBreak(a).drops,
    [{ id: 'furnace_minecart', count: 1 }]);
});

import { createHopperMinecart, hopperMinecartUse,
  hopperMinecartBreak, hopperMinecartSignal,
  HOPPER_MINECART_ID, HOPPER_MINECART_CRAFT,
  HOPPER_MINECART_SLOTS, HOPPER_MINECART_HEALTH }
  from './pawcraft.js';
test('hopper minecart: collect, pull, activator lock', () => {
  assert.equal(HOPPER_MINECART_ID, 'hopper_minecart');
  assert.deepEqual(HOPPER_MINECART_CRAFT,
    ['hopper', 'minecart']);
  assert.equal(HOPPER_MINECART_SLOTS, 5);
  assert.equal(HOPPER_MINECART_HEALTH, 4);
  const a = createHopperMinecart({});
  assert.equal(hopperMinecartUse(a,
    { collect: { id: 'stone', count: 1 } }).reason,
    'not-placed');
  assert.equal(hopperMinecartUse(a,
    { place: true }).reason, 'needs-rail');
  assert.equal(hopperMinecartUse(a,
    { place: true, onRail: true }).reason, 'placed');
  assert.equal(hopperMinecartUse(a,
    { ride: 'jan' }).reason, 'not-rideable');
  assert.equal(hopperMinecartUse(a,
    { open: true }).reason, 'opened');
  assert.equal(hopperMinecartSignal(a), 0);
  // Collects near drops, skips far and delayed ones.
  const drops = [{ id: 'cobblestone', count: 64, dx: 0.5 },
    { id: 'dirt', count: 10, dx: 3 },
    { id: 'sand', count: 10, pickupDelay: 0.5 }];
  let r = hopperMinecartUse(a, { collect: drops });
  assert.equal(r.reason, 'collected');
  assert.equal(r.collected, 64);
  assert.equal(drops[0].count, 0);
  assert.equal(drops[1].count, 10);
  assert.equal(drops[2].count, 10);
  // Pulls 1 per tick from the container above.
  const above = [{ id: 'iron_ingot', count: 3 }];
  r = hopperMinecartUse(a, { pullFrom: above });
  assert.equal(r.reason, 'pulled');
  assert.equal(above[0].count, 2);
  // Powered activator rail disables, unpowered enables.
  const rail = createActivatorRail({});
  activatorRailUse(rail, { power: true });
  r = hopperMinecartUse(a, { activator:
    activatorRailUse(rail, { cartType: 'hopper_minecart' }) });
  assert.equal(r.reason, 'disabled');
  assert.equal(hopperMinecartUse(a,
    { collect: { id: 'stone', count: 1 } }).reason,
    'disabled');
  assert.equal(hopperMinecartUse(a,
    { pullFrom: above }).reason, 'disabled');
  // Dropper insert and hopper extract still work locked.
  assert.equal(hopperMinecartUse(a,
    { dropperInsert: { id: 'stone', count: 1 } }).reason,
    'inserted');
  assert.equal(hopperMinecartUse(a,
    { hopperExtract: true }).taken.count, 1);
  activatorRailUse(rail, { power: false });
  r = hopperMinecartUse(a, { activator:
    activatorRailUse(rail, { cartType: 'hopper_minecart' }) });
  assert.equal(r.reason, 'enabled');
  const full = createHopperMinecart({ onRail: true,
    slots: Array(5).fill({ id: 'stone', count: 64 }) });
  assert.equal(hopperMinecartSignal(full), 15);
  assert.ok(hopperMinecartUse(full, { speed: 8 }).speed <
    hopperMinecartUse(createHopperMinecart(
      { onRail: true }), { speed: 8 }).speed);
  assert.deepEqual(hopperMinecartBreak(a).drops,
    [{ id: 'hopper_minecart', count: 1 },
     { id: 'cobblestone', count: 63 },
     { id: 'iron_ingot', count: 1 },
     { id: 'stone', count: 1 }]);
});

import { createCommandBlockMinecart,
  commandBlockMinecartUse, commandBlockMinecartBreak,
  commandBlockMinecartSignal } from './pawcraft.js';
import { createTntMinecart, tntMinecartUse,
  tntMinecartBreak, TNT_MINECART_ID,
  TNT_MINECART_CRAFT, TNT_MINECART_STACK,
  TNT_MINECART_WIDTH, TNT_MINECART_HEIGHT,
  TNT_MINECART_HEALTH, TNT_MINECART_FUSE_TICKS,
  TNT_MINECART_RANDOM_FUSE_MAX_TICKS,
  TNT_MINECART_BASE_POWER, TNT_MINECART_MAX_POWER }
  from './pawcraft.js';
test('tnt minecart: prime, fuse, instant, power', () => {
  assert.equal(TNT_MINECART_ID, 'tnt_minecart');
  assert.deepEqual(TNT_MINECART_CRAFT,
    ['tnt', 'minecart']);
  assert.equal(TNT_MINECART_STACK, 1);
  assert.equal(TNT_MINECART_WIDTH, 0.98);
  assert.equal(TNT_MINECART_HEIGHT, 0.7);
  assert.equal(TNT_MINECART_HEALTH, 4);
  assert.equal(TNT_MINECART_FUSE_TICKS, 80);
  assert.equal(TNT_MINECART_RANDOM_FUSE_MAX_TICKS, 39);
  assert.equal(TNT_MINECART_BASE_POWER, 4);
  assert.equal(TNT_MINECART_MAX_POWER, 11.5);
  const a = createTntMinecart({});
  assert.equal(tntMinecartUse(a,
    { activatorRail: true }).reason, 'not-placed');
  assert.equal(tntMinecartUse(a,
    { place: true }).reason, 'needs-rail');
  assert.equal(tntMinecartUse(a,
    { place: true, onRail: true }).reason, 'placed');
  assert.equal(tntMinecartUse(a,
    { ride: 'jan' }).reason, 'not-rideable');
  assert.equal(tntMinecartUse(a,
    { linkFurnace: true }).reason,
    'cannot-link-furnace');
  // Speed clamps to the minecart cap, bounce flips.
  assert.equal(tntMinecartUse(a, { speed: 99 }).speed, 8);
  assert.equal(tntMinecartUse(a,
    { bounce: true }).speed, -8);
  assert.equal(tntMinecartUse(a, { speed: 5 }).reason,
    'rolling');
  // Unpowered activator rail does nothing, powered
  // primes with the 80 tick fuse.
  assert.equal(tntMinecartUse(a,
    { activatorRail: false }).reason,
    'activator-inactive');
  let r = tntMinecartUse(a, { activatorRail: true });
  assert.equal(r.reason, 'primed');
  assert.equal(r.primeCause, 'activator');
  assert.equal(r.fuseTicks, 80);
  assert.equal(r.fuseSeconds, 4);
  // Speed 5 caps the bonus: power 4 to 11.5.
  assert.equal(r.powerMin, 4);
  assert.equal(r.powerMax, 11.5);
  assert.equal(r.railProtected, true);
  // Re-priming keeps the running fuse.
  assert.equal(tntMinecartUse(a,
    { fire: true, rng: () => 0 }).reason,
    'already-primed');
  r = tntMinecartUse(a, { ticks: 79 });
  assert.equal(r.reason, 'ticking');
  assert.equal(r.fuseTicks, 1);
  r = tntMinecartUse(a,
    { tick: true, rng: () => 0.5 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.power, 7.75);
  assert.equal(r.exploded, true);
  assert.deepEqual(r.drops, []);
  // Activator detonation spares rail and support.
  assert.equal(r.destroysRail, false);
  assert.equal(r.destroysSupport, false);
  assert.equal(tntMinecartUse(a,
    { activatorRail: true }).reason,
    'no-tnt-minecart');
  assert.deepEqual(tntMinecartBreak(a).drops, []);
  // Activator result object from activatorRailUse.
  const rail = createActivatorRail({});
  activatorRailUse(rail, { power: true });
  const b = createTntMinecart({ onRail: true });
  r = tntMinecartUse(b, { activator:
    activatorRailUse(rail, { cartType: 'tnt_minecart' }) });
  assert.equal(r.reason, 'primed');
  assert.equal(r.fuseTicks, 80);
  // Stationary: no velocity bonus, power stays 4.
  assert.equal(r.powerMax, 4);
  r = tntMinecartUse(b, { ticks: 80, rng: () => 1 });
  assert.equal(r.power, 4);
  // Damage priming: random fuse 0 to 39 ticks.
  const c = createTntMinecart({ onRail: true });
  tntMinecartUse(c, { speed: 2 });
  r = tntMinecartUse(c, { fire: true, rng: () => 0.5 });
  assert.equal(r.reason, 'primed');
  assert.equal(r.primeCause, 'fire');
  assert.equal(r.fuseTicks, 20);
  assert.equal(r.powerMax, 7);
  r = tntMinecartUse(c, { ticks: 20, rng: () => 1 });
  assert.equal(r.power, 7);
  assert.equal(r.destroysRail, true);
  // Random fuse 0 detonates at once.
  const d = createTntMinecart({ onRail: true });
  r = tntMinecartUse(d, { lava: true, rng: () => 0 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.cause, 'lava');
  // Destroyed while moving primes, stationary does not.
  const e = createTntMinecart({ onRail: true });
  assert.equal(tntMinecartUse(e,
    { destroyedWhileMoving: true }).reason, 'not-moving');
  tntMinecartUse(e, { speed: 1 });
  r = tntMinecartBreak(e,
    { destroyed: true, rng: () => 0.975 });
  assert.equal(r.reason, 'primed');
  assert.equal(r.fuseTicks, 39);
  assert.deepEqual(r.drops, []);
  // Primed cart drops nothing when broken.
  assert.deepEqual(tntMinecartBreak(e).drops, []);
  // Fall over 3 blocks off rails: instant, factor
  // is fall distance over 10.
  const f = createTntMinecart({ onRail: true });
  r = tntMinecartUse(f,
    { fall: { fallDistance: 3, onRail: false } });
  assert.equal(r.reason, 'landed');
  r = tntMinecartUse(f,
    { fall: { fallDistance: 10, onRail: true } });
  assert.equal(r.reason, 'landed');
  r = tntMinecartUse(f, { fallDistance: 50,
    landOnRail: false, rng: () => 1 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.cause, 'fall');
  assert.equal(r.velocityFactor, 5);
  assert.equal(r.power, 11.5);
  // Fast corner and pressed-instant causes.
  const g = createTntMinecart({ onRail: true });
  assert.equal(tntMinecartUse(g,
    { cornerCrash: 'solid', fast: false }).reason,
    'not-fast');
  tntMinecartUse(g, { speed: 4 });
  r = tntMinecartUse(g,
    { cornerCrash: 'entity', rng: () => 0 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.power, 4);
  const h = createTntMinecart({ onRail: true });
  assert.equal(tntMinecartUse(h,
    { pressedInto: 'block' }).reason, 'no-velocity');
  tntMinecartUse(h, { speed: 2 });
  r = tntMinecartUse(h,
    { pressedInto: 'entity', rng: () => 1 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.cause, 'pressed');
  assert.equal(r.power, 7);
  // Flaming arrow: instant, arrow speed is factor.
  const i = createTntMinecart({ onRail: true });
  assert.equal(tntMinecartUse(i,
    { arrowSpeed: 3 }).reason, 'arrow-not-flaming');
  r = tntMinecartUse(i,
    { flamingArrow: { speed: 3 }, rng: () => 1 });
  assert.equal(r.reason, 'detonated');
  assert.equal(r.cause, 'flaming-arrow');
  assert.equal(r.power, 8.5);
  // Normal break drops 1 TNT minecart.
  const j = createTntMinecart({ onRail: true });
  assert.deepEqual(tntMinecartBreak(j).drops,
    [{ id: 'tnt_minecart', count: 1 }]);
  const k = createTntMinecart({ onRail: true });
  assert.deepEqual(
    tntMinecartBreak(k, { creative: true }).drops, []);
});

test('command block minecart use', () => {
  const a = createCommandBlockMinecart({});
  let r = commandBlockMinecartUse(a,
    { place: true, onRail: false });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'needs-rail');
  r = commandBlockMinecartUse(a, { craft: true });
  assert.equal(r.reason, 'no-recipe');
  r = commandBlockMinecartUse(a,
    { place: true, onRail: true,
      position: { x: 1, y: 64, z: 2 } });
  assert.equal(r.reason, 'placed');
  assert.equal(r.rarity, 'epic');
  assert.equal(commandBlockMinecartUse(a,
    { ride: true }).reason, 'not-rideable');
  // Empty command on activator: success 0, no runs.
  r = commandBlockMinecartUse(a,
    { activatorRail: true, ticks: 12 });
  assert.equal(r.reason, 'no-command');
  assert.equal(r.ran, 0);
  assert.equal(r.successCount, 0);
  // Editing needs an operator.
  assert.equal(commandBlockMinecartUse(a,
    { setCommand: 'say hi', operator: false }).reason,
    'needs-operator');
  r = commandBlockMinecartUse(a,
    { setCommand: 'say hi', operator: true });
  assert.equal(r.command, 'say hi');
  // Every 4 ticks: 12 ticks is 3 runs, remainder kept.
  const seen = [];
  r = commandBlockMinecartUse(a,
    { activatorRail: true, ticks: 13,
      now: 100,
      execute: (cmd, pos) => {
        seen.push([cmd, pos.x]);
        return { successCount: 7, output: 'hi' };
      } });
  assert.equal(r.reason, 'command-ran');
  assert.equal(r.ran, 3);
  assert.equal(r.executions, 3);
  assert.equal(r.activatorTicks, 1);
  assert.equal(r.successCount, 7);
  assert.equal(r.lastOutput, 'hi');
  assert.equal(r.lastOutputAt, 100);
  assert.deepEqual(seen,
    [['say hi', 1], ['say hi', 1], ['say hi', 1]]);
  // 3 more ticks complete the carried-over interval.
  r = commandBlockMinecartUse(a,
    { activatorRail: true, ticks: 3,
      result: { successCount: 20, output: 'more' } });
  assert.equal(r.ran, 1);
  assert.equal(r.successCount, 20);
  // Detector comparator signal caps at 15, no update.
  r = commandBlockMinecartUse(a, { detectorRail: true });
  assert.equal(r.signal, 15);
  assert.equal(commandBlockMinecartSignal(a), 15);
  // Unpowered activator resets the interval, no runs.
  r = commandBlockMinecartUse(a,
    { activatorRail: true, ticks: 2,
      result: { successCount: 1 } });
  assert.equal(r.reason, 'activator-waiting');
  r = commandBlockMinecartUse(a,
    { activatorRail: false, ticks: 40 });
  assert.equal(r.reason, 'activator-inactive');
  assert.equal(r.activatorTicks, 0);
  assert.equal(r.successCount, 20);
  // TrackOutput off: LastOutput not stored.
  commandBlockMinecartUse(a, { trackOutput: false });
  r = commandBlockMinecartUse(a,
    { activatorRail: true, ticks: 4,
      result: { successCount: 2, output: 'hidden' } });
  assert.equal(r.lastOutput, 'more');
  assert.equal(r.successCount, 2);
  // Break drops only a plain minecart.
  assert.deepEqual(commandBlockMinecartBreak(a).drops,
    [{ id: 'minecart', count: 1 }]);
  const b = createCommandBlockMinecart({ onRail: true });
  assert.deepEqual(
    commandBlockMinecartBreak(b, { creative: true }).drops,
    []);
});

import { createSpawnerMinecart,
  spawnerMinecartUse, spawnerMinecartBreak }
  from './pawcraft.js';
test('spawner minecart use', () => {
  const a = createSpawnerMinecart({});
  let r = spawnerMinecartUse(a,
    { place: true, onRail: false });
  assert.equal(r.reason, 'needs-rail');
  assert.equal(spawnerMinecartUse(a,
    { craft: true }).reason, 'no-recipe');
  assert.equal(spawnerMinecartUse(a,
    { give: true }).reason, 'summon-only');
  r = spawnerMinecartUse(a,
    { place: true, onRail: true,
      position: { x: 5, y: 64, z: 5 } });
  assert.equal(r.reason, 'placed');
  assert.equal(r.entity, 'pig');
  assert.equal(r.delay, 20);
  assert.equal(spawnerMinecartUse(a,
    { ride: true }).reason, 'not-rideable');
  // Spawn eggs cannot set it; commands can.
  assert.equal(spawnerMinecartUse(a,
    { spawnEgg: 'zombie' }).reason, 'egg-cannot-set');
  assert.equal(spawnerMinecartUse(a,
    { setEntity: 'zombie' }).reason,
    'needs-command-or-nbt');
  r = spawnerMinecartUse(a,
    { setEntity: 'zombie', command: true });
  assert.equal(r.entity, 'zombie');
  // Player beyond 16 or spectator: inactive,
  // delay does not count down.
  r = spawnerMinecartUse(a,
    { ticks: 20, playerDistance: 17 });
  assert.equal(r.reason, 'inactive');
  assert.equal(r.delay, 20);
  r = spawnerMinecartUse(a,
    { ticks: 20, playerDistance: 0, spectator: true });
  assert.equal(r.reason, 'inactive');
  // In range: 19 ticks count, tick 20 spawns 4
  // and resets delay to 200..799 (rng 0 -> 200).
  r = spawnerMinecartUse(a,
    { ticks: 19, playerDistance: 16 });
  assert.equal(r.reason, 'counting');
  assert.equal(r.delay, 1);
  r = spawnerMinecartUse(a,
    { ticks: 1, playerDistance: 0, rng: () => 0 });
  assert.equal(r.reason, 'spawned');
  assert.equal(r.spawned, 4);
  assert.equal(r.totalSpawned, 4);
  assert.equal(r.delay, 200);
  // No valid spot: retries every tick, no reset.
  const b = createSpawnerMinecart(
    { onRail: true, delay: 0 });
  r = spawnerMinecartUse(b,
    { ticks: 1, validSpots: 0, rng: () => 0 });
  assert.equal(r.reason, 'no-valid-spot');
  assert.equal(r.delay, 0);
  r = spawnerMinecartUse(b,
    { ticks: 1, validSpots: 2, rng: () => 0.999 });
  assert.equal(r.spawned, 2);
  assert.equal(r.delay, 799);
  // Nearby cap 6: nothing spawns, delay resets.
  const c = createSpawnerMinecart(
    { onRail: true, delay: 0 });
  r = spawnerMinecartUse(c,
    { ticks: 1, nearby: 6, rng: () => 0 });
  assert.equal(r.reason, 'nearby-cap');
  assert.equal(r.spawned, 0);
  assert.equal(r.delay, 200);
  // Delay -1 resets once a player is in range.
  const d = createSpawnerMinecart(
    { onRail: true, delay: -1 });
  r = spawnerMinecartUse(d,
    { ticks: 1, playerDistance: 99, rng: () => 0 });
  assert.equal(r.reason, 'inactive');
  r = spawnerMinecartUse(d, { ticks: 1, rng: () => 0 });
  assert.equal(r.reason, 'delay-reset');
  assert.equal(r.delay, 200);
  // Break drops only a plain minecart.
  assert.deepEqual(spawnerMinecartBreak(a).drops,
    [{ id: 'minecart', count: 1 }]);
  const e = createSpawnerMinecart({ onRail: true });
  assert.deepEqual(
    spawnerMinecartBreak(e, { creative: true }).drops,
    []);
});

import { createBoat, boatUse, boatBreak,
  BOAT_SURFACES } from './pawcraft.js';
test('boat use', () => {
  const a = createBoat({});
  assert.equal(boatUse(a,
    { craft: { wood: 'crimson', count: 5 } }).reason,
    'nether-planks-cannot');
  assert.equal(boatUse(a,
    { craft: { wood: 'oak', count: 4 } }).reason,
    'needs-5-planks');
  let r = boatUse(a,
    { craft: { wood: 'bamboo', count: 5 } });
  assert.equal(r.id, 'bamboo_raft');
  assert.equal(r.raft, true);
  assert.equal(boatUse(a, { ride: 'jan' }).reason,
    'not-placed');
  r = boatUse(a, { place: true });
  assert.equal(r.reason, 'placed');
  // Two riders max, third refused.
  assert.equal(boatUse(a, { ride: 'jan' }).reason,
    'riding');
  // Java: player-ridden boat picks up no mob.
  assert.equal(boatUse(a,
    { board: { id: 'villager', width: 0.6 } }).reason,
    'player-ridden-no-pickup');
  assert.equal(boatUse(a, { ride: 'debil' }).reason,
    'riding');
  assert.equal(boatUse(a, { ride: 'pedal' }).reason,
    'full');
  assert.equal(boatUse(a, { lead: true }).reason,
    'leashed-no-effect');
  assert.equal(boatUse(a, { fall: 30 }).fallDamage, 0);
  r = boatUse(a, { dismount: 'jan' });
  assert.equal(r.left, 'jan');
  boatUse(a, { dismount: 'debil' });
  // Mob rules: narrower than 1.375, not aquatic.
  assert.equal(boatUse(a,
    { board: { id: 'horse', width: 1.4 } }).reason,
    'mob-too-wide');
  assert.equal(boatUse(a,
    { board: { id: 'squid', width: 0.8,
      aquatic: true } }).reason, 'mob-cannot-ride');
  r = boatUse(a,
    { board: { id: 'villager', width: 0.6 } });
  assert.equal(r.passengerCount, 1);
  assert.equal(boatUse(a, { lead: true }).reason,
    'leashed');
  // Rowing converges to wiki top speeds.
  const w = createBoat({ placed: true });
  r = boatUse(w, { ticks: 300, surface: 'water',
    row: { forward: true } });
  assert.ok(Math.abs(r.speed - 8) < 0.01);
  const ice = createBoat({ placed: true });
  r = boatUse(ice, { ticks: 600, surface: 'ice',
    row: { forward: true } });
  assert.ok(Math.abs(r.speed - 40) < 0.1);
  const blue = createBoat({ placed: true });
  r = boatUse(blue, { ticks: 900, surface: 'blue_ice',
    row: { forward: true } });
  assert.ok(Math.abs(r.speed - 72.72) < 0.1);
  const land = createBoat({ placed: true });
  r = boatUse(land, { ticks: 300, surface: 'land',
    row: { forward: true } });
  assert.ok(Math.abs(r.speed - 2) < 0.01);
  // Reverse thrust is one eighth: top 1 m/s water.
  const back = createBoat({ placed: true });
  r = boatUse(back, { ticks: 300, surface: 'water',
    row: { backward: true } });
  assert.ok(Math.abs(r.speed - 1) < 0.01);
  assert.equal(BOAT_SURFACES.blue_ice.slipperiness,
    0.989);
  // Magma bubbles sink and expel, soul sand refloats.
  r = boatUse(a, { ticks: 1, bubbleColumn: 'magma' });
  assert.equal(r.reason, 'sank');
  assert.deepEqual(r.expelled, ['villager']);
  assert.equal(boatUse(a, { ride: 'jan' }).reason,
    'sunken');
  r = boatUse(a, { ticks: 1, bubbleColumn: 'soul_sand',
    surface: 'water' });
  assert.equal(r.sunken, false);
  // Damage: 4 HP exactly survives (40, not over),
  // decays 1 per tick, over 4 breaks into the item.
  const d = createBoat({ wood: 'spruce', placed: true });
  r = boatUse(d, { hit: 4 });
  assert.equal(r.reason, 'damaged');
  assert.equal(r.damage, 40);
  r = boatUse(d, { ticks: 10, surface: 'water' });
  assert.equal(r.damage, 30);
  r = boatUse(d, { hit: 1.1 });
  assert.equal(r.reason, 'destroyed');
  assert.deepEqual(r.drops,
    [{ id: 'spruce_boat', count: 1 }]);
  const e = createBoat({ placed: true });
  assert.deepEqual(
    boatBreak(e, { creative: true }).drops, []);
  const f = createBoat({ placed: true });
  assert.deepEqual(boatBreak(f, { lava: true }).drops,
    []);
});

import { createChestBoat, chestBoatUse,
  chestBoatBreak } from './pawcraft.js';
test('chest boat use', () => {
  const a = createChestBoat({});
  assert.equal(chestBoatUse(a,
    { craft: { boat: 'oak_boat' } }).reason,
    'needs-chest');
  assert.equal(chestBoatUse(a,
    { craft: { boat: 'chest', chest: true } }).reason,
    'needs-boat');
  let r = chestBoatUse(a,
    { craft: { boat: 'birch_boat', chest: true } });
  assert.equal(r.id, 'birch_chest_boat');
  assert.equal(r.slotCount, 27);
  assert.equal(r.yield, 1);
  const raft = createChestBoat({});
  r = chestBoatUse(raft,
    { craft: { boat: 'bamboo_raft', chest: 1 } });
  assert.equal(r.id, 'bamboo_chest_raft');
  assert.equal(r.raft, true);
  assert.equal(chestBoatUse(a, { ride: 'jan' }).reason,
    'not-placed');
  chestBoatUse(a, { place: true });
  // Plain open refused, sneak opens, piglins anger.
  assert.equal(chestBoatUse(a, { open: true }).reason,
    'sneak-to-open');
  r = chestBoatUse(a, { sneakUse: true });
  assert.equal(r.reason, 'opened');
  assert.equal(r.piglinsAngered, true);
  assert.equal(chestBoatUse(a,
    { open: 'inventory' }).reason, 'not-aboard');
  // Insert stacks to 64 then spills to next slot.
  r = chestBoatUse(a,
    { insert: { id: 'cobblestone', count: 70 } });
  assert.equal(r.items, 70);
  assert.equal(r.slots[0].count, 64);
  assert.equal(r.slots[1].count, 6);
  r = chestBoatUse(a, { hopperExtract: true });
  assert.equal(r.taken.count, 1);
  assert.equal(r.items, 69);
  // Chest takes the second seat: 1 passenger max.
  assert.equal(chestBoatUse(a, { ride: 'jan' }).reason,
    'riding');
  assert.equal(chestBoatUse(a, { ride: 'debil' }).reason,
    'chest-takes-seat');
  r = chestBoatUse(a, { open: 'inventory' });
  assert.equal(r.reason, 'opened');
  // Rows like a plain boat: water top 8 m/s.
  r = chestBoatUse(a, { ticks: 300, surface: 'water',
    row: { forward: true } });
  assert.ok(Math.abs(r.speed - 8) < 0.01);
  // Magma bubbles sink and expel the one rider.
  r = chestBoatUse(a, { ticks: 1, bubbleColumn: 'magma' });
  assert.equal(r.reason, 'sank');
  assert.deepEqual(r.expelled, ['jan']);
  chestBoatUse(a, { ticks: 1, bubbleColumn: 'soul_sand',
    surface: 'water' });
  // Over 4 HP breaks: chest boat plus contents drop.
  r = chestBoatUse(a, { hit: 4.1 });
  assert.equal(r.reason, 'destroyed');
  assert.deepEqual(r.drops,
    [{ id: 'birch_chest_boat', count: 1 },
     { id: 'cobblestone', count: 63 },
     { id: 'cobblestone', count: 6 }]);
  assert.equal(r.piglinsAngered, true);
  const e = createChestBoat({ placed: true,
    slots: [{ id: 'diamond', count: 3 }] });
  assert.deepEqual(
    chestBoatBreak(e, { creative: true }).drops, []);
  const f = createChestBoat({ wood: 'oak',
    placed: true });
  assert.deepEqual(chestBoatBreak(f).drops,
    [{ id: 'oak_chest_boat', count: 1 }]);
});

import { createArmorStand, armorStandUse,
  armorStandBreak, armorStandSlotFor }
  from './pawcraft.js';
test('armor stand use', () => {
  const a = createArmorStand({});
  assert.equal(armorStandUse(a,
    { craft: { stick: 5, smooth_stone_slab: 1 } })
    .reason, 'needs-6-sticks');
  assert.equal(armorStandUse(a,
    { craft: { stick: 6, stone_slab: 1 } }).reason,
    'needs-smooth-stone-slab');
  let r = armorStandUse(a,
    { craft: { stick: 6, smooth_stone_slab: 1 } });
  assert.equal(r.reason, 'crafted');
  assert.equal(r.yield, 1);
  assert.equal(armorStandUse(a,
    { equip: 'iron_helmet' }).reason, 'not-placed');
  // Facing snaps to 8 directions.
  r = armorStandUse(a, { place: true, facingDeg: 100 });
  assert.equal(r.facingDeg, 90);
  assert.equal(armorStandSlotFor('elytra'), 'chest');
  assert.equal(armorStandSlotFor('zombie_head'), 'head');
  // No arms in Java: a sword cannot be held.
  assert.equal(armorStandUse(a,
    { equip: 'diamond_sword' }).reason, 'no-arms');
  for (const id of ['iron_helmet', 'iron_chestplate',
      'iron_leggings', 'iron_boots'])
    r = armorStandUse(a, { equip: id });
  assert.equal(r.worn, 4);
  // Equip swaps, elytra replaces chestplate.
  r = armorStandUse(a, { equip: 'elytra' });
  assert.equal(r.slot, 'chest');
  assert.equal(r.taken.id, 'iron_chestplate');
  // Dispenser equips wearables, refuses a sword.
  r = armorStandUse(a, { dispenser: 'carved_pumpkin' });
  assert.equal(r.slot, 'head');
  assert.equal(r.taken.id, 'iron_helmet');
  assert.equal(armorStandUse(a,
    { dispenser: 'diamond_sword' }).ok, false);
  // Empty-hand take by aimed slot.
  r = armorStandUse(a, { take: 'feet' });
  assert.equal(r.taken.id, 'iron_boots');
  assert.equal(armorStandUse(a,
    { take: 'feet' }).reason, 'slot-empty');
  r = armorStandUse(a, { nameTag: 'Jan' });
  assert.equal(r.name, 'Jan');
  // Cactus does nothing, first hit wobbles only.
  assert.equal(armorStandUse(a,
    { cause: 'cactus' }).reason, 'cactus-no-damage');
  r = armorStandUse(a, { hit: true });
  assert.equal(r.reason, 'wobbling');
  assert.deepEqual(r.drops, []);
  // Second quick hit breaks: stand plus worn drop.
  r = armorStandUse(a, { hit: true, quick: true });
  assert.equal(r.reason, 'broken');
  assert.deepEqual(r.drops.map((d) => d.id),
    ['armor_stand', 'carved_pumpkin', 'elytra',
     'iron_leggings']);
  // Arms from commands hold items in main hand.
  const b = createArmorStand({ placed: true,
    arms: true });
  r = armorStandUse(b, { equip: 'diamond_sword' });
  assert.equal(r.slot, 'mainhand');
  // Explosion drops equipment, not the stand.
  r = armorStandUse(b, { cause: 'explosion' });
  assert.deepEqual(r.drops.map((d) => d.id),
    ['diamond_sword']);
  const c = createArmorStand({ placed: true,
    equipment: { head: { id: 'iron_helmet',
      count: 1 } } });
  r = armorStandBreak(c);
  assert.deepEqual(r.drops.map((d) => d.id),
    ['armor_stand', 'iron_helmet']);
});

import { createItemFrame, itemFrameUse, itemFrameBreak,
  itemFrameSignal, ITEM_FRAME_STACK } from './pawcraft.js';
test('item frame use', () => {
  const f = createItemFrame();
  assert.equal(ITEM_FRAME_STACK, 64);
  assert.equal(itemFrameUse(f, { craft: { stick: 7, leather: 1 } }).ok, false);
  assert.equal(itemFrameUse(f, { craft: { stick: 8, leather: 1, dirt: 1 } }).ok, false);
  assert.equal(itemFrameUse(f, { craft: { stick: 8, leather: 1 } }).yield, 1);
  assert.equal(itemFrameUse(f, { craft: { item_frame: 1 }, glow: true }).ok, false);
  assert.equal(itemFrameUse(f, { craft: { item_frame: 1, glow_ink_sac: 1 }, glow: true }).output, 'glow_item_frame');
  assert.equal(itemFrameUse(f, { craft: { stick: 8, leather: 1 }, invisible: true }).ok, false);
  assert.equal(itemFrameUse(f, { place: true, face: 'up' }).reason, 'needs-support');
  assert.equal(itemFrameUse(f, { place: true, support: true, face: 'bad' }).ok, false);
  for (const face of ['north', 'south', 'east', 'west', 'up', 'down'])
    assert.equal(itemFrameUse(createItemFrame(), { place: true, support: true, face }).face, face);
  itemFrameUse(f, { place: true, support: true, face: 'down' });
  assert.equal(itemFrameSignal(f), 0);
  let r = itemFrameUse(f, { item: { id: 'diamond', count: 42 } });
  assert.equal(r.consumed, 1); assert.equal(r.item.count, 1);
  assert.equal(itemFrameUse(f, { pickBlock: true }).picked.id, 'diamond');
  for (let n = 1; n <= 8; n++) {
    assert.equal(itemFrameSignal(f), n);
    r = itemFrameUse(f, {});
  }
  assert.equal(r.rotation, 0); assert.equal(r.signal, 1);
  r = itemFrameUse(f, { hit: true });
  assert.equal(r.reason, 'popped'); assert.deepEqual(r.drops, [{ id: 'diamond', count: 1 }]);
  assert.equal(r.signal, 0); assert.equal(r.rotation, 0);
  assert.deepEqual(itemFrameUse(f, { hit: true }).drops, [{ id: 'item_frame', count: 1 }]);
  const map = createItemFrame({ placed: true });
  itemFrameUse(map, { item: 'filled_map' });
  r = itemFrameUse(map, {});
  assert.equal(r.visualDegrees, 90); assert.equal(r.signal, 2);
  assert.equal(r.mapFillsFace && r.mapMarker, true);
  r = itemFrameUse(map, { support: false });
  assert.deepEqual(r.drops.map(d => d.id), ['item_frame', 'filled_map']);
  const glow = createItemFrame({ placed: true, glow: true, invisible: true });
  r = itemFrameUse(glow, { item: 'stone' });
  assert.equal(r.fullBright && r.borderHidden && r.invisible, true); assert.equal(r.light, 0);
  assert.deepEqual(itemFrameBreak(glow).drops.map(d => d.id), ['glow_item_frame', 'stone']);
  for (const cause of ['explosion', 'fire', 'lava'])
    assert.deepEqual(itemFrameUse(createItemFrame({ placed: true, item: { id: 'stone' } }), { cause }).drops, []);
  assert.deepEqual(itemFrameUse(createItemFrame({ placed: true, item: { id: 'stone' } }), { hit: true, creative: true }).drops, []);
});


test('template game save preserves inventory slots, player and dropped items', () => {
  const inventory = createInventory(3);
  inventory.slots[0] = { id: 'stone', count: 5 };
  inventory.slots[7] = { id: 'stone', count: 4 };
  inventory.slots[40] = { id: 'torch', count: 8 };
  const state = { inventory, player: { x: 8, y: 0, z: 0 },
    drops: [createItemEntity('log', 3, { x: 10, y: 0, z: 0 }, { thrown: true, tier: 'oak', age: 4 })] };
  assert.deepEqual(importGameSave(exportGameSave(state)), { valid: true, reason: null, state });
});

test('template game save rejects corrupt, incompatible and invalid data', () => {
  const state = { inventory: createInventory(), player: { x: 5, y: 0, z: 0 }, drops: [] };
  const good = JSON.parse(exportGameSave(state));
  assert.equal(importGameSave('{').reason, 'json');
  assert.equal(importGameSave(' '.repeat(MAX_GAME_SAVE_BYTES + 1)).reason, 'size');
  for (const mutate of [
    d => { d.version = 2; },
    d => { d.inventory.slots.pop(); },
    d => { d.inventory.slots[0] = { id: 'stone', count: -1 }; },
    d => { d.inventory.selected = 9; },
    d => { d.player.x = 100; },
    d => { d.drops.push({ id: 'log', count: 1 }); },
  ]) {
    const bad = structuredClone(good); mutate(bad);
    assert.deepEqual(importGameSave(JSON.stringify(bad)), { valid: false, reason: 'schema', state: null });
  }
});

test('template local save restores progress and preserves a previous save on invalid state', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const state = { inventory: createInventory(), player: { x: 5, y: 0, z: 0 }, drops: [] };
  state.inventory.slots[0] = { id: 'stone', count: 12 };
  assert.equal(loadLocalGame(storage).reason, 'empty');
  assert.equal(saveLocalGame(storage, state), null);
  assert.deepEqual(loadLocalGame(storage).state, state);
  const saved = data.get(LOCAL_SAVE_KEY);
  state.player.x = 100;
  assert.equal(saveLocalGame(storage, state), 'schema');
  assert.equal(data.get(LOCAL_SAVE_KEY), saved);
  data.set(LOCAL_SAVE_KEY, '{');
  assert.equal(loadLocalGame(storage).reason, 'json');
});

test('template local save handles blocked or full storage', () => {
  const storage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('full'); } };
  const state = { inventory: createInventory(), player: { x: 5, y: 0, z: 0 }, drops: [] };
  assert.equal(loadLocalGame(storage).reason, 'storage');
  assert.equal(saveLocalGame(storage, state), 'storage');
  assert.equal(loadLocalGame(undefined).reason, 'storage');
});

test('template local save can replace a corrupt save after storage recovers', () => {
  let value = '{';
  let blocked = true;
  const storage = {
    getItem: () => value,
    setItem: (_key, next) => { if (blocked) throw Error('full'); value = next; },
  };
  const state = { inventory: createInventory(), player: { x: 5, y: 0, z: 0 }, drops: [] };
  state.inventory.slots[0] = { id: 'log', count: 4 };
  assert.equal(loadLocalGame(storage).reason, 'json');
  assert.equal(saveLocalGame(storage, state), 'storage');
  assert.equal(value, '{');
  blocked = false;
  assert.equal(saveLocalGame(storage, state), null);
  assert.deepEqual(loadLocalGame(storage).state, state);
});
