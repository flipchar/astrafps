# Foundry weapon study

The test uses the same pursuit and movement rules for each primary weapon, eight random seeds and both entrances. Every run starts with normal ammo. When the selected weapon runs out, the bot switches to Hellspark until it finds more. It aims at the nearest visible enemy, refreshes its target every 125 ms and does not lead rockets or use secondary fire. Each three-column comparison below uses the same navigation fix.

## What changed

| Weapon | Mean clear time before → after | Damage taken before → after | Runs firing the backup before → after |
|---|---:|---:|---:|
| Hellspark | 32.6 → 32.6 s | 2.1 → 2.1 | — |
| Bonebreaker | 41.0 → 36.9 s | 30.1 → 14.1 | 7 → 15 |
| Volt Ripper | 31.9 → 32.0 s | 1.6 → 1.6 | 1 → 13 |
| Starfall | 36.6 → 36.6 s | 11.4 → 11.4 | 16 → 16 |

Each row covers 16 clears per version. Damage includes hits absorbed by armor. Time includes reaching the exit. Travel and portal cadence put a floor under the fastest times.

**Bonebreaker** cycles in 0.50 seconds after a lethal primary shell across all episodes. The normal 0.74-second cycle and 1.02-second double shot remain. The faster cycle increases ammo pressure. The shotgun itself now accounts for 32.6 of the 42 kills on average, down from 38.4. Some of the improvement in clear time may come from switching to Hellspark earlier.

**Volt Ripper** starts the Foundry with 120 cells and gains 30 per box, down from 160 and 50. Its average remaining charge fell from 85.7 to 23.6 cells. The new reserve still accounts for 37.5 kills per run including later pickups. Other levels retain their existing cell budgets.

## Sensitivity to aim

The last pass adds independent sinusoidal error up to two degrees on each axis. Movement commands are unchanged. This measures sensitivity to one type of aim error, and does not predict human performance.

| Primary | Seconds | Damage taken | Primary kills out of 42 |
|---|---:|---:|---:|
| Hellspark | 36.1 | 4.0 | 42.0 |
| Bonebreaker | 38.2 | 16.9 | 29.1 |
| Volt Ripper | 34.5 | 5.9 | 26.3 |
| Starfall | 37.5 | 15.2 | 20.6 |

Hellspark remains unusually efficient for a free weapon in this encounter. Starfall is sensitive to groups, splash placement and target velocity. These runs omit its manual airburst. See the [stationary range study](weapon-range.md) for damage by distance.

Run `node loadouts.mjs 8` or `node loadouts.mjs 8 local-drift 2` for current results. The second command writes individual trials to `review/local-drift.json`. Archived runs include the [control](mill-control.json), [tuned](mill-tuned.json) and [drift](mill-drift.json) sets. Identical seeds control starting conditions. Shot spread, pickup timing and steering can change later encounters.
