# Animal Vision: scientific research profile

Status: Stage 1. Last checked 2026-11-23. Update this file when a figure changes, then update `CREATURES` in `index.html`.

Evidence labels used everywhere in the game and in this file:

- **A. Established**: measured directly (behaviour, electrophysiology, anatomy) in the named species.
- **B. Approximation**: a screen representation built from A, not a reconstruction of what the animal experiences.
- **C. Gameplay abstraction**: a rule that makes the game playable. Not a claim about the animal.

Ground rule shown in the game: nobody can see through another animal's eyes. Science measures what an eye can
detect, resolve and discriminate. The colours on screen are a translation for human eyes.

---

## 1. Species chosen

| Creature | Species | Why this species |
|---|---|---|
| Dragonfly | Emerald dragonfly, *Hemicordulia tau* (target neurons); interception behaviour from libellulids (*Plathemis lydia*, *Libellula*) | CSTMD1 selective attention was found and recorded in *H. tau*; the best prey-interception data come from libellulids. The game says which fact comes from which. |
| Honeybee | Western honeybee, *Apis mellifera* | The reference species for insect colour vision. |
| Horse | Domestic horse, *Equus caballus* | Given. |
| Cat | Domestic cat, *Felis catus* | Given. |
| Eagle | Wedge-tailed eagle, *Aquila audax* | The highest behaviourally measured acuity of any animal, measured across luminance levels (Reymond 1985). Golden eagle acuity has not been measured behaviourally to the same standard. |
| Owl | Barn owl, *Tyto alba* | The only owl with behavioural acuity and contrast sensitivity measured from daylight to full darkness (Harmening 2009, Orlowski 2012). Visual field geometry has been measured mainly in the tawny owl (*Strix aluco*); where the game uses it, it is labelled as a different species. |

---

## 2. Comparison table

Ranges are given where studies disagree. "Not established" means we found no measurement good enough to build on.

| | Human | Dragonfly | Honeybee | Horse | Cat | Wedge-tailed eagle | Barn owl |
|---|---|---|---|---|---|---|---|
| **Photoreceptor classes for colour** | 3 cones (S ~420, M ~530, L ~560 nm) | Many opsins: 1 UV, 1–8 short-wave and 8–21 long-wave opsin genes across 12 species; dorsal eye peaks ~360 nm, ventral eye ~360 + 520 nm [D2] | 3: UV ~344, blue ~436, green ~544 nm [B1, B2] | 2 cones: S ~428, M/L ~539 nm [H3] | 2 cones: ~460 and ~560 nm [C1] | 4 single cones, violet-sensitive type (not true UV) typical of Accipitriformes [E3, E4] | Rod-dominated; cone complement not used in the game (not established well enough) |
| **Colour vision** | Trichromat | Varies by eye region and species; behavioural colour discrimination not established for the game species | Trichromat, shifted toward UV; red light weakly stimulates it [B2] | Dichromat [H3] | Dichromat, neutral point ~505 nm, close to a human deuteranope [C1] | Tetrachromat (bird norm); low UV transmission through the eye [E4] | Not established; game shows near-greyscale at night (B) |
| **Visual field** | ~200° total, ~120° binocular | Near-panoramic; regional acute zones, dorsal acute zone looks at sky [D1] | Near-panoramic compound eyes [B2] | ~350° total, binocular 55–80° (estimates vary), blind area behind and under the nose [H1, H2] | ~200°, larger binocular field than horse (exact width not used) | Binocular field ~20–40° in Accipitriformes, shape varies with diet [E5] | Frontal eyes, large binocular overlap; eyes move only a few degrees, so the head turns [O3]. Tawny owl: 201° total, binocular region documented [O4] |
| **Acuity (best)** | ~30–60 cycles/deg | Far coarser than human; acute zones are the sharpest parts of the eye [D1] | ~0.5 cycles/deg; colour-only targets need ~15° to be detected, green-contrast targets ~5° [B3] | 16.5–23.3 c/deg in the horizontal visual streak; ~2.7 c/deg in the periphery [H2, H4] | ~6 c/deg (wide range reported) [C3] | 132–143 c/deg, about 2–4× human, falls sharply as light dims [E1] | ~3–4 c/deg, ~10× worse than human [O1] |
| **Motion** | Good | Target-selective neurons (STMD, CSTMD1) lock onto one small moving target and ignore a second one [D3, D4]; interception uses predictive internal models [D5] | Motion and edges use the green receptor only, so colour-only edges are hard to see in motion [B3] | Wide-field movement detection across the panorama (horses spook at movement) [H1] | Sensitive to motion in dim light | Long-distance target detection in bright light [E1, E2] | Not a speciality claimed in the game |
| **Low light** | Baseline | Not established for the game species | Diurnal; foraging stops at dusk | Better than human in dim light; tapetum [H1] | Detects light at a fraction of the human threshold; tapetum adds ~29% retinal illuminance but scatters light and costs sharpness [C2] | Poor: acuity drops sharply as luminance falls [E1] | Keeps ~¼ of its best acuity after a 5.5 log-unit drop in light; best acuity is at dim (mesopic) light, but it is never sharp [O1, O2] |

