# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Elena Phenomenal Studio: a client-only Vue 3 + Vite app (`<script setup>`, plain JavaScript) for designing labels and printing them on a Phomemo thermal printer over Web Bluetooth, with PNG/PDF export as fallback. Code comments are in Spanish. Users are children aged 8 to 10 on touch devices: buttons are at least 68px, with large emoji icons (`.ico`, `.btn.tile`). The look is pastel, rainbow pony fantasy with original art only.

The page does not scroll: each tab is a `.tab-panel` that fits the viewport, with flexible areas (`flex: 1; min-height: 0`) and internal scroll only for lists. The top bar holds settings, print and per-tab actions (teleported into `#top-actions`); the navigation is at the bottom in portrait and on the side in landscape. Language and printer connection live in `TabSettings.vue`.

The UI is in Spanish and English. All visible text goes through `t(key)` from `src/i18n.js`, with every key in both languages. State such as `lastError` or `feedback` stores keys, so it retranslates on language switch. Preset titles in `presets.json` are `{ es, en }` objects.

## Commands

- `npm install`
- `npm run dev`
- `npm run build` (output in `dist/`)
- `npm run preview`

There are no tests and no linter.

## Architecture

**Single draft pipeline.** Every tab in `src/components/tabs/` produces `layers` and writes them with `setLayers(layers, sourceTab)` into `state.draft`. `PrintPreviewModal` renders that draft through `useCanvasPrint.renderThermalBuffer`, which composes the layers on a 384px-wide canvas (white background, height 240 to 2400px). `utils/bitmap.js` then binarizes it (`threshold`, `dither` or `lineart`, from `draft.printProfile`) into both a preview image and a 1-bit raster. The same buffer feeds PNG, PDF (58mm ticket or A4) and printing.

**Layer types** are those handled in `useCanvasPrint.js`: `image`/`qr`/`drawing` (with `src`), `text`, `emoji` (converted to a black outline for thermal printing), and `checklist`. A new type needs a rendering branch there. `x`/`y` are the top-left corner; rotation and scale apply around the center.

**State** is a module-level `reactive` singleton in `useLabelStore.js`, without Pinia or a router. The draft is saved to `localStorage` (debounced); lists are saved only on an explicit `saveLists()`. Write failures (for example, quota exceeded by base64 images) are silently ignored. `utils/storage.js` also stores imported and camera blobs in IndexedDB, although nothing reads them back yet.

**Tabs are destroyed on switch** (`<component :is>` without `KeepAlive`). The draft is "what gets printed": each tab writes it on mount or on change, so it follows the visible tab (`TabCamera`/`TabImport`, grouped by `TabPhoto`, write only after a picture is chosen).

**Drawing** is kept apart from the draft, in `state.drawing` (`paint` image layers plus movable `stickers`, persisted) with its undo stack in `state.history`. Call `snapshotDrawing()` before mutating it. `TabCanvas` renders stickers as DOM elements over the canvas and turns them into `emoji` layers; `draft.heightPx` fixes the label height. "Colorear" in `TabPresets` replaces `state.drawing`.

**Printing** (`usePhomemo.js`): the BLE device and characteristic are module-level variables. It picks the first writable characteristic among the listed service UUIDs, wraps the raster in ESC/POS (`ESC @`, `GS v 0`, `ESC d`) and sends it in 128-byte chunks with a 22ms delay. Web Bluetooth is unavailable on iOS Safari, so the export fallbacks must keep working.

## Base path and deployment

- `vite.config.js` sets `base: '/elena-phenomenal-studio/'` for GitHub Pages. `public/presets/presets.json` hardcodes that prefix in each `src`, so change both together.
- To add a preset, put the file under `public/presets/` and add an entry to `presets.json`. A new category also needs an entry in `categories` in `TabPresets.vue`.
- Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## PWA

`public/manifest.webmanifest`, icons in `public/icons/` (PNG renders of `logo.svg`) and `public/sw.js` (network first, cache fallback). The `precache` plugin in `vite.config.js` fills the file list in `dist/sw.js`; the worker is registered only in production builds.

## Styling

`main.js` imports only `assets/styles/kids-theme.css` (pastel unicorn theme: CSS variables, `.btn`, `.notice`, inputs; use `--line` for borders and `--ink` for text). The Fredoka font is bundled through `@fontsource/fredoka`. `src/style.css` is unused Vite template leftover.
