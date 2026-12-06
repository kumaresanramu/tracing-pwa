# Structure — Trace & Learn

## app.js sections
`app.js` is one file, organised into numbered sections. New code goes into a new numbered section (or extends an existing one) with a comment header:

1. CONFIGURATION — every tunable constant (page size, thresholds, colours, fonts, layout, speech, feedback text)
2. CONTENT DATA — letter, Tamil and word arrays; `TAMIL_WORDS` is the editable word list
3. HELPERS — `numberToWords`, safe `store`, the `el()` DOM builder, `CONTENT_SETS`, progress
4. SPEECH — Web Speech wrapper that fails silently
5. ROUTING & SCREENS — hash routes `#/`, `#/set/<id>`, `#/set/<id>/<index>`, `history.pushState({from})`
6. CANVAS — board sizing (DPR-aware), guides, faint glyph, ink drawing, Pointer Events
7. SCORING — offscreen masks, coverage and overshoot, stars, feedback
8. STARTUP — event wiring and service worker registration

## Non-negotiable rules
- **One layout function.** `computeLayout(text, script, size)` is the only place text placement is computed. It is called with the board size for display and `SCORING.maskSize` for scoring, so multi-digit numbers and long words score at the scale they are drawn. Never compute text placement anywhere else.
- **Two stacked canvases.** `#canvas-bg` holds guides, the faint glyph and the Show-me animation; `#canvas-ink` holds the child's strokes and receives pointer events (`touch-action: none`).
- **Strokes are normalised (0..1)** relative to the board, so resizing or a DPR change just redraws. Brush width comes from the layout.
- **Progress keys are `<setId>:<text>`**, not indexes, so editing the word list doesn't shuffle saved stars.
- **Tamil is always drawn as whole strings** with `fillText`/`strokeText`, so conjuncts and vowel signs shape correctly. Never split Tamil into code points.
- Screens are `<section class="screen">` elements toggled with `hidden`; navigation uses hash routes so sub-path hosting works unchanged.
- Service worker: precache `APP_FILES` plus the fonts, cache-first, delete old caches on activate.

## Stroke data coordinate frame (line space)
`STROKE_DATA` waypoints are authored in line space, never in board pixels:

- `x`: 0..1 across the character's own width box.
- `y`: 0 = top line (cap/ascender), 0.5 = mid line (x-height), 1 = baseline, 1.5 = descender line. Authored with mid = 0.5.

At runtime, map `y` piecewise-linearly using `computeLayout()`'s `top`, `mid` and `base`: `[0, 0.5] -> [top, mid]`, `[0.5, 1] -> [mid, base]`, `[1, 1.5] -> [base, base + LAYOUT.descenderGap]` (constant in CONFIGURATION). `computeLayout()` stays the only place that places text.

`placementOf(char)` returns the vertical class of a letter:

| class | characters |
| --- | --- |
| cap | A–Z, 0–9 |
| ascender | b d f h k l t |
| xheight | a c e m n o r s u v w x z |
| descender | g j p q y |

`i` and `j` also have a dot stroke, listed in the entry's `dots` field (drawn as dots, never as lines).
