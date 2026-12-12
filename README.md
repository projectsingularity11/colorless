# Undertone — The Water Between Us

An original browser flight story in four crossings of Venice. Follow Sonia, a sunflower closing the family flower shop on the eve of a memorial.

## Play

Hold Space or the on-screen glide button to catch the current. Release while the flower glows for a seed. Fly independently with W/S, steer with A/D, descend with Q and rise with E. Drag to look. Escape pauses. Choices affect the epilogue. Checkpoints use the local storage key `undertone.lagoon.1`. The former edition remains in repository history and its save data is untouched.

The city uses projected photographic panoramas with a limited ground projection. The characters, light, flight and pollen are rendered live in Three.js. The streets and buildings in the photographs aren't separate geometry.

## Development

With Node 22.12+ run `npm ci` then `npm run dev -- --port 5190`. The build and dev server prepare the licensed assets in tide/ on first use. This needs internet access. Run `npm test` for the story tests and `npx playwright install chromium` then `npm run test:flight` against that local server. To check another URL use `npm run test:flight -- https://example.com`. Run `npm run build` for the production bundle.

## Credits and sources

Original concept by Lynn Gameson and Assirem Benseddik. The score, dialogue, flight system, interface and sunflower geometry are original to this edition. The chamber arrangement plays through Web Audio and can be rendered to a stereo WAV in Credits. No music or imagery was taken from the reference games or films.

The build manifest [lagoon/assets.mjs](lagoon/assets.mjs) contains the download paths and derivative preparation. Sources include

- Greg Zaal’s [Venice Sunset](https://polyhaven.com/a/venice_sunset), [Dawn 1](https://polyhaven.com/a/venice_dawn_1), [Dawn 2](https://polyhaven.com/a/venice_dawn_2), and [Sunrise](https://polyhaven.com/a/venice_sunrise), resized and encoded as WebP.
- [Gazania](https://polyhaven.com/a/flower_gazania), [Heliophila](https://polyhaven.com/a/flower_heliophila) and [Ursinia](https://polyhaven.com/a/flower_ursinia) by Jenelle van Heerden, James Ray Cock and Rico Cilliers, used for the botanical clusters. Poly Haven assets are [CC0](https://polyhaven.com/license).
- Harp, cello, violin, flute and horn samples from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e), CC0.
- Bodoni Moda and Manrope from Google Fonts. OFL text distributed with the fonts.
