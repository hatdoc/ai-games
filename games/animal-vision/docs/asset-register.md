# Asset register

Owner's rule: **everything free, $0 spent**. Only CC0, CC BY 4.0 or other clearly free commercial-use licences;
ownership must be verifiable; no paid assets, trials, subscriptions, credits or paid services. If it can't be verified,
it isn't used. The machine-readable copy is `js/assets.js` (the in-game Credits screen is built from it); keep the two in
step. Last checked 2026-11-25.

## Third-party assets shipped with the game

| Asset | Creator | Source | Licence | Commercial use | Attribution | Size | Used for |
|---|---|---|---|---|---|---|---|
| Darter Dragonfly: 38 Hz Real-Time Flight, Rigged | AnimalAnimator.com | https://animalanimator.com/free-3d-animated-darter-dragonfly/ (also https://sketchfab.com/3d-models/6e1af4c0f7e943cd8f85e3085f26fd71) | CC BY 4.0 | Yes ("free for personal and commercial work") | Required: "Darter dragonfly 3D model by AnimalAnimator.com (https://animalanimator.com), CC BY 4.0" | 1.8 MB | Dragonfly, creature stage |
| Drone bee / Truteń pszczoły | Grodzka Gate – NN Theatre Centre | https://sketchfab.com/3d-models/7225eb1c47fa4affbc04a0372c9edf3b | CC BY 4.0 | Yes | Required | 2.5 MB | Honeybee, creature stage |
| Horse basemesh | Sid Ahearne | https://sketchfab.com/3d-models/0ef074acfc834c769a6ec37d6a4be1b9 | CC BY 4.0 | Yes | Required | 0.7 MB | Horse, creature stage; ponies in the horse trial. **Changed for this game:** rigged and animated (Walk, Idle, Graze) with `src/rig/rig_quadruped.py` (credit line says so) |
| Tabby cat (original model) | Made for Animal Vision | `src/cat/build_cat.py` (Blender 5.2, free GPL tool; the output is ours) | Original work | Yes | None needed | 1.2 MB | Cat, creature stage (Idle, Walk, Trot, Stalk, Look around, Pounce) |
| Golden eagle (museum specimen MP 407) | Virtual Museums of Małopolska | https://sketchfab.com/3d-models/dd0552b1f93b441cbdd626a5b2abebbf | CC0 1.0 | Yes | Not required (given anyway) | 5.9 MB | Eagle, creature stage (on a rock; head turn is a shader effect, file unchanged) |
| Common Barn Owl | Carnegie Museum of Natural History, Innovation Studio | https://sketchfab.com/3d-models/19c989a6681145bc999c332699eb852e | CC BY 4.0 | Yes | Required | 0.25 MB | Barn owl, creature stage (head turn and breathing are a shader effect, file unchanged) |
| Italian White Wolf | SDPM Esare | https://sketchfab.com/3d-models/1de9441cb0744c0d8459ce957b8d0a57 | CC BY 4.0 | Yes | Required | 1.3 MB | Wolves, horse trial. **Changed for this game:** rigged and animated (Walk, Idle) with `src/rig/rig_quadruped.py` (credit line says so) |
| Empodium flower | Poly Haven | https://polyhaven.com/a/flower_empodium | CC0 1.0 | Yes | Not required | 0.17 MB | Meadow and bee-trial flowers |
| Fern 02 | Poly Haven | https://polyhaven.com/a/fern_02 | CC0 1.0 | Yes | Not required | 0.24 MB | Meadow edge |
| Weed Plant 02 | Poly Haven | https://polyhaven.com/a/weed_plant_02 | CC0 1.0 | Yes | Not required | 0.45 MB | Ground cover |
| Sorrel shrub 01 | Poly Haven | https://polyhaven.com/a/shrub_sorrel_01 | CC0 1.0 | Yes | Not required | 0.17 MB | Ground cover |
| Rock 07 | Poly Haven | https://polyhaven.com/a/rock_07 | CC0 1.0 | Yes | Not required | 0.6 MB | Rocks; eagle perch |
| Street Rat | Poly Haven | https://polyhaven.com/a/street_rat | CC0 1.0 | Yes | Not required | 1.4 MB | Mice in the cat and owl trials (rat scaled to field-mouse size; labelled as a stand-in; loaded only when those trials start) |
| Leafy Grass (texture) | Poly Haven | https://polyhaven.com/a/leafy_grass | CC0 1.0 | Yes | Not required | 0.45 MB | Terrain |
| Grass Path 2 (texture) | Poly Haven | https://polyhaven.com/a/grass_path_2 | CC0 1.0 | Yes | Not required | 0.36 MB | Farm track (normal map unused) |
| Forest Ground 05 (texture) | Poly Haven | https://polyhaven.com/a/forest_ground_05 | CC0 1.0 | Yes | Not required | 0.16 MB | Not loaded yet |
| Fraunces (font, variable, Latin) | Undercase Type | https://github.com/undercasetype/Fraunces | SIL OFL 1.1 (text in `vendor/fonts/OFL-Fraunces.txt`) | Yes | Licence text kept with the font | 67 KB, self-hosted | Headings |
| Inter (font, variable, Latin) | Rasmus Andersson | https://github.com/rsms/inter | SIL OFL 1.1 (text in `vendor/fonts/OFL-Inter.txt`) | Yes | Licence text kept with the font | 48 KB, self-hosted | Interface |
| three.js r128 + GLTFLoader | three.js authors | https://github.com/mrdoob/three.js | MIT (`vendor/LICENSE-three.txt`) | Yes | Licence notice kept | 700 KB, self-hosted | Rendering |
| meshoptimizer decoder | Arseny Kapoulkine | https://github.com/zeux/meshoptimizer | MIT (`vendor/LICENSE-meshoptimizer.md`) | Yes | Licence notice kept | 22 KB, self-hosted | Model decompression |
| SkeletonUtils (three.js r128 example) | three.js authors | https://github.com/mrdoob/three.js/blob/r128/examples/js/utils/SkeletonUtils.js | MIT (`vendor/LICENSE-three.txt`) | Yes | Licence notice kept | 12 KB, self-hosted | Separate skeletons for each wolf and pony clone |

