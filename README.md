# COLORLESS

A complete first-person **2.5D scrapbook narrative adventure** about emotional masking, friendship, and finding the words to ask for support.

Game idea by **Lynn Gameson**. Game maker: **Assirem Benseddik**.

## Run and check

Requires Node.js 22.12+ and npm (tested with Node 24).

```sh
npm ci
npm run dev
npm run build       # TypeScript + production Vite build
npm run preview     # Serve dist
npm test            # Narrative, save migration, and collision/path checks
npm run test:e2e    # Real Chromium playthrough and interface checks
```

Browser tests use `/usr/bin/chromium` in this cloud environment. Elsewhere run `npx playwright install chromium` and remove `executablePath` from `playwright.config.ts`. No lint configuration is installed.

## Explore

- **W / S**: forward / back. **A / D**: strafe.
- **Left / Right arrows**: turn. Up / Down arrows: forward / back.
- **Drag the world** to look. Click a small paper dot to approach an object.
- **Places**: choose a person or object; Sonya walks there along a collision-aware route. Press E or click the interaction prompt on arrival.
- **E**: interact. **Enter / Space**: finish revealing a line, then continue.
- **Up / Down or W / S in dialogue**: choose a response. Tab also reaches controls.
- **J**: notebook. **Escape**: pause / close a menu. **M**: master mute. **F**: fullscreen.
- Touch: drag to look, use the four movement buttons and Interact, or use Places.

Fullscreen uses the native browser API. Browsers without support fall back to a full-window theater view. Portrait remains playable. Reduced motion removes character breathing and transitions; the camera never shakes or bobs.

## Story

Collect Sonya’s bag. After the family argument, return to the notebook and sit with the blank page before school. Talk to Mina, help Tory place three paper pieces, write one sentence that evening, pack the notebook, and reflect in bed. The next morning, approach Mina, Tory, or Ms. Iris. Every route reaches the complete shared ending. There are no wrong answers, forced waits, scores, or failure states.

World hues become darker and less saturated after the incident and the masking conversation. A four-second warming follows an honest exchange; some muted areas remain. HTML text is always legible.

## Exact supplied character art

`public/art/character-sheet.png` is the original embedded image extracted from the user’s PDF. Sonya is its bottom-left yellow flower; supporting characters use the other supplied designs. The renderer preserves the original petals, face shapes, eyes, and base colors, removes only the connected white background, and adds paper stems/bodies, satchels, and subtle expression overlays. See `public/art/README.md` for the mapping. No generated substitute face designs are used.

## Music and little voices

An original local Web Audio score uses piano-like decays, slow chord beds, sparse notes, room reverb, and scene-specific minor/major motifs. The music gains a warmer upper layer after connection. Characters have distinct soft, rhythmic mumble timbres; private thoughts are silent. Master audio, music volume, and character-voice volume are independent settings. Audio begins only after a user gesture, and play remains available without it. No copyrighted YouTube track is downloaded, streamed, or required.

Special Elite and Caveat are locally bundled open fonts. Their licenses are in `public/licenses`.

## Modules

- `src/game/state.ts`: story gates, version-two saves, version-one migration, settings.
- `src/game/dialogue.ts`: data-driven story text, spoken choices, morning/bedtime reflections.
- `src/game/scenes.ts`: objectives and available interactions.
- `src/game/camera.ts`: first-person coordinates, boundaries, collision, grid A* navigation.
- `src/game/firstPerson.ts`: near-plane-clipped perspective geometry, depth sorting, paper props, billboard characters, emotional grading.
- `src/game/art.ts`: original PDF art crops, background removal, subdued expressions, paper texture.
- `src/game/audio.ts`: original scene-aware score, room tail, interaction notes, character mumbles.
- `src/components/GameCanvas.tsx`: time-based engine loop, resizing/DPR, drag look, movement, point-and-click travel.
- `src/components/Dialogue.tsx`, `Portrait.tsx`, `Overlay.tsx`: readable narrative UI, actual reference portraits, focus-managed menus.
- `src/App.tsx`: story orchestration, fullscreen, settings, journal, ending, touch UI.

Saves are made at safe checkpoints; an unfinished conversation repeats after reload. New games preserve settings and require explicit restart confirmation. Malformed storage is ignored; unavailable storage permits play but cannot retain progress.

## Deploy

Vercel is configured through `vercel.json`: Vite, `npm run build`, output `dist`, no application secrets required.

```sh
npx vercel login
npx vercel --prod
```

The previous version was committed and pushed to GitHub main. Vercel deployment was attempted but blocked by missing account credentials. App deployment and cloud-environment publication are separate operations.

## Scope and practical limits

This is a complete small browser game with five compact environments and all narrative endings. The world is a lightweight Canvas software-projected 2.5D paper set, not a WebGL open world; characters intentionally remain flat. Play length depends on reading/exploration. Browser tests use Chromium, not a physical-phone or every-browser certification. Screen readers can read dialogue, scene descriptions, choices, and the Places navigator. The story is supportive and does not claim a single conversation fixes emotional distress.
