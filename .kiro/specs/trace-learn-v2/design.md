# Design — Trace & Learn v2

All changes stay within the constraints: one `app.js`, no build step, relative paths, `computeLayout()` is the only text-placement function, strokes normalised 0..1, scoring separated from DOM.

## Section plan for `app.js`

Existing sections 1–8 keep their numbers. New sections slot in and renumber the tail (the file is one script; keep the numbered headers in order):

- **2. CONTENT DATA** grows:
  - `STROKE_DATA` (see shape below) — seeded for Latin from the reference file, Tamil vowels authored with `#/author`, shape keys for R11. Placed in its own commented block so the Android port can lift it verbatim.
  - `COLOUR_PICTURES` (SVG region data) and `COLOUR_PALETTE` (the 1–5 colour code).
  - `MISSING_LEVELS` (level table: `{ id, min, max, step, blanks: [2,3] }`).
  - `LETTER_FAMILIES` (placement-class groups for the write mode).
  - `REVEAL_PICTURES` (R9), `PATTERN_DEFS` and `COUNTING_EMOJI` (R11, R10).
- **3. HELPERS** grows: profile store helpers on top of `store`; `strokesFor(char)`, `placementOf(char)` and the line-space mapper; sequence generator for missing numbers.
- **5. ROUTING & SCREENS** grows: new routes (below) and their `show*` functions.
- **6. CANVAS** grows: row and four-line renderers (`renderRow()`, `renderLines()`, `renderDottedGuide()`), start-dot and ordered-animation rendering, caterpillar digit mini-board (reuses the two-canvas board as a modal overlay).
- **7. SCORING** splits into two parts:
  - `ScoringCore` — pure, DOM-free functions: `maskStrokes(strokes, size)`, `maskGlyph(layout, text)`, `compare(inkMask, glyphMask, allowedMask)`, `starsFor(...)`, `orderScore(...)`, `pathScore(...)`, `bandScore(...)`. Inputs are numbers and arrays; no `document`, no `$()`.
  - DOM glue (`check()`, feedback card) stays in the screens section, calling `ScoringCore`.
- **8. PROFILES** — new: profile model, migration, gate.
- **9. ACTIVITIES** — new: row mode, four-line writing, missing numbers, colour by number, sound match, reveal/stickers, count and write, patterns and shapes (each its own commented subsection).
- **10. STARTUP** — event wiring, service worker.

## New screens and routes

`index.html` gains `<section class="screen">` blocks, all `hidden` by default, following the existing three-screen pattern:

| Route | Screen id | Notes |
| --- | --- | --- |
| `#/` , `#/set/<id>`, `#/set/<id>/<index>` | existing | unchanged behaviour |
| `#/profiles` | `#screen-profiles` | avatar picker (who is playing today?) |
| `#/row/<setId>/<index>` | `#screen-row` | one large guide + 5 dotted copies (R2) |
| `#/write/<setId>/<index>` | `#screen-write` | four-line writing mode (R7); `<setId>` may be a content set or a letter-family id |
| `#/missing` | `#screen-missing` | caterpillar; internal level state, no sub-route |
| `#/colour` | `#screen-colour` | colour by number; picture picker first |
| `#/match` | `#screen-match` | sound and word match (R8) |
| `#/stickers` | `#screen-stickers` | sticker page (R9) |
| `#/count` | `#screen-count` | count and write (R10) |
| `#/patterns` | `#screen-patterns` | pattern completion + shape tracing (R11) |
| `#/parent` | `#screen-parent` | behind the sum gate; renders the gate, then settings |
| `#/author` | none (reuses the trace board) | hidden stroke-data authoring tool, behind the parent gate, unlinked from child UI |

Routing change: `route()` currently parses `#/set/...` only. It becomes a small table of matchers: first segment `set`, `row`, `write`, `missing`, `colour`, `match`, `stickers`, `count`, `patterns`, `profiles`, `parent`, `author`. Activity routes check the activity toggles and bounce to `#/` when disabled. Prev/Next on the trace screen continue using `replaceState`; the row and write screens get their own Prev/Next over the set's items the same way.

## Data shapes

All new data is plain JSON-like constants (Android-port rule: no functions, primitive values only).

### `STROKE_DATA`

Seeded for Latin (A–Z, a–z, 0–9) from `.kiro/specs/trace-learn-v2/reference/stroke-data-latin.js`; the 12 Tamil vowels are authored with `#/author`. Waypoints use the **line-space frame**:

