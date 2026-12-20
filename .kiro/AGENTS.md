
## UI RULE: ACTION BAR
- All tracing/writing screens (`#screen-trace`, `#screen-row`, `#screen-write`) must render their action buttons via `renderActionBar(container, handlers)` in `app.js` using `.toolbar` and `.tool` / `.tool-check` / `.tool-next` labelled buttons (`Previous`, `Undo`, `Start over`, `Show me`, `Check`, `Next`). Never add emoji-only toolbar buttons.
