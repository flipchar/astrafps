# Riftburn

**[Play Riftburn in your browser](https://flipchar.github.io/astrafps/)**

A fast, single-player first-person shooter built with Three.js and Web Audio. Dash through incoming fire, bunny-hop between balconies and detonate rockets in midair. Geometry, materials, animation, music and sound effects are generated in code.

Use a desktop browser with WebGL 2, a mouse and a keyboard. Choose an episode on the title screen and click Play to capture the mouse. Press Esc to release it.

![The Azure gallery in the Split Chapel](review/nave3-blue.png)

## Episodes

- **Cinder Gate** — Six stages and 257 enemies. Climb the [Organ Loft](review/organ-loft.png), shut down the [Foundry](review/turbine.png) steam mains and shoot the two stained-glass hearts in the Split Chapel.
- **Rimefall** — Hunt the seals across three frozen arenas and face the Pale Choir.
- **Sunken Meridian** — Explore a connected city of canals, aqueducts and suspended walkways. Find both keys, light the beacons and confront the Eclipse Warden. [View the map](review/plan.png).

## Controls

| Action | Input |
| --- | --- |
| Move, jump, dash | WASD, Space, Shift |
| Aim, fire, weapon special | Mouse, left click, right click |
| Change weapons, quick swap | 1–4 or mouse wheel, Q |
| Meridian map, cycle routes | Tab, R |
| Start or cancel guidance near a locked gate | G |
| Pause | Esc |
| Download a local bug report during play | F8 |

A bug report includes a screenshot, position, game state and recent input. Review it before sharing.

## Run locally

Download [the standalone HTML](https://raw.githubusercontent.com/flipchar/astrafps/main/docs/index.html) and save it as an HTML file, or clone the repository and use Node.js 20 and npm.

```sh
git clone https://github.com/flipchar/astrafps.git
cd astrafps
npm ci
npm run dev
```

- `npm test` runs the automated tests and simulated campaign playthroughs.
- `npm run build` creates the Vite build and a self-contained `Riftburn.html`.
- `npm run offline` smoke-tests the standalone build with Playwright and a local Chrome installation.
- `npm run pages` rebuilds and copies the standalone game to `docs/index.html`. GitHub Pages serves the `docs` directory on `main`.

## Combat studies

[Weapon damage by distance](review/weapon-range.md) · [Foundry loadout comparisons](review/foundry-loadouts.md)

![Bonebreaker ejecting spent shells](review/cycleD-test.png)
