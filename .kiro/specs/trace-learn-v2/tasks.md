# Tasks — Trace & Learn v2

**Functional checks:** serve with `python -m http.server 8080` and open the LAN address on a phone. Offline and service-worker checks need localhost or https: use desktop localhost, GitHub Pages, or Chrome USB port forwarding. Confirm the app loads, old flows still work, and offline mode activates (DevTools → Application → Service Workers + offline reload).

**Every task that changes a shipped file bumps `const CACHE` in `sw.js`.**

---

## Phase 1: R1 stroke order and direction

- [x] 1. Refactor scoring into a DOM-free core
  - Files: `app.js` (sections 6–7 reorganised; `ScoringCore` introduced), `sw.js` (CACHE bump).
  - What to do: Move `maskOf`, `starsFor`, and the coverage/overshoot loop into `ScoringCore`, taking (strokes, layout, text, script) and returning plain results. `check()` and `scoreTracing()` become thin glue.
  - Verify: trace "A" and "100" on the phone; stars and percentages match pre-refactor behaviour exactly; resize mid-trace still redraws.
  - _Requirements: R1.4_

- [x] 2. Seed `STROKE_DATA` + line-space mapper + green start dot
  - Files: `app.js` (new CONTENT DATA block seeded with the 62 Latin glyphs from `.kiro/specs/trace-learn-v2/reference/stroke-data-latin.js` (A–Z, a–z, 0–9); CONFIGURATION gains `STROKE_TOLERANCE` and `LAYOUT.descenderGap`), `sw.js`.
  - What to do: Add `strokesFor(char)` and the line-space → board mapper. `x` scaled by the glyph width from `measure()`. `y` mapped piecewise: `[0,0.5] -> [top,mid]`, `[0.5,1] -> [mid,base]`, `[1,1.5] -> [base, base+descenderGap]`.
  - Verify: open `#/set/upper/0` (A); the green dot sits at the apex; `#/set/numbers/5` and `#/set/lower/24` (y) show it; `#/set/numbers/42` and Tamil words show none.
  - _Requirements: R1.1, R1.2, R1.5_

- [x] 3. Ordered Show-me animation
  - Files: `app.js`, `sw.js`.
  - What to do: Replace the whole-glyph pulse with a moving dot along `STROKE_DATA` waypoints, in order, with pauses between strokes; pulse remains the fallback for data-less characters.
  - Verify: "Show me" on "A" walks the dot down-left stroke, then down-right, then across, at a followable pace; on "42" the old pulse appears; reduced-motion users get the static guide + dot.
  - _Requirements: R1.3, R1.5_

- [x] 4. Order/direction scoring with gentle cap
  - Files: `app.js` (`ScoringCore.orderScore`, `FEEDBACK` gains the order hint), `sw.js`.
  - What to do: Implement `orderScore` (nearest start/end matching per reference stroke, sequence and direction fractions). Star rule: if shape scores 1 star or more and order or direction is wrong, cap at exactly 1 star with the hint; if shape scores 0, unchanged. Hint priority: order/direction → band → coverage.
  - Verify on phone: trace "A" shape-correctly but strokes in reverse order → 1 star + hint, no failure tone; same trace in correct order → 3 stars possible; "42" unaffected.
  - _Requirements: R1.4, R1.6_

---

## Phase 2: R5 profiles, parent mode, ACTIVITIES, authoring

- [x] 5. Profile model + migration
  - Files: `app.js` (new section 8 PROFILES; `STORAGE_KEYS.profiles`; `progressOfActiveProfile()` indirection for `starsOf`/`saveStars`), `sw.js`.
  - What to do: Migration: on startup, if profiles are empty and the legacy progress key has data, create profile 1 and copy progress in. Old key kept. Profile data shape: byProfile[<id>] = { progress, activities: { match, count, patterns, missingLevel }, stickers: [] }; activity toggles and sound live in the global settings key.
  - Verify: before updating, earn stars in v1; update; stars appear under the first profile; trace again — new stars accumulate; DevTools → Application → localStorage shows the new key and the untouched old one.
  - _Requirements: R5.1, R5.2, R5.7_

