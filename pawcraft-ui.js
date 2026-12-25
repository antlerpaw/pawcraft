// PawCraft UI helpers: hotbar and full inventory with crafting.
// Hand coded DOM, gray bevel style from pawcraft.css (or injected fallback).
// iconFor(id, stack) returns text/emoji or an HTML string starting with <.
// nameFor(id, stack) returns a display name for the tooltip.

import {
  HOTBAR_START, HOTBAR_SIZE, MAIN_START, MAIN_SIZE, ARMOR_START, ARMOR_SIZE,
  OFFHAND_SLOT, clickSlot, shiftClick, gatherStack, addItem, selectSlot,
  cycleHotbar, matchRecipe, craftFromGrid, makeStack,
} from './pawcraft.js';

const FALLBACK_CSS = `
.pc-hotbar{display:flex;gap:2px;padding:2px;background:#0008;border:2px solid #1a1a1a;width:max-content;user-select:none}
.pc-slot{position:relative;width:44px;height:44px;background:#8b8b8b;border:2px solid;border-color:#373737 #fff #fff #373737;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:600 20px system-ui,sans-serif;color:#222;cursor:pointer}
.pc-slot.pc-selected{outline:3px solid #fff;outline-offset:-1px;z-index:1}
.pc-slot .pc-count{position:absolute;right:2px;bottom:0;font:700 14px system-ui,sans-serif;color:#fff;text-shadow:2px 2px 0 #3f3f3f;pointer-events:none}
.pc-slot .pc-icon{pointer-events:none;line-height:1}
.pc-slot .pc-label{position:absolute;left:2px;top:0;font:600 9px system-ui,sans-serif;color:#444;pointer-events:none;text-transform:uppercase}
.pc-overlay{position:fixed;inset:0;background:#000a;display:none;align-items:center;justify-content:center;z-index:50}
.pc-overlay.pc-open{display:flex}
.pc-panel{background:#c6c6c6;border:3px solid;border-color:#fff #555 #555 #fff;padding:14px;color:#222;font:14px system-ui,sans-serif;box-shadow:0 8px 32px #000a;max-width:96vw;user-select:none}
.pc-panel h3{margin:0 0 8px;font-size:15px}
.pc-row{display:flex;gap:2px;margin-bottom:2px}
.pc-cols{display:flex;gap:16px;flex-wrap:wrap}
.pc-craft{display:flex;align-items:center;gap:10px}
.pc-arrow{font-size:22px;font-weight:700}
.pc-cursor{position:fixed;width:44px;height:44px;pointer-events:none;z-index:99;display:none;align-items:center;justify-content:center;font:600 20px system-ui,sans-serif}
.pc-cursor .pc-count{position:absolute;right:2px;bottom:0;font:700 14px system-ui,sans-serif;color:#fff;text-shadow:2px 2px 0 #3f3f3f}
.pc-portrait{position:fixed;inset:0;background:#111;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;z-index:200;font:600 20px system-ui,sans-serif;padding:24px}
.pc-portrait.pc-open{display:flex}
@media (max-width:640px){.pc-slot{width:36px;height:36px;font-size:17px}}`;

let cssInjected = false;
export function injectPawCraftCSS() {
  if (typeof document === 'undefined' || cssInjected) return;
  cssInjected = true;
  const style = document.createElement('style');
  style.textContent = FALLBACK_CSS;
  document.head.appendChild(style);
}

function fillSlot(el, stack, iconFor, nameFor) {
  el.innerHTML = '';
  el.title = stack ? (nameFor ? nameFor(stack.id, stack) : stack.id) : '';
  if (!stack) return;
  const icon = document.createElement('span');
  icon.className = 'pc-icon';
  const raw = iconFor ? iconFor(stack.id, stack) : stack.id.slice(0, 2);
  if (typeof raw === 'string' && raw.trimStart().startsWith('<')) icon.innerHTML = raw;
  else icon.textContent = raw ?? '';
  el.appendChild(icon);
  if (stack.count > 1) {
    const count = document.createElement('span');
    count.className = 'pc-count';
    count.textContent = stack.count;
    el.appendChild(count);
  }
}

