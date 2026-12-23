
## UI RULE: ACTION BAR
- All tracing/writing screens (`#screen-trace`, `#screen-row`, `#screen-write`) must render their action buttons via `renderActionBar(container, handlers)` in `app.js` using `.toolbar` and `.tool` / `.tool-check` / `.tool-next` labelled buttons (`Previous`, `Undo`, `Start over`, `Show me`, `Check`, `Next`). Never add emoji-only toolbar buttons.

## UI & Workflow Rules
- A new Home menu item must match the existing cards: size, corner radius, shadow, font, text sizes, icon style and spacing. Labels must not break mid-word. Each needs its own colour and large icon.
- Show a menu item only when its feature works.
- Tamil screens use 2 ruled lines. Don't change English screens when fixing Tamil.
- New screens use the existing fonts, buttons and layout, and must work at 360px and 1280px.
- Bump `CACHE` in `sw.js` when a shipped file changes.
- Do only the task asked.

## Trace & Learn v2 Architecture
- **Numbered `app.js` sections:** `1. CONFIGURATION`, `2. CONTENT DATA`, `3. HELPERS`, `4. SPEECH`, `5. ROUTING & SCREENS`, `6. CANVAS`, `7. SCORING` (`ScoringCore` DOM-free core + DOM glue), `8. PROFILES`, `9. ACTIVITIES`, `10. STARTUP`.
- **Routes:** `#/`, `#/profiles`, `#/parent`, `#/review`, `#/author`, `#/set/<id>`, `#/set/<id>/<index>`, `#/row/<setId>/<index>`, `#/write/<setId>/<index>`, `#/missing`, `#/colour`, `#/match`, `#/stickers`, `#/count`, `#/patterns`.
- **Stroke data frame:** `STROKE_DATA` uses line space (`x: 0..1`, `y: 0` top, `0.5` mid, `1` base, `1.5` descender; `isCapOrDigit` maps `0..1` linearly `top→base`; `shape:*` keys use square aspect ratio for circle/square/triangle).
- **Activities:** Driven by the `ACTIVITIES` registry in `app.js` (Home cards, parent toggles, route guards).
- **Cache rule:** Bump `const CACHE` in `sw.js` after changing any shipped file.
