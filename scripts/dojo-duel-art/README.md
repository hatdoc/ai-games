# Dojo Duel's fighters

`build.py` makes each fighter in headless Blender (5.2) with the MPFB add-on (2.0.18): a MakeHuman body, clothes cut from
that body and draped with a cloth simulation, then one skinned GLB. `cast.py` holds the 13 looks.

Kit folder: `assets/` = makehuman_system_assets, `packs/<name>/` = skins01, skins02, shoes01 (all CC0, from
https://static.makehumancommunity.org/assets/assetpacks.html). The wolf comes from `games/animal-vision/assets`.

    blender -b --python-exit-code 1 --python build.py -- <kit> <out> kenji koda    # no names = everyone
    gltfpack -i <out>/kenji.glb -o games/dojo-duel/fighters/kenji.glb -c -kn -km -vpf

Bone and material names matter: `body.js` moves the bones, `stage.js` picks the shading from the material's first word.
Balance and rules check: `node scripts/check-dojo-duel.mjs`.