// 9 slot hotbar. Keys 1-9 and mouse wheel select, click selects.
// Returns { el, update, destroy }.
export function createHotbarUI({ inventory, iconFor, nameFor, onSelect, keyboard = true } = {}) {
  injectPawCraftCSS();
  const el = document.createElement('div');
  el.className = 'pc-hotbar';
  const cells = [];
  for (let i = 0; i < HOTBAR_SIZE; i++) {
    const cell = document.createElement('div');
    cell.className = 'pc-slot';
    cell.addEventListener('click', () => {
      selectSlot(inventory, i);
      update();
      if (onSelect) onSelect(i);
    });
    el.appendChild(cell);
    cells.push(cell);
  }
  function update() {
    cells.forEach((cell, i) => {
      fillSlot(cell, inventory.slots[HOTBAR_START + i], iconFor, nameFor);
      cell.classList.toggle('pc-selected', inventory.selected === i);
    });
  }
  const onKey = (e) => {
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9) {
      selectSlot(inventory, n - 1);
      update();
      if (onSelect) onSelect(n - 1);
    }
  };
  const onWheel = (e) => {
    cycleHotbar(inventory, e.deltaY);
    update();
    if (onSelect) onSelect(inventory.selected);
  };
  if (keyboard && typeof window !== 'undefined') {
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
  }
  update();
  return {
    el,
    update,
    destroy() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('wheel', onWheel);
      }
      el.remove();
    },
  };
}

