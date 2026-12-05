# Undertone

Undertone is a third-person story game set in a walkable flower city. Sonia checks in for her first shift, has her check-in recorded, and crosses two neighborhoods to replace the bulletin. The route links Mina’s tape, Tory’s fuse, Iris’s train, and the recording desk at Lowwater Quay. Based on Colorless, with the original game idea by Lynn Gameson and original game by Assirem Benseddik.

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

Use WASD or arrow keys to move, drag or press Q / R to look, Space to jump, E to interact, M to open the city map, I to open the bag, and Escape to pause. Touch controls support movement, camera drag, and jumping. The relays can also be reached from ground level, and the twelve foreground buildings can be entered from the street. Optional shop deliveries earn coins for souvenirs. Dialogue reveals at reading speed by default. Instant text is available in Settings. Story progress and settings save in browser storage. Earlier Colorless saves use their original independent storage keys.

The city, characters, interaction code and soundtrack mixer live in `src/signal`. Production still uses the existing Vercel project and URL.
