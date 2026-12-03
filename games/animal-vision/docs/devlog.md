# Development log

## 2026-11-23 · Full build, Stages 1–2 (checkpoint for review)

Local only. Nothing committed, pushed or published (pushing `games/animal-vision/` to main would list it on rank-game.com).

### Stage 1: science verification
See research.md §5. Dropped the unverified 97% dragonfly figure; horse binocular wedge shown as 65° with the 55–80° range
labelled; cat acuity now cites primary behavioural papers (5–9 c/deg); eagle 132–143 c/deg with "few individuals"
caveat; barn owl field no longer borrows tawny owl numbers (Potier et al. 2023).

### Stage 2: visual redesign
Files:
- `index.html`: design system (Fraunces + Inter, glass panels, amber accent), loading, main menu with a live 3D background
  that swaps eyes on its own every 5 s, creature select (6 cards, split human|creature previews rendered by the engine),
  HUD (creature chip, goal, timer, progress, pause, eye-swap bar, hold-to-compare, science drawer with A/B/C labels),
  pause, results (stars, time, score, accuracy, fact with citation, retry/next/creatures), modals (how to play, settings).
- `js/vision.js`: creature configs; HDR vision pass (acuity blur derived from cycles/degree via mipmaps, dichromat matrix,
  dim-light gain/noise/scotopic hooks for cat and owl, ACES tone map); panorama via cube camera; projection for taps;
  material patch that converts reflectance to bee receptor space using each surface's stored UV value.
- `js/world.js`: terrain (flat meadow + hills, denser mesh near the centre), 22k–130k wind-animated grass blades in one
  draw call, broadleaf trees (instanced, leaf cards, shadows), distant ridges with haze, gradient sky with sun glow,
  Poly Haven plants/rocks (CC0), short grass where flowers grow, trial flowers with UV bullseye patterns.
- `js/audio.js`: synthesised wind, birdsong, UI sounds (no audio files).
- `js/game.js`: flow, the 3 trials ported and rescaled (bee trial at bee size: flowers 9 cm, landing within 70 cm),
  local save (`animalvision-save`, cloudsave.js mirrors it when signed in on the site), quality presets + adaptive
  resolution.
- `assets/`: 4.7 MB of CC0 Poly Haven assets re-encoded to WebP; `assets/CREDITS.md`.
- `scripts/check-animal-vision.mjs`: headless test.

### Tests run
- `node scripts/check-animal-vision.mjs`: all pass (6 cards with previews; 4 eyes render differently; bee can't land from
  far, decoys cost 5 s, 4 nectar flowers finish; results + save; dragonfly 3 catches; head held still: horse 3,1,3,1
  lives vs human 0,0,0,0; wolf straight behind invisible to the horse; no page errors).