---

## 3. Per-creature notes and what the game does with them

### Dragonfly
- **A** Dragonflies intercept prey in mid-air with very high success, steering on predictive internal models of prey and their own body [D5, D6].
- **A** CSTMD1 responds to one of two small moving targets and ignores the other (winner-takes-all selective attention), and its response depends on the background clutter [D3, D4].
- **A** The dorsal eye region is a short-wave (sky-facing) specialist; dorsal and ventral regions express different opsins [D2].
- **B** Game render: coarse resolution overall, sharper in the dorsal acute band (top of screen), where the prey sky is.
- **C** One target stays "locked" once chosen and a lead marker shows where it will be. This stands for CSTMD1 attention plus predictive interception; the game does not claim dragonflies see a reticle.
- **Excluded**: "dragonflies see thousands of tiny pictures"; any flicker-fusion number (not established for these species).

### Honeybee
- **A** Three receptors (UV, blue, green) [B1]. Many flowers carry UV patterns (nectar guides, bullseyes) invisible to people [B4].
- **A** Low spatial resolution: colour-only targets must subtend ~15° to be found [B3].
- **B** False-colour render using the convention of multispectral flower imaging: bee-green → red, bee-blue → green, bee-UV → blue. Every surface in the game stores its UV reflectance as a separate value, so UV is real game data, not a filter on the final picture.
- **B** Rendered at ~1° per pixel.
- **C** Nectar flowers give points.
- **Excluded**: "bees see purple glow"; "bees see red" (red light weakly stimulates the green receptor; red flowers mostly look dark unless they reflect UV).

### Horse
- **A** Lateral eyes, ~350° total field, binocular overlap 55–80° down the nose, blind area behind and directly under/in front of the nose [H1, H2].
- **A** Sharpest along a horizontal visual streak (16.5–23.3 c/deg), much coarser above/below (~2.7 c/deg) [H2, H4].
- **A** Dichromat [H3].
- **B** Panoramic render of ~340° squeezed onto the screen, binocular zone marked; sharp horizontal band, blurred above/below; dichromat colour transform.
- **C** Distance readout only inside the binocular zone (stereo depth), arrows warn of movement in the monocular zones.
- **Excluded**: the "ramp retina" head-tilt explanation (Harman 1999 argues against it); a plain 360° camera.

### Cat
- **A** Dichromat, neutral point ~505 nm [C1]. Rod-dominated retina and tapetum; sees in light far too dim for people, but the tapetum scatters light and costs sharpness [C2]. Not complete darkness.
- **B** Dim scene brightened by a gain model with noise, blur and dichromat colours; total darkness stays black.
- **C** Levels darken over time.

### Wedge-tailed eagle
- **A** 132–143 c/deg, the highest measured; falls steeply as light dims [E1]. Deep central fovea plus a shallower temporal fovea [E2].
- **A** Raptors have violet-sensitive (not UV) cones and low UV transmission; the claim that kestrels track voles by UV urine trails is disputed [E3, E4].
- **B** Sharp detail across the scene in bright light; detail lost at dusk.
- **C** A distant target is drawn so it is only resolvable at eagle acuity (sub-pixel at human acuity).
- **Excluded**: a "zoom" button; UV vole trails.

