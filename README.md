# Undertone — The Water Between Us

A four-chapter browser story about a sunflower who keeps saying she can manage the family flower shop alone. Includes non-graphic references to bereavement and a hospital visit. This is fiction, not medical advice.

## Play

Open New story to see the introduction. Hold W to catch the current and steer with the arrows or A/D and E/Q. S reverses within a gate and Space gives a brief gust. On touch, hold Glide and drag the pad with your other hand. If you miss a ring you can still steer into it. Crossing near its centre at speed earns a seed. Drag to look around. Escape pauses.

Each stop has a different task and a conversation. Choices shape the epilogue. Continue uses the local save in `undertone.lagoon.1`. A checkpoint restores the last ring or the start of the current task.

## Development

Use Node 22.12+ and WebGL 2. Run `npm ci`, then `npm run dev -- --port 5200`. First run and clean builds need internet access for the media sources listed in [the asset manifest](lagoon/assets.mjs). Run `npm test`, then `npx playwright install chromium` and `npm run test:flight` against that local dev server. The latter accelerates simulation and omits repeated draws in Chromium. Run `npm run build` for production.

## Art and data

Original concept by Lynn Gameson and Assirem Benseddik. The score uses [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0). Credits can render the score to WAV. The four-second opening movie was generated with HappyWan through Higgsfield. The playable environment is real-time Three.js geometry. The character designs interpret the team's flower sheet.

The playable corridor follows the Grand Canal in an approximate 3D district. Building footprints are mapped. Facades, roof shapes and heights are interpretations. The arched Rialto model can be rebuilt with Blender 5 using `blender -b -P lagoon/rialto.py` from the project root.

[Map data](lagoon/venice.b64) is a derived database under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OpenFreeMap](https://openfreemap.org) and [OpenMapTiles](https://openmaptiles.org). [Source tile](https://tiles.openfreemap.org/planet/20261122_124456_pt/14/8753/5865.pbf). The decoder is in lagoon/city.js.

[Plaster](https://polyhaven.com/a/rough_plaster_03), [roof](https://polyhaven.com/a/clay_roof_tiles_02) and [paving](https://polyhaven.com/a/cobblestone_floor_08) from Poly Haven (CC0). Italiana, Barlow Condensed and DM Sans from Google Fonts (SIL OFL, license files included in the build).
