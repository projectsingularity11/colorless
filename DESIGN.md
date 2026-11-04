---
name: COLORLESS
description: A quiet natural-material 3D world with a readable scrapbook interface.
colors:
  primary: "#5b6a4f"
  primary-hover: "#44543a"
  button-text: "#fff6e3"
  paper: "#eee4cf"
  ink: "#3d3b32"
  muted: "#58604e"
  sage: "#738166"
  focus: "#6d4f72"
  dialogue-paper: "#f4ecdc"
  thought-paper: "#e8e3da"
  journal-paper: "#f3ecdb"
  slip-paper: "#dcd0b7"
  choice-paper: "#e2d7bd"
  choice-selected: "#ccd2b7"
  field-paper: "#f3ebdc"
  hint-ink: "#48533f"
  hud-paper: "#eee4cfe8"
  ending-ground: "#252e26"
  title-paper: "#f2eadb"
  overlay-paper: "#f1e8d8"
  note-paper: "#f7f0e0"
  tab-selected: "#dcd2bb"
  transition-white: "#fffefa"
typography:
  display:
    fontFamily: '"Special Elite", Georgia, serif'
    fontSize: "clamp(35px, 4.6vw, 69px)"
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
  notebook: "5px 12px 12px 5px"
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
    backgroundColor: "{colors.overlay-paper}"
    textColor: "{colors.ink}"
    padding: "36px 42px"
    width: "min(590px, 100%)"
  journal:
    backgroundColor: "{colors.journal-paper}"
    rounded: "{rounded.notebook}"
    padding: "39px 58px 45px"
    width: "min(900px, 100%)"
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
  journal-tab:
    textColor: "#536049"
    typography: "{typography.control}"
    padding: "12px 15px"
  journal-tab-selected:
    backgroundColor: "{colors.tab-selected}"
  personal-note:
    backgroundColor: "{colors.note-paper}"
    textColor: "#3d4734"
    rounded: "{rounded.touch}"
    padding: "18px"
---
# Design System: COLORLESS

## Overview

**Creative North Star: "A quiet world, a kept notebook"**

COLORLESS is a quiet, physically present world of wood, stone, cotton, ceramic, plants, and sculpted flower people. Three.js/WebGL perspective, soft daylight, dimensional silhouettes, and restrained material texture make the school and home feel inhabitable. This is stylized authored geometry, with natural material treatment.

The scrapbook lives in the interface: cream stock, taped portraits, typewritten controls, handwritten notes, and readable narrative prose. The supplied PDF informs flower identity, silhouette, and palette: yellow Sonya, orange/green Tory, pink/gold Mina, and purple Iris. World characters are solid models with fixed orientations; original character images remain in UI portraits. The original approved music and character mumbles are preserved.

**Key Characteristics:**

- Full-volume flower people and natural-material furniture in a true 3D world.
- Pale paper UI, botanical ink, quiet tape details, and restrained sheet shadows.
- Special Elite controls, Caveat annotations, and Georgia narrative prose.
- Whole-viewport first-person exploration with mouse, keyboard, touch, and assisted walking.
- World-only emotional color progression, steady camera, and readable HTML story surfaces.

## Colors

Cream stock and muted botanical pigment connect the paper interface to the natural materials. Frontmatter owns UI color primitives; the world has additional authored wood, stone, textile, and flower shades.

### Primary

- **Leaf:** primary actions deepen on hover and carry pale Button Text.
- **Sage:** supporting botanical accents, with Selected Choice and Selected Tab marking current state.

### Tertiary

- **Focus Plum:** a distinct keyboard-focus outline.

### Neutral

- **Cream Paper and Ink:** the shared readable stock and dark text foundation; Muted and Hint Ink support secondary guidance.
- **Title Paper, Overlay Paper, and HUD Paper:** pale, slightly varied sheets over the world.
- **Dialogue Paper and Thought Paper:** spoken dialogue and explicitly labeled private thoughts use distinct stocks.
- **Journal Paper, Note Paper, and Slip Paper:** bound pages, writable fields, and kept sentences.
- **Choice Paper and Field Paper:** response scraps and native selects.
- **Ending Ground:** dark botanical backing for the pale concluding words.
- **Transition White:** the door-to-scene veil.

**The Readable Paper Rule.** Emotional darkness belongs to the WebGL world. Keep HTML dialogue, controls, and hints in dark ink on readable paper.

## Typography

**Display and controls:** locally bundled Special Elite, with Georgia/serif fallbacks (Apache 2.0). **Handwriting:** locally bundled Caveat, with cursive fallback (SIL OFL). Licenses live in `public/licenses`. **Narrative:** Georgia, with Times New Roman/serif fallbacks. Small utility copy uses the system sans stack.

- **Display:** individually arranged title letters with occasional paper-backed letters and tight tracking.
- **Headline:** typewritten modal titles; notebook section titles use a smaller typewritten role.
- **Dialogue:** Georgia speech; italic Georgia private thoughts. Larger-text speech is 25px on desktop and 22px on mobile; ordinary mobile speech is 18px.
- **Handwriting:** objectives, memories, quotations, sentence slips, and optional personal writing. The note field uses 23px/1.5 on desktop and 22px on mobile.
- **Control and label:** typewritten actions and speaker names; system sans helper text, status, and keycaps.

## Layout

