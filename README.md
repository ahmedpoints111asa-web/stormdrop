# StormDrop ⛈

An original low-poly 3D battle royale that runs entirely in the browser,
built with Three.js. Drop onto a colorful island with 24 AI bots, loot
weapons, chop wood, build walls and ramps, and outrun the shrinking storm.
Last one standing wins.

All art, names, map and code are original — no assets from any existing game.

## Run locally

```bash
npm start          # zero dependencies, Node >= 18
# open http://localhost:3000
```

Or just open `index.html` through any static file server
(Three.js loads from CDN, so you need internet on first load).

## Deploy on Render (free)

The included `render.yaml` defines a free web service:

1. Push this folder to a GitHub repository.
2. On Render: **New → Blueprint** (or Web Service) and pick the repo.
3. Build `npm install`, start `npm start`, plan **Free**. Done.

## How to play

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look (pointer lock) |
| Left click | Shoot / swing pickaxe |
| Right click | Aim (sniper zooms) |
| Space | Jump |
| Shift | Sprint |
| E | Pick up loot |
| 1–5 | Switch weapon |
| Q | Build wall (10 wood) |
| R | Build ramp (10 wood) |
| Z | Bandage (+45 HP) |
| X | Shield potion (+50 shield) |

Touch devices get a virtual joystick, drag-to-look, and FIRE/JUMP/PICK buttons.

## Features

- Colorful low-poly island: sculpted terrain with vertex colors, animated
  water, ~260 instanced trees, rocks, grass, a town of candy-colored houses,
  a watch tower, gradient sky with sun glow, drifting clouds, soft shadows.
- Third-person character built from primitives with animated limbs.
- 5 weapons (pistol, SMG, shotgun, assault rifle, sniper) + pickaxe, each
  with its own damage, fire rate, spread, magazine and reload; tracers,
  muzzle flash, recoil, headshot bonus, hitmarkers.
- 24 bots that roam, fight each other and you, strafe, keep their preferred
  range per weapon, and flee the storm.
- Shrinking storm in 8 phases with escalating damage, timers, minimap with
  current/next zone, alive counter and kill feed.
- Building: walls and walkable ramps paid for with wood harvested from trees.
- Healing: bandages and shield potions; health + shield HUD, weapon slots.
- All sound effects synthesized with Web Audio — no audio files.
- Start screen with orbiting island camera, victory/placement end screens.

## Notes / limits

- Single-player vs bots (no online multiplayer).
- Bots use simple line-of-sight-free targeting within range; houses block
  movement and bullets, trees can be shot down.
- Best on desktop with mouse + keyboard; touch support is basic.