- `x`: 0..1 across the character's own width box.
- `y`: 0 = top line (cap/ascender), 0.5 = mid line (x-height), 1 = baseline, 1.5 = descender line. Authored with mid = 0.5.

```js
const STROKE_DATA = {
  "A": { strokes: [ [[0.5,0],[0.1,1]], [[0.5,0],[0.9,1]], [[0.25,0.65],[0.75,0.65]] ] },
  "y": { strokes: [ [[0.12,0.5],[0.5,1]], [[0.88,0.5],[0.6,0.95],[0.45,1.2],[0.3,1.42],[0.15,1.5]] ] },
  "5": { strokes: [ [[0.2,0.02],[0.2,0.45],[0.206,0.486],[0.371,0.426],[0.555,0.431],[0.714,0.499],[0.811,0.613],[0.824,0.749],[0.749,0.872],[0.605,0.956],[0.423,0.979],[0.249,0.937],[0.121,0.84]], [[0.2,0],[0.82,0]] ] },
  // "i": { strokes: [...], dots: [1] },  // the i/j dot strokes are listed in `dots`
  // "அ": { strokes: [ /* whole-grapheme strokes, authored with #/author */ ] },
};
```

- Each key maps to `{ strokes: [ [[x,y], …], … ], dots?: [stroke indexes] }`. Strokes are in writing order; waypoints within a stroke run start → end, so direction is implied. `dots` marks the i/j dot strokes (drawn as dots, never as lines).
- At runtime `y` maps piecewise-linearly onto the real lines from `computeLayout()`: `[0, 0.5] -> [top, mid]`, `[0.5, 1] -> [mid, base]`, `[1, 1.5] -> [base, base + LAYOUT.descenderGap]` (new constant), so the actual font x-height is respected. `computeLayout()` stays the only place that places text.
- `x` is scaled by the glyph's own measured width (`measure(text, script)`), so each character keeps its true proportions.
- `placementOf(char)` returns the vertical class used by the four-line bands (R7) and the letter families: `cap` (A–Z, 0–9), `ascender` (b d f h k l t), `xheight` (a c e m n o r s u v w x z), `descender` (g j p q y). `i` is x-height with a dot; `j` is a descender with a dot.
- Lowercase letters have their own entries ("a" ≠ "A"). Tamil vowels are keyed by the full grapheme character. Tamil consonants with pulli are phase 2. Pre-writing shapes reuse the same mechanism under shape keys ("shape:circle", …) — see R11.

### `COLOUR_PICTURES`

```js
const COLOUR_PICTURES = [
  { id: "sun", name: "Sun", emoji: "☀️",
    viewBox: "0 0 100 100",
    regions: [
      { n: 1, d: "M50 8 A42 42 0 1 0 50 92 A42 42 0 1 0 50 8Z" },
      { n: 2, d: "M..." },   // rays, etc.
    ] },
];
const COLOUR_PALETTE = [
  { n: 1, colour: "#FF6B6B" }, { n: 2, colour: "#FFC93C" }, { n: 3, colour: "#2EC4B6" },
  { n: 4, colour: "#4D96FF" }, { n: 5, colour: "#9B5DE5" },
];
```

