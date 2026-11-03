---
name: COLORLESS
description: A quiet paper garden narrative about finding one honest sentence.
colors:
  paper: "#e9e5dc"
  ink: "#353a38"
  muted: "#5b6555"
  fog: "#b8beba"
  sage: "#8d9c8b"
  lavender: "#ada0af"
  butter: "#e8c86b"
  marigold: "#d99054"
  coral: "#d88479"
  green: "#7f9c78"
  control-sage: "#71816c"
  button-leaf: "#55634f"
  button-hover: "#424f3d"
  button-paper: "#faf5e8"
  focus-plum: "#715b7b"
  dialogue-paper: "#f1ede1"
  overlay-paper: "#f0ebdf"
  journal-paper: "#f0eadc"
  night-ink: "#303831"
typography:
  display:
    fontFamily: "Georgia, \"Times New Roman\", serif"
    fontSize: "clamp(42px, 6.4vw, 104px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.025em"
  headline:
    fontFamily: "Georgia, \"Times New Roman\", serif"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.25
  dialogue:
    fontFamily: "Georgia, \"Times New Roman\", serif"
    fontSize: "21px"
    lineHeight: 1.5
  body:
    fontFamily: "Georgia, \"Times New Roman\", serif"
    lineHeight: 1.7
  label:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "11px"
    letterSpacing: "0.06em"
  control:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "13px"
    letterSpacing: "0.035em"
rounded:
  paper-control: "2px"
  keycap: "3px"
  touch: "4px"
  circle: "50%"
spacing:
  compact: "8px"
  small: "12px"
  inset: "20px"
  panel: "24px"
  spacious: "32px"
components:
  button-primary:
    backgroundColor: "{colors.button-leaf}"
    textColor: "{colors.button-paper}"
    typography: "{typography.control}"
    rounded: "{rounded.paper-control}"
    padding: "14px 25px"
    height: "49px"
  button-primary-hover:
    backgroundColor: "{colors.button-hover}"
    textColor: "#fffaf0"
  icon-button:
    backgroundColor: "#e9e5dc99"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    size: "38px"
  dialogue:
    backgroundColor: "{colors.dialogue-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.dialogue}"
    rounded: "{rounded.paper-control}"
    padding: "22px 29px 16px"
    width: "min(760px, 88%)"
  paper-overlay:
    backgroundColor: "{colors.overlay-paper}"
    textColor: "{colors.ink}"
    padding: "30px 34px 32px"
    width: "min(540px, 100%)"
  journal:
    backgroundColor: "{colors.journal-paper}"
    textColor: "{colors.ink}"
    padding: "35px 42px"
    width: "min(640px, 100%)"
  touch-button:
    backgroundColor: "#ede9dc"
    textColor: "{colors.ink}"
    rounded: "{rounded.touch}"
    height: "52px"
    width: "55px"
---
# Design System: COLORLESS

## Overview

**Creative North Star: "A paper garden, with room for the gaps"**

COLORLESS feels like a small illustrated book left open on a garden bench: quiet, botanical, and gently tactile. Warm paper and soft ink support original procedural flower characters, layered architecture, and room around the words. The illustration carries the world; the HTML interface gives the player a readable, dependable way into it.

The system uses local Georgia and system sans, fine rules, restrained paper shadows, and muted pigments. Its signature is a gradual return of warmth within the Canvas after connection. Literary dialogue and explicitly labeled private thoughts remain distinct, with no implication that a brighter palette resolves every feeling.

**Key Characteristics:**

- Procedural botanical Canvas artwork with original flower silhouettes.
- Warm paper, restrained pigments, and readable soft ink.
- Georgia for the story; system sans for controls and metadata.
- Semantic HTML dialogue, paper overlays, and a tactile notebook.
- Four-second Canvas pigment warming after an honest conversation.

## Colors

The palette is dusty botanical pigment on warm paper, with darker leaf companions reserved for interface contrast. Frontmatter values are normative; Canvas scenery adds local blended shades rather than new interface accents.

### Primary

- **Button Leaf:** the filled start/resume action; its deeper hover companion gives a small, deliberate response.
- **Control Sage:** form accents and small botanical interface marks.

### Secondary

