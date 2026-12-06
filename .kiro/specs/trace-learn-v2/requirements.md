# Requirements — Trace & Learn v2 (workbook activities)

Source of inspiration: the children's preschool workbook pages (letter tracing rows, missing-number caterpillars, colour-by-number). Audience and constraints: see `.kiro/steering/`.

## R1. Stroke order and direction

**User story:** As a child, I want to see the green start dot and follow the correct stroke order, so that I learn to write letters the right way.

**R1.1 Stroke data.**
The system shall provide a `STROKE_DATA` constant in `app.js`, keyed by character, where each entry is an ordered list of strokes and each stroke is a list of normalised waypoints in the line-space frame (see design.md, "STROKE_DATA"), covering at minimum: English letters A–Z (upper and lower case) and digits 0–9, seeded from the reference file `.kiro/specs/trace-learn-v2/reference/stroke-data-latin.js` (62 glyphs), and the 12 Tamil vowels, authored with the `#/author` mode.

**R1.2 Start dot.**
While a character with stroke data is displayed in trace mode, the system shall show a green start dot at the first waypoint of the first stroke.

**R1.3 Ordered Show-me animation.**
When the user activates "Show me" for a character with stroke data, the system shall animate a dot or arrow along the strokes in the defined order and direction, at a pace a child can follow, instead of the whole-glyph pulse.

**R1.4 Order and direction in scoring.**
When the user checks a trace of a character with stroke data, the system shall additionally evaluate whether the child's strokes were drawn in the defined order and direction.

- If shape scoring is 1 star or better and the order or direction is wrong, the system shall cap the result at exactly 1 star and show a gentle order hint (e.g. "Start at the green dot and follow along!") rather than a failure message. If shape scoring is 0, behaviour is unchanged.
- If order and direction are correct, the system shall allow up to 3 stars by the existing coverage/overshoot thresholds.

**R1.5 Fallback.**
If a character has no stroke data (multi-digit numbers, Tamil consonant clusters, Tamil words), the system shall score it with the existing mask scoring only, and show the existing whole-glyph Show-me pulse.

**R1.6 Hint priority.**
When several hints apply to one check, the system shall show one hint only, in this order: wrong stroke order or direction, then wrong band (R7.5), then coverage. The 1-star cap applies once.

## R2. Trace row mode (workbook "Xx" pages)

**User story:** As a child, I want to trace a whole row of the same letter, so that I can practise writing it again and again.

**R2.1 Entry.**
The system shall offer, from each letter set picker, a trace row mode reachable at hash route `#/row/<setId>/<index>`. Row mode is the quick practice mode; four-line writing (R7) is the full handwriting mode. Both share one line renderer.

**R2.2 Layout.**
While in row mode, the system shall render one large guide character, then a row of 5 smaller dotted copies on ruled lines styled like the workbook (top red, mid blue, baseline blue, bottom red), sized to fit the screen width.

**R2.3 Fading guides.**
Across the 5 copies, the system shall fade the dotted guide so the last copy has no visible guide and is freehand.