- Manually in desktop Chrome (MacBook, 1512×900): menu, lab, all three trials, results, select. 60 fps at High.
- Narrow Chrome window (606 px, Chrome's minimum): menu layout OK.

### Bugs found and fixed during testing
- Duplicate `const` stopped game.js from running (loading screen hang).
- `id="hud"` used twice (canvas and HUD panel): HUD never showed.
- Projection treated points behind the camera as on screen; taps could hit wolves behind you.
- Camera orientation was only synced at render time, so taps right after a trial start used the old view.
- Menu eye cycle indexed a negative slot on the first frame.
- Bee receptor conversion ran before per-blade colour, so grass stayed green in bee view.
- Real-size flowers were hidden in knee-high grass.

### Not done / known issues
- **Animal models**: no free, licence-clear, realistic models found without an account (Smithsonian's CC0 site blocks
  automated access; Sketchfab needs a login token). Wolves are a simple placeholder; menu and cards use engine previews
  and line icons instead of animal models.
- Not tested on a real iPhone, Android or tablet, or in Safari. No real-device fps numbers yet.
- Horizon hills beyond the grass radius read as bare ground.
- Cat, eagle and owl trials, Daily, leaderboard, multiplayer: later stages.
- Dragonfly resolution values are illustrative (labelled B).

## 2026-11-23 · Visual quality and asset stage (checkpoint for review)

Local only; nothing committed, pushed or published. Review page: `docs/review/index.html` (before/after, every animal,
gameplay, narrow layout, performance). Asset research and rejections: `docs/assets.md`. Credits: `assets/CREDITS.md`.

### Done
- 7 realistic animal models (6 creatures + wolf), all free (CC BY 4.0 / CC0), downloaded with the owner's free
  Sketchfab token (not stored anywhere), optimised with gltf-transform; credit shown on each creature panel.
- Creature select rebuilt as a live 3D stage: the real animal in its habitat and light (cat at dusk, owl at night),
  slow orbiting presentation camera, info panel (strength, weakness, difficulty, stars, vision preview, credit),
  tab bar with thumbnails rendered from the stage itself.
- Meadow: clouds and night sky with stars, moonlight, dusk; nearer green ridge layer; field patchwork on hills;
  woodland clumps instead of evenly sprinkled trees; hedgerows; farm track and fence; three wildflower species with
  their own (illustrative) UV values; short grass where flowers grow.
- Horse trial wolves now use the wolf model (trot bob, no walk cycle).
- Performance: panoramic eye renders shadows once, thins grass for cube faces, refreshes three faces per frame; explicit
  mip levels removed cube-face seams. Animals stream in after the menu (boot only waits for the meadow and the wolf).

### Tests
- `node scripts/check-animal-vision.mjs`: 14/14 pass (models load, stage, thumbnails, all earlier gameplay checks).
- Real GPU, desktop Mac, Chromium 1440×810 @2×, High: menu 50–60 fps, meadow 60, stage 60, horse panorama 43–55
  (60 in a smaller Chrome window). Medium and Low: 60. Load to menu 1.3–2.1 s on a local server; ~17 MB transferred
  in total, including the 5.9 MB eagle that loads in the background.
- Narrow layout checked at an emulated 390×844 (not a phone).

### Known limitations
- No real phone/tablet/Safari test yet.
- Dragonfly is a darter (Libellulidae), bee is a drone, eagle is a golden eagle: closest legal models; each is labelled.
- The cat model's maker doesn't say how it was made.
- Static models (horse, cat, eagle, owl, wolf) have no animations; wolves slide with a bob.
- Trees and hills are still procedural; at a distance they read as stylised next to the scanned animals.
- The eagle is 5.9 MB because simplifying the scan tore holes in it.

## 2026-11-23 · Zero-cost compliance checkpoint

- Central register: `js/assets.js` (drives the new in-game **Credits** screen and the creature credit lines) and
  `docs/asset-register.md` (creator, URL, licence, commercial use, attribution, size, use, tools and services).
- Re-checked every licence. The dragonfly creator's own page confirms "free for personal and commercial work under
  CC BY 4.0"; their requested credit line is used.
- Withdrew the Bengal Cat (unverifiable ownership, possibly AI-generated). Moved to the git-ignored `asset-quarantine/`
  folder (the repo deploys its whole tree). The cat stage now shows its dusk scene with a notice.
- Stopped loading the unused 2.2 MB rat at start-up.
- Tests: 17/17 pass, including checks that the withdrawn cat and unused rat are never requested and that the Credits
  screen lists every registered asset.
- Cost: $0 spent, 0 paid assets, 0 paid services.

## 2026-11-23 · Original cat and final zero-cost audit (checkpoint for review)

- Cat: no free, realistic, animated cat with clear ownership was downloadable without an account (best candidate:
  AnimalAnimator's Sphynx, CC BY 4.0 but Sketchfab-login only). Owner chose an original model: `src/cat/build_cat.py`
  builds it in Blender 5.2 (body, head, ears, eyes, nose, tabby coat, 26-bone rig, Idle/Walk/Stalk), 0.5 MB GLB. In
  the game: shell fur (4/6/10 layers by quality), slit-pupil eyes, whiskers; on the stage it stalks a circle at dusk.
- Bengal Cat stays in the git-ignored quarantine; its old review screenshot was deleted and re-captured.
- Self-hosted Fraunces and Inter (OFL, with licence texts), three.js r128, GLTFLoader and the meshopt decoder (MIT, with
  licence texts) in `vendor/`. The game makes no third-party requests (tested).
- Tests: 20/20 pass. Performance: 60 fps everywhere on High at 1440×810 @2× in this run, cat stage 60 fps on desktop and at 390×844.
- Cost: $0 spent, 0 paid assets, 0 paid services, 0 subscriptions, 0 trials.

## 2026-11-24 · "Complete the game" run, part 1 (stopped at usage limit)

Done so far (local, uncommitted, $0):
- Cat skinning bug fixed (`skinning: true` on body, fur shells, eyes, nose; shells don't cast shadows).
- Cat v2 (`src/cat/build_cat.py`): voxel-remeshed seamless body, deeper chest, rounder head with whisker pads,
  smooth spine/neck/head weights; animations Walk, Trot, Stalk, Idle, LookAround, Pounce (rendered and checked in
  Blender). Installed as `assets/animals/cat.glb` (1.3 MB). Not yet re-checked in the game or wired to new clips.
- Vision engine: light-level model (`AV.LIGHT`, `AV.dimLight`) from Kang et al. 2009 (cat 0.74 log units more
  sensitive for coarse patterns, humans better above ~½ c/°, rod limit ~4 c/°), Shlaer 1937 (rod–cone break),
  Orlowski 2012 (owl acuity holds in dim light); relative-acuity scale for the eagle; exposure API.
- Blur recalibrated: Gaussian kernel, sigma from the eye's acuity at the view centre; grating probe
  `AV.game.gratingContrast()` measures ~9–15% contrast at each eye's limit, 31–38% at half (owl, bee, dragonfly).
- Science panels for cat, eagle and owl written (A/B/C labelled, sourced).

Not done yet: check cat v2 in game; horse/wolf rigs; eagle/owl idle motion; eagle base; grass; phone tips;
six trials with three levels; progression, daily, leaderboard, share card; ?debug overlay; tests; research.md §6;
asset register size update (cat 1.3 MB); screenshots and final report.

## 2026-11-25 · "Complete the game" run, part 2 (finished; local only, nothing committed)

- **Six trials × three levels** in `js/trials.js`: Midge Hunt, Nectar Guides, Blind Spot, Night Stalker, Distant
  Details, Silent Hunter. Each has a briefing card, HUD, feedback toasts, score, 0–3 stars, results with stats and a
  field note, retry and next level. Seeded layouts (`AV.rng`).
- **Progression:** per-level stars and best scores (`save.levels`), level 2/3 unlock after the one before, 54 stars,
  8 badges, Journal (stats, badges, field-note cards unlocked by levels). Daily challenge: the date picks the trial
  and seeds the layout; daily best saved; the daily leaderboard loads only on rank-game.com.
- **Sharing and site systems:** results share a 1200×630 card (image where the device allows, else text + link)
  through `../share.js`; house ad via `../ad.js`; saves via `../cloudsave.js`.
- **Stage A fixes:** eagle on a rock with its head turning (shader idle), owl idle, dragonfly framed against the sky,
  cat stalks and stops to look around, horse grazes, close-up grass no longer black underneath (both sides lit as
  front), wolves and ponies are rigged clones (SkeletonUtils), favicon 404 and the RGB render-target warning fixed.
- **Vision:** fixed narrow field and relative acuity for the eagle (`vision.setFov`, `vision.setRelative`).
- **`?debug` overlay:** fps, quality, canvas size and pixel ratio, draw calls, triangles, geometries/textures, WebGL
  version, max texture size, half-float support, GPU string, JS heap where the browser reports it.
- **Tests:** `scripts/check-animal-vision.mjs` now plays all 18 levels and checks the eye-swap rules, cat deformation,
  grating calibration, dim-light ordering, daily determinism, save reload, share card, science panels, debug overlay,
  no third-party requests and no console errors or warnings.

## 2026-11-26 · Replay loop
Asked "is it fun and addictive?" Honest answer: interesting, not sticky. No in-run feedback beyond toasts, generous clocks, content ends at 18 levels, daily had no reason to come back tomorrow. Added:
- **Combo** (all trials, no per-trial code: the trial ctx wraps `audio.good/bad`). Each correct find in a row adds +100 × combo (cap ×5); any mistake resets it. Floating score at the tap point, pulsing ×N meter, rising pitch. Bonus adds to score; stars still come from the trial score alone.
- **Safari Run** (endless): shuffled creatures, level 1 → 2 → 3 every four rounds, then the clock shrinks 7% per round (floor 40%). Combo carries across rounds; one failed round ends the run; no retry. Best run and furthest round saved locally.
- **Daily streak** (consecutive days finished) on the Daily button, modal, results and share text.
- 4 new badges (×5 combo, 6 and 12 run rounds, 3-day streak).
Not done: a Safari Run leaderboard needs the same Firestore rule as the daily board (blog repo deploy), so best run is local only. Star thresholds still need human playtesting.

## 2026-11-26 · Wolf Run (free-roam survival, now the Play button)
User feedback: "I want to move around and score while not getting caught by predators." Added Wolf Run (`AV.TRIALS.survive`, `endless: true`, kept out of the 18-level counts):
- You are the horse, first person, in its ~340° panorama. W/▲ trot (4.6 m/s), Shift/» gallop (8.6 m/s, stamina bar), A/D or drag to turn. Arena radius 55 m.
- Apples (6 on the field) give +100 each plus the combo bonus; 5 pts per second survived.
- Wolves chase with a little lead on your movement; first at 4 s, then one more every 16 s up to 9; speed 3.6 → 7.6 m/s. A bite costs a heart (1.6 s grace, the wolf backs off); three bites end the run. 40% of wolves start in the blind area behind; the hearing cue from Blind Spot shows them.
- Eye Swap matters: horses are dichromats (Carroll et al. 2001), so red apples hide in the grass in horse view; human eyes find food but can't see the sides.
- Stars by score (1,500 / 4,000 / 8,000). Best kept locally. Menu: Play starts Wolf Run; Creatures opens the trials.

## 2026-11-27 · Roam for every animal
User: "not just horse, it should be all the animals/bugs that find the goal or do something without getting caught/wasted." Wolf Run became one config of a shared `roam(cfg)` engine (trials.js); Play now opens an animal picker.
| Animal | Roam | Food | Danger | Why swap eyes |
|---|---|---|---|---|
| Horse | Wolf Run | apples | wolf pack | apples hide in dichromat view; panorama shows wolves |
| Bee | Bee Line | nectar flowers (UV bullseye only) | dragonflies (fly after you), energy | only bee eyes show which flowers have nectar |
| Dragonfly | Sky Hunter | mosquitoes | spider webs, energy | silk-thin webs are fine detail: human eyes see them |
| Cat | Night Prowl | mice (bolt when close) | coyote (wolf model at 0.72) | cat eyes see shapes in moonlight |
| Eagle | High Hunt | rabbits | trees, energy | eagle acuity picks out rabbits from height |
| Owl | Night Flight | mice (hearing rings) | trees, energy | owl eyes still see by starlight (exposure 22 so the owl view reads) |
Fliers: W flies where you look (pitch), E/Q climb/dive, Shift sprint. Energy drains (×2 sprinting) and food refills it. Checks: each roam moves, eats, gets hurt and (where it has energy) can starve.
Not yet: predators for the eagle and owl (none hunts them; the danger is trees and hunger); real-time difficulty unplayed by a person.

## 2026-12-03 · Harder roams, more game
- **Levels inside a run:** every 5 finds = next level. Each level: predators +8% speed, one more allowed (up to +4), energy drains +12% faster, food worth +25 more; Sky Hunter adds 2 webs per level.
- **Lunge:** a predator within 5× its bite range bursts at 1.8× speed for 0.55 s, then waits 2.8 s. A red ! shows it. Dodging the lunge is the skill.
- **Close call:** get within 2× bite range and escape to 5× without a bite: +50.
- **Golden food:** every 22–30 s one food glows gold for 10 s (ring + countdown, edge arrow when off screen): +500 and full energy.
- **Danger arrows** at the screen edge for predators you can't see (not the horse, whose blind spot is the point; it keeps the hearing cue).
- **Hit shake.** HUD shows Lv and progress to the next level; results show level reached, golden finds, close calls.
- Tougher start: wolves from 3 s every 12 s; 5 apples, further away; bee energy 0.045/s, dragonflies from 4 s every 15 s; dragonfly 11 webs; coyote from 6 s every 20 s; eagle and owl hunger up ~30%.
