# Android future — Trace & Learn

This app will later be ported to a native Kotlin/Compose Android app. Decisions made now should not block that port.

## Rules for new code
- Keep new content data — stroke paths, activity definitions, picture definitions, level tables — in plain, JSON-like constants (arrays and object literals with primitive values). No functions, no clever getters, no string encodings that would need a parser. Anything that can be `JSON.parse`d after a trivial transformation is fine.
- Keep scoring logic free of DOM dependencies where practical. Scoring should be pure functions: normalised strokes and a mask description in, stars and diagnostics out. DOM/canvas glue stays in the drawing and screen sections.
- Keep normalised (0..1) coordinates everywhere; they translate directly to Compose layout coordinates.
- Avoid baking UI text into scoring or data structures where a string table would do.
- Tamil shaping is a text-rendering concern in both stacks; stroke data for Tamil must be authored per whole grapheme, matching how the port will render it.
