# Supplied flower designs

`character-sheet.png` is the original 1080 × 1350 embedded image extracted without redrawing from the user-supplied **Game is in 2d.pdf**, page one. The original pixels remain the source for dialogue portraits and the reference sheet. `src/game/art.ts` selects each crop and removes only border-connected white background at runtime, preserving the white eyes.

Following the user's true-3D revision, world characters are solid modeled flowers in `src/game/three/flora.ts`. Their petal colors, face centers, eye details and identities follow this sheet; stems, leaves, feet and satchels extend its head-only drawings into dimensional characters. They keep their room orientation and never rotate to face the camera. The world does not render the portraits as billboards.

- Bottom left yellow: Sonya (explicitly identified by the user’s PDF).
- Top left orange/green: Tory.
- Top right pink/yellow: Mina.
- Middle right purple: Ms. Iris.
- Middle left coral/pink and bottom right yellow/blue: classmates.

The supporting cast mapping is an implementation choice; only Sonya’s mapping is specified by the PDF. No claim of official mascot reproduction is made. No generated substitute character image is shipped.