// Full inventory overlay: armor, offhand, crafting grid (2x2 or 3x3),
// main 27, hotbar 9, cursor stack, shift click, right click, double click
// gather. E toggles, Esc closes. Clicking outside the panel while holding
// a stack calls onDrop(stack). Returns { el, open, close, toggle, update,
// isOpen, setCraftSize, destroy, get cursor() }.
export function createInventoryUI({
  inventory, iconFor, nameFor, craftSize = 2, recipes = [],
  onChange, onDrop, defs, keyboard = true,
} = {}) {
  injectPawCraftCSS();
  let size = craftSize === 3 ? 3 : 2;
  let grid = new Array(9).fill(null);
  let cursor = null;
  let openState = false;

  const overlay = document.createElement('div');
  overlay.className = 'pc-overlay';
  const panel = document.createElement('div');
  panel.className = 'pc-panel';
  overlay.appendChild(panel);
  const cursorEl = document.createElement('div');
  cursorEl.className = 'pc-cursor';
  document.body.appendChild(cursorEl);

  const changed = () => { update(); if (onChange) onChange(); };

  function slotEl(getStack, onClick, label) {
    const cell = document.createElement('div');
    cell.className = 'pc-slot';
    cell.addEventListener('contextmenu', (e) => e.preventDefault());
    cell.addEventListener('mousedown', (e) => {
      e.preventDefault();
      onClick(e);
    });
    cell.addEventListener('dblclick', (e) => e.preventDefault());
    cell._getStack = getStack;
    cell._label = label;
    return cell;
  }

  const invCells = new Map();
  function inventoryCell(index, label) {
    const cell = slotEl(() => inventory.slots[index], (e) => {
      if (e.shiftKey) shiftClick(inventory, index, defs);
      else if (e.detail === 2) cursor = gatherStack(inventory, index, cursor, defs);
      else cursor = clickSlot(inventory, index, e.button, cursor, defs);
      changed();
    }, label);
    invCells.set(index, cell);
    return cell;
  }

  let craftCells = [];
  let resultCell = null;

  function build() {
    panel.innerHTML = '';
    invCells.clear();
    const title = document.createElement('h3');
    title.textContent = size === 3 ? 'Crafting Table' : 'Inventory';
    panel.appendChild(title);

    const cols = document.createElement('div');
    cols.className = 'pc-cols';

    const armorCol = document.createElement('div');
    const armorLabels = ['Head', 'Body', 'Legs', 'Feet'];
    for (let i = 0; i < ARMOR_SIZE; i++) {
      const row = document.createElement('div');
      row.className = 'pc-row';
      row.appendChild(inventoryCell(ARMOR_START + i, armorLabels[i]));
      armorCol.appendChild(row);
    }
    const offRow = document.createElement('div');
    offRow.className = 'pc-row';
    offRow.appendChild(inventoryCell(OFFHAND_SLOT, 'Off'));
    armorCol.appendChild(offRow);
    cols.appendChild(armorCol);

    const craftCol = document.createElement('div');
    const craft = document.createElement('div');
    craft.className = 'pc-craft';
    const gridEl = document.createElement('div');
    craftCells = [];
    for (let y = 0; y < size; y++) {
      const row = document.createElement('div');
      row.className = 'pc-row';
      for (let x = 0; x < size; x++) {
        const gi = y * size + x;
        const cell = slotEl(() => grid[gi], (e) => {
          if (e.shiftKey) {
            const s = grid[gi];
            if (s) {
              const left = addItem(inventory, s.id, s.count, { defs, tier: s.tier });
              grid[gi] = left > 0 ? makeStack(s.id, left, s.tier) : null;
            }
          } else {
            const fake = { slots: grid };
            cursor = clickSlot(fake, gi, e.button, cursor, defs);
          }
          changed();
        });
        craftCells.push(cell);
        row.appendChild(cell);
      }
      gridEl.appendChild(row);
    }
    craft.appendChild(gridEl);
    const arrow = document.createElement('div');
    arrow.className = 'pc-arrow';
    arrow.textContent = '->';
    craft.appendChild(arrow);
    resultCell = slotEl(() => resultStack(), (e) => {
      const match = matchRecipe(grid, size, recipes);
      if (!match) return;
      if (e.shiftKey) {
        const out = craftFromGrid(grid, size, recipes);
        if (out) {
          const left = addItem(inventory, out.id, out.count, { defs, tier: out.tier });
          if (left > 0 && onDrop) onDrop(makeStack(out.id, left, out.tier));
        }
      } else if (!cursor || (cursor.id === resultStack()?.id)) {
        const out = craftFromGrid(grid, size, recipes);
        if (out) {
          if (cursor) cursor.count += out.count;
          else cursor = out;
        }
      }
      changed();
    });
    craft.appendChild(resultCell);
    craftCol.appendChild(craft);
    cols.appendChild(craftCol);
    panel.appendChild(cols);

    for (let y = 0; y < 3; y++) {
      const row = document.createElement('div');
      row.className = 'pc-row';
      for (let x = 0; x < 9; x++) row.appendChild(inventoryCell(MAIN_START + y * 9 + x));
      panel.appendChild(row);
    }
    const hotRow = document.createElement('div');
    hotRow.className = 'pc-row';
    for (let x = 0; x < HOTBAR_SIZE; x++) hotRow.appendChild(inventoryCell(HOTBAR_START + x));
    panel.appendChild(hotRow);
    update();
  }

  function resultStack() {
    const match = matchRecipe(grid, size, recipes);
    if (!match) return null;
    const out = match.output ?? match.result;
    if (!out) return null;
    return typeof out === 'string' ? { id: out, count: 1 } : { id: out.id, count: out.count ?? 1 };
  }

  function paint(cell) {
    if (!cell) return;
    fillSlot(cell, cell._getStack(), iconFor, nameFor);
    if (cell._label && !cell._getStack()) {
      const label = document.createElement('span');
      label.className = 'pc-label';
      label.textContent = cell._label;
      cell.appendChild(label);
    }
  }

  function update() {
    for (const cell of invCells.values()) paint(cell);
    craftCells.forEach(paint);
    paint(resultCell);
    if (cursor) {
      cursorEl.style.display = 'flex';
      fillSlot(cursorEl, cursor, iconFor, nameFor);
    } else {
      cursorEl.style.display = 'none';
      cursorEl.innerHTML = '';
    }
  }

  const onMove = (e) => {
    cursorEl.style.left = `${e.clientX - 22}px`;
    cursorEl.style.top = `${e.clientY - 22}px`;
  };
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay && cursor) {
      if (onDrop) onDrop(cursor);
      cursor = null;
      changed();
    }
  });
  const onKey = (e) => {
    if (e.code === 'KeyE') toggle();
    else if (e.code === 'Escape' && openState) close();
  };

  function open() {
    openState = true;
    overlay.classList.add('pc-open');
    update();
  }
  function close() {
    // Return crafting grid contents to the inventory, drop overflow.
    for (let i = 0; i < grid.length; i++) {
      const s = grid[i];
      if (s) {
        const left = addItem(inventory, s.id, s.count, { defs, tier: s.tier });
        if (left > 0 && onDrop) onDrop(makeStack(s.id, left, s.tier));
        grid[i] = null;
      }
    }
    if (cursor) {
      const left = addItem(inventory, cursor.id, cursor.count, { defs, tier: cursor.tier });
      if (left > 0 && onDrop) onDrop(makeStack(cursor.id, left, cursor.tier));
      cursor = null;
    }
    openState = false;
    overlay.classList.remove('pc-open');
    changed();
  }
  function toggle() {
    if (openState) close();
    else open();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('mousemove', onMove);
    if (keyboard) window.addEventListener('keydown', onKey);
  }
  build();

  return {
    el: overlay,
    open,
    close,
    toggle,
    update,
    isOpen: () => openState,
    get cursor() { return cursor; },
    setCraftSize(next) {
      const wanted = next === 3 ? 3 : 2;
      if (wanted !== size) {
        close();
        size = wanted;
        grid = new Array(9).fill(null);
        build();
      }
    },
    destroy() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('keydown', onKey);
      }
      overlay.remove();
      cursorEl.remove();
    },
  };
}