### Barn owl
- **A** Acuity ~3–4 c/deg, about ten times worse than human; it barely falls from daylight to darkness, and peaks in dim light [O1, O2].
- **A** Eyes almost fixed in the head; the owl turns its head [O3].
- **B** Very soft image that stays usable as light falls, where human view goes black.
- **C** Hearing is a separate, labelled mechanic (rustle markers), never mixed into the vision render.
- **Excluded**: "owls see in total darkness"; any temporal-resolution number (not established for barn owl).

---

## 4. References

Primary sources unless marked *review*. Evidence strength: High = replicated or several methods; Medium = one solid study; Low = small sample or indirect.

| Id | Reference | Year | Species | Strength | Used for |
|---|---|---|---|---|---|
| D1 | *The visual neuroecology of Anisoptera.* Curr Opin Insect Sci. https://pubmed.ncbi.nlm.nih.gov/32841784/ (*review*) | 2020 | Anisoptera | High | Acute zones, field |
| D2 | Futahashi et al. *Extraordinary diversity of visual opsin genes in dragonflies.* PNAS 112:E1247. https://pmc.ncbi.nlm.nih.gov/articles/PMC4371951 | 2015 | 12 species | High | Opsins, dorsal/ventral |
| D3 | Wiederman & O'Carroll. *Selective attention in an insect visual neuron.* Curr Biol 23:156 | 2013 | *H. tau* | Medium | CSTMD1 lock |
| D4 | *Dragonfly neurons selectively attend to targets within natural scenes*; Front Cell Neurosci. https://www.frontiersin.org/articles/10.3389/fncel.2022.857071/full ; Commun Biol https://www.nature.com/articles/s42003-022-03798-8 | 2022 | *H. tau* | Medium | Clutter, multi-target |
| D5 | Mischiati et al. *Internal models direct dragonfly interception steering.* Nature 517:333 | 2015 | *Plathemis lydia* | Medium | Prediction |
| D6 | Olberg, Worthington & Venator. *Prey pursuit and interception in dragonflies.* J Comp Physiol A 186:155 (success ~97% reported; to re-check in full text) | 2000 | Libellulids | Medium | Capture success |
| D7 | *Localized and long-lasting adaptation in dragonfly target-detecting neurons.* https://pmc.ncbi.nlm.nih.gov/articles/PMC11419696/ | 2024 | *H. tau* | Medium | Target re-detection (future level) |
| B1 | Peitsch et al. *The spectral input systems of hymenopteran insects.* J Comp Physiol A 170:23 | 1992 | *A. mellifera* + others | High | Receptor peaks |
| B2 | Hempel de Ibarra, Vorobyev & Menzel. *Mechanisms, functions and ecology of colour vision in the honeybee.* https://pmc.ncbi.nlm.nih.gov/articles/PMC4035557/ (*review*) | 2014 | *A. mellifera* | High | Colour vision |
| B3 | Giurfa et al. *Detection of coloured stimuli by honeybees.* J Comp Physiol A 178:699; Vasas et al. 2017 https://link.springer.com/article/10.1007/s00359-017-1156-x | 1996 / 2017 | *A. mellifera* | High | 15°/5° detection, green-only motion |
| B4 | *Bees, flowers and UV* https://pmc.ncbi.nlm.nih.gov/articles/PMC12477309/ (*review*) | 2025 | Bees | High | UV floral patterns |
| B5 | Hempel de Ibarra et al. *Getting to the start line.* https://pmc.ncbi.nlm.nih.gov/articles/PMC4196025/ (*review*) | 2014 | *Bombus*, *Apis* | Medium | Approach to flowers |
| H1 | Rørvang, Nielsen & McLean. *Sensory abilities of horses and their importance for equitation science.* Front Vet Sci 7:633. https://www.frontiersin.org/journals/veterinary-science/articles/10.3389/fvets.2020.00633/full (*review*) | 2020 | *E. caballus* | High | Field, dim light, movement |
| H2 | Harman et al. *Horse vision and an explanation for the visual behaviour originally explained by the "ramp retina".* Equine Vet J 31:384 | 1999 | *E. caballus* | Medium | Streak acuity, binocular ~80° |
| H3 | Carroll et al. *Photopigment basis for dichromatic color vision in the horse.* J Vis 1:80 | 2001 | *E. caballus* | High | Dichromacy |
| H4 | Timney & Keil. *Visual acuity in the horse.* Vision Res 32:2289 | 1992 | *E. caballus* | Medium | 23.3 c/deg |
| H5 | *Do you see what I see? Horses and 2D projections.* https://pmc.ncbi.nlm.nih.gov/articles/PMC9980859/ | 2023 | *E. caballus* | Medium | Lab fact card |
| C1 | Clark & Clark. *Neutral point testing of color vision in the domestic cat.* Exp Eye Res 153:23. https://pubmed.ncbi.nlm.nih.gov/27720709/ | 2016 | *F. catus* | Medium | Dichromacy, 505 nm |
| C2 | Comparison of cat and human dim-light vision (tapetum +29%, scatter). https://pmc.ncbi.nlm.nih.gov/articles/PMC2724355 | 2009 | *F. catus* | Medium | Dim light trade-off |
| C3 | Merck Veterinary Manual, *Eye structure and function in cats* (*reference text*) | — | *F. catus* | Medium | Acuity range, rods |
| E1 | Reymond. *Spatial visual acuity of the eagle Aquila audax.* Vision Res 25:1477. https://pubmed.ncbi.nlm.nih.gov/4090282/ | 1985 | *A. audax* | Medium (few birds) | Acuity vs luminance |
| E2 | Mitkus et al. *The visual system of diurnal birds of prey: updated review.* https://pubmed.ncbi.nlm.nih.gov/28209509/ (*review*) | 2017 | Raptors | High | Foveae |
| E3 | Potier et al. *Visual adaptations of diurnal and nocturnal raptors.* https://pubmed.ncbi.nlm.nih.gov/32654971/ (*review*) | 2020 | Raptors | High | Cones, comparison with owls |
| E4 | Lind, Mitkus, Olsson & Kelber. *Ultraviolet sensitivity and colour vision in raptor foraging.* J Exp Biol 216:1819 | 2013 | Raptors | Medium | VS cones, UV trail claim disputed |
| E5 | Potier et al. *Visual field shape and foraging ecology in diurnal raptors.* J Exp Biol 221 | 2018 | 15 Accipitriformes | Medium | Binocular width |
| O1 | Harmening et al. *Spatial contrast sensitivity and grating acuity of barn owls.* J Vis 9(7):13. https://ao.ukbonn.de/owls/pdf/Harmening2009BarnOwlCSF.pdf | 2009 | *T. alba* (n=2) | Low–Medium | 3–4 c/deg |
| O2 | Orlowski, Harmening & Wagner. *Night vision in barn owls.* J Vis 12(13):4 | 2012 | *T. alba* (n=3) | Low–Medium | Acuity vs darkness |
| O3 | Barn owl eye movements limited to a few degrees (Steinbach & Money 1973; du Lac & Knudsen 1990) | 1973/1990 | *T. alba* | Medium | Head turning |
| O4 | Martin. *The visual fields of the tawny owl, Strix aluco.* Vision Res 24:1739 | 1984 | *S. aluco* | Medium | Field geometry (other species) |

