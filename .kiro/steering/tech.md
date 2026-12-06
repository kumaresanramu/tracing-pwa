# Tech — Trace & Learn

Hard constraints set by the owner:

- Plain HTML, CSS and vanilla JavaScript only. No frameworks, no build step, no npm packages.
- Relative paths only (never a leading `/`), because the app is hosted from a GitHub Pages sub-path and the Netlify root.
- After changing any shipped file, bump `const CACHE` in `sw.js` (`trace-v1` → `trace-v2`, …) so installed copies update.
- Keep configurable data as constants at the top of `app.js` (or in clearly labelled new sections), and comment new sections.
- No tracking, analytics or network calls. The Google Fonts are the only exception, and `FONT_CSS_URL` in `sw.js` must match the stylesheet URL in `index.html`.
- Touch targets at least 48px.

Conventions:

- Content sets, colours, thresholds, layout and feedback text live in the constants at the top of `app.js`.
- localStorage access goes through the safe `store` wrapper; keys are declared in `STORAGE_KEYS`.
- The repo ships as-is: no transpilation, no bundler, no dev dependencies. Manual verification happens by serving the folder over `http://localhost` and opening it on a phone over the local network or a deploy preview.
