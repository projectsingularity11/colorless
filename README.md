# Unsaid

Unsaid is a third-person story game set in a walkable flower city. Sonia checks in for her first shift, visits three neighbors, tunes their relays in any order, and decides what to broadcast when the old recording no longer feels true. Based on Colorless, with the original game idea by Lynn Gameson and original game by Assirem Benseddik.

## Play and build

Requires Node 22.12+ and WebGL 2.

```sh
npm ci
npm run dev
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Build setup caches the credited recordings and fonts in `public/signal`. The built game serves them locally. See [credits](public/signal-credits.html) for each source.

Use WASD or arrow keys to move, drag or press Q / R to look, Space to jump, E to interact, M to open the city map, and Escape to pause. Touch controls support movement, camera drag, and jumping. The relays can also be reached from ground level, and the Tea Stand, Radio Workshop and Garden House can be entered from the street. Story progress and settings save in browser storage. Earlier Colorless saves use their original independent storage keys.

The city, characters, interaction code and soundtrack mixer live in `src/signal`. Production still uses the existing Vercel project and URL.