**R2.4 Per-copy scoring.**
When the user checks the row, the system shall score each of the 5 smaller copies independently with mask scoring (scaled to each copy's size), and display a star total for the row (0–15, shown as up to 3 stars per copy or an equivalent child-friendly total).

**R2.5 Progress.**
When a row is completed with at least one copy earning a star, the system shall save progress under the existing `<setId>:<text>` key so it counts as the character being traced.

## R3. Missing numbers activity (caterpillar)

**User story:** As a child, I want to fill in the missing numbers in a fun caterpillar, so that I learn the number sequence.

**R3.1 Entry.**
The system shall offer a missing-numbers activity at hash route `#/missing`, choosable from the home screen.

**R3.2 Puzzle presentation.**
When an activity starts, the system shall display a caterpillar of connected circles showing a number sequence with 2–3 blank circles, scrolled horizontally if needed, with touch targets of at least 48px per circle.

**R3.3 Writing and checking digits.**
When the user taps a blank circle, the system shall open a small tracing board for one digit; on check, the system shall compare the trace to the expected digit glyph using the existing mask scoring, and accept a 1-star-or-better trace as the correct digit. Rejected traces get a gentle retry message.

**R3.4 Difficulty levels.**
The system shall provide levels: 0–10, 0–20, 0–100 counting by ones; and a later level with skip counting (by 2s, 5s, 10s). When the child completes a puzzle, the system shall advance or offer the next puzzle within the same level.

**R3.5 Blanks.**
The system shall choose 2–3 blank positions that are never the first circle of the sequence.

## R4. Colour by number

**User story:** As a child, I want to colour pictures by number, so that I learn my colours and numbers together.

**R4.1 Entry.**
The system shall offer a colour-by-number activity at hash route `#/colour`, choosable from the home screen.

**R4.2 Colour code.**
When an activity starts, the system shall display a colour code mapping numbers 1 to 5 to distinct colours, with swatches of at least 48px.

**R4.3 Colouring.**
When the user taps a region of the picture, the system shall fill that region with the colour mapped to the region's number, and allow tapping again to change it.

**R4.4 Completion.**
While every region's fill colour matches its number's mapped colour, the system shall show a completion celebration (star and friendly message).

**R4.5 Pictures as data.**
The system shall define pictures in a separate `COLOUR_PICTURES` constant as SVG path data with a number attribute per region, so more pictures can be added without code changes. At least sun, beach ball and house shall ship.

## R5. Profiles and parent mode

**User story:** As a parent, I want each of my children to have their own profile with their own stars, so that they can share one device without messing up their progress.

**R5.1 Profiles.**
The system shall support up to 4 child profiles, each with a name, an avatar emoji and its own progress and stars, stored in localStorage.

**R5.2 Migration.**
On first run after the update, the system shall migrate the existing single-user progress into the first profile, so no stars are lost.

**R5.3 Selection.**
The system shall show a profile selection step (who is playing today?) that is skippable when only one profile exists, and let the parent switch profiles from the parent area.

**R5.4 Parent gate.**
The system shall place profile management, per-activity enable/disable, progress reset and the sound toggle behind a gate that requires solving a simple sum with both operands from 3 to 9 (e.g. "7 + 5 = ?"), with the answer entered on a large numeric keypad (buttons of at least 48px, no text input element). The gate shall have no bypass through obvious means (no cancel-to-skip of protected actions).

**R5.5 Activity toggles.**
While an activity is disabled in the parent area, the system shall hide its entry point from the child (home buttons, activity routes render the home screen instead).

**R5.6 Activity registry.**
The system shall define activities in an ACTIVITIES registry (id, route, label, emoji, defaultEnabled) that drives the home buttons, the parent toggles (R5.5) and route guards.

**R5.7 Per-profile data.**
Per-profile data shall hold star progress, activity state (match, count, patterns, missing-numbers level) and collected stickers. Activity toggles and the sound setting are global, not per profile.

**R5.8 Star merging.**
Saved stars shall merge with max() across trace, row and write modes and never be lowered. A row's total maps to the item's saved stars as the best single copy (maximum 3).

## R6. Offline and quality

**User story:** As a parent, I want the app to work offline, so that my child can use it in the car or anywhere without internet.

**R6.1 Precache.**
When any new asset ships (new screens are markup in `index.html`; pictures are data in `app.js`), the system shall have `APP_FILES` in `sw.js` covering it, with `CACHE` bumped to a new version. No new network requests shall be introduced.

**R6.2 Touch targets.**
All new interactive controls shall have a touch area of at least 48px, including caterpillar circles, colour swatches, region taps and parent-gate buttons.

**R6.3 Palm rejection.**
While a stylus or pen pointer is active on a tracing surface, the system shall ignore touch pointers with a large contact area (palm), and shall ignore a second pointer as today.

**R6.4 Relative paths.**
All new routes and assets shall use relative or hash paths so the app keeps working from the GitHub Pages sub-path and the Netlify root.

## R7. Four-line writing mode

**User story:** As a child, I want to write letters on four lines like in my school workbook, so that I learn the correct heights.

**R7.1 Entry.**
The system shall offer a four-line writing mode at hash route `#/write/<setId>/<index>`, drawn like the workbook: top red line, blue mid line, blue baseline, bottom red line, evenly spaced. Row mode is the quick practice mode; four-line writing is the full handwriting mode. Both share one line renderer.

**R7.2 Dotted guide from stroke data.**
The system shall draw the dotted guide on the four lines from `STROKE_DATA` (single source of truth), so the start dot, stroke order, direction and scoring share one geometry. Letters shall sit in the correct bands: a "y" body between mid and base with its tail below the baseline to the bottom red line; a "b" rising to the top line.

**R7.3 Three stages.**
The system shall provide three stages per letter: (1) trace the fully dotted letter, (2) copy with every other dot, (3) freehand copy. Each stage shall be scored separately and pass at 1 star or more.

**R7.4 Path-based scoring.**
Scoring in this mode shall be path-based: the distance of the child's strokes to the `STROKE_DATA` polyline within a tolerance, plus the order score, computed by pure functions in `ScoringCore`.

**R7.5 Band hints.**
If the letter is in the wrong band (a "y" tail that stops at the baseline, an "a" that reaches the top line), the system shall give a gentle band hint ("Let the tail hang below the line!") and cap the result at 1 star.

**R7.6 Letter families.**
The system shall provide a "letter families" set grouping letters by placement class, so a child can practise all descenders (g j p q y) together. Progress for letters practised through a family is saved under the letter's own set key (e.g. lower:y), never under the family id.

**R7.7 Latin-only write mode.**
The write mode, band hints and letter families are Latin-only; Tamil sets shall not show a "Write on lines" button.

## R8. Sound and word match

**User story:** As a child, I want to hear a letter sound or a word and pick the right letter, so that I learn my ABCs.

Common to R8–R11: each activity has an entry route, a toggle in the parent area (R5.5), touch targets of at least 48px, progress stored under the active profile, all assets precached with a `CACHE` bump, and no new network calls.

**R8.1 Entry.**
The system shall offer a sound-and-word match activity at hash route `#/match`.

**R8.2 Prompt and choice.**
The system shall speak a letter sound or a picture word (reusing `LETTER_WORDS`) via Speech, and the child shall pick the correct letter from 3 large tiles.

**R8.3 Feedback.**
A correct pick shall earn a star and advance the round; a wrong pick shall get a gentle retry, never a failure message.

**R8.4 Tamil version.**
The Tamil variant shall speak a `TAMIL_WORDS` entry and ask the child to pick its first letter from 3 tiles.

**R8.5 Sound off.**
While sound is off, the system shall also show the prompt visually (word and emoji), so the activity stays playable.

## R9. Magic reveal

**User story:** As a child, I want to uncover a secret picture piece each time I earn a star, so that I have a fun reward for my work.

**R9.1 Reveal on success.**
When a letter is traced with at least 1 star, the system shall reveal one piece of a hidden SVG picture for the current set.

**R9.2 Sticker page.**
When a set is completed, the system shall unlock a sticker page at hash route `#/stickers` showing the full picture and collected stickers.

**R9.3 Pictures as data.**
Reveal and sticker pictures shall be data shaped like `COLOUR_PICTURES` (a `REVEAL_PICTURES` constant), so more can be added without code changes.

**R9.4 Per profile.**
Reveal and sticker state shall be tracked per active profile, derived from existing progress where practical.

**R9.5 Reveal calculation.**
The reveal shall show floor(starredCount x regions / setSize) pieces, with at least one piece per starred item when regions >= setSize. The numbers set (0-100) uses a picture of about 10-12 regions.

## R10. Count and write

**User story:** As a child, I want to count pictures and write the number, so that I learn to count and write numbers.

**R10.1 Entry.**
The system shall offer a count-and-write activity at hash route `#/count`.

**R10.2 Group display.**
The system shall display a group of 1–20 emoji of one kind.

**R10.3 Writing the number.**
The child shall write the number on the R3 digit mini-board; the system shall score it with the existing mask scoring (10–20 as whole multi-digit strings) and accept at 1 star or more.

**R10.4 Counting aloud.**
The system shall offer counting aloud via Speech ("one, two, three…") as a hint.

**R10.5 Reuse.**
The activity shall reuse the R3 digit board rather than a new tracing surface.

## R11. Patterns and shapes

**User story:** As a child, I want to complete patterns and trace fun shapes, so that I get ready for writing letters.

**R11.1 Entry.**
The system shall offer a patterns-and-shapes activity at hash route `#/patterns`, with two activity types.

**R11.2 Pattern completion.**
The system shall show a pattern sequence (e.g. red, blue, red, blue, ?) with 3 answer tiles of at least 48px, and increase difficulty as patterns are solved.

**R11.3 Pre-writing shapes.**
The system shall offer tracing of pre-writing shapes (circle, square, triangle, wave, zig-zag, loops) using the `STROKE_DATA` mechanism with shape keys, on the four-line board with path scoring.
