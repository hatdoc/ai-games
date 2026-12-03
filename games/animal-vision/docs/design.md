# Animal Vision: audit, design and prototype plan

## 0. Rank Game audit (what exists, what we reuse)

| Area | What is there | Animal Vision uses |
|---|---|---|
| Site | `personal-blog` repo: Next.js static export on Cloudflare Pages (rank-game.com). Games are iframes of `/games/<slug>` | Nothing to change in the site for the game itself |
| Games | This repo (`ai-games`): one folder per game, `games/<slug>/index.html`, plain HTML/JS, no build step. GitHub Pages serves them | `games/animal-vision/` only. Isolation: own folder, own page, so a bug cannot reach other games |
| Listing | Pushing a new folder to `main` makes the Publish workflow list it on the blog automatically (`scripts/publish.mjs`, uses `meta.json`) | **Do not push until launch.** The prototype stays local |
| 3D | Several games load Three.js r128 from cdnjs | Same, no new dependency |
| Accounts | Sign-in lives on the site; `games/cloudsave.js` receives the Firebase token by postMessage and mirrors localStorage to `saves/{uid}/games/{slug}` | `cloudsave.js` with key `animalvision-save`. No second login |
| Leaderboards | `games/leaderboard.js` (Firestore, weekly + all time); score cap per slug in `personal-blog/firebase/firestore.rules` | Same helper, new cap line |
| Daily | No shared daily system; games seed their own daily from the date (e.g. Gridwit) | Date-seeded daily trial, own board `animal-vision-daily` |
| Multiplayer | Firestore rooms + `games/rgroom.js` (room codes, "Invite friends" on the site), used by line-mafia, crater-clash online | Reused for the co-op mode later |
| Share | `games/share.js` share sheet; links must be `https://rank-game.com/games/<slug>` | Same |
| Ads | `games/ad.js` banner on result screens | Same |
| Tests | Playwright checks per game in `scripts/check-*.mjs`; preview clip via `scripts/record-preview.mjs` | `scripts/check-animal-vision.mjs` |

**Honest limit on score security.** The site is a static export. Leaderboard writes go straight from the browser to
Firestore; the rules check sign-in, ownership and a maximum score, nothing more. There is no server that replays a
run. Every Rank Game board works this way. True server validation would need a Cloudflare Pages Function that
replays a seeded run; I recommend not building it until a board is actually abused.

## 1. Mode evaluation

| Mode | Fun | Easy to get | Viral | Cost | Verdict |
|---|---|---|---|---|---|
| A Perception Run | High if each run is built for one eye | High | Medium | Medium | **Core, as "Trials"** |
| B Same World, Different Eyes (co-op) | Very high | Medium | Very high | High (rooms, sync, 2+ players needed) | **Later, the signature multiplayer mode** |
| C Vision Race | Medium; balance is hard because eyes are not equal | High | Medium | High | Skip for now |
| D Guess What I See | Medium | Medium | High as a share card | Low | Fold in as the share card |
| E Survival | High | High | Medium | Medium | Fold in: Horse trial is a survival round |

## 2. The game: "Eye Swap"

One idea carries everything: **the same scene holds different information for different eyes, and you can swap
eyes at any moment.** It works alone (you swap), it becomes multiplayer naturally (each player is stuck with one
pair of eyes and must talk), and every swap is a "whoa" moment worth a clip.

Core loop (60–120 s): pick a trial → see it with human eyes (it looks impossible) → swap to the right creature → the
hidden information appears, along with that creature's limits → beat the clock → medal, fact card, share card
("Human view | Bee view" split image) → next trial unlocks.

