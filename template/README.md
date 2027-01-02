# PawCraft template derived game

Minimal starting point for a new Antler & Paw Minecraft derived game.

Play it: https://antlerpaw.github.io/pawcraft/template/

What it shows:

- Empty hotbar at start, no preset equipment.
- E opens the inventory with 2x2 crafting, armor and offhand slots.
- Give buttons add real stacks (log, stone, snowball, iron sword).
- Q drops one, Ctrl+Q drops the whole stack, walking over a drop picks it up.
- Crafting table button opens 3x3 crafting.
- Recipes: log to planks, planks to sticks, 4 planks to crafting table,
  planks plus sticks to pickaxe.
- Export game JSON and Import game JSON save and restore the inventory, player position and dropped items. Invalid or unsupported files leave the current game unchanged; the limit is 1 MiB.
- The game also saves locally every five seconds while the inventory is closed and restores that save on the next visit. Closing the page returns crafting and cursor items before saving. If browser storage is unavailable or its save is invalid, use JSON export; the invalid local save is not overwritten.
- When local saving is disabled, **Replace local save with current game** retries it after confirmation. Close the inventory first; a successful replacement resumes automatic saving. Export the current game first if you want a separate backup.
- Portrait phones get a rotate block.

Make your own game:

1. Copy this folder into a new repo.
2. Copy `save.js` and adapt its template-specific schema to your game.
3. Vendor `pawcraft.js`, `pawcraft-ui.js` and `pawcraft.css` next to your
   `index.html` and fix the import paths.
4. Define your items, icons and recipes.
5. Build your world, islands and rules on top. Keep inventory mechanics
   untouched so every derived game feels the same.

No copied Minecraft assets. Icons here are plain emoji placeholders, swap
them for hand drawn or procedural art in a real game.
