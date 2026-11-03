# COLORLESS

A complete, quiet browser narrative adventure about emotional masking, friendship, and finding the words to ask for support.

Game idea by **Lynn Gameson**. Game maker: **Assirem Benseddik**.

## Run

Requires Node.js 22.12+ (tested with Node 24) and npm.

```sh
npm ci
npm run dev
```

## Build and check

```sh
npm run build       # TypeScript check and production build
npm run preview     # Serve the production build
npm test            # Narrative branches, progression gates, save validation
npm run test:e2e    # Chromium: complete story, routes, controls, saves, mobile
```

Browser tests use `/usr/bin/chromium` in this cloud environment. On another machine install Chromium via `npx playwright install chromium` and remove `executablePath` from `playwright.config.ts` to use Playwright’s browser. There is no lint configuration.

## Play

- A / D or Left / Right: walk along the foreground path.
- E: interact with the nearest object or person.
- Enter / Space: finish revealing a line, then advance. Held keys cannot skip lines.
- Up / Down or W / S: choose a spoken response. Tab also reaches controls.
- J: journal. Escape: pause or close a menu. M: sound on/off.
- Touch: the on-screen arrows, interaction button, journal, and pause controls.

Begin in Sonya’s bedroom. Collect the schoolbag and head out. Talk to Mina, help Tory place three paper pieces, write a notebook sentence that evening, and choose Mina, Tory, or Ms. Iris for the next day’s honest conversation. All three routes reach a shared ending. Writing and asking for company are equally valid. There is no combat, timer, score, or failure state.

Progress saves automatically at safe checkpoints. An unfinished conversation starts again after reloading. Continue appears only for a valid versioned save. Restarting is explicit and preserves settings. The game still works if local storage or audio is unavailable; progress cannot survive reload without storage.

## Project map

- `src/game/state.ts`: explicit narrative progression, save validation, settings.
- `src/game/scenes.ts`: scene descriptions, objectives, interaction locations.
- `src/game/dialogue.ts`: data-driven conversations and choices; edit story text here.
- `src/game/render.ts`: original procedural Canvas scenery and color warming.
- `src/game/characters.ts`: Sonya, Tory, Mina, and Ms. Iris illustrations and animation.
- `src/game/audio.ts`: quiet, optional Web Audio tones; starts after a user gesture.
- `src/components/GameCanvas.tsx`: time-based loop, input movement, Canvas sizing.
- `src/components/Dialogue.tsx`: accessible spoken choices and distinct private thoughts.
- `src/components/Overlay.tsx`: focus-managed menus and journal.
- `src/App.tsx`: interaction orchestration and React interface.

To replace the characters, change `character()` in `src/game/characters.ts` while preserving its call signature and feet-at-origin convention. It may draw bundled images instead. Sonya is an original placeholder illustration, not an official reproduction of the Blooms for Gloom mascot. No external assets, fonts, services, or API keys are required to play.

## Deploy to Vercel

The repository includes `vercel.json` for Vite. Connect this repository to Vercel, or authenticate the CLI and deploy:

```sh
npx vercel login
npx vercel --prod
```

Build command: `npm run build`. Output directory: `dist`. No environment variables are required by the game. Alternatively, deploy `dist` as a static directory after building.

The current cloud environment is logged out of Vercel. A deployment was attempted, but the CLI returned `login_required` and reported temporary deployments unavailable. No live deployment URL has been created.

## Prototype scope and limitations

Five compact scenes, all three final routes, a short paper-garden activity, and a complete ending. Play length depends on reading and exploration; there are no forced waits. The art and restrained audio are procedural. There is no multiplayer or backend. Screen readers can read scene descriptions, dialogue, menus, and choices; exploration itself uses directional controls along a single path. The story offers support without implying a single conversation fixes emotional distress.
