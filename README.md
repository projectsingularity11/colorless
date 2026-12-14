# Undertone · The Unsent Letter

A playable browser prototype for Blooms for Glooms, a Klein High School HOSA mental health promotion team. Sonya and her best friend audition for the castle choir. One gets in. The other spends the next afternoon telling everybody how thrilled she is.

## Play and build

Open Undertone in a WebGL 2 browser. Desktop uses a keyboard and mouse. On a phone or tablet, drag the left pad to move, push to the edge to run, and swipe the garden to look around. Tap Guide when you lose the way. Talk, Read, or Ring appears when you reach the marked stop. The Satchel pauses the game. Portrait and landscape are supported; saves stay in the current browser. Click New story for three short illustrated opening cards, or Skip intro to play immediately. Continue opens the saved story without replaying them. Use WASD to walk, Shift to run and Space to jump. Moving the mouse turns the camera. Left and right arrows also turn if pointer lock is unavailable. F sends a folded paper guide and turns toward the next waypoint. It never changes your speed. Q twirls and opens nearby silver buds. Use E near the marked friend, bell or post. Choose with numbers or arrows and E. The first E can reveal a line; the next advances. Settings on the title screen or in the satchel offers Slow, Normal, Fast, and Instant. Reduced motion defaults to Instant. Escape pauses and opens the satchel. Return to path reloads the last completed interaction. A new story replaces this edition’s save only after confirmation.

Install Node 22.12 or newer and run `npm ci`, then `npm run dev`. Run `npm test`, `npm run test:play` and `npm run build` for the story checks, accelerated browser playthroughs and production bundle. The browser test needs system Chromium at /usr/bin/chromium or `npx playwright install chromium`. Vercel serves dist. No runtime API keys or asset downloads from third parties. To regenerate the shared character base, run `blender -b -P flowers.py` from the repository root using Blender 4.3.2. Individual crowns, fabric and expressions are built at runtime in garden/petals.js, garden/tailor.js and garden/actors.js.

## Design and production plan

### 1. Put the player inside the awkward pause

The private words and the spoken words can differ. At the gate both choices lead to “I’m fine!” The selected line returns on the terrace. Preserve both the tap response and the spoken one. Asking for quiet or keeping the card is valid. No points, compulsory disclosure, medical labels, public reading of private mail or bad endings. The last question about lunch should stay small and unresolved.

### 2. Compose each stop around an action

The timing below is a target for first-time readers with exploration, not a measured completion time. The main story visits 26 stops. All 35 original indices remain stable in garden/story.js for save compatibility; Continue skips retired stops. Each row begins after the preceding bell.

| Minutes | Ward | Action and story | Look and sound |
|---|---|---|---|
| 0–5 | Poppy Gate | Meet Mina, sort seals, fold a first draft, collect and divide the ticket. | Scarlet pennants, warm limestone, bright poppies, a sparse plucked melody. |
| 5–10 | Orchard Ward | Restore a cut line, listen to Tory and post his own request. | Ochre canopies and a stage curtain. Add the upper part to the music. |
| 10–15 | Violet Court | Unpick a seam. Let Iris choose how to share unfinished work. | Violet trees, hanging cloth, first rain and a lower melody. |
| 15–20 | Rain Gallery | Inscribe a sign, protect Fern’s privacy and try the roof signal. | Cool greens, long arches, tapping rhythm over rain. |
| 20–25 | Lantern Yard | Return a ribbon. Put two apparently conflicting feelings on one card. Ask Fiona to wait. | Copper trees, lifted clouds and floating lights. |
| 25–30 | Crown Terrace | Read the icing-stained note. Send the letter privately or keep it. Meet Mina, then ring the last bell. | Rose trees, high spires, stacked bell notes, then a short letter home. |

### 3. Establish scale and navigation

Each ward is 110 metres long. The north road leads through an arch to a rising 40 metre bridge. A new bell changes the objective. A gold diamond sits above the target. When the route crosses a bridge, the guide first leads to the bridge mouth. Running is the fastest way across. The folded letter makes the next direction visible without a permanent navigation strip. Talking stops Sonya while the plants, weather and faces move. The camera eases into a two-shot.

