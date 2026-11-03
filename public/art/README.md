# Supplied flower designs

`character-sheet.png` is the original 1080 × 1350 embedded image extracted without redrawing from the user-supplied **Game is in 2d.pdf**, page one. The game uses the exact source pixels for the petals, faces, eyes, and base colors. `src/game/art.ts` selects each crop and removes only border-connected white background at runtime, preserving the white eyes. Quiet expressions use a small mouth overlay; stems, paper backing, and satchels extend the head-only sheet for the game world.

- Bottom left yellow: Sonya (explicitly identified by the user’s PDF).
- Top left orange/green: Tory.
- Top right pink/yellow: Mina.
- Middle right purple: Ms. Iris.
- Middle left coral/pink and bottom right yellow/blue: classmates.

The supporting cast mapping is an implementation choice; only Sonya’s mapping is specified by the PDF. No claim of official mascot reproduction is made. No generated substitute character image is shipped.
