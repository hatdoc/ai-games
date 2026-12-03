// Central asset register: every third-party asset, font, library and tool, with its licence and where it is used.
// The in-game Credits screen and the creature-panel credit lines are built from this list.
// Rule (owner's requirement): $0 spent; only CC0, CC BY 4.0 or clearly free commercial-use licences; ownership must be
// verifiable. Keep docs/asset-register.md in step with this file.
'use strict';
(() => {
  const AV = (window.AV = window.AV || {});
  const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], CC0 = ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'];
  const PH = (id) => `https://polyhaven.com/a/${id}`, SK = (id) => `https://sketchfab.com/3d-models/${id}`;
  AV.ASSETS = [
    // 3D animals (Sketchfab; free downloads, no purchase)
    { group: 'Animal models', key: 'dragonfly', name: 'Darter Dragonfly: 38 Hz Real-Time Flight, Rigged', creator: 'AnimalAnimator.com', url: 'https://animalanimator.com/free-3d-animated-darter-dragonfly/', alt: SK('6e1af4c0f7e943cd8f85e3085f26fd71'), lic: BY, file: 'assets/animals/dragonfly.glb', kb: 1800, use: 'Dragonfly on the creature stage', note: 'A darter (Sympetrum, Libellulidae), standing in for H. tau.' },
    { group: 'Animal models', key: 'bee', name: 'Drone bee / Truteń pszczoły', creator: 'Grodzka Gate – NN Theatre Centre', url: SK('7225eb1c47fa4affbc04a0372c9edf3b'), lic: BY, file: 'assets/animals/bee.glb', kb: 2540, use: 'Honeybee on the creature stage', note: 'A drone (male); foragers are workers.' },
    { group: 'Animal models', key: 'horse', name: 'Horse basemesh', creator: 'Sid Ahearne', url: SK('0ef074acfc834c769a6ec37d6a4be1b9'), lic: BY, file: 'assets/animals/horse.glb', kb: 707, use: 'Horse on the creature stage; ponies in the horse trial', note: 'Changed for this game: rigged and animated (Walk, Idle, Graze) with src/rig/rig_quadruped.py.' },
    { group: 'Animal models', key: 'cat', name: 'Tabby cat (original model)', creator: 'Animal Vision, made in Blender from src/cat/build_cat.py', url: 'https://www.blender.org', lic: ['Original work', 'https://www.blender.org/about/license/'], file: 'assets/animals/cat.glb', kb: 1245, use: 'Cat on the creature stage', note: 'Modelled, rigged, coloured and animated (Idle, Walk, Trot, Stalk, Look around, Pounce) from a script; fur, eyes and whiskers are drawn in the game.' },
    { group: 'Animal models', key: 'eagle', name: 'Golden eagle (museum specimen MP 407)', creator: 'Virtual Museums of Małopolska', url: SK('dd0552b1f93b441cbdd626a5b2abebbf'), lic: CC0, file: 'assets/animals/eagle.glb', kb: 5989, use: 'Eagle on the creature stage', note: 'Aquila chrysaetos, same genus as the wedge-tailed eagle. Shown on a rock with the head turning (a shader effect; the scan itself is unchanged).' },
    { group: 'Animal models', key: 'owl', name: 'Common Barn Owl', creator: 'Carnegie Museum of Natural History, Innovation Studio', url: SK('19c989a6681145bc999c332699eb852e'), lic: BY, file: 'assets/animals/owl.glb', kb: 252, use: 'Barn owl on the creature stage', note: 'Head turns and breathing added in the game (a shader effect; the scan itself is unchanged).' },
    { group: 'Animal models', key: 'wolf', name: 'Italian White Wolf', creator: 'SDPM Esare', url: SK('1de9441cb0744c0d8459ce957b8d0a57'), lic: BY, file: 'assets/animals/wolf.glb', kb: 1290, use: 'Wolves in the horse trial', note: 'Changed for this game: rigged and animated (Walk, Idle) with src/rig/rig_quadruped.py.' },
    // Poly Haven (CC0)
    { group: 'Plants, rocks, textures', name: 'Empodium flower', creator: 'Poly Haven', url: PH('flower_empodium'), lic: CC0, file: 'assets/flower_empodium/', kb: 172, use: 'Meadow flowers, bee trial flowers' },
    { group: 'Plants, rocks, textures', name: 'Fern 02', creator: 'Poly Haven', url: PH('fern_02'), lic: CC0, file: 'assets/fern_02/', kb: 236, use: 'Meadow edge' },
    { group: 'Plants, rocks, textures', name: 'Weed Plant 02', creator: 'Poly Haven', url: PH('weed_plant_02'), lic: CC0, file: 'assets/weed_plant_02/', kb: 452, use: 'Ground cover' },
    { group: 'Plants, rocks, textures', name: 'Sorrel shrub 01', creator: 'Poly Haven', url: PH('shrub_sorrel_01'), lic: CC0, file: 'assets/shrub_sorrel_01/', kb: 172, use: 'Ground cover' },
    { group: 'Plants, rocks, textures', name: 'Rock 07', creator: 'Poly Haven', url: PH('rock_07'), lic: CC0, file: 'assets/rock_07/', kb: 608, use: 'Rocks; the eagle\'s perch' },
    { group: 'Plants, rocks, textures', name: 'Street Rat', creator: 'Poly Haven', url: PH('street_rat'), lic: CC0, file: 'assets/street_rat/', kb: 1400, use: 'Mice in the cat and owl trials (scaled down to field-mouse size; a rat standing in for a mouse)' },
    { group: 'Plants, rocks, textures', name: 'Leafy Grass', creator: 'Poly Haven', url: PH('leafy_grass'), lic: CC0, file: 'assets/ground/leafy_grass*.webp', kb: 448, use: 'Terrain' },
    { group: 'Plants, rocks, textures', name: 'Grass Path 2', creator: 'Poly Haven', url: PH('grass_path_2'), lic: CC0, file: 'assets/ground/grass_path_2*.webp', kb: 364, use: 'Farm track (normal map not used yet)' },
    { group: 'Plants, rocks, textures', name: 'Forest Ground 05', creator: 'Poly Haven', url: PH('forest_ground_05'), lic: CC0, file: 'assets/ground/forest_ground_05*.webp', kb: 164, use: 'Not loaded yet (woodland floor, night trials)' },
    // fonts and code
    { group: 'Fonts and code', name: 'Fraunces (font)', creator: 'Undercase Type', url: 'https://github.com/undercasetype/Fraunces', lic: ['SIL OFL 1.1', 'https://openfontlicense.org'], use: 'Headings (self-hosted, vendor/fonts)' },
    { group: 'Fonts and code', name: 'Inter (font)', creator: 'Rasmus Andersson', url: 'https://github.com/rsms/inter', lic: ['SIL OFL 1.1', 'https://openfontlicense.org'], use: 'Interface text (self-hosted, vendor/fonts)' },
    { group: 'Fonts and code', name: 'three.js r128 (+ GLTFLoader)', creator: 'three.js authors', url: 'https://github.com/mrdoob/three.js', lic: ['MIT', 'https://github.com/mrdoob/three.js/blob/r128/LICENSE'], use: '3D rendering (self-hosted in vendor/)' },
    { group: 'Fonts and code', name: 'meshoptimizer decoder', creator: 'Arseny Kapoulkine', url: 'https://github.com/zeux/meshoptimizer', lic: ['MIT', 'https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md'], use: 'Decompressing models (self-hosted in vendor/)' },
    { group: 'Fonts and code', name: 'SkeletonUtils (three.js r128 example)', creator: 'three.js authors', url: 'https://github.com/mrdoob/three.js/blob/r128/examples/js/utils/SkeletonUtils.js', lic: ['MIT', 'https://github.com/mrdoob/three.js/blob/r128/LICENSE'], use: 'Separate skeletons for each wolf and pony (self-hosted in vendor/)' },
  ];
  // Made for this game (no third-party rights): grass, trees, hedgerows, fence, wildflower and leaf textures, sky and
  // clouds, terrain, midges, icons and logo, all sounds (synthesised in the browser), vision shaders.
  AV.ORIGINAL = 'Grass, trees, hedgerows, fence, wildflowers, sky, clouds, stars, terrain, midges, mosquitoes, rabbits, stumps, leaves, the porch lamp, icons, logo and every sound were made in code for this game.';
  // Withdrawn: the Bengal Cat by ItsKrish7 (unverifiable ownership) stays in asset-quarantine/ and is never loaded.
  // Withdrawn: not loaded and moved out of the published folder (see asset-quarantine/, git-ignored)
  AV.QUARANTINED = {};
  AV.creditLine = (key) => { const a = AV.ASSETS.find((x) => x.key === key); if (a && a.lic[0] === 'Original work') return `Original model made for this game in Blender. ${a.note}`; return a ? `“${a.name}” by ${a.creator}, ${a.lic[0]}${a.note ? '. ' + a.note : ''}` : ''; };
})();