Structure:
1. **Creature Trials**: 6 trials, one per creature, each with 3 difficulty tiers. Tier 1 is the tutorial.
2. **Eye Swap levels**: mixed puzzles that need two or three creatures in sequence (find the nectar flower as a
   bee while wolves approach that only the horse's panorama shows). This is where the "try another creature" pull
   lives.
3. **Daily Eye Swap**: one seeded mixed level per day, leaderboard.
4. **Vision Lab**: free roam with any eyes, hold-to-compare with human view, fact cards with A/B/C labels.
5. **Later, co-op**: 2–4 players, each locked to a different creature, shared room code.

Why it should be fun and not a filter demo: in every trial the creature's *limit* is the difficulty, not only its
strength. The bee sees the UV bullseye but only up close (low acuity). The dragonfly keeps its lock on prey only
while the prey stays in the sharp sky band at the top of its eye. The horse sees almost all around but not
straight behind or under its nose. The owl sees in the dark but everything is soft. The eagle is razor sharp but
loses that at dusk. The cat sees in the dim but in two colours and blurred.

### Trials

| Trial | Eyes | Goal | What makes it hard |
|---|---|---|---|
| Midge Hunt | Dragonfly | A marked midge flashes, then looks like the rest of the swarm. Catch 3 | Lock holds only in the dorsal acute band; distractors cross |
| Nectar Guides | Bee | Find the flowers with UV bullseyes | Identical to humans; bee resolution means flying close |
| Blind Spot | Horse | Spot wolves before they reach you | Directly behind and under the nose is still blind; turn your head |
| Dusk Hunt (stage 5) | Cat | Find the mouse as light fades | Dichromat + blur; total darkness stays dark |
| Far Field (stage 5) | Eagle | Spot the rabbit 1 km out | Only resolvable at eagle acuity; gone at dusk |
| Night Barn (stage 5) | Owl | Find mice in the barn at night | Soft image; separate hearing markers |

## 3. Vision engine

Information channels are stored in the scene, not guessed from the final image:

- **Visible colour** per surface (RGB).
- **UV reflectance** per surface (0–1), stored with every material. Bee receptor values are estimated from the
  visible colour plus this UV value.
- **Targets** (prey, predators, nectar) flagged in game data so motion and detection rules can use them.
- **Luminance** per scene (for cat, eagle and owl).

Each creature is one config object (`CREATURES` in `index.html`):
`{ id, species, projection: 'perspective'|'panorama', fov, palette: 'rgb'|'bee', colorMatrix, acuity {top, mid,
bottom, band}, sampling: 'block'|'blur', gain, noise, facts: [{text, level: 'A'|'B'|'C', ref}] }`.

Rendering per frame:
1. Materials are switched to the creature's palette (RGB or bee false colour) when the eyes change.
2. The scene is rendered with a normal camera (perspective) or a cube camera (panorama, horse).
3. One full-screen shader applies the acuity map (insects: block sampling, like ommatidia; vertebrates: blur),
   the colour matrix (dichromat), gain and noise (dim light), and field limits (horse blind zones).

Cost: one scene pass + one cheap post pass; the horse adds 6 small cube faces. Quality setting caps pixel ratio and
cube size; adaptive drop if FPS stays under 40.

## 4. Prototype (Stage 3), built

`games/animal-vision/index.html`: a meadow with Human, Dragonfly, Honeybee and Horse eyes, switchable at any time,
and the three trials above. Not linked from the site, not pushed.

Acceptance for Stage 3: the four views are recognisably different within seconds; each trial is near impossible or
much harder with human eyes and doable with the right eyes; 60 fps desktop, 30+ fps on a mid phone at Medium.

## 5. Next stages (after approval)

4. First playable: title, creature select, Vision Lab compare, tiers, medals, results, save via cloudsave.
5. Cat, eagle, owl with their trials.
6. Integration: meta.json, guide, leaderboard rule, Hall of Fame, preview clip, itch, indexing.
7. Co-op Eye Swap rooms.
8. Polish, sound, QA.

## 6. As built (2026-11-25)

Six creatures, each with a three-level trial (`js/trials.js`); see research.md §6 for which eye each trial needs and
why. Level designs:

| Trial | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Midge Hunt | 8 midges + 3 mosquitoes, catch 3 | 16 + 4, wind, catch 4 | 26 + 5, gusts, mosquitoes dodge, catch 5 |
| Nectar Guides | 1 patch, 3 guides | 3 patches, 2 flower species, 5 guides | 4 patches, inverted-pattern decoys, 6 guides |
| Blind Spot | 6 wolves, front and sides, 50 s | 8 wolves + 3 ponies from all round, 65 s | Dusk, 10 stalking wolves + 5 ponies, 80 s |
| Night Stalker | Twilight, porch lamp, 4 mice | Moonlight, lamp, leaves blowing, 5 mice | Starlight, lamp off, 6 mice |
| Distant Details | 3 rabbits at 40–110 m | 4 rabbits at 80–190 m | Dusk, 5 still rabbits at 100–230 m |
| Silent Hunter | Moonlight, 4 mice | Starlight, 5 mice | Overcast (below tested light), 6 mice: listen |

Stars: 1 for completing, 2 at 55% of the level's maximum score, 3 at 80%. Scores reward accuracy and time left and
penalise wrong picks (midges, decoy flowers, ponies, leaves, rocks).
