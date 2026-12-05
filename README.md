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

The build and dev commands prepare and cache the licensed rooftop and bedroom additions in `public/vendor`. They use pinned downloadable sources, described in the asset credits. The built game serves them locally and does not need the asset providers during play.

## This edition

Colorless is a first-person story about Sonya, a project, and two days when “I’m fine” doesn’t quite cover it. The bedroom, hallway, and courtyard use licensed photographed skies and surfaces adapted to the game’s 3D sets. CC0 skinned actors preserve collision and conversation targets while playing baked character motion. The chapter palette shifts from cool low chroma to warm choices and an open final room. The three support routes lead to route-specific codas.

A door rotates and camera motion carries the player to the next scene; reduced-motion mode skips the animated travel, without changing progress. Some world props and the notebook retain their interactive geometry from the previous edition.

## Controls

- **Click the world once** to capture the mouse: movement then looks around without holding a button. **Escape** releases the cursor / opens pause.
- **W / S** forward/back; **A / D** strafe. Arrow keys also walk/turn.
- The centered reticle selects only a nearby visible surface. **E** or a click while captured interacts. Solid scenery blocks raycasts.
- **P / Places** opens the location menu and offers an accessible collision-aware route to an object or person. Manual movement cancels assisted walking.
- **Enter / Space** finishes revealing a line, then advances. Up/Down or W/S selects a dialogue response.
- **J** opens the notebook. **M** mutes. **F** toggles fullscreen.
- Touch: swipe to look; on-screen movement, interaction, journal, and Places controls.

Pointer lock requires a click under browser rules. Opening dialogue or a menu releases it so controls are usable. Fullscreen has a full-window theater fallback. Reduced motion removes ambient character movement and decorative transitions; camera shake/head bob is absent.

On the rooftop, press **Space** or **Jump** on touch to hop onto the low worktable steps. The ground-level approach from **Places** reaches the same paper pieces. Jump height does not enter story saves.

## Notebook and saves

The notebook has **Find the words** and **Collected moments** pages. Memories reflect story progress. The personal-writing page stores up to 2,000 characters locally; text stays in the browser. Writing does not trigger movement/fullscreen/mute shortcuts. Story communication choices remain equally valid and feed all three final routes.

Version-two story saves migrate the earlier version-one format. An unfinished conversation repeats safely on reload. Explicit restarts preserve settings and personal writing. Malformed or unavailable storage never prevents play; unavailable storage cannot keep progress between sessions.

## Story

The complete five-scene story includes the family incident, immediate blank-page reflection, Mina's masking conversation, Tory's paper garden, evening words, bedtime reflection, three final support routes, and shared ending. There is no combat, scoring, timed failure, diagnosis, or claim that one conversation fixes emotional distress.

## Audio and assets

The piano track is Kistol’s 25-second CC0 recording “Sadness”, decoded into one looping buffer. Two recorded CC BY effects replace synthesized scene cues. Dialogue is captioned and does not require sound. Master mute and separate piano/effects levels are in Settings. Audio begins only after a gesture. No external streams or API keys are needed.

Special Elite uses Apache 2.0; Caveat uses SIL OFL. Licenses are in `public/licenses`. `public/art` documents the user-supplied character reference. The exact upstream models, panoramas, maps, and recordings are in [asset credits](public/vendor/CREDITS.md).

## Modules

- `src/game/three/world.ts`: WebGL renderer, lighting/grade, resource disposal, real-surface raycasting, notebook/door animation.
- `src/game/three/rooms.ts`: physical room architecture, furniture, doors, notebook, props and interaction anchors.
- `src/game/three/flora.ts`: sculpted flower characters, breathing/blink/voice animation, branching trees and plants.
- `src/game/three/geometry.ts`, `materials.ts`: shared geometry and local procedural PBR surfaces.
- `src/game/layout.ts`, `camera.ts`: shared collision dimensions, swept movement, A* and line-of-sight path smoothing.
- `src/components/GameCanvas.tsx`: first-person input, Pointer Lock, camera, assisted travel, animation-completed scene transitions.
- `src/game/state.ts`, `dialogue.ts`, `scenes.ts`: narrative states, saves, complete dialogue and available interactions.
- `src/game/journal.ts`: local personal-note persistence.
- `src/game/audio.ts`: licensed recording playback and master/effects settings.

## Checks

```sh
npm test
npm run test:e2e
```

Browser tests support Playwright Chromium, or set `CHROMIUM_EXECUTABLE` for an installed browser. SwiftShader is enabled for cloud checks. Functional browser checks use a moderate viewport; visual checks explicitly capture desktop and portrait sizes. No lint runner is configured.

## Deploy

Vercel uses `npm run build` and output `dist` through `vercel.json`. No runtime application secrets are needed.

```sh
npx vercel login
npx vercel --prod
```

Production: https://colorless-three.vercel.app. The existing Vercel project tracks GitHub main.

## Practical limits

This is a small authored 3D game, with stylized sculpted flower characters and natural material treatment. It is not a photogrammetry or open-world production. WebGL2 is required. Rendering lowers its resolution/frame budget on software graphics; native hardware acceleration is recommended. Collision is swept first-person movement against measured static footprints, with fixed-step rooftop jumps, landings and an assisted ground route. Browser checks are Chromium-based rather than a certification of every device.
