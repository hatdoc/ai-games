# Animal model sourcing (2026-11-23)

Rules followed: free only, licence must allow commercial use (CC0 or CC BY; no NC/ND), no bypassing access controls,
no AI-generated look, credit recorded. Sources checked: Poly Haven (CC0; only a rat), Smithsonian 3D (CC0; site blocks
automated access with a bot check, not bypassed), Sketchfab (public search API; downloads with the owner's free token).

## Chosen
See `assets/CREDITS.md` for the final list with sizes.

| Creature | Choice | Why | Species honesty |
|---|---|---|---|
| Dragonfly | Darter Dragonfly (animalanimator) | Realistic, 6 flight animations, original sculpt | A darter (Libellulidae), not *H. tau* (Corduliidae); stated in game |
| Honeybee | Drone bee (Brama_Grodzka) | Realistic *Apis mellifera*, animated, institution upload | A drone (male); foragers are workers with smaller eyes; stated in game |
| Horse | Horse basemesh (SidAhearne) | Realistic, original sculpt, tiny | *Equus caballus* |
| Cat | ~~Bengal Cat (ItsKrish7)~~ **withdrawn** | Ownership unverifiable (storefront uploader, no creation method, may be AI-generated) | Replacement pending owner approval |
| Eagle | Golden eagle, CC0 museum scan | Real specimen | *Aquila chrysaetos*, same genus as the wedge-tailed eagle; no wedge-tailed eagle model exists; stated in game |
| Barn owl | Carnegie Museum barn owl | Real specimen, light | *Tyto alba* |
| Wolf | Italian White Wolf (sdpm) | Realistic *Canis lupus* | — |

## Rejected (and why)
| Model | Reason |
|---|---|
| "Honey bee" (51,731 faces) and its ~8 re-uploads | Same mesh posted by many users; the earliest says "From 3D Viewer" (Microsoft's library), so uploaders likely don't own it |
| "Bee" (7SkyArtist) | Looks like a hornet (orange head and bands), not a honeybee |
| "Horse free download" (pgonarg) | Author says "I do not own the original texture" |
| "Realistic Barn Owl", "Eagle Neutral Flying Pose", "Black Wolf…" (s8819296) | Likely AI-generated, 1–2M faces |
| Golden eagle "Maakotka", Watt Institution barn owl, CC0 barn owl scan | Heavier duplicates of chosen species |
| Bald eagle models | Wrong genus (*Haliaeetus*) |
| Stylised/low-poly wolves, cats, horses | Not realistic |

## Processing notes
- Animated models (dragonfly, bee) break in three.js r128 when meshopt- or quantize-compressed together with skinning:
  they ship simplified + WebP only. The loader measures skinned models by their posed vertices (the bee's skeleton had
  a hidden 3.4× scale).
- The eagle scan is a triangle soup: welding + simplifying tore holes in it, so it ships at full detail with meshopt
  compression (5.9 MB), loaded in the background after the menu appears.