---

## 5. Verification log (2026-11-23, Stage 1 of the full build)

Rule applied: a number goes into gameplay only if it was read in the primary source's abstract or text. Numbers that
reach us only through other papers are shown as a range or dropped.

| Question | What was checked | Decision in the game |
|---|---|---|
| Dragonfly "97% catch rate" | Olberg, Worthington & Venator 2000 (*Erythemis simplicicollis*, *Leucorrhinia intacta*, 36 filmed flights): its abstract describes interception steering but gives no success rate. The "up to 97%" figure appears only as a citation in later papers (Combes et al. 2013, Integr Comp Biol 53:787). | **Number dropped.** The game says "very high capture success" (A, D6), and "steer to keep the prey's image still on the eye" (A, Olberg 2000). |
| Horse binocular field | Published estimates run 55–80°. Harman 1999 is cited for the top of the range by reviews, but we could not read the figure in the paper itself; ~65° is the figure most often cited (reviews, Rørvang 2020 gives 65–80°). | **65° wedge used** (B), labelled "estimates 55–80°". The total field is drawn as 340° of the ~350° reported, leaving a 20° rear blind zone (B; rear blind area size varies with head position). |
| Cat acuity | Primary behavioural papers: Blake, Cool & Crawford 1974 (Vision Res 14:1211) and Jacobson, Franklin & McDonald 1976 (Vision Res 16:1141); a later behavioural grating study reports ~8–9 c/deg and says this is above most earlier estimates. Full texts not read. | **Range used: 5–9 c/deg**; the render uses ~6 c/deg in bright light, lower in dim light (B). The Merck figure is no longer used as evidence. |
| Eagle acuity conditions | Reymond 1985 abstract: behavioural acuity measured across luminance; maximum 132–143 c/deg; matches the anatomical limit of the deep fovea; declines sharply as luminance falls. Very few birds (single-individual designs are a known limit of raptor acuity work). | **Range 132–143 c/deg** shown; dusk penalty modelled as a steep decline (B, shape only, not the paper's curve). Strength downgraded to "Medium, few individuals". |
| Barn owl visual field | Potier et al. 2023 (Proc R Soc B 290:20230664, 23 owl species, ophthalmoscopic reflex, alert birds): maximum binocular overlap across owls 34–54.5°; barn owls (no fovea) have a binocular region "considerably narrower" than Strigidae; the barn owl's own value is in the supplement (not read). Rear blind area ≤ 180° in all species; tawny owl 160°. | **Barn owl field drawn qualitatively**: binocular wedge narrower than the owl mean (45°), shown as ~40° and labelled B. Tawny owl numbers are no longer used for the barn owl. The owl trial does not depend on field width. |
| Bee receptor peaks | Two sources give the green peak as 544 nm (Peitsch 1992) or 556 nm (Menzel & Backhaus 1991). | Shown as "~540–560 nm". |
| Bee detection angle | Giurfa 1996 via Vasas 2017: chromatic-only targets need ~15°, green-contrast targets ~5°. | Bee render resolution ~1° per sample (B); flowers must be approached (C rule follows from A). |
| Owl acuity vs darkness | Harmening 2009 (n=2): 2.6–4.0 c/deg. Orlowski 2012 (n=3): acuity barely falls from photopic to scotopic; peak at mesopic (4×10⁻² cd/m²); about ¼ of max after a 5.5 log-unit drop. | Used as the core owl mechanic (B). Small sample size shown on the fact card. |

New references:
- D8. Combes et al. *Capture success and efficiency of dragonflies pursuing different types of prey.* Integr Comp Biol 53:787 (2013). https://academic.oup.com/icb/article/53/5/787/733390
- C4. Blake, Cool & Crawford. *Visual resolution in the cat.* Vision Res 14:1211 (1974).
- C5. Jacobson, Franklin & McDonald. *Visual acuity of the cat.* Vision Res 16:1141 (1976).
- O5. Potier et al. *Binocular field configuration in owls: the role of foraging ecology.* Proc R Soc B 290:20230664 (2023). https://pmc.ncbi.nlm.nih.gov/articles/PMC10581762/

Still open (not blocking): read Table S1 of O5 for the barn owl's exact binocular width; read Harman 1999 full text.

## 6. Dim-light model, blur calibration and how the trials use them (2026-11-25)

All numbers below are in `js/vision.js` (`AV.LIGHT`, `AV.dimLight`, `AV.BLUR_K`). Labels: A = measured in that species,
B = our approximation of a measured result for a screen, C = game rule.

**Light levels (B, textbook orders of magnitude):** day 2000 cd/m², dusk 3, moonlight 0.03, starlight 3×10⁻⁴,
overcast night 10⁻⁶. Each trial level names its light level; the scene is rendered and then the eye model decides
what survives.

| Eye | What the model does | Source |
|---|---|---|
| Human | Detail (c/°) vs log luminance through these points: 0.5 at 10⁻⁵·³, 1.5 at 10⁻⁴, 4 at 10⁻²·⁴, 20 at 1, 60 at 10 cd/m² (B, interpolated). Visibility rises over 3 log units above the detection threshold 5.6×10⁻⁶ cd/m². Colour fades between 3 and 0.003 cd/m² (rod vision is colour-blind). | Kang et al. 2009 (threshold, rod limit ~4 c/° at 10⁻²·⁴); Shlaer 1937 (rod–cone break) |
| Cat | Same detail curve as a person, never above the cat's daylight ~6 c/°; visibility threshold 0.74 log units (≈5.5×) lower. So at moonlight and below the cat view is brighter, but not sharper per degree; in daylight a person sees ~10× finer detail. | Kang et al. 2009 (A: cat 0.74 log units more sensitive for coarse gratings, humans better above ~½ c/°; tapetum adds 0.11 log units) |
| Barn owl | Detail 3.5–4 c/° in daylight and mesopic light, ~1 c/° at 10⁻³·⁹, 0.5 c/° at 10⁻⁶ (B). Visibility stays near full down to 10⁻³·⁹ cd/m², then fades. Below that the game says the owl hunts by hearing (A, Konishi 1973) and shows hearing separately from vision. | Orlowski et al. 2012 (A, n = 3: acuity barely falls with light, ~¼ remains after 5.5 log units); Harmening et al. 2009 |
| Eagle | 140 c/° in daylight, falling steeply from 30 down to 0.03 cd/m² (B: the shape follows Reymond's description, not his exact curve). | Reymond 1985 (A, few birds) |
| Dragonfly, bee, horse | Detail scaled with the human light curve (B; their dim-light behaviour is not modelled further and the trials are daytime). | — |

What is *not* claimed: absolute owl sensitivity (not measured; the owl's dark-level fade is our assumption, labelled
B); that any animal sees in total darkness (the game says no eye does); that the eagle's dusk curve is Reymond's.

**Blur calibration.** Detail is shown by a Gaussian blur whose width is `BLUR_K × (screen px per degree at the view
centre) ÷ (eye c/°)`, with `BLUR_K = 0.34` so a grating at the eye's limit keeps ~10% contrast
(MTF = exp(−2π²K²)). The test suite renders real gratings through each eye: measured contrast at the limit 9–15%,
at half the limit 27–38% (owl, bee, dragonfly). A screen cannot show detail finer than its own pixels, so:

- **Eagle (Distant Details):** both eyes look through the same fixed 22° view (no zoom control) and the eagle is mapped
  to the screen's own limit; the human view is blurred by the measured ratio 140 : 60 ≈ 2.3 (relative acuity, B). The
  game says so on the fact card.
- **Bee UV:** UV, blue and green receptor signals are shown as blue, green and red (false colour, B). Flower UV
  patterns are illustrative (their geometry is based on published bullseye patterns; exact reflectances are not
  measured for these flowers).

**How each trial depends on the eye swap**

| Trial | Human eyes are better for | The animal's eyes are needed for | Labels |
|---|---|---|---|
| Midge Hunt (dragonfly) | Telling a mosquito's long legs from a midge (fine detail) | Locking on (CSTMD1) while prey stays in the sharp dorsal zone, and striking at the predicted point | Lock and lead ring: C drawn from A (Wiederman & O'Carroll 2013; Mischiati 2015) |
| Nectar Guides (bee) | Spotting flower patches from afar | Seeing UV nectar guides (invisible in human colour) | UV patterns: B; bees use them: A |
| Blind Spot (horse) | Telling wolf from pony in the centre | Noticing movement across ~340° | Field 340° and 65° binocular wedge: B; rear hearing cue: C |
| Night Stalker (cat) | Fine detail where the lamp lights the yard | Seeing anything at all in moonlight/starlight | Light model: B from A (Kang 2009); mouse = scaled CC0 rat model (stated in Credits) |
| Distant Details (eagle) | (Shows what you would miss) | Telling rabbits from rocks and stumps 40–280 m away | Relative acuity: B; dusk decline: B from A |
| Silent Hunter (owl) | Nothing much: human vision collapses first | Seeing in moon/starlight; hearing in the darkest level | Vision: B from A (Orlowski 2012); hearing rings: C, drawn separately from vision |