- **Lavender:** Sonya’s quiet visual identity and selected botanical details.
- **Butter and Marigold:** flower warmth, particularly Mina and Tory, revealed through Canvas pigment interpolation.
- **Sage, Coral, and Green:** the brief’s botanical pigment vocabulary. Sage also appears in faint journal ruling. Coral and Green remain reserved art direction colors; the current Canvas uses authored neighboring blends rather than exposing either as a general UI accent.

### Neutral

- **Paper:** page ground and scene transitions.
- **Ink:** primary readable text and fine illustration outlines.
- **Muted:** shared secondary text, hints, small labels, and fine print. This is the deliberately darkened secondary text token.
- **Fog:** the brief’s reserved desaturated artwork neutral, not a text token.
- **Dialogue Paper, Overlay Paper, and Journal Paper:** related, distinct surfaces that make speech, utilities, and reflection legible.
- **Night Ink:** the ending’s dark reflective ground.
- **Focus Plum:** visible keyboard focus, independent of hover.

**The Readable Ink Rule.** Use muted ink for secondary HTML text; fog and artwork sage belong to illustration and supporting marks, not small readable copy.

## Typography

**Display Font:** Georgia, with Times New Roman and serif fallbacks.
**Body Font:** the same local serif stack for dialogue and prose.
**Control Font:** system-ui, with local platform sans fallbacks.

Georgia brings the scale and pace of a storybook; the sans labels make actions and state easy to identify. Weight is generally normal rather than bold. Italic serif text marks the tagline, objectives, notebook reflection, and private thoughts.

- **Display:** the responsive title, regular weight and tight leading. On mobile it uses a smaller viewport clamp and slightly wider tracking.
- **Headline:** regular overlay headings; notebook subheadings step down to a modest serif title.
- **Dialogue:** comfortable serif speech, with larger-text mode increasing it on both desktop and mobile. Mobile uses slightly tighter size and more line spacing.
- **Body:** prose keeps generous leading within the bounded paper overlay rather than running across the stage.
- **Label:** compact sans speaker names and metadata, with restrained letter spacing.
- **Control:** sans start buttons and compact utility actions; narrative response choices remain serif.

**The Local Type Rule.** Keep typography entirely local: Georgia for the narrative and system sans for the interface.

## Layout

The world uses fixed landscape coordinates (1280 × 720) and a Canvas backing resolution capped at twice device pixel ratio. Desktop places the landscape stage within an editorial frame, with a maximum page width (1920px), side padding (38px), narrow header (70px), and small footer. The stage preserves a 16:9 aspect ratio, with a viewport-height cap. The title occupies the quiet left portion; the illustrated courtyard remains visible on the right.

Gameplay puts scene metadata and the objective above the world, utility actions at the upper right, interaction prompts near the lower center, and dialogue on centered paper near the stage bottom. The five scenes share this grammar: morning bedroom, school hallway, courtyard, evening bedroom, and the next-day courtyard. The notebook is a separate paper surface rather than a rearranged world scene.

Responsive behavior follows the implemented breakpoints:

- At wide desktop (1600px and above), side padding grows and title spacing breathes.
- At 1050px and below, the frame, controls, dialogue, and overlays compact; the stage loses its height cap.
- At 700px and below, the stage becomes a tall paper region with a minimum height (650px; title 710px). Gameplay retains the entire 16:9 world above the readable overlays; the title artwork uses a closer crop while title copy sits below. Header metadata compacts, secondary footer details hide, and response choices stack.
- Mobile touch movement and interaction stay at the bottom, with dialogue above them and bounded scrolling for long content. Modal paper surfaces also scroll internally.
- Portrait phones show a quiet optional suggestion to rotate for a closer view. Play remains available in portrait.
- On short landscape viewports (height at most 620px, width at least 701px), header and title spacing compact and the stage can extend vertically.

## Elevation & Depth

Depth combines layered procedural illustration with faint paper shadows. Scenery uses offset ground shadows, translucent washes, texture, foreground leaves, and overlapping botanical silhouettes. The UI remains flat until a prompt, dialogue sheet, notebook slip, or modal needs separation. A translucent muted scrim quiets the world behind a modal.