- [x] 6. Profile picker screen
  - Files: `index.html` (`#screen-profiles`), `style.css` (avatar tiles ≥56px), `app.js` (route `#/profiles`, launch logic, avatar chip on home), `sw.js`.
  - What to do: Profile picker appears when 2+ profiles exist; single profile goes straight home; switching changes visible stars.
  - Verify: with 2+ profiles the picker appears on launch and picks the right child; with 1 profile it goes straight home; switching profiles changes the visible stars on the home tiles.
  - _Requirements: R5.3_

- [x] 7. Parent gate + settings screen
  - Files: `index.html` (`#screen-parent`), `style.css`, `app.js` (route `#/parent`, random sum gate with big keypad, profile management up to 4, activity toggles, reset with confirm, sound toggle), `sw.js`.
  - What to do: Gate requires solving a sum (both operands 3–9) with large numeric keypad (≥48px). Activity toggles hide entries and bounce routes to `#/`. Reset clears only the chosen profile's stars.
  - Verify: a 4-year-old cannot get past the gate by tapping; toggling "Colour by number" off removes it from home; reset clears stars for the chosen profile only.
  - _Requirements: R5.4, R5.5_

- [x] 8. ACTIVITIES registry + home buttons + toggles
  - Files: `app.js`, `index.html`, `style.css`, `sw.js`.
  - What to do: Define ACTIVITIES (id, route, label, emoji, defaultEnabled); render home buttons for enabled activities; parent toggles and route guards read it.
  - Verify: toggling an activity hides its home button and its route bounces to `#/`.
  - _Requirements: R5.5, R5.6_

- [x] 9. Review Latin data and author 12 Tamil vowels
  - Files: `app.js` (hidden `#/author` route with vowel picker, Undo, Preview, Save to localStorage, Copy all JSON; linear 0..1 cap/digit y-mapping; Tamil stroke data removed until verified), `review.html` (all 62 Latin glyphs with numbered strokes and direction arrows), `sw.js`.
  - What to do: Review all 62 Latin glyphs on `review.html` and fix any misaligned strokes. Author அ … ஔ per whole grapheme in `#/author` and paste into `STROKE_DATA`. Requires the parent gate (task 7).
  - Verify: every A–Z, a–z, 0–9 and Tamil vowel trace screen shows a start dot and an ordered animation; spot-check on a real phone: A, a, g, y, S, 3, 7, அ, ஔ all trace well and reach 3 stars when done correctly.
  - _Requirements: R1.1_

---

## Phase 3: R2 trace row mode

- [ ] 10. Row screen + rendering
  - Files: `index.html` (`#screen-row`), `style.css`, `app.js` (section 9 ACTIVITIES; route `#/row/<setId>/<index>`; `renderRow()` with large guide + 5 copies, fading dotted guides, red/blue/blue/red ruled lines extracted as reusable `renderLines()`), `sw.js`.
  - What to do: Entry button on each letter set's picker ("Trace a row ✏️"). Large guide + 5 smaller copies, fading to freehand on the 5th.
  - Verify on a 360px-wide phone: 5 copies plus the guide fit without horizontal scroll; lines match workbook order (top red, mid blue, baseline blue, bottom red); the 5th copy has no visible glyph.
  - _Requirements: R2.1, R2.2, R2.3_

- [ ] 11. Row ink + per-copy scoring
  - Files: `app.js` (pointer events bound per copy x-range, strokes tagged `copyIndex` and normalised to row canvas, per-copy `computeLayout`, `ScoringCore` per copy, row star total), `sw.js`.
  - What to do: Each copy scores independently at its own scale; row total shows; completing the row marks the character done in the picker. Row total saved as the best single copy (max 3), merged with max() across trace, row, write modes.
  - Verify: trace each copy and Check; each copy scores independently at its own scale; row total shows; completing the row marks the character done in the picker; resize/rotate mid-row loses no ink.
  - _Requirements: R2.4, R2.5, R5.8_

---

## Phase 4: R7 four-line writing mode

- [ ] 12. Four-line renderer + placementOf
  - Files: `index.html` (`#screen-write`), `style.css`, `app.js` (section 9 ACTIVITIES; route `#/write/<setId>/<index>`; `renderLines()` shared with R2: top red, mid blue, baseline blue, bottom red evenly spaced, bottom red at `base + LAYOUT.descenderGap`; `placementOf(char)` with the cap/ascender/xheight/descender class table), `sw.js`. Register in ACTIVITIES.
  - What to do: Entry button on letter pickers ("Write on lines ✏️"). Four lines evenly spaced in workbook colours.
  - Verify on a 360px-wide phone: the four lines are evenly spaced in the workbook colours; `#/write/lower/24` (y) reserves band space below the baseline; `#/write/lower/1` (b) rises to the top line.
  - _Requirements: R7.1, R7.2, R7.7_

