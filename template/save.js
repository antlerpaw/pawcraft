import { ARMOR_START, OFFHAND_SLOT, HOTBAR_SIZE, SLOT_COUNT, maxStack } from '../pawcraft.js';

export const MAX_GAME_SAVE_BYTES = 1024 * 1024;
export const LOCAL_SAVE_KEY = 'pawcraft-template-game-v1';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const vector = (v, limit) => object(v) && ['x', 'y', 'z'].every((key) => finite(v[key], -limit, limit));
const stack = (v, limit) => object(v) && typeof v.id === 'string' && v.id.length > 0 && v.id.length <= 256 &&
  Number.isInteger(v.count) && v.count > 0 && v.count <= limit &&
  (v.tier === undefined || typeof v.tier === 'string' || (typeof v.tier === 'number' && Number.isFinite(v.tier)));

// This schema belongs to the playable template, not arbitrary games built on PawCraft.
export function exportGameSave(state) {
  return JSON.stringify({ format: 'pawcraft-template-game', version: 1,
    inventory: { selected: state.inventory.selected, slots: state.inventory.slots },
    player: state.player, drops: state.drops });
}

export function importGameSave(json) {
  const fail = (reason) => ({ valid: false, reason, state: null });
  if (typeof json !== 'string' || new TextEncoder().encode(json).byteLength > MAX_GAME_SAVE_BYTES) return fail('size');
  let data;
  try { data = JSON.parse(json); } catch { return fail('json'); }
  if (!object(data) || data.format !== 'pawcraft-template-game' || data.version !== 1 ||
      !object(data.inventory) || !Number.isInteger(data.inventory.selected) ||
      data.inventory.selected < 0 || data.inventory.selected >= HOTBAR_SIZE ||
      !Array.isArray(data.inventory.slots) || data.inventory.slots.length !== SLOT_COUNT ||
      !vector(data.player, 1e9) || !finite(data.player.x, 0.5, 19.5) || data.player.y !== 0 || data.player.z !== 0 ||
      !Array.isArray(data.drops) || data.drops.length > 10000) return fail('schema');
  if (!data.inventory.slots.every((s, i) => s === null ||
      (object(s) && stack(s, i >= ARMOR_START && i < OFFHAND_SLOT ? 1 : maxStack(s.id))))) return fail('schema');
  if (!data.drops.every((d) => stack(d, 1_000_000) && vector(d.pos, 1e9) && vector(d.vel, 1e6) &&
      finite(d.age, 0, 1e9) && finite(d.pickupDelay, 0, 1e9) && finite(d.despawnAfter, 0, 1e9) &&
      typeof d.thrown === 'boolean')) return fail('schema');
  return { valid: true, reason: null, state: { inventory: data.inventory, player: data.player, drops: data.drops } };
}

// Storage is injected so unavailable or full browser storage never interrupts play.
export function loadLocalGame(storage) {
  try {
    const json = storage.getItem(LOCAL_SAVE_KEY);
    return json === null ? { valid: false, reason: 'empty', state: null } : importGameSave(json);
  } catch { return { valid: false, reason: 'storage', state: null }; }
}

export function saveLocalGame(storage, state) {
  try {
    const json = exportGameSave(state);
    const result = importGameSave(json);
    if (!result.valid) return result.reason;
    storage.setItem(LOCAL_SAVE_KEY, json);
    return null;
  } catch { return 'storage'; }
}
