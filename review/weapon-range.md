# Riftburn weapon range study

The largest gap was the Bonebreaker’s falloff. At twelve metres, a centered shot against a Fang-sized target scored only four pellets out of fifteen. The revised pattern puts six pellets on that target. The outer spread stays the same, so the existing sight still shows the outer boundary.

## Measured damage per second

| Primary weapon | 4 m | 12 m | 24 m | 40 m | Three targets at 12 m |
|---|---:|---:|---:|---:|---:|
| Hellspark | 159 | 159 | 159 | 159 | 159 |
| Bonebreaker, original | 248 | 66 | 17 | 17 | 67 |
| Bonebreaker, revised | 248 | 99 | 50 | 33 | 100 |
| Volt Ripper | 240 | 240 | 238 | 88 | 240 |
| Starfall | 228 | 224 | 223 | 225 | 572 |

Each cell averages eight seeded trials. Each trial holds the primary trigger for eight seconds and allows two seconds for rockets to arrive. Results include the initial shot at time zero. These short runs include ten rockets, eleven shells, 51 revolver rounds or 113 cells. The three-target column sums hits on a row of targets spaced 2.5 metres apart.

## What that means in a fight

- **Bonebreaker** can kill a 64-health Blight in one centered shot at 12 metres even against a Fang-sized hitbox. The previous 48 damage fell short against that hitbox. A centered 4-metre shot still deals 180. The double-barrel escape shot is unchanged.
- **Volt Ripper** leads single-target damage at medium range. Its sustained spread costs more than half that damage at 40 metres. Short bursts recover accuracy when distant enemies are exposed.
- **Hellspark** stays accurate without ammo and overtakes a held Volt burst at long range. The charged secondary shot is outside these measurements.
- **Starfall** gains the most from grouping enemies. Its 41 m/s rocket needs almost a second to travel 40 metres, so a moving target may leave the line of fire.

These are controlled range measurements, not player statistics. The targets are stationary, unarmored, and given enough health to remove overkill. The test excludes enemy reactions, relics, alternative fire, cover, real aiming error and weapon selection. Run `node balance.mjs` for the current results and an opening encounter audit.