Made for this game (no third-party rights): grass, trees, hedgerows, fence, wildflower/leaf/bark textures, sky, clouds,
stars, terrain, midges, mosquitoes, rabbits, stumps, leaves, the porch lamp, icons, logo, every sound (synthesised in the
browser), all shaders and code, the cat model and the quadruped rig/animations (`src/`).

## Withdrawn (not used, not shipped)

| Asset | Why | Where it is |
|---|---|---|
| "Bengal Cat" by ItsKrish7 (Sketchfab, labelled CC BY 4.0) | Uploader is a storefront, the description gives no creation method, and the mesh/tags suggest it may be AI-generated: ownership can't be verified | `asset-quarantine/animal-vision/` at the repo root (git-ignored, so it can't be published). Deleted only with the owner's OK. |

## Tools and services (all free)

| Item | Licence / plan | Cost | Use |
|---|---|---|---|
| gltf-transform CLI 4 (+ sharp) | MIT (sharp Apache-2.0) | $0 | Model optimisation, dev machine only |
| Playwright + Chromium | Apache-2.0 | $0 | Tests and screenshots, dev only |
| Node.js, Python | Free | $0 | Dev only |
| Poly Haven API | Free, no account | $0 | Asset search and download |
| Sketchfab | Free account (owner's), free downloads only, no purchases | $0 | Downloading the six CC models above |
| Blender 5.2 | GPL (free; works made with it belong to their maker) | $0 | Modelling, rigging and animating the cat; rigging and animating the horse and wolf |
| cdnjs, jsDelivr, Google Fonts | Free | $0 | Used once to download the self-hosted copies; the game no longer contacts them |
| GitHub Pages, Cloudflare Pages, Firebase (Spark) | Existing free plans of Rank Game | $0 | Hosting, sign-in, saves; the daily leaderboard (only on rank-game.com, only after a Firestore rule is added; see Open questions) |

## Cat model decision (2026-11-23)
- Searched for a free, realistic, animated cat with clear ownership: none downloadable without an account. The best
  candidate, "Sphynx Cat – Rigged & Animated" by AnimalAnimator.com (CC BY 4.0 on Sketchfab, 12 animations), needs a
  Sketchfab login, and the creator's article says "Contact animalanimator.com for licensing and downloads". The owner
  chose an original model instead.
- The original cat is built by `src/cat/build_cat.py` in Blender: skin-modifier body, shaped head, ears, eyes and nose,
  mackerel-tabby vertex colours, 26-bone rig with computed weights, Idle/Walk/Stalk animations. In the game: shell fur
  (4–10 layers by quality), slit-pupil eyes, whiskers.

## External requests
The game itself requests nothing from third parties: fonts, three.js, GLTFLoader and the meshopt decoder are in
`vendor/` with their licence texts. Links in the Credits screen open only when clicked. (Rank Game's own shared scripts,
e.g. `../cloudsave.js`, are same-origin.)

## Rank Game shared scripts used (same origin, no new services)
`../cloudsave.js` (save sync when signed in), `../share.js` (share sheet; links open only when tapped), `../ad.js` (house
ad on the results screen; the link opens only when tapped), `../leaderboard.js` (loaded only on rank-game.com, only for the
daily board).

## Open licensing questions
- The six Sketchfab models were downloaded earlier with the owner's free account (approved at the time). Their CC
  licences don't depend on how they were downloaded. No further account-based downloads are made without asking.
- None other known.

## Not done (blocked by the zero-cost / no-publishing rules)
- The daily leaderboard writes to `games/animal-vision_dYYYYMMDD/scores`. The Firestore rule that allows new slugs lives
  in the blog repo's `firebase/` folder and needs a deploy, which this run was not allowed to do. Until then the board
  shows but scores are refused. Nothing else depends on it.
