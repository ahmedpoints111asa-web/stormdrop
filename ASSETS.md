# StormDrop v3 — assets & licenses

All third-party assets are CC0 1.0 or open-source. No Fortnite/Epic or Igloo
assets, names, maps, or branding are used. The polar ice-heart island, dome,
HUD, and tuning are original.

## Engine
| Component | Source | License |
|---|---|---|
| Babylon.js 9.4.0 (`assets/vendor/babylon.js`) + glTF2 loader | https://www.babylonjs.com / npm `babylonjs`, `babylonjs-loaders` | Apache-2.0 (see `assets/vendor/BABYLON-LICENSE.md`) |

## Models (CC0 1.0, via Poly Pizza creators' uploads)
| File | Model | Creator | Source |
|---|---|---|---|
| assets/models/character.glb | Character Animated (Idle/Walk/Run/Death/RecieveHit/Attacking_Idle…) | Quaternius | https://poly.pizza/m/DgOCW9ZCRJ |
| assets/models/assault.glb | Assault Rifle | Quaternius | https://poly.pizza/m/Bgvuu4CUMV |
| assets/models/shotgun.glb | Shotgun | Quaternius | https://poly.pizza/m/ZmPTnh7njL |
| assets/models/pistol.glb | Pistol | Quaternius | https://poly.pizza/m/J3i9KDQ3kt |
| assets/models/sniper.glb | Sniper Rifle | Quaternius | https://poly.pizza/m/TKaBjAEofL |
| assets/models/pickup.glb | Pickup Truck | Quaternius | https://poly.pizza/m/qn4grQgHm8 |
| assets/models/suv.glb | SUV | Quaternius | https://poly.pizza/m/xsMtZhBkxL |
| assets/models/building-big.glb | Big Building | Quaternius | https://poly.pizza/m/AVCS8jUd2l |
| assets/models/building-large.glb | Large Building | Kenney | https://poly.pizza/m/ppwtREejXg |
| assets/nature/*.glb | Nature Kit (pines, rocks, bushes, grass) | Kenney | https://kenney.nl/assets/nature-kit |

CC0: https://creativecommons.org/publicdomain/zero/1.0/

## Textures & HDRI (Poly Haven, CC0 — https://polyhaven.com/license)
| File | Asset | Source |
|---|---|---|
| assets/textures/asphalt_*.jpg | Asphalt 01 PBR | https://polyhaven.com/a/asphalt_01 |
| assets/textures/concrete_diff.jpg | Concrete Block Wall | https://polyhaven.com/a/concrete_block_wall |
| assets/noon_grass_1k.hdr | Noon Grass HDRI (environment lighting) | https://polyhaven.com/a/noon_grass |

Snow/rock detail textures, sky and storm shaders, particles, and all sound
effects are generated procedurally in code. No music.

## Round 2 additions (2026-12-30)
| File | Model/asset | Creator | Source | License |
|---|---|---|---|---|
| assets/models/soldier-male.glb | Soldier Male (animated) | Quaternius | Ultimate Animated Character Pack, https://quaternius.com/packs/ultimatedanimatedcharacter.html (GLB via models.codelove.in Animated Characters collection) | CC0 1.0 |
| assets/models/soldier-blue.glb | Blue Soldier Male | Quaternius | same pack | CC0 1.0 |
| assets/models/soldier-female.glb | Soldier Female | Quaternius | same pack | CC0 1.0 |
| assets/models/soldier-blue-female.glb | Blue Soldier Female | Quaternius | same pack | CC0 1.0 |
| assets/textures/snow_*.jpg | Snow 02 PBR 1K | Poly Haven | https://polyhaven.com/a/snow_02 | CC0 |
| assets/textures/rock_*.jpg | Rock Face 03 PBR 1K | Poly Haven | https://polyhaven.com/a/rock_face_03 | CC0 |
| assets/textures/concrete2_*.jpg | Concrete Wall 008 PBR 1K | Poly Haven | https://polyhaven.com/a/concrete_wall_008 | CC0 |
| assets/textures/brick_*.jpg | Brick Wall 001 PBR 1K | Poly Haven | https://polyhaven.com/a/brick_wall_001 | CC0 |
| assets/textures/wood_*.jpg | Wood Planks Grey PBR 1K | Poly Haven | https://polyhaven.com/a/wood_planks_grey | CC0 |
| assets/textures/metal_*.jpg | Metal Plate PBR 1K | Poly Haven | https://polyhaven.com/a/metal_plate | CC0 |

Soldier GLBs were meshopt-decompressed with gltf-transform (no geometry change).
Pine trees, grass tufts, dome panels/windows/buttresses/crown, building window
grids, weapon attachments (optic/suppressor/foregrip) and the UI identity are
original procedural work. No Fortnite/Epic assets or branding.

## Round 3 additions (2026-12-30) — realism / Fortnite-quality browser pass
| File | Asset | Source | License |
|---|---|---|---|
| assets/snow_field_puresky_1k.hdr | Snow Field Pure Sky HDRI 1K | Poly Haven https://polyhaven.com/a/snow_field_puresky | CC0 |
| assets/textures/pine_bark_*.jpg | Pine Bark PBR 1K | Poly Haven https://polyhaven.com/a/pine_bark | CC0 |
| assets/textures/pine_tree_01_twig_*.jpg | Pine Tree 01 twig/needle maps 1K (texture only; full model is ~949MB and unusable on web) | Poly Haven https://polyhaven.com/a/pine_tree_01 | CC0 |
| assets/textures/snow_03_*.jpg | Snow 03 PBR 1K (normal/roughness) | Poly Haven https://polyhaven.com/a/snow_03 | CC0 |
| assets/textures/denim_fabric_*.jpg | Denim Fabric PBR 1K (uniform/kit fabric) | Poly Haven https://polyhaven.com/a/denim_fabric | CC0 |

Researched and rejected for web use: Poly Haven pine_tree_01/fir_tree_01 full
models (74MB–949MB geometry), Mint CC0 realistic soldier/pine GLBs (static,
no rig/animation in the free file). Animated characters therefore remain the
Quaternius CC0 soldiers, re-proportioned (smaller head), re-materialed with
fabric PBR, and kitted (vest, mag pouches, knee pads, goggles, gloves).
No Fortnite/Epic assets, names, or branding are used.

## Round 4 additions (2026-12-30) — realistic animated soldier + real pine
| File | Model/asset | Source | License |
|---|---|---|---|
| assets/models/soldier-real-snow.glb | Soldier in Snow Camouflage (static 19,912 tris) auto-skinned in-house onto the Quaternius soldier skeleton (Idle/Walk/Shoot_OneHanded/RecieveHit/Defeat…), textures downscaled to 1024 | https://mint.gg/free-3d-models/soldier-in-snow-camouflage | CC0 1.0 |
| assets/models/soldier-real-camo.glb | Soldier in Camouflage Uniform (static 19,654 tris), same auto-skinning | https://mint.gg/free-3d-models/soldier-in-camouflage-uniform | CC0 1.0 |
| assets/models/snow-pine.glb | Snow Covered Pine Tree (Mint), vertex-cluster decimated 19,950→15,726 tris, textures 512, thin-instanced with quality-gated count | https://mint.gg/free-3d-models/snow-covered-pine-tree | CC0 1.0 |

Auto-skinning: mesh warped to skeleton landmarks, anatomical bone-segment
distance weights, adjacency smoothing, top-4 influences. No payment, no
Fortnite/Epic assets or branding. Old Quaternius soldier GLBs remain in the
folder but are no longer loaded.

## Round 5 additions (2026-12-30) — realistic rigged operator + ballistic cover
| File | Model/asset | Source | License |
|---|---|---|---|
| assets/models/operator-female.glb | Female Soldier, rigged (walk/run), olive uniform + tan plate carrier + helmet; source 300k tris/15MB, welded + simplified to 36k tris, textures 1024, 2.4MB via gltf-transform | https://grab3d.com/models/characters/female-soldier/ | CC0 1.0 (free commercial, no attribution, no login) |

Round 4 Mint auto-skinned soldiers were rejected in playtest (face/weapon
misaligned, skin shredding on arm poses) and are no longer loaded. The Grab3D
operator is a properly authored rig; two-hand weapon grip is solved with an
in-house numeric two-bone IK (hand on grip/foregrip, elbow pole), shouldered
aim, recoil/lean/flinch and a procedural death fall. Babylon BoneIKController
was tested and explodes on this mirrored glTF rig, so it is not used.
Ballistic cover: analytic AABB/cylinder registry for brick ruins, barriers,
containers, buildings, cars, rocks, built walls and thin-instanced pine
trunks; nearest hit wins, so shots stop on cover with impact particles and
deal zero damage behind it (verified by `__game.coverTest()`).
No payment, no Fortnite/Epic assets or branding.
