# Asset credits

All third-party assets here are **CC0 (public domain)** from [Poly Haven](https://polyhaven.com), downloaded 2026-11-23
via api.polyhaven.com, re-encoded to 512–1024 px WebP (diffuse + alpha merged; ARM/AO maps dropped). Credit is
not required by CC0 but is given anyway.

| Folder | Poly Haven asset | Used for |
|---|---|---|
| flower_empodium | https://polyhaven.com/a/flower_empodium | Yellow flowers (bee trial, meadow) |
| fern_02 | https://polyhaven.com/a/fern_02 | Meadow edge plants |
| weed_plant_02 | https://polyhaven.com/a/weed_plant_02 | Meadow ground cover |
| shrub_sorrel_01 | https://polyhaven.com/a/shrub_sorrel_01 | Meadow ground cover |
| rock_07 | https://polyhaven.com/a/rock_07 | Rocks; the eagle's perch on the creature stage |
| street_rat | https://polyhaven.com/a/street_rat | Mice in the cat and owl trials (scaled to field-mouse size; loaded only when those trials start) |
| ground/leafy_grass | https://polyhaven.com/a/leafy_grass | Terrain |
| ground/forest_ground_05 | https://polyhaven.com/a/forest_ground_05 | Not loaded yet |
| ground/grass_path_2 | https://polyhaven.com/a/grass_path_2 | Terrain (paths) |

Everything else (grass blades, trees, sky, stars, terrain shape, midges, mosquitoes, rabbits, stumps, leaves, the porch lamp, sounds, icons) is generated in code for this game.
Code libraries (MIT, self-hosted in `vendor/` with their licence files): three.js r128, GLTFLoader, SkeletonUtils, meshoptimizer decoder. Fonts: Fraunces and Inter (SIL OFL 1.1, `vendor/fonts/`). The game makes no third-party requests.

## Animal models (Sketchfab, free downloads)

Downloaded 2026-11-23 via the Sketchfab download API with the owner's free account. All are free (no purchase);
licences allow commercial use with credit (CC BY 4.0) or none (CC0). Re-processed with gltf-transform (simplified,
textures to 1024 px WebP, meshopt or quantized geometry). The in-game credit line on each creature panel repeats this.

| File | Model | Author | Licence | Page | Original | Shipped |
|---|---|---|---|---|---|---|
| animals/dragonfly.glb | Darter Dragonfly: 38 Hz Real-Time Flight (6 animations) | animalanimator | CC BY 4.0 | https://sketchfab.com/3d-models/6e1af4c0f7e943cd8f85e3085f26fd71 | 232k tris, 14 MB | 35k tris, 1.8 MB |
| animals/bee.glb | Drone bee / Truteń, pszczoła (animated) | Brama_Grodzka | CC BY 4.0 | https://sketchfab.com/3d-models/7225eb1c47fa4affbc04a0372c9edf3b | 36k tris, 9.3 MB | 24k tris, 2.5 MB |
| animals/horse.glb | Horse basemesh | SidAhearne | CC BY 4.0 | https://sketchfab.com/3d-models/0ef074acfc834c769a6ec37d6a4be1b9 | 13k tris, 1.7 MB | 13k tris, 0.7 MB, **rigged and animated for this game** (Walk, Idle, Graze; `src/rig/rig_quadruped.py`) |
| animals/cat.glb | Tabby cat (original, made for this game in Blender from `src/cat/build_cat.py`; Idle, Walk, Trot, Stalk, Look around, Pounce) | Animal Vision | Original work | — | — | 1.2 MB |
| animals/eagle.glb | Golden eagle (museum specimen scan) | WirtualneMuzeaMalopolski | CC0 | https://sketchfab.com/3d-models/dd0552b1f93b441cbdd626a5b2abebbf | 181k tris, 31 MB | 181k tris, 5.9 MB |
| animals/owl.glb | Common Barn Owl (Carnegie Museum of Natural History) | cmp_innovation_studio | CC BY 4.0 | https://sketchfab.com/3d-models/19c989a6681145bc999c332699eb852e | 29k tris, 1.7 MB | 21k tris, 0.3 MB |
| animals/wolf.glb | Italian White Wolf | sdpm | CC BY 4.0 | https://sketchfab.com/3d-models/1de9441cb0744c0d8459ce957b8d0a57 | 30k tris, 2.7 MB | 18k tris, 1.3 MB, **rigged and animated for this game** (Walk, Idle; `src/rig/rig_quadruped.py`) |

CC BY adaptations: the horse and wolf were changed (rig, animation, simplification); the credit lines say so, as CC BY 4.0 asks. The eagle and owl scans are unchanged; their head-turn and breathing are a shader effect in the game.

Withdrawn 2026-11-23: "Bengal Cat" by ItsKrish7. Ownership couldn't be verified, so it was moved to the git-ignored `asset-quarantine/` folder. The full register is in `docs/asset-register.md`.
