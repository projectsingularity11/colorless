---
name: COLORLESS
description: A walk-in scrapbook about emotional masking and finding one honest sentence.
colors:
  primary: "#5b6a4f"
  primary-hover: "#44543a"
  button-text: "#fff6e3"
  paper: "#eee4cf"
  ink: "#3d3b32"
  muted: "#58604e"
  sage: "#738166"
  focus: "#6d4f72"
  dialogue-paper: "#efe5d0"
  thought-paper: "#e1d9cf"
  journal-paper: "#eee6d2"
  slip-paper: "#dcd0b7"
  choice-paper: "#e2d7bd"
  choice-selected: "#ccd2b7"
  field-paper: "#f3ebdc"
  hint-ink: "#48533f"
  hud-paper: "#eee4cfe8"
  ending-ground: "#252e26"
typography:
  display:
    fontFamily: '"Special Elite", Georgia, serif'
    fontSize: "clamp(35px, 4.9vw, 78px)"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "-0.03em"
  headline:
    fontFamily: '"Special Elite", Georgia, serif'
    fontSize: "29px"
    fontWeight: 400
    lineHeight: 1.2
  dialogue:
    fontFamily: "Georgia, serif"
    fontSize: "21px"
    lineHeight: 1.55
  body:
    fontFamily: 'Georgia, "Times New Roman", serif'
    lineHeight: 1.6
  handwriting:
    fontFamily: '"Caveat", cursive'
    fontSize: "25px"
    lineHeight: 1.45
  control:
    fontFamily: '"Special Elite", Georgia, serif'
    fontSize: "14px"
  label:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "11px"
rounded:
  paper: "0px"
  utility: "2px"
  touch: "3px"
spacing:
  compact: "8px"
  small: "12px"
  inset: "20px"
  panel: "30px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.button-text}"
    typography: "{typography.control}"
    rounded: "{rounded.paper}"
    padding: "14px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.button-text}"
  icon-button:
    backgroundColor: "{colors.hud-paper}"
    rounded: "{rounded.utility}"
    size: "39px"
  dialogue:
    backgroundColor: "{colors.dialogue-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.dialogue}"
    padding: "25px 30px 18px 91px"
    width: "min(825px, 86%)"
  thought:
    backgroundColor: "{colors.thought-paper}"
    width: "min(760px, 86%)"
  paper-overlay:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "36px 42px"
    width: "min(590px, 100%)"
  journal:
    backgroundColor: "{colors.journal-paper}"
    padding: "40px 48px"
    width: "min(730px, 100%)"
  sentence-slip:
    backgroundColor: "{colors.slip-paper}"
    padding: "18px 22px"
  choice:
    backgroundColor: "{colors.choice-paper}"
    padding: "9px 12px"
  choice-selected:
    backgroundColor: "{colors.choice-selected}"
  select:
    backgroundColor: "{colors.field-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    padding: "9px"
---
# Design System: COLORLESS

## Overview

**Creative North Star: "A walk-in scrapbook"**

COLORLESS turns a handmade scrapbook into an explorable first-person world. Perspective cardboard walls, floors, furniture, taped notices, polaroids, and small domestic objects surround flat flower people. Cream stock, muted botanical pigment, typewritten labels, and handwritten annotations make the environment feel assembled by hand.

The supplied character sheet is the visual authority: use its original petals, faces, eyes, and base colors, with Sonya assigned to the bottom-left yellow flower. Paper stems, backing, and satchels extend the head-only art; small mouth overlays create quieter expressions. Readable HTML paper surfaces hold the story while the Canvas scenery grows darker through masking and gradually recovers restrained warmth after connection.

**Key Characteristics:**

- First-person perspective rooms with flat reference-art flower cutouts.
- Textured cream paper, sage cardboard, tape, and slight paper rotations.
- Special Elite labels, Caveat annotations, and Georgia narrative prose.
- Whole-viewport play with keyboard, pointer, touch, and assisted walking.
- Scene-only emotional color progression; steady camera and readable overlays.

## Colors

The palette is cream stock and dusty garden pigment, supported by dark botanical ink. Frontmatter is the normative token source; scenery has additional authored cardboard, fabric, and flower shades.