- **Interaction prompt:** compact ambient separation beneath an actionable label.
- **Dialogue:** a wider, low-opacity paper shadow that preserves the illustrated setting.
- **Overlay:** the deepest shadow, paired with a scrim and focused interaction.
- **Journal slip:** a slight rotation and soft offset shadow suggest a loose piece of paper.

Exact shadow values live in the sidecar alongside motion and breakpoints.

**The Paper Depth Rule.** Use soft, low-opacity shadows to separate paper surfaces; let composition and overlapping botanical layers establish depth in the world.

## Shapes

Paper panels are square or almost square. Small buttons and dialogue use barely softened corners; keycaps and touch controls use modest rounding. Circular utility controls are the deliberate exception. Fine one-pixel rules separate labels, settings, and thought annotations. Flower petals, leaf arms, rooted feet, soft architecture, and uneven botanical silhouettes supply organic form within the Canvas.

## Components

### Buttons and navigation

The primary action is a compact leaf-colored rectangle with pale paper text and a fine arrow. Hover deepens the fill and lifts it a single pixel over a brief transition. Secondary actions use quiet text, occasional underlines, and generous enough vertical spacing to distinguish each action. The title navigation stays small and editorial. Disabled actions fade and lose the pointer cursor.

All interactive HTML elements keep the shared visible focus outline (2px, offset 5px) in Focus Plum. Do not substitute a hover change for keyboard focus. HUD icon buttons are circular, lightly bordered paper controls with accessible names. Mobile touch controls use larger bordered paper buttons with press-and-hold movement.

### Dialogue and choices

Spoken dialogue appears on a pale paper panel with a named speaker, fine rule, serif copy, and an explicit continuation button. Private thoughts use a cooler paper, italic serif copy, and the label “A thought, kept to yourself.” A separate unsaid annotation identifies words the character is not ready to speak. Choices use real buttons, an understated selection mark, and an underline for the selected or hovered option.

The visually typed text is hidden from assistive technology; a polite live region contains the whole sentence. Text speed is adjustable, including instant text; confirming during typing reveals the whole line. The panel receives focus when a new line appears.

### Paper overlays and settings

Pause, settings, credits, restart confirmation, and the notebook use semantic modal dialogs. Focus moves inside, Tab stays within their interactive controls, and closing restores the previous focus. A visible close button and Escape support dismissal. Settings use native labeled checkboxes and a select with local colors, rather than custom imitation form widgets.

### Notebook and sentence slips

The journal is wider paper with faint horizontal ruling, an ornamental botanical mark, dated metadata, serif reflection, and compact paper response buttons. A selected sentence becomes a slightly rotated warm slip. Preserve its tactile difference from ordinary dialogue.

### World, warming, and motion

The Canvas is labeled as an image with a scene-specific description. Interaction labels, objectives, dialogue, and controls remain HTML. Keyboard movement uses Left/Right or A/D; E interacts; Enter or Space advances; Up/Down or W/S chooses; J opens the notebook; Escape pauses/closes; M toggles sound. Mobile exposes movement and interaction buttons.

Connection gradually interpolates authored Canvas pigments over approximately four seconds. It does not filter the DOM. Ambient motion is small: breathing, blinking, walking bob, hanging leaves, and drifting seeds. Paper entrances use a short fade/translation; scene changes use a paper-colored fade. The reduced-motion preference/settings remove CSS animation and transitions and freeze ambient Canvas animation while preserving the gradual color change and all controls. Audio remains a quiet, local procedural accompaniment with a mute control.

## Do's and Don'ts

### Do:

- Do retain the pinned paper, ink, and botanical palette, with darker companion colors for readable controls and text.
- Do render artwork procedurally in Canvas and keep dialogue, choices, settings, and navigation as semantic HTML.
- Do preserve the complete landscape world during mobile play and place readable overlays and touch controls around it.
- Do label private thoughts in words and distinguish them with italic text and a quieter paper surface.
- Do keep keyboard, touch, large-text, text-speed, and reduced-motion settings available.

### Don't:

- Don't fetch fonts, stock imagery, or remote illustration assets.
- Don't apply a DOM grayscale filter or use a rainbow burst for the return of warmth.
- Don't use fog or illustration sage as the color of small secondary copy.
- Don't turn paper panels into glossy cards or introduce large rounded containers.
- Don't require a device rotation to play; the portrait hint is optional guidance.
