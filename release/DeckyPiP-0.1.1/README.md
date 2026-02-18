# Decky PiP

Decky Loader plugin for Steam Deck Gaming Mode that adds a Picture-in-Picture (PiP) video overlay over running games.

## Versioning

This project now uses semantic versioning (`MAJOR.MINOR.PATCH`), starting at `0.1.0`.

- `PATCH` for fixes/small changes (`0.1.1`, `0.1.2`, ...)
- `MINOR` for new features (`0.2.0`, `0.3.0`, ...)
- `MAJOR` for breaking changes (`1.0.0`, ...)

## Features

- PiP and Expand overlay modes.
- Presets: top-left/top-right/bottom-left/bottom-right/center + custom drag placement pad.
- URL input with history and favorites.
- Quick provider buttons: YouTube, Plex, Twitch, Netflix.
- Interactive vs click-through mode.
- Opacity (50-100%), rounded corners, and volume control attempts.
- Site profile controls: fit-to-window, per-site user agent, custom CSS.
- YouTube fit fixes to avoid scrollbars in common layouts.
- Per-game and global persistence for URL, size, mode, position, opacity, interactivity, and site behavior.
- DRM mode for Netflix/other DRM sites by launching a Widevine-capable browser (Chrome/Chromium), without DRM circumvention.
- Optional local file playback via mpv (non-DRM).

## DRM Policy

This plugin does **not** bypass DRM.

For Netflix and similar services:

- It first attempts official playback by launching Chrome/Chromium in DRM mode (Widevine capable).
- Overlay composition depends on gamescope + SteamOS build support for external overlays.
- If overlay composition is unavailable, use the one-click desktop fallback action.

## Build

```bash
npm install
npm run build
```

## Install (Decky Store compatibility)

1. Build plugin frontend (`dist/index.js`).
2. Ensure plugin root contains:
   - `plugin.json`
   - `main.py`
   - `dist/index.js`
3. Copy plugin directory into Decky plugins folder.
4. Restart Decky Loader or reboot Gaming Mode.

## Controls

- `Ctrl+Shift+P`: toggle PiP on/off.
- `Ctrl+Shift+I`: toggle interactive/click-through.
- `Ctrl+Shift+O`: cycle corner presets.
- `Ctrl+Shift++` / `Ctrl+Shift+-`: resize PiP.

## Architecture

- Frontend: TypeScript + React (`/src`) and Decky APIs.
- Overlay engine: Steam browser view (`CreateBrowserView`) positioned in gamescope-composited UI layer.
- Backend: Python (`/main.py`) for persistent storage and external process launches (DRM browser + mpv).
- Persistence model:
  - Global profile.
  - Per-game profile keyed by detected running app id.
  - Local cache (`localStorage`) + backend file persistence.

## Troubleshooting

- PiP hidden behind game:
  - Ensure Decky is active in Gaming Mode and plugin is not closed.
  - Try toggling PiP mode off/on.
- Netflix does not play in embedded view:
  - Expected on many SteamOS builds; use DRM mode launch button.
- DRM mode opens browser but not overlaid:
  - External-overlay behavior is platform dependent; use Desktop Mode fallback.
- No audio volume separation:
  - The plugin tries to set media element volume in-page; some sites ignore this.
- Local files do not open:
  - Install `mpv` or `io.mpv.Mpv` Flatpak.

## Acceptance Tests

See `/Users/raanham/Documents/GitHub/DeckyPiP/tests/acceptance-checklist.md`.
