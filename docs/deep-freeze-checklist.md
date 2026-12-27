# Deep Freeze 26.4 checklist for PawCraft

Mechanics numbers follow the public wiki model, own names and hand
drawn assets only, no copied assets, code or text beyond short factual
numbers. Sources: https://minecraft.wiki/w/Fourth_Drop_2026
https://Minecraft.wiki/w/Freezing plus the frostbite and freezing
guide cross checked against the 26.4 changelogs. Full 1:1 is not
claimed. Status key: Done core = implemented and tested in PawCraft
core, Partial = a related system exists, Missing = not implemented,
N/A = platform change outside PawCraft.

| # | Mechanic | Status after 0.9.0 |
| --- | --- | --- |
| 1 | Ice caves biome | Missing, no biome generation |
| 2 | Crevasses | Missing |
| 3 | Brittle ice | Missing |
| 4 | Icicles | Missing |
| 5 | Ice crystals | Missing |
| 6 | Frostbite mob | Partial: descriptor, melee Freezing 3 s, ranged chance, drops and conversions in core; no AI, spawning or model in games yet |
| 7 | Zombie to frostbite conversion | Done core: powder snow timer with shake, leather prevents, underwater converts back, husk and drowned to zombie, skeleton to stray blocked by leather |
| 8 | Ice ball item | Done core: throw helper, damage scales with speed capped at 4, knockback, no cooldown, stack 16; projectile flight stays per game |
| 9 | Freezing effect | Done core: 140 tick ramp to half speed, lower jump, 1.5 HP every 2 s, leather or fire nullifies without removing, frost HUD with own snowflake |
| 10 | Freezing immunities | Done core: undead, snow golems, polar bears, ender dragons immune; blaze, magma cube, strider take 5x |
| 11 | Potion of Freezing | Partial: brewing graph ice ball plus awkward gives freezing, durations 45 s, lingering 11 s, arrow 5 s; no stand timing or splash areas |
| 12 | Packed ice bricks set | Missing |
| 13 | Snow bricks set | Missing |
| 14 | Calcite set | Missing |
| 15 | Chiseled soulshale | Missing, low priority easter egg |
| 16 | Cold sulfur cube | Missing, depends on sulfur cube existing first |
| 17 | Jukebox playlists | Missing, container system is a Partial base |
| 18 | Flurry music disc | Missing, needs an own original track, no copied audio |
| 19 | Ice sounds | Missing |
| 20 | Java platform changes | N/A for PawCraft, note only |

Count: 20 rows, 4 Done core (7, 8, 9, 10), 3 Partial (6, 11, 17),
12 Missing, 1 N/A. First slice shipped in 0.9.0 is the effect loop:
Freezing plus frostbite melee, ice ball and brewing. Next slices in
order: block sets, frostbite AI and spawning in a cold template area,
ice cave room with icicles, crystals and brittle ice, then jukebox
playlists and an own disc track.