- [ ] 13. Dotted guide drawn from STROKE_DATA
  - Files: `app.js` (`renderDottedGuide(strokeData, layout, dotEvery)`; faint glyph comes from polylines, not the font), `sw.js`.
  - What to do: Single source of truth: start dot, ordered Show-me and the dotted guide all read the same polylines.
  - Verify: the dotted "y" shows a body between mid and base and a tail to the bottom red line; the "i" dot appears as a dot stroke; increasing `dotEvery` thins the dots.
  - _Requirements: R7.2_

- [ ] 14. Three-stage flow
  - Files: `app.js` (stage state `{ stage }` per letter: stage 1 fully dotted, stage 2 every other dot, stage 3 freehand; pass at ≥1 star advances; progress saved under existing item key once any stage passes), `sw.js`.
  - What to do: Stage 1 fully dotted → Stage 2 sparser dots → Stage 3 freehand. Failing a stage keeps the child on it with a gentle retry. Prev/Next move between letters at the same stage.
  - Verify: passing stage 1 reveals stage 2 with sparser dots; stage 3 has no guide; failing a stage keeps the child on it with a gentle retry; Prev/Next move between letters at the same stage.
  - _Requirements: R7.3_

- [ ] 15. Path scoring + band hint
  - Files: `app.js` (`ScoringCore.pathScore`: distance of child ink to reference polyline within tolerance, plus `orderScore`; `ScoringCore.bandScore` checks ink extent against `placementOf`; `FEEDBACK` gains band strings), `sw.js`.
  - What to do: Star rule: wrong order/direction caps at 1 star; wrong band caps at 1 star with the band hint. Hint priority: order/direction → band → coverage.
  - Verify: a "y" traced correctly except the tail stops at the baseline → 1 star + "Let the tail hang below the line!"; a correct "y" → 3 stars; a "b" that only reaches the mid line is capped with the rising hint.
  - _Requirements: R7.4, R7.5, R1.6_

- [ ] 16. Letter families
  - Files: `app.js` (LETTER_FAMILIES constant, family sets on Latin picker, route `#/write/<familyId>/<index>`), `sw.js`. Register in ACTIVITIES.
  - What to do: LETTER_FAMILIES constant (descenders g j p q y; ascenders b d f h k l t; x-height a c e m n o r s u v w x z; caps and digits). Family sets appear on the write picker. Progress saved under the underlying key (e.g. lower:y). Tamil sets show no write button.
  - Verify: the descender family shows g j p q y in order and saves stars under lower:g etc.
  - _Requirements: R7.6, R7.7_

---

## Phase 5: R3 missing numbers

- [ ] 17. Caterpillar screen + levels
  - Files: `index.html` (`#screen-missing`), `style.css` (circles ≥48px, horizontal scroll strip), `app.js` (section 9 ACTIVITIES; route `#/missing`; `MISSING_LEVELS`; puzzle generation with 2–3 blanks, never first; level picker remembered per profile), `sw.js`. Register in ACTIVITIES.
  - What to do: Sequences 0–10, 0–20, 0–100 by ones, with blanks 2–3 and never first.
  - Verify: sequences 0–10, 0–20, 0–100 by ones are correct with no repeated or missing numbers; blanks are 2–3 and never first; strip scrolls on a phone.
  - _Requirements: R3.1, R3.2, R3.4, R3.5, R5.7_

- [ ] 18. Digit mini-board + acceptance
  - Files: `app.js` (blank-tap opens digit board overlay reusing two-canvas board; mask scoring against expected digit; 1 star accepts; gentle shake + retry on reject; speech hint of last visible number), `sw.js`.
  - What to do: Writing the right digit fills it with a happy pop; wrong-but-well-formed traces rejected gently; sloppy-but-right traces accept at 1 star.
  - Verify: writing the right digit in a blank fills it with a happy pop; writing a wrong-but-well-formed digit (e.g. 6 when 7 expected) is rejected gently; sloppy-but-right traces still accept at 1 star.
  - _Requirements: R3.3_

