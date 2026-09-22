---
name: Yone Portfolio
description: A restrained interactive design notebook built from paper, ink and one active mark.
colors:
  primary: "#ff3d00"
  primary-ink: "#e82f00"
  paper: "#e6e6e2"
  ink: "#101010"
  muted-ink: "#5e5e59"
  line: "#c4c4be"
  soft-surface: "#d8d8d2"
  clay: "#cfc6ba"
  ash: "#c9cdc8"
  slate: "#b8c0c6"
  dusk: "#b7b3ad"
  white: "#ffffff"
  cream: "#f5f2ec"
  dark-surface: "#1a1a1a"
  success: "#3f7a52"
  love: "#fb6671"
typography:
  display:
    fontFamily: "Cabinet Grotesk, Satoshi, sans-serif"
    fontSize: "clamp(4rem, 10vw, 8.5rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.065em"
  headline:
    fontFamily: "Cabinet Grotesk, Satoshi, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 3.4rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.05em"
  body:
    fontFamily: "Satoshi, PingFang SC, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.02em"
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.06em"
  meta:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  supporting:
    fontFamily: "Satoshi, PingFang SC, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  reading:
    fontFamily: "Satoshi, PingFang SC, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
spacing:
  xs: "8px"
  sm: "14px"
  md: "24px"
  lg: "48px"
  section: "10vh"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "14px 20px"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
  work-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "22px 0"
---

# Design System: Yone Portfolio

## Overview

**Creative North Star: "The Marked Design Notebook"**

The portfolio behaves like a vertical working book: warm-grey paper, black ink, measured rules and one active signal mark. It is experimental without becoming obscure. Interaction reveals judgment, while the page remains restrained enough for recruiters to scan quickly.

The system is flat and editorial. Product imagery supplies material richness; the interface itself stays typographic, quiet and precise. Motion is used for continuity, feedback and focus rather than spectacle.

**Key Characteristics:**

- Large compressed display type against calm body copy.
- One changeable accent used as a mark, not as surface decoration.
- Hairline dividers, measured spacing and square editorial frames.
- Real project imagery inside restrained containers.
- Fast, directional motion with complete reduced-motion fallbacks.

## Colors

The palette uses one vivid signal color over a warm neutral paper-and-ink foundation, with muted material tones for classification.

### Primary

- **Signal Mark:** reserved for active navigation, live measurements, focus and the most important emphasis.

### Neutral

- **Warm Paper:** the persistent page field and dialog surface.
- **Near-black Ink:** display type, primary actions and dark case material.
- **Muted Ink:** supporting copy and metadata.
- **Measured Line:** one-pixel rules, input tracks and section boundaries.

### Secondary

- **Clay, Ash, Slate and Dusk:** low-saturation category blocks that support the work without competing with it.

**The One Mark Rule.** Use the active accent for less than roughly ten percent of a screen. Its rarity is what makes it directional.

## Typography

**Display Font:** Cabinet Grotesk with Satoshi fallback  
**Body Font:** Satoshi with platform sans-serif fallbacks  
**Label/Mono Font:** IBM Plex Mono

**Character:** Display text is dense, heavy and tightly tracked. Body copy is neutral and readable. Monospaced labels make controls, measurements and status feel explicit.

### Hierarchy

- **Display:** heavy, compressed and responsive; reserved for first-view statements and case titles.
- **Headline:** heavy editorial headings for sections and experiment names.
- **Body:** compact neutral copy, generally kept under 48 characters per line in explanatory blocks.
- **Label:** small uppercase mono text for indices, measurements, navigation and status.

**The Compression Rule.** Tight tracking belongs to large Cabinet Grotesk headings only. Body copy keeps natural spacing and generous line-height.

## Layout

Content sits in a centered 1180px maximum-width column with a 48px desktop gutter. A narrow fixed ruler at the left records page progress. Sections use vertical spacing measured in viewport height so the site reads as a sequence of rooms rather than stacked cards.

Work uses horizontal rows and an image band on desktop. At 860px and below, previews disappear, rows condense to icon plus copy, and navigation keeps only Work, Thinking and Contact. Case metadata and design notes change from three columns to one. The Design Thinking labs change from control-plus-preview to a single-column touch flow.

## Elevation & Depth

The system is flat by default. Depth comes from layer transitions, image planes, tonal contrast and the fixed chamber overlay. The responsive preview is the sole ambient shadowed object because it represents a device-sized surface floating above the notebook.

**The Flat-by-default Rule.** Do not add card shadows to ordinary content. Use rules, tone and motion to separate hierarchy.

## Shapes

The structural language is square and editorial: rows, case frames, panels and dividers use straight edges. Rounded shapes are reserved for controls whose character is being demonstrated, circular progress marks and compact status indicators. The interactive radius lab may vary from sharp to soft because the variation is the content.

## Components

### Buttons

- **Shape:** square by default; experiment samples may expose a contextual radius.
- **Primary:** near-black surface with paper text and compact horizontal padding.
- **Hover / Focus:** accent fill on hover; one-pixel accent outline on keyboard focus; subtle compression on press.

### Cards / Containers

- **Corner Style:** square.
- **Background:** paper or a single muted tone.
- **Shadow Strategy:** none at rest.
- **Border:** one-pixel measured line when separation is needed.
- **Internal Padding:** typically 22–24px.

### Inputs / Fields

- **Style:** a one-pixel ink track with a 20px accent thumb and a soft accent halo.
- **Focus:** native keyboard focus remains available; changes are reflected in an adjacent output value.
- **State:** recommendations and accessibility grades update in text, never through color alone.

### Navigation

The fixed navigation uses uppercase compact labels, an animated one-pixel active rule and the single accent color. Desktop exposes the full structure; mobile preserves only destination-critical items.

### Chamber

Product rows open into a full-viewport case chamber. The transition uses an ink curtain, the outer ruler locks to the selected chapter and a second ruler tracks progress inside the case.

## Do's and Don'ts

### Do:

- **Do** use real project screenshots as the dominant material in product cases.
- **Do** explain an interaction decision with a recommendation and a visible response.
- **Do** keep motion directional, brief and reversible, with reduced-motion support.
- **Do** preserve the paper, ink, rule and signal-mark relationship on new surfaces.

### Don't:

- **Don't** turn every section into a rounded floating card.
- **Don't** introduce gradients, glass effects or decorative shadows into the flat notebook world.
- **Don't** use the accent as a broad background unless it is the focal mark or a state response.
- **Don't** fill empty categories with invented work; label unfinished material honestly.
