# StormDrop

An original 3D island battle royale that runs entirely in the browser,
built with Three.js. Drop onto a textured island with 24 AI bots, loot
weapons, chop wood, build cover, and stay inside the closing storm.

All art, names, map and code are original — no assets from any existing
game. Every texture is generated procedurally on a canvas at load.

## Modes

| Mode | Rules |
|---|---|
| Battle Royale | 25 fighters, one winner, closing storm |
| Team Rumble | 12 v 13 squads, 4s respawns, first to 30 elims, no storm |
| Zero Build | Building off, faster movement, double jump, shield regen |
| Sniper Arena | Snipers only, low gravity, faster storm |
| Creative | Infinite wood/ammo, flight (F), passive respawning bots |
| Night Ops | Night lighting, lit windows, muzzle flashes reveal position |

## Run locally

```bash
npm start          # zero dependencies, Node >= 18
# open http://localhost:3000
```

Three.js loads from CDN, so first load needs internet. Post-processing
(bloom + grade) loads from the same CDN with a plain-render fallback.

## Deploy on Render (free)

The included `render.yaml` defines a free web service: build
`npm install`, start `npm start`, plan **Free**.

## How to play

| Key | Action |
|---|---|
| W A S D or Arrow keys | Move (arrows: up/down/strafe) |
| , and . | Turn left / right (mouse-free) |
| Mouse | Look (pointer lock) |
| Left click | Shoot / swing pickaxe |
| Right click | Aim (sniper zooms) |
| Space | Jump (double jump in Zero Build) |
| Shift | Sprint |
| E | Pick up loot |
| 1–5 | Switch weapon (slots are clickable too) |
| R | Reload |
| Q | Build wall (10 wood) |
| V | Build ramp (10 wood) |
| Z | Bandage (+45 HP) |
| X | Shield potion (+50 shield) |
| F | Fly (Creative only), C to descend |
| Esc | Pause |

Touch devices get a virtual joystick, drag-to-look, and
FIRE/JUMP/PICK/WALL buttons.

## Graphics

- ACES tone mapping, physically-based standard materials, soft shadows
  that follow the player, depth fog, gradient sky with sun disc and a
  starfield/moon variant for Night Ops.
- Procedural canvas textures: ground detail, bark, leaves, planks,
  brick, siding, concrete, shingles, metal, rock.
- Fresnel-style water shader with moving sparkle, animated storm wall
  shader, instanced trees/bushes/grass/flowers/rocks.
- Detailed characters (vest, pouches, backpack, team armband) and a
  distinct 3D model per weapon.
- Effects: muzzle flash sprite + light, smoke puffs, impact dust and
  sparks by surface, tracers, hitmarkers, camera shake, landing dip,
  sprint FOV kick, optional bloom + vignette/grade post chain.
- Quality presets Low/Medium/High/Ultra control pixel ratio, shadow
  resolution, particle budget and post-processing. Settings persist.

## Notes / limits

- Single-player vs bots (no online multiplayer).
- Bots check line of sight against buildings and builds before firing;
  they still navigate by steering, not a navmesh.
- Browser realism has a ceiling: this is stylized-realistic PBR with
  procedural textures, not photogrammetry or AAA assets.
- Best on desktop with mouse + keyboard; touch support is basic.