- [ ] 19. Skip-counting levels
  - Files: `app.js` (`MISSING_LEVELS` gains by-2s, 5s, 10s), `sw.js`.
  - What to do: Skip-counting levels (by 2s, 5s, 10s) shown after the 0–100 level (confirm placement in parent settings).
  - Verify: by-2s shows 0,2,4…; blanks still solvable from neighbours; skip levels shown after the 0–100 level (confirm placement in parent settings).
  - _Requirements: R3.4_

---

## Phase 6: R4 colour by number

- [ ] 20. Picture data + picker
  - Files: `app.js` (`COLOUR_PICTURES` with sun, beach ball, house; `COLOUR_PALETTE`), `sw.js`.
  - What to do: Three picture tiles with emoji render on `#/colour`; no network requests (inline SVG only).
  - Verify: three picture tiles with emoji render on `#/colour`; no network requests appear in DevTools (inline SVG only).
  - _Requirements: R4.5_

- [ ] 21. Colouring interaction + completion
  - Files: `index.html` (`#screen-colour`), `style.css` (swatches ≥48px), `app.js` (section 9 ACTIVITIES; legend of used numbers, per-region tap to fill with the number's colour, re-tap changes, completion check with sparkle + message), `sw.js`. Register in ACTIVITIES.
  - What to do: Tapping a "2" region fills yellow everywhere that region is; filling all regions to match the code triggers the star; a wrong colour can be corrected by re-tapping.
  - Verify: tapping a "2" region fills yellow everywhere that region is; filling all regions to match the code triggers the star; a wrong colour can be corrected by re-tapping; works offline.
  - _Requirements: R4.1, R4.2, R4.3, R4.4_

---

## Phase 7: R8 sound and word match

- [ ] 22. Sound and word match (English)
  - Files: `index.html` (`#screen-match`), `style.css` (tiles ≥72px), `app.js` (section 9 ACTIVITIES; route `#/match`; rounds generated from `LETTER_WORDS` — Speech says "Capital A" or "A for Apple"; three letter tiles, one correct; eight rounds; stars under per-profile `match` key), `sw.js`. Register in ACTIVITIES.
  - What to do: With sound off, the prompt shows visually (word + emoji). Correct tile pops star and advances; wrong tiles shake gently.
  - Verify: the prompt is spoken clearly; the correct tile pops a star; wrong tiles shake gently; the visual prompt appears with sound off; eight rounds end in a total.
  - _Requirements: R8.1, R8.2, R8.3, R8.5, R5.7_

- [ ] 23. Tamil first-letter variant
  - Files: `app.js` (`firstGrapheme(word)` that never splits a conjunct; Tamil rounds read a `TAMIL_WORDS` entry, then ask for its first letter), `sw.js`.
  - What to do: அம்மா asks for அ; the three tiles show whole graphemes; with no Tamil voice, the English meaning is spoken.
  - Verify: அம்மா asks for அ; the three tiles show whole graphemes; with no Tamil voice on the device, the English meaning is spoken and the tiles still work.
  - _Requirements: R8.4_

---

## Phase 8: R9 magic reveal

- [ ] 24. Reveal layer
  - Files: `app.js` (`REVEAL_PICTURES` data, one per letter/number set; on a check with ≥1 star one region pops in; piece index derived from progress, no new storage), `sw.js`.
  - What to do: Earning a star on a capital letter reveals the next piece; pieces persist across reload; no new network requests. Piece count = floor(starredCount × regions / setSize); at least one piece per starred item when regions >= setSize.
  - Verify: earning a star on a capital letter reveals the next piece; pieces persist across reload; DevTools shows no new network requests.
  - _Requirements: R9.1, R9.3, R9.4, R9.5_

- [ ] 25. Sticker page
  - Files: `index.html` (`#screen-stickers`), `style.css`, `app.js` (section 9 ACTIVITIES; route `#/stickers`; completed set unlocks full picture and sticker tile; state per profile), `sw.js`. Register in ACTIVITIES.
  - What to do: Completing the last capital letter unlocks the picture; another profile sees only its own stickers.
  - Verify: completing the last capital letter unlocks the picture; another profile sees only its own stickers; the page works offline.
  - _Requirements: R9.2, R9.4, R5.7_

---

## Phase 9: R10 count and write

- [ ] 26. Count and write
  - Files: `index.html` (`#screen-count`), `style.css`, `app.js` (section 9 ACTIVITIES; route `#/count`; 1–20 emoji of one kind from `COUNTING_EMOJI`; "Count with me" reads the count via Speech; the R3 mini digit board receives the answer; 10–20 scored as whole strings), `sw.js`. Register in ACTIVITIES.
  - What to do: 7 fish with "7" written accepts; 13 with "13" accepts; "12" for 13 is gently rejected; counting-aloud matches the emoji.
  - Verify: 7 fish with "7" written accepts; 13 with "13" accepts; "12" for 13 is gently rejected; counting-aloud matches the emoji; works offline.
  - _Requirements: R10.1, R10.2, R10.3, R10.4, R10.5, R5.7_

---

## Phase 10: R11 patterns and shapes

- [ ] 27. Pattern completion
  - Files: `index.html` (`#screen-patterns`), `style.css`, `app.js` (section 9 ACTIVITIES; route `#/patterns`; `PATTERN_DEFS` AB/ABB/AAB/ABC/growing; shape row with "?" and three answer tiles ≥48px; difficulty steps up every 3 solved), `sw.js`. Register in ACTIVITIES.
  - What to do: Red-blue-red-blue-? accepts red and rejects distractors; solved rounds advance; wrong taps shake gently; targets ≥48px.
  - Verify: red-blue-red-blue-? accepts red and rejects the distractors; solved rounds advance; wrong taps shake gently; targets are ≥48px.
  - _Requirements: R11.1, R11.2, R5.7_

- [ ] 28. Pre-writing shapes
  - Files: `app.js` (`STROKE_DATA` gains "shape:circle", "shape:square", "shape:triangle", "shape:wave", "shape:zigzag", "shape:loops" authored in line space; traced on four-line board with `renderDottedGuide` and `pathScore`), `sw.js`.
  - What to do: Circle's dots sit between mid and base lines; well-traced circle earns 3 stars; wave shows ordered animation; shape list appears on patterns screen.
  - Verify: the circle's dots sit between the mid and base lines; a well-traced circle earns 3 stars; the wave shows an ordered animation; the shape list appears on the patterns screen.
  - _Requirements: R11.3_

---

## Phase 11: R6 final pass, docs

- [ ] 29. Palm rejection
  - Files: `app.js` (CONFIGURATION: `PALM_REJECTION`; `onPointerDown`/`onPointerMove` guard), `sw.js`.
  - What to do: While a pen pointer is active, ignore touch pointers with large contact area (palm); always ignore second pointers.
  - Verify: with a stylus, rest a palm on the canvas — no stray ink; with finger only, normal tracing is unaffected; mouse still works.
  - _Requirements: R6.3_

- [ ] 30. Update AGENTS.md and README.md
  - Files: `.kiro/AGENTS.md`, `README.md`, `sw.js`.
  - What to do: Document new routes, numbered app.js sections (8 PROFILES, 9 ACTIVITIES, 10 STARTUP), the line-space STROKE_DATA frame, scoring split, activities, CACHE rule.
  - Verify: both files mention every new route.
  - _Requirements: R6.1_

- [ ] 31. Offline + release check
  - Files: `sw.js` (final `CACHE` bump, `APP_FILES` unchanged or extended if any new file shipped), all.
  - What to do: Install, load once, DevTools offline reload works; all new screens reachable; every activity toggle in parent area hides its entry point; touch-target audit (caterpillar circles, swatches, gate keypad, row/write controls, match/pattern tiles, count board, all ≥48px); relative-path audit (no leading `/` anywhere, app works from GitHub Pages sub-path).
  - Verify: serve with `python -m http.server 8080` and open the LAN address on a phone. Offline and service-worker checks need localhost or https: use desktop localhost, GitHub Pages, or Chrome USB port forwarding. Install, load once, DevTools offline reload works; all new screens reachable; every activity toggle in the parent area hides its entry point; touch-target audit (caterpillar circles, swatches, gate keypad, row and write-mode controls, match and pattern tiles, count board, all ≥48px); relative-path audit (no leading `/` anywhere, app works from GitHub Pages sub-path).
  - _Requirements: R6.1, R6.2, R6.4_