### Primary

- **Leaf:** filled actions use Primary, with its deeper hover companion and pale Button Text.
- **Sage:** the quiet botanical companion for the world and supporting visual marks.

### Tertiary

- **Focus Plum:** keyboard focus only; it remains distinguishable from hover and selected leaf tones.

### Neutral

- **Cream Paper:** the common readable surface; HUD Paper adds slight transparency to compact world overlays.
- **Ink and Muted:** narrative text and secondary labels. Hint Ink gives movement guidance dependable contrast.
- **Dialogue Paper and Thought Paper:** spoken words and explicitly labeled private thoughts occupy distinct stock.
- **Journal Paper and Slip Paper:** ruled reflection pages and loose written sentences.
- **Choice Paper and Choice Selected:** warm response scraps become pale sage when selected or hovered.
- **Field Paper:** native selects remain visually integrated with the notebook.
- **Ending Ground:** a dark reflective sheet behind pale concluding words.

**The Readable Paper Rule.** Emotional darkness belongs to the Canvas world. Keep HTML dialogue, controls, and hints in dark ink on readable paper.

## Typography

**Display and control font:** Special Elite, with Georgia and serif fallbacks. Bundled regular weight; Apache 2.0 license in `public/licenses/Special-Elite-Apache2.txt`.
**Handwriting font:** Caveat, with cursive fallback. Bundled regular and semibold; SIL Open Font License in `public/licenses/Caveat-OFL.txt`.
**Narrative font:** Georgia, with Times New Roman and serif fallbacks. Small utility labels use the local system sans stack.

- **Display:** individually arranged title letters, with occasional paper-backed letters and tight tracking.
- **Headline:** typewritten modal titles; notebook subheadings use a smaller typewritten role.
- **Dialogue:** Georgia speech; italic Georgia for private thoughts. Desktop larger-text mode raises speech to 25px; mobile uses 18px normally and 22px in larger-text mode.
- **Handwriting:** taglines, objectives, memories, quotations, and sentence slips. Preserve comfortable line spacing and short passages.
- **Control:** typewritten actions and speaker names. System sans is reserved for fine print, helper copy, and keycaps.

## Layout

The stage fills the viewport (`100svh`); the outer header and footer are hidden. Canvas resolution follows the actual viewport with device pixel ratio capped at two. There is no fixed side-view aspect ratio. Native fullscreen expands the stage; a fixed theater mode provides the fallback.

The title sheet sits over the courtyard at the left, with keepsake polaroids to the right. Gameplay places a paper objective at the upper left, utility actions and Places at the upper right, an interaction prompt near the lower center, and dialogue at the bottom. Modal sheets center within a scrim and scroll internally. The five checkpoints share this spatial grammar across bedroom, hallway, garden, evening bedroom, and next-day garden.

- At 1050px and below, the title and HUD compact.
- At 700px and below, the title sheet moves toward the bottom and spans 88% of the width. The world continues to fill the screen. HUD actions form a small two-column group; a touch directional pad and interaction button occupy the lower edge.
- Mobile dialogue sits above touch controls, spans the viewport minus 34px, and scrolls within its available height. Portrait guidance uses opaque Cream Paper and Hint Ink and is hidden during dialogue and modals.
- Short desktop viewports (height at most 600px and width at least 701px) compact title spacing and allow bounded dialogue scrolling.

## Elevation & Depth

Canvas 2D perspective projection, clipped meshes, depth sorting, shadows, and image billboards create the dimensional world; this is not a WebGL scene. The people stay visibly flat while cardboard architecture provides spatial depth. Paper grain is generated locally and reused on HTML sheets. Tape, thin rules, offset shadows, and small rotations give overlays the same material language.

The shadow vocabulary is structural: the title sheet uses `6px 14px 36px #29271d35`, dialogue `4px 14px 35px #24271e40`, modal sheets `5px 20px 55px #1e231b50`, and sentence slips `2px 5px 10px #4c442c1c`. Entrances fade and travel 5px over 0.3 seconds; scene transitions use a 0.7-second paper fade. Connection gradually warms scenery over roughly four seconds, while incident and masking states deepen its cool shadow. The small warmth after the garden remains restrained.