The perspective WebGL stage fills `100svh`, with no fixed landscape aspect ratio. Native fullscreen has a full-window theater fallback. Rendering tracks the viewport; hardware uses a pixel-ratio cap of 1.5 and a 60fps target. Detected software graphics use a lower resolution and 30fps target, with reduced shadow-update frequency; menus lower the frame budget further.

The title sheet sits left over the courtyard with keepsake portraits at the right. Play places the objective upper left, utility actions and Places upper right, a reticle at screen center, and dialogue near the bottom. Modal sheets center in a scrim and scroll internally. The notebook expands to 900px, with a subtle binding margin and separate page navigation.

At 1050px the title and HUD compact. At 700px and below, the title spans 88% of the viewport near the bottom; HUD utilities compact, touch controls occupy the lower edge, and dialogue sits above them. Sheets use smaller insets, journal actions wrap, and portrait play remains available. Short desktop viewports (height at most 600px, width at least 701px) compact the title and bound dialogue scrolling. Keep guidance clear of dialogue and modals.

## Elevation & Depth

The world uses actual perspective meshes, physically based roughness/material response, environment light, shadow maps, and restrained scene grading. Curved branches and instanced leaves give the tree volume. Beds have a frame, rounded mattress, creased sheet, quilt, and pillows; furniture, doors, plants, and the notebook are modeled objects. Materials evoke wood grain, cloth weave, paper, stone, ceramic, and metal through local procedural textures and geometry.

UI depth is quieter: tape, paper grain, thin rules, small stock differences, and diffuse shadows. Final sheets are level; the title and loose scraps retain slight rotation. Title shadow is `4px 12px 45px #2530262b`; dialogue `0 8px 35px #182c202e`; modal `5px 20px 55px #1e231b50`; notebook `0 16px 70px #12291e50`; sentence slips `2px 5px 10px #4c442c1c`.

A hinged door opens before camera passage and an eased white fade; story advancement follows the completed exit animation. The next scene fades in. The notebook cover rotates on its spine. World warmth recovers gradually after connection, without filtering HTML. Original music, reverb, interaction tones, and character mumbles remain unchanged.

**The Physical Presence Rule.** Build world people, furniture, and plants as dimensional geometry. Preserve their world orientation and select only visible, nearby modeled surfaces.

**The Quiet Camera Rule.** Keep the first-person camera free of head bob and shake. Reduced motion removes decorative paper entrances and ambient character movement while preserving exploration and story progression.

## Shapes

Square paper actions and almost-square utility controls anchor the interface. The notebook has subtly asymmetric bound corners; note fields use a small radius. Tape strips, thin rules, polaroid mats, and loose sentence slips provide the scrapbook detail. Avoid broad pill-shaped controls. In the world, rounded furniture edges, curved stems, petal volumes, folded cloth, and branching foliage carry the organic form language.

## Components

- **Primary action:** leaf fill, pale text, typewritten label, square corners, small offset shadow. Hover deepens the fill and lifts one pixel; disabled controls fade. Quiet secondary actions are underlined text.
- **Utility actions:** small bordered paper squares with inline icons and accessible names. Places uses a labeled paper action and a taped destination list with dashed separators.
- **Dialogue sheet:** level paper, Georgia speech, typewritten speaker, portrait mat or offscreen-voice annotation. Private thought has distinct stock and italic text. Response scraps turn pale sage on hover or selection; keyboard focus remains visible.
- **Paper modal:** centered stock with dark scrim, restrained tape, close control, bounded scrolling, and focus containment. Settings use native selects, checkboxes, and independent music/voice sliders.
- **Notebook:** a wider bound sheet with **Find the words** and **Collected moments** page buttons. Selected page has a darker paper fill. Memories follow story progress. Optional personal writing has a labeled resizable field, a 2,000-character limit, a local-save action, and truthful save/count status. Editable fields ignore game shortcuts except Escape. Explicit story restarts preserve personal writing.
- **Sentence slip:** large handwritten text on a darker loose scrap, slight rotation, small shadow; story communication choices retain equal validity.
- **Reticle and movement:** click once for Pointer Lock mouse-look; Escape releases the cursor. The center dot becomes an outlined ring on a nearby unobstructed interaction. E or captured click interacts. Movement uses swept collision against shared measured footprints; Places follows A* routes smoothed by line-of-sight checks toward physical model anchors. Touch-look, on-screen movement, and assisted routes remain alternatives.
- **Graphics failure:** a readable HTML error sheet and retry action appear when WebGL cannot initialize.

## Do's and Don'ts

- Do preserve the PDF flower identities through sculpted volume, established colors, and facial features.
- Do use typewritten controls, handwritten annotations, and Georgia prose in their established roles.
- Do keep dialogue, choices, navigation, settings, and personal writing in semantic HTML over WebGL.
- Do preserve portrait play, collision-aware Places walking, visible focus, and internally scrolling overlays.
- Do keep geometry, textures, fonts, music, and voices local; retain the approved original audio.

- Don't restore side-view projection, camera-facing flower billboards, or image-based world furniture.
- Don't apply emotional darkening to HTML text or use a rainbow burst to represent support.
- Don't add camera shake, head bob, glossy UI panels, or large rounded cards.
- Don't let notebook writing activate game shortcuts or require screen rotation to play.
- Don't imply photorealism, rigid-body simulation, universal browser certification, or completed deployment.
