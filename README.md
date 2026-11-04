# COLORLESS

A complete first-person 3D narrative adventure about emotional masking, friendship, and finding one honest sentence. Game idea by **Lynn Gameson**; game maker **Assirem Benseddik**.

## Run

Requires Node 22.12+ (tested with Node 24), npm, and a current browser with WebGL2/hardware acceleration.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## What changed in the 3D edition

The old software-projected shapes and camera-facing character images are replaced with Three.js/WebGL meshes. Flower heads, petals, eyes, limbs, leaves and satchels have volume and fixed world orientation. Wood, stone, cotton, paper, ceramic, and metal use physically based materials, local procedural surface textures, environment lighting, and actual shadow maps. The supplied PDF's character silhouettes and palettes remain the identity reference; its original drawings remain in scrapbook UI portraits only.

The bedroom has a framed bed, rounded mattress, creased sheet, draped quilt, pillows, wooden furniture, curtain folds, a ceramic plant, and a modeled hinged notebook. The courtyard has a branching tree with instanced curved leaves, dimensional bench/table/display, planting beds and architectural window frames. No world object uses a camera-facing PNG.

A door rotates on its hinge before the camera passes through it and the screen fades to white. The next scene fades in. Story advancement is driven by the completed animation callback. Music and voice synthesis remain unchanged from the approved version.

## Controls

- **Click the world once** to capture the mouse: movement then looks around without holding a button. **Escape** releases the cursor / opens pause.
- **W / S** forward/back; **A / D** strafe. Arrow keys also walk/turn.
- The centered reticle selects only a nearby visible surface. **E** or a click while captured interacts. Solid scenery blocks raycasts.
- **P / Places** opens the location menu and offers an accessible collision-aware route to an object or person. Manual movement cancels assisted walking.
- **Enter / Space** finishes revealing a line, then advances. Up/Down or W/S selects a dialogue response.
- **J** opens the notebook. **M** mutes. **F** toggles fullscreen.
- Touch: swipe to look; on-screen movement, interaction, journal, and Places controls.

Pointer lock requires a click under browser rules. Opening dialogue or a menu releases it so controls are usable. Fullscreen has a full-window theater fallback. Reduced motion removes ambient character movement and decorative transitions; camera shake/head bob is absent.

## Notebook and saves

The notebook has **Find the words** and **Collected moments** pages. Memories reflect story progress. The personal-writing page stores up to 2,000 characters locally; text stays in the browser. Writing does not trigger movement/fullscreen/mute shortcuts. Story communication choices remain equally valid and feed all three final routes.

Version-two story saves migrate the earlier version-one format. An unfinished conversation repeats safely on reload. Explicit restarts preserve settings and personal writing. Malformed or unavailable storage never prevents play; unavailable storage cannot keep progress between sessions.

## Story

The complete five-scene story includes the family incident, immediate blank-page reflection, Mina's masking conversation, Tory's paper garden, evening words, bedtime reflection, three final support routes, and shared ending. There is no combat, scoring, timed failure, diagnosis, or claim that one conversation fixes emotional distress.

## Audio and assets

The original local score, room reverb, interaction tones, and character mumbles are preserved. Master sound and separate music/voice volumes are in Settings. Audio begins only after a gesture. No external streams or API keys are needed.

Special Elite uses Apache 2.0; Caveat uses SIL OFL. Licenses are in `public/licenses`. `public/art` documents the user-supplied character reference. All world geometry and surface textures are authored locally in the project.

## Modules

- `src/game/three/world.ts`: WebGL renderer, lighting/grade, resource disposal, real-surface raycasting, notebook/door animation.
- `src/game/three/rooms.ts`: physical room architecture, furniture, doors, notebook, props and interaction anchors.
- `src/game/three/flora.ts`: sculpted flower characters, breathing/blink/voice animation, branching trees and plants.
- `src/game/three/geometry.ts`, `materials.ts`: shared geometry and local procedural PBR surfaces.
- `src/game/layout.ts`, `camera.ts`: shared collision dimensions, swept movement, A* and line-of-sight path smoothing.
- `src/components/GameCanvas.tsx`: first-person input, Pointer Lock, camera, assisted travel, animation-completed scene transitions.
- `src/game/state.ts`, `dialogue.ts`, `scenes.ts`: narrative states, saves, complete dialogue and available interactions.
- `src/game/journal.ts`: local personal-note persistence.
- `src/game/audio.ts`: preserved original soundtrack and voices.

## Checks

```sh
npm test
npm run test:e2e
```

Browser tests use `/usr/bin/chromium` with SwiftShader enabled in this cloud workspace. On another machine install Playwright's Chromium and adjust `executablePath`. Functional browser checks use a moderate viewport; visual checks explicitly capture desktop and portrait sizes. No lint runner is configured.

## Deploy

Vercel uses `npm run build` and output `dist` through `vercel.json`. No runtime application secrets are needed.

```sh
npx vercel login
npx vercel --prod
```

The repository is pushed to GitHub main. Direct Vercel deployment has been blocked by missing account credentials. Cloud-environment publication is a separate operation.

## Practical limits

This is a small authored 3D game, with stylized sculpted flower characters and natural material treatment. It is not a photogrammetry or open-world production. WebGL2 is required. Rendering lowers its resolution/frame budget on software graphics; native hardware acceleration is recommended. Collision is swept first-person movement against measured static footprints, without jumping or a general rigid-body simulation. Browser checks are Chromium-based rather than a certification of every device.
