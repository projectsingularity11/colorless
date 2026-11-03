# Validation — COLORLESS first-person scrapbook edition

Completed in the cloud workspace on 2026-11-03.

- `npm run build`: passed TypeScript and Vite. Final JavaScript approximately 294 KB (94 KB gzip), CSS 22 KB (6 KB gzip), plus locally bundled fonts and the original supplied character image.
- `npm test`: six tests passed, none skipped. Covers the new argument → blank-page → school gate, bedtime gate, all final-route/notebook/response branches, version-two save validation, version-one migration, paper-garden reload recovery, and collision-free reachable approaches for every interaction in every progression state.
- `npm run test:e2e`: eight Chromium tests passed, none skipped. Includes a complete first-person start-to-ending playthrough, immediate blank journal, extended Mina scene, paper pieces, notebook selection, bedtime, each final route, replay, continue, malformed saves, typewriter and keyboard choices, portrait touch cancellation, native fullscreen, source-art availability, and audio settings.
- Audio output test: an analyser on the actual output measured a nonzero original music signal, a nonzero mumble-voice signal with music set to zero, and silence after master mute. No human listening certification is claimed.
- After the reviewer’s mobile-helper correction, the targeted desktop/mobile/fullscreen/sound/touch browser test passed again. It asserts that guidance is present during exploration and absent during dialogue; screenshots were updated.
- Production smoke: the compiled game, source art, bundled fonts, Begin, and Places work in Chromium with no browser errors or failed asset requests.
- `git diff --check`: passed after implementation; final documentation is checked again before commit.

## Artwork and review

The shipped `public/art/character-sheet.png` matches the image extracted from the supplied PDF byte for byte: SHA256 `7f2752c96be1cb9cdea093f2f22813a4482ae161669b860afb790258ec7f0fb1`.

Desktop title, portrait title, courtyard, conversation, completed paper garden, journal, portrait dialogue, and portrait exploration were captured. The independent finish reviewer accepted the reference-art fidelity and 2.5D scrapbook direction. Two findings—correct font-license credits and reliably legible mobile helper text—were fixed and scored resolved. No further changes were requested in that verdict pass. The design detector is unavailable because the skill launcher is not installed.

The user’s current first-person request governs the camera; the older PDF title is not treated as an instruction to retain the side-view implementation. The PDF contributes the narrative tweaks and original character artwork.

## Practical limits

Checks use Chromium in this cloud machine, not every browser or a physical phone. The game is a software-projected Canvas paper world, not a WebGL open world. Character art remains flat by design. Fullscreen falls back to a full-window theater view when the browser does not offer native fullscreen. The soundtrack and voices are original local synthesis, not downloaded third-party recordings. There is no configured lint runner.
