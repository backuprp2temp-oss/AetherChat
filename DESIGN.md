---
name: AetherChat
description: Warm-paper BYOK AI chat client with one true-turquoise accent, two-voice lettering, and hairline-bordered soft-shadow surfaces in light and dark.
colors:
  bg: "#F6F7F4"
  surface: "#FFFFFF"
  surface2: "#EFF1EC"
  ink: "#13343C"
  muted: "#5B6D72"
  faint: "#5F7177"
  teal: "#1A6F7A"
  tealdim: "#125962"
  tealcontrast: "#FFFFFF"
  tealsoft: "#E2EEED"
  border: "#E3E5E0"
  borderstrong: "#CCD0CA"
  danger: "#A93A32"
  dangersoft: "#F6E9E7"
  code: "#0F2026"
  shadow-ink: "#10282E"
  dark-bg: "#161919"
  dark-surface: "#1E2222"
  dark-surface2: "#262B2B"
  dark-ink: "#E7ECEC"
  dark-muted: "#9BA7A6"
  dark-faint: "#7E8A89"
  dark-teal: "#4FBFC3"
  dark-tealdim: "#60CDD1"
  dark-tealcontrast: "#0C1E20"
  dark-tealsoft: "#1B3335"
  dark-border: "#2C3232"
  dark-borderstrong: "#3A4141"
  dark-danger: "#E77C72"
  dark-dangersoft: "#382422"
  dark-code: "#0C1417"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "2rem"
    fontWeight: 500
    lineHeight: 1.25
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.84rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "12px"
  2xl: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.tealcontrast}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.tealdim}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "10px 14px"
  input-field:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "10px 14px"
  nav-item-active:
    backgroundColor: "{colors.tealsoft}"
    textColor: "{colors.teal}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  chip-suggestion:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "9999px"
    padding: "8px 16px"
  pill-model:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "9999px"
    padding: "8px 14px"
  card-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "16px"
---

# Design System: AetherChat

## Overview

**Creative North Star: "The Well-Kept Instrument"**

AetherChat is the modern AI chat interface played straight: left rail, centered thread, rounded composer. The identity is not novelty but execution — the category's familiar shape delivered at a craft level where every detail is deliberate. Warm-neutral paper replaces clinical white as the page ground; teal-slate ink replaces gray as the text voice; a single true-turquoise accent carries every interactive promise. The result should feel like a well-kept physical instrument: comfortable, precise, and trustworthy — a bring-your-own-key tool where the key and the history never leave the device, behaving like the tools people already know.

Structure comes from hairline borders, not heavy chrome. Shadows exist but whisper (5–6% alpha ceilings); surfaces are otherwise flat. Space is generous around the reading column and tight inside controls. Everything ships twice: every token has a dark counterpart, and dark mode is a full sibling, not an afterthought — applied via a `.dark` class before first paint so there is no flash.

**Binding identity** — these three decisions are the world; carry them onto every future surface unchanged:

- **Two-voice lettering.** Schibsted Grotesk is the only UI voice; Source Serif 4 appears exactly once in the product, as the empty-state greeting.
- **The warm-paper + true-turquoise token system.** One accent (#1A6F7A light / #4FBFC3 dark), teal-slate ink, warm-neutral paper — with strict light/dark symmetry.
- **The composed empty stack.** Serif greeting over suggestion chips over the large rounded composer — the first thing a new user sees, kept as a unit.

**Key Characteristics:**

- One accent (true turquoise) used sparingly: fills, links, focus, selection, list markers — nothing else gets hue.
- Depth = hairline border + soft tinted shadow, always paired; never shadow alone, never heavy alpha.
- Radius ladder: 8/10/12px controls inside 16px shells; circles only for icon-only round actions.
- 15px/1.625 reading type in the thread; 14px chrome; 11–12px micro-copy; JetBrains Mono for anything code-adjacent.
- Motion is micro: 150–200ms ease-out color and border transitions; 150–200ms opacity/offset entrances on state change; no scroll-triggered reveals.
- Icons are Lucide stroke glyphs at 16–18px; no illustration, no imagery, no logo beyond the rounded-square "A" mark.

## Colors

Warm paper grounds the page, white is reserved for raised surfaces, and teal-slate ink carries the words; a single true turquoise is the only hue allowed to mean "interactive."

### Primary

- **True Turquoise** (#1A6F7A light / #4FBFC3 dark): the accent. Primary buttons and the send/play circles (filled, with white text in light, dark ink #0C1E20 in dark), links in markdown, list markers, transcript timestamps, the caret, text selection (25% tint), focus rings (75% outline / 25% ring), active nav tint, selected rows, drag-over and loaded drop zones, recording-in-history accents. If an element promises "click me," this is its color.
- **Turquoise Hover** (#125962 light / #60CDD1 dark): the hover step for filled accent controls. Despite the name, in dark mode it steps brighter — the token keeps its name for API stability; treat it as "accent hover," not "darker accent."
- **Soft Turquoise Tint** (#E2EEED light / #1B3335 dark): the unsaturated wash for active nav items, selected history rows, icon chips, and drop-zone backgrounds — selected-state color at whisper volume.
- **On-Turquoise Ink** (#FFFFFF light / #0C1E20 dark): text and icons sitting on filled turquoise.

### Neutral

- **Warm Paper** (#F6F7F4 light / #161919 dark): the page ground — app background behind everything.
- **Surface White** (#FFFFFF light / #1E2222 dark): raised surfaces — sidebar, cards, panels, composer, pills, dropdowns.
- **Surface Sink** (#EFF1EC light / #262B2B dark): the recessed step — user message bubbles, hover fills, table headers, code-block wells, disabled buttons.
- **Ink** (#13343C light / #E7ECEC dark): primary text and the strongest icons; a near-black with a teal cast, never pure black.
- **Muted Ink** (#5B6D72 light / #9BA7A6 dark): secondary text — subtitles, descriptions, inactive rows.
- **Faint Ink** (#5F7177 light / #7E8A89 dark): tertiary text — placeholders, micro-copy, metadata, icons at rest. A deliberate near-cousin of Muted; one step quieter.
- **Hairline** (#E3E5E0 light / #2C3232 dark): the default 1px border on every container, input, divider, and table cell.
- **Hairline Strong** (#CCD0CA light / #3A4141 dark): emphasis borders — drop zones at rest, hover border shifts, scrollbar thumbs.
- **Code Well** (#0F2026 light / #0C1417 dark): syntax-highlighted code block background — a near-black teal well that stays dark in both themes.
- **Shadow Ink** (#10282E light / #000000 dark): the tint color for all shadows, so light-mode shadows read as distance, not dirt.

### Danger

- **Brick Danger** (#A93A32 light / #E77C72 dark): destructive and alert states — delete hover, recording badge, over-limit counters, error headings.
- **Danger Wash** (#F6E9E7 light / #382422 dark): the tint behind destructive hovers and the recording state.

### Named Rules

**The One Accent Rule.** Turquoise is the only accent. It names interactivity — fills, links, focus, selection — and nothing else receives a hue. Danger exists solely for destructive/alert states. No second accent, ever.

**The White-Is-a-Surface Rule.** In light mode, pure white is a raised surface color, never the page ground; the ground is always warm paper (#F6F7F4). Dark mode mirrors the structure (#161919 ground, #1E2222 surface, #262B2B recess).

**The Soft-Tint Rule.** Selected and active states use the turquoise tint (#E2EEED / #1B3335) with turquoise text. Saturated turquoise fill is reserved for a view's single primary action. Selection is a wash, not a shout.

> Provenance: the shipped light accent is `rgb(26 111 122)` = **#1A6F7A** (src/index.css). The favicon, AudioVisualizer gradient, and WaveSurfer colors pin #1B7580 — visually indistinguishable, but the token value is the truth and new work must follow it.

## Typography

**Display Font:** Source Serif 4 (with Georgia fallback) — the greeting voice
**Body Font:** Schibsted Grotesk (with system-ui fallback) — the UI voice; optical set `ss01` enabled globally
**Mono Font:** JetBrains Mono (with ui-monospace fallback) — code, timestamps, counters

**Character:** A grotesk with quiet personality does all the work; a single serif moment gives the empty state its welcome-mat warmth. The pairing says: an instrument you use every day, opened by a human sentence.

### Hierarchy

- **Display** (Source Serif 4, 500, 32px, 1.25): the empty-state greeting "Where should we begin?" — the serif's only appearance.
- **Headline** (700, 22px, -0.025em): page titles (Transcription, Speech) and markdown h1. Markdown steps h2 19.2px → h3 17px → h4 16px, all 700.
- **Title** (700, 16px): dialog headings ("Settings"). Panel headers sit one step down at 14px/600. The wordmark is 17px/700 with tight tracking.
- **Body** (400, 15px, 1.625): all long-form reading — assistant messages, the composer textarea, user bubbles, transcripts. Markdown blocks space at 16px; headings get 28px above / 12px below (more above than below), with zero gap on the element right after a heading.
- **Label** (500–600, 14px): buttons, nav items, inputs, list rows, the model pill. Micro-copy is 12px (helper text, meta, code-block headers) or 11px (the composer disclaimer, "Edited" marks, the sidebar privacy note).
- **Mono** (400, 13.4px / 1.6 in blocks): inline code, code blocks, transcript timestamps, character counters, the playback-speed chip. Anything machine-shaped is monospace.

### Named Rules

**The Two-Voice Rule.** Schibsted Grotesk is the only UI face. Source Serif 4 appears exactly once — the empty-state greeting — and never on headings, buttons, labels, or body text. Two voices, two jobs, no third.

**The Fifteen-Pixel Thread Rule.** Reading surfaces (messages, composer, transcripts) are 15px with 1.625 line height; chrome is 14px; meta and micro-copy are 12px or 11px. Long-form text never shrinks below 15px, and UI labels never grow to 15px.

## Layout

The shell is a fixed rail plus fluid column: a 288px sidebar (`w-72`) with a 1px right border, and a main column whose sticky 56px top bar (`h-14`) floats over content with `bg-bg/85` + `backdrop-blur-md` and holds the sidebar toggle and the model selector (256px wide, hidden on mobile in favor of an inline model name). The chat thread is a single centered column of `max-w-[46rem]` (736px) with 16px side padding, 24px between messages; the audio views (Transcription, Speech) use a `max-w-6xl` container, `p-4 lg:p-8`, and a 12-column grid split 5/7 (controls left, output right) with 24px gaps.

Spacing rides the 4px Tailwind scale with a settled rhythm: 8px and 12px inside controls and lists, 16px inside cards and inputs, 20–24px between zones (`space-y-6` between messages, `gap-6` between panels, 36px between the empty stack's chips and composer).

Responsive behavior: at `lg` (1024px) the sidebar becomes a static rail and collapses by animating its width to 0 (contents turn invisible, border removed); below `lg` it is an overlay drawer over a 40%-ink scrim, closing itself after any navigation. The 5/7 audio grid stacks to a single column below `lg`. The composer textarea autosizes from a 44px minimum to a 200px ceiling.

### Named Rules

**The 46rem Thread Rule.** The chat column is capped at 46rem (~90 characters at 15px). This measure is brief-pinned canon and deliberately overrides any 65–75ch editorial floor — do not widen it, and do not apply that floor to the thread.

## Elevation & Depth

A hybrid in which borders do the structural work and shadows provide the atmosphere. Every container carries a 1px hairline; shadows are ambient support tinted with Shadow Ink (#10282E) — not pure black — in light mode, and are kept deliberately subtle (alpha ceilings of 5–7% at rest, 7–13% when lifted; the quiet 5–6% resting pair is a sanctioned hold, and borders + shadows always travel together). There are no hard offset shadows, no layered stacks, and depth never comes from shadow alone. Dark mode swaps to plain black at higher alpha (20–40%) because hairlines alone vanish there.

### Shadow Vocabulary

- **shadow-soft** (`0 1px 2px rgb(var(--shadow-ink) / 0.05), 0 4px 16px rgb(var(--shadow-ink) / 0.06)`; dark: `0 1px 2px rgb(0 0 0 / 0.25), 0 4px 16px rgb(0 0 0 / 0.2)`): the resting state of everything floatable — composer, cards, panels, pills, chips, code blocks, icon buttons.
- **shadow-lift** (`0 2px 4px rgb(var(--shadow-ink) / 0.07), 0 12px 32px rgb(var(--shadow-ink) / 0.13)`; dark: `0 2px 4px rgb(0 0 0 / 0.3), 0 12px 32px rgb(0 0 0 / 0.4)`): the floated state — dropdowns, modals, and anything currently focused or being edited (the focused composer, the message-edit card).

### Named Rules

**The Border-First Rule.** Depth is hairline border first, soft shadow second. A floating surface always has both; a shadow without a border, or a shadow darker than the vocabulary above, is off-system.

**The State-Lift Rule.** shadow-soft is the rest state; shadow-lift is earned by state — open, focused, or modal. Shadows respond to interaction; they are never decoration on static content.

## Shapes

The radius ladder is anchored by `--radius: 0.75rem` with calc-derived steps: 8px (`sm`), 10px (`md`), 12px (`lg`/`xl`), and 16px (`2xl`) for composed shells. Composed containers — composer, message-edit card, modals, panels, drop zone — are 16px; inputs, buttons, inner blocks, and code wells are 12px (small inline controls 10px, tiny chips 8px); pills, suggestion chips, dots, and the circular send/play buttons are `rounded-full`. Borders are 1px hairlines in the default border color everywhere; the drop zone is the one 2px dashed border, stepping to solid turquoise when dragging or loaded. There is no clipping, no skew, no ornament — the silhouette language is soft rectangles and circles.

### Named Rules

**The Nested-Corner Rule.** Corners soften as elements nest: 16px shells carry 10–12px controls inside them, never the reverse. Circles are reserved for icon-only round actions (send, play, mic) and true pills.

## Components

### Buttons

- **Shape:** softly rounded (12px); page-level actions padded ~12px 16px, compact actions ~6px 12px
- **Primary:** turquoise fill (#1A6F7A) with on-turquoise text, 600 weight 14px; hover deepens to #125962; disabled collapses to Surface Sink with Faint Ink (`disabled:bg-surface2 disabled:text-faint`, not-opacity hacks)
- **Secondary / Outline:** Surface White or Paper fill, 1px hairline, Ink text; hover shifts fill to Surface Sink and border to Hairline Strong ("New chat" carries a turquoise plus icon)
- **Ghost:** text-only icon buttons in Muted/Faint Ink; hover fills Surface Sink and strengthens to Ink. Destructive ghosts hover to Danger Wash + Brick Danger. Row-level tool groups are hover-revealed (`opacity-0` → `group-hover:opacity-100`, 150ms)
- **Circular icon action:** 36px (send) or 48px (play) turquoise circle with white/dark-ink glyph at 2.4 stroke weight for the send arrow

### Chips

- **Style:** full-radius pill, Surface White fill, hairline border, 14px Muted Ink text, shadow-soft; 16px inline icon
- **State:** suggestion chips hand their prompt into the composer on click and hover to turquoise border + turquoise text. Status pills ("N saved", timestamp tags) are the same pill without shadow. Selection in lists uses the Soft-Tint Rule instead of chip styling

### Cards / Containers

- **Corner Style:** 16px on panels, modals, drop zone, user bubble, edit card; 12px on code wells and inner wells
- **Background:** Surface White (or Paper for inner reading wells like the transcript scroll area)
- **Shadow Strategy:** shadow-soft at rest, shadow-lift when floated/focused (see Elevation & Depth)
- **Border:** 1px hairline, always; panel headers and footers divide with full-width hairlines rather than inner boxes
- **Internal Padding:** 20px for panel bodies (modals 20px, headers 16px 20px); list containers wrap 8px of padding around 10px rows

### Inputs / Fields

- **Style:** 12px radius, 1px hairline, Paper fill in dialogs (`bg-bg`), Surface fill in panels; 14px text, Faint Ink placeholders, turquoise caret; leading icons in Faint Ink at 16px
- **Focus:** border shifts to turquoise plus a 2px turquoise ring at 25% (`focus:border-teal focus:ring-2 focus:ring-teal/25`) — the same signature the composer and model pill use; global `:focus-visible` is a 2px turquoise outline at 75% with 2px offset
- **Error / Disabled:** over-limit script text and counter flip to Brick Danger with a danger border; disabled buttons use Surface Sink/Faint Ink. Validation messages ride toasts, not inline red frames

### Navigation

- **Sidebar (288px rail):** brand row (turquoise rounded-square "A" mark + 17px wordmark), New chat outline button, three view items (Chat / Transcription / Speech), Recents list, footer with Settings and the theme toggle above an 11px shield-check privacy note. Active view = turquoise tint + turquoise semibold text (Soft-Tint Rule); inactive = Muted Ink, hover to Surface Sink + Ink. Recents rows reveal rename/delete actions on hover; delete hovers to danger
- **Theme toggle:** cycles system → light → dark; its label names the *current* theme while the tooltip names the *next* — deliberate, keep the pairing
- **Top bar:** 56px, blurred paper scrim, PanelLeft/Menu toggle, model pill on the left
- **Model pill:** full-radius, Surface fill, hairline, 600-weight Ink text, shadow-soft; open state adds turquoise border + 25% ring; the dropdown is a 12px-radius Surface panel with shadow-lift, selected option in turquoise semibold with a check
- **Mobile:** sidebar becomes a drawer (200ms ease-out slide) over a 40%-ink backdrop; model selector collapses to plain text

### The Composer (signature component)

A 16px-radius Surface bar with 8px inner padding holding the mic button, an autosizing 15px textarea (44–200px), and the 36px turquoise circular send. At rest: hairline + shadow-soft, hover strengthens the border. On focus — the signature interaction — the border turns turquoise, a 2px turquoise ring at 25% appears, and shadow-soft lifts to shadow-lift. Enter sends, Shift+Enter breaks; disabled send sits as a Surface Sink circle. Beneath it, an 11px centered Faint Ink disclaimer. When docked under a scrolling thread it sits on a Paper-to-transparent fade scrim.

### The Empty Stack (signature composition)

Greeting in Source Serif 4 (32px/500) → four full-radius suggestion chips (max-w-2xl, wrap, 8px gaps) → the composer at full 46rem width, 36px below the chips. This stack is binding identity; compose new empty states from its rhythm, not its copy.

### Markdown & Code

Links are turquoise with 40%-turquoise underline (offset 2px), hovering to the dim step; list markers are turquoise; blockquotes get a 2px Hairline-Strong left rule, italic Muted Ink; tables collapse into a hairline grid with Surface Sink semibold headers. Inline code is a 10px-radius chip (Surface Sink fill, hairline, 0.85em mono). Code blocks are 12px-radius Code Well (#0F2026) with shadow-soft: a header bar (hairline at 10% white) carries the language label and a ghost copy button in white at 50–60% opacity; the highlight theme is VSCode Dark Plus in JetBrains Mono 13.4px/1.6 with 16px 20px padding — dark in both themes.

### Feedback & System Details

- **Toasts** (sonner, top-center, theme-aware) are the only feedback channel — copy confirms, downloads confirm, errors report
- **Copy confirmation:** check icon flips to turquoise (plus a "Copied" label on message tools) for 2 seconds
- **Loading:** three 8px turquoise dots waving (1.2s, 3px rise); inline spinners on async buttons; the recording state pulses a danger dot
- **Selection/caret/scrollbars:** turquoise 25% selection; turquoise caret; thin 8px scrollbars with pill thumbs (Hairline Strong, hovering to Faint Ink)

## Do's and Don'ts

### Do:

- **Do** add every new color as an rgb triplet in both `:root` and `.dark` in the same edit, and consume it as `rgb(var(--token))` — the theme pair is the unit of work.
- **Do** use the turquoise tint (#E2EEED / #1B3335) + turquoise text for selection and active states; reserve saturated turquoise fill for the view's single primary action.
- **Do** pair every floating surface: 1px hairline + shadow-soft at rest, shadow-lift when floated or focused.
- **Do** keep the focus signature consistent: turquoise border + `ring-2 ring-teal/25` on fields and pills; 2px turquoise `:focus-visible` outline elsewhere.
- **Do** use JetBrains Mono for code, timestamps, and counters, and 11–12px Faint Ink for micro-copy and disclaimers.
- **Do** keep motion micro: 150–200ms ease-out transitions, opacity/6–8px-offset entrances, the dot-wave for loading.

### Don't:

- **Don't** introduce a second accent hue, decorative gradient fills on controls or surfaces, or glassy panels. The only sanctioned gradient is the thread's paper-to-transparent scrim under the docked composer; the only blur is the top bar's backdrop.
- **Don't** set anything in Source Serif 4 except the empty-state greeting (Two-Voice Rule).
- **Don't** hardcode themed hex values in component code — reference the CSS tokens. Only canvas/WaveSurfer-style drawing that cannot read CSS variables may pin accent values, and then the shipped pair (#1A6F7A light / #4FBFC3 dark).
- **Don't** exceed the shadow vocabulary's alphas, ship a shadow without its hairline, or use pure black shadows in light mode (Shadow Ink tints them).
- **Don't** widen the thread beyond 46rem or resize the reading type below 15px.
- **Don't** use scroll-triggered entrance reveals or any transition over 200ms (dot-wave excepted).
- **Don't** report feedback through `alert()`/`confirm()` — toasts (top-center) are the channel.
