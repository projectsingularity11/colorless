# Undertone — The Water Between Us

A four-chapter browser story about a sunflower who keeps saying she can manage the family flower shop alone. Includes non-graphic references to bereavement and a hospital visit. This is fiction, not medical advice.

## Play

Choose New story for the introduction. W and S move along the Grand Canal in either direction. Use left/right or A/D to steer, up/down or E/Q for altitude, and Shift for a gust. Space interacts. Drag to look around. On touch, hold Glide or Back while steering with the other thumb. At the wheel of the ferry, only lateral steering is available.

Press M for Route or use the on-screen Route control. Select a destination to pin it. Guided steering in Settings follows the selected stop while you hold forward. Escape pauses. From pause, you can return to your last completed stop. Stops, conversations and the ending use local checkpoints in `undertone.riva.2`. If the previous lagoon edition is present, the migration retains completed chapters and restarts the current route when its ring index has no equivalent. The earlier key remains untouched.

The bakery and ferry office can be visited in either order. Pick up groups without splitting families on the waterbus, fly up to collect loose pages over San Polo, then find friends to carry the wreath with you. Four conversations and the fate of one last seed shape the ending.

## Development

Use Node 22.12+ and WebGL 2. Run `npm ci`, then `npm run dev -- --port 5300`. First run and clean builds need internet access for the media sources listed in [the asset manifest](lagoon/assets.mjs). Run `npm test`, then `npx playwright install chromium` and `npm run test:flight` against that local dev server. The latter accelerates simulation and omits repeated draws in Chromium. Run `npm run build` for production.

## Art and data

Original concept by Lynn Gameson and Assirem Benseddik. The score uses [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0). Credits can render the score to WAV. The four-second opening movie was generated with HappyWan through Higgsfield. The playable environment is real-time Three.js geometry. The character designs interpret the team's flower sheet.

The playable corridor follows the Grand Canal in an approximate 3D district. Building footprints are mapped. Facades, roof shapes and heights are interpretations. Rebuild the Rialto and fleet from the project root with Blender 5 using `blender -b -P lagoon/rialto.py` and `blender -b -P lagoon/fleet.py`. The ink pass is applied to the city, boats and cast together. The HTML interface stays at display resolution.

[Map data](lagoon/venice.b64) is a derived database under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OpenFreeMap](https://openfreemap.org) and [OpenMapTiles](https://openmaptiles.org). [Source tile](https://tiles.openfreemap.org/planet/20261122_124456_pt/14/8753/5865.pbf). The decoder is in lagoon/city.js.

[Plaster](https://polyhaven.com/a/rough_plaster_03), [roof](https://polyhaven.com/a/clay_roof_tiles_02) and [paving](https://polyhaven.com/a/cobblestone_floor_08) from Poly Haven (CC0). Anton, Caveat, Barlow Condensed and DM Sans from Google Fonts (SIL OFL, license files included in the build).