### 4. Art and interaction references

- The supplied campaign posts determine the six palettes, gingham, nameplate, sewn patches, notebook and translucent tape. The little flower on the brand tag preserves the original eye direction. Reuse the same paper mountain panorama across the menu and play.
- [Nintendo’s GDC session overview](https://www.gdcvault.com/play/1024562/) and [developer interview](https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-9-the-legend-of-zelda-tears-of-the-kingdom-part-2/) inform the emphasis on a readable destination and using a repeated object in play and story. Our repeated object is the folded letter. A compact ward and destination label stays visible; the interaction prompt appears when close.
- [Sony Pictures Imageworks](https://www.imageworks.com/our-craft/feature-animation/movies/spider-man-spider-verse) discusses expressive staging, facial line work, printing and stepped poses. Retain the bold warm and cool color separation. Feedback ruled out heavy ink, ubiquitous halftones and stepped locomotion.
- [A Short Hike](https://ashorthike.com/) and the [2020 IGF archive](https://igf.com/2020) informed the ascent and optional sightseeing. [Florence](https://annapurnainteractive.com/games/florence) informed the different small actions. [Before Your Eyes](https://store.steampowered.com/app/1082430/) informed the gap between intention and what the player can bring themselves to do. Audience reception was checked against each game’s Steam page. This game uses no camera input.
- [Procedural Grass in Ghost of Tsushima](https://www.gdcvault.com/play/1027033/) and [Roystan’s grass tutorial](https://roystan.net/articles/grass-shader/) inform varying blade height, orientation, grouping and flex. Grass patches near the camera use actual tapered triangles. Distant tree leaf clusters use camera-facing cards.
- [Daniel Holden on springs](https://theorangeduck.com/page/spring-roll-call), [David Rosen’s animation session overview](https://www.gdcvault.com/play/1020583/) and [Ubisoft’s motion matching overview](https://www.gdcvault.com/play/1022985/) informed the comparison of procedural and captured motion. This build uses distance-driven procedural poses, exponential damping, torso counter-rotation and a separate landing pose. There is no motion capture dataset.

### Implementation notes from the reference pass

- [EZ Tree by Daniel Greenheck](https://github.com/dgreenheck/ez-tree) supplies the branching topology for ash, oak and aspen. Run `node bake-trees.mjs` to regenerate the compressed branch coordinates and crown anchors. The game instances the exported meshes, rotates adjacent specimens, and layers leaf clusters at branch tips with warmer, brighter upper leaves. The generator and its texture library stay out of the browser bundle. Its MIT notice is in public.
- [Three.js weighted scatter example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_instancing_scatter.html) shows how to separate sampling from drawing. The garden uses its own path clearance mask for blade and blossom placement. Wind travels through the blades with a position-dependent phase. The mesh roots stay fixed.
- [Three.js skeletal blending example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_animation_skinning_blending.html) shows how weighted actions transition as movement changes. Sonya mixes poses through speed and ground contact. A foot moves back by the distance travelled during its contact window. An analytic two-link knee reaches the boot, and the trailing heel lifts before the next contact. On slopes, the body samples ground height at its center, so feet can still cut through steep ground.
- In the two Zelda references, look at the value difference between nearby grass and far ridges, the placement of a landmark above the horizon, and how the camera keeps the next climb readable while turning. For Undertone the warm foreground, cool mist, bell towers and gold letter trail serve these roles. The handmade paper sky and stitched materials tie the landscape to the campaign. All models and locations are original to this game or procedurally generated.
- For animation review, sample the rendered canvas at a fixed timestep and inspect successive frames around planting, push-off, recovery, jump apex, landing and braking. Separately check a live release build for frame pacing. Fixed-timestep video alone cannot measure performance.

### 5. Prototype checks and competition pass

1. Verify the build on a fresh checkout. Run the two browser routes. They exercise both sets of choices, wrong puzzle inputs, checkpoint reload, jumping, pause recovery and arrival at the last letter. They skip visual rendering and do not measure frame rate.
2. Inspect the normal rendered view while walking uphill, turning toward a friend and returning from pause. Look for feet sliding, intersecting leaves, camera obstructions, frame spikes and unreadable prompts.
3. On an actual school laptop, measure frame time, cold load and pause recovery. Target sustained 30 fps under integrated graphics. Lower shadow resolution, distant flower count and foliage density before compromising interface resolution.
4. Observe three first-time players without coaching. Record time to Mina, whether they discover F and Escape, where they get lost, and total minutes. If readers rush through, add meaningful scenes instead of slowing walking or delaying dialogue.
5. Ask a school counselor to review language and the team to verify competition rules and asset disclosures. Ask players what Sonya wanted to say and whether they felt free to leave the letter closed. Do not collect their own mental health history.

### Credits and privacy

Original campaign concept by Lynn Gameson and Assirem Benseddik. Team reference art supplied in the brief. The world combines Blender assets, procedural geometry and original textures with a hand-directed paper theatre and a pre-rendered original score. Development was AI-assisted. Fonts from Fontsource under their respective included licenses. No Nintendo, Sony film or other game assets are distributed. Choices stay in browser local storage under undertone.letter.1. No name, microphone, camera, analytics or typed personal story is required.

## The Unsent Letter — garden polish playtest

This revision continues the six-ward castle build. It does not change the story,
choices or save format. Attention went to the things players actually touch:
reworked facial expression and eyelines, limestone courses on the castle,
more readable letters and mailboxes, steady bridge surfaces, weather and flower
movement tied to the world, and a denser, step-responsive meadow.

WASD now walks at 6.15 world units per second; Shift runs at 9.7. F is for
directions only and does not boost a jump. Q twirls and can open one of 18
optional silver buds. Found melodies can be replayed from the satchel.
The title sun changes the hour; the sealed envelope opens Mina's note.

The cloth and paper palette takes inspiration from handmade scrapbooks,
while modeled scenery, sky and collisions use the in-game 3D world. The
Nintendo and Sony references in the art notes are references only, not assets.

- `npm ci && npm run dev`: start a development build.
- `npm test && npm run build`: story and production-build checks.
- `npx playwright install chromium && npm run test:play`: two complete
  browser routes with controls, checkpoint and collector checks. Set
  `CHROMIUM_PATH` to use a separately installed Chromium binary.
- `node tools/offline.mjs`: build a single playable HTML file in `offline/`.
  It is the same game with its assets bundled; no install, server or login.
  The offline save is separate from the public Vercel site's save.

`flowers.py` regenerates `garden/bloom.glb` with Blender. `score.py`
regenerates the archived Lunch Bell cues and the in-game silver-bud chime using FluidSynth,
FFmpeg and the TimGM6mb SoundFont (Tim Brechbill and David Bolton, GPL-2.0).
The SoundFont itself is not bundled; see the
[Debian SoundFont package and copyright](https://packages.debian.org/stable/timgm6mb-soundfont).

The current score is **The Water Between Us**, the original chamber
recording exported by the earlier Undertone build and supplied by Assirem.
The game streams a compact conversion of that recording; the original WAV
is unchanged. [Versilian Studios Community Edition](https://github.com/sgossner/VSCO-2-CE)
provided the CC0 orchestral samples. The track ducks under dialogue and
does not restart at each chapter.

The castle sits in a single continuous valley mesh, including the ground
under all five bridges. Ward meshes share identical seam vertices and
lighting normals, even at distant detail, while the collision elevations
and save format are unchanged. Roofs share a mipmapped slate atlas with
modeled eaves, ridges, chimneys and masonry supports.

The terrain tests sample both shoulders, bridge valleys and the map's end
slopes for gaps. They also check that distant meshes match their neighbors
and that the new hillside never protrudes into the playable path.

Sonya slides along the low perimeter and bridge rails instead of being
pushed sideways by the narrowing path. The camera checks the rendered
terrain, deck and coping for clearance. Any existing save can continue.