Pictures render as inline `<svg>` built by `el()`; each region is a `<path>` with a `pointerup`/click handler (click works for the finger case; pointer events used where the two-canvas pattern doesn't apply). Only the used numbers appear in the legend for a given picture.

### `MISSING_LEVELS`

```js
const MISSING_LEVELS = [
  { id: "ten",  min: 0, max: 10,  step: 1, blanks: 2 },
  { id: "twenty", min: 0, max: 20, step: 1, blanks: 2 },
  { id: "hundred", min: 0, max: 100, step: 1, blanks: 3 },
  { id: "twos", min: 0, max: 20, step: 2, blanks: 2 },
  { id: "fives", min: 0, max: 50, step: 5, blanks: 2 },
  { id: "tens", min: 0, max: 100, step: 10, blanks: 2 },
];
```

A puzzle is a window of 6–8 consecutive values from the sequence with 2–3 blanks (never the first position). The puzzle state is plain data (`{ levelId, values, blankAt, filledIn, solved }`) so the Kotlin port can model it as a data class.

### ACTIVITIES registry

```js
const ACTIVITIES = [
  { id: "missing", route: "#/missing", label: "Missing numbers", emoji: "🐛", defaultEnabled: true },
  { id: "colour", route: "#/colour", label: "Colour by number", emoji: "🎨", defaultEnabled: true },
  { id: "match", route: "#/match", label: "Sound match", emoji: "🔊", defaultEnabled: true },
  { id: "count", route: "#/count", label: "Count & write", emoji: "🔢", defaultEnabled: true },
  { id: "patterns", route: "#/patterns", label: "Patterns & shapes", emoji: "🧩", defaultEnabled: true },
];
```

Each activity registers itself in this constant; the home screen renders buttons from it, parent toggles use the `defaultEnabled` flag, and route guards bounce to `#/` when disabled.

### LETTER_FAMILIES

```js
const LETTER_FAMILIES = [
  { id: "descenders", label: "Tail letters", emoji: "🐯", chars: ["g", "j", "p", "q", "y"] },
  { id: "ascenders", label: "Tall letters", emoji: "🏰", chars: ["b", "d", "f", "h", "k", "l", "t"] },
  { id: "xheight", label: "Short letters", emoji: "🐭", chars: ["a", "c", "e", "m", "n", "o", "r", "s", "u", "v", "w", "x", "z"] },
  { id: "caps", label: "Big letters", emoji: "🔠", chars: ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z","0","1","2","3","4","5","6","7","8","9"] },
];
```

Family sets appear on the write-mode picker; progress is saved under the underlying key (e.g. `lower:y`), never under the family id.

### REVEAL_PICTURES

```js
const REVEAL_PICTURES = [
  { id: "upper", name: "Alphabet", emoji: "🔤",
    viewBox: "0 0 200 200",
    regions: [
      { n: 1, d: "M20 20 h160 v160 h-160 z" }, // A region
      // ... more regions, n = reveal order
    ] },
  { id: "numbers", name: "Numbers", emoji: "🔢",
    viewBox: "0 0 200 200",
    regions: [
      { n: 1, d: "M10 10 h30 v30 h-30 z" },
      { n: 2, d: "M50 10 h30 v30 h-30 z" },
      // ... about 10-12 regions total
    ] },
];
```

### PATTERN_DEFS

```js
const PATTERN_DEFS = [
  { id: "ab", tokens: ["🔴","🔵"], answer: "🔴" },
  { id: "abb", tokens: ["🔴","🔵","🔵"], answer: "🔵" },
  { id: "aab", tokens: ["🔴","🔴","🔵"], answer: "🔴" },
  { id: "abc", tokens: ["🔴","🔵","🟢"], answer: "🔴" },
  { id: "growing", tokens: ["1️⃣","2️⃣","3️⃣"], answer: "3️⃣" },
];
```

Difficulty steps up every 3 solved rounds.

### COUNTING_EMOJI

```js
const COUNTING_EMOJI = ["🍎","🐶","🐱","⭐","🎈","🍕","🌸","🚗","🦋","🎉"];
```

Randomly selected per round; the child counts and writes the number (1–20).

## Feature designs

### R1 — stroke order and direction
- **Display.** `renderBackground()` gains an overlay step: if `STROKE_DATA[text]` exists, draw a green start dot (radius = brush) at the mapped first waypoint. The Show-me animation for data-backed characters becomes a moving dot along the waypoints, in order, with a short pause between strokes; characters without data keep the pulse. The moving dot reuses the existing `requestAnimationFrame` frame loop (`state.showMeFrame`).
- **Scoring.** Reference waypoints are first mapped from line space to board coordinates with the same mapper the display uses, so the child's strokes (0..1 board space) and the reference are compared in one frame. `ScoringCore.orderScore(childStrokes, strokeData, tolerance)`:
  1. Take the child's strokes in the order they were drawn, with each stroke's direction from its own points.
  2. For each reference stroke, find the child stroke whose start/end points are nearest to the reference's start/end (within a tolerance radius derived from `layout.brush` and mask scale).
  3. Order score = matched strokes found in the right sequence; direction = the child's stroke start is nearer the reference start than its end.
  4. Returns `{ ordered: 0..1, directionsOk: 0..1 }`.
- **Star rule.** Compute `stars = starsFor(coverage, overshoot)`. If shape scores 1 star or more and order or direction is wrong, cap at exactly 1 star and show the order hint ("Start at the green dot and follow along!", added to `FEEDBACK`). If shape scores 0, behave as today. Correct order and direction leave the shape result untouched.
  - **Hint priority.** When several hints apply to one check, show one hint only, in this order: wrong stroke order or direction, then wrong band (R7.5), then coverage. The 1-star cap applies once.
- **Fallback.** `STROKE_DATA` misses are simply absent keys; all order logic is behind `strokesFor(char) != null`.

### R2 — trace row mode
- **Quick practice mode.** R2 is the quick row mode for repeated practice; R7 is the full handwriting mode on four lines. Both call `renderLines()` for the ruled lines.
- One canvas pair sized to the stage (reuse `fitBoard` sizing pattern), but the row layout is horizontal: large guide at 1.6× the height of the row, or stacked above on portrait phones — measured, not hard-coded.
- The five copies are drawn by a new `renderRow()` that calls `computeLayout(text, script, copySize)` per copy. Copy 1 has a full dotted glyph, copies 2–4 reduce glyph alpha and dash density, copy 5 has none. Ruled lines: red top, blue mid, blue base, red bottom, drawn on the bg canvas at the row's baseline geometry.
- Ink events are captured per copy: a pointer-down binds the stroke to the copy whose x-range contains it (a small gutter of ±half-copy is neutral). Strokes store `{ copyIndex, points }` — still 0..1 within the whole row canvas, so resize redraws free.
- Check runs `ScoringCore` per copy: mask glyph at each copy's own `computeLayout` scale. Row stars = sum; saved progress uses the existing `itemKey`. Star results from trace, row and write modes merge with max() — a row's total maps to the best single copy (maximum 3). Family-set progress is saved under the underlying key (e.g. lower:y), not the family id.
- Verifying "the same letter at a different scale scores correctly" is exactly what the single-layout-function rule guarantees.

### R3 — missing numbers
- Caterpillar: a horizontal scrolling strip of circle buttons (min 48px, aim 64px), head emoji 🐛, filled circles show their number, blanks show "?".
- Tapping a blank opens the digit board: the existing `#board`/canvas pair moved into a full-screen overlay on the trace screen pattern, with the expected digit unknown to the child. The Check button scores against the expected glyph (mask scoring, `starsFor >= 1` accepts). This is intentionally the same code path as normal tracing: a mini route-less state on top of the trace screen.
- A gentle shake on a blank when rejected, with "Try writing the number that comes next!" Reuse `Speech` to read the last visible number aloud as a hint.
- Level choice is a small row of chunky buttons on first entry, remembered per profile in `byProfile[activeId].activities.missing`.

### R4 — colour by number
- Picture picker (chunky tiles with emoji), then the play screen: legend of the 5 (or fewer) used swatches at the top, SVG below scaled to fit.
- Tap region → fill with the palette colour for its number, second tap on the same region allowed (fills are per-region, not a selected-brush model, so no mode confusion for a 3-year-old).
- Completion check after every fill; on complete, star burst (reuse `sparkle`) and a "Play again / New picture" pair of buttons.
- SVG is inline (no new network assets), built with `el("path", { d: region.d })`; fills read from the region's current state, kept in a plain array `{ regionIndex: colourNumber | 0 }`.

### R5 — profiles and parent mode
- Storage shape under a new `STORAGE_KEYS.profiles = "traceLearn.profiles.v1"`:
  ```js
  { list: [ { id, name, emoji, createdAt } ], activeId,
    byProfile: { <id>: { progress: { "<setId>:<text>": stars },
      activities: { match: { rounds, stars }, count: { stars }, patterns: { stars, level }, missing: { levelId, solved } },
      stickers: [ setIds ] } } }
  ```
- `STORAGE_KEYS.settings = "traceLearn.settings.v1"` is global (activity toggles, sound).
- Migration on startup: if the old `traceLearn.progress.v1` key exists and profiles are empty, create profile 1 ("My tracing", 🧒), copy the old object in, keep the old key for one release as a backup, then read only the new one.
- All `starsOf`/`saveStars` go through a `progressOfActiveProfile()` indirection; nothing else changes.
- `#/profiles` is shown on launch when `list.length > 1`; with one profile, launch goes straight home and a small avatar chip on the home header shows the active child.
- Parent gate: `#/parent` renders a random sum (a + b with a, b drawn from 3..9; the answer is entered on a numeric keypad of large 0–9 buttons and an entry display, all ≥48px, no text input element). Behind the gate: profile list (add/rename/remove up to 4), activity toggles (stored in `STORAGE_KEYS.settings`), reset progress (confirm step), sound toggle, level selection for missing numbers.

### R6 — offline, palm rejection, quality
- No new files beyond markup/data; `APP_FILES` already lists every shipped file, so the bump of `CACHE` is the whole story. Verify with the DevTools offline check from the README.
- Palm rejection in `onPointerDown`: if `e.pointerType === "pen"`, set `state.penActive = true` briefly (cleared on pen up); while `penActive` is true, ignore `pointerType === "touch"` events whose `e.width * e.height` (CSS px) exceeds a threshold constant `PALM_REJECTION.area` (default ~400) — and always ignore any second pointer as today. Also ignore large-area touches regardless of pen state when `e.width > PALM_REJECTION.width`. Constants live in CONFIGURATION.

### R7 — four-line writing mode
- **Full handwriting mode.** R2 is the quick row mode for repeated practice; R7 is the full handwriting mode on four lines. Both call `renderLines()` for the ruled lines. Write mode, `bandScore` and letter families are Latin-only; Tamil sets show no "Write on lines" button.
- Route `#/write/<setId>/<index>`, screen `#screen-write`, entry button on the letter pickers ("Write on lines ✏️"). `<setId>` may be a content set or a letter-family id.
- **Shared line renderer.** Extract `renderLines(geometry)`: top red, mid blue, baseline blue, bottom red (the bottom red sits at `base + LAYOUT.descenderGap`), evenly spaced. R2's row mode and this mode both call it — one implementation, two layouts.
- **Dotted guide from data.** `renderDottedGuide(strokeData, layout, dotEvery)` draws the guide as dots along the mapped polylines, interpolating between waypoints so long strokes get evenly spaced dots. `dotEvery` = 1 for stage 1, 2 for stage 2, none for stage 3. The font glyph is not drawn on this screen; `STROKE_DATA` is the single source of truth for the start dot, the ordered Show-me animation, the guide and the scoring.
- **Bands.** `placementOf` decides the expected band; the line-space authoring already places ink correctly ("y" tail to 1.5, "b" to 0), so no extra geometry is needed.
- **Three stages.** Stage state `{ stage: 1|2|3 }` is kept in memory only (not persisted); a pass at ≥1 star advances the stage; stage 3 is freehand. Progress is saved under the existing `<setId>:<text>` key once any stage passes.
- **Path scoring.** `ScoringCore.pathScore(childStrokes, strokeData, layout, tolerance)`: sample points along the child's strokes, measure the distance to the nearest reference polyline segment; coverage = share of samples within tolerance; overshoot = share of reference segments with no child ink nearby; combined with `orderScore`. Tolerance comes from `STROKE_TOLERANCE` × `layout.brush`. Pure functions, no DOM.
- **Band hint.** `ScoringCore.bandScore(childStrokes, placement, layout)` checks the child's ink extent against the expected band; a "y" tail that stops at the baseline or an "a" that reaches the top line caps the result at 1 star and shows a band hint from the new `FEEDBACK.band` strings ("Let the tail hang below the line!", "Keep it small — the top line is for tall letters!").
- **Letter families.** `LETTER_FAMILIES` constant (plain data): descenders (g j p q y), ascenders (b d f h k l t), x-height (a c e m n o r s u v w x z), caps and digits (A–Z, 0–9). Surfaced as extra sets on the picker so a child practises one family together; family sets use the same `#/write` route with a family id.

### R8 — sound and word match
- Route `#/match`, screen `#screen-match`. A round: Speech plays either the letter ("Capital A") or the picture word ("A for Apple"), then three letter tiles (≥72px) appear, one correct, two distractors from the same case. Eight rounds per game; a star per round, saved under `byProfile[activeId].activities.match`.
- Round data is generated from `LETTER_WORDS` (nothing new to author); distractors are drawn from nearby letters.
- Tamil variant (set-driven): Speech reads a `TAMIL_WORDS` entry and then its English meaning, and the child picks the word's first grapheme from three tiles. A `firstGrapheme(word)` helper returns the leading base character without ever splitting a conjunct.
- With sound off, the prompt is also shown visually (the word and its emoji), so the activity stays playable.

### R9 — magic reveal
- Not a new screen: a reward layer on the trace screen. After a check with ≥1 star, one region of the current set's hidden SVG picture pops in (piece animation, `sparkle` reuse).
- Reveal state derives from progress: piece index = count of items with stars in the set, so no new storage. Each `CONTENT_SETS` entry may name a `reveal` picture.
- `REVEAL_PICTURES` is data shaped like `COLOUR_PICTURES` (`{ id, name, emoji, viewBox, regions: [{ n, d }] }`, `n` = reveal order). At least one picture per letter/number set.
- Completing a set unlocks the sticker page `#/stickers` (`#screen-stickers`): the full picture plus one sticker tile per completed set, stored in `byProfile[activeId].stickers`. Piece reveal uses `floor(starredCount × regions / setSize)` pieces, with at least one piece per starred item when regions >= setSize. The numbers set (0-100) uses a picture of about 10-12 regions.

### R10 — count and write
- Route `#/count`, screen `#screen-count`. Shows 1–20 emoji of one kind (random from a small `COUNTING_EMOJI` list); a "Count with me 🔢" button makes Speech read "one, two, three…" at a calm pace.
- The child writes the answer on the R3 mini digit board (same overlay, same mask scoring). 10–20 are scored as whole strings through `computeLayout` (single-layout rule). ≥1 star accepts.
- Stars are saved in `byProfile[activeId].activities.count`.

### R11 — patterns and shapes
- Route `#/patterns`, screen `#screen-patterns`, with two chunky tabs.
- **Pattern completion.** `PATTERN_DEFS` (plain data) defines sequences over shape/colour/emoji tokens: AB, ABB, AAB, ABC, growing. A round shows the row with a "?" and three answer tiles (≥48px). Correct → star + next round; difficulty steps up every 3 solved. Stars are saved in `byProfile[activeId].activities.patterns`.
- **Pre-writing shapes.** Circle, square, triangle, wave, zig-zag and loops authored in `STROKE_DATA` under shape keys (`"shape:circle"`, `"shape:square"`, `"shape:triangle"`, `"shape:wave"`, `"shape:zigzag"`, `"shape:loops"`), in the line-space frame (a circle spans mid → base height, full width). Traced on the four-line board from R7 with `renderDottedGuide` and scored with `pathScore`. The `shape:` prefix keeps the keys clear of character keys.

## Scoring stays DOM-free

`ScoringCore` receives: normalised strokes (arrays), a layout object, text, script, and the `SCORING` constants. It creates its own offscreen canvases via a tiny injected factory (`makeCanvas` passed in, defaulting to `document.createElement`), so the DOM is a construction detail, not a dependency. Everything it returns is plain data. This is the piece that ports to Kotlin as a `ScoreEngine`.

## Risks and authoring

| Risk | Mitigation |
| --- | --- |
| Tamil stroke data is hard to author (conjuncts, vowel signs, the pulli) | Scope v2 stroke data to the 12 vowels only, authored per whole grapheme with `#/author`. Consonants ship with mask scoring (fallback) until data exists. |
| Authoring 62+ glyphs by hand in code is error-prone | The Latin set ships seeded from `reference/stroke-data-latin.js`; only outliers need hand fixes. Add a hidden authoring mode (`#/author` ships in `app.js`, is unlinked from the child UI and sits behind the parent gate's sum). It renders the glyph, lets the parent trace it once per stroke, and prints ready-to-paste `STROKE_DATA` JSON to a copyable `<pre>`. |
| Line-space mapping drifting from the real font metrics | The mapper uses `computeLayout()`'s top/mid/base, so the actual font x-height is respected; the task-2 unit check on "y" and "b" catches regressions. |
| Path scoring (R7) too strict for 3–6-year-olds' motor control | Tolerance is a constant (`STROKE_TOLERANCE` × `layout.brush`), tuned on-device with the owner's children before release; band hints cap at 1 star instead of failing. |
| Shape keys colliding with character keys | All shape keys carry the `shape:` prefix; `strokesFor` looks both up unchanged. |
| Sound-off makes R8 unplayable | The prompt is also shown visually (word + emoji). |
| Row mode pointer-to-copy mapping breaks on very narrow screens | Gutter logic uses copy x-ranges; verify at 360px width. Fallback: one copy per tap-capture zone is recomputed on resize since strokes are normalised. |
| Mask scoring a single digit at small copy size may be too strict | `SCORING.maskSize` stays 300 for the mini-board; per-copy size for rows uses each copy's own layout (single-layout rule), and thresholds are re-checked against the row geometry before shipping. If strict, add `SCORING.rowBrushScale` constant rather than special cases. |
| Profile migration losing stars | Old key is never deleted in v2; migration is idempotent (only when profiles are empty). Manual test: trace before update, update, check stars. |
| SVG path authoring for pictures | Keep pictures to 5–15 regions of simple geometry; author in any SVG editor, paste `d` strings into `COLOUR_PICTURES` / `REVEAL_PICTURES`. |
| `app.js` size growth | Sections stay numbered and commented; no splitting into modules (no build step), but scoring and data blocks are lift-able verbatim for the port. |

Authoring order for stroke data: review the 62 seeded Latin glyphs with `#/author` (fix outliers, keeping the line-space frame, authored mid = 0.5), then author the 12 Tamil vowels. Each glyph: draw the guide large, trace stroke 1, tap "next stroke", trace stroke 2, …, tap "emit". The tool records the normalised waypoints in line space and rounds to 3 decimals to keep the constant readable.

## Overview

Trace & Learn v2 adds workbook-style activities (trace rows, missing numbers, colour by number) to the existing letter-tracing PWA while staying within the hard constraints: plain HTML/CSS/vanilla JS, no build step, relative paths, and `computeLayout()` as the only text-placement function.

The main additions are:
- Stroke order and direction scoring with a green start dot and ordered Show-me animation.
- Row mode (quick practice) and four-line writing mode (full handwriting), sharing a line renderer.
- Activities: missing numbers (caterpillar), colour by number, sound match, count & write, patterns & shapes.
- Profile system with parent gate, per-child progress, activity toggles, and a magic reveal reward layer.
- Pure scoring functions (`ScoringCore`) that port cleanly to Kotlin.

## Architecture

The app remains a single `app.js` with numbered sections:
1. CONFIGURATION
2. CONTENT DATA
3. HELPERS
4. SPEECH
5. ROUTING & SCREENS
6. CANVAS
7. SCORING (split into ScoringCore + DOM glue)
8. PROFILES
9. ACTIVITIES
10. STARTUP

New data lives in section 2 as plain JSON-like constants. Scoring logic lives in section 7 as pure functions. All new screens are `<section class="screen">` in `index.html`. The service worker (`sw.js`) precaches everything and gets its version bumped on each release.

## Components and Interfaces

- **Routing:** hash-based (`#/set/<id>`, `#/row/<id>/<i>`, `#/write/<id>/<i>`, `#/missing`, etc.) with activity guards.
- **Canvas:** two stacked canvases (`#canvas-bg`, `#canvas-ink`), DPR-aware sizing, `renderLines()` shared between row and write modes.
- **Storage:** localStorage via safe `store` wrapper; keys in `STORAGE_KEYS`; profile data in `byProfile[id]`.
- **Activities:** driven by the `ACTIVITIES` registry constant; each activity owns its route, screen, and per-profile state.

## Data Models

Key constants and their shapes are documented above: `STROKE_DATA`, `COLOUR_PICTURES`, `MISSING_LEVELS`, `ACTIVITIES`, `LETTER_FAMILIES`, `REVEAL_PICTURES`, `PATTERN_DEFS`, `COUNTING_EMOJI`. Profile storage uses the `byProfile` structure with `progress`, `activities`, and `stickers` fields.

## Error Handling

- **Storage failures:** `store.get/set` catch localStorage quota or unavailable errors and fall back to in-memory state with a console warning.
- **Missing speech voice:** `Speech.speak` checks `speechSynthesis.getVoices()` and fails silently; R8 shows the visual prompt when sound is off.
- **Missing stroke data:** absent keys in `STROKE_DATA` fall back to mask scoring and the pulse Show-me animation.
- **Pointer events unavailable:** `onPointerDown` checks for `PointerEvent` support; touch events fall back where needed.

## Testing Strategy

- **Manual phone checks:** serve with `python -m http.server 8080`, open on a phone via local network, test all activities, resize, rotate, and offline reload.
- **ScoringCore self-checks:** console assertions on known stroke/glyph pairs to verify `orderScore`, `pathScore`, `bandScore` output expected ranges.
- **Service worker:** DevTools → Application → Service Workers → offline reload works on desktop localhost, GitHub Pages, or Chrome USB port forwarding. Plain HTTP over LAN does not support service workers.

**Note:** Service worker and offline checks need localhost or HTTPS (desktop localhost, GitHub Pages, or Chrome USB port forwarding), not plain HTTP over the LAN.
