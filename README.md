# Trace & Learn

A mobile-first, offline-capable Progressive Web App (PWA) for children aged 3–6 to practise tracing English letters, numbers 0–100, Tamil letters and words, and preschool workbook activities — using a finger, stylus, or mouse.

- **Plain HTML, CSS, and vanilla JavaScript** — no framework, no build step, no npm packages.
- **Offline-first** — the service worker (`sw.js`) precaches all app files and Google Fonts (`Fredoka` and `Noto Sans Tamil`).
- **Private** — no ads, no tracking, no analytics, and no network calls beyond the fonts.
- **Relative paths only** — works from both a GitHub Pages sub-path and a site root.

## Features

- **Capital Letters (`A–Z`)** & **Small Letters (`a–z`)** with picture words (e.g. `A · A for Apple 🍎`), green start dot, ordered **Show me** stroke animation, and stroke-order/direction scoring.
- **Numbers `0–100`** paged by 10, with optional **Counting mode** and composed multi-digit stroke guides.
- **Tamil Vowels** (உயிர் எழுத்துக்கள்), **Tamil Consonants** (மெய் எழுத்துக்கள்), and **30 Tamil Words** (சொற்கள்) with 2 solid ruled lines and whole-string shaping.
- **Trace a row** (`#/row/<setId>/<index>`): large guide + 5 fading dotted copies (5th freehand) with per-copy scoring and best-copy star merging.
- **Write on lines** (`#/write/<setId>/<index>`): Latin four-line writing mode with 3 stages (full dots → sparser dots → freehand), letter families (`descenders`, `ascenders`, `xheight`, `caps`, `digits`), path scoring, and gentle band hints.
- **Missing numbers** (`#/missing`): caterpillar sequences (`0–10`, `0–20`, `0–100`, `By 2s`, `By 5s`, `By 10s`) with non-adjacent skip-counting blanks and the shared digit mini-board.
- **Colour by number** (`#/colour`): 11 inline SVG pictures grouped into **Easy** (Sun, Apple, Fish), **Medium** (Flower, Car, Rocket, Pongal pot), and **Harder** (Butterfly, Peacock, Beach ball, House).
- **Sound match** (`#/match`): 8-round English and Tamil first-grapheme listening quiz (with visual picture-hint fallback when no Tamil voice is installed).
- **Magic reveal & Stickers** (`#/stickers`): inline SVG pictures unlocked piece by piece (`ceil(starred × pieces / setSize)`, final piece on completion) with a set reward banner, star-popup animation, and large sticker preview modal.
- **Count & write** (`#/count`): 1–20 emoji in rows of 5, speech-synced **Count with me**, and the shared digit mini-board.
- **Patterns & shapes** (`#/patterns`): AB, ABB, AAB, ABC, and quantity-based growing patterns, plus 6 pre-writing shapes (Circle, Square, Triangle, Wave, Zig-zag, Loops) traced on the four-line board.
- **Child profiles & Parent area** (`#/profiles`, `#/parent`): up to 4 profiles with per-child progress and stickers, random sum gate (`3..9` keypad with 30s lock after 3 wrong tries), activity toggles, rename/reset, sound toggle, **Stroke review** (`#/review`), and hidden **Tamil stroke authoring** (`#/author`).
- **Palm rejection** (`PALM_REJECTION`): ignores wide palm touches and secondary touch contacts while a stylus/pen pointer is active.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Single page containing all `<section class="screen">` views and shared digit mini-board overlay |
| `style.css` | Mobile-first styles, bright toy-button palette, touch targets ≥ 48px |
| `app.js` | All app logic organised into numbered sections (`1`–`10`) |
| `manifest.json` | PWA manifest (`standalone`, relative `start_url` and `scope`, 192px/512px/SVG icons) |
| `sw.js` | Service worker (`CACHE = "trace-v48"`), reload precache, scoped cleanup, cache-first offline support |
| `icons/` | `icon.svg` source plus `icon-192.png` and `icon-512.png` |
| `netlify.toml` | Static publish config and `no-cache` headers for `/sw.js` and `/manifest.json` |

## Routes

| Route | Screen |
| --- | --- |
| `#/` | Home screen |
| `#/profiles` | Child profile picker (auto-shown when 2+ profiles exist) |
| `#/parent` | Parent gate & settings |
| `#/set/<id>` / `#/set/<id>/<index>` | Set picker & tracing screen |
| `#/row/<setId>/<index>` | Trace a row |
| `#/write/<setId>/<index>` | Four-line writing mode (or `#/write/shapes/<index>`) |
| `#/missing` | Missing numbers caterpillar |
| `#/colour` | Colour by number |
| `#/match` | Sound match |
| `#/stickers` | Magic reveal stickers |
| `#/count` | Count & write |
| `#/patterns` | Patterns & shapes |
| `#/review` | Latin stroke data review (all 62 glyphs) |
| `#/author` | Parent-gated Tamil vowel stroke recorder (`traceLearn.authored.v1`) |

## `app.js` Sections

1. `CONFIGURATION` — page sizes, thresholds, colours, fonts, layout, `STROKE_TOLERANCE`, `PALM_REJECTION`, speech, feedback, `STORAGE_KEYS`
2. `CONTENT DATA` — letters, Tamil sets, `STROKE_DATA`, `ACTIVITIES`, `LETTER_FAMILIES`, `MISSING_LEVELS`, `COLOUR_PALETTE`, `COLOUR_PICTURES`, `REVEAL_PICTURES`, `COUNTING_EMOJI`, `PATTERN_DEFS`, `PREWRITING_SHAPES`
3. `HELPERS` — `numberToWords`, safe `store`, `el()`, `strokesFor()`, `placementOf()`, `mapLinePoint()`, `mapStrokesToBoard()`, `CONTENT_SETS`, progress helpers
4. `SPEECH` — Web Speech API wrapper that fails silently
5. `ROUTING & SCREENS` — hash router, Home, Profiles, Parent, Review, Author, Picker, Trace
6. `CANVAS` — DPR-aware board sizing, `computeLayout()`, guides, start dot, ordered **Show me**, ink drawing, Pointer Events
7. `SCORING` — DOM-free `ScoringCore` (`maskStrokes`, `maskGlyph`, `maskAllowed`, `compare`, `starsFor`, `orderScore`, `pathScore`, `bandScore`) + DOM glue
8. `PROFILES` — multi-child profile model and idempotent migration from legacy `traceLearn.progress.v1`
9. `ACTIVITIES` — Patterns & shapes, Count & write, Sound match, Magic reveal & Stickers, Colour by number, Missing numbers & shared digit mini-board, Row mode, Four-line writing mode
10. `STARTUP` — event wiring and service worker registration

**After changing any shipped file**, bump `const CACHE` in `sw.js` (`trace-v48` → `trace-v49` …) so installed copies update.

## Test Locally

Service workers and PWA installability require `http://localhost` or `https://` (and a non-Incognito browser window).

```bash
# Python 3
python3 -m http.server 8080
# or Node
npx serve .
```

Open <http://localhost:8080>.

**Offline check:** load once, verify `sw.js` (`trace-v48`) is active in **DevTools → Application → Service Workers**, check **Offline**, and reload.

## Deploy

### GitHub Pages (Recommended — Free HTTPS)
1. Push to `main`.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** → **`main`** / **`/ (root)`** → **Save**.
4. Open `https://<user>.github.io/<repo>/` (e.g. `https://kumaresanramu.github.io/tracing-pwa/`).

### Netlify
`netlify.toml` sets `publish = "."` and `command = ""`. Connect the repo or drag the folder onto Netlify Drop to publish from the site root.