**The Original Cutout Rule.** Preserve the supplied flower identities and source pixels; extend their paper bodies without replacing their heads with procedural or generated substitutes.

**The Quiet Camera Rule.** Keep the first-person camera free of head bob and shake. Reduced motion removes paper entrances and ambient character movement without removing exploration or story progression.

## Shapes

Paper sheets and primary actions have square corners. Utility buttons and keycaps have barely softened corners; touch controls are modestly rounded. Tape strips, folded corners, ruled pages, and slightly rotated rectangular scraps recur. Organic petals and leaves belong to the artwork, rather than becoming a rounded-card UI motif.

## Components

### Buttons and utility actions

Leaf-colored primary actions are typewritten paper strips with a small arrow, light shadow, and slight rotation. Hover deepens their fill and raises them one pixel over 0.2 seconds. Secondary text actions use an underline or a quiet label. Utility controls are small bordered squares, not circles. Disabled controls fade to 42% opacity. Interactive HTML uses a shared plum focus outline (2px, offset 4px).

### Places navigation

A taped paper menu lists currently available destinations as typewritten rows with dashed separators and arrows. Choosing a place starts collision-aware A* assisted walking; a visible Stop action can cancel it. Direct movement interrupts assisted walking. Keep this alternative available alongside manual exploration.

### Dialogue and choices

A taped paper sheet pairs Georgia speech with a typewritten speaker label and a small portrait made from the original character art. The offscreen parent uses a text portrait. Thoughts use cooler paper, italic speech, and the explicit label “A thought, kept to yourself.” Response choices are stacked rectangular scraps; pale sage, a selection mark, and an outline distinguish selection. Unsaid words appear separately with a handwritten strike-through and an explanatory label.

The full sentence is available to assistive technology while visual typing remains hidden from it. Dialogue receives focus on each new line. Continuing during typing reveals the full sentence; text pace supports gentle, quick, and instant settings.

### Paper overlays and native settings

Settings, pause, credits, restart, and notebooks are semantic modal dialogs with trapped focus, restored focus on close, Escape dismissal, and a visible close action. Native labeled checkboxes, range sliders, and a select retain familiar behavior. Sound has a master switch plus independent music and voice volumes; reduced motion and larger dialogue text are separate preferences.

### Notebook and sentence slips

Ruled journal stock, a fine margin line, handwriting, and a loose rotated sentence scrap distinguish reflection from speech. The immediate blank-page sequence follows the family incident with a pencil dot, folded corner, and unfinished crossed-out words. Later reflection can preserve a selected opening sentence. Keep empty space meaningful and the text readable.

### World and sound

W/A/S/D moves forward, strafes, and steps back; left/right arrows or dragging turns the view, and up/down arrows walk. E interacts, Enter/Space continues, J opens the notebook, Escape pauses or closes, M toggles sound, and F toggles fullscreen. Touch exposes directional movement, dragging, and interaction. Canvas has a scene-specific accessible description; story actions remain HTML.

The original local score changes by scene and shifts from minor toward major after connection. Distinct speaker mumbles support dialogue without replacing its text. Progress uses version-two local checkpoints, migrating version-one saves; unfinished conversations restart at their checkpoint.

## Do's and Don'ts

### Do:

- Do build perspective scrapbook architecture around the supplied flat flower designs.
- Do use typewritten controls, handwritten annotations, and Georgia prose in their established roles.
- Do keep dialogue, choices, navigation, and settings as semantic HTML over the Canvas.
- Do preserve portrait play, assisted Places walking, visible focus, and internally scrolling paper overlays.
- Do keep world art, typefaces, music, and speaker mumbles local, with truthful credits and independent audio controls.

### Don't:

- Don't return to a side-view landscape stage or replace the original character sheet.
- Don't apply emotional darkening to HTML text or use a rainbow burst to represent support.
- Don't add camera shake, head bob, glossy panels, or large rounded cards.
- Don't place the mobile movement hint over dialogue or modal content, or make rotation mandatory.
- Don't fetch remote fonts or stream third-party music.
