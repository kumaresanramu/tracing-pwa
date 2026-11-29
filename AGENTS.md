# AGENTS.md — Trace & Learn

## What this is
A static, offline-capable PWA for children to trace English letters, numbers 0–100, and Tamil letters and words. **Hard constraints set by the owner:** plain HTML/CSS/vanilla JS only, with no frameworks, no build step and no npm packages. Use relative paths only (never a leading `/`), because the app is hosted both from a GitHub Pages sub-path and from the Netlify root.

## Layout
- `index.html`: three `<section class="screen">` elements (`#screen-home`, `#screen-picker`, `#screen-trace`). Only one is visible at a time, toggled with the `hidden` attribute.
- `app.js`: one file, organised into numbered sections:
  1. CONFIGURATION: every tunable constant (page size, score thresholds, colours, fonts, layout, speech, feedback text)
  2. CONTENT DATA: letter, Tamil and word arrays. `TAMIL_WORDS` is the editable word list
  3. HELPERS: `numberToWords`, safe `store`, the `el()` DOM builder, `CONTENT_SETS`, progress
  4. SPEECH: Web Speech wrapper that fails silently
  5. ROUTING & SCREENS: hash routes `#/`, `#/set/<id>`, `#/set/<id>/<index>`, using `history.pushState({from})`
  6. CANVAS: board sizing (DPR-aware), guides, faint glyph, ink drawing, Pointer Events
  7. SCORING: offscreen masks, coverage and overshoot, stars, feedback
  8. STARTUP: event wiring and service worker registration
- `sw.js`: `CACHE` versioned name, precaches `APP_FILES` plus the Google Fonts CSS and every font URL in it. Serves cache-first.
- `icons/icon.svg`: source icon. The PNGs were rendered from it with `rsvg-convert -w 192|512`.

## Non-obvious decisions
- **One layout function for drawing and scoring.** `computeLayout(text, script, size)` is called with the board size for display and with `SCORING.maskSize` for scoring. This keeps multi-digit numbers and long words scoring at the scale they are drawn. Never compute text placement anywhere else.
- **Strokes are stored normalised (0..1)**, so resizing or a DPR change just redraws them. The brush width comes from the layout, and is proportional to the font size within clamps.
- **Tamil is always drawn as whole strings** with `fillText` and `strokeText`, so the browser shapes conjuncts and vowel signs correctly. Don't split Tamil text into code points.
- **Two stacked canvases.** `#canvas-bg` holds the guides, faint glyph and Show-me animation. `#canvas-ink` holds the child's strokes and receives the pointer events (`touch-action: none`).
- **Navigation.** Prev/Next use `replaceState`, so Back isn't flooded with entries. `goTo(hash)` calls `history.back()` when the target is the entry we came from.
- **Item keys for progress** are `<setId>:<text>`, not indexes, so editing the word list doesn't shuffle saved stars. The localStorage keys are in `STORAGE_KEYS`.
- **Fonts.** If you change the Google Fonts URL in `index.html`, change `FONT_CSS_URL` in `sw.js` to match.
- After changing any shipped file, bump `CACHE` in `sw.js`.

## Conventions
- Keep configurable data in the constants at the top of `app.js`, and comment new sections.
- Touch targets must be at least 48px (`--tap: 56px` in CSS).
- Don't add tracking, analytics or network calls (fonts are the only exception).
