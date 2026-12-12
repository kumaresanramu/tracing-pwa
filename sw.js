/* =====================================================================
 * Trace & Learn — service worker
 * ---------------------------------------------------------------------
 * - Precaches every app file plus the Google Fonts stylesheet AND the
 *   font files it references, so the app works fully offline.
 * - Versioned cache name: bump CACHE (trace-v2, trace-v3 …) whenever any
 *   app file changes so returning visitors get the new version.
 * - Deletes old caches on activate.
 * - Serves cache-first; anything not yet cached is fetched and stored.
 * All paths are relative to this file, so the app works from a sub-path
 * (GitHub Pages) as well as from the site root (Netlify).
 * ===================================================================== */

const CACHE = "trace-v12";

/** App shell, relative to the service worker's location (its scope). */
const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

/** Must match the stylesheet <link> in index.html exactly. */
const FONT_CSS_URL =
  "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Noto+Sans+Tamil:wght@500;600;700&display=swap";

/** Hosts whose responses we are allowed to cache (besides our own origin). */
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

/* ---------- install: precache app files + fonts ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // App files must all succeed, otherwise the install fails and retries later.
      await cache.addAll(APP_FILES.map((u) => new Request(u, { cache: "reload" })));
      // Fonts are best-effort: if this first visit is offline-ish we still install,
      // and the fetch handler below will cache fonts the next time they load.
      try {
        await precacheFonts(cache);
      } catch (err) {
        console.warn("[sw] Font precache skipped:", err);
      }
      await self.skipWaiting();
    })()
  );
});

/**
 * Download the Google Fonts CSS, then every font file it points to.
 * Google serves CSS tailored to the browser, and because this runs inside
 * the same browser, we cache exactly the files the page will ask for.
 */
async function precacheFonts(cache) {
  const cssResponse = await fetch(FONT_CSS_URL, { mode: "cors" });
  if (!cssResponse.ok) throw new Error("Font CSS HTTP " + cssResponse.status);
  const cssText = await cssResponse.clone().text();
  await cache.put(FONT_CSS_URL, cssResponse);

  const fontUrls = [...cssText.matchAll(/url\((['"]?)(https:[^'")]+)\1\)/g)].map((m) => m[2]);
  await Promise.all(
    [...new Set(fontUrls)].map(async (url) => {
      const res = await fetch(url, { mode: "cors" });
      if (res.ok) await cache.put(url, res);
    })
  );
}

/* ---------- activate: remove caches from older versions ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("trace-") && key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

/* ---------- fetch: cache-first ---------- */
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = FONT_HOSTS.includes(url.hostname);
  if (!sameOrigin && !isFont) return; // let the browser handle anything else normally

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // ignoreVary: Google's responses vary on headers that differ between
      // the SW's precache request and the page's own request.
      // ignoreSearch on navigations: "./?source=pwa" still maps to the cached page.
      const cached = await cache.match(request, {
        ignoreVary: true,
        ignoreSearch: request.mode === "navigate",
      });
      if (cached) return cached;

      try {
        const response = await fetch(request);
        // Cache successful (or opaque cross-origin font) responses for next time.
        if (response.ok || response.type === "opaque") {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (err) {
        // Offline and not cached: fall back to the app shell for page loads.
        if (request.mode === "navigate") {
          const shell = await cache.match("./index.html");
          if (shell) return shell;
        }
        throw err;
      }
    })()
  );
});
